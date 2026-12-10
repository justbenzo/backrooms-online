// Loudness per 100 ms frame and cutting a voice stream into utterances. Shared by stage 1 (what to keep) and stage 2 (what to notice).
const FRAME = 1600;                                   // 100 ms at 16 kHz
const db = (x, a = 0, b = x.length) => { let s = 0; for (let i = a; i < b; i++) s += x[i] * x[i]; return b > a ? Math.max(-100, 10 * Math.log10(s / (b - a) / 1073741824 + 1e-12)) : -100; };   // dBFS: full-scale sine is -3

// One per player. feed() takes any length of PCM; calls frame({t, db, voiced}) every 100 ms and utter({t, pcm, peak}) when someone stops talking.
class Seg {
  constructor({ frame = () => {}, utter = () => {}, hang = 8, min = 3, max = 80 } = {}) { Object.assign(this, { frame, utter, hang, min, max, rest: new Int16Array(0), floor: -60, cur: null, gap: 0 }); }
  feed(pcm, t) {
    let x = pcm; if (this.rest.length) { x = new Int16Array(this.rest.length + pcm.length); x.set(this.rest); x.set(pcm, this.rest.length); t -= this.rest.length / 16000; }
    let o = 0; for (; o + FRAME <= x.length; o += FRAME) this.step(x.subarray(o, o + FRAME), t + o / 16000);
    this.rest = x.slice(o);
  }
  step(f, t) {
    const d = db(f), voiced = d > Math.max(this.floor + 9, -62);            // quiet mics and soft talkers still count; the room's own noise floor keeps hiss out
    if (!voiced) this.floor += (d - this.floor) * (d < this.floor ? .5 : .03);           // floor falls fast and rises slowly, so speech does not drag it up
    this.frame({ t, db: d, voiced, floor: this.floor });
    const c = this.cur;
    if (voiced) { if (!c) this.cur = { t, fr: [f.slice()], v: 1, peak: d }; else { c.fr.push(f.slice()); c.v++; c.peak = Math.max(c.peak, d); } this.gap = 0; if (this.cur.fr.length >= this.max) this.close(); }
    else if (c) { c.fr.push(f.slice()); if (++this.gap >= this.hang) this.close(); }
  }
  close() { const c = this.cur; this.cur = null; this.gap = 0; if (!c || c.v < this.min) return; const pcm = new Int16Array(c.fr.length * FRAME); c.fr.forEach((f, i) => pcm.set(f, i * FRAME)); this.utter({ t: c.t, pcm, peak: c.peak }); }
  flush() { this.close(); }
}
module.exports = { FRAME, db, Seg };
