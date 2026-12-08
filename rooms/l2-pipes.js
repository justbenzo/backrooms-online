HUM.room({
  id: 'l2-pipes', level: 'LEVEL 2', name: 'UTILITY HALLS', theme: 'tunnel', source: 'level-2',
  wrong: 'One door has been painted pink, and looked after.',
  map: [
    '######################',
    '#....................#',
    '#....................#',
    '#....................#',
    '#....................#',
    '#.....################',
    '#.....#               ',
    '#.....#               ',
    '#.....#               ',
    '#.....#               ',
    '#.....#               ',
    '#.....#               ',
    '#.....#               ',
    '#######               '
  ],
  props: [['drum', 1.1, 1.1, { paint: 'red' }], ['drum', 2.1, 1.05, { paint: 'grey' }], ['steps', 19.4, 1.2], ['toolbox', 16.4, 1.1, { loot: ['fuse', 'screwdriver', ['wire', 2]] }], ['box', 4.6, 10.3, { stack: 2 }], ['bin', 4.6, 11.6]],
  walls: [
    ['steel', 'y', 3.8, 0, { id: 'A', ramp: HUM.C.white, to: 'l4-floor', at: 'C' }],
    ['pipes', 'y', 6, 0, { w: 4, n: 4, z: 1.5, seed: 6, valve: 1.6, say: ['The valve is shut as far as it goes. Whatever is in the pipe is still moving.'], label: 'Valve' }],
    ['steel', 'y', 11, 0, { id: 'C', ramp: HUM.C.pink, label: 'Pink door', key: 'pinkkey', shut: ['Locked. The paint is fresh and there are no marks on it. Warm air is coming under the door, and a little sand.'], to: 'sand-rooms', at: 'A' }],
    ['pipes', 'y', 13, 0, { w: 3, n: 3, z: 1.9, seed: 2 }], ['bulkhead', 'y', 10.2, 0, { grp: 'b1' }], ['riser', 'y', 18, 0], ['riser', 'y', 18.5, 0, { ramp: HUM.C.red }],
    ['bulkhead', 'y', 5.1, 0, { grp: 'b2', z: 2.75 }],
    ['steel', 'x', 0, 11, { id: 'B', ramp: HUM.C.blue, to: 'l1-bay', at: 'A' }], ['bulkhead', 'x', 0, 9, { grp: 'b3' }], ['pipes', 'x', 0, 7, { w: 4, n: 5, z: 1.2, seed: 9 }], ['steel', 'x', 0, 3, { id: 'D', ramp: HUM.C.steel, to: 'l2-boiler', at: 'A' }]
  ],
  lights: [
    ['bulb', 10.5, 1.75, { id: 'b1', z: 2.4, p: 2.1, r: 11 }], ['bulb', 5.4, 1.9, { id: 'b2', z: 2.6, p: 1.6, r: 10 }], ['bulb', 1.9, 9.7, { id: 'b3', z: 2.4, p: 2.1, r: 11 }],
    ['strip', 16.6, 2.8, { p: 1.15, mode: 'dying', color: [.86, 1, .94] }], ['panel', 3.4, 11.8, { p: .5, size: [.2, .2], mode: 'flicker' }]
  ],
  start: { x: 3.2, y: 4, dir: 0 }
});
