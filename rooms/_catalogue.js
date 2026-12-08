// Not a level. Open index.html?room=_catalogue to see every prop and wall item at once.
HUM.room({
  id: '_catalogue', dev: 1, level: 'DEV', name: 'CATALOGUE', theme: 'office',
  map: ['####################', ...Array(14).fill('#..................#'), '####################'],
  props: [
    ['chair', 2, 3], ['desk', 4, 3], ['crt', 4.4, 3, { z: 1.11 }], ['partition', 7, 3], ['cabinet', 10, 3], ['vending', 12, 3], ['cooler', 14, 3], ['plant', 16, 3],
    ['box', 2, 6, { stack: 3 }], ['bench', 4, 6], ['lamp', 7, 6], ['sofa', 9, 6], ['tv', 12, 6], ['bin', 14, 6], ['wetsign', 16, 6],
    ['ring', 2, 9, { z: .1 }], ['lounger', 4, 9], ['rail', 6, 9, { len: 3 }], ['phone', 10, 9], ['chair', 12, 9, { dir: 1 }], ['desk', 14, 9, { dir: 1 }], ['tv', 16, 9, { dir: 1 }],
    ['arch', 2, 13, { len: 5 }], ['sofa', 9, 12, { dir: 1 }], ['vending', 11, 12, { dir: 1 }], ['cabinet', 13, 12, { dir: 1 }], ['lounger', 14.6, 12, { dir: 1 }]
  ],
  walls: [
    ['door', 'y', 1, 0], ['exit', 'y', 3, 0], ['picture', 'y', 5, 0], ['window', 'y', 7, 0], ['window', 'y', 10, 0, { dark: 1 }], ['porthole', 'y', 13, 0], ['vent', 'y', 15, 0], ['outlet', 'y', 17, 0],
    ['tunnel', 'x', 0, 14], ['glitch', 'x', 0, 11], ['clock', 'x', 0, 8], ['lockers', 'x', 0, 6], ['pipe', 'x', 0, 2]
  ],
  lights: [4, 10, 16].flatMap(x => [4, 9, 13].map(y => ['panel', x, y])),
  start: { x: 9.5, y: 11, dir: 0 }
});
