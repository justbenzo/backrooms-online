// Waterslides: the one round thing a room can have. room.tubes = [{ id, path, from, to, r, col, shut, posts, flare }]
// path: the curve the rider follows, the same points as the ride's. from, to: where along it there is tube. r: radius, its centre is r - .12 above the path.
// shut: closed stretches [[a, b]], the rest is an open trough. posts: distances with a leg under them, or a spacing. flare: the last mouth opens out. lip: how far the edges of the trough reach above its middle, in radians (less than 0: a shallow lane).
// The numbers here are used by the server too (what you bump into), so nothing in build, posts or grid may touch the page.
(function (g) {
  const H = g.HUM, T = H.tubes = {}, { HW, HH, ZH, SUB } = H, R = H.ramp, made = new WeakMap(), WALL = .07, LIP = .22, JOINT = 1.5;
  T.SEAT = .12;
  // moulded plastic: shadows lean to violet, lights to yellow or ice
  T.COL = {
    blue: R('0b1440 12296e 1a4a9c 2b76c4 56a8e2 a8e0fa'), yellow: R('4a1f10 8a4a10 c07e12 e6ae1e f8d548 fff4b0'), green: R('06261f 0c4a30 177540 34a04a 74c858 ccf49a'),
    red: R('3c0a1c 74142a ac2832 d84a3e f27e60 ffc8a4'), orange: R('4a1410 8c2e10 c45414 ea7c22 fba848 ffe0a0'), plum: R('140b2c 261848 3c2a66 5c4688 8a72b0 cdbce4'), aqua: R('06283a 0c5060 148088 32b0ac 78dcc8 d0fcec')
  };
  const WATER = R('1c6f84 48a8b4 8ad4d0 c8f4ea f4fffa');

  T.build = t => {
    let q = made.get(t); if (q) return q;
    const path = H.coop.path(t.path), from = t.from ?? 0, to = Math.min(t.to ?? path.len, path.len), r = t.r || .62, shut = t.shut || [], up = r - T.SEAT;
    const at = s => {
      const p = H.coop.sample(path, s), a = H.coop.sample(path, Math.max(0, s - .06)), b = H.coop.sample(path, Math.min(path.len, s + .06)); let x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      const h = Math.hypot(x, y) || 1, nx = y / h, ny = -x / h;                                        // n: level, to one side. b: up, square to the slope
      return { s, t: [x, y, z], n: [nx, ny, 0], b: [-x * z / h, -y * z / h, h], c: [p.x, p.y, p.z + up] };
    };
    return made.set(t, q = { t, path, from, to, r, at, shut: s => shut.some(([a, b]) => s >= a && s < b), flare: s => t.flare && s > to - .7 ? .2 * ((s - to + .7) / .7) ** 2 : 0, lip: t.lip ?? LIP, ramp: T.COL[t.col] || t.col }), q;
  };

  // legs, as boxes. floor(x, y) -> height
  T.posts = (t, floor, add) => {
    const q = T.build(t), list = Array.isArray(t.posts) ? t.posts : t.posts ? Array.from({ length: Math.floor((q.to - q.from) / t.posts) }, (_, i) => q.from + (i + .5) * t.posts) : [], steel = H.mats.solid(H.C.steel, .62, { n: .04 });
    for (const s of list) { const { c } = q.at(s), z = c[2] - q.r, f = floor(c[0], c[1]); if (f === null || z - f < .5) continue;
      add(c[0] - .08, c[1] - .08, f, c[0] + .08, c[1] + .08, z + .06, steel, { prop: 'post' }); add(c[0] - .2, c[1] - .2, f, c[0] + .2, c[1] + .2, f + .07, steel, { prop: 'post', noshadow: 1 }); add(c[0] - .26, c[1] - .26, z - .04, c[0] + .26, c[1] + .26, z + .05, steel, { prop: 'post', ghost: 1, noshadow: 1 }); }
  };

  // what it blocks and shades. Where a tube passes over itself the top winding is the one that throws the shadow
  T.grid = (t, gw, gh, fz, top, bot, solid) => {
    const q = T.build(t), hi = new Map(), n = Math.ceil((q.to - q.from) / .05);
    for (let k = 0; k <= n; k++) { const s = q.from + (q.to - q.from) * k / n, f = q.at(s), r = q.r + q.flare(s), shut = q.shut(s);
      const half = shut || q.lip > 0 ? r : r * Math.cos(q.lip); for (let u = -half + .02; u < half; u += .06) {
        const x = Math.floor((f.c[0] + f.n[0] * u) * SUB), y = Math.floor((f.c[1] + f.n[1] * u) * SUB); if (x < 0 || y < 0 || x >= gw || y >= gh) continue;
        const i = y * gw + x, h = Math.sqrt(r * r - u * u), a = f.c[2] - h, b = shut ? f.c[2] + h : Math.abs(u) > r * Math.cos(q.lip) - WALL - .05 ? f.c[2] + r * Math.sin(q.lip) : f.c[2] - Math.sqrt(Math.max(0, (r - WALL) ** 2 - u * u)), z = fz[i] < -90 ? 0 : fz[i];
        if ((shut ? b : f.c[2] + r * Math.sin(q.lip)) > z + .3 && a < z + 1.9) solid[i] = 1;
        const o = hi.get(i); if (!o) hi.set(i, [a, b]); else if (a <= o[1] + .02 && b >= o[0] - .02) { o[0] = Math.min(a, o[0]); o[1] = Math.max(b, o[1]); } else if (a > o[1]) { o[0] = a; o[1] = b; }
      } }
    for (const [i, [a, b]] of hi) if (b > top[i]) { top[i] = b; bot[i] = Math.max(0, a); }
  };

  // ---- drawing. Triangles into the room's own buffers: where each pixel is, which way it faces, how far down the slide it lies
  const V = [1, 1, .8], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], HALF = (() => { const v = [.42, .30, .86], l = Math.hypot(...v); return v.map(x => x / l); })();
  T.draw = (list, buf) => {
    const { PW, PH, ox, oy, dep, id, face, pos, first } = buf, N = PW * PH, info = new Map();          // pixel -> [nx, ny, nz, s, angle, kind, tube]
    const P = v => [(v[0] - v[1]) * HW + ox, (v[0] + v[1]) * HH - v[2] * ZH + oy];
    const tri = (A, B, C, ti, kind) => {
      const a = P(A), b = P(B), c = P(C), D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-6) return;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]) - .5)), x1 = Math.min(PW - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]) - .5)), y1 = Math.min(PH - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const X = x + .5, Y = y + .5, v = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / D, w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / D, u = 1 - v - w; if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const m = k => A[k] * u + B[k] * v + C[k] * w, px = m(0), py = m(1), i = y * PW + x; if (px + py <= dep[i]) continue;
        dep[i] = px + py; id[i] = first + ti; face[i] = 3; pos[i * 4] = px; pos[i * 4 + 1] = py; pos[i * 4 + 2] = m(2); info.set(i, [m(3), m(4), m(5), m(6), m(7), kind, ti]);
      }
    };
    const quad = (a, b, c, d, ti, kind) => { tri(a, b, c, ti, kind); tri(b, d, c, ti, kind); };
    list.forEach((t, ti) => {
      const q = T.build(t), { from, to, r } = q, M = 44, stops = []; let step = .1;
      for (let s = from; s < to - 1e-6; s += step) stops.push([s, 0]); stops.push([to, 0]);
      for (let s = from + .06; s < to; s += JOINT) for (const [d, o] of [[-.075, 0], [-.07, .055], [.07, .055], [.075, 0]]) if (s + d > from && s + d < to) stops.push([s + d, o]);      // the flanges that bolt two sections together
      for (const s of [to - .09, to - .085]) stops.push([s, s === to - .09 ? 0 : .06]); for (const st of stops) if (st[0] >= to - .085) st[1] = .06;
      for (const [a, b] of t.shut || []) for (const s of [a, b]) if (s > from && s < to) stops.push([s - 1e-4, 0], [s + 1e-4, 0]);
      stops.sort((a, b) => a[0] - b[0]);
      const ring = (f, rad, A, inner) => { const c = Math.cos(A), s = Math.sin(A), n = [0, 1, 2].map(k => f.n[k] * c + f.b[k] * s); return [f.c[0] + n[0] * rad, f.c[1] + n[1] * rad, f.c[2] + n[2] * rad, ...(inner ? n.map(v => -v) : n), f.s, A]; };
      const fr = stops.map(([s, o]) => ({ ...q.at(s), o, R: r + o + q.flare(s), I: r - WALL + q.flare(s), shut: q.shut(s) }));
      const span = shut => shut ? [-Math.PI / 2, Math.PI * 1.5] : [Math.PI - q.lip, Math.PI * 2 + q.lip];
      for (let k = 0; k < fr.length - 1; k++) {
        const a = fr[k], b = fr[k + 1]; if (b.s - a.s < 1e-7) continue; const [p0, p1] = span(a.shut), m = a.shut ? M : Math.ceil(M * .56);
        for (let j = 0; j < m; j++) { const A0 = p0 + (p1 - p0) * j / m, A1 = p0 + (p1 - p0) * (j + 1) / m, mid = (A0 + A1) / 2, n = [0, 1, 2].map(i => a.n[i] * Math.cos(mid) + a.b[i] * Math.sin(mid)), d = dot(n, V);
          if (d > -.12) quad(ring(a, a.R, A0), ring(a, a.R, A1), ring(b, b.R, A0), ring(b, b.R, A1), ti, 0);
          if (d < .12) quad(ring(a, a.I, A0, 1), ring(a, a.I, A1, 1), ring(b, b.I, A0, 1), ring(b, b.I, A1, 1), ti, 1); }
        if (!a.shut) for (const A of [p0, p1]) for (let j = 0; j < 8; j++) {                             // a rolled edge along both lips
          const bead = (f, e) => { const c = Math.cos(A), s = Math.sin(A), m = r - WALL / 2 + q.flare(f.s), o = [0, 1, 2].map(i => f.n[i] * c + f.b[i] * s), w = [0, 1, 2].map(i => f.n[i] * -s + f.b[i] * c), n = [0, 1, 2].map(i => o[i] * Math.cos(e) + w[i] * Math.sin(e)), z = .075 + f.o * .5; return [f.c[0] + o[0] * m + n[0] * z, f.c[1] + o[1] * m + n[1] * z, f.c[2] + o[2] * m + n[2] * z, ...n, f.s, A]; };
          const e0 = j / 4 * Math.PI, e1 = (j + 1) / 4 * Math.PI; quad(bead(a, e0), bead(a, e1), bead(b, e0), bead(b, e1), ti, 2); }
      }
      // the cut ends: both mouths, and wherever a closed stretch begins
      const cap = (f, dir) => { if (dot(f.t, V) * dir <= 0) return; const n = f.t.map(v => v * dir), [p0, p1] = span(f.shut), v = (A, rad) => { const q = ring(f, rad, A); return [q[0], q[1], q[2], ...n, f.s, A]; }; for (let j = 0; j < M; j++) { const A0 = p0 + (p1 - p0) * j / M, A1 = p0 + (p1 - p0) * (j + 1) / M; quad(v(A0, f.I), v(A1, f.I), v(A0, f.R), v(A1, f.R), ti, 2); } };
      cap(fr[0], -1); cap(fr[fr.length - 1], 1); for (let k = 1; k < fr.length; k++) if (fr[k].shut !== fr[k - 1].shut) fr[k].shut ? cap(fr[k], -1) : cap(fr[k - 1], 1);
    });
    for (const [i] of info) if (face[i] !== 3) info.delete(i);
    return info;
  };

  // colour of one pixel. Sets c.flow (0..1) where water runs
  T.paint = (t, n, s, A, kind, c, px, py) => {
    const q = T.build(t), r = q.ramp, pick = H.pick, j = ((s - q.from - .06) % JOINT + JOINT) % JOINT, jd = Math.min(j, JOINT - j), end = q.to - s; c.flow = 0;
    if (kind === 1) {                                                                                  // inside: the water runs down the middle, the walls are in shade
      const low = Math.abs(Math.atan2(Math.cos(A), -Math.sin(A))), shut = q.shut(s); let deep = 0; if (shut) { deep = end; for (const [a, b] of t.shut) if (s >= a && s < b) deep = Math.min(s - a, b - s); deep = Math.min(1, deep / 1.1); }
      const edge = .50 + .10 * Math.sin(s * 2.3) + .05 * Math.sin(s * 7.1 + 1);
      if (low < edge) { c.flow = 1 - .5 * deep; const foam = edge - low < .12; return pick(WATER, (foam ? .78 : .36 + .16 * H.noise(s * 1.2, low * 6, 5)) * (1 - .72 * deep), px, py); }
      return pick(r, Math.max(0, (jd < .035 ? .26 : .50) + .10 * n[2] - .5 * deep), px, py);
    }
    const hl = Math.sqrt(Math.max(1e-4, 1 - (HALF[0] * c.t[0] + HALF[1] * c.t[1] + HALF[2] * c.t[2]) ** 2)), k = (n[0] * HALF[0] + n[1] * HALF[1] + n[2] * HALF[2]) / hl;      // 1 on the line where a lamp overhead shines back at you
    if (kind === 2) return pick(r, .62 + .22 * n[2] + (k > .9 ? .16 : 0), px, py);
    let v = .47 + .20 * n[2] + (n[0] - n[1]) * .04 + (H.noise(s * .9, A * 1.3, 8) - .5) * .06;
    if (k > .90) v += .13; if (k > .985 && jd > .16 && H.hash(Math.floor(s * 3), 4, 6) > .10) v = 1; else if (k > .968) v += .12;
    if (jd < .075) v += .08; if (jd > .075 && jd < .125) v -= .20;                                     // a flange stands proud: lighter, with a dark line beside it
    if (jd < .04 && Math.abs(((A / (Math.PI / 5)) % 1 + 1) % 1 - .5) < .10) v -= .34;                  // its bolts
    if (n[2] < -.35) v -= .06;
    return pick(r, Math.max(0, v), px, py);
  };
})(typeof window !== 'undefined' ? window : globalThis);
