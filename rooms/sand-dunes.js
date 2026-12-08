HUM.room({
  id: 'sand-dunes', level: 'THE SANDROOMS', name: 'FRONT ROW', theme: 'dune',
  wrong: 'Eight chairs have been set out to watch a sun that does not go down.',
  map: [
    '########___________',
    '#................._',
    '#................._',
    '#................._',
    '#................._',
    '#................._',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
    '___________________'
  ],
  hills: [[14, 3, 6, 4.5, 1.2], [3, 11.5, 5.5, 4, .9], [12, 12, 6, 3.2, .6], [8, 6, 5, 4, .35]],
  props: [
    ...[0, 1, 2, 3].map(i => ['chair', 5.2 + (i & 1) * .1, 5 + i * 1.15, { dir: 3, ramp: HUM.C.amber, sink: .1 }]), ...[0, 1, 2, 3].map(i => ['chair', 7 - (i & 1) * .1, 5 + i * 1.15, { dir: 3, ramp: HUM.C.amber, sink: .1, ...(i === 2 ? { sink: .3, say: ['This one has a folded coat on it. Someone is keeping a seat.'] } : {}) }]),
    ['cactus', 12.6, 10.6], ['cactus', 16, 8.4, { h: 1.2 }], ['doorway', 12.6, 3.4, { dir: 0, id: 'B', label: 'Doorway in the morning', glow: .8, sky: HUM.C.blue, grp: 'day', to: 'grass-doors', at: 'E' }]
  ],
  walls: [['door', 'y', 3, 0, { id: 'A', to: 'sand-rooms', at: 'B' }]],
  lights: [['sun', -1, .30, { p: 1.5, high: .36 }], ['glow', 13.6, 4.2, { id: 'day', face: 'y', z: 1.6, p: 1.5, r: 5, color: [.6, .84, 1], size: [.6, .05] }]],
  start: { x: 10, y: 7, dir: 0 }
});
