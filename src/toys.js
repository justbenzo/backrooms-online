// What the opening is played with: five children, twelve wooden blocks, a swing seat and a toy plane. Pictures only; src/play.js decides what they do.
// The children and the plane are sheets from tools/hero.py. The blocks are drawn here, pixel by pixel and at any angle, because they tumble.
(function (g) {
  const H = g.HUM, L = g.LOOKS = g.LOOKS || {}, R5 = s => s.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
  // one suit, five children. A part not named here is the colour of the suit round it
  const KIDS = [{ boot: '0f1f3e 1c3f76 2f6cb4 5fa2dc b4dcf4' }, { patch: 1 }, { band: 1 }, { pack: 1, boot: '17301c 2a5a2c 478c3e 7cbc5a c2e69a' }, { suit: '50401c 8c7430 bfa548 d9c56a f0e4a4', glove: '4c0f1c 8c1c28 cf3a35 f06a55 ffae8c' }];
  const pic = s => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = s; });
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }), flat = (w, h) => { const c = canvas(w, h), x = c.getContext('2d'); x.fillStyle = 'rgb(140,176,220)'; x.fillRect(0, 0, w, h); return c; };
  function dress(base, pack, o, ramps) {
    const c = canvas(base.width, base.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(base, 0, 0); if (o.pack) x.drawImage(pack, 0, 0);
    const suit = o.suit ? R5(o.suit) : R5(ramps.suit.join(' ')), to = new Map(); for (const k in ramps) { const b = o[k] === 1 || k === 'glove' && !o[k] || k === 'boot' && !o[k] ? null : k === 'suit' ? suit : typeof o[k] === 'string' ? R5(o[k]) : suit; if (b) ramps[k].forEach((h, i) => to.set(parseInt(h, 16), b[i])); }
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const q = to.get(p[i] << 16 | p[i + 1] << 8 | p[i + 2]); if (q) { p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; } } x.putImageData(d, 0, 0); return c;
  }

  // ---- blocks
  const arc = (x, y, a, b, f, t, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const q = (f + (t - f) * i / n) * Math.PI / 180; return [x + Math.cos(q) * a, y + Math.sin(q) * b]; });
  const GLYPH = {
    A: [[[-.50, -.60], [0, .60], [.50, -.60]], [[-.32, -.20], [.32, -.20]]], G: [[...arc(0, 0, .50, .60, 42, 318, 16), [.44, -.02], [.08, -.02]]], M: [[[-.56, -.60], [-.52, .60], [0, -.16], [.52, .60], [.56, -.60]]],
    E: [[[.42, .60], [-.40, .60], [-.40, -.60], [.42, -.60]], [[-.40, 0], [.28, 0]]], B: [[[-.42, -.60], [-.42, .60], [.06, .60], ...arc(.06, .31, .32, .29, 90, -90, 6), [-.42, .02]], [[.06, .02], ...arc(.10, -.29, .36, .31, 90, -90, 6), [-.42, -.60]]],
    Y: [[[-.50, .60], [0, 0], [.50, .60]], [[0, 0], [0, -.60]]], N: [[[-.46, -.60], [-.46, .60], [.46, -.60], [.46, .60]]], Z: [[[-.46, .60], [.46, .60], [-.46, -.60], [.46, -.60]]], O: [arc(0, 0, .50, .60, 0, 360, 18)],
    C: [arc(0, 0, .50, .60, 42, 318, 16)], K: [[[-.42, -.60], [-.42, .60]], [[.46, .60], [-.42, -.08]], [[-.10, .16], [.48, -.60]]], R: [[[-.42, -.60], [-.42, .60], [.06, .60], ...arc(.06, .29, .34, .31, 90, -90, 6), [-.42, -.02]], [[.04, -.02], [.48, -.60]]], S: [[...arc(0, .30, .42, .30, 30, 270, 10), ...arc(0, -.30, .44, .30, 90, -150, 10)]], L: [[[-.36, .60], [-.36, -.60], [.44, -.60]]], I: [[[0, .60], [0, -.60]]]
  };
  const PAINT = { red: '3c0d18 741a22 a82c28 c9443a e06e58', blue: '101b42 1b3a74 2a5c9c 3f7cba 6ea4d4', sun: '553008 94590f c88a1c e0a832 f0c65c', leaf: '0c2c24 15503c 26745a 3e9474 6cb694', plum: '280f3c 4a2462 6e3e88 8c5aa6 ae82c4', clay: '481a0a 843610 b85a1c d67a34 eaa062' };
  const WOOD = R5('4a2c18 7a5030 a87a48 c89c66 e0bc88'), CREAM = R5('6c5844 a08868 cdb68a e6d4ac f4e8ca'), INK = [20, 12, 24], M = 48;
  const gap = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };
  // a face as M x M marks: 0 paint, 1 letter or shape, 2 the dark line round it, 3 bare wood. +4 in a dark line of the grain, +8 in a pale one
  const face = (draw, seed) => { const o = new Uint8Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const u = (i + .5) / M * 2 - 1, v = (j + .5) / M * 2 - 1, e = Math.max(Math.abs(u), Math.abs(v)), c = Math.max(0, Math.abs(u) + Math.abs(v) - 1.62), w = H.fbm(i / 7, j / 7, seed), d = draw(u, v), gr = H.fbm(i / 22, j / 2.1, seed + 7); o[i + j * M] = (e + c > .82 + (w - .5) * .16 || d > .12 && w + gr > 1.26 ? 3 : d < 0 ? 1 : d < .10 ? 2 : 0) | (gr < .41 ? 4 : gr > .60 ? 8 : 0); } return o; };
  const ink = ch => (u, v) => { let d = 9; for (const l of GLYPH[ch]) for (let i = 1; i < l.length; i++) d = Math.min(d, gap(u, v, l[i - 1], l[i])); return d - .165; };
  const SHAPE = [(u, v) => Math.hypot(u, v) - .46, (u, v) => { const a = Math.atan2(u, v), r = Math.hypot(u, v), k = Math.abs(((a / (Math.PI * 2 / 5)) % 1 + 1) % 1 - .5) * 2; return r - (.26 + .34 * k ** 1.2); }, (u, v) => Math.abs(u) + Math.abs(v) - .58, (u, v) => Math.max(Math.abs(u) * .9 + v * .52, -v) - .36, (u, v) => Math.abs(Math.hypot(u, v) - .40) - .13];
  H.blockSet = (chars, sizes) => chars.map((ch, i) => { const c = Object.keys(PAINT)[[0, 1, 2, 3, 5, 4, 1, 1, 0, 2, 4, 3][i] ?? i % 6], a = SHAPE[i % 5], b = SHAPE[(i * 2 + 1) % 5]; return { ch, r: sizes[i] / 2, ramp: R5(PAINT[c]), f: [face(a, i + 20), face(ink(ch), i + 40), face(b, i + 60)] }; });

  const CW = 60, CH = 60, SW = 100, SH = 44, SAX = 24, SAY = 18, KEY = [-.52, .50, .70];
  const cbuf = new Uint8Array(CW * CH * 4), nbuf = new Uint8Array(CW * CH * 4), sbuf = new Uint8Array(SW * SH * 4), vote = new Int32Array(4);
  // Q: the block's own axes in the world, as rows. The camera looks along -(1, 1, .8)
  const D = [1, 1, .8], SUN = [-1 * 40 / Math.hypot(1, .42), .42 * 40 / Math.hypot(1, .42), 40 * .62];
  const hit = (o, d, r) => { let far = 1e9, near = -1e9, k = 0; for (let a = 0; a < 3; a++) { if (Math.abs(d[a]) < 1e-6) { if (Math.abs(o[a]) > r) return null; continue; } const t1 = (-r - o[a]) / d[a], t2 = (r - o[a]) / d[a], hi = Math.max(t1, t2), lo = Math.min(t1, t2); if (hi < far) { far = hi; k = a; } if (lo > near) near = lo; } return near < far ? [far, k, near] : null; };
  const into = (Q, x, y, z) => [Q[0] * x + Q[1] * y + Q[2] * z, Q[3] * x + Q[4] * y + Q[5] * z, Q[6] * x + Q[7] * y + Q[8] * z];
  function cube(B, Q) {
    const r = B.r, d = into(Q, ...D), tone = [], rim = []; cbuf.fill(0); nbuf.fill(0);
    for (let k = 0; k < 3; k++) { const s = Math.sign(d[k]) || 1, n = [Q[k * 3] * s, Q[k * 3 + 1] * s, Q[k * 3 + 2] * s], c = [(n[0] - n[1]) * .7071, (n[0] + n[1]) * .7071, n[2]], l = .36 + .60 * Math.max(0, c[0] * KEY[0] + c[1] * KEY[1] + c[2] * KEY[2]) + .06 * c[2]; tone[k] = { s, l, n: c.map(v => Math.round(v * 127 + 128)) }; }
    const at = (px, py) => { const u = (px - CW / 2) / 16, v = (py - CH / 2) / 8, o = into(Q, (v + u) / 2, (v - u) / 2, 0), h = hit(o, d, r); if (!h) return -1; const [t, k] = h, f = tone[k], p = [0, 1, 2].map(a => (o[a] + d[a] * t) / r);
      const U = k === 0 ? -p[1] * f.s : k === 1 ? p[0] * f.s : p[0], V = k === 2 ? -p[1] * f.s : p[2], i = Math.min(M - 1, Math.max(0, (U + 1) / 2 * M | 0)), j = Math.min(M - 1, Math.max(0, (V + 1) / 2 * M | 0)), mk = B.f[k][i + j * M], m = mk & 3, e = Math.max(Math.abs(U), Math.abs(V));
      let l = f.l + (mk & 4 ? m === 3 ? -.20 : -.13 : mk & 8 ? .07 : 0); if (e > .90) l += .10; const q = m === 2 ? 1 : l < .30 ? 0 : l < .50 ? 1 : l < .70 ? 2 : l < .92 ? 3 : 4; return (m === 1 ? 1 : m === 3 ? 2 : 0) * 8 + q + k * 64; };
    for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) {
      let n = 0, best = -1, most = 0; for (let k = 0; k < 4; k++) { vote[k] = at(x + .25 + (k & 1) * .5, y + .25 + (k >> 1) * .5); if (vote[k] >= 0) n++; } if (n < 2) continue;
      for (let k = 0; k < 4; k++) if (vote[k] >= 0) { let c = 0; for (let j = 0; j < 4; j++) if (vote[j] === vote[k]) c++; if (c > most) { most = c; best = vote[k]; } }
      const i = (x + y * CW) * 4, c = [B.ramp, CREAM, WOOD][best >> 3 & 7][best & 7], nn = tone[best >> 6].n; cbuf[i] = c[0]; cbuf[i + 1] = c[1]; cbuf[i + 2] = c[2]; cbuf[i + 3] = 255; nbuf[i] = nn[0]; nbuf[i + 1] = nn[1]; nbuf[i + 2] = nn[2]; nbuf[i + 3] = 255;
    }
    for (let y = 1; y < CH - 1; y++) for (let x = 1; x < CW - 1; x++) { const i = (x + y * CW) * 4 + 3; if (!cbuf[i] && [4, -4, CW * 4, -CW * 4].some(o => cbuf[i + o] === 255 && nbuf[i + o] === 255)) { cbuf[i - 3] = INK[0]; cbuf[i - 2] = INK[1]; cbuf[i - 1] = INK[2]; cbuf[i] = 254; nbuf[i - 3] = 128; nbuf[i - 2] = 180; nbuf[i - 1] = 220; nbuf[i] = 254; } }
  }
  const shadow = (B, Q) => { sbuf.fill(0); const d = into(Q, ...SUN); for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) { const u = (x + .5 - SAX) / 16, v = (y + .5 - SAY) / 8, h = hit(into(Q, (v + u) / 2, (v - u) / 2, -B.lift), d, B.r); if (h && h[0] > 0) sbuf[(x + y * SW) * 4 + 3] = 255; } };

  // ---- the post. Fifteen sheets of letter paper go up over somebody's shoulder, the wind has them for a few seconds, and they settle along the top of the two walls. Each lies as it fell; only the letters are more or less in line. Where a sheet is depends on its number and its age, nothing else
  const PW = 52, PH = 44, HALFW = .33, HALFH = .465, TOP = 3.4, pbuf = new Uint8Array(PW * PH * 4), qbuf = new Uint8Array(PW * PH * 4), SHEET = R5('86868a a6a5a6 bfbdb9 d0cdc6 dcd9d2'), PEN = [50, 49, 60], EDGE = [118, 112, 108];
  const POST = [...'BACKROOMSONLINE'].map((ch, i) => {
    const r = k => H.hash(i, k, 91), left = i < 9, n = left ? i - 4 : i - 11.5, off = .5 + (r(1) - .5) * .20, on = n * 1.07 + (r(22) - .5) * .16, at = left ? [off, 7.3 - on, TOP + .03] : [8.7 + on, off, TOP + .03], tilt = (i * 4 % 15 / 7 - 1) * .58 + (r(2) - .5) * .24, turn = (r(23) - .5) * .20 + tilt * .16 - tilt, c = tilt + (left ? -Math.PI / 2 : 0), u = [Math.cos(c), Math.sin(c), 0], v = [Math.sin(c), -Math.cos(c), 0], out = left ? [1, 0] : [0, 1], ax = [r(3) - .5, r(4) - .5, r(5) - .5], l = Math.hypot(...ax) || 1;
    const from = [1.75 + r(6) * .2, 13.2 + r(7) * .2, 1.65], mid = [6.2 + r(8) * 4.4, 8.2 + r(9) * 3.6, 4.2 + r(10) * 1.5];
    return { ch, u, v, cs: Math.cos(turn), sn: Math.sin(turn), curl: [r(24) < .5 ? -1 : 1, r(25) < .5 ? -1 : 1, 1.30 + r(26) * .5], ax: ax.map(q => q / l), late: r(11) * .16, order: i * 7 % 15 / 14, turns: (2 + r(12) * 1.6) * (r(13) < .5 ? -1 : 1), ph: r(14) * 6.28, P: [from, [from[0] + r(15) * 1.6 - .5, from[1] - r(16) * 1.4, 5.2 + r(17) * 1.8], mid, [at[0] + out[0] * (.5 + r(18)) + (r(19) - .5), at[1] + out[1] * (.5 + r(18)) + (r(20) - .5), TOP + 1.5 + r(21) * .8], at] };
  });
  const spin = (a, [x, y, z], t) => { const c = Math.cos(t), s = Math.sin(t), d = (a[0] * x + a[1] * y + a[2] * z) * (1 - c); return [a[0] * c + (y * a[2] - z * a[1]) * s + x * d, a[1] * c + (z * a[0] - x * a[2]) * s + y * d, a[2] * c + (x * a[1] - y * a[0]) * s + z * d]; };
  const blown = (p, age) => {
    const s = Math.max(0, Math.min(1, (age - p.late) / (3.4 + p.order * (H.Play.LAND - 3.6)))), e = 1 - (1 - s) ** 1.45, B = p.P.map(q => [...q]); for (let k = 4; k; k--) for (let i = 0; i < k; i++) for (let a = 0; a < 3; a++) B[i][a] += (B[i + 1][a] - B[i][a]) * e;
    const loose = Math.sin(Math.PI * Math.min(1, s * 1.02)) ** 2, w = age * 3.1 + p.ph, at = [B[0][0] + Math.cos(w) * .55 * loose, B[0][1] + Math.sin(w) * .55 * loose, B[0][2] + Math.sin(w * 1.7) * .28 * loose], th = p.turns * 6.283 * (1 - s) ** 1.5 + Math.sin(w * 2.3) * .5 * loose; return { at, u: spin(p.u, p.ax, th), v: spin(p.v, p.ax, th), s };
  };
  function sheet(p, q) {
    pbuf.fill(0); qbuf.fill(0); const { u, v } = q; let n = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]], f = n[0] * D[0] + n[1] * D[1] + n[2] * D[2], back = f < 0; if (Math.abs(f) < .12) f = f < 0 ? -.12 : .12; const m = back ? n.map(a => -a) : n, c = [(m[0] - m[1]) * .7071, (m[0] + m[1]) * .7071, m[2]], l = .50 + .50 * Math.max(0, c[0] * KEY[0] + c[1] * KEY[1] + c[2] * KEY[2]), nn = c.map(a => Math.round(a * 127 + 128)), k = l < .55 ? 2 : l < .78 ? 3 : 4, N = 4;
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      let on = 0, dark = 0, bent = 0; for (let j = 0; j < N * N; j++) { const a = (x + (j % N + .5) / N - PW / 2) / 16, b = (y + (Math.floor(j / N) + .5) / N - PH / 2) / 8, o = [(b + a) / 2, (b - a) / 2, 0], t = -(o[0] * n[0] + o[1] * n[1]) / f, w = [o[0] + D[0] * t, o[1] + D[1] * t, D[2] * t], U = w[0] * u[0] + w[1] * u[1] + w[2] * u[2], V = w[0] * v[0] + w[1] * v[1] + w[2] * v[2]; if (Math.abs(U) > HALFW || Math.abs(V) > HALFH) continue; on++; if (!back && p.ink((U * p.cs - V * p.sn) / .47, (U * p.sn + V * p.cs) / .47) < -.045) dark++; if (U / HALFW * p.curl[0] + V / HALFH * p.curl[1] > p.curl[2]) bent++; }
      if (on * 2 < N * N) continue; const i = (x + y * PW) * 4, pa = SHEET[Math.max(0, k - (bent * 2 > on ? 1 : 0))], m1 = Math.min(1, Math.round(dark / on * 5) / 4); for (let a = 0; a < 3; a++) { pbuf[i + a] = pa[a] + (PEN[a] - pa[a]) * m1; qbuf[i + a] = nn[a]; } pbuf[i + 3] = qbuf[i + 3] = 255;
    }
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) { const i = (x + y * PW) * 4 + 3; if (!pbuf[i] && [4, -4, PW * 4, -PW * 4].some(o => pbuf[i + o] === 255)) { for (let a = 0; a < 3; a++) { pbuf[i - 3 + a] = EDGE[a]; qbuf[i - 3 + a] = nn[a]; } pbuf[i] = qbuf[i] = 254; } }
  }

  // how far a thing at height z throws its shadow across the lawn
  H.thrown = z => [-SUN[0] / SUN[2] * z, -SUN[1] / SUN[2] * z];
  H.toys = async (R, set) => {
    Object.assign(L, g.TOYS); const K = L.kid, [kc, kn, kp, ks, pc, ps] = await Promise.all([K.color, K.normal, K.pack, L.kid_shade.color, L.plane.color, L.plane_shade.color].map(pic)), dot = flat(1, 1);
    R.addLook('kid', kc, kn); KIDS.forEach((o, i) => { L['kid' + i] = { ...K, cast: 1 }; R.addLook('kid' + i, dress(kc, kp, o, K.ramps), 'kid'); }); R.addLook('kid_shade', ks, dot); R.addLook('plane', pc, flat(pc.width, pc.height)); R.addLook('plane_shade', ps, dot); L.plane.cast = 1;
    const n = set.length; L.block = { w: CW, h: CH, ax: CW / 2, ay: CH / 2, cast: 1 }; L.block_shade = { w: SW, h: SH, ax: SAX, ay: SAY }; R.addLook('block', canvas(CW * n, CH), canvas(CW * n, CH)); R.addLook('block_shade', canvas(SW * n, SH), dot);
    // the swing, drawn round the middle of its seat, so that it sorts with whoever sits there: the far chain and the seat go behind them and the near chain in front.
    // Row 1 of the near chain leaves room for the hand that holds it
    const F = K.swing[1] * 8, W = 80, T = 84, AX = 40, AY = 60, len = 1.86, HALF = .43, HAND = [.62, .87]; for (const near of [0, 1]) {
      const c = canvas(W * F, T * 2), x = c.getContext('2d'); for (let k = 0; k < F; k++) for (const held of [0, 1]) {
        const th = H.swingAngle(k), sn = Math.sin(th), cs = Math.cos(th), dot = (a, b, z, col, dx = 0) => { x.fillStyle = col; x.fillRect(k * W + Math.round(AX + (a - b) * H.HW) + dx, held * T + Math.round(AY + (a + b) * H.HH - z * H.ZH), 1, 1); };
        for (let u = 0; u <= len; u += .012) { if (near && held && u > HAND[0] && u < HAND[1]) continue; const a = near ? HALF : -HALF, link = Math.floor(u * 10) % 2; dot(a, -sn * u, cs * u, link ? '#7d90a0' : '#556878'); dot(a, -sn * u, cs * u, link ? '#4a5a6c' : '#34424f', 1); }
        if (!near) for (let a = -HALF - .05; a <= HALF + .05; a += .02) { for (let v = -.14; v <= .14; v += .02) dot(a, v * cs, v * sn, '#221f2a'); for (const [q, col] of [[.07, '#0c0a10'], [0, '#3c3846']]) dot(a, .15 * cs, .15 * sn - q, col); }
      } L['seat' + near] = { w: W, h: T, ax: AX, ay: AY, cast: 1 }; R.addLook('seat' + near, c, flat(W * F, T * 2));
    }
    // the letterbox with its door down, and the post
    { const c = canvas(40, 40), x = c.getContext('2d'), dot = (a, b, z, col) => { x.fillStyle = col; x.fillRect(Math.round(20 + (a - b) * H.HW), Math.round(24 + (a + b) * H.HH - z * H.ZH), 1, 1); }; for (let a = -.17; a <= .17; a += .015) { for (let z = .03; z <= .30; z += .02) dot(a, 0, z, z > .27 ? '#0a1020' : '#121a30'); for (let b = 0; b <= .26; b += .02) dot(a, b, -b * .25, b > .22 ? '#8ab8e0' : '#3f74ac'); dot(a, .27, -.10, '#17305a'); } L.boxdoor = { w: 40, h: 40, ax: 20, ay: 24, cast: 1 }; R.addLook('boxdoor', c, flat(40, 40)); }
    for (const p of POST) p.ink = ink(p.ch); L.post = { w: PW, h: PH, ax: PW / 2, ay: PH / 2, cast: 1 }; R.addLook('post', canvas(PW * POST.length, PH), canvas(PW * POST.length, PH)); { const c = canvas(14, 8), x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(3, 1, 8, 6); x.fillRect(1, 3, 12, 2); L.post_shade = { w: 14, h: 8, ax: 7, ay: 4 }; R.addLook('post_shade', c, dot); }
    const was = [], lay = [];
    // s: the state from src/play.js. ground(x, y) is the height of the lawn there
    return (s, ground) => {
      const o = [], rope = (near, held) => o.push({ look: 'seat' + near, cell: [s.seat.f, held], x: s.seat.x, y: s.seat.y, z: s.seat.z }), sat = s.kids.some(k => k.k === 'swing'); rope(0, 0);
      s.kids.forEach((k, i) => { const n = K[k.k][0] + (k.k === 'swing' ? k.f >> 3 : k.f), c = [n % K.wrap, (k.k === 'swing' ? k.f & 7 : k.dir) + 8 * Math.floor(n / K.wrap)], gz = ground(k.x, k.y), up = Math.max(0, k.z - gz), [tx, ty] = H.thrown(up); o.push({ look: 'kid' + i, cell: c, x: k.x, y: k.y, z: k.z, deep: k.k === 'trip' ? .8 : 0 }, { look: 'kid_shade', shade: .56, cell: c, x: k.x + tx, y: k.y + ty, z: gz }); });
      s.blocks.forEach((b, i) => { const B = set[i], gz = ground(b.x, b.y), low = b.z - gz, key = b.Q.map(v => Math.round(v * 64)).join() + '|' + Math.round(Math.min(low, .9) * 32);
        if (was[i] !== key) { was[i] = key; cube(B, b.Q); R.repaint('block', i * CW, CW, CH, cbuf, nbuf); B.lift = Math.min(low, .9); shadow(B, b.Q); R.repaint('block_shade', i * SW, SW, SH, sbuf); }
        const [tx, ty] = H.thrown(Math.max(0, low - .9)); o.push({ look: 'block', cell: [i, 0], x: b.x, y: b.y, z: b.z, deep: B.r }, { look: 'block_shade', shade: .56, cell: [i, 0], x: b.x + tx, y: b.y + ty, z: gz }); });
      rope(1, +sat);
      if (s.mail && s.mail.open) o.push({ look: 'boxdoor', cell: [0, 0], x: 1.9, y: 13.03, z: 1.06 + ground(1.9, 12.7) });
      if (s.mail && s.mail.t !== null) POST.forEach((p, i) => { const age = s.t - s.mail.t, q = blown(p, age), [x, y, z] = q.at; if (lay[i] !== 1) { sheet(p, q); R.repaint('post', i * PW, PW, PH, pbuf, qbuf); lay[i] = q.s; } const gx = Math.max(1, Math.min(s.w - 1, x)), gy = Math.max(1, Math.min(s.h - 1, y)), gz = ground(gx, gy), [tx, ty] = H.thrown(z - gz); o.push({ look: 'post', cell: [i, 0], x, y, z, deep: .6 }); if (q.s < 1) o.push({ look: 'post_shade', shade: .34, cell: [0, 0], x: x + tx, y: y + ty, z: gz }); });
      const P = L.plane, p = s.plane, near = p.mode === 'held' ? .02 : p.mode === 'down' ? .3 : .5, still = p.mode === 'held' || p.mode === 'down', col = (Math.round(Math.atan2(Math.cos(p.a) - Math.sin(p.a), Math.cos(p.a) + Math.sin(p.a)) / (Math.PI * 2) * P.head) + P.head) % P.head, pick = (l, v) => l.reduce((a, q, i) => Math.abs(q - v) < Math.abs(l[a] - v) ? i : a, 0), bk = pick(P.bank, p.bank), gz = ground(Math.max(1, Math.min(s.w - 1, p.x)), Math.max(1, Math.min(s.h - 1, p.y))), [tx, ty] = H.thrown(p.z - gz);
      o.push({ look: 'plane', cell: [col, (still ? 0 : Math.floor(s.t * 24) & 1) * P.tip.length * P.bank.length + pick(P.tip, p.tip) * P.bank.length + bk], x: p.x + near, y: p.y + near, z: p.z + near * .8, deep: p.mode === 'air' ? 1 : 0 }, { look: 'plane_shade', shade: .50, cell: [col, bk], x: p.x + tx, y: p.y + ty, z: gz }); return o;
    };
  };
})(window);
