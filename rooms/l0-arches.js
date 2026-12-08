HUM.room({
  id: 'l0-arches', level: 'LEVEL 0', name: 'ARCH ROOM', theme: 'lobby', source: 'level-0',
  wrong: 'A stretch of wall that will not hold still.',
  map: [
    '#################',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#...............#',
    '#################'
  ],
  props: [
    ['arch', 1, 5, { len: 5 }], ['arch', 6, 5, { len: 5 }], ['arch', 11, 5, { len: 5 }],
    ['arch', 1, 10, { len: 5 }], ['arch', 6, 10, { len: 5 }],
    ['lamp', 14.6, 12.2, { grp: 'lamp', say: ['A floor lamp. The flex runs under the carpet and does not come out again.'] }], ['sofa', 12, 11.6, { dir: 0 }]
  ],
  walls: [
    ['door', 'x', 0, 13, { id: 'A', to: 'l0-threshold', at: 'A' }], ['outlet', 'x', 0, 7], ['vent', 'y', 12, 0], ['outlet', 'y', 3, 0],
    ['glitch', 'y', 7, 0, { id: 'B', grp: 'bad', to: 'l37-hall', at: 'L0', say: ['The wallpaper here is a half second behind the rest of the room.', 'You put your hand against it, and then your arm, and then you can smell chlorine.'] }]
  ],
  lights: [
    ['panel', 3.5, 2.8], ['panel', 13.5, 2.8], ['panel', 3.5, 8], ['panel', 13.5, 8, { mode: 'flicker' }], ['panel', 8.5, 8], ['panel', 4.5, 13],
    ['glow', 8, 1.2, { id: 'bad', face: 'y', mode: 'dying', p: .8, color: [.75, 1, .85], size: [.8, .1] }], ['bulb', 15.06, 12.66, { id: 'lamp', p: 1.1, color: [1, .72, .38] }]
  ],
  start: { x: 8.5, y: 12.5, dir: 4 }
});
