HUM.room({
  id: 'sand-rooms', level: 'THE SANDROOMS', name: 'HALF BURIED', theme: 'dune',
  wrong: 'A vending machine, sunk to its waist, still lit and still cold.',
  map: [
    '######__##########',
    '#........#.......#',
    '#........#.......#',
    '_........#.......#',
    '_................#',
    '#................#',
    '#........#.......#',
    '#........#.......#',
    '#####..###########',
    '#................#',
    '#................#',
    '_................#',
    '_................#',
    '#................#',
    '#................#',
    '##################'
  ],
  lowered: [[0, 8, 17, 8]],
  hills: [[1.5, 3.5, 5.5, 4, 1.1], [7, 1, 4, 3.5, .7], [13.5, 2, 5, 3, .55], [2, 11.5, 6, 4, 1.0], [12, 13, 6, 3.6, .55], [8, 9, 3, 2, .3]],
  props: [
    ['vending', 12, 1.1, { dir: 0, sink: 1.0, grp: 'vend', label: 'Vending machine', loot: [['almond', 3]], say: ['Cold to the touch. The price is the same on every row, and it is not in money.'] }],
    ['chair', 6.2, 4.2, { dir: 1, sink: .32, ramp: HUM.C.amber }], ['sofa', 10.6, 12.2, { dir: 0, sink: .3, ramp: HUM.C.mauve }], ['cabinet', 15.8, 9.2, { dir: 0, sink: .7 }], ['lamp', 14.4, 11.8, { grp: 'lamp', sink: .5 }],
    ['phone', 15.6, 5.8, { dir: 1, sink: .5, say: ['You lift the receiver. It is full of sand, all the way down the line.'] }]
  ],
  walls: [['door', 'x', 0, 6, { id: 'A', label: 'Pink door', ramp: HUM.C.pink, to: 'l2-pipes', at: 'C' }], ['door', 'y', 14, 0, { id: 'B', to: 'sand-dunes', at: 'A' }], ['vent', 'y', 11, 0]],
  lights: [['sun', -1, .62, { p: 1.5, high: .40 }], ['glow', 12.5, 2.2, { id: 'vend', face: 'y', z: 1.0, p: 1.2, r: 5, color: [.8, .9, 1] }], ['bulb', 14.86, 12.26, { id: 'lamp', z: 1.6, p: .8, color: [1, .74, .42] }]],
  start: { x: 4.5, y: 6.6, dir: 1 }
});
