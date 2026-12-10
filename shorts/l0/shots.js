// Brian Short: Level 0. Brian creeps past a Smiler in a dark side room; Gary, who noclipped in behind him, turns his light on and is
// dragged off through the dark room and up the long hallway behind it. Times are from the room opening; voice lines in lines.json.
window.TEASER_EDIT = S => {
  const H = window.HUM;
  // the set: a Level 0 corridor, lit at both ends, dark in the middle where a side room opens onto it. That room opens at the back
  // onto a long unlit hallway, so whatever is taken in there can be taken a long way
  H.room({
    id: 'short-l0', level: 'LEVEL 0', name: 'THE LOBBY', theme: 'lobby', source: 'level-0', music: 'the-real-backrooms',
    map: [
      '############################',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '############...#############',
      '#........###...###.........#',
      '#........#.......#.........#',
      '#........#.......#.........#',
      '#..o.....#.......#......o..#',
      '#........#.......#.........#',
      '#........#.......#.........#',
      '#........#.......#.........#',
      '#####..###.......###..######',
      '#..........................#',
      '#..........................#',
      '#..........................#',
      '############################'
    ],
    props: [['wetsign', 4.5, 20.3], ['chair', 22.5, 13.2, { dir: 2 }], ['box', 25.6, 21.6, { stack: 2 }], ['box', 1.6, 13.4]],
    walls: [['outlet', 'y', 4, 12], ['vent', 'y', 20, 12]],
    lights: [['panel', 4, 15.8], ['panel', 3.5, 21.2], ['panel', 22.5, 15.8], ['panel', 23.5, 21.2], ['panel', 12.8, 15.6, { mode: 'dying' }],
      ['bulb', 5.4, 21.3, { z: 1.0, p: 1.6, r: 5.5, color: [1, .93, .78] }]],          // last: Gary's flashlight
    start: { x: 3, y: 21.2, dir: 1 }
  });
  const N = H.grid, BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' }, GARY_LIGHT = 5, DYING = 4;
  const ease = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), seg = (t, a, b) => ease((t - a) / (b - a));
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const look = (o, base) => H.dress ? H.dress(base, o) : base;
  // someone in a suit, moving. Which steps: forward is a walk, backwards a backpedal, sideways a sidestep (tools/hero.py hazmat_moves).
  // Every gait is driven by the ground covered, as in the game (3.55 walk frames a tile), so nobody drifts
  const person = (s, q, o, x, y, face, move, dist, still, extra = {}, gait = 'walk') => {      // gait for going forward: 'walk', or 'creep' (short careful steps, for slow sneaking)
    const fdir = N.dir(face[0], face[1]); let key, cell;
    if (still || !move || Math.hypot(move[0], move[1]) < 1e-6) { key = look(o, 'hazmat'); const L = window.LOOKS[key] || window.LOOKS.hazmat; cell = [L.idle[0] + [0, 1, 2, 1][Math.floor(dist * 1.6) % 4], fdir]; }
    else {
      const fl = Math.hypot(...face), ml = Math.hypot(...move), cos = (face[0] * move[0] + face[1] * move[1]) / (fl * ml), cross = face[0] * move[1] - face[1] * move[0];
      if (cos > .64 && gait === 'creep' && window.LOOKS[look(o, 'hazmat_moves')]) { key = look(o, 'hazmat_moves'); cell = [window.LOOKS[key].creep[0] + Math.floor(dist * 13.1) % 16, fdir]; }   // creep: 16 frames a step cycle, 13.1 a tile, measured from its stride
      else if (cos > .64) { key = look(o, 'hazmat'); const L = window.LOOKS[key] || window.LOOKS.hazmat; cell = [L.walk[0] + Math.floor(dist * 3.55) % 8, fdir]; }
      else if (cos < -.64) { key = look(o, 'hazmat'); const L = window.LOOKS[key] || window.LOOKS.hazmat; cell = [L.walk[0] + (8 - Math.floor(dist * 3.0) % 8) % 8, fdir]; }   // backing away: the walk run backwards, shorter steps
      else { const k = look(o, 'hazmat_moves'), L = window.LOOKS[k]; if (L) { key = k; const side = cross > 0 ? 'side_r' : 'side_l'; cell = [L[side][0] + Math.floor(dist / .85 * 12) % 12, fdir]; }      // a sidestep: twelve frames, about .85 of a tile
        else { key = look(o, 'hazmat'); const L2 = window.LOOKS[key] || window.LOOKS.hazmat; cell = [L2.walk[0] + Math.floor(dist * 3.55) % 8, fdir]; } }
    }
    s.folk.push({ look: key, x, y, z: Math.max(0, N.floor(q, x, y)), cell, ...extra });
  };
  const path = (pts, speed, t) => {                                  // where along a path someone is after t seconds at speed, which way they are going, how far they have come
    let d = Math.max(0, t) * speed;
    for (let k = 0; k < pts.length - 1; k++) { const v = [pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]], l = Math.hypot(...v); if (d <= l) return { p: lerp(pts[k], pts[k + 1], d / l), dir: t > 0 ? v : null, dist: Math.max(0, t) * speed }; d -= l; }
    return { p: pts.at(-1), dir: null, dist: Math.max(0, t) * speed };
  };
  const camAt = (s, q, x, y) => { const [fx, fy] = N.px(q, x, y, 0); s.cam = [Math.round(fx - H.R.VW / 2), Math.round(fy - 14 - H.R.VH / 2)]; };
  const SM = [12.8, 15.4];
  const DRAGP = [[8.8, 21.4], [10.6, 20.3], [11.4, 18.8], [13.0, 15.6], [13.0, 12.6], [13.0, 1.5]];   // along the corridor, into the dark room, up the hallway
  S.length = 0;
  S.push({ room: 'short-l0', from: 0, len: 31.8, look: [[5, 20], [5, 20]], act(s, u, t, q) {
    // light: both ends lit, the middle dying. While it drags him the lamps stutter; Gary's light dies when it has him
    const stutter = t > 19.0 && t < 23.4 ? (Math.sin(t * 37) + Math.sin(t * 91) > .4 ? .25 : 1) : 1;
    s.pw = q.lights.map((l, i) => i === GARY_LIGHT ? 0 : i === DYING ? .12 : stutter);
    s.amb = q.th.amb.map(c => c * (.55 * (stutter < 1 ? .6 : 1)));
    // Brian: creeping along. At the opening of the dark room he turns to face the grin and sidesteps slowly across the gap, looking right
    // at it the whole way; past it he stops, still facing it; at "Gary" he looks back. His place comes only from how far he has gone
    const GAP0 = 9.4, GAP1 = 15.4, tGap = 5.4, vGap = (GAP1 - GAP0) / 10.0;
    let bx, moving, facing;
    if (t < tGap) { bx = Math.min(GAP0, 3 + (t + 1.2) * 1.0); moving = true; facing = [1, 0]; }
    else if (t < tGap + 10.0) { bx = GAP0 + (t - tGap) * vGap; moving = true; facing = null; }
    else { bx = GAP1; moving = false; facing = null; }
    const bp = { p: [bx, 21.3], dir: moving ? [1, 0] : null, dist: bx - 3 };
    if (!facing) facing = t > 17.0 ? [-1, .05] : [SM[0] - bp.p[0], SM[1] - bp.p[1]];
    person(s, q, BR, bp.p[0], bp.p[1], facing, bp.dir, moving ? bp.dist : t, !moving, {}, 'creep');
    // Gary noclips in: he walks straight out of the wall behind Brian (the wall hides what is still inside it), follows, stops at the edge of the light, and turns his light on
    // he steps out of the corridor's back wall (its face is y = 20), behind Brian, in the opening shot: slow, careful steps through it, then a walk
    const g0 = 1.5, out = t < 2.75 ? path([[2.8, 19.5], [2.8, 20.5]], .8, t - g0) : null, gp = out || path([[2.8, 20.5], [8.8, 21.4]], 1.2, t - 2.75);
    if (!out) gp.dist += 1.0;
    const grab = seg(t, 19.0, 19.5), dragT = t - 19.6, dr = path(DRAGP, 5.0, dragT);
    if (t > g0 && t < 19.6) {
      // noclipping out: whatever of him is still behind the wall's face is not drawn, cut cleanly where that face meets him on screen
      // (the plane y = 20 crosses his upright figure in one screen column), so his front foot and mask come out first and the rest follows
      const [xf, yf] = gp.p, phase = out && yf < 20.5 ? { deep: 1.6, z: 0, cut: [N.px(q, xf + yf - 20, 20, 0)[0], -1] } : {};
      person(s, q, GA, xf, yf, t > 15.8 ? [1, -.7] : gp.dir || [1, 0], gp.dir, gp.dist, !gp.dir, phase, out ? 'creep' : 'walk');
    } else if (t >= 19.6 && dr.dir) {                                      // sat down hard, legs out, pulled backwards by the hood, all the way up the hallway and out of sight
      const key = look(GA, 'hazmat_drag');
      if (window.LOOKS[key]) s.folk.push({ look: key, x: dr.p[0], y: dr.p[1], z: Math.max(0, N.floor(q, dr.p[0], dr.p[1])), cell: [Math.floor(t * 9) % 4, N.dir(-dr.dir[0], -dr.dir[1])] });
    }
    if (t > 18.5 && t < 19.6) {                                            // Gary's flashlight: the game's own beam, from him, at the grin; walls cut it as in play
      const rays = window.__garyRays || (window.__garyRays = new Float32Array(N.RAYS * 2)), aim = Math.atan2(SM[1] - gp.p[1], SM[0] - gp.p[0]);
      N.rays(q, gp.p[0], gp.p[1], rays); s.hero = [gp.p[0], gp.p[1], 0]; s.rays = rays; s.torch = [aim, t < 19.45 ? 1 : (Math.sin(t * 70) > 0 ? .7 : 0), 10.5, .46];
    }
    // the grin: fades in, watches, gapes at the light, rushes along the floor, and pulls him away just ahead of him
    const sa = seg(t, 4.0, 5.4);
    let sp = SM;
    if (t > 19.0 && t < 19.6) sp = lerp(SM, [gp.p[0] + .7, gp.p[1] - .4], grab);
    else if (t >= 19.6) sp = path(DRAGP, 5.0, dragT + .18).p;
    const gape = t > 18.7 ? 4 + Math.min(2, Math.floor((t - 18.7) * 8)) : [0, 1, 2, 1][Math.floor(t * 1.3) % 4];
    if (sa > 0 && !(t >= 19.6 && !dr.dir)) s.folk.push({ look: 'smiler', x: sp[0], y: sp[1], z: .15, cell: [gape, 0], a: sa, glow: 1 });
    // the camera: Brian; Brian and the grin; across to Gary; after the grab it holds at the dark room while he is pulled away up the hallway; back to Brian
    const withB = [bp.p[0] - .2, bp.p[1] - 1.2], withGrin = lerp(bp.p, SM, .4), gary = lerp(gp.p, SM, .4), hold = [11.2, 18.4];
    let c = lerp(withB, withGrin, seg(t, 3.0, 5.6));
    c = lerp(c, gary, seg(t, 13.4, 15.0));
    c = lerp(c, hold, seg(t, 19.4, 20.6));
    c = lerp(c, lerp(bp.p, [bp.p[0] - 3, bp.p[1] - 1.6], .5), seg(t, 23.4, 25.0));
    camAt(s, q, c[0], c[1]);
  } });
};
window.TEASER_ROWS = [{ t: 'Coming soon' }, { t: 'Join the Discord' }, { t: 'Link in the description' }];
// the Shorts' extra sheets (tools/hero.py hazmat_moves and hazmat_drag) are not part of the game: load them here, after the game's own hard hat
setTimeout(function warm() {
  const H = window.HUM; if (!(H && H.R && H.dress)) return setTimeout(warm, 300);
  const js = src => new Promise(r => { const sc = document.createElement('script'); sc.src = src; sc.onload = r; sc.onerror = r; document.head.append(sc); });
  const pic = u => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = u; });
  const add = async k => { const L = window.LOOKS[k]; const [c, n] = await Promise.all([pic(L.color), pic(L.normal)]); H.R.addLook(k, c, n); };
  (async () => {
    await js('assets/outfit-hardhat.js'); await js('assets/shorts/outfit-hardhat-moves.js');
    await js('assets/shorts/hazmat_moves.js'); await add('hazmat_moves'); await js('assets/shorts/hazmat_drag.js'); await add('hazmat_drag');
    H.dress('hazmat', { hat: 'hardhat', suit: 'suit_white' }); H.dress('hazmat_moves', { hat: 'hardhat', suit: 'suit_white' });
    H.dress('hazmat', { suit: 'suit_orange' }); H.dress('hazmat_drag', { suit: 'suit_orange' });
  })();
}, 500);
