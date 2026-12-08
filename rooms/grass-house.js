HUM.room({
  id: 'grass-house', level: 'THE GRASSROOMS', name: 'MORNING ROOM', theme: 'lawn',
  wrong: 'One swing hangs straight. The other has stopped at the top.',
  map: [
    '########_#_#_######',
    '#.................#',
    '_.................#',
    '_.................#',
    '#.................#',
    '_.................#',
    '_.................#',
    '#.................#',
    '_.................#',
    '_.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '###################'
  ],
  hills: [[10.5, 8.5, 6.5, 5, .55], [4, 12.5, 4, 3, .25]],
  props: [
    ['lintel', 0, 2, { axis: 'y', len: 2 }], ['lintel', 0, 5, { axis: 'y', len: 2 }], ['lintel', 0, 8, { axis: 'y', len: 2 }], ['lintel', 8, 0, { len: 1 }], ['lintel', 10, 0, { len: 1 }], ['lintel', 12, 0, { len: 1 }],
    ['swing', 8.4, 6.2, { out: 1.2, say: ['The chains are taut. There is no wind. The seat is still warm on one side.'] }],
    ['bench', 5, 1.2, { ramp: HUM.C.card }], ['fence', 14, 11, { len: 4 }], ['postbox', 3.2, 11.6, { label: 'Letterbox', loot: ['photo'], say: ['A letterbox. The flag is up.'] }]
  ],
  walls: [
    ['window', 'y', 2, 0, { id: 'W', label: 'Dark window', dark: 1, say: ['Through the glass: an office, at night, and a row of monitors. You could climb back in.'], to: 'l4-floor', at: 'W' }],
    ['door', 'y', 15, 0, { id: 'N', to: 'grass-doors', at: 'S' }]
  ],
  lights: [['sun', -1, .42, { p: 1.05, high: .62 }], ['panel', 14, 4, { p: .16, color: [1, .95, .8] }]],
  start: { x: 5.5, y: 5, dir: 0 }
});
