// uses shorts/lib.js
// Brian Short: The Hub. A road tunnel lined with door frames standing on their own, each one a window onto another level. Brian is
// giving the tour. "Pretty quiet, usually" — Gary bursts out of the Level 0 door at a sprint and the lights on that stretch die: a Smiler
// comes out after him. Gary dives into the Level 37 door; the grin stops where the light starts, turns to Brian in the dark, and goes
// back the way it came, right past him. Then Gary strolls out of the Sandrooms door behind Brian. Times from the room opening.
window.TEASER_EDIT = S => {
  const H = window.HUM, X = window.SHORT(H), R = H.ramp, { N, seg, lerp, person, route, camAt, outOfWall, stealer } = X;
  const PANE = 2.72;                                                      // the plane of every door's picture (frames at y 2.2)
  const DOORS = [                                                         // x of the frame, picture: land, sky
    [5, null, null], [12, R('1b4f6a 2f7f9c 4fb0c8 8fd8e0 d0f4f4'), R('8fa0b0 b8c4cc d8e0e4 eef2f2 ffffff')],
    [19, R('5b4a1e 8c752f b89d47 d8c067 efdf9c'), R('6b5a24 9c8538 c8ad52 e2cd76 f4e8b0')],
    [27, R('5a2c30 8e4b38 c27a48 e6ac68 fad79a'), R('c27a48 e6ac68 f0c890 fad79a fff0d0')],
    [32, R('05070b 0b1424 162a44 24466a 3c6a8c'), R('05070b 080c14 0b1424 101c30 162a44')]];
  const GLOW = [[.5, 1, .55], [.6, .9, 1], [1, .85, .45], [1, .7, .45], [.35, .5, .8]];
  H.room({
    id: 'short-hub', level: 'THE HUB', name: 'THE ROAD', theme: 'road', source: 'The_Hub', vast: 1,
    map: ['######################################', ...Array(9).fill('#....................................#'), '######################################'],
    props: [...DOORS.map(([x, land, sky], i) => ['doorway', x, 2.2, { dir: 0, seed: i * 3 + 1, glow: .8, ...(land ? { land, sky } : {}) }]),
      ['drum', 1.3, 1.3, { paint: 'amber' }], ['wetsign', 35.6, 8.6], ['drum', 36.2, 1.4, { paint: 'amber' }]],
    walls: [['neon', 'y', 9.6, 0, { z: 2.8 }], ['screen', 'y', 16.0, 0, { kind: 'news', seed: 2 }], ['fan', 'y', 23.6, 0, { z: 2.7 }], ['neon', 'y', 30.2, 0, { z: 2.8, color: [90, 200, 255] }],
      ['pipe', 'y', 1, 0, { w: 36, z: 4.1, ramp: H.C.steel }], ['pipe', 'y', 1, 0, { w: 36, z: 3.85, ramp: H.C.white }]],
    lights: [['strip', 4.5, 6.5, { p: .95, r: 9 }], ['strip', 11.5, 6.5, { p: .95, r: 9 }], ['strip', 20.0, 6.5, { p: .9, r: 8 }], ['strip', 27.5, 6.5, { p: .95, r: 9 }], ['strip', 34, 6.5, { p: .9, r: 9 }],
      ...DOORS.map(([x], i) => ['glow', x + 1, 3.0, { face: 'y', z: 1.4, p: .6, r: 4, color: GLOW[i] }])],
    start: { x: 3, y: 7, dir: 1 }
  });
  const BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' };
  const SHED = 29.9, RUN = 31.6, CHASE = 31.85, FAKE = () => X.look(GA, 'hazmat');
  const DARK0 = 14.35, DARK1 = 20.6, L0LAMPS = [2, 7];                   // the lamps on the Level 0 stretch: the road strip and the door's own glow
  S.length = 0;
  S.push({ room: 'short-hub', from: 0, len: 36.6, look: [[10, 6], [10, 6]], act(s, u, t, q) {
    const dark = t > DARK0 && t < DARK1 ? (t < DARK0 + .35 ? X.flick(t, DARK0, DARK0 + .35, 1.4) * .5 : t > DARK1 - .4 ? X.flick(t, DARK1 - .4, DARK1, 1.2) : 0) : 1;
    s.pw = q.lights.map((l, i) => L0LAMPS.includes(i) ? dark : 1); s.amb = q.th.amb.map(c => c * (.7 - .25 * (1 - dark)));
    // ---- Brian: along the road; stops at the pool door; on to the Level 0 door; stands frozen while it is out; turns to Gary
    const B = route([[[[3, 7], [12.4, 6.6]], 2.4, 0], [[[12.4, 6.6], [20.6, 6.4]], 2.4, 8.6], [[[20.6, 6.4], [19.4, 7.1], [7, 7.6]], 5.6, RUN]], t);
    let bf = B.dir || [1, 0];
    if (!B.dir) {
      if (t < 8.6) bf = [.6, -1];
      else if (t < 14.5) bf = [-.3, -1];
      else if (t < 21.2) { const sp = smiler(t); bf = sp ? [sp[0] - B.p[0], sp[1] - B.p[1]] : [-1, -.3]; }
      else bf = [G2(t).p[0] - B.p[0], G2(t).p[1] - B.p[1]];
    }
    if (t > RUN + .2 && !B.dir) {} else person(s, q, BR, B.p[0], B.p[1], bf, B.dir, B.dir ? B.dist : t, !B.dir, {}, t > RUN ? 'run' : 'walk');
    // ---- Gary: out of the Level 0 door at a sprint, along the road, into the pool door. Later, out of the Sandrooms door, strolling
    const G1 = route([[[[20.0, 2.2], [20.0, 4.6], [13.0, 4.9], [13.0, 2.1]], 5.6, DARK0 + .05]], t);
    if (t > DARK0 + .05 && G1.dir) { const [x, y] = G1.p; person(s, q, GA, x, y, G1.dir, G1.dir, G1.dist, false, y < PANE + .7 ? outOfWall(q, x, y, PANE) : {}, 'run'); }
    function G2(t) { return route([[[[28.0, 2.2], [28.0, 4.8], [22.7, 5.6]], 2.4, 21.0]], t); }
    // ...but Gary went into the pool door, and this one is dry. It is not Gary: the suit flickers off it, and it goes after Brian
    if (t > 21.0 && t < SHED) { const g = G2(t), [x, y] = g.p, wall = y < PANE + .7 ? outOfWall(q, x, y, PANE) : {};
      if (g.dir) stealer(s, q, x, y, g.dir, g.dir, g.dist, false, FAKE(), wall); else stealer(s, q, x, y, [B.p[0] - x, B.p[1] - y], null, t, true, FAKE()); }
    else if (t >= SHED && t < CHASE) { const [x, y] = G2(t).p, k = (t - SHED) / .7;
      stealer(s, q, x, y, [B.p[0] - x, B.p[1] - y], null, t, true, k < 1 && (Math.floor(t * 12) % 3 === 0) ? FAKE() : null); }
    else if (t >= CHASE) { const K = route([[[[22.7, 5.6], [19.6, 6.6], [5.6, 7.4]], 4.6, CHASE]], t); if (K.dir) stealer(s, q, K.p[0], K.p[1], K.dir, K.dir, K.dist, false, null, { run: true }); }
    // ---- the grin: right behind him out of the door, low along the road, stops where the light starts, turns on Brian, goes back past him
    function smiler(t) {
      if (t < DARK0 + .4 || t > 20.4) return null;
      const r = route([[[[20.0, 2.2], [20.0, 4.4], [16.6, 4.7]], 5.4, DARK0 + .4], [[[16.6, 4.7], [19.6, 5.6], [20.0, 2.1]], 4.2, 18.4]], t);
      return r.p;
    }
    const sp = smiler(t);
    if (sp) {
      const gape = t > 16.2 && t < 18.4 ? 4 + Math.min(2, Math.floor((t - 16.2) * 6)) : [0, 1, 2, 1][Math.floor(t * 2) % 4];
      s.folk.push({ look: 'smiler', x: sp[0], y: sp[1], z: .25, cell: [gape, 0], a: seg(t, DARK0 + .4, DARK0 + .7), glow: 1, ...(sp[1] < PANE + .5 ? { cut: outOfWall(q, sp[0], sp[1], PANE).cut, deep: 1.6 } : {}) });
    }
    // ---- camera: with Brian; the pool door; Brian at the Level 0 door with Gary's run; Brian and the grin; Brian and Gary
    const bp = t > RUN ? [20.6, 6.4] : B.p;                               // held still for the chase: they run off the frame
    let c = [bp[0] + 1.0, bp[1] - 1.6];
    c = lerp(c, [16.6, 5.0], seg(t, 14.2, 15.4));
    c = lerp(c, lerp(bp, [24.5, 4.5], .4), seg(t, 20.6, 22.0));
    camAt(s, q, c[0], c[1]);
  } });
};
