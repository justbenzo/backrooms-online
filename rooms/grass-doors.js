HUM.room({
  id: 'grass-doors', level: 'THE GRASSROOMS', name: 'FOUR DOORWAYS', theme: 'lawn',
  wrong: 'Through three of the doorways it is morning.',
  map: [
    '___________________',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
    '_................._',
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
  hills: [[6, 5, 6, 5, .7], [14, 10, 5.5, 4.5, .6]],
  props: [
    ['doorway', 3.2, 2.2, { dir: 0, seed: 1, glow: .55, say: ['The same lawn, from the other side. You can see the back of your own hood.'] }],
    ['doorway', 8.6, 3.2, { dir: 0, seed: 4, id: 'S', glow: .55, to: 'grass-house', at: 'N' }],
    ['doorway', 13.6, 2.4, { dir: 0, seed: 9, glow: .55, say: ['The same lawn. Somebody out there in a yellow suit is waving. You lift a hand, and they stop.'] }],
    ['doorway', 12.6, 8.4, { dir: 0, id: 'E', label: 'Doorway at dusk', glow: .85, sky: HUM.ramp('3a1c48 7a3048 c05a48 f09a60 ffd090'), land: HUM.ramp('4a2230 7c3c34 b0643c d89450 f4c47c'), grp: 'dusk', to: 'sand-dunes', at: 'B' }],
    ['fence', 2, 9.4, { len: 4 }], ['bench', 5.2, 11.2, { ramp: HUM.C.card }]
  ],
  items: [['almond', 7.6, 11.9, 2]],
  lights: [['sun', -1, .55, { p: 1.0, high: .55 }], ['glow', 13.6, 9.2, { id: 'dusk', face: 'y', z: 1.3, p: 1.5, r: 5, color: [1, .5, .24], size: [.6, .05] }]],
  start: { x: 9.6, y: 6.6, dir: 0 }
});
