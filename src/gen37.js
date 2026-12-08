// Endless Level 37, the poolrooms, "l37~i,j". Same idea as gen.js: an address and the world's seed make the room, and nothing is stored.
// Most rooms are plain tiled pools that join things up. Every third or fourth is a set piece: a place designed by hand with one thing to do in it.
// The first of each piece is always one door from the start, so it can be found.
(function (g) {
  const H = g.HUM, SALT = 3737, SIDES = { E: [1, 0, 'W'], W: [-1, 0, 'E'], N: [0, -1, 'S'], S: [0, 1, 'N'] }, FIXED = { '1,0': 'river', '0,1': 'slides', '-1,0': 'drained', '0,-1': 'tower' };
  let cache = {}; const clear = H.forget; H.forget = () => { cache = {}; clear(); };
  const PIECES = ['river', 'slides', 'drained', 'tower'];
  H.kind37 = (i, j) => { const f = FIXED[i + ',' + j]; if (f) return f; if (Math.abs(i) + Math.abs(j) < 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => FIXED[(i + a) + ',' + (j + b)]) || H.hash(i, j, H.seed ^ SALT) > .3) return 'plain'; return PIECES[Math.floor(H.hash(i, j, H.seed ^ 919) * 4)]; };
  const doorsOf = (i, j) => H.doorsOf(i, j, SALT).map(k => ({ id: k, to: `l37~${i + SIDES[k][0]},${j + SIDES[k][1]}`, at: SIDES[k][2] }));
  const AQUA = [.5, 1, .9];
  // put a room's doors into a set piece's door places, in order. A slot is ['y', x, 0] or ['x', 0, y]
  const tunnels = (slots, ds) => ds.map((d, k) => ['tunnel', slots[k][0], slots[k][1], slots[k][2], { id: d.id, to: d.to, at: d.at }]);
  const startAt = w => w[1] === 'y' ? { x: w[2] + 1.1, y: w[3] + 1.8, dir: 7 } : { x: w[2] + 1.8, y: w[3] - .1, dir: 1 };
  const rows = (w, h, f) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => !x || !y || x === w - 1 || y === h - 1 ? '#' : f(x, y) || '.').join(''));

  // ---- plain poolrooms: one pool, shallow steps on its far side, deep beyond, and one thing wrong
  const WRONG = [
    c => { const [x, y] = c.spot(1, 2); c.props.push(['lounger', x, y, { dir: 2, say: ['It faces the wall. The towel on it is folded into a square, then into a smaller square, then a smaller one.'] }]); return 'A sun lounger turned to face the wall.'; },
    c => { c.wall('clock', .7, { say: ['It runs. Every time you look back at it, it is a little earlier.'] }) || c.fail(); return 'A clock over the pool that is losing time on purpose.'; },
    c => { const [x, y] = c.spot(1, 1); c.props.push(['wetsign', x, y, { say: ['WET FLOOR, it says, on the only dry tiles in the room.'] }]); return 'A wet floor sign standing where it is dry.'; },
    c => { const p = c.pool; c.props.push(['ring', p.x0 + 2, p.y0 + 3, { say: ['Two rings, knotted together with a towel, turning slowly on water that is not moving.'] }], ['ring', p.x0 + 2.8, p.y0 + 3.3]); return 'Two rubber rings tied together.'; },
    c => { c.wall('porthole', 1.2, { sky: H.C.blue, say: ['Behind the glass is more water, lit from below. A long way off, a ladder goes down into it.'] }) || c.fail(); return 'A porthole that looks into deep water.'; },
    c => { const [x, y] = c.spot(2, 1); c.props.push(['bench', x, y, { say: ['A row of swimming caps on the bench, all the same size, all still wet inside.'] }]); return 'Wet swimming caps on a bench.'; }
  ];
  const NAMES = ['SAME WATER', 'THE SHALLOW END', 'TILE AND ECHO', 'NO LIFEGUARD', 'STILL WATER', 'ANOTHER POOL', 'WARM WATER', 'CHLORINE', 'THE QUIET POOL', 'LANE FOUR', 'NOBODY SWIMMING', 'THE LOW HALL'];
  function plain(i, j, seed) {
    const R = H.rng(seed), w = 15 + Math.floor(R() * 5), h = Math.min(33 - w, 13 + Math.floor(R() * 4)), K = H.kit(R, w, h), { int, pick, M, walls, taken, wall, spot } = K, props = [], lights = [];
    const x0 = 3 + int(2), y0 = 3 + int(2), x1 = w - 3 - int(2), y1 = h - 3 - int(2), L = R() < .35, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (x1 - x0 < 6 || y1 - y0 < 5) return null;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { if (L && x >= cx && y >= cy + 1) continue; M[y][x] = y === y0 ? '1' : y === y0 + 1 ? '2' : 'w'; }
    if (R() < .5) { M[y0 + 1][x0 + 1] = 'Q'; M[y0 + 1][x1 - 2] = 'Q'; } if (R() < .4) M[y0 + 3][Math.floor(cx)] = 'P';
    for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1; x++) taken.push([x, y]);
    for (const d of doorsOf(i, j)) if (!wall('tunnel', 2.2, d)) return null;
    if (!i && !j && !wall('tunnel', 2.2, { id: 'H', label: 'Passage you came in by', to: 'l37-nook', at: 'P' })) return null;
    props.push(['ladder', x0, y0 + 3, { dir: 1 }]); const pool = { x0, y0, x1, y1 };
    const wrong = pick(WRONG)({ spot, wall, int, props, lights, pool, fail() { throw 0; } });
    for (let k = 1 + int(3); k > 0; k--) { try { const [x, y] = spot(1, 2); props.push(pick([['lounger', x, y, { dir: pick([0, 1]) }], ['plant', x, y, { seed: int(9), pot: H.C.white }], ['wetsign', x, y]])); } catch (e) { if (e !== 0) throw e; } }
    for (let k = 1 + int(2); k > 0; k--) wall(pick(['porthole', 'vent', 'porthole']), 1.2, {});
    lights.push(['shaft', Math.round(cx * 10) / 10, Math.round((cy + 1) * 10) / 10, { p: .8 + R() * .3 }], ['under', Math.round(cx * 10) / 10, y0 + 3.5, { p: .9, color: AQUA, mode: 'sway' }]);
    const ps = []; for (let t = 0; t < 200 && ps.length < 2 + int(2); t++) { const x = 1.5 + R() * (w - 3), y = 1.5 + R() * (h - 3); if (M[Math.floor(y)][Math.floor(x)] === '.' && ps.every(p => Math.hypot(p[0] - x, p[1] - y) > 4)) ps.push([x, y]); }
    ps.forEach(([x, y], k) => lights.push(['panel', Math.round(x * 10) / 10, Math.round(y * 10) / 10, { p: .7 + R() * .4, ...(k === 0 && R() < .6 ? { mode: 'flicker' } : {}) }]));
    const items = []; if (R() < .4) { const [x, y] = spot(1, 1); items.push([pick(['almond', 'almond', 'battery', 'bandage', 'cloth']), Math.round((x + .4) * 10) / 10, Math.round((y + .4) * 10) / 10]); }
    return { id: `l37~${i},${j}`, level: 'LEVEL 37', name: pick(NAMES), theme: 'pool', source: 'level-37', wrong, map: M.map(r => r.join('')), props, walls: walls.map(v => v.d), lights, items, start: startAt(walls[0].d) };
  }

  // ---- THE SLIDES. A hall taller than any room, a tower in the far corner, two slides off it. One ends in a lit pool. The other goes down into the dark,
  // and there is a switch on the tower that lights its bottom for forty seconds: someone stays up there on the switch, or you go down with your flashlight
  function slides(i, j) {
    const W = 30, Hh = 24, id = `l37~${i},${j}`, F = 'sl:' + id, first = i === 0 && j === 1;
    const map = rows(W, Hh, (x, y) => {
      if (x >= 3 && x <= 5 && y >= 3 && y <= 5) return 'T';                           // the tower
      if (y === 4 && x >= 6 && x <= 13) return 'S'; if (x === 4 && y >= 6 && y <= 19) return 'S';   // the two chutes
      if (x >= 14 && x <= 17 && y >= 2 && y <= 6) return x === 17 || y === 2 || y === 6 ? '1' : '2';   // where the short one lands
      if (x >= 2 && x <= 7 && y >= 20 && y <= 22) return x === 7 || y === 20 && x !== 4 ? '1' : '2';  // where the long one lands
      if (x >= 11 && x <= 26 && y >= 9 && y <= 19) return y === 9 ? '1' : y === 10 ? '2' : 'w';    // the big pool
    });
    const slots = [['y', 20, 0], ['y', 24, 0], ['x', 0, 12], ['x', 0, 16]], ds = doorsOf(i, j);
    return { id, level: 'LEVEL 37', name: 'THE SLIDES', theme: 'pool', source: 'level-37', vast: 1, music: 'the-water-holds-memories',
      tweak: { wallH: 7.5, amb: [.030, .046, .060] }, legend: { T: { t: 'floor', z: 3 }, S: { t: 'floor', z: 0, m: 'pool' } },
      ramps: [[6, 4, 14, 5, 2.9, 0], [4, 6, 5, 20, 2.9, 0]],
      wrong: 'A rubber ring lies on top of the tower, nowhere near any water.',
      map, props: [
        ['climb', 6.1, 3, { dir: 1, h: 3, ride: [[6.8, 3.5, 0], [6.35, 3.5, 0], [6.35, 3.5, 3], [5.4, 3.5, 3]], label: 'Ladder', say: ['Steel rungs, cold and dry. Somebody has counted them in marker pen, and the count goes past the top.'] }],
        ['slidetop', 5, 4, { dir: 1, down: 1, ride: [[5.4, 4.5, 3], [6.1, 4.5, 2.88], [14, 4.5, 0], [15.4, 4.5, -.5]], verb: 'Slide down', label: 'Short slide' }],
        ['slidetop', 4, 5, { dir: 0, down: 1, ride: [[4.5, 5.4, 3], [4.5, 6.1, 2.88], [4.5, 20, 0], [4.5, 21.3, -.5]], verb: 'Slide down', label: 'Long slide' }],
        ['switch', 3.1, 3.05, { sets: F, lasts: 40, grp: 'sw', say: ['The switch is stiff, then gives. Far below, at the bottom of the long slide, lights come on.'] }],
        ['ring', 3.6, 4.4, { z: 3 }],
        ['lounger', 27.2, 2, { dir: 0 }], ['lounger', 28.2, 2, { dir: 0 }], ['wetsign', 9.5, 21],
        ['ladder', 11, 13, { dir: 1 }], ['lounger', 1.3, 17.2, { dir: 1, say: ['A towel on the lounger, dry, at the bottom of the long slide. Whoever left it never got wet.'] }]
      ],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 8.4, 0, { z: 4.6 }], ['porthole', 'y', 11.4, 0, { z: 4.6 }], ['vent', 'x', 0, 7, { z: 5.2 }]],
      lights: [['shaft', 19.5, 14.5, { p: 1.3, r: 10, size: [1.6, 1.6] }], ['under', 15, 14.5, { p: 1.1, z: -1.4, color: AQUA }], ['under', 22.5, 15.5, { p: 1.1, z: -1.4, color: AQUA, mode: 'sway' }],
        ['panel', 4.8, 4.2, { p: .8, z: 6.9, r: 8 }], ['panel', 15.8, 4.2, { p: 1.0, z: 6.9, r: 8 }], ['panel', 23.6, 3.0, { p: .8, z: 6.9, r: 8, mode: 'flicker' }],
        ['glow', 3.6, 3.6, { id: 'sw', face: 'y', z: 4.3, p: .35, r: 3, color: [1, .82, .5] }],
        ['panel', 3.5, 21.2, { flag: F, p: 1.1, z: 4 }], ['panel', 6.8, 21.6, { flag: F, p: .9, z: 4 }]],
      items: first ? [['suitcase', 8.3, 21.4], ['almond', 1.7, 21.8]] : [['almond', 8.3, 21.4]],
      start: startAt(tunnels(slots, ds)[0] || ['tunnel', 'y', 20, 0]) };
  }

  // ---- THE LAZY RIVER. A ring of water round an island, and the water goes round too. Step in and it carries you. The island is upstream of where you get in
  function river(i, j) {
    const W = 20, Hh = 16, id = `l37~${i},${j}`, v = 1.5;
    const map = rows(W, Hh, (x, y) => {
      const inRing = x >= 3 && x <= 16 && y >= 3 && y <= 12, island = x >= 5 && x <= 14 && y >= 5 && y <= 10;
      if (inRing && !island) return (x === 3 || x === 16) && (y === 3 || y === 12) ? 'Q' : '2';
      if ((x === 2 && (y === 8 || y === 9)) || (x === 14 && (y === 6 || y === 7)) || (y === 13 && (x === 9 || x === 10))) return '1';   // steps in and out
    });
    const slots = [['y', 6, 0], ['y', 11, 0], ['x', 0, 5], ['x', 0, 13]], ds = doorsOf(i, j);
    return { id, level: 'LEVEL 37', name: 'THE LAZY RIVER', theme: 'pool', source: 'level-37',
      flows: [[3, 3, 17, 5, v, 0], [15, 3, 17, 13, 0, v], [3, 11, 17, 13, -v, 0], [3, 3, 5, 13, 0, -v]],
      wrong: 'A rubber ring goes round with the current, always a little ahead of you.',
      map, props: [
        ['ring', 10, 3.5, { say: ['It goes round with the water. Every time you catch up with it, it is a little further on.'] }],
        ['crate', 12.6, 5.6, { label: 'Chest', loot: [['battery', 2], ['almond', 2], ['bandage', 2], 'tape'], say: ['Somebody floated this here and could not get it back.'] }], ['lounger', 6, 5.4, { dir: 1 }], ['plant', 9, 9, { seed: 4, pot: H.C.white }],
        ['plant', 17.6, 13.6, { seed: 2, pot: H.C.white }], ['wetsign', 1.3, 6.2], ['bench', 17.7, 7, { dir: 1 }]
      ],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 15.2, 0], ['vent', 'x', 0, 9.5]],
      lights: [['shaft', 9.8, 7.8, { p: 1.0, color: [1, .9, .7] }], ['under', 4, 8, { p: .7, z: -.4, color: AQUA, mode: 'sway' }], ['under', 15.5, 8, { p: .7, z: -.4, color: AQUA }], ['under', 10, 3.6, { p: .6, z: -.4, color: AQUA }],
        ['panel', 2, 2, { p: .65 }], ['panel', 17.2, 13.6, { p: .7, mode: 'flicker' }]],
      start: startAt(tunnels(slots, ds)[0] || ['tunnel', 'y', 6, 0]) };
  }

  // ---- THE EMPTY POOL. Drained to the tiles. One ladder down, one lamp at the bottom, and a telephone on a cord that goes back up over the edge
  function drained(i, j) {
    const W = 20, Hh = 16, id = `l37~${i},${j}`;
    const map = rows(W, Hh, (x, y) => x >= 4 && x <= 15 && y >= 4 && y <= 11 ? 'w' : null);
    const slots = [['y', 6, 0], ['y', 12, 0], ['x', 0, 4], ['x', 0, 12]], ds = doorsOf(i, j);
    return { id, level: 'LEVEL 37', name: 'THE EMPTY POOL', theme: 'pool', source: 'level-37', vast: 1, music: 'the-water-holds-memories', tweak: { wz: -60, amb: [.030, .044, .058], view: .55 },
      wrong: 'A telephone sits at the bottom of the empty pool. Its cord runs up over the edge.',
      map, props: [
        ['ladder', 8, 4, { dir: 0, ride: [[8.5, 3.4, 0], [8.5, 3.75, 0], [8.5, 4.3, -2], [8.5, 4.9, -2]], label: 'Ladder', verb: 'Climb' }],
        ['phone', 10.5, 8, { dir: 0, say: ['The receiver is warm. On the line, a long way off, water is running into something very large.'] }],
        ['lamp', 12.2, 9.4, { grp: 'lamp' }], ['wetsign', 2.2, 12.6], ['lounger', 17.2, 2, { dir: 0 }], ['lounger', 16.8, 13.2, { dir: 1 }]
      ],
      items: [['photo', 9.4, 9.1]],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 16, 0], ['clock', 'y', 3.4, 0, { say: ['Stopped. Somebody has drawn a line on the wall where the water used to come up to.'] }]],
      lights: [['bulb', 12.66, 9.86, { id: 'lamp', p: 1.25, r: 8, z: -.2 }], ['panel', 2.5, 2.5, { p: .55 }], ['panel', 17, 13.5, { p: .5, mode: 'dying' }], ['panel', 17.5, 2.5, { p: .4 }]],
      start: startAt(tunnels(slots, ds)[0] || ['tunnel', 'y', 6, 0]) };
  }

  // ---- THE HIGH BOARD. A deep pool and a tower beside it. Climb, and the only way down is into the water
  function tower(i, j) {
    const W = 20, Hh = 16, id = `l37~${i},${j}`;
    const map = rows(W, Hh, (x, y) => {
      if (x >= 3 && x <= 4 && y >= 7 && y <= 8) return 'T';
      if (x >= 6 && x <= 16 && y >= 4 && y <= 13) return y === 4 ? '1' : y <= 6 ? '2' : 'w';
    });
    const slots = [['y', 9, 0], ['y', 13, 0], ['x', 0, 5], ['x', 0, 13]], ds = doorsOf(i, j);
    return { id, level: 'LEVEL 37', name: 'THE HIGH BOARD', theme: 'pool', source: 'level-37', tweak: { wallH: 5.5 }, legend: { T: { t: 'floor', z: 2.5 } },
      wrong: 'NO DIVING, says the sign at the foot of the tower. Under it, smaller: again.',
      map, props: [
        ['climb', 3, 9.05, { dir: 0, h: 2.5, ride: [[3.5, 9.8, 0], [3.5, 9.4, 0], [3.5, 9.4, 2.5], [3.5, 8.4, 2.5]], label: 'Ladder' }],
        ['slidetop', 4, 7, { dir: 1, down: 1, ride: [[4.5, 7.5, 2.5], [5.5, 7.5, 2.85], [7.6, 7.6, -1.5], [8.4, 6.6, -.9], [8.6, 5.4, -.5]], verb: 'Jump', label: 'Edge of the tower' }],
        ['wetsign', 1.2, 9.4, { say: ['NO DIVING, it says. Under it, in smaller letters somebody has added: again.'] }],
        ['ladder', 6, 10, { dir: 1 }], ['lounger', 17.3, 6, { dir: 0 }], ['lounger', 17.3, 8.6, { dir: 0 }], ['ring', 12, 10]
      ],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 16.4, 0], ['vent', 'x', 0, 9.5]],
      lights: [['shaft', 11.5, 9.5, { p: 1.2 }], ['under', 9, 10.5, { p: 1, z: -1.3, color: AQUA, mode: 'sway' }], ['under', 14, 8, { p: .8, z: -1.3, color: AQUA }], ['panel', 3, 4, { p: .7, z: 5.4 }], ['panel', 17, 13.5, { p: .6, z: 5.4, mode: 'flicker' }]],
      start: startAt(tunnels(slots, ds)[0] || ['tunnel', 'y', 9, 0]) };
  }

  const MAKE = { river, slides, drained, tower };
  const prev = H.generate;
  H.generate = id => {
    const m = /^l37~(-?\d{1,6}),(-?\d{1,6})$/.exec(id); if (!m) return prev ? prev(id) : undefined; if (cache[id]) return cache[id]; const i = +m[1], j = +m[2], k = H.kind37(i, j);
    if (k !== 'plain') return cache[id] = MAKE[k](i, j);                       // set pieces are drawn by hand and checked by tools/check.js
    for (let n = 0; n < 400; n++) { let r = null; try { r = plain(i, j, H.str(`${H.seed}/${id}/${n}`)); } catch (e) { if (e !== 0) throw e; } if (!r) continue; const c = H.check(r, { links: false, pixels: false }); if (!c.err.length && !c.warn.length && !H.check(r, { links: false }).err.length) { r.tries = n + 1; return cache[id] = r; } }
    throw Error(`${id}: no room passed the rules`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
