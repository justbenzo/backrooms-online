// Materials are functions of a texel: (c) => colour. c = {a,b: world texels, la,lb: texels inside this box face,
// lw,lh: face size in texels, f: 0 top / 1 +x face / 2 +y face, H: wall height in texels}.
// They may set c.e (emissive 0..1) and c.g (gloss 0..1). Walls: 16 texels across, 20 up per unit. Floors: 16x16.
(function (g) {
  const H = g.HUM, M = H.mats, { hash, noise, fbm, pick } = H;

  M.solid = (r, t = .5, o = {}) => c => {
    if (o.e) c.e = o.e; if (o.g) c.g = o.g;
    const v = t + (o.n ?? .05) * (hash(c.a, c.b, 3) - .5) * 2 + (c.f === 0 ? .06 : 0);
    return pick(r, v, c.a, c.b);
  };
  // ASCII art stretched over nothing: one char = one texel, anchored to the face's top-left
  M.art = (rows, pal, under, o = {}) => c => {
    const x = Math.floor(c.la), y = c.lh - 1 - Math.floor(c.lb), ch = (rows[y] || '')[x], p = pal[ch];
    if (!p) return under(c);
    if (p[3]) c.e = p[3]; if (o.g) c.g = o.g;
    return p;
  };
  // --- age: every big surface runs through this so nothing is ever flat
  const age = (c, amt, s) => {
    const x = c.a / 16, z = c.b / 20, n = fbm(x * .55, z * .7, s), drip = fbm(x * 2.6, z * .22, s + 3);
    let d = (n - .5) * .55 + Math.max(0, drip - .60) * .9;
    const ring = Math.abs(fbm(x * .42, z * .42, s + 9) - .64);
    if (ring < .012) d += .22; else if (fbm(x * .42, z * .42, s + 9) > .64) d += .08;
    return d * amt;
  };
  const board = (c, trim, h) => {                    // skirting board along the bottom of a wall
    if (c.b < 0 || c.b >= h) return null;
    c.g = .12;
    return pick(trim, c.b === h - 1 ? .95 : c.b === h - 2 ? .7 : c.b === 0 ? .1 : .52 + (hash(c.a >> 2, 1, 5) - .5) * .12, c.a, c.b);
  };
  const SPRIG = ['...x...', '..xox..', '.x.x.x.', 'xo.x.ox', '.x.x.x.', '..xxx..', '...x...', '..x.x..', '...x...'];
  M.paper = (r, trim, o = {}) => c => {              // striped wallpaper with a printed sprig
    const t0 = board(c, trim, 6); if (t0) return t0;
    const k = ((c.a % 16) + 16) % 16, stripe = k >= 11;
    let t = stripe ? .86 : .70;
    if (k === 10 || k === 15) t -= stripe ? .10 : .06;
    if (!stripe) { const row = ((c.b + (((c.a - k) / 16) & 1 ? 10 : 0)) % 20 + 20) % 20, ch = (SPRIG[row] || '')[k - 2]; if (ch === 'x') t -= .26; if (ch === 'o') t += .16; }
    t -= age(c, o.age ?? .34, o.s ?? 1);
    if (((c.a % 64) + 64) % 64 === 0) t -= .10;      // paper seams
    t -= Math.max(0, 1 - c.b / 26) * .10;
    return pick(r, t, c.a, c.b);
  };
  M.plaster = (r, trim, o = {}) => c => {
    const t0 = board(c, trim, 5); if (t0) return t0;
    let t = (o.t ?? .72) - age(c, o.age ?? .4, o.s ?? 2) + (hash(c.a, c.b, 8) - .5) * .06;
    if (o.band && c.b >= o.band && c.b < o.band + 5) return pick(o.bandRamp, c.b === o.band + 4 ? .8 : .55 - age(c, .3, 4), c.a, c.b);
    return pick(r, t, c.a, c.b);
  };
  // the inside of a suitcase: quilted satin in diamonds, each one puffed and shiny, with brass zip teeth along the top of the walls
  M.quilt = (r, zip, o = {}) => c => {
    const S = o.s ?? 14, u = c.a + (c.f ? 0 : c.b), v = c.f ? c.b * .8 : c.b - c.a, p = ((u + v) / S % 1 + 1) % 1, q = ((u - v) / S % 1 + 1) % 1, cell = Math.floor((u + v) / S) * 31 + Math.floor((u - v) / S);
    if (c.f && zip && c.lh > 40 && c.lb >= c.lh - 6) { c.g = .35; const k = c.lh - 1 - c.lb; return k < 1 || k > 4 ? pick(r, .08, c.a, c.b) : pick(zip, (c.a + (k > 2 ? 1 : 0)) % 2 ? .82 : .3, c.a, c.b); }
    if (p < .07 || q < .07) return pick(r, .12 + (hash(c.a, c.b, 4) > .7 ? .14 : 0), c.a, c.b);   // the stitch line
    c.g = .28; const puff = Math.sin(p * Math.PI) * Math.sin(q * Math.PI), lit = (1 - p) * .25 + (1 - q) * .1;
    return pick(r, .26 + puff * .42 + lit + (hash(cell, 3, 7) - .5) * .08 - age(c, o.age ?? .18, 12), c.a, c.b);
  };
  M.hotel = (r, wood, gilt) => c => {                // timber dado below, printed paper above
    if (c.b < 25) {
      c.g = .10; const k = ((c.a % 16) + 16) % 16;
      if (c.b >= 23) return pick(gilt, c.b === 24 ? .75 : .35, c.a, c.b);
      if (c.b < 4) return pick(wood, c.b === 3 ? .8 : .35, c.a, c.b);
      const edge = k === 2 || c.b === 20, lo = k === 13 || c.b === 6, inn = k > 2 && k < 13 && c.b > 6 && c.b < 20;
      return pick(wood, (edge ? .22 : lo ? .82 : inn ? .56 : .46) + (noise(c.a * .9, c.b * .12, 4) - .5) * .25 - age(c, .3, 6), c.a, c.b);
    }
    const u = ((c.a % 16) + 16) % 16 - 7.5, col = Math.floor(c.a / 16), v = (((c.b + (col & 1 ? 10 : 0)) % 20) + 20) % 20 - 9.5;
    const d = Math.abs(u) * .9 + Math.abs(v) * .72, leaf = Math.abs(d - 5.4) < .55 || (Math.abs(u) < .8 && Math.abs(v) < 3.2) || d < 1.4;
    if (leaf && age(c, 1, 6) < .28) return pick(gilt, .44 + (d < 1.4 ? .3 : 0) - age(c, .4, 6), c.a, c.b);
    return pick(r, .56 - age(c, .55, 6), c.a, c.b);
  };
  M.tile = (r, grout, o = {}) => c => {              // square glazed tile, floor or wall
    const sx = o.sx ?? 8, sy = c.f === 0 ? sx : (o.sy ?? 10), x = ((c.a % sx) + sx) % sx, y = ((c.b % sy) + sy) % sy;
    const i = Math.floor(c.a / sx), j = Math.floor(c.b / sy), gr = fbm(c.a / 40, c.b / 40, 21);
    if (x === 0 || y === 0) { c.g = .05; return pick(grout, .55 - (gr - .4) * .7, c.a, c.b); }
    if (o.accent && c.f && j === o.accentRow) { c.g = .4; return pick(o.accent, .62 + (hash(i, j, 2) - .5) * .25 + (y === sy - 1 ? .2 : 0), c.a, c.b); }
    if (hash(i, j, 77) < (o.lost ?? .008)) { c.g = 0; return pick(grout, .25 + hash(c.a, c.b, 1) * .25, c.a, c.b); }
    c.g = o.gloss ?? .4;
    let t = (o.t ?? .74) + (hash(i, j, 5) - .5) * (o.vary ?? .14) - Math.max(0, gr - .52) * .7;
    if (y === sy - 1 || x === 1) t += .12; if (y === 1) t -= .08;
    return pick(r, t, c.a, c.b);
  };
  M.mosaic = (r, o = {}) => c => {                   // small pool tiles
    const x = ((c.a % 4) + 4) % 4, y = ((c.b % (c.f ? 5 : 4)) + 5) % (c.f ? 5 : 4), i = Math.floor(c.a / 4), j = Math.floor(c.b / (c.f ? 5 : 4));
    c.g = .15; return pick(r, (x === 0 || y === 0) ? .28 : .60 + (hash(i, j, 9) - .5) * .42, c.a, c.b);
  };
  M.carpet = (r, o = {}) => c => {
    const n = fbm(c.a / 46, c.b / 46, o.s ?? 31), worn = fbm(c.a / 90 + 5, c.b / 90, 33);
    let t = (o.t ?? .56) + (hash(c.a >> (c.b & 1), c.b, 1) - .5) * .42 + (worn - .5) * .30;
    if (n > .63) t -= .20; else if (n > .615) t -= .30;       // damp patch with a tide line
    return pick(r, t, c.a, c.b);
  };
  M.carpetTile = (r, o = {}) => c => {               // office squares laid in alternating directions
    const i = Math.floor(c.a / 16), j = Math.floor(c.b / 16), x = c.a - i * 16, y = c.b - j * 16, v = (i + j) & 1;
    let t = (o.t ?? .5) + ((v ? x : y) & 1 ? .07 : -.07) + (hash(c.a, c.b, 2) - .5) * .20 + (hash(i, j, 4) - .5) * .12 - Math.max(0, fbm(c.a / 50, c.b / 50, 8) - .58) * .9;
    if (x === 0 || y === 0) t -= .14;
    return pick(r, t, c.a, c.b);
  };
  M.runner = (r, gilt, o = {}) => c => {             // hotel carpet: stepped lozenges and dots
    const u = (((c.a + c.b) % 32) + 32) % 32 - 16, v = (((c.a - c.b) % 32) + 32) % 32 - 16, m = Math.max(Math.abs(u), Math.abs(v));
    const fl = (hash(c.a, c.b, 6) - .5) * .16 - Math.max(0, fbm(c.a / 60, c.b / 60, 5) - .56) * .8;
    if (m >= 14.5) return pick(gilt, .42 + fl, c.a, c.b);
    if (m > 8 && m < 10) return pick(r, .86 + fl, c.a, c.b);
    if (m < 3) return pick(gilt, .55 + fl, c.a, c.b);
    return pick(r, (m < 8 ? .34 : .52) + fl, c.a, c.b);
  };
  M.lino = (r, r2, o = {}) => c => {
    const i = Math.floor(c.a / 16), j = Math.floor(c.b / 16), k = (i + j) & 1; c.g = o.gloss ?? .34;
    const sc = fbm(c.a / 30, c.b / 30, 12); if (sc > .6) c.g *= .3;
    return pick(k ? r : r2, .58 + (hash(c.a, c.b, 3) > .90 ? .2 : 0) - Math.max(0, sc - .55) * .8 + (c.a % 16 === 0 || c.b % 16 === 0 ? -.12 : 0), c.a, c.b);
  };
  M.wood = (r, o = {}) => c => { c.g = o.g ?? .12; return pick(r, (o.t ?? .55) + (noise((c.f ? c.b : c.a) * .9, (c.f ? c.a : c.b) * .10, 3) - .5) * .4 + (c.lb >= c.lh - 1 && c.f ? .2 : 0), c.a, c.b); };
  M.concrete = (r, o = {}) => c => {                 // poured floor: stains, cracks, and puddles that mirror the room
    const x = c.a / 16, y = c.b / 16, big = fbm(x * .30, y * .30, o.s ?? 41), fine = fbm(x * 1.7, y * 1.7, 43), wet = fbm(x * .42 + 9, y * .42, (o.s ?? 41) + 5), w0 = o.wet ?? .60;
    if (c.f === 0 && wet > w0) { c.g = Math.min(.62, .30 + (wet - w0) * 9); return pick(r, .26 + (fine - .5) * .2 - (wet - w0) * .8, c.a, c.b); }
    let t = (o.t ?? .56) + (big - .5) * .55 + (fine - .5) * .22 + (hash(c.a, c.b, 2) - .5) * .12; if (wet > w0 - .035) t -= .16;
    const crack = Math.abs(fbm(x * .55, y * .55, 47) - .5); if (crack < .006 && big > .42) t -= .34;
    if (c.a % 80 === 0 || c.b % 80 === 0) t -= .20; if (hash(c.a >> 1, c.b >> 1, 12) > .993) t -= .25;
    return pick(r, t, c.a, c.b);
  };
  M.cast = (r, o = {}) => c => {                     // shuttered concrete wall, with an optional painted stripe
    const sx = 32, x = ((c.a % sx) + sx) % sx, y = ((c.b % 34) + 34) % 34, i = Math.floor(c.a / sx), j = Math.floor(c.b / 34);
    if (o.band && c.b >= o.band && c.b < o.band + 6 && age(c, 1, 14) < .16) return pick(o.bandRamp, (c.b === o.band + 5 ? .72 : .52) - age(c, .5, 14), c.a, c.b);
    let t = (o.t ?? .60) + (hash(i, j, 6) - .5) * .12 - age(c, o.age ?? .75, 14) + (hash(c.a, c.b, 8) - .5) * .09 - Math.max(0, 1 - c.b / 12) * .16;
    if (x === 0 || y === 0) t -= .22; else if (x === 1 || y === 33) t += .07;
    if ((x === 6 || x === 26) && (y === 8 || y === 26)) t -= .40;           // tie holes
    return pick(r, t, c.a, c.b);
  };
  // the Hub's road: polished asphalt with a dashed centre line and solid edge lines, and paving slabs on the raised walks. walk(y), mid and edge are in tiles
  M.road = (asph, paint, pave, o) => c => {
    if (c.f) { c.g = .1; return pick(pave, (c.lb >= c.lh - 2 ? .78 : .42) + (hash(c.a >> 3, 2, 3) - .5) * .1, c.a, c.b); }   // kerb faces
    const x = c.a / 16, y = c.b / 16;
    if (o.walk(y)) { c.g = .12; const i = Math.floor(x / 1.5), u = c.a - Math.round(i * 24), v = ((c.b % 16) + 16) % 16; return pick(pave, (u === 0 || v === 0 ? .2 : .58) + (hash(i, Math.floor(y), 5) - .5) * .14 - Math.max(0, fbm(x * .3, y * .3, 41) - .6) * .5, c.a, c.b); }
    c.g = .32; const lane = Math.abs(y - o.mid) < .07 && ((x % 4) + 4) % 4 < 2.2, edge = o.edge.some(e => Math.abs(y - e) < .07);
    if (lane || edge) { const worn = fbm(x * 1.7, y * 3, 44) > .66; if (!worn) return pick(lane ? paint : pave, lane ? .7 : .92, c.a, c.b); }
    return pick(asph, .38 + (hash(c.a, c.b, 9) - .5) * .28 + (fbm(x * .5, y * .9, 45) - .5) * .18 - (Math.abs(((y - o.mid) % 3.5 + 3.5) % 3.5 - 1.75) < .35 ? .06 : 0), c.a, c.b);
  };
  M.brick = (r, mortar, o = {}) => c => {            // 8 x 5 texel bricks, each its own tone, sooty near the floor
    const row = Math.floor(c.b / 5), a = c.a + (row & 1 ? 4 : 0), i = Math.floor(a / 8), x = a - i * 8, y = c.b - row * 5, k = hash(i, row, 5), soot = Math.max(0, 1 - c.b / 22) * .20 + age(c, o.age ?? .7, 17);
    if (x === 0 || y === 0) return pick(mortar, .42 - soot * .7, c.a, c.b);
    if (k > .985) return pick(mortar, .12, c.a, c.b);
    return pick(k > .90 && o.odd ? o.odd : r, (o.t ?? .50) + (k - .5) * .44 + (y === 4 ? .14 : 0) + (x === 7 ? -.10 : 0) + (hash(c.a, c.b, 3) - .5) * .12 - soot, c.a, c.b);
  };
  M.grass = (r, o = {}) => c => {                    // mown lawn: blades, broad light and dark patches, and clover
    const x = c.a / 16, y = c.b / 16, n = fbm(x * .28, y * .28, 51), m = fbm(x * .9 + 4, y * .9, 53);
    const bl = hash(c.a, c.b >> 1, 1), bl2 = hash(c.a >> 1, c.b, 4); let t = (o.t ?? .58) + (n - .5) * .60 + (m - .5) * .30 + (bl > .72 ? .20 : bl < .22 ? -.20 : 0) + (bl2 > .86 ? .12 : 0) + (c.sh || 0) * 1.5;
    if (o.mow) t += (Math.floor((c.a + c.b) / o.mow) & 1) ? .07 : -.07;
    return pick(r, t, c.a, c.b);
  };
  M.sand = (r, o = {}) => c => {                     // wind ripples that bend round the dunes
    const x = c.a / 16, y = c.b / 16, w = fbm(x * .32, y * .32, 61) * 9, rp = Math.sin((x * .55 + y * 1.0) * 6.2 + w), n = fbm(x * .22, y * .22, 63);
    let t = (o.t ?? .58) + rp * .085 + (n - .5) * .34 + (hash(c.a, c.b, 2) - .5) * .13 + (c.sh || 0) * 1.9; if (hash(c.a, c.b, 9) > .994) t -= .3;
    return pick(r, t, c.a, c.b);
  };
  M.soil = (top, r) => c => {                        // cut edge of a lawn: turf, roots, earth, stones
    const d = c.b + 4 + Math.floor(hash(c.a, 1, 3) * 4); if (d > 4) return pick(top, .40 + (hash(c.a, c.b, 2) - .5) * .3, c.a, c.b);
    const st = H.noise(c.a * .28, c.b * .34, 9); if (st > .80) return pick(r, .86 - (st > .86 ? 0 : .2), c.a, c.b);
    return pick(r, .50 + c.b * .008 + (fbm(c.a / 14, c.b / 9, 7) - .5) * .7 + (hash(c.a, 4, 4) > .93 && c.b > -22 ? .25 : 0), c.a, c.b);
  };
  M.cut = r => c => r[0];                            // sliced top of a wall
})(typeof window !== 'undefined' ? window : globalThis);
