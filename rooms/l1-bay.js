HUM.room({
  id: 'l1-bay', level: 'LEVEL 1', name: 'HABITABLE ZONE', theme: 'bay', source: 'level-1',
  wrong: 'Half the hall is dark, and the crates are all stacked in the other half.',
  map: [
    '###################',
    '#.................#',
    '#.................#',
    '#.................#',
    '#....O.......O....#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#....O.......O....#',
    '#.................#',
    '#.................#',
    '#.................#',
    '#.................#',
    '###################'
  ],
  props: [
    ['crate', 1.1, 1.2, { stack: 2, loot: [['almond', 3], ['beans', 2]], say: ['The delivery label has your room on it. Not a number. A drawing of this room, with you in it.'] }], ['crate', 3.5, 1.1, { s: .8 }], ['crate', 1.15, 2.3, { s: .86 }],
    ['pallet', 2.4, 2.4], ['crate', 7.1, 7, { s: .9 }], ['drum', 1.1, 6.2, { paint: 'amber' }], ['drum', 1.2, 7.2, { paint: 'grey' }], ['bench', 1.15, 8.3, { dir: 1 }], ['pallet', 15.6, 10.8], ['wetsign', 10.4, 5.4]
  ],
  items: [['note1', 5.6, 2.2]],
  walls: [
    ['fusebox', 'y', 4.4, 0, { takes: 'fuse', flag: 'l1-power', say: ['Three fuses and an empty slot. The slot is marked BAY TWO.'], done: ['The fuse is seated. Somewhere behind the wall, something large is turning over.'] }],
    ['shutter', 'y', 8, 0, { id: 'B', to: 'l1-store', at: 'A', need: 'l1-power', shut: ['A loading door. The motor is dead. Its cable runs along the wall to the fuse box.'] }],
    ['steel', 'x', 0, 12, { id: 'A', ramp: HUM.C.blue, to: 'l2-pipes', at: 'B' }], ['exit', 'x', 0, 11.8, { grp: 'exit' }], ['steel', 'y', 14.6, 0, { id: 'D', ramp: HUM.C.amber, label: 'Yellow door', to: 'l1~0,0', at: 'H', say: ['Stencilled on it: MORE. Nothing else. The stencil has been used a great many times.'] }], ['pipes', 'x', 0, 5, { w: 5, n: 2, z: 2.7, seed: 3 }]
  ],
  lights: [
    ['strip', 4, 3.2, { p: 1.1 }], ['strip', 4.4, 8, { p: .95, turn: 1 }], ['strip', 7.6, 12, { mode: 'dying', p: .8 }], ['glow', 1.2, 11.2, { id: 'exit', face: 'x', z: 2.8, p: .6, color: [.3, 1, .55] }],
    ['strip', 12.4, 3, { flag: 'l1-power', p: 1.1 }], ['strip', 15.5, 7, { flag: 'l1-power', turn: 1 }], ['strip', 13, 11.6, { flag: 'l1-power', mode: 'flicker' }]
  ],
  entries: { fall: { x: 9.5, y: 8, dir: 0 } },
  start: { x: 6.5, y: 10.5, dir: 1 }
});
