HUM.room({
  id: 'l1-store', level: 'LEVEL 1', name: 'THE STORE', theme: 'bay', source: 'level-1',
  wrong: 'One shelf is full and neatly faced. The others have never held anything.',
  map: [
    '################',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '#..............#',
    '################'
  ],
  props: [
    ['racking', 8, 1.08, { len: 3, bare: 1 }], ['racking', 11.4, 1.08, { len: 3, bare: 0, seed: 4, label: 'Full shelves', loot: [['almond', 4], ['beans', 4], ['bandage', 3], ['battery', 4], ['tape', 2]], say: ['Every label faces the front. The dust stops a hand\'s width short of it.'] }],
    ['racking', 1.08, 2.2, { len: 3, dir: 1, bare: 1 }], ['racking', 9, 6.2, { len: 3, bare: .96, seed: 2 }],
    ['desk', 3, 1.2, { ramp: HUM.C.wood }], ['lamp', 1.1, 1.1, { grp: 'lamp' }], ['chair', 3.4, 2.4, { dir: 2, ramp: HUM.C.green }], ['crate', 13.6, 8.6], ['crate', 12.5, 9, { s: .74 }], ['toolbox', 1.4, 8.2]
  ],
  items: [['pinkkey', 5.6, 4.6]],
  walls: [['steel', 'y', 5.8, 0, { id: 'M', to: 'l1-outpost', at: 'A', label: 'Door marked M.E.G.', ramp: HUM.C.green }], ['shutter', 'x', 0, 10, { w: 3.4, id: 'A', to: 'l1-bay', at: 'B' }], ['steel', 'x', 0, 6.2, { id: 'S', to: 'hub-road', at: 'S', label: 'Stairwell door', ramp: HUM.C.grey, say: ['Concrete stairs go down further than the building is tall. At the bottom is the sound of traffic.'] }], ['clock', 'y', 4.4, 0, { say: ['It is keeping time. It is not keeping yours.'] }], ['outlet', 'y', 2.4, 0]],
  lights: [['strip', 12.4, 3.4, { p: 1.15 }], ['bulb', 1.56, 1.56, { id: 'lamp', p: 1.3, color: [1, .74, .42] }], ['strip', 5, 8.6, { p: .7, mode: 'flicker' }]],
  start: { x: 5.5, y: 7.5, dir: 0 }
});
