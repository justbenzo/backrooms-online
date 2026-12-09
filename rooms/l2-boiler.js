HUM.room({
  id: 'l2-boiler', level: 'LEVEL 2', name: 'THE BOILER', theme: 'tunnel', source: 'level-2',
  wrong: 'The fire is lit. There is no fuel, no ash and nobody.',
  map: [
    '##############',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#............#',
    '#......#######',
    '#......#      ',
    '#......#      ',
    '########      '
  ],
  props: [
    ['boiler', 7, 1.1, { dir: 0, grp: 'fire', say: ['You open the grate. The flames lean toward you, politely, the way people do when they cannot quite hear.'] }], ['boiler', 10, 1.1, { dir: 2, label: 'Cold boiler' }],
    ['chair', 8, 4.2, { dir: 2, ramp: HUM.C.red }], ['drum', 1.2, 3.6, { paint: 'grey' }], ['toolbox', 5.2, 1.1], ['crate', 1.2, 7.8, { s: .84 }], ['steps', 4.6, 7.8]
  ],
  walls: [['steel', 'x', 0, 5, { id: 'A', ramp: HUM.C.steel, to: 'l2-pipes', at: 'D' }], ['steel', 'y', 1, 0, { id: 'G', label: 'Door to the halls', ramp: HUM.C.grey, to: 'l2~0,0', at: 'H' }], ['pipes', 'y', 2.6, 0, { w: 4, n: 4, z: 1.7, seed: 5 }], ['riser', 'x', 0, 2], ['bulkhead', 'x', 0, 7, { grp: 'b' }]],
  lights: [['glow', 8, 3.2, { id: 'fire', face: 'y', z: 1.25, p: 9, r: 12, size: [.7, .2], mode: 'sway', color: [1, .46, .16] }], ['bulb', 1.75, 7.7, { id: 'b', z: 2.4, p: 1.5, r: 9 }], ['panel', 3, 2.4, { p: .6, size: [.2, .2], mode: 'flicker' }], ['panel', 11, 5, { p: .4, size: [.2, .2] }]],
  start: { x: 3.5, y: 4.5, dir: 1 }
});
