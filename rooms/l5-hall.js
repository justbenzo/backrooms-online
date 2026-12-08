HUM.room({
  id: 'l5-hall', level: 'LEVEL 5', name: 'TERROR HOTEL', theme: 'hotel', source: 'level-5',
  wrong: 'Every door has the same number.',
  map: [
    '#####################',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#...................#',
    '#......##############',
    '#......#             ',
    '#......#             ',
    '#......#             ',
    '#......#             ',
    '#......#             ',
    '#......#             ',
    '#......#             ',
    '########             '
  ],
  props: [
    ['lamp', 1.1, 1.1, { grp: 'a' }], ['sofa', 15.6, 1.1, { dir: 0, ramp: HUM.C.green }], ['lamp', 18, 1.1, { grp: 'b' }], ['plant', 14.4, 1.1, { seed: 2, pot: HUM.C.amber }],
    ['tv', 4.6, 11.6, { dir: 2 }], ['chair', 1.2, 12.4, { dir: 1, ramp: HUM.C.red }], ['lamp', 1.1, 8.1, { grp: 'c' }]
  ],
  walls: [
    ['door', 'y', 3, 0, { no: 1, ramp: HUM.C.wood, frame: HUM.C.wood, say: ['Room 5. You knock. Someone on the other side knocks back, the same number of times.'] }],
    ['picture', 'y', 5.6, 0, { w: 1.4, h: 1, z: 1.6, seed: 2, frame: HUM.C.amber }],
    ['door', 'y', 8, 0, { no: 1, ramp: HUM.C.wood, frame: HUM.C.wood, say: ['Room 5. Through the door, very faintly: a party. It stops when you lean in.'] }],
    ['picture', 'y', 10.4, 0, { w: 1.4, h: 1, z: 1.6, seed: 5, frame: HUM.C.amber, sky: HUM.C.mauve, land: HUM.C.blue }],
    ['door', 'y', 12.4, 0, { no: 1, ramp: HUM.C.wood, frame: HUM.C.wood, id: 'A', to: 'l4-floor', at: 'B' }],
    ['door', 'x', 0, 5, { no: 1, ramp: HUM.C.wood, frame: HUM.C.wood, say: ['Room 5. The handle is warm.'] }],
    ['door', 'x', 0, 11, { no: 1, ramp: HUM.C.wood, frame: HUM.C.wood, id: 'B', to: 'l7-sea', at: 'A', say: ['Room 5. It is already open a crack, and the crack is the same dark all the way up.', 'The carpet under the door is wet.'] }]
  ],
  lights: [
    ['bulb', 1.56, 1.56, { id: 'a', p: 1.7, r: 9 }], ['bulb', 18.46, 1.56, { id: 'b', p: 1.7, r: 9, mode: 'flicker' }], ['bulb', 1.56, 8.56, { id: 'c', p: 1.7, r: 9 }],
    ['panel', 9.5, 3.2, { p: 1.1, size: [.4, .4] }], ['panel', 4, 4.4, { p: .8, size: [.4, .4] }], ['panel', 4, 12, { p: .7, size: [.4, .4], mode: 'dying' }]
  ],
  start: { x: 9, y: 3.6, dir: 0 }
});
