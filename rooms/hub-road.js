// The Hub: a road tunnel with one steel door for each level. A door is dark and locked until someone has found that level,
// then its lamp comes on and it opens there. You get in by the stairwell in Level 1's store, or out of your suitcase.
(function (H) {
  const R = H.ramp, C = H.C, W = 50, D = [            // level, room, entry, door colour
    ['LEVEL 0', 'l0-threshold', 'A', R('5b4a1e 8c752f b89d47 d8c067 efdf9c')], ['LEVEL 1', 'l1-bay', 'B', R('20232e 3b414d 636a70 8f938e c0bfb0')], ['LEVEL 2', 'l2-pipes', 'A', R('2a1418 54271f 85422a b4683c dc9a5e')],
    ['LEVEL 4', 'l4-floor', 'A', R('1a2033 2a3450 3f4d6b 5b6c86 8393a3')], ['LEVEL 5', 'l5-hall', 'A', R('2a0d1c 4c1529 73223a 9a3a4c c56a68')], ['LEVEL 7', 'l7-sea', 'A', R('0b1424 162a44 24466a 3c6a8c 6c98b0')],
    ['LEVEL 37', 'l37-hall', 'L0', R('54607c 8592a8 b4c0cb dde3e0 fbfaf0'), 1], ['THE GRASSROOMS', 'grass-house', 'W', C.green], ['THE SANDROOMS', 'sand-rooms', 'A', R('5a2c30 8e4b38 c27a48 e6ac68 fad79a')]
  ];
  const walk = '#' + 'a'.repeat(W - 2) + '#', road = '#' + '.'.repeat(W - 2) + '#', wall = '#'.repeat(W);
  const walls = [], lights = [];
  D.forEach(([lv, to, at, ramp, tile], i) => {
    const x = 4 + i * 5, name = lv[0] + lv.slice(1).toLowerCase();
    walls.push(['steel', 'y', x, 0, { id: 'd' + i, to, at, oneway: 1, ramp, tile, label: name, need: 'lv:' + lv, shut: ['Locked, and cold through your gloves. Whatever is on the other side, you have not been there.'] }]);
    walls.push(['bulkhead', 'y', x + .5, 0, { z: 3.05, grp: 'l' + i }]);
    lights.push(['glow', x + .8, 1.1, { id: 'l' + i, face: 'y', z: 3.1, p: .9, r: 5, flag: 'lv:' + lv, color: [1, .78, .5] }]);
  });
  for (let k = 0; k < 7; k++) lights.push(['strip', 4 + k * 7, 6.5, { p: .95, r: 9, ...(k === 3 ? { mode: 'dying' } : {}) }]);
  walls.push(['screen', 'y', 6.3, 0, { kind: 'news', seed: 2, say: ['The news, in a language you almost know. It changes to another one while you are listening.'] }], ['screen', 'y', 21.3, 0, { kind: 'news', seed: 5 }],
    ['screen', 'y', 36.3, 0, { kind: 'map', dot: 9, say: ['It shows this road from above. There is a yellow dot on it, where you are standing.'] }],
    ['neon', 'y', 11.6, 0, { z: 2.8 }], ['neon', 'y', 31.6, 0, { z: 2.8, color: [90, 200, 255] }], ['fan', 'y', 16.2, 0, { z: 2.7 }], ['fan', 'y', 41.2, 0, { z: 2.7 }],
    ['pipe', 'y', 1, 0, { w: 47, z: 4.1, ramp: C.steel }], ['pipe', 'y', 1, 0, { w: 47, z: 3.85, ramp: C.white }], ['steel', 'x', 0, 7, { id: 'S', to: 'l1-store', at: 'S', label: 'Stairwell door', ramp: C.grey }]);
  H.room({
    id: 'hub-road', level: 'THE HUB', name: 'THE ROAD', theme: 'road', source: 'The_Hub', vast: 1, hub: 1, inner: 1, nocase: 1, redshift: 1,
    wrong: 'One screen shows this road from above, with a yellow dot where you stand.',
    map: [wall, walk, walk, road, road, road, road, road, road, road, walk, walk, wall],
    props: [['wetsign', 46.2, 10.3, { say: ['CAUTION. The floor is wet with something that smells of bleach. It is gone before you can touch it.'] }], ['drum', 2.2, 1.2, { paint: 'amber' }], ['drum', 2.2, 10.4, { paint: 'amber' }]],
    walls, lights,
    entries: { C: { x: 46.5, y: 2.2, dir: 0 } },
    start: { x: 3, y: 7.5, dir: 1 }
  });
})(HUM);
