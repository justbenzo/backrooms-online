HUM.room({
  id: 'l37-nook', level: 'LEVEL 37', name: 'THE WARM ROOM', theme: 'pool', source: 'level-37',
  wrong: 'Two towels are laid out, and both are wet.',
  map: [
    '#############',
    '#...........#',
    '#...........#',
    '#...11111...#',
    '#..1222221..#',
    '#..1222221..#',
    '#..1222221..#',
    '#..1222221..#',
    '#...11111...#',
    '#...........#',
    '#...........#',
    '#############'
  ],
  props: [['lounger', 1.2, 1.2, { dir: 0, say: ['A towel, soaked through. Whoever it belongs to got in and has not got out.'] }], ['lounger', 2.5, 1.2, { dir: 0 }], ['plant', 10.6, 1.2, { seed: 3, pot: HUM.C.white }], ['plant', 10.8, 9.6, { seed: 6, pot: HUM.C.white }], ['bench', 1.1, 7.6, { dir: 1 }], ['ring', 6.4, 5.4]],
  items: [['almond', 3.9, 1.8]],
  walls: [['tunnel', 'y', 6, 0, { id: 'A', to: 'l37-hall', at: 'E' }], ['porthole', 'x', 0, 5, { sky: HUM.C.amber }], ['tunnel', 'x', 0, 10, { id: 'P', to: 'l37~0,0', at: 'H', label: 'Passage', say: ['The tiles go on past where the room should end. You can hear water moving a long way in.'] }], ['porthole', 'y', 9, 0, { sky: HUM.C.amber }]],
  lights: [['shaft', 6.5, 6, { p: .85, color: [1, .84, .60], size: [1.2, 1.2] }], ['under', 6.5, 6, { z: -.32, p: .8, color: [.6, 1, .84], mode: 'sway' }], ['glow', 1.3, 4.4, { face: 'x', z: 2, p: .5, color: [1, .74, .40] }], ['panel', 10.5, 10, { p: .28, mode: 'flicker' }]],
  start: { x: 7, y: 2, dir: 0 }
});
