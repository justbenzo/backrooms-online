// Stage 2, "It notices". Per player: loudness each 100 ms, shouting, going quiet, and a few words if speech to text is available.
// Events: { player, kind: 'loud'|'quiet'|'word', t, db?, word?, text? }. 'utter' (a finished sentence, with pcm) goes to on.utter, not to the event list.
const { Seg } = require('./level');
const WORDS = ['help', 'run', 'where'];
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9' ]+/g, ' ');

class Ear {
  // loud: dBFS held for 200 ms (speech into a headset sits near -25, a shout near -10). quiet: seconds of silence after talking.
  constructor({ names = [], words = WORDS, loud = -14, quiet = 8, hear = null, emit = () => {}, utter = () => {}, text = () => {} } = {}) {
    Object.assign(this, { loud, quiet, hear, emit, onUtter: utter, onText: text, p: new Map(), busy: new Set() }); this.words(names, words);
  }
  words(names = [], words = WORDS) { this.list = [...new Set([...names, ...words].map(w => norm(w).trim()).filter(Boolean))]; }
  // flags, per packet from the client: OPEN (sent only because the mic is left open, not while holding V) and ECHO (game voices
  // were coming out of this player's speakers at the time, so the mic may be hearing them back).
  feed(id, pcm, t, flags = 0) {
    let q = this.p.get(id);
    if (!q) this.p.set(id, q = { abort: new AbortController(), hot: 0, calm: -1, last: null, hushed: false, marks: [], startAt: -1, seg: new Seg({ frame: f => this.frame(id, q, f), utter: u => this.utter(id, u) }) });
    q.marks.push([t, t + pcm.length / 16000, flags]); while (q.marks.length && q.marks[0][1] < t - 40) q.marks.shift();
    if (t - q.segmentAt > .05) {
      q.hot = 0;
      q.seg.flush();
      this.silence(id, q, t);
    }
    q.segmentAt = t + pcm.length / 16000;
    q.seg.feed(pcm, t);
  }
  frame(id, q, { t, db, voiced, floor }) {
    q.hot = db > this.loud ? q.hot + 1 : 0;
    if (q.hot === 2 && t > q.calm) { this.emit({ player: id, kind: 'loud', db: +db.toFixed(1), t: +t.toFixed(1) }); q.calm = t + 2; }
    q.run = voiced && db > (floor ?? -60) + 14 && db > -52 ? (q.run || 0) + 1 : 0;      // real speech: clearly above the room's own noise for 0.3 s, not a click or a breath
    if (q.run === 3) { q.startAt = t; this.emit({ player: id, kind: 'start', t: +t.toFixed(1), ...this.flags(q, t - .3, t + .1) }); }      // someone has started talking: a listener can stop and wait
    if (voiced) { q.last = t; q.hushed = false; }
    else this.silence(id, q, t);
  }
  silence(id, q, t) {
    if (q.last == null || q.hushed || t - q.last < this.quiet) return;
    q.hushed = true;
    this.emit({ player: id, kind: 'quiet', after: this.quiet, t: +t.toFixed(1) });
  }
  advance(t) {
    for (const [id, q] of this.p) if (t - q.segmentAt >= .5) {
      q.hot = 0;
      q.seg.flush();
      this.silence(id, q, t);
    }
  }
  flags(q, a, b) {                                     // what the client said about [a, b): { open, echo }
    let f = 0; for (const [s, e, x] of q.marks) if (e > a && s < b) f |= x;
    return { open: !!(f & 4), echo: !!(f & 2) };
  }
  utter(id, u) {
    const q = this.p.get(id);
    // a whisper only when it is really soft: headset levels vary a lot. speech: it passed the 'start' test (0.3 s clearly above the noise), not a click or a breath
    const e = { player: id, ...u, loud: u.peak > this.loud, quiet: u.peak < -50, speech: !!q && q.startAt >= u.t - .05, ...(q && this.flags(q, u.t, u.t + u.pcm.length / 16000)) };
    this.onUtter(e);
    if (!this.hear || !q) return;
    const told = { player: id, transcribed: true, loud: e.loud, quiet: e.quiet, speech: e.speech, open: e.open, echo: e.echo };
    const job = this.hear(u.pcm, { signal: q.abort.signal }).then(text => { if (this.p.get(id) !== q) return; if (!text) { this.onText({ ...told, text: '', none: true }); return; } e.text = text; this.onText({ ...told, text }); const ws = norm(text).split(/\s+/);
      for (const w of this.list) if (this.p.get(id) === q && (w.includes(' ') ? norm(text).includes(w) : ws.includes(w))) this.emit({ player: id, kind: 'word', word: w, text, t: +u.t.toFixed(1) }); }).catch(() => {});
    this.busy.add(job); job.finally(() => this.busy.delete(job));
  }
  flush() { for (const q of this.p.values()) q.seg.flush(); }
  idle() { return Promise.all([...this.busy]); }                         // wait for speech to text still running
  drop(id) { const q = this.p.get(id); this.p.delete(id); q?.abort.abort(); }
}
module.exports = { Ear, WORDS };
