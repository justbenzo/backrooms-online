// The opening, as a game five children play: what happens on the island, 60 times a second. No page and no pictures (src/toys.js draws it), so Node can test it.
// Before the click they play. After it, whoever does the letterbox finishes that first. Once the post has landed the same children take the same blocks, from wherever everything is, and spell the credit.
// Every game is a generator that moves its children a step each time it is asked: "go there", "kick that", one after the other, in plain order.
(function (g) {
  const H = g.HUM = g.HUM || {}, DT = 1 / 60, PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, hyp = Math.hypot, ease = u => u * u * (3 - 2 * u);
  const W = 17, D = 15, WORD = 'AGAMEBYBENZO', SIZE = [...WORD].map((c, i) => i < 7 ? .86 : 1.3), Z = 10, O = 11, N = WORD.length;
  const SLOT = [...[3.5, 5.4, 6.35, 7.3, 8.25, 10.15, 11.1].map(x => [x, 5.9]), ...[0, 1, 2, 3, 4].map(i => [4.6 + i * 1.5, 10.1])];
  const SEAT = { x: 11.1, y: 3.16, len: 1.86, top: 2.46, far: .62 }, FRONT = SEAT.x + .31, ARC = 24;      // ARC: places along the swing's arc. The seat and whoever is on it step through them together
  H.swingAngle = f => (f / (ARC - 1) * 2 - 1) * SEAT.far;
  const SOLID = [[10.0, 1.6, 14.4, 4.75, 'swing'], [2.8, 1, 5.3, 2.1], [1, 11.9, 2.2, 13.1], [11.8, 12.4, 15.2, 13.4]];      // swing set and the room it needs, bench, letterbox, fence
  const LAND = 6.2, MAIL = 1, BOX = [1.92, 13.52];      // MAIL: one of them empties the letterbox, and what was in it ends up along the top of the walls. 0 leaves that out. BOX: where you stand to reach in. LAND: seconds until the last sheet lies still
  const LANES = [[1, 0], [Math.SQRT1_2, -Math.SQRT1_2], [-Math.SQRT1_2, Math.SQRT1_2], [0, 1]];      // the ways to run with the plane: those you can see a face from
  const PARTY = [[4.45, 4.0], [8.1, 4.0], [2.5, 8.5], [13.9, 9.9], [14.7, 6.4], [6.2, 3.5], [2.6, 10.5]];      // where to cheer: from none of these does a child, or a child in the air, cover a letter
  const WALK = 1.45, RUN = 3.5, FEET = { walk: 8, run: 5.4, carry: 8, hug: 8, push: 8, fly: 5 };
  H.isle = () => ({
    id: 'opening-isle', level: '', name: '', theme: 'lawn', map: ['#####_#_#_#######', ...Array.from({ length: D - 2 }, (_, y) => ([2, 3, 5, 6].includes(y) ? '_' : '#') + '.'.repeat(W - 2) + '_'), '_'.repeat(W)], hills: [[12.2, 3.4, 4, 2.6, .22], [3.4, 11, 3, 2.4, .16]],
    props: [['lintel', 0, 3, { axis: 'y', len: 2 }], ['lintel', 0, 6, { axis: 'y', len: 2 }], ['lintel', 5, 0, { len: 1 }], ['lintel', 7, 0, { len: 1 }], ['lintel', 9, 0, { len: 1 }], ['swing', 10.2, 2.2, { out: .001, bare: 1, wide: .12 }], ['bench', 3, 1.2, { ramp: H.C.card }], ['postbox', 1.4, 12.2, {}], ['fence', 12, 12.6, { len: 3 }]],
    lights: [['sun', -1, .42, { p: 1.05, high: .62 }]], start: { x: 8, y: 7, dir: 0 }
  });

  // ---- turning things. A block's way up is a quaternion [x, y, z, w]
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const about = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; }, ID = [0, 0, 0, 1];
  const axes = ([x, y, z, w]) => [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)];
  const slerp = (a, b, u) => { let d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1; d = Math.min(1, Math.abs(d)); const t = Math.acos(d), k = Math.sin(t), p = k < 1e-4 ? 1 - u : Math.sin((1 - u) * t) / k, q = (k < 1e-4 ? u : Math.sin(u * t) / k) * s, o = a.map((v, i) => v * p + b[i] * q), l = hyp(...o); return o.map(v => v / l); };
  const tall = (Q, r) => r * (Math.abs(Q[2]) + Math.abs(Q[5]) + Math.abs(Q[8]));                                                           // how high the middle is when a corner or an edge touches the ground
  const flat = q => { const A = axes(q), z = [A[2], A[5], A[8]], k = z.reduce((m, v, i) => Math.abs(v) > Math.abs(z[m]) ? i : m, 0), s = Math.sign(z[k]), v = [A[k * 3] * s, A[k * 3 + 1] * s, A[k * 3 + 2] * s], l = hyp(v[0], v[1]); return l < 1e-4 ? q : mul(about(v[1] / l, -v[0] / l, 0, Math.acos(clamp(v[2], -1, 1))), q); };      // the nearest way up that lies flat
  const compass = (dx, dy) => (Math.round(Math.atan2(dx - dy, dx + dy) / (PI / 4)) + 8) % 8;

  function Play(ground = () => 0, seed = 7, from = null) {
    let rs = seed >>> 0; const rnd = () => { rs = (rs + 0x6D2B79F5) >>> 0; let t = rs; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, any = (a, b) => a + rnd() * (b - a), one = l => l[Math.floor(rnd() * l.length)];
    const some = () => mul(about(0, 0, 1, any(-.6, .6)), one([ID, about(1, 0, 0, PI / 2), about(0, 1, 0, PI / 2), about(0, 1, 0, -PI / 2), about(1, 0, 0, PI), about(0, 0, 1, PI / 2)]));
    const S = from || {
      t: 0, w: W, h: D, told: null, done: null,
      kids: [[FRONT, 5.2], [4.2, 7.0], [6.2, 8.9], [8.0, 5.6], [4.7, 12.5]].map(([x, y], i) => ({ i, x, y, z: 0, dir: i, a: 0, k: 'idle', f: 0, step: i * 1.7, held: -1, grip: null })),
      blocks: [[2.6, 4.4], [5.2, 7.5], [6.8, 3.7], [8.9, 7.3], [8.8, 4.2], [12.5, 6.5], [13.6, 7.9], [2.7, 8.4], [6.3, 12.4], [7.4, 8.0], [10.5, 8.1], [13.0, 10.5]].map(([x, y], i) => ({ i, x, y, z: 0, r: SIZE[i] / 2, q: some(), mv: null, by: -1, set: 0 })),
      swing: { A: .9, ph: 0, who: -1 }, plane: { x: 5, y: 9, z: 3.4, a: -.6, w: 0, bank: 0, tip: 0, v: 2.4, curl: 0, n: 0, pow: .46, way: 1, mode: 'air', at: null }, mail: null, falls: 0, ev: []
    };
    const K = S.kids, B = S.blocks, SW = S.swing, P = S.plane; let pace = 1, games = []; if (!from) for (const b of B) b.z = ground(b.x, b.y) + b.r;
    const say = (k, v, x) => { if (S.ev.length < 12) S.ev.push([k, clamp(v), x]); };

    // ---- where there is room
    const still = b => !b.mv && b.by < 0 || b.set, inside = (x, y, m, skip) => SOLID.some(r => r[4] !== skip && x > r[0] - m && y > r[1] - m && x < r[2] + m && y < r[3] + m);
    const room = (x, y, r, not) => !(P.at && hyp(x - P.at[0], y - P.at[1]) < r + .7) && x > 1.25 + r && y > 1.25 + r && x < W - 1.25 - r && y < D - 1.25 - r && !inside(x, y, r + .15) && B.every(b => b.i === not || hyp((b.mv ? b.mv.x1 : b.x) - x, (b.mv ? b.mv.y1 : b.y) - y) > (b.r + r) * 1.2 + .12);
    const range = (i, x, y) => i === undefined || hyp(x - SLOT[i][0], y - SLOT[i][1]) < (SIZE[i] > 1 ? 3.1 : 3.9);      // no block strays so far from its place in the credit that nobody could get it there in time
    const CELL = .5, GW = W / CELL, GD = Math.ceil(D / CELL), shut = new Uint8Array(GW * GD), cost = new Float32Array(GW * GD), back = new Int16Array(GW * GD);
    const bad = (x, y, o) => P.at && !o.toy && hyp(x - P.at[0], y - P.at[1]) < .6 || x < 1.2 || y < 1.2 || x > W - 1.2 || y > D - 1.2 || inside(x, y, .2, o.skip) || o.round && B.some(b => Math.max(Math.abs(b.x - x), Math.abs(b.y - y)) < b.r + .27) || B.some(b => b.i !== o.but && b.by !== o.me && (!b.mv || b.mv.low) && b.z - ground(b.x, b.y) < 1.3 && hyp(b.x - x, b.y - y) < b.r * 1.12 + .26);
    const clear = (a, b, c, d, o) => { const n = Math.ceil(hyp(c - a, d - b) / .18); for (let i = 1; i < n; i++) if (bad(mix(a, c, i / n), mix(b, d, i / n), o)) return false; return true; };
    const route = (x, y, tx, ty, o) => {
      if (clear(x, y, tx, ty, o)) return [[tx, ty]]; const id = (a, b) => clamp(Math.floor(a / CELL), 0, GW - 1) + clamp(Math.floor(b / CELL), 0, GD - 1) * GW, s = id(x, y), e = id(tx, ty); cost.fill(1e9); for (let i = 0; i < shut.length; i++) shut[i] = bad((i % GW + .5) * CELL, (Math.floor(i / GW) + .5) * CELL, o) ? 1 : 0; shut[e] = 0; cost[s] = 0; back[s] = -1;
      let edge = [s]; while (edge.length && cost[e] > 1e8) { const next = []; for (const c of edge) { const cx = c % GW, cy = (c - cx) / GW; for (let k = 0; k < 8; k++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][k], dy = [0, 0, 1, -1, 1, -1, 1, -1][k], nx = cx + dx, ny = cy + dy, n = nx + ny * GW, w = cost[c] + (k > 3 ? 1.414 : 1); if (nx < 0 || ny < 0 || nx >= GW || ny >= GD || shut[n] || k > 3 && (shut[cx + dx + cy * GW] || shut[cx + ny * GW]) || w >= cost[n] - 1e-3) continue; cost[n] = w; back[n] = c; next.push(n); } } edge = next; }
      if (cost[e] > 1e8) return null; const p = [[tx, ty]]; for (let c = back[e]; c >= 0 && c !== s; c = back[c]) p.push([(c % GW + .5) * CELL, (Math.floor(c / GW) + .5) * CELL]); p.reverse(); let i = 0, a = x, b = y; const q = []; while (i < p.length) { let j = p.length - 1; while (j > i && !clear(a, b, p[j][0], p[j][1], o)) j--; q.push(p[j]); [a, b] = p[j]; i = j + 1; } return q;
    };

    // ---- what a child can do
    const face = (k, dx, dy) => { const a = Math.atan2(dx - dy, dx + dy), d = Math.atan2(Math.sin(a - k.dir * PI / 4), Math.cos(a - k.dir * PI / 4)); if (Math.abs(d) > .52) k.dir = compass(dx, dy); k.a = Math.atan2(dy, dx); }, turn = (k, dx, dy) => { k.dir = compass(dx, dy); k.a = Math.atan2(dy, dx); };
    const down = k => { const g = ground(k.x, k.y), up = k.z - g; k.z = up > .02 ? Math.max(g, k.z - (2 + up * 3) * DT) : g; return up > .12 && k.held < 0 && !k.toy; };      // a hop cut short still has to come down
    const stand = k => { if (down(k)) { k.k = 'jump'; k.f = 3; return; } k.k = k.held < 0 && !k.toy ? 'idle' : k.grip === 'up' ? 'hold' : 'hug'; k.f = k.k === 'hug' ? 0 : Math.floor(S.t * 2.6 + k.i * 1.3) % (k.k === 'hold' ? 2 : 4); };
    const stride = (k, gait, v) => { k.step += v * DT * FEET[gait]; k.k = gait; k.f = Math.floor(k.step) % 8; down(k); };
    function* wait(k, s) { for (let t = 0; t < s; t += DT) { stand(k); yield; } }
    function* act(k, pose, frames, then = {}) { for (const [f, s] of frames) { if (then[f]) then[f](); for (let t = 0; t < s / Math.sqrt(pace); t += DT) { down(k); k.k = pose; k.f = f; yield; } } }
    function* go(k, tx, ty, o = {}) {
      let p = null, again = 0, late = 0, most = o.most || 7, lost = 0, mark = [k.x, k.y, 0], push = 0; o = { ...o, me: k.i }; if (inside(k.x, k.y, .2)) o.skip = 'swing';
      for (; ;) {
        const left = hyp(tx - k.x, ty - k.y), fast = o.run || o.post && S.hurry, v = (fast ? RUN : WALK) * (k.held >= 0 || k.toy ? .82 : 1) * pace; if (left <= Math.max(o.near || 0, v * DT)) { if (!o.near) { k.x = tx; k.y = ty; } return true; } if ((late += DT) > most) return false;
        if (!p || (again -= DT) < 0) { p = route(k.x, k.y, tx, ty, o); again = .4; if (p) lost = 0; else if (o.round || ++lost < 2) { stand(k); again = .15; yield; continue; } else p = [[tx, ty]]; }      // boxed in: straight there, and step round things
        if ((mark[2] += DT) > .3) { push = hyp(k.x - mark[0], k.y - mark[1]) < v * .1 ? .5 : 0; mark = [k.x, k.y, 0]; } push -= DT;                      // two who are stuck on each other stop being polite
        while (p.length > 1 && hyp(p[0][0] - k.x, p[0][1] - k.y) < .12) p.shift(); let dx = p[0][0] - k.x, dy = p[0][1] - k.y, l = hyp(dx, dy) || 1; dx /= l; dy /= l; let sx = 0, sy = 0;
        for (const q of K) if (q !== k && SW.who !== q.i && push <= 0) { const ex = k.x - q.x, ey = k.y - q.y, e = hyp(ex, ey); if (e < .95 && e > 1e-3) { const w = (.95 - e) * 2.4, side = dx * ey - dy * ex >= 0 ? 1 : -1; sx += ex / e * w * .8 - dy * side * w; sy += ey / e * w * .8 + dx * side * w; } }
        let mx = dx + sx, my = dy + sy; const ml = hyp(mx, my) || 1, sp = Math.min(v, l / DT); mx = mx / ml * sp * DT; my = my / ml * sp * DT; if (bad(k.x + mx, k.y + my, o) && !bad(k.x, k.y, o)) { mx = dx * sp * DT; my = dy * sp * DT; }
        k.x += mx; k.y += my; face(k, mx, my); stride(k, k.held >= 0 || k.toy ? k.grip === 'up' ? 'carry' : 'hug' : fast ? 'run' : 'walk', v); yield;
      }
    }
    const grip = k => { const b = B[k.held], c = Math.cos(k.a), s = Math.sin(k.a), [f, z] = k.grip === 'up' ? [0, 1.60 + b.r] : k.grip === 'high' ? [.30, 1.35 + b.r] : k.grip === 'hug' ? [b.r + .16, .62 + b.r * .5] : [b.r + .30, b.r]; return [k.x + c * f, k.y + s * f, k.z + z]; };
    const take = (k, b, g = 'low') => { k.held = b.i; k.grip = g; b.by = k.i; b.mv = null; b.set = 0; }, drop = k => { const b = B[k.held]; k.held = -1; k.grip = null; b.by = -1; return b; };
    // throw, kick or let go of a block: an arc, some spin on the way, and it lands the way up it is told to
    const fly = (b, x, y, T, h, q, o = {}) => { const dx = x - b.x, dy = y - b.y, l = hyp(dx, dy) || 1; b.mv = { t: 0, T: T / Math.sqrt(pace), x0: b.x, y0: b.y, z0: b.z, x1: x, y1: y, z1: o.to, h, q0: b.q, q1: q, ax: [-dy / l, dx / l], turns: o.turns || 0, hops: o.hops ?? 2, low: o.low || 0, hit: 0 }; b.by = o.by ?? -1; };
    // the lowest arc from here to there that goes over everything lying in between. Bounces less if the last bit is crowded
    const over = (b, x, y, T, h, o) => {
      const all = B.filter(q => q !== b && (q.by < 0 || q.mv)).map(q => [q.mv ? q.mv.x1 : q.x, q.mv ? q.mv.y1 : q.y, q.mv ? ground(q.mv.x1, q.mv.y1) + q.r : q.z, (q.r + b.r) * .82]), end = ground(x, y) + b.r;
      for (const hops of [...new Set([o.hops ?? 2, 0])]) for (let k = h; k < Math.max(h, 2.9) + .01; k += .25) {
        const part = [1, .80, .70][hops]; let ok = true; for (let i = 1; i < 16 && ok; i++) { const u = i / 16, f = clamp(u / part), a = hops ? f < 1 ? f * .88 : .88 + .12 * Math.sqrt((u - part) / (1 - part)) : f, px = mix(b.x, x, a), py = mix(b.y, y, a), pz = f < 1 ? mix(b.z, end, f) + 4 * k * f * (1 - f) : end; ok = all.every(q => hyp(q[0] - px, q[1] - py) > q[3] || Math.abs(q[2] - pz) > q[3]); }
        if (ok) return [T * Math.max(1, Math.sqrt(k / h) * .86), k, { ...o, hops }];
      } return [T, h, o];
    };
    const ended = b => !b.mv;
    function* until(k, f, most = 4) { for (let t = 0; !f() && t < most; t += DT) { if (k) stand(k); yield; } }
    const beside = (b, dx, dy, gap = .40) => [b.x - dx * (b.r + gap), b.y - dy * (b.r + gap)];
    function* pick(k, b, g, o = {}) {              // walk up to it from the side you are on, or any side there is room
      const a0 = Math.atan2(k.y - b.y, k.x - b.x); let at = null; for (const d of [0, .6, -.6, 1.2, -1.2, 2, -2, PI]) { const x = b.x + Math.cos(a0 + d) * (b.r + .42), y = b.y + Math.sin(a0 + d) * (b.r + .42); if (!bad(x, y, { but: b.i })) { at = [x, y]; break; } }
      if (!at || !(yield* go(k, ...at, { run: o.run, most: 5 })) || b.mv || b.by >= 0 && b.by !== k.i) return false; turn(k, b.x - k.x, b.y - k.y);
      yield* act(k, 'lift', [[0, .10], [1, .10]]); if (b.mv) return false; take(k, b); yield* act(k, 'lift', [[2, .13]], { 2: () => { k.grip = 'hug'; } }); if (g === 'up') yield* act(k, 'lift', [[3, .12]], { 3: () => { k.grip = 'up'; } }); return true;
    }
    function* toss(k, x, y, T, h, q, o) { turn(k, x - k.x, y - k.y); yield* act(k, 'toss', [[0, .12], [1, .08], [2, .06]], { 0: () => { k.grip = 'hug'; }, 2: () => { k.grip = 'high'; } }); const b = drop(k); if (S.told !== null && !o.to) [T, h, o] = over(b, x, y, T, h, o); fly(b, x, y, T, h, q, o); say('puff', .3, b.x); yield* act(k, 'toss', [[3, .17], [4, .12]]); }
    function* kick(k, b, x, y, T, h, q, o) { turn(k, b.x - k.x, b.y - k.y); yield* act(k, 'kick', [[0, .07], [1, .11], [2, .05]], { 2: () => { if (S.told !== null) [T, h, o] = over(b, x, y, T, h, o); fly(b, x, y, T, h, q, o); say('kick', b.r, b.x); } }); yield* act(k, 'kick', [[3, .13], [4, .09], [5, .07]]); }
    function* hop(k, n = 1, h = .55) { for (let i = 0; i < n; i++) { yield* act(k, 'jump', [[0, .10]]); const T = .40; for (let t = 0; t < T; t += DT) { const u = t / T; k.k = 'jump'; k.f = u < .3 ? 1 : u < .7 ? 2 : 3; k.z = ground(k.x, k.y) + 4 * h * u * (1 - u); yield; } say('step', .5, k.x); yield* act(k, 'jump', [[4, .10]]); } }
    function* lay(k, x, y, q) { turn(k, x - k.x, y - k.y); yield* act(k, 'lift', k.grip === 'up' ? [[3, .07], [2, .09]] : [[2, .07]], { 2: () => { k.grip = 'hug'; } }); const b = drop(k); fly(b, x, y, .26, .04, q, { hops: 0, low: 1 }); yield* act(k, 'lift', [[1, .14], [0, .12]]); }
    const watch = k => { turn(k, P.x - k.x + .01, P.y - k.y); };
    function* leap(k) {                             // off the swing, at the front of its arc if that is soon
      for (let t = 0; t < (S.told === null ? 3 : .55) && !(Math.sin(SW.ph) > .55 && Math.cos(SW.ph) > 0); t += DT) yield; const y0 = k.y, z0 = k.z, y1 = 5.15, T = Math.max(.34, (y1 - y0) * .2); SW.who = -1; SW.up = 1; for (let t = 0; t < T; t += DT) { const u = t / T; k.y = mix(y0, y1, u); k.z = mix(z0, ground(k.x, y1), u) + 4 * .42 * u * (1 - u); k.k = 'jump'; k.f = u < .75 ? 2 : 3; k.dir = 7; k.a = PI / 2; yield; } say('step', .8, k.x); yield* act(k, 'jump', [[4, .14]]);
    }

    // ---- the games
    const spot = (r, x, y, near, far, not) => { for (let i = 0; i < 40; i++) { const a = any(0, PI * 2), d = any(near, far), p = [x + Math.cos(a) * d, y + Math.sin(a) * d]; if (room(...p, r, not) && range(not, ...p) && (i > 24 || SLOT.every(([a, b], j) => j === not || hyp(a - p[0], b - p[1]) > (r + SIZE[j] / 2) * 1.04))) return p; } return null; };
    const GAME = {
      *swing([k], now) {
        if (!now) { if (!(yield* go(k, FRONT, 5.15))) return; yield* until(k, () => SW.who < 0 && SW.A < .16, 6); if (SW.who >= 0) return; SW.who = k.i; SW.hold = 1; if (!(yield* go(k, FRONT, 3.62, { skip: 'swing', most: 2 }))) { SW.who = -1; SW.hold = 0; return; } turn(k, 0, 1); yield* act(k, 'jump', [[0, .16]]); SW.hold = 0; SW.ph = 0; SW.up = 0; SW.from = null; } else { SW.who = k.i; SW.up = 1; }
        const T = any(13, 22); for (let t = 0; t < T; t += DT) { SW.A = Math.min(1, SW.A + DT * .19); yield; } yield* leap(k); yield* wait(k, .3);
      },
      *toss([a, b], o) {
        const box = o; if (!(yield* pick(a, box, 'hug'))) return; let p = null; for (let i = 0; i < 30 && !p; i++) { const t = any(0, PI * 2), d = any(1.35, 1.75), x = any(3, 13), y = any(4.5, 12), q = [x + Math.cos(t) * d, y + Math.sin(t) * d, x - Math.cos(t) * d, y - Math.sin(t) * d]; if (room(q[0], q[1], .3, box.i) && room(q[2], q[3], .3, box.i) && hyp(a.x - q[0], a.y - q[1]) + hyp(b.x - q[2], b.y - q[3]) < 5 + i * .3) p = q; } if (!p) p = [a.x, a.y, a.x + 2.8 * Math.cos(a.a), a.y + 2.8 * Math.sin(a.a)];
        yield* all(go(a, p[0], p[1]), go(b, p[2], p[3], { run: 1 })); turn(a, b.x - a.x, b.y - a.y); turn(b, a.x - b.x, a.y - b.y); let n = 3 + Math.floor(rnd() * 5), u = a, v = b;
        for (; n > 0; n--) { yield* both(v, toss(u, ...reach(v, box), .74, any(.9, 1.5), mul(about(0, 0, 1, any(-.5, .5)), flat(box.q)), { to: v.z + .62 + box.r * .5, hops: 0, turns: rnd() < .6 ? 1 : 0, by: v.i }), get(v, box)); yield* all(wait(u, .2), wait(v, any(.25, .6)));[u, v] = [v, u]; }
        const q = spot(box.r, u.x, u.y, 1.6, 3, box.i); if (q && rnd() < .7) { yield* both(v, toss(u, ...q, .95, 1.5, some(), { turns: 2 }), wait(v, .5)); yield* all(hop(u), wait(v, .4)); } else { const c = Math.cos(u.a), s = Math.sin(u.a); yield* lay(u, u.x + c * (box.r + .34), u.y + s * (box.r + .34), flat(box.q)); }
      },
      *kick([k], b) {
        for (let n = 2 + Math.floor(rnd() * 3); n > 0; n--) {
          let to = null; for (let i = 0; i < 12 && !to; i++) { const p = spot(b.r, b.x, b.y, 1.9, 3.6, b.i); if (!p) break; const l = hyp(p[0] - b.x, p[1] - b.y), d = [(p[0] - b.x) / l, (p[1] - b.y) / l]; if (!bad(...beside(b, ...d), { but: b.i }) && B.every(o => o === b || away(o, b, p) > o.r + b.r)) to = [p, d, l]; } if (!to) break;
          const [p, d, l] = to; if (!(yield* go(k, ...beside(b, ...d), { run: 1, most: 4 })) || b.mv) return; yield* kick(k, b, ...p, .62 + l * .13, .30 + l * .09, some(), { turns: Math.round(l / 2.4), low: 1 }); if (n > 1) yield* wait(k, any(.1, .4));
        } rnd() < .6 ? yield* hop(k, 2) : yield* wait(k, .5);
      },
      *roll([k], b) {
        const A = axes(b.q), h = [0, 1, 2].filter(i => Math.abs(A[i * 3 + 2]) < .3).flatMap(i => [[A[i * 3], A[i * 3 + 1]], [-A[i * 3], -A[i * 3 + 1]]]).sort(() => rnd() - .5), s = b.r * 2; let d = null, n = 0; for (const e of h) { let c = 0; while (c < 5 && room(b.x + e[0] * s * (c + 1), b.y + e[1] * s * (c + 1), b.r, b.i) && range(b.i, b.x + e[0] * s * (c + 1), b.y + e[1] * s * (c + 1))) c++; if (c > n && !bad(...beside(b, ...e, .34), { but: b.i })) { n = c; d = e; } } if (!d) return;
        if (!(yield* go(k, ...beside(b, ...d, .34), { most: 6 })) || b.mv) return; n = Math.min(n, 2 + Math.floor(rnd() * 3)); turn(k, ...d);
        for (; n > 0; n--) { const x = b.x, y = b.y; b.by = k.i; b.mv = { t: 0, T: .78, roll: d, x0: x, y0: y, x1: x + d[0] * s, y1: y + d[1] * s, q0: b.q, low: 1 }; while (b.mv) { const u = clamp(b.mv.t / b.mv.T), w = ease(u); k.x = x + d[0] * (s * w - b.r - .34); k.y = y + d[1] * (s * w - b.r - .34); stride(k, 'push', 1.5); yield; } yield* wait(k, any(.05, .22)); }
        yield* GAME.look([k]);
      },
      *look([k]) { const T = any(1.2, 2.6); for (let t = 0; t < T; t += DT) { watch(k); k.k = 'look'; k.f = t > .55 && t < T - .3 ? 1 : 0; k.z = ground(k.x, k.y); yield; } if (rnd() < .45) { watch(k); yield* hop(k, 2, .7); } },
      *carry([k], b) { if (!(yield* pick(k, b, 'up'))) return; const p = spot(b.r, b.x, b.y, 2.5, 6, b.i); if (p) yield* go(k, ...p, { near: b.r + .5 }); if (k.held < 0) return; yield* wait(k, .3); const c = Math.cos(k.a), s = Math.sin(k.a), q = [k.x + c * (b.r + .36), k.y + s * (b.r + .36)]; if (room(...q, b.r, b.i)) yield* lay(k, ...q, flat(b.q)); else { const r = spot(b.r, k.x, k.y, 1, 4, b.i) || q; yield* toss(k, ...r, .8, 1, some(), { turns: 1 }); } },
      // the plane has come down. Somebody fetches it, runs, throws, and as often as not goes after it, flat on their face. Then somebody else comes to pull them up
      *launch([k]) {
        const q = games.find(q => q.cast[0] === k), a0 = Math.atan2(k.y - P.y, k.x - P.x), at = [0, .7, -.7, 1.4, -1.4, 2.2, -2.2, PI].map(d => [P.x + Math.cos(a0 + d) * .64, P.y + Math.sin(a0 + d) * .64]).find(p => !bad(...p, { toy: 1 })); if (!at || !(yield* go(k, ...at, { run: 1, most: 7, toy: 1 })) || P.mode !== 'down') return;
        turn(k, P.x - k.x, P.y - k.y); yield* wait(k, .2); yield* act(k, 'lift', [[0, .14], [1, .18]]); P.mode = 'held'; P.by = k.i; P.at = null; k.toy = 1; k.grip = 'hug'; yield* act(k, 'lift', [[2, .16]]); yield* wait(k, .55); k.toy = 2; k.grip = 'up'; yield* act(k, 'lift', [[3, .14]]);
        const l = lane(k); if (l) yield* go(k, ...l.from, { most: 8 }); const [c, s] = l ? l.d : LANES[0], clear1 = d => !bad(k.x + c * d, k.y + s * d, { me: k.i }); turn(k, c, s); yield* wait(k, .4); k.toy = 3; let v = 1.1;
        function* slide(pose, f, T, slow, h = 0) { for (let t = 0; t < T; t += DT) { v = Math.max(0, v - slow * DT); if (clear1(.3)) { k.x += c * v * DT; k.y += s * v * DT; } k.k = pose; k.f = f; k.z = ground(k.x, k.y) + 4 * h * (t / T) * (1 - t / T); yield; } }
        for (let d = 0; l && d < l.run && clear1(.55); d += v * DT) { v = Math.min(RUN, v + DT * 4.5); k.x += c * v * DT; k.y += s * v * DT; stride(k, 'fly', v); yield; }
        yield* slide('throw', 0, .13, 1); k.toy = 0; k.grip = null; Object.assign(P, { mode: 'air', a: k.a, v: 5.6, w: 0, pow: 1, curl: 0, rest: S.t + 5, way: c * (P.y - 8) - s * (P.x - 8) > 0 ? -1 : 1 }); say('puff', .5, k.x); yield* slide('throw', 1, .09, 1);
        const fall = v > 2 && [.4, .8, 1.2].every(clear1) && (!S.falls++ || rnd() < .62); yield* slide('throw', 2, .13, fall ? 1 : 9); if (!fall) { yield* wait(k, .2); yield* GAME.look([k]); return; }
        yield* slide('trip', 0, .17, 2); k.down = 1; yield* slide('trip', 1, .18, 1, .20); say('kick', .8, k.x); yield* slide('trip', 2, .34, 11);
        const lie = t => { k.k = 'trip'; k.f = t < .75 ? 2 : 3; k.z = ground(k.x, k.y); }; let t = 0; for (; t < .5; t += DT) { lie(t); yield; }
        let m = borrow(k); for (; !m && t < 2.6; t += DT) { lie(t); yield; if (!(Math.round(t / DT) % 10)) m = borrow(k); } const p = m && [[1.05, 0], [.75, .62], [.75, -.62], [.2, .85], [.2, -.85]].map(([f, r]) => [k.x + c * f - s * r, k.y + s * f + c * r]).filter(p => !bad(...p, { me: m.i })).sort((a, b) => hyp(a[0] - m.x, a[1] - m.y) - hyp(b[0] - m.x, b[1] - m.y))[0]; let there = false;
        if (p) { q.cast.push(m); const it = go(m, ...p, { run: 1, most: 4 }); let r; while (!(r = it.next()).done) { lie(t += DT); yield; } there = r.value; } else if (m) q.cast.push(m);
        if (!there) { for (const e = t + 1.1; t < e; t += DT) { lie(t); yield; } yield* act(k, 'trip', [[4, .7]]); yield* act(k, 'jump', [[4, .16]]); k.down = 0; yield* wait(k, .5); return; }
        turn(m, k.x - m.x, k.y - m.y); yield* all(act(m, 'help', [[0, .80]]), act(k, 'trip', [[3, .22], [4, .30], [5, .28]])); const x = m.x - k.x, y = m.y - k.y, d = hyp(x, y), w = Math.max(0, d - .68);
        yield* all(act(m, 'help', [[1, .34]]), act(k, 'jump', [[4, .20]]), (function* () { for (let t = 0; t < .2; t += DT) { k.x += x / d * w * DT / .2; k.y += y / d * w * DT / .2; yield; } })()); k.down = 0; turn(k, x, y); yield* all(wait(k, .35), wait(m, .35)); watch(k); watch(m); yield* all(hop(k, 2, .6), hop(m, 2, .5));
      },
      *mail([k]) {
        S.mail = { t: null, open: 0 }; if (!(yield* go(k, ...BOX, { most: 12, post: 1 }))) { S.mail = null; S.post = S.t + (S.hurry ? .5 : 6); return; } turn(k, 0, -1); yield* wait(k, .25); yield* act(k, 'mail', [[0, .3]]); S.mail.open = 1; yield* act(k, 'mail', [[0, .55]]); turn(k, 1, 1);
        yield* act(k, 'mail', [[1, .75], [2, .16], [1, .55], [2, .16], [1, .60], [3, .16], [4, .75], [3, .12], [5, .20]]); S.mail.t = S.t; yield* act(k, 'mail', [[6, .42]]); const p = spot(.3, 5, 11.5, .5, 3.5); if (p) yield* go(k, ...p);      // and walks off without looking
      },
      *stroll([k]) { const p = spot(.3, k.x, k.y, 1.5, 4); if (p) yield* go(k, ...p); yield* wait(k, any(.3, 1)); }
    };
    const away = (o, a, p) => { const dx = p[0] - a.x, dy = p[1] - a.y, u = clamp(((o.x - a.x) * dx + (o.y - a.y) * dy) / (dx * dx + dy * dy || 1)); return hyp(a.x + dx * u - o.x, a.y + dy * u - o.y); };
    const reach = (k, b) => [k.x + Math.cos(k.a) * (b.r + .16), k.y + Math.sin(k.a) * (b.r + .16)];
    function* get(k, b) { while (!b.mv) { stand(k); yield; } while (b.mv && b.mv.t < b.mv.T - .30) { stand(k); yield; } while (b.mv && b.mv.t < b.mv.T - DT * 1.5) { k.k = 'catch'; k.f = 0; yield; } take(k, b, 'hug'); say('puff', .4, k.x); yield* act(k, 'catch', [[1, .09], [2, .13], [1, .07]]); }
    function* all(...l) { let r = l; while ((r = r.filter(i => !i.next().done)).length) yield; } const both = (v, a, b) => all(a, b);
    const lane = k => { let best = null; for (const [run, all] of [[2.5, 4.8], [1.5, 3.8]]) { for (let i = 0; i < 260; i++) { const d = one(LANES), x = any(2, 14.6), y = any(2.4, 13.2), far = hyp(x - k.x, y - k.y); if (best && far > best.far || far > 8) continue; let ok = true; for (let e = 0; e <= all && ok; e += .3) ok = !bad(x + d[0] * e, y + d[1] * e, { me: k.i }); if (ok) best = { from: [x, y], d, run, far }; } if (best) return best; } return null; };
    // whoever is nearest and not in the middle of something that cannot be left
    const borrow = o => {
      const b = busy(), can = K.filter(k => k !== o && !k.down && !k.toy && k.held < 0 && SW.who !== k.i && (!b.has(k.i) || ['idle', 'walk', 'run', 'look'].includes(k.k) && games.some(q => q.cast.length === 1 && q.cast[0] === k && ['look', 'stroll', 'kick', 'roll'].includes(q.n) && !(q.b && q.b.mv)))), k = can.sort((p, q) => hyp(p.x - o.x, p.y - o.y) - hyp(q.x - o.x, q.y - o.y))[0];
      if (k) games = games.filter(q => q.cast[0] !== k); return k || null;
    };
    const busy = () => new Set(games.flatMap(q => q.cast.map(k => k.i))), mine = b => games.some(q => q.b === b);
    const start = (n, cast, b) => games.push({ n, cast, b, it: GAME[n](cast, b) });
    function choose() {
      const b = busy(), free = K.filter(k => !b.has(k.i)); if (!free.length) return; const k = free.splice(Math.floor(rnd() * free.length), 1)[0], on = n => games.some(q => q.n === n), near = big => B.filter(o => still(o) && !mine(o) && (o.r > .5) === big).sort((p, q) => hyp(p.x - k.x, p.y - k.y) - hyp(q.x - k.x, q.y - k.y)).slice(0, 4);
      if (!on('swing') && rnd() < .7) return start('swing', [k]); if (!on('toss') && free.length) { const o = one(near(false)), m = free.sort((p, q) => hyp(p.x - k.x, p.y - k.y) - hyp(q.x - k.x, q.y - k.y))[0]; if (o) return start('toss', [k, m], o); }
      const n = one(['kick', 'kick', 'roll', 'roll', 'carry', 'look', 'stroll']), o = n === 'roll' ? one(near(true)) : n === 'kick' || n === 'carry' ? one(near(false)) : null; if ((n === 'roll' || n === 'kick' || n === 'carry') && !o) return start('stroll', [k]); start(n, [k], o);
    }

    // ---- "A GAME BY BENZO"
    const yaw = () => about(0, 0, 1, any(-.045, .045)), lying = about(0, 1, 0, PI / 2);
    const open = i => { const [x, y] = SLOT[i]; return B.every(o => o.i === i || o.set && o.i !== i || hyp((o.mv ? o.mv.x1 : o.x) - x, (o.mv ? o.mv.y1 : o.y) - y) > (o.r + B[i].r) * 1.02); };
    const home = b => { b.set = 1; }, inWay = o => B.some(c => c !== o && !c.set && hyp(o.x - SLOT[c.i][0], o.y - SLOT[c.i][1]) < (o.r + c.r) * 1.02);
    function* bring(k, b) {                         // one block, one child, whichever way suits where they both are
      const [x, y] = SLOT[b.i], q = b.i === Z && !S.joke ? mul(yaw(), lying) : yaw(), far = () => hyp(x - b.x, y - b.y), away1 = () => { const l = far() || 1; return [(x - b.x) / l, (y - b.y) / l]; };
      if (k.held !== b.i) yield* until(k, () => ended(b), 1.6);
      if (b.r > .5) {                               // a big one: shoved and kicked to a place in front of its gap or behind it, then kicked in
        if (k.held === b.i) { yield* lay(k, b.x, b.y, flat(b.q)); yield* until(k, () => ended(b), .5); }
        const side = Math.abs(b.y - y) > 1.5 ? Math.sign(b.y - y) : rnd() < .5 ? 1 : -1, wait1 = [x, y + (side > 0 ? 2.05 : -2.15)];
        for (let n = 0; n < 6; n++) {
          const last = Math.abs(b.x - x) < Math.abs(b.y - y) * .42 && far() < 5.2, [tx, ty] = last ? [x, y] : wait1, l = hyp(tx - b.x, ty - b.y) || .01, d = [(tx - b.x) / l, (ty - b.y) / l]; let p = beside(b, ...d, .38); if (bad(...p, { but: b.i })) { const t = [.5, -.5, .9, -.9].map(a => [d[0] * Math.cos(a) - d[1] * Math.sin(a), d[0] * Math.sin(a) + d[1] * Math.cos(a)]).map(e => beside(b, ...e, .38)).find(e => !bad(...e, { but: b.i })); if (t) p = t; }
          yield* go(k, ...p, { run: 1, most: 2.4 }); if (last) { yield* kick(k, b, x, y, .46 + l * .12, .40 + l * .16, q, { hops: l > 2.6 ? 2 : 1, turns: l > 2.6 && rnd() < .5 ? 1 : 0, by: k.i }); break; }
          const way = B.some(o => o !== b && !o.mv && o.by < 0 && away(o, b, [tx, ty]) < (o.r + b.r) * .95);
          if (l > 2.4 && !way && rnd() < .55) { const s = Math.min(2.4, l), T = .50, to = flat(mul(about(-d[1], d[0], 0, PI / 2), b.q)); fly(b, b.x + d[0] * s, b.y + d[1] * s, T, .22, to, { hops: 1, by: k.i, low: 1 }); say('kick', .4, b.x); const x0 = k.x, y0 = k.y; while (b.mv) { const u = clamp(b.mv.t / b.mv.T); turn(k, ...d); k.x = x0 + d[0] * s * u; k.y = y0 + d[1] * s * u; stride(k, 'push', 3.2); yield; } }
          else { const s = Math.min(5, l); yield* kick(k, b, b.x + d[0] * s, b.y + d[1] * s, .42 + s * .10, .34 + s * .13, flat(some()), { hops: 1, turns: s > 2.8 ? 1 : 0, by: k.i }); yield* until(k, () => ended(b) || b.mv.t > b.mv.T * .7, 1.5); }
        }
        if (!b.mv && far() > .1) { b.by = -1; return false; }
      } else {
        const l = far(), d = away1(), c = rnd(); let kicked = 0;
        if (k.held !== b.i && l > 1.3 && l < 6.2 && c < .60 && Math.abs(d[1]) > .55) { const p = beside(b, ...d); if (!bad(...p, { but: b.i }) && (yield* go(k, ...p, { run: 1, most: 2.6 }))) { kicked = 1; yield* kick(k, b, x, y, .56 + l * .12, .75 + l * .15, q, { turns: Math.max(1, Math.round(l / 2.6)), by: k.i }); } }
        if (!kicked) {
          if (k.held !== b.i && !(yield* pick(k, b, c > .78 ? 'up' : 'hug', { run: 1 }))) return false; const m = hyp(x - k.x, y - k.y);
          if (c > .78 || m < 1.3) { const s = y > 8 ? 1 : k.y < y ? -1 : 1, p = [x, y + s * (b.r + .42)]; if (!(yield* go(k, ...p, { run: 1, most: 3.2 })) && k.held < 0) return false; yield* lay(k, x, y, q); b.by = k.i; } else { if (m > 6.4) yield* go(k, x, y, { run: 1, near: 5.8, most: 2 }); const n = hyp(x - k.x, y - k.y); yield* toss(k, x, y, .60 + n * .085, 1.0 + n * .20, q, { turns: rnd() < .7 ? 1 : 2, by: k.i }); }
        }
      }
      return true;
    }
    function* relay(a, m, b) {                      // thrown to a friend, who sets it down
      const [x, y] = SLOT[b.i], s = m.y < y ? -1 : 1, p = [x, y + s * (b.r + .46)]; if (a.held !== b.i && !(yield* both(m, pick(a, b, 'hug', { run: 1 }), go(m, ...p, { run: 1, most: 2.4 })))) { /* all() has no answer: see who holds it */ } if (a.held !== b.i) return; yield* go(m, ...p, { run: 1, most: 1.5 }); turn(m, a.x - m.x, a.y - m.y); turn(a, m.x - a.x, m.y - a.y);
      yield* both(m, toss(a, ...reach(m, b), .72, 1.3, flat(b.q), { to: m.z + .62 + b.r * .5, hops: 0, turns: 1, by: m.i }), get(m, b)); if (m.held === b.i) { yield* lay(m, x, y, yaw()); b.by = m.i; }
    }
    function* worker(k, want, after) {
      if (k.down) { yield* act(k, 'trip', [[4, .22]]); yield* act(k, 'jump', [[4, .12]]); k.down = 0; after = 0; } for (let t = 0; t < after; t += DT) { if (SW.who !== k.i) stand(k); yield; } if (SW.who === k.i) yield* leap(k); let idle = 0;
      for (; ;) {
        const left = B.filter(b => !want.has(b.i) && !b.set); let b = k.held >= 0 ? B[k.held] : null;
        if (!b && S.joke === 1 && B[Z].set && !B[Z].mv) {       // the Z is lying on its side, and reads as another N
          S.joke = 2; k.job = 1; const z = B[Z], [x, y] = SLOT[Z]; const e = k.y > y ? 1 : -1; yield* go(k, x + .1, y + e * (z.r + .60), { run: 1, most: 1.6 }); turn(k, 0, -e); yield* act(k, 'puzzle', [[0, .42], [1, .40]]); z.set = 0; yield* kick(k, z, x, y, .62, .62, yaw(), { hops: 1, by: k.i }); S.joke = 3; yield* until(k, () => ended(z), 1); home(z); k.job = 0; continue;
        }
        if (!b) { const ok = left.filter(o => open(o.i) && (o.i !== O || left.length <= 3 || inWay(o)) && (o.i !== Z || left.length < 12)).map(o => [hyp(o.x - k.x, o.y - k.y) / RUN + hyp(o.x - SLOT[o.i][0], o.y - SLOT[o.i][1]) * .12 + rnd() * .9 - (inWay(o) ? .9 : 0) - (o.i === Z ? .8 : 0) - (o.r > .5 ? .35 : 0), o]).sort((p, q) => p[0] - q[0]); if (ok.length) b = ok[0][1]; else { const s = left.filter(o => !open(o.i)), j = s.length && !ok.length && B.find(o => !o.set && !o.mv && o.by < 0 && !want.has(o.i) && s.some(c => c !== o && hyp(o.x - SLOT[c.i][0], o.y - SLOT[c.i][1]) < (o.r + c.r) * 1.05)); if (j) { const p = spot(j.r, j.x, j.y, 1.5, 3.5, j.i); if (p) { const d = [(p[0] - j.x), (p[1] - j.y)], l = hyp(...d); want.add(j.i); k.job = 1; if (yield* go(k, ...beside(j, d[0] / l, d[1] / l), { run: 1, most: 2 })) { yield* kick(k, j, ...p, .6, .5, some(), { hops: 1 }); } want.delete(j.i); k.job = 0; yield; continue; } } } }
        if (b) { want.add(b.i); k.job = 1; const joke = b.i === Z && !S.joke, ok = yield* bring(k, b); if (!ok) { want.delete(b.i); if (k.held >= 0) drop(k); k.job = 0; yield; continue; } games.push({ n: 'land', cast: [], b, it: (function* () { while (b.mv) yield; b.by = -1; home(b); if (b.i === Z && !S.joke) S.joke = 1; })() }); if (joke) yield* until(k, () => S.joke, 1.5); k.job = 0; idle = 0; continue; }
        if (S.done !== null) return; const p = place(k); if (hyp(p[0] - k.x, p[1] - k.y) > .3 && !bad(...p, {})) yield* stepTo(k, p, () => S.joke === 1 && B[Z].set || S.done !== null); else { const o = B.find(q => q.mv); if (o) turn(k, o.x - k.x + .01, o.y - k.y); if ((idle += DT) > 1.1 && rnd() < .02) { yield* hop(k); idle = 0; } stand(k); yield; }
      }
    }
    // the nearest place to cheer that nobody else has
    const place = k => { if (k.at === undefined || S.done === null && bad(...PARTY[k.at], {})) k.at = PARTY.map((p, i) => [hyp(p[0] - k.x, p[1] - k.y) + (bad(...p, {}) ? 50 : 0), i]).filter(q => K.every(o => o === k || o.at !== q[1])).sort((a, b) => a[0] - b[0])[0][1]; return PARTY[k.at]; };
    function* stepTo(k, p, stop) { const it = go(k, ...p, { run: 1, most: 3 }); while (!it.next().done) { yield; if (stop()) return; } yield; }
    function* finale(k) { const p = place(k); while (hyp(p[0] - k.x, p[1] - k.y) > .12) yield* go(k, ...p, { run: 1, round: 1 }); turn(k, 1, 1); for (let t = 0; t < (k.i * .37) % .3; t += DT) { stand(k); yield; } for (; ;) { yield* hop(k, 1 + (k.i + 1) % 2, any(.45, .75)); yield* wait(k, any(.05, .25)); } }
    function spell(s, quick = 1) {
      rs = s >>> 0; pace = quick; S.told = S.t; S.joke = 0; const want = new Set(); games = []; for (const b of B) { b.set = 0; if (b.mv && b.by >= 0 && b.mv.z1 !== undefined) { b.mv.z1 = undefined; b.mv.hops = 1; b.mv.T += .25; } if (b.by >= 0 && K[b.by].held !== b.i) b.by = -1; } SW.hold = 0; if (SW.who >= 0 && K[SW.who].k !== 'swing') SW.who = -1; for (const k of K) { k.job = 0; k.up = 0; k.toy = 0; if (k.held < 0) k.grip = null; } P.at = null; if (P.mode !== 'air') Object.assign(P, { mode: 'air', v: Math.max(P.v, 1.8), curl: 0, pow: .3 });
      if (S.mail && S.mail.t === null) { if (K.some(k => k.k === 'mail' && k.f)) S.mail.t = S.t; else S.mail = null; }      // whoever is holding the post lets go of it
      const a = K.find(k => k.held >= 0 && B[k.held].r < .5 && open(k.held)) || null, m = a && K.filter(k => k !== a && k.held < 0 && !k.down && SW.who !== k.i).sort((p, q) => hyp(p.x - SLOT[a.held][0], p.y - SLOT[a.held][1]) - hyp(q.x - SLOT[a.held][0], q.y - SLOT[a.held][1]))[0], first = a && m ? B[a.held] : null; if (first) want.add(first.i);
      const after = K.map(() => any(0, .4)), work = k => (function* () { if (first && k === a) { yield* relay(a, m, first); if (hyp(first.x - SLOT[first.i][0], first.y - SLOT[first.i][1]) < .5 || first.mv) { while (first.mv) { stand(a); stand(m); yield; } first.by = -1; home(first); } else want.delete(first.i); S.lent = 0; } else if (first && k === m) { S.lent = 1; while (S.lent) yield; } yield* worker(k, want, first && (k === a || k === m) ? 0 : after[k.i]); })();
      if (first) S.lent = 1; for (const k of K) games.push({ n: 'work', cast: [k], it: work(k) });
    }

    // ---- everything else that moves
    function blocks() {
      for (const b of B) {
        const m = b.mv; if (!m) { if (b.by >= 0 && K[b.by].held === b.i) { const p = grip(K[b.by]), d = [p[0] - b.x, p[1] - b.y, p[2] - b.z], l = hyp(...d), w = Math.min(.36, .17 / (l || 1)); b.x += d[0] * w; b.y += d[1] * w; b.z += d[2] * w; } else b.z = ground(b.x, b.y) + tall(axes(b.q), b.r); continue; }
        m.t += DT; const u = clamp(m.t / m.T);
        if (m.roll) { const w = u < .6 ? ease(u / .6) * .5 : .5 + .5 * ((u - .6) / .4) ** 1.7, a = w * PI / 2, s = Math.SQRT2 * b.r, c = b.r + s * Math.cos(PI * .75 - a); b.x = m.x0 + m.roll[0] * c; b.y = m.y0 + m.roll[1] * c; b.q = mul(about(-m.roll[1], m.roll[0], 0, a), m.q0); b.z = ground(b.x, b.y) + s * Math.sin(PI * .75 - a); if (u >= 1) { b.q = flat(b.q); b.mv = null; b.by = -1; say('wood', .5 + b.r * .4, b.x); } continue; }
        const part = [1, .80, .70][m.hops], f = clamp(u / part), along = m.hops ? f < 1 ? f * .88 : .88 + .12 * Math.sqrt((u - part) / (1 - part)) : f, spin = m.hops ? f < 1 ? f * .84 : .84 + .16 * ease((u - part) / (1 - part)) : ease(f); b.x = mix(m.x0, m.x1, along); b.y = mix(m.y0, m.y1, along);
        b.q = slerp(m.q0, m.q1, spin); if (m.turns) b.q = mul(about(m.ax[0], m.ax[1], 0, PI * 2 * m.turns * spin), b.q); const lo = ground(b.x, b.y) + tall(axes(b.q), b.r), end = m.z1 ?? ground(m.x1, m.y1) + b.r; let z;
        if (f < 1) z = Math.max(m.z1 === undefined || f < .5 ? lo : -9, mix(m.z0, end, f) + 4 * m.h * f * (1 - f)); else { const v = (u - part) / (1 - part), k = m.hops === 2 ? v < .62 ? [v / .62, .26] : [(v - .62) / .38, .07] : [v, .14]; z = lo + 4 * Math.min(.42, m.h * k[1]) * k[0] * (1 - k[0]); const n = m.hops === 2 && v >= .62 ? 2 : 1; if (m.hit < n) { m.hit = n; say('wood', (n > 1 ? .3 : .55) + b.r * .4, b.x); } }
        b.z = z; if (u >= 1) { b.x = m.x1; b.y = m.y1; b.q = m.q1; if (m.z1 === undefined) { b.z = ground(b.x, b.y) + b.r; say('wood', .25 + b.r * .2, b.x); } b.mv = null; if (b.by >= 0 && K[b.by].held !== b.i && m.z1 === undefined && S.told === null) b.by = -1; }
      }
    }
    function swing() { if (SW.hold) { SW.A *= .9; SW.ph = 0; } else { SW.ph += DT * 2.75; if (SW.who < 0) SW.A *= 1 - DT * .42; } const th = SW.A * Math.sin(SW.ph), f = clamp(Math.round((th + 1) / 2 * (ARC - 1)), 0, ARC - 1), a = H.swingAngle(f); S.seat = { f, x: FRONT, y: SEAT.y + Math.sin(a) * SEAT.len, z: ground(SEAT.x, SEAT.y) + SEAT.top - Math.cos(a) * SEAT.len }; if (SW.who >= 0 && !SW.hold) { const k = K[SW.who]; k.k = 'swing'; k.f = f; k.dir = 7; k.a = PI / 2; const to = [S.seat.x, S.seat.y, S.seat.z]; if (SW.up < 1) { SW.up = Math.min(1, SW.up + DT / .24); SW.from ??= [k.x, k.y, k.z]; const u = ease(SW.up); k.k = 'jump'; k.f = 1; to.forEach((v, i) => { to[i] = mix(SW.from[i], v, u); }); to[2] += .5 * u * (1 - u); } else SW.from = null; [k.x, k.y, k.z] = to; } }      // hops up onto the seat
    const hum = (t, n) => { const i = Math.floor(t), f = ease(t - i), h = q => { const s = Math.sin(q * 127.1 + n * 311.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; }; return mix(h(i), h(i + 1), f); };
    // an open stretch of grass to come down on, and the way in that needs the least turning
    const strip = () => { let best = null; for (let i = 0; i < 90; i++) { const x = any(2.4, 14.4), y = any(4.4, 12.8), a = any(-PI, PI), c = Math.cos(a), s = Math.sin(a), q = [x - c * 1.7, y - s * 1.7], b = Math.atan2(q[1] - P.y, q[0] - P.x), bend = Math.abs(diff(b, P.a)) + Math.abs(diff(a, b)), l = hyp(q[0] - P.x, q[1] - P.y), w = bend + Math.abs(l - 4.5) * .25; if (l < 2.4 || best && w > best.w) continue; let ok = true; for (let e = 0; e <= 1.7 && ok; e += .42) ok = room(x - c * e, y - s * e, .42) && K.every(k => hyp(k.x - x + c * e, k.y - y + s * e) > .8); if (ok) best = { w, at: [x, y], a, q, l }; } return best; };
    const diff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
    // Wound up it goes wide, high and fast round the whole island. As it runs down it comes in closer and slower, a bumblebee: never straight, sometimes a whole curl, sometimes it nearly stops. Then it has to land
    function plane() {
      const t = S.t, told = S.told !== null, to1 = (k, v, q) => { P[k] += (v - P[k]) * Math.min(1, DT * q); };
      if (P.mode === 'held') { const k = K[P.by], c = Math.cos(k.a), s = Math.sin(k.a), [f, r, z] = k.k === 'lift' && k.f < 2 ? [.5, 0, .3] : k.toy === 1 ? [.44, 0, .74] : k.toy === 2 ? [0, 0, 1.72] : k.k === 'throw' ? [-.22, .22, 1.66] : [.02, .20, 1.76]; to1('x', k.x + c * f - s * r, 20); to1('y', k.y + s * f + c * r, 20); to1('z', k.z + z, 12); P.a += diff(k.a, P.a) * Math.min(1, DT * 12); to1('bank', 0, 8); to1('tip', k.toy === 3 ? .22 : 0, 8); P.v = 0; return; }
      if (P.mode === 'down') { to1('bank', P.lean, 5); to1('tip', .12, 6); return; }
      if (P.mode === 'land') {
        const m = P.mv, g0 = ground(m.q[0], m.q[1]) + .27; m.t += DT; const u = clamp(m.t / m.T), a0 = P.a;
        if (u < 1) { const n = 1 - u, B3 = [n * n * n, 3 * n * n * u, 3 * n * u * u, u * u * u], e = m.l * .42, [X, Y] = [0, 1].map(i => B3[0] * m.p[i] + B3[1] * (m.p[i] + [Math.cos(m.b), Math.sin(m.b)][i] * e) + B3[2] * (m.q[i] - [Math.cos(m.a), Math.sin(m.a)][i] * e) + B3[3] * m.q[i]); if (hyp(X - P.x, Y - P.y) > 1e-4) P.a = Math.atan2(Y - P.y, X - P.x); P.x = X; P.y = Y; P.z = mix(g0, m.z, (1 - u) ** 1.35) + .10 * hum(t * 2.6, 6) * n; to1('tip', u > .86 ? .16 : -.22, 6); }
        else { const v = clamp((m.t - m.T) / 1.25), e = 1 - (1 - v) ** 2; P.x = mix(m.q[0], P.at[0], e); P.y = mix(m.q[1], P.at[1], e); P.z = ground(P.x, P.y) + .27 + .16 * Math.abs(Math.sin(v * 9)) * (1 - v) ** 3; P.a = m.a; to1('tip', .05, 6); if (v >= 1) Object.assign(P, { mode: 'down', since: t, v: 0, mv: null, lean: rnd() < .5 ? .42 : -.42 }); }
        P.w = diff(P.a, a0) / DT; to1('bank', u < 1 ? clamp(P.w * .30, -.8, .8) : 0, 7); return;
      }
      P.pow = told ? P.pow + (.3 - P.pow) * DT * .8 : Math.max(0, P.pow - DT / 36); const far = ease(clamp((P.pow - .36) / .30)), low = 1 - clamp(P.pow / .16), show = S.done !== null && S.t - S.done > -.2, mid = [mix(7.2, 9.4, far), mix(8.2, 10.4, far)];
      let w = hum(t * .9, 1) * 2.6 + hum(t * 2.3, 2) * 1.5, v = (2.5 + hum(t * .7, 3) * .9 - 1.5 * clamp(hum(t * .45, 4) * 3 - 1.4)) * (1 - low * .25), z = 3.35 + hum(t * .6, 5) * .75 + hum(t * 1.7, 6) * .28 - low * .9;
      if (P.curl) { w = P.curl * 4.9; v = 2.7; if ((P.n -= DT) < 0) P.curl = 0; } else if (far < .5 && !low && hum(t * .55, 7) > .45 && P.rest < t) { P.curl = hum(t, 8) > 0 ? 1 : -1; P.n = 1.28 * (hum(t * 3, 9) > .4 ? 2 : 1); P.rest = t + 5; } P.rest ??= 2;
      const off = hyp((P.x - mid[0]) / 5.2, (P.y - mid[1]) / 4.6), to = show ? Math.atan2(9 - P.y, 17 - P.x) : Math.atan2(mid[1] - P.y, mid[0] - P.x), da = diff(to, P.a); if (show) { w = clamp(da * 3, -3.4, 3.4) + hum(t * 3, 2) * .9; v = 3.6; z = P.x - P.y < 4 ? 4.6 : 3.4; } else if (off > .8) { const k = clamp((off - .8) * 3); w = mix(w, clamp(da * 4, -4.2, 4.2), k); if (off > 1.1) P.curl = 0; }
      if (far && !show) { const R1 = 12 + hum(t * .23, 10) * 1.6, R2 = 8.4 + hum(t * .31, 11) * 1.4, X = P.x - mid[0], Y = P.y - mid[1], f = Math.atan2((X + Y) / R2, (X - Y) / R1) + P.way * .8, e = R1 * Math.cos(f) * Math.SQRT1_2, n = R2 * Math.sin(f) * Math.SQRT1_2; w = mix(w, clamp(diff(Math.atan2(n - e - Y, e + n - X), P.a) * 2.6, -2.7, 2.7) + hum(t * 1.3, 2) * .9, far); v = mix(v, 5.4 + hum(t * .7, 3) * .9, far); z = mix(z, 4.1 + hum(t * .5, 5) * .7, far); }
      P.w += (w - P.w) * DT * 7; P.v += (v - P.v) * DT * (P.v > v ? 1.6 : 4); P.a += P.w * DT; P.x += Math.cos(P.a) * P.v * DT; P.y += Math.sin(P.a) * P.v * DT; const dz = clamp((z - P.z) * 2.6, -2.2, 2.4) * DT; P.z += dz; P.bank += (clamp(P.w * .26, -.85, .85) - P.bank) * DT * 9; P.tip += (clamp(dz / DT * .42, -.5, .5) - P.tip) * DT * 6;
      if (!told && !P.pow && off < 1 && !((P.ask = (P.ask || 0) + 1) % 12)) { const l = strip(); if (l && (l.w < 2.6 || P.ask > 240)) { P.ask = 0; P.mode = 'land'; P.at = l.at; P.mv = { t: 0, T: Math.max(1.5, l.l / 2.0), p: [P.x, P.y], q: l.q, b: P.a, a: l.a, l: l.l, z: P.z }; } }
    }
    function tick() {
      S.t += DT; S.ev.length = 0; if (S.told === null) { for (let i = 0; i < 3 && busy().size < K.length; i++) choose(); }
      if (S.told === null) { if (P.mode === 'down' && S.t - P.since > 1.4 && !games.some(q => q.n === 'launch')) { const k = borrow(P); if (k) start('launch', [k]); } else if (MAIL && !S.mail && S.t > (S.post ?? 5)) { const k = borrow({ x: BOX[0], y: BOX[1] }); if (k) start('mail', [k]); } }
      for (const q of [...games]) if (games.includes(q) && q.it.next().done) { games.splice(games.indexOf(q), 1); if (S.told === null) for (const k of q.cast) { k.down = 0; if (k.toy) { k.toy = 0; k.grip = null; Object.assign(P, { mode: 'air', v: 3, pow: .3 }); } if (k.held >= 0) { const b = drop(k), p = spot(b.r, k.x, k.y, .9, 3, b.i) || [b.x, b.y]; fly(b, ...p, .6, .4, some(), { hops: 1 }); } if (SW.who === k.i) SW.who = -1; SW.hold = SW.who < 0 ? 0 : SW.hold; } }
      for (let i = 0; i < K.length; i++) for (let j = 0; j < i; j++) { const a = K[i], b = K[j]; if (a.down || b.down || SW.who === a.i || SW.who === b.i || a.k === 'jump' && a.f === 2) continue; const dx = a.x - b.x || .01, dy = a.y - b.y, d = hyp(dx, dy); if (d < .62) { const w = Math.min(.03, (.62 - d) / 2) / d; a.x += dx * w; a.y += dy * w; b.x -= dx * w; b.y -= dy * w; } }
      for (const k of K) if (SW.who !== k.i && k.k !== 'jump' && !k.down) for (const b of B) { if (b.by === k.i || k.held === b.i || b.mv && (b.mv.low || b.mv.t < b.mv.T * .25)) continue; const dx = k.x - (b.mv ? b.mv.x1 : b.x), dy = k.y - (b.mv ? b.mv.y1 : b.y) || .01, d = hyp(dx, dy), r = b.r + .2; if (d < r) { const w = Math.min(.045, r - d) / d; if (!inside(k.x + dx * w, k.y + dy * w, .1)) { k.x += dx * w; k.y += dy * w; } } }
      blocks(); swing(); plane(); if (S.told !== null && S.done === null && S.joke === 3 && B.every(b => b.set && !b.mv)) { S.done = S.t; for (const k of K) k.at = undefined; for (const k of [...K].sort((a, b) => Math.abs(a.y - 8) - Math.abs(b.y - 8))) place(k); games = K.map(k => ({ n: 'end', cast: [k], it: finale(k) })); }
      return S;
    }
    if (!from) { SW.who = 0; SW.ph = 1; start('swing', [K[0]], 1); start('toss', [K[1], K[2]], B[1]); start('kick', [K[3]], B[2]); start('roll', [K[4]], B[8]); swing(); }
    return { S, tick, spell, axes };
  }

  // ---- the one the page uses: plays in real time. A second, unseen game runs half a second ahead of it. When it is time to spell that one stops, and from where it stands
  // the spelling is tried out in private, a little each frame, so that by the time the children get there they have a way that works
  const LIMIT = 7.9, LEAD = 30, WORK = 240, bare = s => JSON.parse(JSON.stringify(s));
  function* rate(p) {                               // run it to the end. 0 is perfect
    const { S } = p, t0 = S.t; let bad = 0; while (S.t - t0 < LIMIT && S.done === null) { p.tick(); for (const b of S.blocks) for (const k of S.kids) if (!b.mv && b.by < 0 && S.swing.who !== k.i && hyp(b.x - k.x, b.y - k.y) < b.r + .06) bad += .02; for (let i = 0; i < N; i++) for (let j = 0; j < i; j++) { const a = S.blocks[i], b = S.blocks[j], r = (a.r + b.r) * .72; if ((a.mv || b.mv) && Math.abs(a.z - b.z) < r && hyp(a.x - b.x, a.y - b.y) < r) bad += .04; } yield; }
    return S.done === null ? 100 + S.blocks.filter(b => !b.set).length : bad + Math.max(0, 5.6 - (S.done - t0));
  }
  H.Play = (ground, seed) => {
    const p = Play(ground, seed), ahead = Play(ground, seed); for (let i = 0; i < LEAD; i++) ahead.tick(); let late = 0, wish = null, best = [1e9], s0 = null, now = null, it = null;
    const think = n => { while (n-- > 0) { if (!it) { if (best[0] < .12 || Q.tries > 15 && best[0] < 50 || Q.tries > 50) return; now = [1000 + Q.tries * 77, Math.min(1.5, 1.15 + Math.floor(Q.tries / 3) * .065)]; Q.tries++; const q = Play(ground, 1, bare(s0)); q.spell(...now); it = rate(q); } const r = it.next(); if (r.done) { if (r.value < best[0]) best = [r.value, ...now]; it = null; } } };
    const same = (to, from) => { for (const k in to) if (!(k in from)) delete to[k]; Object.assign(to, from); };      // to the last bit, or the plan and the real thing drift apart
    // a click: the post first, at a run. Both games have to hear of it at the same moment of their own time
    const hurry = s => { s.hurry = 1; if (!s.mail) s.post = Math.min(s.post ?? 5, s.t); }, begin = () => { const s = ahead.S; if (s0 || MAIL && s.t - wish < 30 && !(s.mail && s.mail.t !== null && s.t - s.mail.t >= LAND)) return; s0 = bare(s); Q.began = p.S.t; };
    const Q = { get S() { return p.S; }, axes, LIMIT, tries: 0, get score() { return best[0]; }, asked: null, began: null,      // asked: when somebody clicked. began: when the blocks could start
      run(dt) {
        late = Math.min(late + dt, .1); const ev = [];
        while (late >= DT - 1e-6) { late -= DT; if (s0 && p.S.told === null) { think(WORK); if (p.S.t >= s0.t - 1e-6) { while (best[0] > 50 && Q.tries <= 50) think(WORK); const c = bare(s0); for (const l of ['kids', 'blocks']) p.S[l].forEach((o, i) => same(o, c[l][i])); same(p.S.swing, c.swing); same(p.S.plane, c.plane); p.spell(best[1], best[2]); } } if (wish !== null && !p.S.hurry && p.S.t >= wish - 1e-6) hurry(p.S); p.tick(); if (!s0) { ahead.tick(); if (wish !== null) begin(); } ev.push(...p.S.ev); } return ev;
      },
      spell() { if (wish !== null) return; wish = ahead.S.t; Q.asked = p.S.t; hurry(ahead.S); begin(); } }; return Q;
  };
  Object.assign(H.Play, { WORD, SIZE, SLOT, LAND, axes });
})(typeof window !== 'undefined' ? window : globalThis);
