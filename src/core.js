// Shared constants, noise and colour helpers. No DOM here: tools/check.js loads this in Node.
(function (g) {
  const H = g.HUM = { rooms: {}, order: [], themes: {}, props: {}, walls: {}, mats: {} };
  H.HW = 16; H.HH = 8; H.ZH = 20;        // one tile = 32x16 px on screen, one unit of height = 20 px
  H.SUB = 8;                             // collision / shadow cells per tile
  H.MAXL = 16;                           // lights per room
  H.room = r => { H.rooms[r.id] = r; H.order.push(r.id); };
  H.get = id => H.rooms[id] || (H.generate ? H.generate(id) : undefined);   // hand-made first, then generated

  H.str = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
  H.rng = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

  H.hash = (a, b, s = 0) => {
    let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul((s | 0) + 11, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
  const sm = t => t * t * (3 - 2 * t);
  H.noise = (x, y, s = 0) => {
    const a = Math.floor(x), b = Math.floor(y), u = sm(x - a), v = sm(y - b), h = H.hash;
    const p = h(a, b, s), q = h(a + 1, b, s), r = h(a, b + 1, s), t = h(a + 1, b + 1, s);
    return p + (q - p) * u + (r - p) * v + (p - q - r + t) * u * v;
  };
  H.fbm = (x, y, s = 0) => H.noise(x, y, s) * .55 + H.noise(x * 2.1, y * 2.1, s + 7) * .3 + H.noise(x * 4.3, y * 4.3, s + 13) * .15;
  const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  H.bayer = (a, b) => (B[(a & 3) + (b & 3) * 4] + .5) / 16;
  H.ramp = s => s.trim().split(/\s+/).map(h => [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)));
  // t in 0..1 -> a ramp colour, dithered between neighbouring tones
  H.pick = (r, t, a, b) => r[Math.max(0, Math.min(r.length - 1, Math.floor(t * (r.length - 1) + .5 + (H.bayer(a, b) - .5) * .5)))];
})(typeof window !== 'undefined' ? window : globalThis);
