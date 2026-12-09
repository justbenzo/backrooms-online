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
  feed(id, pcm, t) {
    let q = this.p.get(id);
    if (!q) this.p.set(id, q = { abort: new AbortController(), hot: 0, calm: -1, last: null, hushed: false, seg: new Seg({ frame: f => this.frame(id, q, f), utter: u => this.utter(id, u) }) });
    if (t - q.segmentAt > .05) {
      q.hot = 0;
      q.seg.flush();
      this.silence(id, q, t);
    }
    q.segmentAt = t + pcm.length / 16000;
    q.seg.feed(pcm, t);
  }
  frame(id, q, { t, db, voiced }) {
    q.hot = db > this.loud ? q.hot + 1 : 0;
    if (q.hot === 2 && t > q.calm) { this.emit({ player: id, kind: 'loud', db: +db.toFixed(1), t: +t.toFixed(1) }); q.calm = t + 2; }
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
  utter(id, u) {
    const e = { player: id, ...u }; this.onUtter(e);
    if (!this.hear) return;
    const q = this.p.get(id);
    const job = this.hear(u.pcm, { signal: q.abort.signal }).then(text => { if (!text || this.p.get(id) !== q) return; e.text = text; this.onText(e); const ws = norm(text).split(/\s+/);
      for (const w of this.list) if (this.p.get(id) === q && (w.includes(' ') ? norm(text).includes(w) : ws.includes(w))) this.emit({ player: id, kind: 'word', word: w, text, t: +u.t.toFixed(1) }); }).catch(() => {});
    this.busy.add(job); job.finally(() => this.busy.delete(job));
  }
  flush() { for (const q of this.p.values()) q.seg.flush(); }
  idle() { return Promise.all([...this.busy]); }                         // wait for speech to text still running
  drop(id) { const q = this.p.get(id); this.p.delete(id); q?.abort.abort(); }
}
module.exports = { Ear, WORDS };
