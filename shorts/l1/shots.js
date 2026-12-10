// uses shorts/lib.js
// Brian Short: Level 1, the Habitable Zone. Brian shows off the crates; a little blackout; "Gary" waves from the far end of the aisle.
// But Gary has been sitting on the floor in the dark right behind Brian the whole time. The lights stutter: the far one is a Skin-Stealer.
// They run, hide behind the crates in the corner, and it walks off into the dark. "Gary, say something." Gary says nothing. Times from
// the room opening; voice lines at cues.json.
window.TEASER_EDIT = S => {
  const H = window.HUM, X = window.SHORT(H), { N, seg, lerp, person, pose, stealer, route, camAt } = X;
  H.room({
    id: 'short-l1', level: 'LEVEL 1', name: 'HABITABLE ZONE', theme: 'bay', source: 'level-1', vast: 1,
    map: [
      '######################',
      '#....................#',
      '#....................#',
      '#....................#',
      '#..........O.........#',
      '#....................#',
      '#..O.........~~......#',
      '#.............~......#',
      '#................O...#',
      '#....................#',
      '#....................#',
      '#....................#',
      '#....................#',
      '#....................#',
      '#.....~~..........O..#',
      '#......~.............#',
      '#....................#',
      '#....................#',
      '#.......O............#',
      '#....................#',
      '#....................#',
      '#....................#',
      '#....................#',
      '######################'
    ],
    props: [
      ['crate', 12.0, 11.7, { stack: 2 }], ['crate', 13.2, 11.9], ['pallet', 10.2, 11.0],                 // the crate that turned up
      ['crate', 14.7, 14.4, { stack: 2 }],                         // Gary's dark corner
      ['crate', 17.9, 18.9, { stack: 2 }], ['crate', 19.2, 18.3, { stack: 2 }], ['crate', 18.6, 17.4], ['drum', 17.0, 19.9, { paint: 'amber' }],   // where they hide
      ['pallet', 2.2, 2.4], ['crate', 1.4, 1.3], ['drum', 1.2, 9.2, { paint: 'grey' }], ['wetsign', 8.6, 14.9], ['crate', 20.0, 3.2, { stack: 2 }]
    ],
    walls: [['vent', 'y', 10, 0], ['outlet', 'x', 0, 12], ['fusebox', 'y', 15, 0]],
    lights: [
      ['strip', 4.6, 12.9, { p: 1.0 }],             // 0 where Brian comes in
      ['strip', 11.0, 12.7, { p: .95, turn: 1 }],   // 1 the crate
      ['strip', 15.9, 15.4, { p: .9 }],             // 2 over Gary: dead until it buzzes on
      ['strip', 4.2, 2.8, { p: 1.0, turn: 1 }],     // 3 the far end, where "Gary" stands
      ['strip', 8.4, 7.8, { p: .55 }],              // 4 halfway up the aisle
      ['strip', 19.2, 19.6, { p: .9, turn: 1 }],    // 5 the hiding corner
      ['strip', 16.6, 9.6, { p: .6 }]               // 6 fill
    ],
    start: { x: 2.5, y: 13.4, dir: 1 }
  });
  const BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' }, FAKE = () => X.look(GA, 'hazmat');
  S.length = 0;
  S.push({ room: 'short-l1', from: 0, len: 46.4, look: [[8, 12], [8, 12]], act(s, u, t, q) {
    // ---- light. A little blackout during "little blackouts"; the far end stutters while the thing comes closer; Gary's lamp buzzes on
    const black = t > 14.7 && t < 15.5 ? 0 : 1;
    const reveal = t > 26.2 && t < 27.35 ? (t < 26.6 || (t > 26.9 && t < 27.3) ? 0 : 1) : 1;      // off, on (closer, still Gary), off, on (it)
    const garyLamp = t < 20.9 ? 0 : t < 21.5 ? X.flick(t, 20.9, 21.5, 1.3) * .9 : .9;
    s.pw = q.lights.map((l, i) => (i === 2 ? garyLamp : 1) * black * reveal);
    s.amb = q.th.amb.map(c => c * .3 * black);
    // ---- Brian. Walks in to the crate; crouches at it; stands; turns to the far end and takes a few steps; turns back to Gary;
    // turns to "Gary" again; runs for the corner and hides; stands up when it has gone; turns to Gary
    const B = route([[[[2.5, 13.4], [12.4, 13.4]], 2.4, 0], [[[12.4, 13.4], [10.6, 12.0]], 2.3, 18.4], [[[10.6, 12.0], [14.0, 15.5], [19.8, 20.3]], 5.6, 27.7]], t);
    const run = t > 27.7 && B.dir;
    let bf = B.dir || [1, 0];
    if (!B.dir) {
      if (t < 6.2) bf = [1, 0]; else if (t < 12.4) bf = [-.2, -1]; else if (t < 17.0) bf = [1, .6]; else if (t < 18.4) bf = [-1, -.9];
      else if (t < 21.4) bf = [-1, -.9]; else if (t < 24.8) bf = [15.6 - B.p[0], 15.6 - B.p[1]]; else if (t < 27.7) bf = [-1, -.9];
      else if (t < 37.0) bf = [-1, -1]; else bf = [18.5 - B.p[0], 21.3 - B.p[1]];                                                   // at the corner: peeks back, then to Gary
    }
    if (t > 6.2 && t < 12.6) { const k = t < 12.0 ? seg(t, 6.2, 6.6) : 1 - seg(t, 12.0, 12.6); pose(s, q, BR, B.p[0], B.p[1], bf, 'hide', k * .99); }
    else if (t > 29.8 && t < 35.2) { const k = t < 34.6 ? seg(t, 29.8, 30.1) : 1 - seg(t, 34.6, 35.2); pose(s, q, BR, B.p[0], B.p[1], bf, 'hide', k * .99); }
    else person(s, q, BR, B.p[0], B.p[1], bf, B.dir, B.dir ? B.dist : t, !B.dir, {}, run ? 'run' : 'walk');
    // ---- Gary. On the floor in the dark against the crates, legs out, facing the aisle, all along. When his lamp comes on he turns his
    // head to Brian. At "run" he gets up and runs for the corner too, crouches; stands; looks at Brian; at "Gary?" looks at us
    const gs = [15.5, 15.6], G = route([[[gs, [17.4, 18.3], [18.5, 21.3]], 5.6, 28.3]], t);
    if (t < 27.9) pose(s, q, GA, gs[0], gs[1], t < 22.3 ? [-1, -.2] : [-1, -.7], 'sit', t * .7);
    else if (t < 28.3) pose(s, q, GA, gs[0], gs[1], [1, .9], 'wake', seg(t, 27.9, 28.3));
    else if (G.dir) person(s, q, GA, G.p[0], G.p[1], G.dir, G.dir, G.dist, false, {}, 'run');
    else if (t < 35.6) { const k = t < 35.0 ? seg(t, 29.6, 29.9) : 1 - seg(t, 35.0, 35.6); pose(s, q, GA, G.p[0], G.p[1], [-1, -1], 'hide', k * .99); }
    else person(s, q, GA, G.p[0], G.p[1], t < 42.4 ? [B.p[0] - G.p[0], B.p[1] - G.p[1]] : [1, 1], null, t, true);
    // ---- it. Stands at the far end as Gary. Each time the lights come back it is closer; the second time it is itself, and it runs.
    // It stops at the crates, looks round, and walks off up the aisle into the dark
    const pts0 = [[4.2, 3.4], [7.0, 6.2], [8.8, 8.6]], at = t < 26.6 ? 0 : t < 27.3 ? 1 : 2;
    const K = route([[[pts0[2], [14.5, 10.8], [17.2, 14.6]], 4.35, 27.8], [[[17.2, 14.6], [14.6, 10.2], [6.0, 4.2], [3.6, 1.6]], 2.7, 32.6]], t);
    if (t < 27.8) { const p = pts0[at]; if (reveal || t < 26.2) stealer(s, q, p[0], p[1], [1, 1], null, t, true, at < 2 ? FAKE() : null); }
    else if (K.dir) stealer(s, q, K.p[0], K.p[1], K.dir, K.dir, K.dist, false, null, { run: t < 31 });
    else if (t < 32.6) stealer(s, q, K.p[0], K.p[1], [[1, .4], [.3, 1], [1, 1], [1, -.2]][Math.floor((t - 30.4) * 1.6) % 4], null, t, true, null);
    // ---- camera. Brian; the crate; up the aisle at "Gary"; down to the real Gary; between Brian and the thing; with the run; the corner
    const far = [4.2, 3.4], gary = [15.5, 15.6];
    let c = [B.p[0] + .8, B.p[1] + .2];
    if (t > 5) c = lerp(c, [12.0, 13.2], seg(t, 5, 6.5));
    c = lerp(c, lerp([11.2, 12.4], far, .5), seg(t, 17.2, 19.2));
    c = lerp(c, lerp(B.p, gary, .5), seg(t, 21.0, 22.2));
    c = lerp(c, lerp(B.p, [8.8, 8.6], .45), seg(t, 24.8, 25.8));
    c = lerp(c, lerp(B.p, [16.8, 18.0], .4), seg(t, 27.8, 29.4));
    c = lerp(c, [17.4, 18.6], seg(t, 29.4, 30.6));
    c = lerp(c, [18.6, 19.8], seg(t, 34.6, 36.2));
    camAt(s, q, c[0], c[1]);
  } });
};
