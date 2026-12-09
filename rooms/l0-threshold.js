HUM.room({
  id: 'l0-threshold', level: 'LEVEL 0', name: 'THRESHOLD', theme: 'lobby', source: 'level-0',
  wrong: 'One chair, turned to face the wall.',
  map: [
    '##################',
    '#.........#......#',
    '#.........#......#',
    '#..o...o..#..o...#',
    '#................#',
    '#................#',
    '#..o...o..#..o...#',
    '#.........#......#',
    '#.........########',
    '######...........#',
    '#................#',
    '#................#',
    '#....o...o...o...#',
    '#................#',
    '#................#',
    '#................#',
    '##################'
  ],
  props: [
    ['chair', 13, 1.05, { dir: 2, say: ['A chair, pushed up against the wallpaper.', 'The carpet in front of it is worn right through.'] }],
    ['phone', 1.1, 10, { dir: 1, say: ['You lift the receiver. The hum on the line is the same hum as the lights.'] }],
    ['box', 15.8, 9.2, { stack: 2 }], ['box', 14.9, 9.1], ['wetsign', 6.5, 4.5],
    ['lever', 1.2, 5.1, { dir: 1, hold: 'l0-gate', grace: 4, alone: 12, label: 'Door lever', verb: 'Hold', say: ['A lever on a spring, wired into the door frame. Someone has written HOLD ME on it in biro, and under that, in different biro, PLEASE.'] }]
  ],
  items: [['backpack', 12.2, 12.6], ['almond', 8.4, 10.4], ['torch', 2.7, 10.9], ['battery', 3.3, 13.2, 2]],
  walls: [
    ['outlet', 'y', 4, 0], ['vent', 'y', 6, 0], ['outlet', 'x', 0, 4], ['vent', 'x', 0, 2], ['outlet', 'y', 2, 9],
    ['door', 'x', 0, 14, { id: 'A', to: 'l0-arches', at: 'A' }],
    ['door', 'x', 0, 7, { id: 'C', ramp: HUM.C.wood, to: 'l0~0,0', at: 'H', need: 'l0-gate', shut: ['It will not budge. The lever on the wall beside it is wired into the frame.'] }],
    ['door', 'y', 12, 8, { id: 'B', to: 'l4-floor', at: 'A' }]
  ],
  lights: [
    ['panel', 3.5, 2.6], ['panel', 8, 4.8, { mode: 'flicker' }], ['panel', 13.8, 4.6, { id: 'gary' }], ['panel', 4, 11.4], ['panel', 11, 11.2], ['panel', 14.5, 14.2, { mode: 'dying' }], ['panel', 6, 14.6]
  ],
  start: { x: 9.5, y: 13.4, dir: 0 }
});
