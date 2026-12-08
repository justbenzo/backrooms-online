HUM.room({
  id: 'l37-gallery', level: 'LEVEL 37', name: 'THE LONG GALLERY', theme: 'pool', source: 'level-37', music: 'the-water-holds-memories',
  wrong: 'Four arches, and the light comes from a different hour through each.',
  map: [
    '#####################',
    '#...................#',
    '#...................#',
    '#1111111111111111111#',
    '#2222222222222222222#',
    '#2222222222222222222#',
    '#2222222222222222222#',
    '#2222222222222222222#',
    '#2222222222222222222#',
    '#1111111111111111111#',
    '#...................#',
    '#...................#',
    '#####################'
  ],
  props: [
    ['arch', 4, 4, { axis: 'y', len: 5, z0: -.5 }], ['arch', 9, 4, { axis: 'y', len: 5, z0: -.5 }], ['arch', 14, 4, { axis: 'y', len: 5, z0: -.5 }],
    ['bench', 17, 1.1, { dir: 0, say: ['A bench. Four wet footprints lead up to it. None lead away.'] }]
  ],
  walls: [
    ['tunnel', 'x', 0, 7, { id: 'W', to: 'l37-pit', at: 'W' }],
    ['tunnel', 'y', 11, 0, { id: 'E', to: 'l37-hall', at: 'W' }], ['porthole', 'y', 5, 0], ['porthole', 'y', 7.5, 0]
  ],
  lights: [['shaft', 2.6, 6.4, { color: [1, .80, .55], p: .62 }], ['shaft', 7.2, 6.4, { color: [.95, 1, .95], p: .72 }], ['shaft', 12, 6.4, { color: [.62, .78, 1], p: .62 }], ['under', 17.5, 6.6, { z: -.3, p: .7, color: [.45, 1, .85], mode: 'sway' }], ['panel', 4, 11, { p: .3 }], ['panel', 15, 1.8, { p: .6, mode: 'flicker' }]],
  start: { x: 12, y: 1.8, dir: 0 }
});
