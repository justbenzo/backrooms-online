// uses shorts/lib.js
// Brian Short: Level 2, Pipe Dreams. A long hot service tunnel; grates in the floor blow steam on a rhythm. Brian waits for the gap and
// runs it. Gary is further on, at the valve, doing his own thing. "Don't touch anything." He pulls it: the steam stops. Then the whole line
// goes at once, grate after grate up the tunnel behind Brian, who runs past Gary; the last cloud swallows Gary. It clears: Gary is just
// standing there, fine. Times from the room opening; voice lines at cues.json.
window.SHORT_SHEETS = ['steam'];
window.TEASER_EDIT = S => {
  const H = window.HUM, X = window.SHORT(H), { N, seg, lerp, person, pose, route, camAt } = X;
  H.room({
    id: 'short-l2', level: 'LEVEL 2', name: 'PIPE DREAMS', theme: 'tunnel', source: 'level-2', vast: 1,
    map: ['######################################', '######################################', '######################################', '######################################',
      '#....................................#', '#....................................#', '#....................................#', '######################################'],
    props: [
      ...[12, 15, 18, 21, 24, 28.4, 31.2, 8.6].map(x => ['grate', x - .5, 5.1]),
      ['lever', 26.6, 3.95, { label: 'Valve' }], ['drum', 1.2, 4.1, { paint: 'grey' }], ['toolbox', 34.6, 4.1, { dir: 3 }], ['pallet', 35.2, 5.6]
    ],
    walls: [['pipes', 'y', 1, 3, { w: 3, n: 4, z: 1.2, seed: 3 }], ['pipes', 'y', 5, 3, { w: 3, n: 3, z: 1.6, seed: 7 }], ['pipes', 'y', 9, 3, { w: 3, n: 4, z: 1.1, seed: 11 }],
      ['pipes', 'y', 13, 3, { w: 3, n: 4, z: 1.4, seed: 21 }], ['pipes', 'y', 17, 3, { w: 3, n: 3, z: 1.2, seed: 5 }], ['pipes', 'y', 21, 3, { w: 3, n: 4, z: 1.5, seed: 9 }],
      ['riser', 'y', 25, 3], ['pipes', 'y', 28.5, 3, { w: 3, n: 4, z: 1.3, seed: 13 }], ['pipes', 'y', 32, 3, { w: 3, n: 3, z: 1.2, seed: 2 }], ['clock', 'y', 24.2, 3], ['vent', 'y', 11.2, 3]],
    lights: [['strip', 3.0, 4.6, { p: .9 }], ['strip', 9.5, 4.6, { p: .8 }], ['strip', 15.8, 4.6, { p: .85, mode: 'flicker' }], ['strip', 21.6, 4.6, { p: .85 }],
      ['strip', 27.0, 4.6, { p: .95 }], ['strip', 33.0, 4.6, { p: .85 }]],
    start: { x: 2, y: 5.8, dir: 1 }
  });
  const BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' };
  const G = [12, 15, 18, 21, 24, 28.4, 31.2], GY = 5.5;
  const RUN0 = 13.6, BY = 5.5, pass = x => RUN0 + (x - 10.6) / 5.6;
  const STOP = 20.8, WAVE = 25.4, WV = 9, OUT = 31.0;
  // is grate i blowing at time t? A rhythm, with a gap that opens just as Brian gets to each one; off when Gary shuts the line;
  // then all of them, one after another up the tunnel; then off
  const on = (i, t) => {
    const x = G[i];
    if (t >= WAVE + (x - 8) / WV && t < OUT) return true;
    if (t >= STOP) return false;
    if (t > pass(x) - .4 && t < pass(x) + .3) return false;
    return ((t - i * .45) % 2.2 + 2.2) % 2.2 < 1.3;
  };
  const since = (i, t, v) => { let k = 0; while (k < 150 && on(i, t - (k + 1) / 30) === v) k++; return k / 30; };      // how long it has been in this state
  const plume = (s, q, x, y, i, t, big) => {
    const A = window.LOOKS.steam; if (!A) return;
    let f = -1;
    if (on(i, t)) { const d = since(i, t, true); f = d < 4 / 15 ? Math.floor(d * 15) : A.loop[0] + Math.floor(d * 15 + i * 5) % A.loop[1]; }
    else { const d = since(i, t, false); if (d < 6 / 12 && t > 1) f = A.die[0] + Math.floor(d * 12); }
    if (f < 0) return;
    s.folk.push({ look: 'steam', x, y, z: 0, cell: [f, 0], glow: .78, a: .97 });
    if (big) s.folk.push({ look: 'steam', x: x + .35, y: y + .3, z: 0, cell: [f < 4 ? f : A.loop[0] + (f + 6) % A.loop[1], 0], glow: .7, a: .9 });
  };
  S.length = 0;
  S.push({ room: 'short-l2', from: 0, len: 38.7, look: [[8, 5], [8, 5]], act(s, u, t, q) {
    s.pw = q.lights.map(() => 1); s.amb = q.th.amb.map(c => c * .55);
    const gp = [27.1, 5.05];
    // ---- the steam
    G.forEach((x, i) => plume(s, q, x, GY, i, t, t >= WAVE));
    // the cloud off the line rolls over Gary: puffs at his height, thickening as the wave reaches him, gone with the rest
    const A = window.LOOKS.steam, roll = seg(t, 27.5, 28.2) * (1 - seg(t, OUT, OUT + .5));
    if (A && roll > 0) [[-.5, .35, .25], [.45, .5, .45], [0, .75, .1], [-.2, .1, .7]].forEach(([dx, dy, dz], k) =>
      s.folk.push({ look: 'steam', x: gp[0] + dx, y: gp[1] + dy, z: dz, cell: [t > OUT ? A.die[0] + Math.min(5, Math.floor((t - OUT) * 12)) : A.loop[0] + Math.floor(t * 13 + k * 3) % A.loop[1], 0], glow: .74, a: roll }));
    // ---- Brian: in along the front of the tunnel; stops short of the first grate to watch; runs the gaps; stops; looks at Gary;
    // runs for it when the line goes; stops at the end and turns round
    const B = route([[[[2, BY], [10.6, BY]], 2.4, 0], [[[10.6, BY], [23.0, BY]], 5.6, RUN0], [[[23.0, BY], [25.5, 6.35], [29.6, 6.35], [33.6, 5.6]], 5.6, 26.0]], t);
    let bf = B.dir || [1, 0];
    if (!B.dir) {
      if (t < RUN0) bf = [1, -.15];
      else if (t < 16.3) bf = [-1, .1];                                  // looks back at what he just ran through
      else if (t < 26.0) bf = [gp[0] - B.p[0], gp[1] - B.p[1]];             // at Gary
      else bf = t < 31.4 ? [-1, .2] : [gp[0] - B.p[0], gp[1] - B.p[1]];
    }
    person(s, q, BR, B.p[0], B.p[1], bf, B.dir, B.dir ? B.dist : t, !B.dir, {}, B.dir && t > RUN0 ? 'run' : 'walk');
    // ---- Gary: at the valve, facing it, all along. Looks round at "Gary!"; turns back to it, and pulls it down; stands there through
    // the whole line going off, and through the cloud; looks at Brian at "how"
    const gface = t < 18.0 ? [-.2, -1] : t < 19.8 ? [-1, .4] : t < 32.2 ? [-.2, -1] : [1, .6];
    if (t > 20.2 && t < 20.9) pose(s, q, GA, gp[0], gp[1], gface, 'hide', t < 20.5 ? seg(t, 20.2, 20.4) * .3 : (1 - seg(t, 20.6, 20.9)) * .3);
    else person(s, q, GA, gp[0], gp[1], gface, null, t, true);
    // ---- camera: with Brian; on the grates while he waits; with the run; Brian and Gary; the wave and the run; the two of them after
    const mid = lerp(B.p, gp, .5);
    let c = [B.p[0] + 1.2, B.p[1] - .6];
    c = lerp(c, [13.2, 5.4], seg(t, 4.8, 6.6) * (1 - seg(t, 13.4, 14.4)));
    c = lerp(c, mid, seg(t, 16.0, 17.6));
    c = lerp(c, lerp(B.p, [22, 5], .35), seg(t, 25.0, 26.2));
    c = lerp(c, lerp([31.5, 5.6], gp, .45), seg(t, 27.4, 28.6));
    camAt(s, q, c[0], c[1]);
  } });
};
