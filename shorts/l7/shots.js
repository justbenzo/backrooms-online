// uses shorts/lib.js
// Brian Short: Level 7, Thalassophobia. In the game's own room: Brian and Gary already far out on the dark sea in a raft, Brian paddling.
// The one thing that lives here slides by beneath them, over the lamps on the sea bed. Gary starts splashing with his paddle. It turns,
// and comes back. Brian paddles hard for the walkway; they scramble off onto the carpet as it arrives, and it sinks back out. Times
// from the room opening; voice lines at cues.json.
window.SHORT_GAME = ['ride', 'raft', 'splash'];
window.SHORT_DRESS = [['ride', { hat: 'hardhat', suit: 'suit_white' }], ['ride', { suit: 'suit_orange' }]];
window.TEASER_EDIT = S => {
  const H = window.HUM, X = window.SHORT(H), { N, seg, lerp, route, camAt, person } = X;
  const BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' }, TAU = Math.PI * 2;
  const iso = a => Math.atan2(Math.cos(a) - Math.sin(a), Math.cos(a) + Math.sin(a));
  const face = a => { const k = (Math.round(iso(a) / (Math.PI / 8)) + 16) % 16; return [k >> 1, k & 1]; };     // as riders.js: row, and the half-step
  // the raft: drifts in, waits, then the dash for the walkway. Heading eases round to wherever it is going
  // the game's room sits inside a much bigger sea here, so there is water to the horizon all round: everything is OY further down
  const OY = 16, PR = 22, PB = 12, P = ([x, y]) => [x, y + OY];
  const RAFT = [[[[32.4, 4.6], [29.6, 7.4]], .45, 0], [[[29.6, 7.4], [26.8, 10.0], [24.9, 12.1]], 2.6, 21.0]].map(([pts, v, t0]) => [pts.map(P), v, t0]);
  const LAND = 24.25;
  // the game's room, with more lamps on the sea bed under where they paddle: the shape only shows by covering their glow.
  // A lamp at depth 2.6 glows on the surface about 3 tiles further out (+x +y)
  const GLOWS = [[30, 6], [33, 9], [27, 9.5], [31, 12.5], [26, 13], [35, 4], [24, 6], [34, 14]];
  const sh = l => l.map(([k, x, y, ...o]) => [k, x, y + OY, ...o]), W = L7 => L7.map[0].length, sea = n => 'w'.repeat(n);
  const copy = L7 => ({ ...L7, id: 'short-l7', map: [...Array(OY).fill(sea(W(L7) + PR)), ...L7.map.map(r => r + sea(PR)), ...Array(PB).fill(sea(W(L7) + PR))],
    props: sh(L7.props), items: sh(L7.items || []), walls: (L7.walls || []).map(([k, a, x, y, ...o]) => [k, a, x, y + OY, ...o]), start: { ...L7.start, y: L7.start.y + OY },
    lights: [...sh(L7.lights), ...GLOWS.map(([x, y], i) => ['under', x - 3.05, y - 3.05 + OY, { z: -2.6, p: 1.3 + (i % 3) * .15, color: [.5, 1, .95] }])] });
  if (H.rooms['l7-sea']) H.room(copy(H.rooms['l7-sea']));
  else { const add = H.room; H.room = r => { add(r); if (r.id === 'l7-sea') add(copy(r)); }; }      // the room files load after this one
  S.length = 0;
  S.push({ room: 'short-l7', from: 0, len: 32.1, look: [[30, 22], [30, 22]], act(s, u, t, q) {
    s.pw = q.lights.map(l => l.mode === 'dying' ? .5 : 1);
    const wz = q.th.wz ?? -.16, r = route(RAFT, Math.min(t, LAND)), bob = Math.sin(t * 1.7) * .03 + (t > 21 && t < LAND ? Math.sin(t * 9) * .015 : 0);
    const H0 = Math.atan2(1, .55), H1 = Math.atan2(12.1 - 7.4, 24.9 - 29.6), k = seg(t, 20.9, 21.9);   // idling turned toward us; swung round for the dash
    const head = H0 + Math.atan2(Math.sin(H1 - H0), Math.cos(H1 - H0)) * k;
    const [rx, ry] = r.p, A = window.LOOKS.raft, col = ((Math.round(iso(head) / TAU * A.head) % A.head) + A.head) % A.head, z = wz + bob - .1;
    s.folk.push({ look: 'raft', x: rx, y: ry, z, cell: [col, 0], sort: -1.5 }, { look: 'raft', x: rx, y: ry, z, cell: [col, 1], sort: 1.5 });
    // ---- the two of them aboard, side by side as the game seats two: the one on the left strokes on the left (frames 1-4), the other on the right. Gary splashes from 16.6 to 19.6; both dig in for the dash
    const [row, half] = face(head), ride = X.look(BR, 'ride'), rideG = X.look(GA, 'ride'), R = window.LOOKS[ride] || window.LOOKS.ride;
    const ax = Math.cos(head), ay = Math.sin(head);
    const paddle = (seat, go, rate) => R.row[0] + (go ? 1 + Math.floor(t * rate + seat * .5) % 4 + (seat & 1 ? 4 : 0) : 0) + half * R.row[1] / 2;
    if (t < LAND) {
      s.folk.push({ look: ride, x: rx + ay * .38, y: ry - ax * .38, z: wz + .12 + bob, cell: [paddle(0, t < 16 || t > 20.9, t > 20.9 ? 8 : 4.2), row], sort: .1 });
      s.folk.push({ look: rideG, x: rx - ay * .38, y: ry + ax * .38, z: wz + .12 + bob, cell: [paddle(1, (t > 16.6 && t < 19.6) || t > 20.9, t > 16.6 && t < 19.6 ? 9 : 8), row], sort: .05 });
    } else {
      // off the raft onto the carpet: two quick steps, then they turn to look back at the water
      const B = route([[[[rx + ay * .38, ry - ax * .38], P([23.4, 12.7])], 2.6, LAND]], t), G = route([[[[rx - ay * .38, ry + ax * .38], P([23.3, 11.5])], 2.6, LAND + .15]], t);
      person(s, q, BR, B.p[0], B.p[1], B.dir || [1, -.4], B.dir, B.dir ? B.dist : t, !B.dir);
      person(s, q, GA, G.p[0], G.p[1], G.dir || (t < 29 ? [1, .3] : [.2, 1]), G.dir, G.dir ? G.dist : t, !G.dir);
    }
    // Gary's paddle slapping the water, one side then the other
    if (t > 16.6 && t < 19.9) for (let n = 0; n < 2; n++) { const t0 = 16.6 + (Math.floor((t - 16.6) / .42) - n) * .42, f = Math.floor((t - t0) * 12); if (t0 < 16.6 || f > 5) continue;
      const side = Math.round((t0 - 16.6) / .42) & 1 ? 1 : -1, sx = rx - ay * .8 + ax * .35 * side, sy = ry + ax * .8 + ay * .35 * side;      // Gary's side
      s.folk.push({ look: 'splash', x: sx, y: sy, z: wz, cell: [f, 0], sort: .6 }); }
    // ---- the shape beneath. First pass: wide, unhurried, under the raft and over the lamp on the bed. Second: from the dark, straight
    // at the raft, after it to the drop-off, where it stops, turns, and sinks away
    let b = null;
    if (t > 8.5 && t < 18.0) { const k = seg(t, 8.5, 18.0), p = lerp([13.75, 18.75], [41.75, -7.25], k), d = [28, -26], l = Math.hypot(...d); b = [p[0], p[1], d[0] / l, d[1] / l, Math.min(1, k * 5, (1 - k) * 5)]; }
    else if (t > 19.4 && t < 28.5) {
      const p = t < 21 ? lerp([42, 16], [32, 9.4], seg(t, 19.4, 21)) : t < 24.8 ? lerp([32, 9.4], [27.4, 11.0], (t - 21) / 3.8) : lerp([27.4, 11.0], [36, 20], seg(t, 25.6, 28.5));
      const d = t < 25.2 ? [-1, -.6] : [1, 1.1], l = Math.hypot(...d);
      b = [p[0], p[1], d[0] / l, d[1] / l, Math.min(1, (t - 19.4) * 2, (28.5 - t) * .9)];
    }
    if (b) b[1] += OY;
    s.beast = b;
    s.sight = [.24, .38, .42, 10]; s.amb = q.th.amb.map(c => c * 3);   // more of the water round them than the game shows, so the shape reads on a phone
    s.hero = [rx, ry, wz];                                               // the glow the game puts round the player, on the raft
    // ---- camera: the raft; wider for the shape's first pass; with the dash; the walkway
    let c = lerp([rx - .4, ry + .4], [rx + 1.2, ry + 1.6], seg(t, 9, 11) * (1 - seg(t, 15.5, 17)));
    c = lerp(c, lerp([rx, ry], P([27.5, 9.5]), .5), seg(t, 20.4, 21.6));
    c = lerp(c, P([24.6, 12.0]), seg(t, 23.2, 24.6));
    camAt(s, q, c[0], c[1]);
  } });
};
