// Sprites drawn by code: the Smiler's face, and for the opening a swing and a boot print. Same shape as the sheets in assets/, with a canvas where those have a file.
(function (g) {
  const H = g.HUM, L = g.LOOKS = g.LOOKS || {};
  const sheet = (w, h, n, f) => { const c = document.createElement('canvas'); c.width = w * n; c.height = h * 8; const x = c.getContext('2d'); for (let k = 0; k < n; k++) f((a, b, col) => { x.fillStyle = col; for (let d = 0; d < 8; d++) x.fillRect(k * w + a, d * h + b, 1, 1); }, k); return c; };
  const flat = (w, h, n) => sheet(w, h, n, p => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p(x, y, 'rgb(160,160,220)'); });
  H.figures = () => {
    // Entity 3. Eyes and teeth and nothing else. Frames: still, still, squint, blink, then the mouth opening
    const W = 40, T = 34, N = 7, C = 20;
    L.smiler = { w: W, h: T, ax: C, ay: 64, idle: [0, 4], walk: [0, 4], run: [4, 3], normal: flat(W, T, N), color: sheet(W, T, N, (p, k) => {
      const gape = Math.max(0, k - 3), shut = k === 3, sq = k === 2, w = 13 + gape;
      for (let x = -w; x <= w; x++) {
        const u = x / w, top = Math.round(19 - 8.5 * u * u - gape * .6), bot = Math.round(24.4 - 13.6 * u * u + gape * 3.2); if (bot <= top) { if (Math.abs(x) === w) p(C + x, top, '#8fa0a4'); continue; }
        const t = ((x % 3) + 3) % 3, mid = (top + bot) / 2;
        for (let y = top; y <= bot; y++) { const up = y < mid, len = gape ? (bot - top) * (t === 1 ? .40 : .24) : 99, tooth = up ? y - top <= len : bot - y <= len, gap = !gape && (t === 0 ? Math.abs(y - mid) < 1.7 : Math.abs(y - mid) < .6); if (tooth && !gap) p(C + x, y, t === 0 ? '#b9c8c6' : y === top || y === bot ? '#e6f0ea' : '#ffffff'); }
      }
      for (const s of [-1, 1]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const ry = shut ? .7 : sq ? 1.7 : 2.9 + gape * .25, yy = y - s * x * .28 * 1, d = (x / 3.7) ** 2 + (yy / ry) ** 2; if (d < 1) p(C + s * 7 + x, 7 + y, d < .55 ? '#ffffff' : '#cfe0dc'); }
    }) };
    // a small boot going +x, pressed into sand: sole, then heel. Drawn as a shadow
    L.print = { w: 10, h: 7, ax: 4, ay: 3, idle: [0, 1], walk: [0, 1], run: [0, 1], normal: flat(10, 7, 1), color: sheet(10, 7, 1, p => { ['##........', '###.......', '.#.##.....', '...#####..', '....#####.', '.....###..'].forEach((r, y) => [...r].forEach((c, x) => { if (c === '#') p(x, y, '#000'); })); }) };
    // a swing seat on two chains, pushed out further and further along +y
    const Z = H.ZH, A = 9, SW = 70, SH = 70, at = k => Math.sin((k / A) * Math.PI * 2);
    L.swing = { w: SW, h: SH, ax: 40, ay: 60, idle: [0, A], walk: [0, A], run: [0, A], normal: flat(SW, SH, A), color: sheet(SW, SH, A, (p, k) => {
      const th = (k - (A - 1) / 2) / ((A - 1) / 2) * .78, len = 1.86, proj = (x, y, z) => [Math.round(40 + (x - y) * H.HW), Math.round(60 + (x + y) * H.HH - z * Z)], dot = (x, y, z, c) => { const [a, b] = proj(x, y, z); if (a >= 0 && b >= 0 && a < SW && b < SH) p(a, b, c); };
      for (const u of [0, .62]) for (let t = 0; t <= 1; t += .006) dot(u, Math.sin(th) * len * t, 2.46 - Math.cos(th) * len * t, Math.floor(t * 26) % 2 ? '#94a7ad' : '#5f7284');
      const y0 = Math.sin(th) * len, z0 = 2.46 - Math.cos(th) * len; for (let x = -.06; x <= .70; x += .02) { for (let v = -.14; v <= .14; v += .02) dot(x, y0 + v * Math.cos(th), z0 + v * Math.sin(th), '#3a3644'); dot(x, y0 + .15 * Math.cos(th), z0 + .15 * Math.sin(th) - .06, '#17141d'); dot(x, y0 + .15 * Math.cos(th), z0 + .15 * Math.sin(th), '#575264'); }
    }) };
  };
})(window);
