// Loaded by the port-0 integration test, or by the browser with ?test&scene=example.
(function (g, d) {
  if (typeof module === 'object' && module.exports) module.exports = d;
  else g.HUM.scenes.add(d);
})(globalThis, {
  id: 'example', room: 'l0-threshold', once: 'session',
  cast: { guide: { kind: 'guide', name: 'Example', look: { hat: 'hardhat', suit: 'suit_white' }, at: [10.5, 14.2], dir: 0 } },
  persona: 'A guide testing the room.', voice: 'Ralph',
  lines: {
    hello: { text: 'Ready, {name}?' },
    answer: { text: 'Follow the carpet, {name}.' },
    also: { text: 'Mind the corner, {other}.' },
    deaf: { text: 'Use the Talk menu, my ears are rubbish.' },
    huh: { text: 'Say again?' },
    bark: { text: 'One sec.' },
    ran: { text: 'Easy, {nick}.' }
  },
  jokes: { ran: ['ran'] },
  talk: [{ q: 'Which way?', a: ['answer', 'also'] }],
  beats: [
    { id: 'join', due: ['pack'], do: [{ say: 'guide', line: 'hello' }], until: { facts: ['pack'], time: 60 } },
    { id: 'practice', due: ['spoke'], do: [{ offer: 'torch', to: 'lacking' }], until: { facts: ['spoke'], time: 60 } },
    { id: 'timer', do: [{ flag: 'example-ready' }], until: { facts: ['crossed'], time: 5 } },
    { id: 'exit', do: [{ spawn: 'grin', kind: 'smiler', at: [11.2, 14.2], staged: true }, { wait: 3 },
      { stage: 'grin', do: 'take', target: 'guide' }, { drop: 'torch', at: 'guide', name: 'Example lamp' },
      { flag: 'example-done' }, { end: true }] }
  ]
});
