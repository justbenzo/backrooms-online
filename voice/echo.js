// Stage 1, "It repeats you". Keeps what opted-in players said, in memory only, and hands an entity something one of them said about ten minutes ago.
// Nothing is kept for a player who has not opted in; opting out or end() drops everything at once. No AI, no deps.
const { Seg } = require('./level');
const semis = -1.5;
// What the client does to a clip before playing it: a little lower, thin like a bad line, in a room, and from where the entity is.
const FX = { pitch: semis, rate: +Math.pow(2, semis / 12).toFixed(4), band: [280, 3200], reverb: .4, gain: .85 };

class Echo {
  constructor({ ago = 600, window = 900, cap = 24e6 } = {}) { Object.assign(this, { ago, window, cap, p: new Map() }); }   // cap: bytes per player (24 MB = 12.5 min of nonstop talk)
  optIn(id) { if (!this.p.has(id)) this.p.set(id, { clips: [], bytes: 0, seg: new Seg({ utter: u => this.keep(id, u) }) }); }
  optOut(id) { this.p.delete(id); }
  has(id) { return this.p.has(id); }
  feed(id, pcm, t) { const q = this.p.get(id); if (q) q.seg.feed(pcm, t); }                       // raw 16 kHz mono; cut into utterances here
  keep(id, u) {                                                                    // or hand in clips already cut (voice.js does, to cut once)
    const q = this.p.get(id), { t, pcm } = u; if (!q || pcm.length < 4800) return;                                // under 0.3 s is a cough, not a sentence
    q.clips.push({ t, pcm, u, used: 0 });                                                 // u keeps its text if speech to text fills it in later
    q.bytes += pcm.length * 2; this.prune(q, t);
  }
  prune(q, now) { while (q.clips.length && (q.bytes > this.cap || now - q.clips[0].t > this.window)) q.bytes -= q.clips.shift().pcm.length * 2; }
  // id: one player, or null for whoever has the best clip. at: where the entity is; the sound comes from there, never from the speaker.
  clip(id, { now, at = null, ago = this.ago, minAgo = 0 } = {}) {
    const ids = id == null ? [...this.p.keys()] : [id], want = now - ago; let best = null, bs = Infinity;
    for (const k of ids) { const q = this.p.get(k); if (!q) continue; this.prune(q, now);
      for (const c of q.clips) { if (now - c.t < minAgo) continue; const s = Math.abs(c.t - want) + (c.t > want ? 30 : 0) + c.used * 120; if (s < bs) { bs = s; best = [k, c]; } } }   // prefer just before the mark, and not the same line twice
    if (!best) return null; const [k, c] = best; c.used++;
    return { player: k, t: c.t, ago: +(now - c.t).toFixed(1), text: c.u.text || null, rate: 16000, pcm: c.pcm, at, fx: { ...FX } };
  }
  advance(now) { for (const q of this.p.values()) this.prune(q, now); }
  stats() { return Object.fromEntries([...this.p].map(([k, q]) => [k, { clips: q.clips.length, seconds: +(q.bytes / 32000).toFixed(1) }])); }
  end() { this.p.clear(); }
}
module.exports = { Echo, FX };
