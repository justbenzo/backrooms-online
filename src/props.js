// Props are stacks of boxes. B(x,y,z, w,d,h, material, options) in prop space; origin = the prop's tile corner.
// options: {mx,my,mt: per-face material, ghost: no collision, noshadow, grp: emissive follows this light id}
// `dir` 0 = front faces +y (screen lower-left), 1 = front faces +x (screen lower-right), 2/3 = facing away.
(function (g) {
  const H = g.HUM, P = H.props, M = H.mats, C = H.C, S = M.solid;
  const blk = S(C.black, .45), chrome = S(C.steel, .8, { g: .3 }), rung = S(C.steel, .34), steel = S(C.steel, .5), white = S(C.white, .74);
  // face-dependent front panel: puts `art` on whichever visible face is the front
  const front = (dir, art) => dir === 0 ? { my: art } : dir === 1 ? { mx: art } : {};
  const pal = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.length === 4 ? v : [...v]]));

  P.chair = { size: [1, 1], make(B, o) {
    const m = S(o.ramp || C.amber, .55), d = o.dir | 0;
    for (const [x, y] of [[.18, .18], [.74, .18], [.18, .74], [.74, .74]]) B(x, y, 0, .07, .07, .62, steel, { noshadow: 1 });
    B(.14, .14, .60, .72, .72, .09, m);
    if (d === 0) B(.14, .14, .85, .72, .08, .55, m); else if (d === 1) B(.14, .14, .85, .08, .72, .55, m);
    else if (d === 2) B(.14, .78, .85, .72, .08, .55, m); else B(.78, .14, .85, .08, .72, .55, m);
  } };
  P.desk = { size: [2, 1], make(B, o) {
    const top = M.wood(o.ramp || C.grey, { t: .62 }), leg = S(C.black, .4), sw = (o.dir | 0) & 1, w = sw ? .92 : 1.9, d = sw ? 1.9 : .92;
    B(.05, .04, 1.02, w, d, .09, top);
    B(.09, .08, 0, sw ? .84 : .07, sw ? .07 : .84, 1.02, leg); B(sw ? .09 : 1.84, sw ? 1.82 : .08, 0, sw ? .84 : .07, sw ? .07 : .84, 1.02, leg);
    B(.09, .08, .45, sw ? .05 : 1.8, sw ? 1.8 : .05, .57, S(o.ramp || C.grey, .42));
  } };
  const CRT = ['................', '.gggggggggggg...', '.gGGGGGGGGGGg...', '.gGggggggGGGg...', '.gGGGGGGGGGGg...', '.gGgggGGGGGGg...', '.gGGGGGGGGGGg...', '.gggggggggggg...'];
  P.crt = { size: [1, 1], make(B, o) {                // sits on a desk: pass z
    const b = S(C.card, .74), d = o.dir | 0, on = o.on !== false;
    const scr = c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh; if (x < 1 || y < 2 || x >= w - 1 || y >= h - 1) return b(c);
      if (!on) { c.g = .4; return C.black[1]; } c.e = .85; const row = h - 1 - y, ln = H.hash(row, 4, o.seed | 0);
      return row % 2 && x > 1 && x < 2 + ln * (w - 4) ? [168, 236, 170] : [26, 74, 60]; };
    B(.2, .2, 0, .5, .5, .06, b); B(.13, .13, .06, .66, .66, .58, b, { ...front(d, scr), grp: o.grp });
    if (d === 0) B(.12, .86, 0, .68, .24, .05, S(C.card, .66)); else if (d === 1) B(.86, .12, 0, .24, .68, .05, S(C.card, .66));
  } };
  P.partition = { size: [1, 1], make(B, o) {          // cubicle screen: len tiles along x (axis 'x') or y
    const n = o.len || 2, f = S(o.ramp || C.mauve, .50, { n: .16 }), cap = S(C.grey, .72), z = o.h || 1.55;
    if (o.axis === 'y') { B(.42, 0, .1, .14, n, z - .1, f); B(.40, 0, z, .18, n, .07, cap); for (let i = 0; i <= n; i++) B(.40, Math.min(i, n - .1), 0, .18, .1, z, cap); }
    else { B(0, .42, .1, n, .14, z - .1, f); B(0, .40, z, n, .18, .07, cap); for (let i = 0; i <= n; i++) B(Math.min(i, n - .1), .40, 0, .1, .18, z, cap); }
  } };
  P.cabinet = { size: [1, 1], label: 'Filing cabinet', holds: { cap: 12, table: 'cabinet' }, make(B, o) {
    const r = o.ramp || C.steel, body = S(r, .52), f = c => { const y = c.lb % 13; c.g = .08; if (y < 1) return r[0]; if (y === 9 && Math.abs(c.la - c.lw / 2) < 2.2) return C.white[3]; return H.pick(r, y === 12 ? .74 : .58, c.a, c.b); };
    B(.08, .08, 0, .84, .84, o.h || 2.0, body, front(o.dir | 0, f));
  } };
  P.vending = { size: [1, 1], make(B, o) {
    const r = C.red, cols = [C.amber, C.green, C.blue, C.red, C.white, C.mauve];
    const f = c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh;
      if (y > h - 9) { c.e = .9; return y === h - 8 || x < 1 || x >= w - 1 ? C.red[2] : (H.hash(x >> 1, y >> 1, 2) > .55 ? [255, 244, 214] : [232, 92, 70]); }
      if (x >= w - 5) { c.e = y > 24 && y < 30 ? .8 : 0; return y > 24 && y < 30 ? [255, 190, 90] : y < 22 && y > 14 && x > w - 4 ? C.black[0] : C.red[1]; }
      if (y < 10) return y > 3 && y < 8 && x > 1 ? C.black[0] : C.red[1];
      if (x < 1 || y === 10) return C.red[1];
      c.e = .62; const sh = (y - 11) % 9; if (sh === 0) return C.grey[1]; const k = x % 3, row = (y - 11) / 9 | 0; if (sh > 6 || k === 2) return [58, 66, 74];
      if (H.hash(x / 3 | 0, row, 41) < .22) return [44, 50, 58]; const q = cols[(H.hash(x / 3 | 0, row, 9) * 6) | 0]; return q[sh === 6 ? 4 : k ? 2 : 3]; };
    B(.02, .06, 0, .96, .88, 2.5, S(r, .40), { ...front(o.dir | 0, f), grp: o.grp });
  } };
  P.cooler = { size: [1, 1], make(B) { B(.26, .26, 0, .5, .5, 1.35, white); B(.30, .30, 1.35, .42, .42, .62, S(C.blue, .82, { g: .35, n: .02 })); B(.34, .74, .95, .12, .10, .1, S(C.red, .6)); B(.54, .74, .95, .12, .10, .1, S(C.blue, .6)); } };
  P.plant = { size: [1, 1], make(B, o) {
    B(.30, .30, 0, .42, .42, .52, S(o.pot || C.card, .56)); B(.35, .35, .5, .32, .32, .04, S(C.wood, .2));
    const dead = o.dead, r = dead ? C.card : C.green;
    for (let i = 0; i < 26; i++) { const a = i * 2.4, q = .06 + .40 * ((i * 7 % 26) / 26), z = .62 + 1.25 * (1 - q * 1.25) * (.45 + .55 * H.hash(i, 2, o.seed | 0)) - (dead ? .3 * q : 0);
      B(.46 + Math.cos(a) * q, .46 + Math.sin(a) * q, z, .17, .17, .10, S(r, .34 + .45 * H.hash(i, 5, 3)), { ghost: 1, noshadow: i % 3 ? 1 : 0 }); }
    B(.48, .48, .5, .06, .06, .9, S(C.wood, .5), { ghost: 1 });
  } };
  P.box = { size: [1, 1], label: 'Cardboard box', holds: { cap: 8, table: 'box' }, make(B, o) { const m = c => { const x = c.f ? c.la : c.lb; return Math.abs((c.f === 0 ? c.la : c.la) - c.lw / 2) < 1.2 ? C.card[4] : c.f && c.lb === c.lh - 1 ? C.card[4] : H.pick(C.card, .52 + (H.hash(c.a, c.b, 1) - .5) * .1, c.a, c.b); };
    B(.1, .12, 0, .78, .7, .6, m); if (o.stack > 1) B(.18, .2, .6, .62, .56, .5, m); if (o.stack > 2) B(.26, .24, 1.1, .5, .5, .4, m); } };
  P.bench = { size: [2, 1], make(B, o) { const sw = o.dir & 1, m = M.wood(o.ramp || C.wood, { t: .64 }); for (let i = 0; i < 4; i++) sw ? B(.14 + i * .18, .06, .55, .14, 1.88, .08, m) : B(.06, .14 + i * .18, .55, 1.88, .14, .08, m);
    for (const q of [.22, 1.66]) sw ? B(.18, q, 0, .6, .1, .55, chrome) : B(q, .18, 0, .1, .6, .55, chrome); } };
  P.lamp = { size: [1, 1], make(B, o) { const sh = c => { c.e = .95; return H.pick(C.amber, .70 + .28 * (1 - Math.abs(c.la / c.lw - .5) * 1.6), c.a, c.b); };
    B(.34, .34, 0, .32, .32, .07, S(C.wood, .4)); B(.47, .47, .07, .06, .06, 1.75, S(C.amber, .45), { noshadow: 1 }); B(.24, .24, 1.75, .52, .52, .52, sh, { grp: o.grp, noshadow: 1, ghost: 1 }); } };
  P.sofa = { size: [2, 1], make(B, o) { const m = S(o.ramp || C.green, .46, { n: .1 }), hi = S(o.ramp || C.green, .60, { n: .1 }), sw = o.dir & 1;
    if (sw) { B(.05, .02, .12, .9, 1.96, .42, m); B(.05, .02, .5, .28, 1.96, .72, m); B(.05, .02, .5, .9, .24, .34, m); B(.05, 1.74, .5, .9, .24, .34, m); B(.33, .28, .54, .6, .70, .14, hi); B(.33, 1.01, .54, .6, .70, .14, hi); }
    else { B(.02, .05, .12, 1.96, .9, .42, m); B(.02, .05, .5, 1.96, .28, .72, m); B(.02, .05, .5, .24, .9, .34, m); B(1.74, .05, .5, .24, .9, .34, m); B(.28, .33, .54, .70, .6, .14, hi); B(1.01, .33, .54, .70, .6, .14, hi); } } };
  P.tv = { size: [1, 1], make(B, o) { const b = S(C.wood, .42), f = c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh; if (x < 1 || y < 2 || x >= w - 4 || y >= h - 1) return x >= w - 3 && x < w - 1 && y % 3 === 1 ? C.amber[3] : b(c); c.e = .9; const n = H.hash(x, y, 5); return n > .6 ? [214, 226, 238] : n > .3 ? [120, 138, 158] : [44, 52, 72]; };
    B(.12, .12, 0, .78, .76, .5, S(C.wood, .3)); B(.08, .1, .5, .86, .72, .72, b, { ...front(o.dir | 0, f), grp: o.grp }); B(.4, .4, 1.22, .04, .04, .4, chrome, { ghost: 1, noshadow: 1 }); B(.56, .4, 1.22, .04, .04, .3, chrome, { ghost: 1, noshadow: 1 }); } };
  P.bin = { size: [1, 1], label: 'Bin', holds: { cap: 4, table: 'bin' }, make(B) { B(.28, .28, 0, .42, .42, .62, c => c.f && c.la % 2 ? C.grey[1] : C.grey[2]); B(.32, .32, .60, .34, .34, .03, S(C.white, .6)); } };
  P.wetsign = { size: [1, 1], make(B) { const m = M.art(['.yyyyy.', 'yyyyyyy', 'yykkkyy', 'yyykyyy', 'yykykyy', 'yyyyyyy', 'yykkkyy', 'yyyyyyy', 'yykkkyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy'], { y: C.amber[3], k: C.black[1] }, S(C.amber, .72)); B(.3, .36, 0, .44, .06, .88, m); B(.3, .56, 0, .44, .06, .84, m); B(.3, .40, .84, .44, .18, .05, S(C.amber, .8)); } };
  // --- pool
  P.ladder = { size: [1, 1], float: 1, make(B, o) { const a = o.dir & 1; for (const q of [.22, .70]) { if (a) { B(.0, q, -1.3, .07, .07, 2.15, rung, { ghost: 1, noshadow: 1 }); B(-.5, q, .78, .57, .07, .07, rung, { ghost: 1, noshadow: 1 }); B(-.5, q, 0, .07, .07, .8, rung, { noshadow: 1 }); } else { B(q, .0, -1.3, .07, .07, 2.15, rung, { ghost: 1, noshadow: 1 }); B(q, -.5, .78, .07, .57, .07, rung, { ghost: 1, noshadow: 1 }); B(q, -.5, 0, .07, .07, .8, rung, { noshadow: 1 }); } }
    for (let z = -1.1; z < -.1; z += .3) a ? B(0, .22, z, .07, .5, .05, rung, { ghost: 1, noshadow: 1 }) : B(.22, 0, z, .5, .07, .05, rung, { ghost: 1, noshadow: 1 }); } };
  P.ring = { size: [1, 1], float: 1, make(B, o) { const z = o.z ?? -.12; for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, r = .42; B(.5 + Math.cos(a) * r - .12, .5 + Math.sin(a) * r - .12, z - .06, .24, .24, .20, S((i / 2.5 | 0) & 1 ? C.red : C.white, .62, { n: .02, g: .12 }), { ghost: 1 }); } } };
  P.lounger = { size: [1, 2], make(B, o) { const m = c => (c.f === 0 ? (c.lb >> 1) & 1 : 1) ? C.white[3] : C.blue[3]; if (o.dir & 1) { B(.5, .14, .34, 1.4, .68, .07, m); B(.12, .14, .40, .42, .68, .10, m); B(.02, .14, .50, .24, .68, .22, m); for (const [x, y] of [[.2, .16], [.2, .74], [1.75, .16], [1.75, .74]]) B(x, y, 0, .06, .06, .36, chrome, { noshadow: 1 }); } else { B(.14, .5, .34, .68, 1.4, .07, m); B(.14, .12, .40, .68, .42, .10, m); B(.14, .02, .50, .68, .24, .22, m); for (const [x, y] of [[.16, .2], [.74, .2], [.16, 1.75], [.74, 1.75]]) B(x, y, 0, .06, .06, .36, chrome, { noshadow: 1 }); } } };
  P.rail = { size: [1, 1], make(B, o) { const n = o.len || 2; if (o.axis === 'y') { B(.46, 0, .92, .07, n, .07, chrome, { noshadow: 1 }); for (let i = 0; i <= n; i++) B(.46, Math.min(i, n - .07), o.z0 ?? 0, .07, .07, .94 - (o.z0 ?? 0), chrome, { noshadow: 1 }); } else { B(0, .46, .92, n, .07, .07, chrome, { noshadow: 1 }); for (let i = 0; i <= n; i++) B(Math.min(i, n - .07), .46, o.z0 ?? 0, .07, .07, .94 - (o.z0 ?? 0), chrome, { noshadow: 1 }); } } };
  P.arch = { size: [4, 1], float: 1, make(B, o, th) {               // round-headed opening in a free-standing wall, stepped in 1/8 tiles
    const n = o.len || 4, h = th.wallH, m = th.wall, cut = M.cut(th.cutRamp), R = n / 2 - .5, spring = h - .55 - R * .9;
    for (let i = 0; i < n * 8; i++) { const u = (i + .5) / 8 - n / 2, z = Math.abs(u) >= R ? 0 : spring + Math.sqrt(Math.max(0, 1 - (u / R) ** 2)) * R * .9; if (o.axis === 'y') B(0, i / 8, z + (o.z0 || 0) * (z === 0), 1, .125, h - z - (o.z0 || 0) * (z === 0), m, { mt: cut, wall: 1 }); else B(i / 8, 0, z + (o.z0 || 0) * (z === 0), .125, 1, h - z - (o.z0 || 0) * (z === 0), m, { mt: cut, wall: 1 }); } } };
  P.phone = { size: [1, 1], make(B, o) { B(.3, .3, 0, .4, .4, 1.1, steel); B(.2, .2, 1.1, .6, .6, .9, S(C.black, .55), front(o.dir | 0, M.art(['.........', '.kkk.www.', '.kbk.www.', '.kbk.....', '.kbk.g.g.', '.kbk.ggg.', '.kbk.g.g.', '.kbk.ggg.', '.kbk.....', '.kkk.yyy.', '..c......', '..c......'], { k: C.black[4], b: C.black[2], w: [...C.amber[4], .5], g: C.steel[4], y: C.amber[2], c: C.steel[2] }, S(C.steel, .4)))); } };

  // --- store rooms and service tunnels
  const PAINT = { red: C.red, blue: C.blue, green: C.green, amber: C.amber, grey: C.steel };
  P.crate = { size: [1, 1], label: 'Crate', holds: { cap: 24, table: 'crate' }, make(B, o) {   // big timber packing case. s: size, stack: another on top
    const r = C.wood, f = c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh, e = x < 2 || x >= w - 2 || y < 2 || y >= h - 2; if (c.f === 0) return H.pick(r, (c.a % 4 === 0 ? .40 : .70) + (H.hash(c.a >> 2, 3, 3) - .5) * .2 - (e ? .12 : 0), c.a, c.b); const d = Math.abs(x / w - y / h) < .07 && !e; if (e || d) return H.pick(r, (x === 0 || y === h - 1 ? .92 : .72) + (H.hash(c.a, c.b, 4) - .5) * .1, c.a, c.b); if (x === 2 || y === h - 3) return r[0]; return H.pick(r, (y % 5 === 0 ? .22 : .46) + (H.hash(c.a >> 1, y / 5 | 0, 5) - .5) * .25, c.a, c.b); };
    const s = o.s || .92; B(.04, .04, 0, s, s, s * .98, f); if (o.stack > 1) B(.12, .06, s * .98, s * .82, s * .82, s * .78, f); } };
  P.racking = { size: [3, 1], label: 'Shelves', holds: { cap: 30, table: 'shelf' }, make(B, o) {   // steel shelving, mostly empty
    const n = o.len || 3, sw = o.dir & 1, b = S(C.blue, .42), d = S(C.amber, .52), put = (u, v, z, w, e, h, m, q) => sw ? B(v, u, z, e, w, h, m, q) : B(u, v, z, w, e, h, m, q);
    for (let i = 0; i <= n; i++) for (const v of [.08, .80]) put(Math.min(i, n - .09), v, 0, .09, .09, 2.7, b, { noshadow: 1 });
    for (const z of [.22, 1.06, 1.92]) { put(0, .08, z, n, .81, .06, S(C.steel, .5)); put(0, .84, z - .07, n, .05, .10, d, { noshadow: 1 }); }
    for (let i = 0; i < n * 2; i++) for (let k = 0; k < 3; k++) { const q = H.hash(i, k, o.seed | 0); if (q < (o.bare ?? .50)) continue; const h = .28 + .34 * H.hash(i, k, 7), w = .30 + .12 * H.hash(k, i, 8); put(i / 2 + .06, .16, [.28, 1.12, 1.98][k], w, .52, h, S(q > .90 ? C.steel : q > .80 ? C.green : C.card, .5 + (q - .7) * .4, { n: .08 })); } } };
  P.bookcase = { size: [2, 1], label: 'Bookcase', make(B, o) { const n = 1.9, f = c => { const x = c.la, y = c.lb, s = y % 13; if (x < 1 || x >= c.lw - 1 || s < 2) return H.pick(C.wood, .46, c.a, c.b); const i = x >> 1, r = y / 13 | 0, k = H.hash(i, r, o.seed | 0), h = 7 + (k * 5 | 0); if (k < .10 || s - 2 >= h) return C.wood[0]; const q = [C.red, C.green, C.blue, C.card, C.mauve, C.amber][Math.floor(H.hash(i, r, 9) * 6)]; return H.pick(q, (x & 1 ? .50 : .32) + (s === h - 1 || s === 4 ? .22 : 0), c.a, c.b); }; o.dir & 1 ? B(.04, .05, 0, .5, n, 2.65, M.wood(C.wood), { mx: f }) : B(.05, .04, 0, n, .5, 2.65, M.wood(C.wood), { my: f }); } };
  P.table = { size: [2, 1], label: 'Coffee table', make(B, o) { const m = M.wood(C.wood, { t: .6 }); B(.15, .12, .42, 1.5, .76, .08, m); for (const [x, y] of [[.2, .16], [1.52, .16], [.2, .76], [1.52, .76]]) B(x, y, 0, .08, .08, .42, S(C.wood, .3), { noshadow: 1 }); } };
  P.drum = { size: [1, 1], label: 'Drum', make(B, o) { const r = PAINT[o.paint] || C.blue, m = c => { const y = c.lb; c.g = .1; return H.pick(r, (y === 9 || y === 19 ? .86 : y === 8 || y === 18 ? .18 : .46) + (c.la / c.lw - .5) * (c.f === 2 ? -.2 : .2) - Math.max(0, H.fbm(c.a / 9, c.b / 14, 5) - .56) * 1.4, c.a, c.b); }, t = S(r, .62); B(.22, .12, 0, .56, .76, 1.35, m, { mt: t }); B(.12, .22, 0, .76, .56, 1.35, m, { mt: t }); B(.16, .16, 0, .68, .68, 1.35, m, { mt: t }); B(.54, .30, 1.35, .12, .12, .04, steel); } };
  P.pallet = { size: [1, 1], make(B) { const m = M.wood(C.card, { t: .5 }); for (const v of [.04, .42, .80]) B(.02, v, 0, .96, .14, .10, S(C.wood, .3), { noshadow: 1 }); for (let i = 0; i < 5; i++) B(.02 + i * .2, .02, .10, .15, .96, .05, m); } };
  P.grate = { size: [1, 1], make(B) { B(.10, .10, 0, .80, .80, .025, c => c.f === 0 && (c.lb % 3 === 1) ? C.black[0] : H.pick(C.steel, .36 + (H.hash(c.a, c.b, 5) - .5) * .12, c.a, c.b), { noshadow: 1 }); } };      // a floor grate, flush: steam comes up through it on Level 2
  P.toolbox = { size: [1, 1], label: 'Toolbox', holds: { cap: 8, table: 'tools' }, make(B, o) { const r = C.red; B(.16, .28, 0, .68, .40, .34, c => c.f && c.lb === 5 ? r[0] : c.f && Math.abs(c.la - c.lw / 2) < 1.6 && c.lb > 2 && c.lb < 6 ? C.steel[4] : H.pick(r, .54 + (H.hash(c.a, c.b, 3) - .5) * .1, c.a, c.b)); B(.26, .44, .34, .05, .06, .12, blk); B(.68, .44, .34, .05, .06, .12, blk); B(.26, .44, .46, .47, .06, .05, blk); } };
  P.steps = { size: [1, 1], label: 'Stepladder', make(B) { const m = S(C.amber, .56), t = S(C.steel, .6); for (const y of [.18, .74]) { for (let k = 0; k < 8; k++) { B(.12 + k * .05, y, k * .22, .07, .07, .24, m, { noshadow: k % 2 }); B(.86 - k * .035, y, k * .22, .05, .05, .24, t, { noshadow: 1 }); } } for (const [x, z] of [[.18, .36], [.28, .80], [.38, 1.24]]) B(x, .18, z, .16, .62, .05, t); B(.42, .16, 1.74, .26, .68, .06, m); } };
  P.boiler = { size: [2, 2], label: 'Boiler', make(B, o) {   // fire behind a grate, pipes out of the top
    const r = C.steel, m = c => { const y = c.lb % 14; c.g = .06; if (y === 0) return r[0]; if (y === 13 && c.a % 4 === 0) return r[4]; return H.pick(r, .40 + (c.la / c.lw - .5) * .12 - Math.max(0, H.fbm(c.a / 14, c.b / 20, 5) - .5) * 1.1, c.a, c.b); };
    const f = c => { const x = c.la - c.lw / 2, y = c.lb; if (Math.abs(x) < 8 && y > 5 && y < 18) { if (Math.abs(x) >= 7 || y === 6 || y === 17) return C.black[2]; if ((Math.floor(x + 20) % 3) === 0) return C.black[1]; c.e = 1; return H.pick(R3, 1 - (y - 6) / 12 + (H.hash(x | 0, y, 3) - .5) * .4, c.a, c.b); } const gx = Math.hypot(x, y - 28); if (gx < 4) return gx > 3 ? C.black[1] : x > 0 && y > 28 ? C.red[3] : C.white[4]; return m(c); };
    B(.12, .12, 0, 1.76, 1.76, 2.3, m, { ...front(o.dir | 0, f), grp: o.grp }); B(.3, .3, 2.3, 1.4, 1.4, .28, S(r, .5)); B(.7, .7, 2.58, .42, .42, 1.0, S(r, .34)); B(1.3, .5, 2.58, .2, .2, 1.0, S(C.red, .4)); } };
  const R3 = H.ramp('a02810 e05a18 ffa030 ffe080');
  // --- out of doors
  P.doorway = { size: [2, 1], label: 'Doorway', make(B, o) {   // a door frame standing on its own. Through it, whatever `sky` says
    const m = S(C.white, .80), sw = o.dir & 1, put = (u, v, z, w, d, h, q, e) => sw ? B(v, u, z, d, w, h, q, e) : B(u, v, z, w, d, h, q, e), f = c => { const x = c.la, y = c.lb, hz = 15 + Math.round(2 * Math.sin(x * .28 + (o.seed | 0))); c.e = o.glow ?? .9; if (y < hz) return H.pick(o.land || C.green, .34 + y / hz * .34 + (H.hash(x, y, 3) - .5) * .2, c.a, c.b); if (H.fbm(x / 9 + (o.seed | 0), y / 5, 7) > .60) return H.pick(o.sky || C.blue, 1, c.a, c.b); return H.pick(o.sky || C.blue, .84 - (y - hz) / c.lh * .42, c.a, c.b); };
    put(.16, .38, 0, .18, .24, 2.8, m); put(1.66, .38, 0, .18, .24, 2.8, m); put(.16, .38, 2.8, 1.68, .24, .22, m); put(.34, .48, 0, 1.32, .05, 2.8, f, { grp: o.grp, noshadow: 1 }); } };
  P.swing = { size: [4, 2], label: 'Swing', make(B, o) {     // one seat hangs straight, one does not. bare: leave the straight one off, the opening swings it. wide: chains further apart, for a suit
    const m = S(C.red, .52), ch = S(C.steel, .6), n = 12; for (const x of [.2, 3.7]) for (let k = 0; k < n; k++) { const z = k * 2.5 / n, d = .72 * (1 - k / n); B(x, .95 - d, z, .10, .10, 2.6 / n, m, { noshadow: k % 2 }); B(x, .95 + d, z, .10, .10, 2.6 / n, m, { noshadow: k % 2 }); } B(.1, .93, 2.48, 3.8, .13, .13, m);
    for (const [x, sw] of [[.9, 0], [2.35, o.out ?? .8]]) { if (o.bare && !sw) continue; const e = o.wide || 0; for (const q of [-e, .62 + e]) for (let k = 0; k < 14; k++) { const t = k / 14; B(x + q, .96 + sw * t, 2.46 - t * (1.82 - sw * .62) - .14, .05, .05, .15, ch, { ghost: 1, noshadow: 1 }); } B(x - .04 - e, .84 + sw, .60 + sw * .62, .76 + e * 2, .28, .07, blk, { ghost: 1 }); } } };
  P.fence = { size: [1, 1], make(B, o) { const n = o.len || 3, m = S(C.white, .78), y = o.axis === 'y'; for (const z of [.34, .74]) y ? B(.46, 0, z, .05, n, .09, m, { noshadow: 1 }) : B(0, .46, z, n, .05, .09, m, { noshadow: 1 }); for (let i = 0; i < n * 4; i++) { const h = .98 + (i % 4 === 0 ? .14 : 0); y ? B(.51, i / 4 + .06, .02, .05, .13, h, m) : B(i / 4 + .06, .51, .02, .13, .05, h, m); } } };
  P.postbox = { size: [1, 1], label: 'Letterbox', make(B, o) { B(.46, .46, 0, .10, .10, 1.05, M.wood(C.wood)); B(.30, .22, 1.05, .40, .60, .34, S(C.blue, .50), { mt: S(C.blue, .66) }); B(.68, .54, 1.18, .05, .06, .26, S(C.red, .62), { ghost: 1 }); } };
  // a tall steel ladder up the side of something. h: how high. Clicking it is a ride (see game.js)
  P.climb = { size: [1, 1], label: 'Ladder', make(B, o) { const h = o.h || 3, a = o.dir & 1, r = c => (c.lb % 7 === 0 ? C.steel[4] : C.steel[1]); for (const q of [.18, .74]) a ? B(.42, q, 0, .08, .08, h + .9, chrome) : B(q, .42, 0, .08, .08, h + .9, chrome); a ? B(.44, .22, .2, .04, .56, h + .5, r, { ghost: 1, noshadow: 1 }) : B(.22, .44, .2, .56, .04, h + .5, r, { ghost: 1, noshadow: 1 }); } };
  // the top of a slide or a diving board: two chrome posts and a bar to hold before you go
  P.slidetop = { size: [1, 1], label: 'Slide', make(B, o) { const a = o.dir & 1; for (const q of [.12, .82]) a ? B(.4, q, 0, .07, .07, 1.0, chrome, { noshadow: 1 }) : B(q, .4, 0, .07, .07, 1.0, chrome, { noshadow: 1 }); a ? B(.4, .12, .95, .07, .77, .07, chrome, { ghost: 1 }) : B(.12, .4, .95, .77, .07, .07, chrome, { ghost: 1 }); } };
  // painted steel railing. len: how long, rise: how far it climbs on the way, dir 0 along x, 1 along y
  P.railing = { size: [1, 1], make(B, o) { const n = o.len || 1, up = o.rise || 0, h = .92, k = Math.max(1, Math.round(n * (up ? 4 : 1))), m = c => H.pick(H.tubes.COL.yellow, c.f === 0 ? .86 : c.f === 1 ? .56 : .70, c.a, c.b), a = o.dir & 1, put = (u, z, l, d, t, q) => a ? B(0, u, z, d, l, t, m, { noshadow: 1, ...q }) : B(u, 0, z, l, d, t, m, { noshadow: 1, ...q });
      for (let i = 0; i < k; i++) { const u = n * i / k, z = up * (i + .5) / k; for (const q of [h, .46]) put(u, z + q, n / k, .06, .06, { ghost: 1 }); }
      const posts = Math.max(1, Math.round(n)); for (let i = 0; i <= posts; i++) { const u = Math.min(n - .07, n * i / posts); put(u, up * Math.min(1, u / n) - (up ? .12 : 0), .07, .07, h + (up ? .14 : .02), {}); } } };
  // a lever on a spring: it only stays down while somebody leans on it
  P.lever = { size: [1, 1], label: 'Lever', make(B, o) { const y = H.tubes.COL.yellow, r = H.tubes.COL.red, m = (R, t) => c => H.pick(R, t + (c.f === 0 ? .18 : c.f === 1 ? -.12 : 0), c.a, c.b); B(.26, .26, 0, .48, .48, .12, m(y, .5)); B(.34, .34, .12, .32, .32, .62, c => (c.la + c.lb >> 2) & 1 && c.f ? C.ink ? C.ink[1] : C.steel[0] : H.pick(y, c.f === 1 ? .55 : .7, c.a, c.b)); B(.30, .30, .74, .40, .40, .08, m(C.steel, .6)); for (let k = 0; k < 6; k++) B(.46 + k * .045, .46, .82 + k * .12, .08, .08, .14, m(C.steel, .75), { noshadow: 1 }); B(.68, .42, 1.50, .17, .17, .17, m(r, .62)); } };
  // an arrow painted on the bottom of a pool, worn off in places. dir: 0 +x, 1 +y, 2 -x, 3 -y
  P.flowarrow = { size: [2, 2], label: 'Arrow', make(B, o) {
    const ink = c => H.pick(H.tubes.COL.yellow, .74 + H.hash(c.la >> 1, c.lb >> 1, 5) * .24, c.a, c.b), put = (u, v, l, w) => { const r = [[u, v, l, w], [1 - v - w / 2 - .5 + .5 + w / 2 - w, u, w, l], [2 - u - l, v, l, w], [1 - v - w, 2 - u - l, w, l]][o.dir || 0], k = (o.dir || 0) & 1 ? [.5, 0] : [0, .5]; B(r[0] + k[0], r[1] + k[1], 0, r[2], r[3], .015, ink, { noshadow: 1 }); };
    put(.25, .41, .85, .18); for (let k = 0; k < 8; k++) put(1.06 + k * .0625, .5 - (8 - k) * .0625, .07, (8 - k) * .125); } };
  // the frame you sit down under at the top of a slide. col: the slide's colour
  P.slidegate = { size: [1, 1], label: 'Slide', make(B, o) { const r = H.tubes.COL[o.col || 'yellow'], m = c => H.pick(r, c.f === 0 ? .9 : c.f === 1 ? .5 : .68, c.a, c.b), a = o.dir & 1, put = (u, z, l, t, d = .1) => a ? B(.45, u, z, d, l, t, m, { noshadow: 1, ghost: z > .5 }) : B(u, .45, z, l, d, t, m, { noshadow: 1, ghost: z > .5 }); put(-.1, 0, .1, 1.5); put(1.0, 0, .1, 1.5); put(-.1, 1.5, 1.2, .12); } };
  // a light switch on a post, the kind that works a whole hall
  P.switch = { size: [1, 1], label: 'Light switch', make(B, o) { B(.42, .42, 0, .14, .14, 1.0, steel); B(.30, .36, 1.0, .38, .26, .42, c => c.f && c.lb > 3 && c.lb < 6 && c.la > 3 && c.la < 9 ? C.amber[4] : C.steel[c.f ? 2 : 3], { grp: o.grp }); } };
  P.lintel = { size: [1, 1], float: 1, make(B, o, th) { const n = o.len || 2, z = o.z ?? 2.5, cut = M.cut(th.cutRamp); o.axis === 'y' ? B(0, 0, z, 1, n, th.wallH - z, th.wall, { mt: cut, wall: 1 }) : B(0, 0, z, n, 1, th.wallH - z, th.wall, { mt: cut, wall: 1 }); } };
  P.cactus = { size: [1, 1], label: 'Cactus', make(B, o) { const m = c => H.pick(C.green, (c.la % 3 === 0 ? .18 : .46) + (H.hash(c.a, c.b, 2) > .9 ? .4 : 0), c.a, c.b), h = o.h || 1.9; B(.36, .36, 0, .30, .30, h, m); B(.66, .42, h * .42, .26, .18, .18, m); B(.78, .42, h * .42, .18, .18, .74, m); if (h > 1.6) { B(.08, .42, h * .56, .30, .18, .18, m); B(.08, .42, h * .56, .18, .18, .56, m); } } };

  // --- things fixed to a far wall. W(u,z,w,h,out,material,options): u runs left -> right on screen
  const X = H.walls;
  X.door = { w: 1.6, make(W, o) {
    const r = o.ramp || C.white, fr = o.frame || C.white, leaf = c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh; c.g = .1; const px = Math.min(x - 3, w - 4 - x), pa = y > 4 && y < 20 ? Math.min(y - 5, 19 - y) : y > 24 && y < h - 4 ? Math.min(y - 25, h - 5 - y) : -1;
      if (x >= w - 4 && x < w - 2 && y > 20 && y < 24) return C.amber[y === 23 ? 4 : 3];
      if (px >= 0 && pa >= 0 && (px === 0 || pa === 0)) return r[x - 3 === 0 || (pa === 0 && (y === 19 || y === h - 5)) ? 1 : 4];
      return H.pick(r, .60 + (H.noise(c.a * .3, c.b * .1, 3) - .5) * .2 - (y < 5 ? .14 : 0), c.a, c.b); };
    W(0, 0, 1.6, 2.9, .05, S(fr, .66)); W(.14, 0, 1.32, 2.74, .07, o.open ? c => { c.g = 0; return C.black[0]; } : leaf);      // open: the leaf is gone (a Short draws it swinging), only the dark behind
    if (o.no) W(.6, 2.2, .4, .2, .09, M.art(['......', '.k.kk.', '......', '......'], { k: C.wood[0] }, S(C.amber, .7)));
  } };
  const GL = { E: ['xxx', 'x..', 'xx.', 'x..', 'xxx'], X: ['x.x', 'x.x', '.x.', 'x.x', 'x.x'], I: ['xxx', '.x.', '.x.', '.x.', 'xxx'], T: ['xxx', '.x.', '.x.', '.x.', '.x.'] };
  X.exit = { w: 1.2, make(W, o) { const m = c => { const x = c.la - 2, y = c.lh - 3 - c.lb, i = x >> 2, k = x & 3, on = i >= 0 && i < 4 && y >= 0 && y < 5 && k < 3 && GL['EXIT'[i]][y][k] === 'x'; c.e = on ? 1 : .42; return on ? [236, 255, 226] : [34, 140, 84]; }; W(0, 2.62, 1.2, .46, .12, m, { grp: o.grp, mt: S(C.black, .4), side: S(C.black, .4) }); } };
  X.picture = { w: 1, make(W, o) { const w = o.w || 1, h = o.h || .8, z = o.z || 1.35, p = c => { const x = c.la / c.lw, y = c.lb / c.lh, k = o.seed | 0, hz = .34 + .05 * Math.sin(x * 5 + k); c.g = .2; if (c.la < 1 || c.lb < 1 || c.la >= c.lw - 1 || c.lb >= c.lh - 1) return C.white[3]; if (y > hz) return H.pick(o.sky || C.amber, .5 + (y - hz) * .6, c.a, c.b); return H.pick(o.land || C.green, .30 + y * .9, c.a, c.b); }; W(0, z, w, h, .05, S(o.frame || C.wood, .6)); W(.07, z + .07, w - .14, h - .14, .07, p); } };
  X.window = { w: 2, make(W, o) { const w = o.w || 2, z = o.z ?? 1.1, h = o.h || 1.4, m = c => { const y = c.lb / c.lh; if (o.dark) { c.g = .2; return H.pick(C.black, .30 + .12 * H.noise(c.a * .3, c.b * .1, 3) + (Math.abs(c.la - c.lb * .6 - 3) < 1 ? .12 : 0), c.a, c.b); } c.e = o.e ?? .95; return H.pick(o.sky || C.blue, .62 + y * .4, c.a, c.b); }; W(0, z, w, h, .05, S(C.white, .6)); const n = Math.max(1, Math.round(w)); for (let i = 0; i < n; i++) W(.07 + i * (w - .07) / n, z + .08, (w - .07) / n - .07, h - .16, .07, m, { grp: o.grp }); } };
  X.porthole = { w: 1.2, make(W, o) { const z = o.z ?? 1.5; W(0, z, 1.2, 1.2, .04, c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1, r = Math.hypot(x, y); if (r > .98) return null; if (r > .78) { c.g = .2; return H.pick(C.steel, .34 + y * .2, c.a, c.b); } c.e = .9; return H.pick(o.sky || C.blue, .72 + y * .25, c.a, c.b); }, { grp: o.grp, skin: 1 }); } };
  X.vent = { w: .9, make(W, o) { W(0, o.z ?? 2.35, .9, .5, .05, c => c.la < 1 || c.lb < 1 || c.la >= c.lw - 1 || c.lb >= c.lh - 1 ? C.white[2] : c.lb % 2 ? C.white[1] : C.black[1]); } };
  X.outlet = { w: .25, make(W) { W(0, .5, .26, .3, .03, M.art(['wwww', 'wkkw', 'wwww', 'wkkw', 'wwww', 'wwww'], { w: C.white[3], k: C.black[1] }, S(C.white, .7))); } };
  X.clock = { w: .7, make(W, o) { W(0, o.z ?? 2.1, .7, .6, .05, c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1, r = Math.hypot(x, y); if (r > 1.02) return null; if (r > .78) return C.black[2]; return (Math.abs(x) < .12 && y > -.1 && y < .62) || (Math.abs(y) < .12 && x > -.1 && x < .5) ? C.black[1] : C.white[4]; }, { skin: 1 }); } };
  X.pipe = { w: 1, make(W, o) { W(0, o.z ?? 2.8, o.w || 3, .16, .16, S(o.ramp || C.steel, .6, { g: .1 })); } };
  // an unlit round-headed passage: you see the thickness of the wall on one side, then nothing
  X.tunnel = { w: 2.2, make(W, o, th) { const w = o.w || 2.2, hh = o.h || 2.95, r = w / 2, sp = hh - r; W(0, 0, w, hh, .02, c => { const x = (c.la + .5) / 16, z = (c.lb + .5) / 20, u = c.f === 1 ? r - x : x - r; const inside = k => z < sp ? Math.abs(u) < r - k : Math.hypot(u, (z - sp)) < r - k; if (!inside(0)) return null; if (!inside(.09)) return th.trim ? H.pick(th.trim, .62, c.a, c.b) : C.steel[3]; const jamb = !(z < sp ? u - .42 > -r + .09 : Math.hypot(u - .42, z - sp - .2) < r - .09); const q = jamb ? .62 - .2 * z / hh : Math.max(0, .20 - z * .16); if (jamb) return th.wall(c).map(v => v * .55); return th.floor(c).map(v => v * q * .6); }, { skin: 1 }); } };
  // Level 0's way out: a patch of wall that will not hold still
  X.glitch = { w: 2, make(W, o, th) { W(0, 0, o.w || 2, 2.7, .02, c => { const s = H.hash(c.lb >> 1, 3, 8), sh = s > .45 ? Math.round((s - .72) * 22) : 0, x = c.la + sh; if (x < 0 || x >= c.lw || H.hash(c.lb >> 1, 9, 2) < .10) return null; const a = c.a; c.a += sh * 3; const q = th.wall(c); c.a = a; c.e = s > .45 ? .8 : .3; return s > .9 ? [q[2] * 1.2, q[1], q[0]] : s > .45 ? q.map(v => Math.min(255, v * 1.25 + 20)) : q; }, { skin: 1, grp: o.grp }); } };
  X.steel = { w: 1.6, label: 'Steel door', make(W, o) { const r = o.ramp || C.steel; W(0, 0, 1.6, 2.8, .05, S(C.steel, .34)); W(.12, 0, 1.36, 2.68, .08, c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh; c.g = .1; if (x === 0 || y === h - 1) return r[4]; if ((x < 3 || x >= w - 3 || y < 3 || y >= h - 3) && (x + y) % 5 === 0) return r[1]; if (y > 20 && y < 24 && x > 2 && x < w - 3) return C.steel[y === 23 ? 4 : 3]; if (y > 36 && y < 45 && x > 6 && x < w - 7) return y === 37 || x === 7 ? C.black[1] : C.black[3]; if (o.tile && (x % 7 === 3 || y % 7 === 3)) return r[1]; return H.pick(r, .54 - Math.max(0, H.fbm(c.a / 11, c.b / 16, 9) - .55) * 1.5 - (y < 6 ? .16 : 0) + (o.tile ? .2 : 0), c.a, c.b); }); } };
  X.shutter = { w: 4, label: 'Loading door', make(W, o) { const w = o.w || 4; W(0, 0, w, 3.1, .05, S(C.black, .5)); W(.14, 0, w - .28, 2.9, .07, c => { const y = c.lb % 4; if (c.lb < 4) return (Math.floor((c.la + c.lb) / 5) & 1) ? C.amber[3] : C.black[1]; return H.pick(C.steel, (y === 0 ? .16 : y === 3 ? .68 : .48) - Math.max(0, H.fbm(c.a / 20, c.b / 20, 9) - .52) * 1.0, c.a, c.b); }); W(0, 2.9, w, .34, .28, S(C.steel, .42)); } };
  X.fusebox = { w: .9, label: 'Fuse box', make(W, o) { W(0, 1.15, .9, 1.1, .14, c => { const x = c.la, y = c.lb, w = c.lw, h = c.lh; if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return C.steel[1]; if (y > h - 6) return (x + y) % 4 < 2 ? C.amber[3] : C.black[1]; if (y > 4 && y < 14 && x % 4 !== 0) return x > 4 && x < 8 ? C.black[0] : y > 10 ? C.white[4] : C.white[2]; return C.steel[2]; }); W(.38, 2.25, .12, 1.4, .10, S(C.steel, .4)); } };
  // a bank of pipes. n: how many, z: the lowest, `hot` paints one red and lags another
  X.pipes = { w: 3, make(W, o) { const n = o.n || 3, w = o.w || 3, z = o.z ?? 1.9; for (let i = 0; i < n; i++) { const k = H.hash(i, 4, o.seed | 0), h = [.14, .22, .30][Math.floor(k * 3)], r = k > .8 ? C.red : k > .6 ? C.white : k > .4 ? C.amber : C.steel; W(0, z + i * .36, w, h, .12 + h * .6, c => { const y = c.lb / c.lh, j = ((c.a % 34) + 34) % 34; c.g = .1; return H.pick(r, (j < 3 ? .74 : .50) + (c.f ? (y > .7 ? .26 : y < .3 ? -.22 : 0) : .2) - Math.max(0, H.fbm(c.a / 12, i, 4) - .55) * 1.1, c.a, c.b); }); } if (o.valve) { W(o.valve, z - .12, .5, .5, .42, c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1, q = Math.hypot(x, y); return q > 1 || (q < .62 && Math.abs(x) > .2 && Math.abs(y) > .2) ? null : C.red[q > .7 ? 3 : 2]; }, { skin: 1 }); } } };
  // a relief pipe for a rhythm lock: the pipe up to the header, a wheel at hand height, and above it a row of eight bulbs.
  // The bulbs of the steps this pipe plays (o.pattern, 'x') are amber glass lit by the row's light (o.grp); the rests are dead glass
  X.valve = { w: 2.2, make(W, o) {
    const r = C[o.paint] || C.red, pipe = S(r, .46, { n: .12 }), iron = S(C.black, .5);
    const wheel = c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1, q = Math.hypot(x, y), a = Math.atan2(y, x);         // an iron hand wheel, five spokes, worn bright where hands go
      if (q > 1) return null; if (q > .7) return H.pick(C.steel, (y > .2 ? .62 : .34) + (Math.abs(a - 2.2) < .6 ? .25 : 0), c.a, c.b); if (q < .22) return H.pick(r, .55, c.a, c.b); return Math.abs(Math.sin(a * 2.5 + .3)) < .26 ? H.pick(C.steel, .3, c.a, c.b) : null; };
    const glass = on => c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1, d = x * x + y * y; if (d > 1.15) return C.steel[1]; if (!on) return d < .25 && x + y < 0 ? C.steel[3] : C.black[2]; c.e = 1; return d < .3 ? [255, 244, 220] : [255, 190, 110]; };
    W(1.8, 0, .36, 2.62, .32, pipe); W(1.74, .12, .48, .1, .38, S(C.steel, .4)); W(1.74, 1.86, .48, .1, .38, S(C.steel, .4));        // pipe, foot and flange
    W(1.8, 2.24, .36, .2, .4, c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1; if (x * x + y * y > 1.1) return C.steel[1]; c.e = 1; return x + y < -.5 ? [210, 255, 214] : [90, 230, 120]; }, { grp: o.ok, skin: 1 });      // its green lamp, at the top of the pipe
    W(1.86, 1.0, .12, .12, .62, iron); W(1.16, .66, .74, .74, .66, wheel, { skin: 1 });                                                   // a stem out of the pipe, and the wheel on it, off to its left
    W(0, 2.0, 1.74, .44, .05, S(C.steel, .42)); [...(o.pattern || '')].forEach((p, s) => W(.06 + s * .21, 2.07, .18, .26, .1, glass(p === 'x'), p === 'x' ? { grp: o.grp } : {}));   // eight bulbs on a board
  } };
  X.riser = { w: .5, make(W, o) { W(.05, 0, o.d || .3, 3.2, .3, S(o.ramp || C.steel, .5, { n: .1 })); W(0, .5, (o.d || .3) + .1, .12, .36, S(C.steel, .34)); W(0, 2.2, (o.d || .3) + .1, .12, .36, S(C.steel, .34)); } };
  X.bulkhead = { w: .6, make(W, o) { W(0, o.z ?? 2.3, .6, .34, .14, c => { if (c.la < 1 || c.lb < 1 || c.la >= c.lw - 1 || c.lb >= c.lh - 1) return C.black[2]; if (c.la % 4 === 0) return C.steel[2]; c.e = 1; return o.cold ? [226, 250, 236] : [255, 208, 130]; }, { grp: o.grp }); } };
  X.lockers = { w: 3, label: 'Lockers', holds: { cap: 12, table: 'lockers' }, make(W, o) { const n = o.n || 4, r = o.ramp || C.blue; for (let i = 0; i < n; i++) W(i * .62, 0, .6, 2.1, .5, c => { const x = c.la, y = c.lb; c.g = .1; if (x < 1 || x >= c.lw - 1 || y < 2) return r[0]; if (y > 33 && y < 39 && y % 2) return r[0]; if (x === c.lw - 3 && y > 18 && y < 23) return C.steel[4]; return H.pick(r, .52 + (H.hash(i, 3, 3) - .5) * .2 + (y === c.lh - 1 ? .2 : 0), c.a, c.b); }, { solid: 1 }); } };
  // a television on a bracket. kind: 'news' (a newsreader in bands of colour) or 'map' (this road, from above, and a yellow dot)
  X.screen = { w: 1.3, label: 'Screen', make(W, o) { const z = o.z ?? 2.5; W(.05, z + .76, .2, .3, .3, S(C.black, .3)); W(0, z, 1.3, .78, .16, c => { const x = c.la, y = c.lh - 1 - c.lb, w = c.lw, h = c.lh; if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return C.black[1]; c.e = .85;
    if (o.kind === 'map') { const road = y > 5 && y < 11, dot = Math.abs(x - (o.dot ?? 9)) < 1.5 && Math.abs(y - 8) < 1.5; if (dot) return [255, 226, 90]; if (road) return (x % 4 < 2 && y === 8) ? [120, 150, 110] : [26, 60, 44]; return (x * 7 + y * 3) % 11 ? [8, 22, 16] : [18, 44, 32]; }
    const q = H.hash(x >> 2, y >> 2, o.seed | 0); if (y > h - 4) return q > .5 ? [220, 220, 210] : [140, 26, 30]; if (Math.abs(x - w * .4) < 3 && y > 3 && y < h - 4) return y < 6 ? [200, 150, 120] : [40, 50, 80]; return [30 + q * 60, 50 + q * 50, 110 + q * 70]; }, { skin: 1 }); } };
  // a neon traffic arrow for traffic that never comes
  X.neon = { w: 1.2, make(W, o) { const z = o.z ?? 2.9, col = o.color || [255, 70, 60]; W(0, z, 1.2, .7, .06, c => { const x = c.la - c.lw / 2, y = c.lh / 2 - c.lb, a = Math.abs(y), on = (x > -8 && x < 2 && a < 1.2) || (x >= 2 && x < 8 && a <= 8 - x && a > 6 - x); if (on) { c.e = 1; return col; } return c.la < 1 || c.lb < 1 || c.la >= c.lw - 1 || c.lb >= c.lh - 1 ? C.black[2] : C.black[0]; }, { grp: o.grp }); } };
  // a big ventilation fan behind a grille
  X.fan = { w: 1.6, make(W, o) { const z = o.z ?? 2.6; W(0, z, 1.6, 1.6, .1, c => { const x = (c.la + .5) / c.lw * 2 - 1, y = (c.lb + .5) / c.lh * 2 - 1, r = Math.hypot(x, y), a = Math.atan2(y, x); if (r > 1) return null; if (r > .9) return C.steel[1]; if ((c.la + c.lb) % 3 === 0) return C.steel[3]; if (r < .16) return C.steel[2]; return ((a * 3 / Math.PI + r * 1.4) % 1 + 1) % 1 < .45 ? C.steel[2] : C.black[0]; }, { skin: 1 }); } };
  // a zipped slit in suitcase lining. `w` wide, open `gap` texels in the middle; the slit shows `sky` (lit when grp is on)
  X.zip = { w: 1.6, make(W, o, th) { const w = o.w || 1.6, h = o.h || 2.6, z = o.z ?? 0, gap = o.gap ?? 14; W(0, z, w, h, .03, c => { const x = c.la, y = c.lb, cx = c.lw / 2, d = Math.abs(x + .5 - cx), half = Math.max(0, gap / 2 * Math.sin(Math.PI * Math.min(1, Math.max(0, (y - 4) / (c.lh - 8))))) ;
    if (y < 2 || y >= c.lh - 2) return d < 3 ? C.amber[y < 1 || y >= c.lh - 1 ? 1 : 3] : null;
    if (d < half) { c.e = o.grp ? .55 : .1; return H.pick(o.sky || C.black, .25 + .5 * (y / c.lh), c.a, c.b); }
    if (d < half + 2) { c.g = .4; return C.amber[(y + (x < cx ? 0 : 1)) % 2 ? 3 : 1]; }
    if (d < half + 4) return th.wall(c).map(v => v * .55); return null; }, { skin: 1, grp: o.grp }); } };
})(typeof window !== 'undefined' ? window : globalThis);
