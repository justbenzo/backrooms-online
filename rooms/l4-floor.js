HUM.room({
  id: 'l4-floor', level: 'LEVEL 4', name: 'ABANDONED OFFICE', theme: 'office', source: 'level-4',
  wrong: 'Every window is painted black except one.',
  map: [
    '###################',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.........#########',
    '#.........#.......#',
    '#.........#.......#',
    '#.................#',
    '#.................#',
    '#.........o.......#',
    '#.................#',
    '#.................#',
    '###################'
  ],
  props: [
    ['partition', 4, 3, { axis: 'x', len: 5 }], ['partition', 4, 3.42, { axis: 'y', len: 3 }], ['partition', 8.5, 3.42, { axis: 'y', len: 2 }],
    ['desk', 5.2, 3.75, { dir: 0 }], ['crt', 5.7, 3.75, { dir: 0, z: 1.11, grp: 'crt', seed: 3, say: ['Every line on the screen is a name and a time. The last one is yours. The time is now.'] }], ['chair', 5.8, 5, { dir: 2, ramp: HUM.C.blue }],
    ['cabinet', 1.05, 1.1, { dir: 1 }], ['cabinet', 1.05, 2.0, { dir: 1 }], ['cabinet', 1.05, 2.9, { dir: 1, h: 1.35 }],
    ['vending', 12.2, 8.05, { dir: 0, grp: 'vend', say: ['Almond water, almond water, almond water, and one row of something with no label.', 'You have no coins. It drops a bottle anyway, then goes quiet.'] }],
    ['cooler', 11.1, 8.1], ['bin', 14, 8.2], ['plant', 16.6, 1.2, { dead: 1, seed: 4 }], ['box', 2, 8.6, { stack: 3 }], ['box', 1.2, 9.6]
  ],
  walls: [
    ['window', 'y', 3, 0, { dark: 1 }], ['window', 'y', 6, 0, { dark: 1 }], ['window', 'y', 9, 0, { grp: 'win', e: .62, sky: HUM.ramp('28406a 3c6890 6498ac 94c0bc c4ded0'), id: 'W', label: 'Bright window', to: 'grass-house', at: 'W', say: ['Daylight, on the inside of a building. It smells of cut grass.', 'The catch is not locked. It was painted shut from the other side.'] }], ['window', 'y', 12, 0, { dark: 1 }],
    ['door', 'x', 0, 12, { id: 'A', ramp: HUM.C.grey, frame: HUM.C.steel, to: 'l0-threshold', at: 'B' }], ['clock', 'x', 0, 8], ['steel', 'x', 0, 6, { id: 'C', ramp: HUM.C.white, to: 'l2-pipes', at: 'A' }],
    ['door', 'y', 15, 7, { id: 'B', ramp: HUM.C.steel, frame: HUM.C.grey, to: 'l5-hall', at: 'A' }], ['exit', 'y', 13.6, 7, { grp: 'exit' }]
  ],
  lights: [
    ['panel', 3, 6.2, { turn: 1, p: 1.3 }], ['panel', 13.5, 4, { mode: 'dying' }], ['panel', 5, 12.6, { p: 1.3 }], ['panel', 13.6, 12.4, { p: 1.2 }],
    ['glow', 10, 1.2, { id: 'win', face: 'y', z: 1.9, p: 2.4, r: 12, color: [.80, 1, .92], size: [.9, .05] }],
    ['glow', 6.2, 4.7, { id: 'crt', face: 'y', z: 1.5, p: .35, color: [.5, 1, .6], mode: 'flicker' }], ['glow', 12.7, 9.1, { id: 'vend', face: 'y', z: 1.4, p: .55, color: [1, .72, .58] }], ['glow', 14.2, 8.2, { id: 'exit', face: 'y', z: 2.8, p: .35, color: [.3, 1, .55] }]
  ],
  start: { x: 8, y: 11, dir: 0 }
});
