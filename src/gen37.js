// Endless Level 37, the poolrooms, "l37~i,j". Same idea as gen.js: an address and the world's seed make the room, and nothing is stored.
// Most rooms are plain tiled pools that join things up. Every third or fourth is a set piece: a place designed by hand with one thing to do in it.
// The first of each piece is always one door from the start, so it can be found.
(function (g) {
  const H = g.HUM, SALT = 3737, SIDES = { E: [1, 0, 'W'], W: [-1, 0, 'E'], N: [0, -1, 'S'], S: [0, 1, 'N'] }, FIXED = { '1,0': 'river', '0,1': 'slides', '-1,0': 'drained', '0,-1': 'tower' };
  let cache = {}; const clear = H.forget; H.forget = () => { cache = {}; clear(); };
  const PIECES = ['river', 'slides', 'drained', 'tower'];
  // the first frog is behind the first door that leads on from the slides, or else from the river. Further out, every other slide hall is a frog: the list above keeps its length, or every piece in every world would move
  let den = [null, '']; const frogAt = () => { if (den[0] !== H.seed) den = [H.seed, [[0, 1], [1, 0], [-1, 0], [0, -1]].flatMap(([i, j]) => H.doorsOf(i, j, SALT).map(k => [i + SIDES[k][0], j + SIDES[k][1]])).filter(([i, j]) => (i || j) && !FIXED[i + ',' + j]).map(String)[0]]; return den[1]; };
  const more = (i, j, k) => k === 'slides' && H.hash(i, j, H.seed ^ 4141) < .5 ? 'frog' : k;
  H.kind37 = (i, j) => { const f = FIXED[i + ',' + j]; if (f) return f; if (i + ',' + j === frogAt()) return 'frog'; if (Math.abs(i) + Math.abs(j) < 2 || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => FIXED[(i + a) + ',' + (j + b)]) || H.hash(i, j, H.seed ^ SALT) > .3) return 'plain'; return more(i, j, PIECES[Math.floor(H.hash(i, j, H.seed ^ 919) * 4)]); };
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
  // points round an upright axis. a: angle in turns, r and z may be functions of how far along it is (0..1)
  const coil = (cx, cy, a0, a1, r, z0, z1, skip = 0) => { const n = Math.round(Math.abs(a1 - a0) * 12), f = (v, t) => typeof v === 'function' ? v(t) : v; return Array.from({ length: n + 1 }, (_, k) => { const t = k / n, a = (a0 + (a1 - a0) * t) * Math.PI * 2; return [cx + Math.cos(a) * f(r, t), cy + Math.sin(a) * f(r, t), z0 + (z1 - z0) * t]; }).slice(skip); };
  const HALL = (() => {
    const X = 12.5, Y = 7.9, Q = 2.3, Z = 5.5, lane = x => [[x, 7.4, Z], [x, 8.5, 5.42], [x, 10.2, 4.5], [x, 12, 3.6], [x, 13.4, 3.42], [x, 15.2, 2.5], [x, 17, 1.75], [x, 18.3, 1.6], [x, 19.7, .85], [x, 21, .22], [x, 22.1, -.2], [x, 23, -.5]];
    return { Z,
      blue: [[7.4, 5.6, Z], [8.6, 5.6, 5.46], [10.6, 5.6, 5.36], ...coil(X, Y, -.25, 1.25, Q, 5.28, 1.55), [10.9, 10.4, 1.3], [9.7, 11.3, 1.1], [9.15, 12.8, .92], [9.2, 14.6, .72], [9.9, 16.3, .5], [11.2, 17.4, .25], [12.5, 17.9, -.2], [13.5, 18, -.5]],
      yellow: [[7.4, 4, Z], [8.6, 4, 5.48], [10.6, 4, 5.45], ...coil(X, Y, -.25, .25, t => 3.9 - 1.6 * (t < .25 ? 0 : ((t - .25) / .75) ** 1.7), 5.42, 5.28).slice(0, -1), ...coil(X, Y, .25, 1.75, Q, 5.28, 1.55), [14.4, 5.65, 1.25], [16.4, 6, .95], [18.1, 7, .66], [19.2, 8.5, .42], [19.8, 10, .18], [20.1, 11.2, -.2], [20.2, 12.2, -.5]],
      red: lane(4), orange: lane(5.26), green: lane(6.52),
      plum: [[7.4, 2.2, Z], [8.6, 2.1, 5.46], [11, 1.75, 5.2], [16, 1.7, 4.6], [21, 1.75, 4], [25, 2.1, 3.5], [26.8, 2.55, 3.3], ...coil(28.2, 4.4, -.25, 1, 1.7, 3.16, 1.4), [29.95, 5.8, .8], [29.95, 7, .25], [29.95, 8, -.2], [29.95, 8.9, -.5]] };
  })();
  const PACE = { blue: .90, yellow: 1.40 };          // yellow goes half a turn further, so there is more water in it: both take the same time, for a race
  function slides(i, j) {
    const W = 34, Hh = 28, id = `l37~${i},${j}`, F = 'sl:' + id, first = i === 0 && j === 1, Z = HALL.Z, L = k => H.coop.path(HALL[k]).len;
    const map = rows(W, Hh, (x, y) => {
      if (x <= 7 && y <= 7) return 'T';                                                 // the tower
      if (x >= 28 && x <= 31 && y >= 8 && y <= 10) return y === 10 ? '1' : '2';                          // where the dark one lets go of you
      if (x >= 3 && x <= 7 && y >= 21 && y <= 24) return y === 24 ? '1' : '2';         // under the lanes
      if (x >= 10 && x <= 30 && y >= 15 && y <= 24 || x >= 18 && x <= 25 && y >= 9 && y <= 14) {          // the big pool, round the foot of the spirals: a wide shelf, then deep
        if (x === 29 && y === 17 || x === 13 && y === 24) return 'P';
        const d = y < 15 ? Math.min(x - 18, y - 9) : x < 18 ? Math.min(x - 10, y - 15) : x < 26 ? Math.min(x - 10, y - 9) : y - 15; return !d ? '1' : d < 5 && x < 23 ? '2' : 'w';
      }
    });
    const slots = [['y', 14, 0], ['y', 18, 0], ['x', 0, 21], ['x', 0, 25]], ds = doorsOf(i, j);
    const tube = (k, o) => ({ id: k, path: HALL[k], col: k, from: .7, to: L(k) - 2.3, r: .55, flare: 1, ...o }), gate = (k, x, y, dir, label) => ['slidegate', x, y, { dir, col: k, down: 1, smooth: 1, ride: HALL[k], pace: PACE[k] || 1, verb: 'Slide down', label }];
    return { id, level: 'LEVEL 37', name: 'THE SLIDES', theme: 'pool', source: 'level-37', vast: 1, music: 'the-water-holds-memories',
      tweak: { wallH: 8.6, amb: [.060, .084, .104] }, legend: { T: { t: 'floor', z: Z } },
      ramps: [[1, 8, 3, 18, Z, 0, .25]],
      tubes: [tube('blue', { shut: [[3, 13], [17.5, 27]], posts: [29, 32.5, 36] }), tube('yellow', { shut: [[2, 9], [15, 25.5], [31, 34]], posts: [3.2, 40, 43.5] }), ...['red', 'orange', 'green'].map(k => tube(k, { r: .66, lip: -.42, to: L(k) - 2.2, posts: [3.6, 7.6, 11.6, 14.4] })), tube('plum', { r: .6, shut: [[.7, L('plum') - 2.3]], posts: [20.2, 35.2] })],
      wrong: 'A rubber ring lies on top of the tower, nowhere near any water.',
      map, props: [
        gate('blue', 6.9, 5.1, 1, 'Blue spiral'), gate('yellow', 6.9, 3.5, 1, 'Yellow spiral'), gate('plum', 6.9, 1.7, 1, 'Dark tube'), gate('red', 3.5, 6.9, 0, 'Red lane'), gate('orange', 4.76, 6.9, 0, 'Orange lane'), gate('green', 6.02, 6.9, 0, 'Green lane'),
        ['railing', 3, 8, { dir: 1, len: 10, rise: -Z, z: Z }], ['railing', 7.93, 6.4, { dir: 1, len: 1.55, z: Z }],
        ['switch', 1.4, 1.3, { sets: F, lasts: 40, grp: 'sw', say: ['The switch is stiff, then gives. Far off, where the dark tube comes out, lights come on.'] }],
        ['ring', 3.2, 3.2, { z: Z }],
        ['lounger', 27, 12.4, { dir: 0 }], ['lounger', 28.6, 12.4, { dir: 0 }], ['wetsign', 8, 25.6], ['ladder', 30, 18, { dir: 1 }],
        ['lounger', 26.6, 6.6, { dir: 0, say: ['A towel on the lounger, dry, where the dark tube ends. Whoever left it never got wet.'] }]
      ],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 10.4, 0, { z: 6.6 }], ['porthole', 'y', 24.4, 0, { z: 5.6 }], ['vent', 'x', 0, 12, { z: 6.8 }]],
      lights: [['shaft', 14.4, 10.4, { p: .62, r: 17, z: 8.2, size: [1.8, 1.8], color: [1, .92, .76] }], ['shaft', 23, 19, { p: 1.0, r: 15, size: [1.8, 1.8] }], ['under', 14, 21.5, { p: 1.1, z: -1.4, color: AQUA }], ['under', 23.4, 16.6, { p: 1.1, z: -1.4, color: AQUA, mode: 'sway' }], ['under', 20.5, 12, { p: .8, z: -.45, color: AQUA }], ['under', 26, 23, { p: 1, z: -1.4, color: AQUA }],
        ['panel', 4.2, 4.2, { p: .20, z: 8.4, r: 10, size: [1.5, 1.5], color: [1, .88, .66] }], ['panel', 6.4, 14.5, { p: .62, z: 8.2, r: 13, size: [1.2, 1.2], color: [1, .92, .78] }], ['panel', 6.4, 23, { p: .7, z: 7, r: 11, mode: 'flicker' }], ['panel', 16.8, 4.2, { p: .55, z: 7.6, r: 11 }],
        ['glow', 1.9, 1.9, { id: 'sw', face: 'y', z: Z + 1.3, p: .35, r: 3, color: [1, .82, .5] }],
        ['panel', 29.4, 8.8, { flag: F, p: 1.0, z: 6 }], ['panel', 26.4, 5.6, { flag: F, p: .8, z: 6 }]],
      items: first ? [['suitcase', 26.6, 9.6], ['almond', 30.6, 12.3]] : [['almond', 26.6, 9.6]],
      start: startAt(tunnels(slots, ds)[0] || ['tunnel', 'y', 14, 0]) };
  }

  // ---- THE FROG. It is shut. A lever opens its mouth for as long as somebody holds it, and the slide goes down its throat and out on a ledge you cannot climb to.
  // Let go and whoever is on the slide bounces off its lips. The ledge has a lever as well: the first one up can let the other in, or not
  const FROG = (() => { const Z = 5, down = [[22.6, 2.6, Z], [21.4, 2.6, 4.95], [19.4, 2.65, 4.55], [17.4, 2.8, 4.25], [15.4, 3.5, 3.95], [13.6, 4.8, 3.52], [11.8, 6, 3.08], [10.2, 6.55, 2.78], [8.7, 6.65, 2.55], [7.4, 6.65, 2.42]];
    return { Z, at: down.length - 1, ride: [...down, [5.8, 6.65, 2.36], [4.4, 7, 2.3], [3.2, 8.2, 2.24], [2.7, 10, 2.12], [2.7, 12, 1.96], [2.75, 13.7, 1.8], [2.95, 15, 1.62], [3.3, 16.3, 1.5]], off: [[8, 7.5, 2.75], [9.3, 9, 2.4], [10.5, 10.4, 1.1], [11.4, 11.5, -.5]], back: [[5.4, 18.3, 1.5], [6.5, 18.3, 1.44], [7.8, 18.3, .9], [9, 18.3, .25], [10, 18.3, -.15], [10.9, 18.3, -.5]] }; })();
  function frog(i, j) {
    const W = 28, Hh = 24, id = `l37~${i},${j}`, O = 'frog:' + id, Z = FROG.Z, P = H.coop.path(FROG.ride), upto = k => P.arc[k * 32], B = H.coop.path(FROG.back);
    const map = rows(W, Hh, (x, y) => {
      if (x >= 22 && y <= 4) return 'T'; if (x >= 1 && x <= 5 && y >= 15 && y <= 19) return 'L'; if (x >= 1 && x <= 7 && y >= 3 && y <= 9) return 'b';
      if (x >= 8 && x <= 20 && y >= 10 && y <= 20) { const d = Math.min(x - 8, y - 10, 20 - x, 20 - y); return !d ? '1' : x <= 12 || d < 2 ? '2' : 'w'; }
    });
    const slots = [['y', 9, 0], ['y', 12, 0], ['y', 15, 0], ['x', 0, 22]], ds = doorsOf(i, j), lever = { hold: O, grace: .12, alone: 20, label: 'Lever', verb: 'Hold' };
    return { id, level: 'LEVEL 37', name: 'THE FROG', theme: 'pool', source: 'level-37', vast: 1, music: 'the-water-holds-memories',
      tweak: { wallH: 8, amb: [.060, .084, .104] }, legend: { T: { t: 'floor', z: Z }, L: { t: 'floor', z: 1.5 } }, ramps: [[24, 5, 26, 14, Z, 0, .25]],
      frog: { x: 4.7, y: 6.65, z: .5, open: O }, stays: ['The mouth is open. Move to let go', 'The mouth is closing'], blocks: [[2.3, 4.2, .5, 6.2, 9.1, 2.9], [3.4, 4.5, 2.2, 7, 8.8, 4.1], [1.6, 4.4, .5, 4.4, 8.9, 2], [6.2, 4.4, .5, 7.4, 5.2, .9], [6.2, 8.1, .5, 7.4, 8.9, .9]],
      tubes: [{ id: 'tongue', path: FROG.ride, col: 'red', from: .7, to: upto(FROG.at) - 1.15, r: .62, lip: .05, posts: [4.2, 8.4, 12.4] }, { id: 'throat', path: FROG.ride, col: 'aqua', from: upto(FROG.at + 3), to: P.len - 1.1, r: .62, shut: [[upto(FROG.at + 3), P.len - 1.1]], posts: [upto(FROG.at + 5)] }, { id: 'back', path: FROG.back, col: 'orange', from: .7, to: B.len - 1.9, r: .64, lip: -.3, flare: 1 }],
      wrong: 'A fibreglass frog the size of a bus shelter. Its eyes are painted on, and they are looking at you.',
      map, props: [
        ['crate', 1.4, 17.8, { label: 'Chest', split: { of: [['battery', 4], ['almond', 4], ['bandage', 2]], wait: 20 }, fail: 'spilt:' + id, say: ['There is enough in here for two people. It would also fit one.'] }],
        ['lever', 13.2, 8.2, { ...lever, say: ['HOLD TO OPEN, says the plate. Under it, smaller: KEEP HOLDING.'] }], ['lever', 4.2, 15.1, { ...lever, say: ['The same lever as the one below. Whoever is down there can see you think about it.'] }],
        ['slidegate', 22.1, 2.1, { dir: 1, col: 'red', down: 1, smooth: 1, ride: FROG.ride, fork: { at: FROG.at, need: O, shut: FROG.off }, verb: 'Slide down', label: 'Slide' }], ['slidegate', 5, 17.8, { dir: 1, col: 'orange', down: 1, smooth: 1, ride: FROG.back, verb: 'Slide down', label: 'Slide down' }],
        ['railing', 22, 3.4, { dir: 1, len: 1.6, z: Z }], ['railing', 22, 4.93, { len: 2, z: Z }], ['railing', 24, 5, { dir: 1, len: 9, rise: -Z, z: Z }], ['railing', 5.93, 15.1, { dir: 1, len: 2.3, z: 1.5 }], ['railing', 1.1, 19.93, { len: 4.8, z: 1.5 }],
        ['lounger', 22.6, 18.4, { dir: 0 }], ['lounger', 24.2, 18.4, { dir: 0 }], ['wetsign', 9, 21.7, { say: ['DO NOT FEED, it says. The rest has been wiped off with a wet sleeve.'] }]
      ],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 7, 0, { z: 5.6 }], ['vent', 'x', 0, 13, { z: 5.4 }]],
      lights: [['shaft', 9.4, 8.6, { p: .72, r: 15, z: 7.8, size: [1.6, 1.6], color: [1, .93, .78] }], ['shaft', 15.5, 15.5, { p: .9, r: 14, size: [1.5, 1.5] }], ['panel', 24, 2.8, { p: .22, z: 7.8, r: 9, size: [1.4, 1.2], color: [1, .88, .66] }], ['panel', 3.4, 17.4, { p: .5, z: 7, r: 10, size: [1.1, 1.1], color: [1, .9, .72] }], ['panel', 22.6, 15.6, { p: .7, z: 6.6, r: 11 }], ['panel', 14.5, 2.4, { p: .5, z: 7, r: 9, mode: 'flicker' }],
        ['under', 10.8, 13.4, { p: .8, z: -.45, color: AQUA }], ['under', 16, 15, { p: 1.1, z: -1.4, color: AQUA, mode: 'sway' }], ['glow', 8.2, 6.65, { face: 'x', z: 2.9, p: .5, r: 5, color: [1, .45, .40], flag: O }]],
      start: startAt(tunnels(slots, ds)[0] || ['tunnel', 'y', 9, 0]) };
  }

  // ---- THE LAZY RIVER. A ring of water round an island, and the water goes round too. Rings for one, a raft for four. A side channel runs out of a dock, too strong to wade: two people paddling get up it, or somebody stops the pump
  function river(i, j) {
    const W = 30, Hh = 22, id = `l37~${i},${j}`, v = 1.5, PUMP = 'pump:' + id;
    const map = rows(W, Hh, (x, y) => {
      if (x >= 19 && x <= 28 && (y === 3 || y === 7)) return '='; if (x >= 19 && x <= 25 && y >= 4 && y <= 6) return '2'; if (x === 26 && y >= 4 && y <= 6) return '1';      // the side channel and its dock
      const inRing = x >= 3 && x <= 18 && y >= 3 && y <= 17, island = x >= 6 && x <= 15 && y >= 6 && y <= 14;
      if (inRing && !island) return '2';
      if ((x === 2 && (y === 8 || y === 9)) || (x === 15 && (y === 9 || y === 10)) || (y === 18 && (x === 9 || x === 10 || x === 11))) return '1';   // steps in and out
    });
    const slots = [['y', 6, 0], ['y', 11, 0], ['x', 0, 5], ['x', 0, 14]], ds = doorsOf(i, j);
    return { id, level: 'LEVEL 37', name: 'THE LAZY RIVER', theme: 'pool', source: 'level-37', vast: 1, tweak: { wallH: 4.6 },
      // each stretch runs on past the bend, so that whatever floats has cleared the island before the water turns it. By the dock it is nearly slack, so there is time to step off
      flows: [[3, 3, 17.4, 6, v, 0, PUMP], [16, 3, 19, 16.4, 0, v, PUMP], [4.6, 15, 19, 18, -v, 0, PUMP], [3, 4.6, 6, 18, 0, -v, PUMP], [19, 4, 24.4, 7, -3.9, 0, PUMP], [24.4, 4, 27, 7, -.45, 0, PUMP]],
      stays: ['The water is still. Move to let go', 'The pump is starting again'],
      rafts: [['raft', 10.5, 16.5, 4], ['ring0', 4.5, 9.2, 1], ['ring1', 13, 4.5, 1], ['ring2', 17.5, 12.5, 1]].map(([id, x, y, seats], k) => { const r = k ? .5 : .86, a = 3 + r, b = 6 - r, c = 16 + r, d = 19 - r, e = 15 + r, f = 18 - r;      // how near its middle may come to a bank: it passes the steps and does not go up them
        return { id, kind: k ? 'ring' : 'raft', ...(k ? { hue: k - 1 } : { heading: Math.PI }), x, y, seats, channel: [[a, a, d, b], [c, a, d, f], [a, e, d, f], [a, a, b, f], [c, 4 + r, 26.8 - r, 7 - r]] }; }),
      wrong: 'The arrows painted on the bottom all point the way the water goes, except one.',
      map, props: [
        ['bench', 20.4, 9, { dir: 0 }],
        ['crate', 12.6, 7, { label: 'Chest', loot: [['battery', 2], ['almond', 2], ['bandage', 2], 'tape'], say: ['Somebody floated this here and could not get it back.'] }], ['lounger', 7.2, 7, { dir: 1 }], ['plant', 9.6, 12, { seed: 4, pot: H.C.white }],
        ['plant', 26.6, 18.6, { seed: 2, pot: H.C.white }], ['wetsign', 1.3, 11.2],
        ['lever', 20.2, 12.4, { hold: PUMP, grace: .3, alone: 24, label: 'Pump', verb: 'Hold', say: ['PUMP. HOLD TO STOP. The whole river leans on the other end of it.'] }],
        ['crate', 27.6, 4.2, { label: 'Crate', loot: [['battery', 3], ['almond', 3], 'tape'], say: ['Stencilled on the lid: RETURN BOAT TO DOCK. There is no boat.'] }], ['lounger', 23, 14, { dir: 0 }], ['lounger', 24.6, 14, { dir: 0 }],
        ...[[10.4, 3.5, 0], [16.5, 10, 1], [12.6, 15.5, 2], [7.4, 15.5, 0], [3.5, 12, 3], [3.5, 6.8, 3]].map(([x, y, dir]) => ['flowarrow', x, y, { dir }])      // which way the water goes. One of them is wrong
      ],
      walls: [...tunnels(slots, ds), ['porthole', 'y', 16.2, 0], ['porthole', 'y', 22.4, 0], ['vent', 'x', 0, 9.5, { z: 3.6 }]],
      lights: [['shaft', 10.6, 10.2, { p: .95, r: 14, color: [1, .9, .7] }], ['under', 4.5, 10, { p: .7, z: -.4, color: AQUA, mode: 'sway' }], ['under', 17.5, 9, { p: .7, z: -.4, color: AQUA }], ['under', 10.5, 4.5, { p: .65, z: -.4, color: AQUA }], ['under', 10, 16.5, { p: .65, z: -.4, color: AQUA }], ['under', 22.5, 5.5, { p: .8, z: -.4, color: [.5, .8, 1] }],
        ['panel', 2, 2, { p: .65 }], ['panel', 22.5, 12.5, { p: .9, size: [1.2, .5] }], ['panel', 26.8, 18, { p: .7, mode: 'flicker' }], ['panel', 27.6, 5.2, { p: .5, color: [1, .86, .62] }]],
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

  const MAKE = { river, slides, drained, tower, frog };
  const prev = H.generate;
  H.generate = id => {
    const m = /^l37~(-?\d{1,6}),(-?\d{1,6})$/.exec(id); if (!m) return prev ? prev(id) : undefined; if (cache[id]) return cache[id]; const i = +m[1], j = +m[2], k = H.kind37(i, j);
    if (k !== 'plain') return cache[id] = MAKE[k](i, j);                       // set pieces are drawn by hand and checked by tools/check.js
    for (let n = 0; n < 400; n++) { let r = null; try { r = plain(i, j, H.str(`${H.seed}/${id}/${n}`)); } catch (e) { if (e !== 0) throw e; } if (!r) continue; const c = H.check(r, { links: false, pixels: false }); if (!c.err.length && !c.warn.length && !H.check(r, { links: false }).err.length) { r.tries = n + 1; return cache[id] = r; } }
    throw Error(`${id}: no room passed the rules`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
