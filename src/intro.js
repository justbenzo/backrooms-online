// The opening. Five children play on an island in the sky until you click, then spell out who made the game with their blocks (src/play.js moves them, src/toys.js draws them).
// Then six rooms with nobody in them, then the room you left off in, which is the menu. When the credit stands, the picture narrows, and then it and the song fade out together. Between rooms an eye blinks, while the music of one runs into the next.
(function (g) {
  const H = g.HUM, N = H.grid, SONG = { music: 'dont-believe-the-grass', from: 198 }, SHUT = .44, OPEN = .74, BLEND = 2.4, STAND = 1.5, CROP = 2.4, RISE = .5;      // seconds: an eye closing and opening, one track becoming another, the finished credit standing, the picture narrowing, how long before the first room its music starts
  const ZOOM = 3.6, HOLD = .9, OFF = 2.2, DARK = .6, TV = ZOOM + HOLD + OFF + DARK;      // then the picture is a television (src/tv.js): drawing back from it, watching it, static creeping in until a switch clicks it off, the dark after
  const PUT = { 0: [3.1, 4.8], 1: [2.8, 8.9], 4: [10.9, 3.2] };   // three of the lights hang behind a pillar, as the camera sees it
  const wink = (t, i) => H.hash(Math.floor(t * 22), i, 5);
  // from: optional music offset in seconds. look: [x, y] on the floor the camera crosses from and to. act(s, u, t, q) changes the frame: u runs 0 to 1, t in seconds
  const SHOTS = [
    { room: 'grass-house', from: 207, len: 4.1, look: [[8.6, 7.6], [9.4, 7.0]], edit: r => ({ ...r, id: 'grass-opening', props: r.props.map(p => p[0] === 'swing' ? [p[0], p[1], p[2], { ...p[3], bare: 1 }] : p) }), act(s, u, t, q) {   // a swing, going by itself
      const n = g.LOOKS.swing.idle[1], k = Math.round((Math.sin(t * 2.5 + .6) * .5 + .5) * (n - 1)); for (const x of [.9, 2.35]) if (x < 1) s.folk.push({ look: 'swing', x: 8.4 + x, y: 7.16, z: Math.max(0, N.floor(q, 9, 7.2)), cell: [k, 0] });
    } },
    { room: 'l1-bay', from: 140, len: 6.0, look: [[7.6, 6.6], [9.2, 7.2]], act(s, u, t, q) {                    // Level 1 goes out, and something is left where each light was
      const strips = q.lights.map((l, i) => i).filter(i => q.lights[i].kind !== 'glow').sort((a, b) => (q.lights[b].x - q.lights[b].y * .3) - (q.lights[a].x - q.lights[a].y * .3)), off = {}; strips.forEach((i, k) => { off[i] = 1.0 + k * .56; });
      s.pw = q.lights.map((l, i) => !(i in off) ? .7 : t > off[i] ? 0 : t > off[i] - .24 ? (wink(t, i) < .5 ? .2 : .9) : 1); const on = s.pw.reduce((a, b) => a + b, 0) / s.pw.length; s.amb = q.th.amb.map(c => c * (.10 + .9 * on));
      strips.forEach((i, k) => { const l = q.lights[i], a = Math.min(1, Math.max(0, (t - off[i] - .35) * 2.2)); if (a > 0) s.folk.push({ look: 'smiler', x: (PUT[i] || [l.x])[0], y: (PUT[i] || [0, l.y])[1], z: .1 + (k % 3) * .16, cell: [(t * 3 + k * 5) % 11 < .35 ? 3 : t > 5.0 ? Math.min(6, 4 + Math.floor((t - 5.0) * 8)) : 0, 0], a, glow: 1 }); });
    } },
    { room: 'l5-hall', from: 145, len: 4.7, look: [[11.6, 3.6], [14.4, 3.4]], act(s, u, t, q) {                 // someone at the end of the corridor, and every time the lights dip they are nearer
      const dark = t > 2.9 && t < 3.15 || t > 2.1 && t < 2.18 || t > 2.6 && t < 2.7; s.pw = q.lights.map((l, i) => dark && l.x > 8 ? .03 : l.mode === 'dying' ? .4 : 1); if (dark) s.amb = q.th.amb.map(c => c * .25);
      const A = g.LOOKS.stealer, gone = t * .95; s.folk.push({ look: 'stealer', x: 17.5 - gone, y: 3.3, z: 0, cell: [A.walk[0] + Math.floor(gone * 3) % A.walk[1], N.dir(-1, 0)] });
    } },
    { room: 'l37-hall', from: 52, len: 4.0, look: [[7.6, 8.6], [8.6, 9.2]], act(s, u, t) { s.hero = [5 + u * 5.2, 10.6 - Math.sin(u * 3) * .9, -99]; s.stir = 3.2; } },   // ripples, following nobody
    { room: 'sand-rooms', from: 98, len: 5.0, look: [[7.2, 9.4], [8.4, 9.2]], act(s, u, t, q) {                // a child crosses the sand. There are the prints, and there is the shadow, and that is all there is. It stops, and turns round
      const K = g.LOOKS.kid, far = 4.7, v = 1.35, d = Math.min(far, t * v + .5), on = d < far, at = d => [4.5 + d, 13.2 + d * .07], low = (x, y) => Math.max(0, N.floor(q, x, y)), put = (look, x, y, shade, cell = [0, 0]) => s.folk.push({ look, shade, cell, x, y, z: low(x, y) });
      for (let n = 0; n * .37 < d; n++) { const [x, y] = at(n * .37); put('print', x, y + (n % 2 ? .13 : -.13), .55); } if (!on) put('print', at(far)[0], at(far)[1] + .15, .55);
      if (K) { const [x, y] = at(d); put('kid_shade', x, y, .66, on ? [K.walk[0] + Math.floor(d * 8) % 8, 1] : [K.idle[0], t * v + .5 < far + .7 ? 1 : 0]); }
    } },
    { room: 'l7-sea', from: 90, len: 4.8, look: [[15.6, 12.6], [17.4, 13.4]], act(s, u, t, q) { const k = .20 + u * .46, dx = 30, dy = -20, l = Math.hypot(dx, dy); s.beast = [2 + dx * k, 24 + dy * k, dx / l, dy / l, 1]; s.pw = q.lights.map(l => l.mode === 'dying' ? .45 : 1); } }
  ];
  let a0 = 26; for (const s of SHOTS) { s.clock = a0; a0 += s.len; } const ALL = a0 - 26, ISLE = { isle: 1 };      // clock: where the water and the flicker are in their cycles when a shot starts

  H.Intro = R => {
    // t: seconds since the click, null before it. cut: when the first room opens, null until the children are done. lead(over): set by the game, starts the menu's music
    const I = { on: false, lead: null, get shown() { return shown; }, t: null, cut: null, ready: 0, bars: 0, SHOTS, get tv() { if (out) return out.tv; if (I.cut === null || I.t === null || I.t >= I.cut) return null; const u = I.t - I.cut + TV, k = x => Math.max(0, Math.min(1, x)); return u < 0 ? null : { zoom: k(u / ZOOM), off: k((u - ZOOM - HOLD) / OFF), dark: k((u - ZOOM - HOLD - OFF) / DARK) }; }, get HOME() { return I.cut === null ? Infinity : I.cut + ALL; } }, smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), slowIn = u => smooth(u) ** 1.3;
    let play = null, toys = null, ground, clock = 0, shown = 0, out = null, heard = -3;
    const build = s => { if (s.q) return false; const r = s.isle ? H.isle() : H.get(s.room), q = H.compile(s.edit ? s.edit(r) : r); R.load(q); s.q = q; return true; };
    I.prepare = () => { const s = SHOTS.find(s => !s.q); if (!s) return false; build(s); if (H.sound) H.sound.ready(s.q.room.music || s.q.th.music); I.ready++; return true; };
    I.open = async () => {                             // the start screen. Everything is built before it fades in, so nothing stalls once the children are moving
      I.on = true; if (H.sound) H.sound.cue(SONG.music, SONG.from); build(ISLE); const q = ISLE.q; ground = (x, y) => Math.max(0, N.floor(q, x, y));
      const { WORD, SIZE } = H.Play, draw = await H.toys(R, H.blockSet([...WORD], SIZE)); if (!I.on) return; play = H.Play(ground, H.TEST ? 7 : 7 + Math.floor(Math.random() * 5)); toys = draw;
    };
    I.go = () => { if (I.t !== null) return; I.t = 0; if (play) play.spell(); if (H.sound) H.sound.room(null, 0, SONG.music, SONG.from, 1); };
    // what is on the screen: [shot, its own seconds, how far the eye is open]
    I.now = () => {
      if (I.cut === null || I.t < I.cut) return [ISLE, 0, 1]; let k = 0, s = I.cut; while (k < SHOTS.length - 1 && I.t >= s + SHOTS[k].len) s += SHOTS[k++].len;
      const t = I.t - s; return [SHOTS[k], t, Math.min(smooth(t / OPEN), smooth((SHOTS[k].len - t) / SHUT))];
    };
    // music changes round a cut, not on it: the next track starts early and the last one is still going after. n: which room, SHOTS.length for the menu
    const music = () => {
      if (heard < -1 && I.t >= I.cut - DARK) { heard = -1; H.sound.room(null, 0, null, undefined, .03); H.sound.tape('click'); } let n = -1, s = I.cut; while (n < SHOTS.length && I.t >= s - (n < 0 ? RISE : BLEND / 2)) { n++; s += n < SHOTS.length ? SHOTS[n].len : 0; }
      const tr = i => SHOTS[i].q.room.music || SHOTS[i].q.th.music; if (n + 1 < SHOTS.length && SHOTS[n + 1].q) H.sound.cue(tr(n + 1), SHOTS[n + 1].from); if (n < 0 || n === heard) return; heard = n;
      if (n < SHOTS.length) { build(SHOTS[n]); H.sound.room(SHOTS[n].q.th, SHOTS[n].q.lights.length, tr(n), SHOTS[n].from, n ? BLEND : RISE + 1.3); } else if (I.lead) I.lead(BLEND);
    };
    I.tick = dt => {
      if (!I.on && !out) return; clock += dt; if (toys && !out && (I.t !== null || !SHOTS.some(s => !s.q))) shown += dt;
      if (play && (I.t === null || I.cut === null || I.t < I.cut)) { const ev = play.run(dt), [, , v] = I.now(); if (I.t !== null && I.on && H.sound) { const w = I.tv, q = w ? (w.off > 0 ? 0 : 1 - .45 * w.zoom) : 1; for (const [k, l, x] of ev) H.sound.toy(k, l * v * q, (x / 8.5 - 1) * (w ? 1 - .8 * w.zoom : 1)); } }
      if (out) { if ((out.t += dt) >= out.len) { out = null; drop(); } return; }
      if (I.t === null) { if (toys) I.prepare(); return; }      // the children play until somebody clicks
      I.t += dt; if (!SHOTS.at(-1).q) I.prepare(); if (play && play.asked === null) play.spell();
      if (I.cut === null && play && play.S.done !== null) I.cut = I.t + STAND + CROP + TV; else if (I.cut === null && (play && play.began !== null ? play.S.t - play.began > 14 : I.t > (play ? 60 : 14))) I.cut = I.t + CROP + TV;
      // the picture narrows on the island only as far as the letters on the wall, and the rest of the way once the set is off
      if (H.sound && H.sound.warp) { const w = I.on ? I.tv : null; H.sound.warp(w && w.dark < .2 ? Math.round(slowIn(w.zoom) * 50) / 50 : 0, w && !w.dark ? 1 - Math.round(w.off * 20) / 25 : 1); H.sound.snow(w && !w.dark ? Math.round(w.off * 40) / 40 : 0); }
      if (I.cut === null) return; I.bars = .7 * smooth((I.t - I.cut + TV + CROP) / CROP) + .3 * smooth((I.t - I.cut + .8) / .8); if (H.sound) music(); if (I.t >= I.HOME) { I.on = false; drop(); }
    };
    const drop = () => { for (const s of [ISLE, ...SHOTS]) if (s.q) { R.unload(s.q); s.q = null; } play = toys = null; };
    I.end = len => { if (!I.on) return; const [shot, from, lit] = I.now(); out = { shot, from, lit, t: 0, len, tv: I.tv }; I.on = false; if (!shot.q) { out = null; drop(); } };      // skipped: the eye closes on whatever was there, and opens on the menu
    Object.defineProperty(I, 'left', { get: () => out && Math.min(1, out.t / out.len) });
    const wide = () => (Math.hypot(R.VW * .5, R.VH * .675) / Math.hypot(R.VW, R.VH) * .8625 + .27) / 1.3;                // the fade at which the last corner is clear
    const frame = (sh, t, lit, gone) => {              // what the renderer needs for this moment. gone: 1, or on its way to 0 when somebody has skipped
      build(sh); const q = sh.q, u = sh.isle ? 0 : Math.min(1, t / sh.len), e = u * u * (3 - 2 * u) * .4 + u * .6, [p, w] = sh.isle ? [[8.6, 7.6], [8.6, 7.6]] : sh.look, [fx, fy] = N.px(q, p[0] + (w[0] - p[0]) * e, p[1] + (w[1] - p[1]) * e, 0);
      const s = { cam: [Math.round(fx - R.VW / 2), Math.round(fy - (sh.isle ? 18 + Math.min(1, I.bars / .7) * 9 : 14) - R.VH / 2)], t: sh.isle ? clock + 20 : sh.clock + t, stir: 0, look: 'hazmat', beast: null, hero: [-60, -60, -99], cell: [0, 0], foot: [-9999, -9999], foc: [R.VW / 2, R.VH / 2], fade: 1, lid: lit * gone, dim: .6 + .4 * lit * gone, folk: [], pw: q.lights.map(() => 1), vis: q.lights.map(() => 0) };
      if (sh.isle) { s.fade = smooth(shown / 1.1) * wide(); s.lid = gone; s.dim = lit; if (toys) { for (const b of play.S.blocks) b.Q = play.axes(b.q); s.folk = toys(play.S, ground); } } else sh.act(s, u, t, q);
      s.lc = q.lights.flatMap((l, i) => l.c.map(c => c * s.pw[i])); s.em = [1, ...Array.from({ length: H.MAXL }, (_, i) => s.pw[i] ?? 0)];
      for (const f of s.folk) { f.foot = N.px(q, f.x, f.y, f.z); if (!f.glow) f.vis = q.lights.map(l => l.kind === 'sun' ? 1 : N.vis(q, l, f.x, f.y, f.z + 1.2)); }
      return [q, s];
    };
    // zoom(n): n whole steps closer than the game. The rooms stand one step closer, the island fits on the screen
    I.draw = zoom => { const [sh, t, lit] = out ? [out.shot, out.from + out.t, out.lit] : I.now(), gone = out ? smooth(1 - I.left) : 1; zoom(sh.isle ? I.far ?? 0 : 1); R.draw(...frame(sh, t, lit, gone)); zoom(0); };
    return I;
  };
})(window);
