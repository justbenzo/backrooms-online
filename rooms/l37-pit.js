HUM.room({
  id: 'l37-pit', level: 'LEVEL 37', name: 'THE DEEP END', theme: 'pool', source: 'level-37', music: 'the-water-holds-memories', tweak: { wz: -1.1 },
  wrong: 'The stairs keep going after the water starts.',
  map: [
    '################',
    '#..............#',
    '#..............#',
    '#..1111111111..#',
    '#..2222222222..#',
    '#..3333333333..#',
    '#..4444444444..#',
    '#..5555555555..#',
    '#..6666666666..#',
    '#..7777777777..#',
    '#..wwwwwwwwww..#',
    '#..wwwwwwwwww..#',
    '#..wwwwwwwwww..#',
    '#..wwwwwwwwww..#',
    '#..............#',
    '#..............#',
    '################'
  ],
  props: [['rail', 2.4, 3, { axis: 'y', len: 11 }], ['rail', 12.6, 3, { axis: 'y', len: 11 }], ['wetsign', 7.5, 1.6, { say: ['CAUTION, it says. Someone has scratched the rest of the sentence off.'] }]],
  walls: [['tunnel', 'y', 3, 0, { id: 'D', to: 'l7-sea', at: 'B', label: 'Dark passage', say: ['This one smells of salt. The sound of the water in it does not come back.'] }], ['tunnel', 'y', 11, 0, { id: 'S', to: 'l37-hall', at: 'N' }], ['tunnel', 'x', 0, 14, { id: 'W', to: 'l37-gallery', at: 'W' }]],
  lights: [['panel', 8, 1.8, { p: .8, mode: 'flicker' }], ['under', 5, 12, { z: -1.7, p: 1.1, color: [.35, 1, .85], mode: 'sway' }], ['under', 10.5, 12, { z: -1.7, p: 1.1, color: [.35, 1, .85], mode: 'sway' }], ['panel', 3, 15, { p: .4 }]],
  start: { x: 12, y: 1.9, dir: 0 }
});
