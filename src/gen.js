// Endless Level 0 and Level 1. A room is named by its place on a grid, "l0~3,-2" or "l1~0,4", and is built from that name and the world's seed,
// so the same address is the same room for everyone in that world, every time. Nothing is stored.
// A room is thrown away and drawn again until it passes every rule in rules.js with no warnings.
(function (g) {
  const H = g.HUM, clear = H.forget; let cache = {}; H.seed = 1;
  H.forget = () => { cache = {}; clear(); };
  H.world = seed => { H.seed = seed; H.forget(); };     // every change of world goes through here
  const SIDES = { E: [1, 0, 'W'], W: [-1, 0, 'E'], N: [0, -1, 'S'], S: [0, 1, 'N'] };
  const home = (i, j) => j === -1 && (i === 0 || i === 1) ? (i ? [1, 0] : [1, -1]) : Math.abs(i) >= Math.abs(j) ? [i - Math.sign(i), j] : [i, j - Math.sign(j)];   // the neighbour one step nearer the start. 0,0 gives its north side to the door to Threshold
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const joined = (a, b, salt = 77) => {                          // every room keeps a way home, plus some loops. Asked from either side, same answer
    if (same(home(...a), b) || same(home(...b), a)) return true; if ([a, b].some(q => same(q, [0, 0]))) return false;
    const [p, q] = a[0] + a[1] * 1000 < b[0] + b[1] * 1000 ? [a, b] : [b, a]; return H.hash(p[0] * 7 + q[0], p[1] * 7 + q[1], H.seed ^ salt) < .30;
  };
  H.doorsOf = (i, j, salt) => Object.keys(SIDES).filter(k => joined([i, j], [i + SIDES[k][0], j + SIDES[k][1]], salt));
  const falls = (i, j) => Math.abs(i) + Math.abs(j) > 1 && H.doorsOf(i, j).length < 4 && H.hash(i, j, H.seed ^ 31) < .22;   // places where the wall gives way to Level 1

  // one wrong thing each. f(ctx) adds it and returns the sentence for `wrong`
  const WRONG = [
    c => { const [x, y] = c.spot(1, 1); c.props.push(['chair', x, y, { dir: 2, say: ['The chair faces the wall. The paper in front of it has been breathed on for years.'] }]); return 'A chair facing the wall.'; },
    c => { const n = 3 + c.int(2), [x, y] = c.spot(n, 1); for (let i = 0; i < n; i++) c.props.push(['phone', x + i, y, { dir: 0, ...(i === 1 ? { say: ['All of them are off the hook. The same voice is counting on each, one number apart.'] } : {}) }]); return 'A row of telephones.'; },
    c => { const [x, y] = c.spot(1, 1); c.props.push(['tv', x, y, { dir: 0, grp: 'tv', say: ['Static. If you stand where the light falls, it stops.'] }]); c.lights.push(['glow', x + .5, y + 1.1, { id: 'tv', face: 'y', z: .9, p: .8, r: 5, mode: 'flicker', color: [.7, .85, 1] }]); return 'A television, on, with nowhere to sit.'; },
    c => { const [x, y] = c.spot(2, 2); c.props.push(['sofa', x, y, { dir: 0 }], ['plant', x + 1.9, y, { dead: 1, seed: c.int(9) }]); c.wall('clock', .7, { say: ['Both hands point at the door you came in by.'] }); return 'The clock has been hung for someone much shorter.'; },
    c => { const [x, y] = c.spot(3, 1); for (let i = 0; i < 3; i++) c.props.push(['lamp', x + i * 1.1, y, { grp: 'lamp' + i }]), c.lights.push(['bulb', x + i * 1.1 + .46, y + .46, { id: 'lamp' + i, p: .6, color: [1, .74, .42] }]); c.wall('picture', 1.4, { w: 1.4, h: 1, z: 1.6, seed: c.int(9), say: ['A painting of a field. Somebody small is standing in it. They were not there when you started looking.'] }); return 'Three identical lamps, side by side.'; },
    c => { c.wall('door', 1.6, { say: ['It opens. Behind it is wallpaper, and the wallpaper is warm.'], label: 'Door' }); return 'A door with wall behind it.'; },
    c => { const [x, y] = c.spot(2, 1); c.props.push(['bench', x, y, { say: ['A bus stop bench. There is a ticket on it for today.'] }], ['bin', x + 2, y]); return 'A bench, as if something stops here.'; }
  ];
  const NAMES = ['SAME AGAIN', 'ANOTHER ROOM', 'YELLOW ROOM', 'THE LONG WAY', 'NOT THIS ONE', 'STILL HERE', 'BEHIND THE WALL', 'QUIET CORNER', 'THE WAITING ROOM', 'ONE MORE DOOR', 'FURTHER IN', 'DRY CARPET', 'DAMP CARPET', 'LOUD LIGHTS', 'A ROOM FOR NOBODY', 'WIDE EMPTY', 'TWO CORNERS LEFT', 'THE HUM'];

  // what both builders use: a grid of tiles, walls to hang things on, clear floor to stand things on. `taken` is floor already spoken for
  function kit(R, w, h) {
    const int = n => Math.floor(R() * n), pick = a => a[int(a.length)], M = Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => !x || !y || x === w - 1 || y === h - 1 ? '#' : '.')), walls = [], taken = [];
    const set = (x, y, c) => { if (x > 0 && y > 0 && x < w - 1 && y < h - 1) M[y][x] = c; }, open = (x, y) => M[y] && M[y][x] === '.';
    // places along the far walls where something can hang, longest clear run first come
    const free = (f, t, n) => { for (let q = 0; q < n; q++) { const [wx, wy, fx, fy] = f === 'y' ? [t.x + q, t.y, t.x + q, t.y + 1] : [t.x, t.y - q, t.x + 1, t.y - q]; if (!M[wy] || M[wy][wx] !== '#' || !open(fx, fy) || !(f === 'y' ? open(fx, fy + 1) : open(fx + 1, fy)) || walls.some(v => v.cells.some(c => c[0] === wx && c[1] === wy))) return false; } return true; };
    const wall = (name, wd, o) => { const n = Math.ceil(wd), big = ['door', 'steel', 'glitch', 'tunnel'].includes(name), c = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (const f of ['x', 'y']) if (free(f, { x, y }, n)) c.push([f, x, y]); if (!c.length) return false; const [f, x, y] = pick(c), cells = Array.from({ length: n }, (_, q) => f === 'y' ? [x + q, y] : [x, y - q]); walls.push({ cells, d: [name, f, x, y, o] }); if (big) for (const [a, b] of cells) for (let q = 1; q < 3; q++) taken.push(f === 'y' ? [a, b + q] : [a + q, b]); return true; };
    const spot = (a, b) => { const c = []; for (let y = 1; y < h - b; y++) for (let x = 1; x < w - a; x++) { let ok = true; for (let q = 0; q < b && ok; q++) for (let p = 0; p < a && ok; p++) ok = open(x + p, y + q) && !taken.some(t => t[0] === x + p && t[1] === y + q); if (ok) c.push([x, y, M[y - 1][x] === '#' ? 5 : M[y][x - 1] === '#' ? 2 : .3]); } if (!c.length) throw 0; let v = R() * c.reduce((s, q) => s + q[2], 0); const q = c.find(q => (v -= q[2]) < 0) || c[0]; for (let y = -1; y <= b; y++) for (let x = -1; x <= a; x++) taken.push([q[0] + x, q[1] + y]); return [q[0] + .05, q[1] + .08]; };
    return { int, pick, M, walls, taken, set, open, wall, spot };
  }

  function build(i, j, seed) {
    const R = H.rng(seed), w = 14 + Math.floor(R() * 6), h = Math.min(34 - w, 13 + Math.floor(R() * 5)), doors = H.doorsOf(i, j), { int, pick, M, walls, taken, set, open, wall, spot } = kit(R, w, h), props = [], lights = [];
    // break up the rectangle: a notch, then one or two ways of dividing what is left
    if (R() < .5) { const a = 4 + int(3), b = 4 + int(3); if (R() < .5) { for (let y = h - b; y < h; y++) for (let x = w - a; x < w; x++) M[y][x] = x === w - a || y === h - b ? '#' : ' '; } else for (let y = 0; y < b; y++) for (let x = w - a; x < w; x++) M[y][x] = x === w - a || y === b - 1 ? '#' : ' '; }
    const feat = pick(['pillars', 'spur', 'arches', 'half', 'grid', 'both']);
    if (feat === 'pillars' || feat === 'both') { const sx = 4 + int(2), sy = 4 + int(2); for (let y = 3 + int(2); y < h - 2; y += sy) for (let x = 3 + int(2); x < w - 2; x += sx) if (open(x, y)) set(x, y, 'o'); }
    if (feat === 'grid') for (let x = 4; x < w - 3; x += 4) for (let y = 4; y < h - 3; y += 4) if (open(x, y) && R() < .7) set(x, y, 'O');
    if (feat === 'spur' || feat === 'both') for (let k = 0; k < 1 + int(2); k++) { const x = 5 + int(w - 9), len = 3 + int(4), up = R() < .6; for (let q = 1; q <= len; q++) if (open(x, up ? q : h - 1 - q)) set(x, up ? q : h - 1 - q, '#'); }
    if (feat === 'half') { const y = 4 + int(h - 8), a = 2 + int(3); for (let x = a; x < w - 3; x++) if (open(x, y) && (x - a) % 6 < 4) set(x, y, '='); }
    if (feat === 'arches') { const y = 5 + int(Math.max(1, h - 9)); let x = 1; while (x + 5 <= w - 1) { if ([0, 1, 2, 3, 4].every(q => open(x + q, y))) { props.push(['arch', x, y, { len: 5 }]); for (let q = 0; q < 5; q++) taken.push([x + q, y]); } x += 5; } }
    for (const k of doors) if (!wall('door', 1.6, { id: k, to: `l0~${i + SIDES[k][0]},${j + SIDES[k][1]}`, at: SIDES[k][2] })) return null;
    if (!i && !j && !wall('door', 1.6, { id: 'H', label: 'Door you came in by', ramp: H.C.wood, to: 'l0-threshold', at: 'C' })) return null;
    if (falls(i, j)) { if (!wall('glitch', 2, { w: 2, grp: 'bad', to: 'l1-bay', at: 'fall', oneway: 1, say: ['The pattern is crawling, very slowly, upward. You lean on it, and there is nothing to lean on.'] })) return null; const q = walls[walls.length - 1].d; lights.push(['glow', q[1] === 'y' ? q[2] + 1 : 1.2 + q[2], q[1] === 'y' ? q[3] + 1.2 : q[3], { id: 'bad', face: q[1], mode: 'dying', p: .8, color: [.75, 1, .85], size: [.6, .1] }]); }
    const wrong = pick(WRONG)({ spot, wall, int, props, lights });
    for (let k = 1 + int(3); k > 0; k--) { const [x, y] = spot(1, 1); props.push(pick([['box', x, y, { stack: 1 + int(3) }], ['box', x, y], ['cabinet', x, y, { dir: 0 }], ['plant', x, y, { dead: 1, seed: int(9) }], ['wetsign', x, y], ['bin', x, y]])); }
    while (props.length < 2) { const [x, y] = spot(1, 1); props.push(['box', x, y]); }
    for (let k = 2 + int(3); k > 0; k--) wall(pick(['outlet', 'vent', 'outlet']), 1, {});
    // light, off the grid. The last one or two misbehave
    const n = Math.max(3, Math.round(w * h / 42)), ps = []; for (let t = 0; t < 200 && ps.length < n; t++) { const x = 2 + R() * (w - 4), y = 2 + R() * (h - 4); if (open(Math.floor(x), Math.floor(y)) && ps.every(p => Math.hypot(p[0] - x, p[1] - y) > 3.6)) ps.push([x, y]); }
    ps.forEach(([x, y], k) => lights.push(['panel', Math.round(x * 10) / 10, Math.round(y * 10) / 10, { turn: R() < .3 ? 1 : 0, p: .85 + R() * .4, ...(k === 0 ? { mode: pick(['flicker', 'dying']) } : {}) }]));
    const items = []; if (R() < .45) { const [x, y] = spot(1, 1); items.push([pick(['almond', 'almond', 'note0', 'battery', 'cloth', 'beans', 'tape']), Math.round((x + .4) * 10) / 10, Math.round((y + .4) * 10) / 10]); }
    const d = walls[0].d, start = d[1] === 'y' ? { x: d[2] + .8, y: d[3] + 1.6, dir: 7 } : { x: d[2] + 1.6, y: d[3] + .2, dir: 1 };
    return { id: `l0~${i},${j}`, level: 'LEVEL 0', name: pick(NAMES), theme: 'lobby', source: 'level-0', wrong, map: M.map(r => r.join('')), props, walls: walls.map(v => v.d), lights, items, start };
  }

  // ---- Level 1: the warehouse. Bigger, barer, and one end of it is usually dark. That is where the crates are
  const WRONG1 = [
    c => { const [x, y] = c.spot(1, 1); c.props.push(['crate', x, y, { say: ['Addressed to the next room along. You have just come from there, and it was empty.'] }]); return 'One crate, addressed to the next room.'; },
    c => { const n = 3 + c.int(2), [x, y] = c.spot(n, 1); for (let i = 0; i < n; i++) c.props.push(['drum', x + i, y, { paint: i === n - 1 ? 'amber' : 'grey', ...(i === n - 1 ? { say: ['The others are cold. This one is breathing warm, and it is not a fire in there.'] } : {}) }]); return 'A row of drums, and one of them is warm.'; },
    c => { const [x, y] = c.spot(1, 1); c.props.push(['phone', x, y, { dir: 0, say: ['Somebody is reading out the sizes of rooms. They stop at this one, and wait.'] }]); return 'A telephone, bolted to nothing.'; },
    c => { const [x, y] = c.spot(2, 1); c.props.push(['bench', x, y, { say: ['Scratched into the seat, small and neat: do not run. Under it, deeper: do not turn round.'] }]); return 'A bench with two pieces of advice.'; },
    c => { const [x, y] = c.spot(1, 1); c.props.push(['chair', x, y, { dir: 2, ramp: H.C.green, say: ['Somebody sat here facing the wall until the lights came back. There is a tally of how many times.'] }]); return 'A chair and a tally on the wall in front of it.'; },
    c => { const [x, y] = c.spot(3, 1); c.props.push(['racking', x, y, { len: 3, bare: .9, seed: c.int(9), say: ['One tin on forty feet of shelf. It has been turned so the label faces you.'] }]); return 'Empty shelves with one thing on them.'; },
    c => { c.wall('clock', .7, { say: ['It stops when the lights do. It has lost a lot of time.'] }) || c.fail(); return 'A clock that only runs when the lights are on.'; }
  ];
  const NAMES1 = ['BAY SEVEN', 'COLD HALL', 'NO DELIVERIES', 'THE FAR END', 'STANDING WATER', 'OVERFLOW', 'LOADING', 'UNLIT STORE', 'WET CONCRETE', 'NOBODY ON SHIFT', 'GOODS INWARD', 'THE LONG BAY', 'RETURNS', 'HOLD FOR COLLECTION', 'LIGHTS OUT', 'BETWEEN SHIFTS', 'LOW CEILING', 'SAME BAY'], SALT1 = 1077;
  const sinks = (i, j) => Math.abs(i) + Math.abs(j) > 1 && H.doorsOf(i, j, SALT1).length < 4 && H.hash(i, j, H.seed ^ 1031) < .16;   // places with a way down to Level 2
  function build1(i, j, seed) {
    const R = H.rng(seed), w = 17 + Math.floor(R() * 5), h = Math.min(35 - w, 13 + Math.floor(R() * 4)), doors = H.doorsOf(i, j, SALT1), K = kit(R, w, h), { int, pick, M, walls, taken, set, open, wall, spot } = K, props = [], lights = [];
    if (R() < .35) { const a = 5 + int(3), b = 4 + int(3); for (let y = h - b; y < h; y++) for (let x = w - a; x < w; x++) M[y][x] = x === w - a || y === h - b ? '#' : ' '; }
    const sx = 5 + int(3), sy = 4 + int(2), x0 = 3 + int(3), y0 = 3 + int(2); for (let y = y0; y < h - 2; y += sy) for (let x = x0; x < w - 2; x += sx) if (open(x, y) && R() < .9) set(x, y, 'O');
    if (R() < .4) { const x = 6 + int(w - 11), len = 3 + int(3); for (let q = 1; q <= len; q++) if (open(x, q)) set(x, q, '#'); }
    for (const k of doors) if (!wall('steel', 1.6, { id: k, ramp: H.C[pick(['steel', 'steel', 'blue', 'grey'])], to: `l1~${i + SIDES[k][0]},${j + SIDES[k][1]}`, at: SIDES[k][2] })) return null;
    if (!i && !j && !wall('steel', 1.6, { id: 'H', label: 'Door to the habitable zone', ramp: H.C.amber, to: 'l1-bay', at: 'D' })) return null;
    if (sinks(i, j) && !wall('steel', 1.6, { id: 'Z', label: 'Hot door', ramp: H.C.red, to: 'l2-boiler', at: 'A', oneway: 1, say: ['The handle is hot. There is a stair behind it, going down, and it shuts after you like something swallowing.'] })) return null;
    const wrong = pick(WRONG1)({ spot, wall, int, props, lights, fail() { throw 0; } });
    // light hangs over one side. n is which way the dark lies
    const a = R() * Math.PI * 2, n = [Math.cos(a), Math.sin(a)], side = (x, y) => (x - w / 2) / w * n[0] + (y - h / 2) / h * n[1], cut = R() * .16 - .12, ps = []; for (let t = 0; t < 240 && ps.length < Math.round(w * h / 60); t++) { const x = 2.5 + R() * (w - 5), y = 2 + R() * (h - 4); if (open(Math.floor(x), Math.floor(y)) && side(x, y) < cut && ps.every(p => Math.hypot(p[0] - x, p[1] - y) > 3.8)) ps.push([x, y]); }
    ps.forEach(([x, y], k) => lights.push(['strip', Math.round(x * 10) / 10, Math.round(y * 10) / 10, { turn: R() < .4 ? 1 : 0, r: 7.6, p: .95 + R() * .4, ...(k === 0 ? { mode: pick(['flicker', 'dying']) } : {}) }]));
    // goods: a couple of crates worth walking into the dark for, and what was left lying about
    const deep = []; for (let k = 0; k < 14; k++) { const n0 = taken.length; let p; try { p = spot(1, 1); } catch (e) { break; } taken.length = n0; deep.push(p); } deep.sort((p, q) => side(...q) - side(...p));
    for (let k = 0; k < 2 + int(2) && k < deep.length; k++) { const [x, y] = deep[k]; if (taken.some(t => t[0] === Math.floor(x) && t[1] === Math.floor(y))) continue; props.push(['crate', x, y, { s: R() < .5 ? .86 : undefined, stack: R() < .3 ? 2 : undefined }]); for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) taken.push([Math.floor(x) + u, Math.floor(y) + v]); }
    for (let k = 2 + int(3); k > 0; k--) { const [x, y] = spot(1, 1); props.push(pick([['drum', x, y, { paint: pick(['amber', 'grey', 'blue']) }], ['pallet', x, y], ['pallet', x, y], ['wetsign', x, y], ['toolbox', x, y], ['box', x, y, { stack: 1 + int(2) }]])); }
    if (R() < .6) wall('pipes', 4, { w: 4, n: 2, z: 2.7, seed: int(9) }); for (let k = 1 + int(3); k > 0; k--) wall(pick(['vent', 'outlet']), 1, {});
    const items = []; if (R() < .5) { const [x, y] = spot(1, 1); items.push([pick(['almond', 'battery', 'battery', 'bandage', 'beans', 'plank', 'wire']), Math.round((x + .4) * 10) / 10, Math.round((y + .4) * 10) / 10]); }
    const d = walls[0].d, start = d[1] === 'y' ? { x: d[2] + .8, y: d[3] + 1.6, dir: 7 } : { x: d[2] + 1.6, y: d[3] + .2, dir: 1 };
    return { id: `l1~${i},${j}`, level: 'LEVEL 1', name: pick(NAMES1), theme: 'bay', source: 'level-1', wrong, map: M.map(r => r.join('')), props, walls: walls.map(v => v.d), lights, items, start };
  }

  H.kit = kit;                                         // the poolrooms (gen37.js) build with the same kit
  const MAKE = { l0: build, l1: build1 };
  H.generate = id => {
    const m = /^(l[01])~(-?\d{1,6}),(-?\d{1,6})$/.exec(id); if (!m) return undefined; if (cache[id]) return cache[id]; const i = +m[2], j = +m[3];
    for (let k = 0; k < 400; k++) { let r = null; try { r = MAKE[m[1]](i, j, H.str(`${H.seed}/${id}/${k}`)); } catch (e) { if (e !== 0) throw e; } if (!r) continue; const c = H.check(r, { links: false, pixels: false }); if (!c.err.length && !c.warn.length && !H.check(r, { links: false }).err.length) { r.tries = k + 1; return cache[id] = r; } }
    throw Error(`${id}: no room passed the rules`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
