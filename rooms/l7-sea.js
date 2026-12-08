HUM.room({
  id: 'l7-sea', level: 'LEVEL 7', name: 'THALASSOPHOBIA', theme: 'sea', source: 'level-7', vast: 1,
  wrong: 'The carpet keeps going, just under the surface, out into the dark.',
  map: [
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwww########wwwwwwwwwwwwwwwwwwwwwww',
    'wwwww#1111111wwwwwwwwwwwwwwwwwwwwwww',
    'wwwww#1111111wwwwwwwwwwwwwwwwwwwwwww',
    'wwwww#111111111111111111wwwwwwwwwwww',
    'wwwww#111111111111111111wwwwwwwwwwww',
    'wwwww#1111111wwwwwwwww11wwwwwwwwwwww',
    'wwwww#1111111wwwwwwwww11wwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwww11wwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwww11wwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwww11wwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwww11www1111wwwww',
    'wwwwwwwwwwwwwwwwwwwwww11www1111wwwww',
    'wwwwwwwwwwwwwwwwwwwwww111111111wwwww',
    'wwwwwwwwwwwwwwwwwwwwww111111111wwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwww1111wwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww'
  ],
  props: [
    ['bookcase', 6.05, 5.04, { seed: 3, say: ['Every book is the same tide table. The last entry in each is today, and it only goes up.'] }], ['chair', 8.6, 7, { dir: 1, ramp: HUM.C.green }], ['table', 9.8, 7.1],
    ['lamp', 17.2, 6.9, { grp: 'l1' }], ['lamp', 22.9, 12.2, { grp: 'l2' }], ['lamp', 29.4, 14.2, { grp: 'l3' }],
    ['doorway', 27.4, 14.1, { dir: 0, id: 'B', label: 'Tiled doorway', glow: .5, land: HUM.ramp('0e3f5c 1a6a86 2f97a8 6cc6c4 b6ecdc'), sky: HUM.ramp('54607c 8592a8 b4c0cb dde3e0 fbfaf0'), grp: 'out', to: 'l37-pit', at: 'D' }]
  ],
  items: [['almond', 10.6, 9.3]],
  walls: [['door', 'x', 5, 9, { id: 'A', to: 'l5-hall', at: 'B' }], ['picture', 'y', 9.4, 4, { w: 1.4, h: 1, z: 1.5, sky: HUM.C.blue, land: HUM.C.steel, seed: 3, label: 'Painting', say: ['A seascape. The horizon is in the wrong place. You are looking up at it.'] }]],
  // `under` lights far below the surface are lamps on the sea bed. They light nothing. They are there to be covered up
  lights: [
    ['panel', 8.8, 7.4, { p: 1.15, color: [1, .96, .82] }], ['bulb', 17.66, 7.36, { id: 'l1', p: 1.2, r: 7 }], ['bulb', 23.36, 12.66, { id: 'l2', p: 1.2, r: 7, mode: 'dying' }], ['bulb', 29.86, 14.66, { id: 'l3', p: 1.1, r: 7 }], ['glow', 28.4, 15, { id: 'out', face: 'y', z: 1.4, p: .8, r: 5, color: [.6, .95, 1] }],
    ['under', 9, 14, { z: -7, p: 1.2, color: [.5, 1, .95] }], ['under', 15.5, 12, { z: -6, p: 1.5, color: [.5, 1, .95] }], ['under', 18.5, 18, { z: -7, p: 1.3, color: [.45, .95, 1] }], ['under', 27, 8, { z: -6, p: 1.3, color: [.5, 1, .95] }], ['under', 26, 21.5, { z: -6, p: 1.1, color: [.45, .95, 1] }]
  ],
  beast: { from: [2, 22], to: [32, 2], every: 38, takes: 24, stray: 5 },
  start: { x: 8, y: 9, dir: 0 }
});
