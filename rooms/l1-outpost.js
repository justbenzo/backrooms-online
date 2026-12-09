// Base Alpha, the M.E.G.'s outpost on Level 1: where a session gathers before it sets off, and comes back to.
// A corner of the loading bays walled off and lived in. Bunks behind a half wall, a table, a terminal by the expedition door.
// Its music glistens from one side and then the other, and small lights come and go in the dark to match (lights in 'glint' mode, see src/game.js)
HUM.room({
  id: 'l1-outpost', level: 'LEVEL 1', name: 'BASE ALPHA', theme: 'bay', source: 'the-m-e-g', music: 'ambient-chaos',
  wrong: 'Every bunk is made. There are more bunks than anyone has ever counted coming back.',
  map: [
    '####################',
    '#...........#......#',
    '#...........=......#',
    '#...........=......#',
    '#...........=......#',
    '#..................#',
    '#..................#',
    '#.....o.......o....#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '#..................#',
    '####################'
  ],
  props: [
    ['bench', 14, 1.15, { ramp: HUM.C.green, say: ['A bunk, the blanket folded square. A name tape on the frame has been peeled off and stuck back on upside down.'] }],
    ['bench', 16.4, 1.15, { ramp: HUM.C.green }], ['bench', 17.3, 3.2, { dir: 1, ramp: HUM.C.green }],
    ['table', 7.4, 4.6], ['chair', 7.2, 5.7, { dir: 2, ramp: HUM.C.grey }], ['chair', 9.2, 4.2, { dir: 1, ramp: HUM.C.red }], ['lamp', 10.1, 3.6, { grp: 'lamp' }],
    ['desk', 4.2, 10.6, { dir: 1 }], ['crt', 4.4, 11.1, { dir: 1, z: 1.11, grp: 'crt', seed: 5, label: 'Expedition terminal', say: ['EXPEDITION LOG. Destination: LEVEL 0. Team: whoever is in this room. Return: blank, on every line above.'] }],
    ['racking', 1.08, 2.2, { len: 3, dir: 1, seed: 7, bare: .4, label: 'Supply shelves', loot: [['almond', 3], ['battery', 2], 'bandage'], say: ['Stencilled on the upright: TAKE WHAT YOU NEED. SIGN FOR IT. Nobody has signed.'] }],
    ['crate', 16.6, 11.2, { s: .84, dir: 1 }], ['drum', 18.1, 9.3, { paint: 'amber' }]
  ],
  walls: [
    ['steel', 'y', 2.2, 0, { id: 'A', to: 'l1-store', at: 'M', label: 'Door to the store', ramp: HUM.C.grey }],
    ['lockers', 'y', 5.2, 0, { wardrobe: 1, label: 'Your locker', say: ['A row of lockers, one per operative. Every door has a name on it, and every name is the same handwriting.'] }],
    ['screen', 'y', 9.4, 0, { kind: 'map', dot: 4, say: ['A map of the levels the M.E.G. has charted. Most of it is a grey you can only see by looking slightly away.'] }],
    ['shutter', 'x', 0, 12, { w: 3.4, id: 'E', to: 'l0-threshold', at: 'A', oneway: 1, label: 'Expedition door', verb: 'Set off', say: ['The door everyone goes out by. Chalked on it, a tally of trips. Under it, a shorter tally.'] }],
    ['vent', 'x', 0, 6.4], ['outlet', 'y', 15.6, 0], ['clock', 'y', 8.5, 0, { say: ['It keeps good time. Under it, someone has written WHOSE?'] }]
  ],
  lights: [
    ['bulb', 10.56, 4.06, { id: 'lamp', p: 1.35, r: 8, color: [1, .76, .46] }], ['strip', 5, 2.6, { p: .9 }], ['strip', 15.6, 3, { turn: 1, p: .55, mode: 'flicker' }],
    ['glow', 4.9, 12.1, { id: 'crt', face: 'x', z: 1.4, p: .8, r: 5, color: [.6, 1, .8] }], ['panel', 3.4, 9.4, { p: .7 }],
    ...[[17.6, 6.4], [12.8, 12.2], [1.6, 6.8], [9.6, 12.4], [18.2, 1.4], [6.2, 12.3]].map(([x, y]) => ['bulb', x, y, { mode: 'glint', z: 1.4, p: 2.6, r: 5, color: [.78, .9, 1] }])
  ],
  glints: { len: 44.05, at: [[3.95, -.49], [4.8, -.23], [6.85, 0], [8.15, .05], [10.3, .32], [11.6, -.28], [14.6, .09], [15.55, -.01], [16.65, .02], [18.75, -.1], [22.95, -.12], [26.15, -.01], [29.15, .2], [30.15, -.07], [30.95, .04], [33.3, .03], [36.3, -.01], [37.05, .02], [40.75, -.02]] },      // the shimmers in ambient-chaos.mp3, and which side each comes from
  start: { x: 8.5, y: 7.6, dir: 1 }
});
