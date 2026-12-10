// uses shorts/lib.js
// Brian Short: Level 5, the Terror Hotel. Every door is room 5. Knock once and something knocks back once. Brian shows how polite
// it is; Gary knocks "shave and a haircut" — and every door in the hall answers "two bits". The lights start going out from the far
// end. Walk, don't run: they run. Out through the door at the end of the wing just ahead of the dark. Then, from their side of that
// door, Gary knocks. Times from the room opening; voice lines at cues.json.
window.TEASER_EDIT = S => {
  const H = window.HUM, X = window.SHORT(H), { seg, lerp, person, pose, route, camAt, outOfWall } = X;
  const BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' };
  // the game's hall, with more doors (all room 5) and a bulb every few steps, so the dark can come down it one bulb at a time
  const DOOR = { no: 1, ramp: H.C.wood, frame: H.C.wood };
  const BULBS = [[15.2, 1.56], [11.6, 1.56], [8.2, 1.56], [5.0, 1.56], [1.56, 4.4], [1.56, 11.6]];
  const copy = r => ({ ...r, id: 'short-l5', walls: [...r.walls.map(w => w[0] === 'door' ? [w[0], w[1], w[2], w[3], { ...DOOR, ...(w[4].id === 'B' ? { id: 'B', open: 1 } : {}) }] : w), ['door', 'y', 14.6, 0, DOOR], ['door', 'y', 17.0, 0, DOOR]],
    lights: [...r.lights, ...BULBS.map(([x, y]) => ['bulb', x, y, { p: 1.3, r: 7 }])] });
  if (H.rooms['l5-hall']) H.room(copy(H.rooms['l5-hall']));
  else { const add = H.room; H.room = r => { add(r); if (r.id === 'l5-hall') add(copy(r)); }; }
  // how far the dark has come, in tiles along the hall from its far end, and where each light sits on that line
  const DARK = 18.6, FAST = 21.6, front = t => t < DARK ? -1 : t < FAST ? (t - DARK) * 3 : 9 + (t - FAST) * 8;
  // the wing's end door (B), drawn here so it can swing: hinged at its far edge, it opens out into the hall. 8 frames, shut to 100 degrees.
  // Brian pulls it open (23.07-23.32), they go through, it is pulled shut behind them (23.85-24.0) as the dark reaches it
  const HINGE = [1, 11.14], LEAFW = 1.32, LEAFH = 2.74, OPEN = [23.07, 23.32], SHUT = [23.85, 24.0];
  const leafSheet = () => {
    if (window.LOOKS.leaf5) return; const FW = 64, FH = 84, ax = 32, ay = 74, F = 8, C = H.C.wood;
    const mk = () => Object.assign(document.createElement('canvas'), { width: FW * F, height: FH }), c = mk(), n = mk(), g = c.getContext('2d'), h = n.getContext('2d');
    h.fillStyle = 'rgb(128,128,255)'; h.fillRect(0, 0, FW * F, FH);
    const rgb = v => `rgb(${v.map(x => Math.round(x <= 1 ? x * 255 : x)).join(',')})`;
    for (let i = 0; i < F; i++) {
      const th = i / (F - 1) * 1.75, ex = Math.sin(th) * LEAFW, ey = Math.cos(th) * LEAFW;       // the free edge, from the hinge
      const P = (u, z) => [i * FW + ax + (ex * u - ey * u) * 16, ay + (ex * u + ey * u) * 8 - z * 20];
      const quad = (u0, u1, z0, z1, col) => { g.fillStyle = col; g.beginPath(); [[u0, z0], [u1, z0], [u1, z1], [u0, z1]].forEach(([u, z], k) => { const [x, y] = P(u, z); k ? g.lineTo(x, y) : g.moveTo(x, y); }); g.closePath(); g.fill(); };
      quad(0, 1, 0, LEAFH, rgb(C[1])); quad(.04, .96, .04, LEAFH - .04, rgb(C[2]));
      quad(.16, .84, .3, 1.15, rgb(C[1])); quad(.19, .81, .33, 1.12, rgb(C[3])); quad(.16, .84, 1.45, 2.5, rgb(C[1])); quad(.19, .81, 1.48, 2.47, rgb(C[3]));
      quad(.82, .9, 1.22, 1.32, rgb(H.C.amber[3]));
    }
    window.LOOKS.leaf5 = { w: FW, h: FH, ax, ay, frames: F, ready: 1 }; H.R.addLook('leaf5', c, n);
  };
  const along = (x, y) => y < 6 ? 19 - x : 18 + (y - 1);
  S.length = 0;
  S.push({ room: 'short-l5', from: 0, len: 27.6, look: [[12, 3], [12, 3]], act(s, u, t, q) {
    const f = front(t);
    s.pw = q.lights.map(l => { const d = f - along(l.x, l.y); return d < 0 ? 1 : d < .7 ? X.flick(d, 0, .7, 2) * .6 : 0; });
    s.amb = q.th.amb.map(c => c * (1 - .55 * seg(f, 0, 30)));
    // ---- Brian: in along the hall to the knocking door; knocks at 10.0; then the walk, the run, and through the door at the end of the wing
    const KNOCK = [7.6, 1.95], OUT = [[KNOCK, [4.2, 3.0]], 2.4, 19.4], RUN = [[[4.2, 3.0], [3.6, 9.6], [2.3, 11.3]], 5.6, 21.6], IN = [[[2.3, 11.3], [1.4, 11.9], [0.3, 11.9]], 5.6, OPEN[1]];
    const B = route([[[[18.2, 3.4], [12.6, 2.6], KNOCK], 2.4, 0], [OUT[0], OUT[1], OUT[2]], RUN, IN], t);
    let bf = B.dir || [.7, -1];
    if (!B.dir && t > 11 && t < 17.2) bf = [1, .25];                       // turned to us for "very polite", then to Gary
    if (!B.dir && t > 17.2 && t < 19.4) bf = [.7, .6];                     // looking down the hall at the doors
    // a knock is seen: fist up, the rap (on the sound), the forearm back. raps: the times the knuckles meet the door
    const knockAt = (raps, a, b) => t < a || t > b ? -1 : raps.some(k => t >= k && t < k + .07) ? 1 : t >= raps[0] ? 2 : 0;
    const bx = B.p[0], by = B.p[1], bk = knockAt([10.0], 9.7, 10.5);
    if (t > OPEN[0] - .05 && t < OPEN[1]) pose(s, q, BR, bx, by, [-1, -.2], 'knock', 0);      // a hand on the handle, pulling
    else if (bk >= 0) pose(s, q, BR, bx, by, [.7, -1], 'knock', bk);
    else if (bx > .45) person(s, q, BR, bx, by, bf, B.dir, B.dir ? B.dist : t, !B.dir, bx < 1.8 ? outOfWall(q, bx, by, 1, 'x') : {}, t > 21.6 ? 'run' : 'walk');
    // ---- Gary: a step behind him; next to him at the door; knocks his rhythm; then after Brian, a little late
    const GK = [10.9, 2.5], G = route([[[[19.8, 4.2], [14.0, 3.4], GK], 2.4, .5], [[GK, [9.9, 1.9]], 1.6, 14.3], [[[9.9, 1.9], [4.6, 3.3]], 2.6, 19.7], [[[4.6, 3.3], [3.8, 9.6], [2.4, 11.6], [1.3, 11.95], [0.3, 11.95]], 5.6, 22.0]], t);
    let gf = G.dir || [-1, -.2];
    if (!G.dir && t > 14.9 && t < 17.0) gf = [-.4, -1];
    if (!G.dir && t > 17.0) gf = [.8, .5];
    const gx = G.p[0], gy = G.p[1], gk = knockAt([15.3, 15.55, 15.67, 15.8, 16.05], 15.0, 16.4);
    if (gk >= 0) pose(s, q, GA, gx, gy, [-.4, -1], 'knock', gk);
    else if (gx > .45) person(s, q, GA, gx, gy, gf, G.dir, G.dir ? G.dist : t, !G.dir, gx < 1.8 ? outOfWall(q, gx, gy, 1, 'x') : {}, t > 22.0 ? 'run' : 'walk');
    // ---- camera: the hall; down to the door; with them as they go; it holds on the door they went through
    let c = lerp([14, 2.2], [10, 2.6], seg(t, 1, 5));
    c = lerp(c, lerp([B.p[0] + .6, B.p[1] + .4], [3.4, 6.5], seg(t, 21.2, 22.6)), seg(t, 19.6, 20.6));
    c = lerp(c, [3.2, 10.0], seg(t, 22.6, 23.4));
    leafSheet(); const sw = t < OPEN[0] ? 0 : t < OPEN[1] ? seg(t, OPEN[0], OPEN[1]) : t < SHUT[0] ? 1 : t < SHUT[1] ? 1 - seg(t, SHUT[0], SHUT[1]) : 0;
    const fr = Math.round(sw * 7), d = fr < 2 ? 1.5 : .08;      // shut, it must sort in front of the wall it sits in: moved out along x+y, lifted back by the same on screen
    const k = fr < 2 ? LEAFW / 2 - .1 : 0;      // and shut, one leaf over: it lies across the opening, not beside it
    s.folk.push({ look: 'leaf5', x: HINGE[0] + d + k, y: HINGE[1] + d - .08, z: (2 * d - .08) * .4 + k * .8, cell: [fr, 0] });
    camAt(s, q, c[0], c[1]);
  } });
};
