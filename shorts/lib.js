// Helpers shared by the Brian Shorts. tools/teaser.mjs puts this in front of any shot file whose first lines say "// uses shorts/lib.js".
// window.SHORT(H) gives the helpers once the game has loaded. Every gait is driven by the ground covered, as in the game, so nobody drifts:
// walk 3.55 frames a tile, run 2.75, creep 13.1 (16-frame cycle), sidestep 12 frames per .85 tile; the stealer walks 3 and runs 2.4.
// Speeds that read as steps (8+ frames a second on screen): walk 2.3+ tiles/s, run about 5.6, creep about 1, stealer run 4.35, walk 2.6+.
window.SHORT = H => {
  const N = H.grid, L = k => window.LOOKS[k];
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), seg = (t, a, b) => ease((t - a) / (b - a));
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const look = (o, base) => o ? (H.dress ? H.dress(base, o) : base) : base;
  const z0 = (q, x, y) => Math.max(0, N.floor(q, x, y));
  // where along a path someone is after t seconds at speed: { p, dir (null when standing), dist (ground covered) }
  const path = (pts, speed, t) => {
    let d = Math.max(0, t) * speed;
    for (let k = 0; k < pts.length - 1; k++) { const v = [pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]], l = Math.hypot(...v); if (d <= l) return { p: lerp(pts[k], pts[k + 1], d / l), dir: t > 0 ? v : null, dist: Math.max(0, t) * speed }; d -= l; }
    return { p: pts.at(-1), dir: null, dist: pts.slice(1).reduce((a, p, k) => a + Math.hypot(p[0] - pts[k][0], p[1] - pts[k][1]), 0) };
  };
  // a list of legs, one after another: [[pts, speed, startTime], ...]; before the first leg, at its first point; between legs, standing
  const route = (legs, t) => {
    let at = { p: legs[0][0][0], dir: null, dist: 0 }, done = 0;
    for (const [pts, v, t0] of legs) { if (t < t0) break; const r = path(pts, v, t - t0); at = { ...r, dist: done + r.dist, gait: legs.gait }; if (r.dir) { at.leg = [pts, v, t0]; return at; } done += r.dist; }
    return at;
  };
  // someone in a suit. gait for going forward: 'walk', 'run' or 'creep'. Sideways is a sidestep, backwards a backpedal
  const person = (s, q, o, x, y, face, move, dist, still, extra = {}, gait = 'walk') => {
    const fdir = N.dir(face[0], face[1]); let key, cell;
    if (still || !move || Math.hypot(move[0], move[1]) < 1e-6) { key = look(o, 'hazmat'); const A = L(key) || L('hazmat'); cell = [A.idle[0] + [0, 1, 2, 1][Math.floor(dist * 1.6) % 4], fdir]; }
    else {
      const fl = Math.hypot(...face), ml = Math.hypot(...move), cos = (face[0] * move[0] + face[1] * move[1]) / (fl * ml), cross = face[0] * move[1] - face[1] * move[0];
      if (cos > .64 && gait === 'creep' && L(look(o, 'hazmat_moves'))) { key = look(o, 'hazmat_moves'); cell = [L(key).creep[0] + Math.floor(dist * 13.1) % 16, fdir]; }
      else if (cos > .64 && gait === 'run') { key = look(o, 'hazmat'); const A = L(key) || L('hazmat'); cell = [A.run[0] + Math.floor(dist * 2.75) % 8, fdir]; }
      else if (cos > .64) { key = look(o, 'hazmat'); const A = L(key) || L('hazmat'); cell = [A.walk[0] + Math.floor(dist * 3.55) % 8, fdir]; }
      else if (cos < -.64) { key = look(o, 'hazmat'); const A = L(key) || L('hazmat'); cell = [A.walk[0] + (8 - Math.floor(dist * 3.0) % 8) % 8, fdir]; }
      else { const k = look(o, 'hazmat_moves'), A = L(k); if (A) { key = k; cell = [A[cross > 0 ? 'side_r' : 'side_l'][0] + Math.floor(dist / .85 * 12) % 12, fdir]; } else { key = look(o, 'hazmat'); cell = [L(key).walk[0] + Math.floor(dist * 3.55) % 8, fdir]; } }
    }
    s.folk.push({ look: key, x, y, z: z0(q, x, y), cell, ...extra });
  };
  // a held pose: 'hide' (crouch, u 0 standing to 1 down), 'wake' (getting up off the floor, u 0 to 1), 'sit' (on the floor, legs out; u counts breaths)
  const pose = (s, q, o, x, y, face, kind, u, extra = {}) => {
    const fdir = N.dir(face[0], face[1]);
    if (kind === 'knock') { const key = look(o, 'hazmat_drag'); s.folk.push({ look: key, x, y, z: z0(q, x, y), cell: [L(key).knock[0] + u, fdir], ...extra }); return; }      // u: 0 fist up, 1 rap out, 2 back
    if (kind === 'sit') { const key = look(o, 'hazmat_drag'); s.folk.push({ look: L(key) ? key : look(o, 'hazmat'), x, y, z: z0(q, x, y), cell: [L(key) && L(key).sit ? L(key).sit[0] + Math.floor(u) % 2 : 0, fdir], ...extra }); return; }
    const key = look(o, 'hazmat'), A = L(key) || L('hazmat'), [f0, n] = A[kind];
    s.folk.push({ look: key, x, y, z: z0(q, x, y), cell: [f0 + Math.min(n - 1, Math.floor(Math.max(0, Math.min(1, u)) * n)), fdir], ...extra });
  };
  // the Skin-Stealer; wears: a dressed hazmat look it is wearing (it then walks and stands as that look does)
  const stealer = (s, q, x, y, face, move, dist, still, wears, extra = {}) => {
    const fdir = N.dir(face[0], face[1]), key = wears || 'stealer', A = L(key), run = extra.run; delete extra.run;
    let cell;
    if (still || !move) cell = [A.idle[0] + (wears ? [0, 1, 2, 1][Math.floor(dist * 1.6) % 4] : Math.floor(dist * 1.4) % Math.min(A.idle[1], 3)), fdir];
    else cell = wears ? [A.walk[0] + Math.floor(dist * 3.55) % 8, fdir] : run ? [A.run[0] + Math.floor(dist * 2.4) % A.run[1], fdir] : [A.walk[0] + Math.floor(dist * 3) % A.walk[1], fdir];
    s.folk.push({ look: key, x, y, z: z0(q, x, y), cell, ...extra });
  };
  // stepping out of a wall whose face is the plane y = F (or x = F with axis 'x'): only what is past the face is drawn
  const outOfWall = (q, x, y, F, axis = 'y') => axis === 'y' ? { deep: 1.6, z: 0, cut: [N.px(q, x + y - F, F, 0)[0], -1] } : { deep: 1.6, z: 0, cut: [N.px(q, F, x + y - F, 0)[0], 1] };
  const camAt = (s, q, x, y) => { const [fx, fy] = N.px(q, x, y, 0); s.cam = [Math.round(fx - H.R.VW / 2), Math.round(fy - 14 - H.R.VH / 2)]; };
  const flick = (t, a, b, k = 1) => t > a && t < b ? (Math.sin(t * 37 * k) + Math.sin(t * 91 * k) > .4 ? 0 : 1) : 1;      // a stutter between a and b: 1 on, 0 off
  return { N, ease, seg, lerp, look, path, route, person, pose, stealer, outOfWall, camAt, flick };
};
window.TEASER_ROWS = [{ t: 'Coming soon' }, { t: 'Join the Discord' }, { t: 'Link in the description' }];
// the Shorts' extra sheets (tools/hero.py hazmat_moves and hazmat_drag) are not part of the game: load them, after the game's own hard hat,
// and bake the outfits each Short uses. window.SHORT_DRESS: [[base, outfit], ...] baked as well
setTimeout(function warm() {
  const H = window.HUM; if (!(H && H.R && H.dress)) return setTimeout(warm, 300);
  const js = src => new Promise(r => { const sc = document.createElement('script'); sc.src = src; sc.onload = r; sc.onerror = r; document.head.append(sc); });
  const pic = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; });
  const add = async k => { const A = window.LOOKS[k]; const [c, n] = await Promise.all([pic(A.color), pic(A.normal)]); H.R.addLook(k, c, n); };
  (async () => {
    await js('assets/outfit-hardhat.js'); await js('assets/shorts/outfit-hardhat-moves.js'); await js('assets/shorts/outfit-hardhat-drag.js');
    await js('assets/shorts/hazmat_moves.js'); await add('hazmat_moves'); await js('assets/shorts/hazmat_drag.js'); await add('hazmat_drag');
    const BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' };
    for (const b of ['hazmat', 'hazmat_moves', 'hazmat_drag']) { H.dress(b, BR); H.dress(b, GA); }
    if ((window.SHORT_GAME || []).includes('splash')) H.riders?.splash(-99, -99, -99);      // the splash sheet is drawn by the game when first needed
    for (const k of (window.SHORT_GAME || []).filter(k => k !== 'splash')) if (!window.LOOKS[k] || !H.R.hasLook?.(k)) { await js(`assets/${k}.js`); await add(k); window.LOOKS[k].ready = 1; }      // game sheets a room would not load (ride, raft, ...)
    for (const [b, o] of window.SHORT_DRESS || []) H.dress(b, o);
    for (const k of window.SHORT_SHEETS || []) { await js(`assets/shorts/${k}.js`); await add(k); }      // extra sheets a Short draws (steam, ...)
    window.SHORT_READY = 1;
  })();
}, 500);
