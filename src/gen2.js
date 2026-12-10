// Endless Level 2, the utility halls, "l2~i,j". Same idea as gen.js and gen37.js: an address and the world's seed make the room, and nothing is stored.
// Plain rooms are bent service corridors. About one in four is a set piece, and the first of each is one door from the start.
// Everything here is on one line: one wire for the lights, one pipe for the steam, one person at the valve.
(function (g) {
  const H = g.HUM, C = H.C, SALT = 2222, SIDES = { E: [1, 0, 'W'], W: [-1, 0, 'E'], N: [0, -1, 'S'], S: [0, 1, 'N'] }, FIXED = { '1,0': 'steam', '0,1': 'series', '-1,0': 'hot', '0,-1': 'manifold' };
  let cache = {}; const clear = H.forget; H.forget = () => { cache = {}; clear(); };
  const PIECES = ['steam', 'series', 'hot', 'manifold'];
  H.kind2 = (i, j) => { const f = FIXED[i + ',' + j]; if (f) return f; if (Math.abs(i) + Math.abs(j) < 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => FIXED[(i + a) + ',' + (j + b)]) || H.hash(i, j, H.seed ^ 2223) >= .25) return 'plain'; const k = PIECES[Math.floor(H.hash(i, j, H.seed ^ 2224) * PIECES.length)]; return k === 'hot' && H.doorsOf(i, j, SALT).length > 3 ? 'steam' : k; };     // the soft wall would be a fifth way out
  const doorsOf = (i, j) => H.doorsOf(i, j, SALT).map(k => ({ id: k, to: `l2~${i + SIDES[k][0]},${j + SIDES[k][1]}`, at: SIDES[k][2] }));
  const DOORS = [C.white, C.grey, C.steel], WARM = [1, .82, .58], COLD = [.84, .96, 1], VIOLET = [.62, .4, 1];
  const fourth = (i, j) => (i || j) && H.hash(i, j, H.seed ^ 2225) < 1 / 12;           // one room in twelve has a white door through to Level 4
  const l4door = { id: 'F', label: 'White door', ramp: C.white, to: 'l4-floor', at: 'C', oneway: 1, say: ['White paint, newer than anything else down here. The handle is cool.'] };
  // put a room's doors into a set piece's door places, in order. A slot is ['y', x, 0] or ['x', 0, y]
  const steel = (slots, ds) => ds.map((d, k) => ['steel', slots[k][0], slots[k][1], slots[k][2], { id: d.id, to: d.to, at: d.at, ramp: DOORS[k % 3], ...(d.oneway ? { oneway: 1, label: d.label, say: d.say } : {}) }]);
  const startAt = w => w[1] === 'y' ? { x: w[2] + .8, y: w[3] + 1.8, dir: 7 } : { x: w[2] + 1.8, y: w[3] + .8, dir: 1 };
  const rows = (w, h, f) => {                              // wall that touches no floor is left out, so a cut corner is open dark and not a solid block
    const m = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => !x || !y || x === w - 1 || y === h - 1 ? '#' : f(x, y) || '.')), fl = (x, y) => m[y] && m[y][x] && m[y][x] !== '#' && m[y][x] !== ' ';
    return m.map((r, y) => r.map((c, x) => c !== '#' || [-1, 0, 1].some(q => [-1, 0, 1].some(p => fl(x + p, y + q))) ? c : ' ').join(''));
  };
  const r1 = v => Math.round(v * 10) / 10;

  // ---- plain halls: a corridor along the far wall that bends round, 45 degrees across the corner, and one thing wrong
  const WRONG = [
    c => { c.wall('pipe', 1, { say: ['Every pipe down here is too hot to touch, except this one. It has frost on it.'] }) || c.fail(); return 'One pipe is cold enough to frost.'; },
    c => { c.wall('steel', 1.6, { label: 'Steel door', ramp: C.grey, say: ['It opens inward onto black. Your light goes in a step and does not come back.'] }) || c.fail(); return 'A door that opens onto nothing.'; },
    c => { const [x, y] = c.spot(1, 1); c.props.push(['toolbox', x + .2, y + .2, { dir: c.int(4), loot: [], say: ['Spanners in a row, smallest to largest. One is missing from the middle. Its shape is clean in the dust.'] }]); return 'A toolbox laid out by size, one missing.'; },
    c => { c.wall('vent', .9, { say: ['The fan turns the wrong way. It pulls the heat in.'] }) || c.fail(); return 'A fan turning backwards.'; },
    c => { c.wall('clock', .7, { say: ['A gauge. The needle sits at the bottom, in the blue. You are sweating.'] }) || c.fail(); return 'A gauge that reads cold.'; },
    c => { c.violet = 1; return 'One tube in the row is violet, and it is the one that works.'; }
  ];
  const NAMES = ['UTILITY HALL', 'SERVICE RUN', 'THE BEND', 'PIPE ALLEY', 'HOT CORRIDOR', 'MAINTENANCE', 'THE LONG WIRE', 'BROWN BRICK', 'CHALK AND PIPE', 'ACCESS ONLY', 'THE DUCT', 'NO ENTRY'];
  function plain(i, j, seed) {
    const R = H.rng(seed), long = R() < .5, w = long ? 22 : 17, h = long ? 12 : R() < .5 ? 12 : 17, K = H.kit(R, w, h), { int, pick, M, walls, wall, spot } = K, props = [], lights = [];
    const a = 2 + int(2), b = 2 + int(2), s = 1 + int(3);                                  // how wide the top run is, how wide the side run, how much the corner is cut
    const floor = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && (y <= a || x <= b || (x - b) + (y - a) <= s + 1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let near = false; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) near = near || floor(x + p, y + q); M[y][x] = floor(x, y) ? '.' : near ? '#' : ' '; }
    for (const d of doorsOf(i, j)) if (!wall('steel', 1.6, { ...d, ramp: pick(DOORS) })) return null;
    if (!i && !j && !wall('steel', 1.6, { id: 'H', label: 'Back to the boiler', ramp: C.steel, to: 'l2-boiler', at: 'G' })) return null;
    if (fourth(i, j) && doorsOf(i, j).length < 4 && !wall('steel', 1.6, l4door)) return null;
    const c = { spot, wall, int, props, lights, fail() { throw 0; } }, wrong = pick(WRONG)(c);
    for (let k = 1 + int(2); k > 0; k--) wall('pipes', 3, { w: 3, n: 2 + int(3), z: r1(.9 + R() * 1.1), seed: int(99) });
    for (let k = 1 + int(2); k > 0; k--) wall(pick(['riser', 'riser', 'vent']), pick([.5, .9]), {});
    for (let k = 2 + int(2); k > 0; k--) { try { const [x, y] = spot(1, 1), dir = int(4); props.push(pick([['toolbox', x + .2, y + .2, { dir }], ['drum', x + .1, y + .1, { paint: pick(['grey', 'amber', 'red']) }], ['crate', x + .1, y + .1, { s: r1(.7 + R() * .2), dir }], ['pallet', x, y, { dir }]])); } catch (e) { if (e !== 0) throw e; } }
    // the tubes: one row along the top run, sometimes another down the side. Uneven, never in step. One hall in five is browned out
    const brown = R() < .2, xs = [], n = brown ? 1 : 1 + int(3), mid = 1 + a / 2;
    for (let t = 0; t < 99 && xs.length < n; t++) { const x = 2 + R() * (w - 5); if (xs.every(q => Math.abs(q - x) > 4)) xs.push(x); }
    xs.forEach((x, k) => lights.push(['strip', r1(x), r1(mid), { p: brown ? .55 : r1(.75 + R() * .35), color: c.violet && k === 0 ? VIOLET : R() < .15 ? COLD : WARM, ...(k === 1 ? { mode: pick(['flicker', 'dying']) } : {}) }]));
    if (h > 12 || R() < .5) lights.push(['strip', r1(1 + b / 2), r1(a + 3 + R() * (h - a - 6)), { turn: 1, p: brown ? .45 : r1(.6 + R() * .3), color: WARM }]);
    const items = []; if (R() < .3) { const [x, y] = spot(1, 1); items.push([pick(['fuse', 'tape', 'battery', 'bandage']), r1(x + .4), r1(y + .4)]); }
    return { id: `l2~${i},${j}`, level: 'LEVEL 2', name: pick(NAMES), theme: 'tunnel', source: 'level-2', wrong, map: M.map(r => r.join('')), props, walls: walls.map(v => v.d), lights, items, start: startAt(walls[0].d) };
  }

  // ---- THE STEAM LINE. One lane through a bank of burst pipes, and the steam blows down it hard enough that nobody walks into it.
  // A valve by the door stops it while somebody holds it. At the far end, a store with a shared crate, a second valve on the same line, and the way on
  function steam(i, j) {
    const W = 24, Hh = 12, id = `l2~${i},${j}`, LINE = 'steam:' + id;
    const map = rows(W, Hh, (x, y) => {
      if (x === 7 && (y < 4 || y > 5)) return '#';
      if (x >= 8 && x <= 19 && (y === 3 || y === 6)) return '=';
      if (x === 13 && y === 8) return 'o';
    });
    const slots = [['y', 2.2, 0], ['y', 17.2, 0], ['y', 10.4, 0], ['x', 0, 9.4]], ds = doorsOf(i, j); if (fourth(i, j) && ds.length < 4) ds.push(l4door);
    const walls = steel(slots, ds);
    return { id, level: 'LEVEL 2', name: 'THE STEAM LINE', theme: 'tunnel', source: 'level-2',
      flows: [[7, 4, 21, 6, -3.9, 0, LINE]],
      stays: ['The steam is off. Move to let go', 'The pipes are filling again'],
      wrong: 'The gauge on the burst line reads zero.',
      map, props: [
        ['lever', 3.2, 2.2, { hold: LINE, grace: .3, alone: 10, label: 'Valve', verb: 'Hold', say: ['A wheel valve, painted red a long time ago. The whole line pushes back against it.'] }],
        ['lever', 21.2, 2.6, { hold: LINE, grace: .3, alone: 10, label: 'Valve', verb: 'Hold', say: ['The same line, the other end. It is warm from the last hand on it.'] }],
        ['crate', 21, 1.1, { label: 'Crate', split: { of: [['battery', 4], ['almond', 2], 'fuse'], wait: 20 }, fail: 'spilt:' + id, say: ['Stencilled on the lid: ONE FUSE PER CREW.'] }],
        ['bench', 2.2, 8.4, { dir: 1 }], ['drum', 21.4, 8.6, { paint: 'grey' }], ['toolbox', 9.2, 9.2, { dir: 3 }], ['pallet', 15.4, 9.2, { dir: 0 }]
      ],
      walls: [...walls, ['pipes', 'y', 13, 0, { w: 3, n: 4, z: 1.1, seed: 21 }], ['clock', 'y', 19.6, 0, { say: ['A gauge on the burst line. The needle sits at zero. The pipes beside it are too hot to touch.'] }], ['riser', 'x', 0, 5.4], ['vent', 'x', 0, 2.2], ['pipes', 'y', 4.4, 0, { w: 2.4, n: 2, z: 1.6, seed: 4 }]],
      lights: [['strip', 3.6, 2.6, { p: .9, color: WARM }], ['strip', 3.4, 8.8, { p: .7, color: WARM, mode: 'flicker' }], ['strip', 20.6, 1.8, { turn: 1, p: .55, color: WARM }], ['glow', 22.4, 3, { face: 'y', p: .8, r: 5, color: VIOLET }], ['strip', 14.6, 8.4, { p: .8, color: COLD }], ['strip', 9.6, 1.6, { p: .5, color: WARM, mode: 'dying' }]],
      start: startAt(walls[0] || ['steel', 'y', 2.2, 0]) };
  }

  // ---- THE MANIFOLD. Three relief pipes on one header, each with a valve and a row of eight bulbs. The bulbs that are lit are when that pipe must sound.
  // Every pipe sounding through the same loop lets the pressure off the bulkhead, and it opens onto Level 4 for forty seconds. One each is easy;
  // alone, a pipe played clean keeps sounding for two loops, so one player can run the row
  // each manifold plays one of these, three parts each. The bulbs are painted with the part, so a room keeps its tune
  const TUNES = [['x...x...', '..x...x.', 'x.x.x.x.'], ['x..x..x.', '.x...x..', 'x.x.xx.x'], ['xx..x.x.', '..xx..x.', 'x..x.x.x'], ['x.x...x.', '....x..x', 'xx..xx..']];
  function manifold(i, j) {
    const W = 20, Hh = 12, id = `l2~${i},${j}`, LOCK = 'tune:' + id, at = [2.6, 7.4, 12.2], far = Math.abs(i) + Math.abs(j);
    const parts = TUNES[!i && j === -1 ? 0 : 1 + Math.floor(H.hash(i, j, H.seed ^ 2226) * (TUNES.length - 1))];
    const map = rows(W, Hh, (x, y) => { if (x >= 17 && y >= 8) return '#'; });
    const slots = [['x', 0, 8.6], ['y', 16.8, 0], ['x', 0, 6.4]], ds = doorsOf(i, j), deep = ds[3];        // a fourth door is the bulkhead itself, so no hall loses its way back
    const walls = steel(slots, ds.slice(0, 3));
    return { id, level: 'LEVEL 2', name: 'THE MANIFOLD', theme: 'tunnel', source: 'level-2', tunes: { [LOCK]: { bpm: Math.min(120, 96 + far * 2), steps: 8, echo: 2, lasts: 40, pitch: [147, 220, 294], rounds: [parts] } },
      wrong: 'Chalked on the header, in three hands: ONE EACH. Under it, smaller: or run.',
      map, props: [['drum', 1.4, 10.2, { paint: 'grey' }], ['toolbox', 15.6, 7.2, { dir: 2 }], ['pallet', 9.4, 9.6, { dir: 1 }], ['bench', 13.8, 10.1, { dir: 0 }]],
      walls: [...walls,
        ...at.map((x, k) => ['valve', 'y', x, 0, { tune: LOCK, part: k, pattern: parts[k], grp: 'row' + k, ok: 'ok' + k, paint: ['red', 'amber', 'white'][k], label: ['Low pipe', 'Middle pipe', 'High pipe'][k], verb: 'Open',
          say: [['The lowest pipe. Its wheel is worn bright on one side.', 'The middle pipe. Somebody has scratched a tally into the paint beside it, and given up.', 'The highest pipe, and the thinnest. It whistles a little on its own.'][k]] }]),
        ['steel', 'x', 0, 3.4, { ramp: C.steel, need: LOCK, ...(deep ? { id: deep.id, to: deep.to, at: deep.at } : { id: 'B', to: 'l4-floor', at: 'C', oneway: 1 }), label: 'Bulkhead', shut: ['The bulkhead will not move. The gauge on it sits in the red.'], say: ['A round steel bulkhead. Its gauge falls when the pipes sing together.'] }],
        ['clock', 'x', 0, 4.4, { z: 2.3, say: ['The bulkhead gauge. Red when the pipes are quiet, falling when they sing.'] }],
        ['pipes', 'y', 1, 0, { w: 15.8, n: 3, z: 2.75, seed: 33 }], ['riser', 'x', 0, 9.6], ['vent', 'y', 15.4, 0]],
      lights: [['strip', 8.2, 2.6, { p: .75, color: WARM }], ['strip', 4.4, 8.4, { p: .55, color: WARM, mode: 'flicker' }], ['strip', 12.8, 8.2, { p: .5, color: COLD }],
        ...at.map((x, k) => ['glow', x + 1.98, .45, { id: 'ok' + k, mode: 'tuneok', tune: LOCK, part: k, face: 'y', z: 2.34, p: .45, r: 2.6, color: [.45, 1, .55] }]),
        ...at.map((x, k) => ['glow', x + .87, .35, { id: 'row' + k, mode: 'tune', tune: LOCK, part: k, face: 'y', z: 2.2, p: .5, r: 3.2, size: [1.6, .14], color: [1, .7, .3] }])],
      start: startAt(walls[0] || ['steel', 'x', 0, 8.6]) };
  }

  // ---- THE SERIES. A hall longer than the screen, eight tubes on one wire, all dark. A breaker by the door lights the whole row while somebody holds it.
  // The Smiler wants the dark, so it leaves the lit hall and waits wherever the light is not. Half way, a fuse box with an empty socket
  function series(i, j) {
    const W = 44, Hh = 10, id = `l2~${i},${j}`, ROW = 'line:' + id, FIX = 'fixed:' + id;
    const map = rows(W, Hh, (x, y) => {
      if (x === 5 && y !== 4) return y >= 2 && y <= 5 ? '=' : '#';
      if (x === 42) return y === 2 || y === 3 ? '.' : '#';
      if (x === 43 || (y >= 6 && x > 46 - y)) return '#';
      if ((y === 2 || y === 6) && x >= 11 && x <= 36 && (x - 11) % 5 === 0) return 'o';
    });
    const slots = [['y', 1.2, 0], ['y', 38.4, 0], ['y', 13.2, 0], ['y', 28.2, 0]], ds = doorsOf(i, j); if (fourth(i, j) && ds.length < 4) ds.push(l4door);
    const walls = steel(slots, ds), row = [8.6, 13.4, 18.4, 22.8, 27.6, 32.4, 36.8, 40.2];
    return { id, level: 'LEVEL 2', name: 'THE SERIES', theme: 'tunnel', source: 'level-2', vast: 1, tweak: { amb: [.02, .02, .03] },
      wrong: 'Seven of the tubes are new. The fourth is black inside, and it is the one that buzzes.',
      map, props: [
        ['lever', 3.4, 1.2, { hold: ROW, grace: .2, alone: 15, label: 'Breaker', verb: 'Hold', say: ['A breaker for the whole hall. The spring in it wants to throw it off again.'] }],
        ['toolbox', 42.1, 2.2, { dir: 0, loot: ['fuse', 'tape'], say: ['Somebody left the lid up. Inside, in the tray for fuses, there is one.'] }],
        ['drum', 1.3, 6.6, { paint: 'amber' }], ['pallet', 30.2, 7.4, { dir: 1 }], ['crate', 17.2, 7.6, { s: .8, dir: 2 }]
      ],
      walls: [...walls, ['fusebox', 'y', 22.4, 0, { takes: 'fuse', flag: FIX, say: ['A fuse box for the emergency lights. One socket is empty, and clean.'], done: ['The fuse sits in. Somewhere down the hall, violet lamps come on and stay on.'] }],
        ['pipes', 'y', 6.4, 0, { w: 3, n: 3, z: 1.3, seed: 8 }], ['pipes', 'y', 33, 0, { w: 3, n: 4, z: 1, seed: 13 }], ['riser', 'x', 0, 3.2], ['vent', 'x', 0, 8]],
      lights: [['strip', 2.6, 2.8, { p: .5, color: WARM }],
        ...row.map((x, k) => ['strip', x, 4.4, { flag: ROW, p: k === 3 ? .6 : 1, color: k === 3 ? COLD : WARM, ...(k === 3 ? { mode: 'dying' } : {}) }]),
        ...[11.5, 21.5, 31.5, 39.6].map(x => ['glow', x, 1.2, { flag: FIX, face: 'y', z: 2.6, p: .6, r: 5, color: VIOLET }])],
      start: startAt(walls[0] || ['steel', 'y', 1.2, 0]) };
  }

  // ---- THE HOT SPOT. A boiler room far too hot, where the brick behind the boiler has gone soft. Stoke the fire and for twenty seconds the wall gives,
  // one way, to Level 4. Whoever wants to go goes together
  function hot(i, j) {
    const W = 18, Hh = 13, id = `l2~${i},${j}`, HOT = 'hot:' + id;
    const map = rows(W, Hh, (x, y) => {
      if (x === 10 && y <= 3) return y === 3 ? '=' : '#';
      if ((x === 3 || x === 13) && y === 8) return 'o';
    });
    const slots = [['y', 12, 0], ['y', 7.2, 0], ['x', 0, 10.4], ['x', 0, 7.6]], ds = doorsOf(i, j), walls = steel(slots, ds);
    return { id, level: 'LEVEL 2', name: 'THE HOT SPOT', theme: 'tunnel', source: 'level-2',
      wrong: 'The fire is lit and the boiler is cold to the touch. The heat comes from the wall.',
      map, props: [
        ['boiler', 3.6, 3.4, { dir: 0, grp: 'fire', say: ['The fire is lit, and the iron is cold to the touch. The heat is coming from the wall behind it.'] }],
        ['switch', 2.2, 6.2, { sets: HOT, lasts: 20, label: 'Stoking handle', verb: 'Stoke', say: ['A long iron handle into the firebox. It is the only thing in the room that is not hot.'] }],
        ['drum', 15.6, 1.2, { paint: 'red' }], ['drum', 15.1, 2.5, { paint: 'grey' }], ['pallet', 6.2, 9.2, { dir: 1 }], ['toolbox', 12.2, 10.6, { dir: 2 }]
      ],
      walls: [...walls, ['glitch', 'y', 4, 0, { w: 2, label: 'Soft brick', to: 'l4-floor', at: 'C', oneway: 1, need: HOT, shut: ['Hot brick. It gives a little under your hand, then not.'], say: ['The brick here is soft as clay, and warm all the way in.'] }],
        ['pipes', 'y', 1, 0, { w: 2.4, n: 3, z: 1.4, seed: 30 }], ['riser', 'x', 0, 4.2]],
      lights: [['glow', 4.6, 5.5, { id: 'fire', face: 'y', z: 1.1, p: 2.5, r: 9, size: [.6, .2], mode: 'sway', color: [1, .46, .16] }], ['glow', 5, 1.4, { flag: HOT, face: 'y', z: 1.4, p: 3, r: 8, mode: 'flicker', color: [1, .32, .12] }],
        ['strip', 13.4, 2.2, { p: .7, color: WARM }], ['strip', 9.2, 8.6, { p: .8, color: WARM, mode: 'flicker' }], ['strip', 14.6, 10.2, { p: .55, color: WARM }]],
      start: startAt(walls[0] || ['steel', 'y', 12, 0]) };
  }

  const MAKE = { steam, series, hot, manifold }; H.plain2 = plain;          // for tools: a plain hall before the rules are applied
  const prev = H.generate;
  H.generate = id => {
    const m = /^l2~(-?\d{1,6}),(-?\d{1,6})$/.exec(id); if (!m) return prev ? prev(id) : undefined; if (cache[id]) return cache[id]; const i = +m[1], j = +m[2], k = H.kind2(i, j);
    if (k !== 'plain') return cache[id] = MAKE[k](i, j);                        // set pieces are drawn by hand and checked by tools/check.js
    for (let n = 0; n < 400; n++) { let r = null; try { r = plain(i, j, H.str(`${H.seed}/${id}/${n}`)); } catch (e) { if (e !== 0) throw e; } if (!r) continue; const c = H.check(r, { links: false, pixels: false }); if (!c.err.length && !c.warn.length && !H.check(r, { links: false }).err.length) { r.tries = n + 1; return cache[id] = r; } }
    throw Error(`${id}: no room passed the rules`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
