HUM.room({
  id: 'l37-hall', level: 'LEVEL 37', name: 'SUBLIMITY', theme: 'pool', source: 'level-37',
  wrong: 'The water ripples, but nothing has touched it.',
  map: [
    '##################',
    '#................#',
    '#................#',
    '#..1111111111....#',
    '#..2222222222....#',
    '#..2Q2222222Q....#',
    '#..2222222222....#',
    '#..2222222222....#',
    '#..wwwwwwwwwwww..#',
    '#..wwwwwwwwwwww..#',
    '#..wPwwwwwwwwww..#',
    '#..wwwwwwwwwwww..#',
    '#..wwwwwwwwwwww..#',
    '#................#',
    '#................#',
    '#................#',
    '##################'
  ],
  props: [
    ['ring', 9, 10], ['ladder', 3, 11, { dir: 1 }],
    ['lounger', 14.4, 3, { dir: 0, say: ['The towel is folded and still warm. You have not heard anyone leave.'] }]
  ],
  walls: [
    ['porthole', 'y', 7, 0], ['porthole', 'y', 10, 0], ['tunnel', 'y', 13, 0, { id: 'E', to: 'l37-nook', at: 'A' }],
    ['tunnel', 'x', 0, 8, { id: 'W', to: 'l37-gallery', at: 'E' }],
    ['tunnel', 'y', 2, 0, { id: 'N', to: 'l37-pit', at: 'S' }],
    ['door', 'x', 0, 14, { id: 'L0', ramp: HUM.ramp('5b4a1e 8c752f b89d47 d8c067 efdf9c'), to: 'l0-arches', at: 'B', say: ['The only door in here that is not a hole. Somebody has papered it yellow.'] }]
  ],
  lights: [['shaft', 7, 6], ['panel', 3, 14.5], ['panel', 14, 14.5, { mode: 'flicker' }], ['under', 9, 10.5, { p: .9, color: [.5, 1, .9] }], ['under', 4, 6, { p: .35, z: -.35, color: [.5, 1, .9] }]],
  start: { x: 8, y: 14.5, dir: 0 }
});
