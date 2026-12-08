// Not a level. Open index.html?room=_catalogue2 for the rest of the props and wall items. _catalogue has the first half.
HUM.room({
  id: '_catalogue2', dev: 1, level: 'DEV', name: 'CATALOGUE 2', theme: 'bay',
  map: ['####################', ...Array(14).fill('#..................#'), '####################'],
  props: [
    ['crate', 2, 3], ['crate', 4, 3, { stack: 2 }], ['racking', 6, 3], ['bookcase', 10, 3], ['table', 13, 3], ['toolbox', 16, 3],
    ['drum', 2, 7, { paint: 'amber' }], ['drum', 3.4, 7, { paint: 'grey' }], ['pallet', 5, 7], ['steps', 8, 7], ['boiler', 11, 6.6], ['postbox', 16, 7],
    ['doorway', 2, 12], ['swing', 6, 11, { out: 1 }], ['fence', 11, 12, { len: 4 }], ['cactus', 16.4, 12]
  ],
  walls: [
    ['steel', 'y', 1, 0], ['shutter', 'y', 3.4, 0], ['fusebox', 'y', 8.4, 0], ['pipes', 'y', 10, 0], ['riser', 'y', 14, 0], ['bulkhead', 'y', 16, 0]
  ],
  lights: [4, 10, 16].flatMap(x => [4, 9, 13].map(y => ['panel', x, y])),
  start: { x: 9.5, y: 9.6, dir: 0 }
});
