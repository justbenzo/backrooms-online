// Inside your suitcase. You get here by setting the suitcase down somewhere and climbing in, and you come out wherever it stands.
// Not on the wiki. `inner`: no entity ever sends you here, `nocase`: a suitcase will not open inside a suitcase
HUM.room({
  id: 'case-inside', level: 'SUITCASE', name: 'INSIDE', theme: 'lining', inner: 1, nocase: 1,
  wrong: 'A second zip in the lining is open a finger wide, and it is light on the other side.',
  map: [
    '#############',
    '#...........#',
    '#...........#',
    '#...........#',
    '#...........#',
    '#====.......#',
    '#...........#',
    '#...........#',
    '#...........#',
    '#############'
  ],
  props: [
    ['lamp', 10.2, 1.1, { grp: 'lamp' }],
    ['box', 1.1, 1.1, { loot: [], label: 'Box', say: ['Empty, and the right size for anything you want to keep.'] }], ['box', 2.15, 1.1, { stack: 2, loot: [], label: 'Box' }],
    ['crate', 1.1, 6.15, { loot: [], label: 'Chest' }],
    ['sofa', 6.1, 7.85, { dir: 2, ramp: HUM.C.mauve, say: ['Somebody folded a blanket over the arm. It is the size of you.'] }]
  ],
  walls: [
    ['zip', 'y', 5, 0, { id: 'in', to: '@case', label: 'The way out', w: 1.8, gap: 16, sky: HUM.ramp('030406 06090e 0c121a 152030 22344a') }],
    ['steel', 'x', 0, 8, { id: 'road', to: '@hub-road', at: 'C', pack: 1, need: 'lv:THE HUB', ramp: HUM.C.amber, label: 'Door to the road', shut: ['It is locked from the other side. Something on the other side is very cold.'] }],
    ['zip', 'x', 0, 3, { w: .8, h: 1.2, z: 1.0, gap: 3, grp: 'slit', sky: HUM.ramp('6a7a70 9ab0a0 c6dcc8 e6f4e0 ffffff'), label: 'Zip', say: ['It is open a finger wide. Through it is daylight, and grass, and nothing you packed.'] }],
    ['outlet', 'y', 9, 0]
  ],
  lights: [['bulb', 10.66, 1.56, { id: 'lamp', p: 1.7, r: 12 }], ['glow', 1.2, 2.6, { id: 'slit', face: 'x', z: 1.6, p: .55, r: 4, color: [.85, 1, .8], mode: 'pulse' }], ['bulb', 5.5, 5.5, { p: .8, z: 2.7, r: 8, color: [1, .7, .55] }]],
  start: { x: 6, y: 3, dir: 0 }
});
