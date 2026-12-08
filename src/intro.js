// The opening: a studio card, five rooms with nobody in them, then the room you left off in, which is the menu.
(function (g) {
  const H = g.HUM, N = H.grid, SHOW = H.SHOW = { studio: 6 }, STUDIO = { music: 'dont-believe-the-grass', from: 198 };
  const PUT = { 0: [3.1, 4.8], 1: [2.8, 8.9], 4: [10.9, 3.2] };   // three of the lights hang behind a pillar, as the camera sees it
  const wink = (t, i) => H.hash(Math.floor(t * 22), i, 5);
  // from: optional music offset in seconds. look: [x, y] on the floor the camera crosses from and to. act(s, u, t, q) changes the frame: u runs 0 to 1, t in seconds
  const SHOTS = [
    { room: 'l1-bay', from: 22, len: 4.9, look: [[7.6, 6.6], [9.2, 7.2]], act(s, u, t, q) {                    // Level 1 goes out, and something is left where each light was
      const strips = q.lights.map((l, i) => i).filter(i => q.lights[i].kind !== 'glow').sort((a, b) => (q.lights[b].x - q.lights[b].y * .3) - (q.lights[a].x - q.lights[a].y * .3)), off = {}; strips.forEach((i, k) => { off[i] = .75 + k * .52; });
      s.pw = q.lights.map((l, i) => !(i in off) ? .7 : t > off[i] ? 0 : t > off[i] - .24 ? (wink(t, i) < .5 ? .2 : .9) : 1); const on = s.pw.reduce((a, b) => a + b, 0) / s.pw.length; s.amb = q.th.amb.map(c => c * (.10 + .9 * on));
      strips.forEach((i, k) => { const l = q.lights[i], a = Math.min(1, Math.max(0, (t - off[i] - .35) * 2.2)); if (a > 0) s.folk.push({ look: 'smiler', x: (PUT[i] || [l.x])[0], y: (PUT[i] || [0, l.y])[1], z: .1 + (k % 3) * .16, cell: [(t * 3 + k * 5) % 11 < .35 ? 3 : t > 4.25 ? Math.min(6, 4 + Math.floor((t - 4.25) * 8)) : 0, 0], a, glow: 1 }); });
    } },
    { room: 'l5-hall', from: 145, len: 3.6, look: [[11.6, 3.6], [14.4, 3.4]], act(s, u, t, q) {                 // someone at the end of the corridor, then not
      const dark = t > 2.3 && t < 2.55 || t > 1.5 && t < 1.58 || t > 2.0 && t < 2.1; s.pw = q.lights.map((l, i) => dark && l.x > 8 ? .03 : l.mode === 'dying' ? .4 : 1); if (dark) s.amb = q.th.amb.map(c => c * .25);
      if (t < 2.42) s.folk.push({ look: 'stealer', x: 16.6, y: 3.3, z: 0, cell: [g.LOOKS.stealer.idle[0] + Math.floor(t * 1.3) % 2, 0] });
    } },
    { room: 'grass-house', from: 207, len: 3.0, look: [[8.6, 7.6], [9.4, 7.0]], edit: r => ({ ...r, id: 'grass-opening', props: r.props.map(p => p[0] === 'swing' ? [p[0], p[1], p[2], { ...p[3], bare: 1 }] : p) }), act(s, u, t, q) {   // a swing, going by itself
      const n = g.LOOKS.swing.idle[1], k = Math.round((Math.sin(t * 2.5 + .6) * .5 + .5) * (n - 1)); for (const x of [.9, 2.35]) if (x < 1) s.folk.push({ look: 'swing', x: 8.4 + x, y: 7.16, z: Math.max(0, N.floor(q, 9, 7.2)), cell: [k, 0] });
    } },
    { room: 'l37-hall', from: 52, len: 2.9, look: [[7.6, 8.6], [8.6, 9.2]], act(s, u, t) { s.hero = [5 + u * 5.2, 10.6 - Math.sin(u * 3) * .9, -99]; s.stir = 3.2; } },   // ripples, following nobody
    { room: 'l7-sea', from: 90, len: 3.6, look: [[15.6, 12.6], [17.4, 13.4]], act(s, u, t, q) { const k = .20 + u * .46, dx = 30, dy = -20, l = Math.hypot(dx, dy); s.beast = [2 + dx * k, 24 + dy * k, dx / l, dy / l, 1]; s.pw = q.lights.map(l => l.mode === 'dying' ? .45 : 1); } }
  ];
  // the studio card: a small lawn floating in the sky, and a plane going by (drawn over it in menu.js)
  const CARD = { len: SHOW.studio, at: 0, look: [[5.2, 4.6], [5.8, 4.0]], room: { id: 'studio-isle', level: '', name: '', theme: 'lawn', map: ['.........', '.........', '.........', '.........', '.........', '.........', '.........', '.........'],
    hills: [[4.5, 4, 4, 3.5, .35]], props: [['bench', 2.6, 1.3, { ramp: H.C.card }], ['fence', 6, 6.6, { len: 3 }]], lights: [['sun', -1, .42, { p: 1.05, high: .62 }]], start: { x: 4, y: 4, dir: 0 } },
    act(s, u, t) { s.fade = Math.min(1, t / .5, (CARD.len - t) / .7); } };
  let a0 = SHOW.studio; for (const s of SHOTS) { s.at = a0; a0 += s.len; } const HOME = a0;       // when the last cut lands

  H.Intro = R => {
    const I = { on: false, gate: false, t: 0, ready: 0, HOME, SHOTS, CARD }, cut = .22;
    // rooms are built while the card is up, one at a time, so nothing stalls later
    I.preload = () => { if (H.sound) H.sound.ready(STUDIO.music); };
    I.prepare = () => { if (!CARD.q) { CARD.q = H.compile(CARD.room); R.load(CARD.q); return true; } const s = SHOTS.find(s => !s.q); if (!s) return false; const r = H.get(s.room), q = H.compile(s.edit ? s.edit(r) : r); R.load(q); s.q = q; if (H.sound) H.sound.ready(q.room.music || q.th.music); I.ready++; return true; };
    I.start = () => { I.on = true; I.t = 0; if (H.sound) H.sound.room(null, 0, STUDIO.music, STUDIO.from); };
    I.stop = () => { I.on = false; for (const s of [CARD, ...SHOTS]) if (s.q) { R.unload(s.q); s.q = null; } };
    I.shot = () => I.t < SHOW.studio ? CARD : SHOTS.find(s => I.t < s.at + s.len) || null;
    I.tick = dt => {
      const was = I.shot(); I.t += dt; if (I.t >= HOME) { I.stop(); return; } if (I.t > .4) I.prepare();
      const sh = I.shot(); if (sh && sh !== was && sh !== CARD && H.sound) { while (!sh.q) I.prepare(); const q = sh.q; H.sound.room(q.th, q.lights.length, q.room.music || q.th.music, sh.from); }
    };
    I.frame = () => {                                  // what the renderer needs for this moment
      const sh = I.shot(); if (!sh) return null; while (!sh.q) I.prepare(); const q = sh.q, t = I.t - sh.at, u = t / sh.len, th = q.th, e = u * u * (3 - 2 * u) * .4 + u * .6, [p, w] = sh.look, x = p[0] + (w[0] - p[0]) * e, y = p[1] + (w[1] - p[1]) * e, [fx, fy] = N.px(q, x, y, 0);
      const s = { cam: [Math.round(fx - R.VW / 2), Math.round(fy - 14 - R.VH / 2)], t: I.t + 20, stir: 0, look: 'hazmat', beast: null, hero: [-60, -60, -99], cell: [0, 0], foot: [-9999, -9999], foc: [R.VW / 2, R.VH / 2], fade: Math.min(1, t / cut, (sh.len - t) / cut), folk: [], pw: q.lights.map(() => 1), vis: q.lights.map(() => 0) };
      sh.act(s, u, t, q); s.lc = q.lights.flatMap((l, i) => l.c.map(c => c * s.pw[i])); s.em = [1, ...Array.from({ length: H.MAXL }, (_, i) => s.pw[i] ?? 0)];
      for (const f of s.folk) { f.foot = N.px(q, f.x, f.y, f.z); if (!f.glow) f.vis = q.lights.map(l => l.kind === 'sun' ? 1 : N.vis(q, l, f.x, f.y, f.z + 1.2)); }
      return [q, s];
    };
    return I;
  };
})(window);
