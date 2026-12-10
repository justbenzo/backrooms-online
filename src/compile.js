// Turns a room description into per-pixel buffers (colour, position, gloss...) plus collision and shadow grids.
// Axes: x runs to the lower right of the screen, y to the lower left, z up. Visible faces: top, +x, +y.
(function (g) {
  const H = g.HUM, { HW, HH, ZH, SUB } = H, PAD = 24;

  H.tile = ch => {                                   // map legend
    if (ch === undefined || ch === ' ') return { t: 'void' };
    if (ch === '#') return { t: 'wall' };
    if (ch === 'o') return { t: 'pillar', in: .14, z: 0 };
    if (ch === 'O') return { t: 'pillar', in: 0, z: 0 };
    if (ch === 'P') return { t: 'pillar', in: .14, z: -2 };        // pillar standing in the deep end
    if (ch === 'Q') return { t: 'pillar', in: .14, z: -.5 };      // pillar standing in shallow water
    if (ch === '=') return { t: 'half', z: 0 };
    if (ch === '_') return { t: 'lip' };                             // low edge, open above: for rooms with a sky
    if (ch === '.') return { t: 'floor', z: 0 };
    if (ch === '~') return { t: 'floor', z: -.5 };
    if (ch === 'w') return { t: 'floor', z: -2 };
    if (ch >= '1' && ch <= '8') return { t: 'floor', z: -.25 * +ch };
    if (ch >= 'a' && ch <= 'f') return { t: 'floor', z: .25 * (ch.charCodeAt(0) - 96) };
    return null;
  };

  // rolling ground: room.hills = [[x, y, radius x, radius y, height], ...]. room.ramps = [[x0, y0, x1, y1, height at the start, at the end, step?], ...], along the long side. With a step height it is a flight of stairs
  H.hill = (room, x, y) => { let z = 0; for (const [cx, cy, rx, ry, h] of room.hills || []) { const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d < 1) z += h * (.5 + .5 * Math.cos(Math.PI * d)); }
    for (const [x0, y0, x1, y1, z0, z1, st] of room.ramps || []) if (x >= x0 && x <= x1 && y >= y0 && y <= y1) { const u = (z1 - z0) * (x1 - x0 > y1 - y0 ? (x - x0) / (x1 - x0) : (y - y0) / (y1 - y0)); z += z0 + (st ? Math.sign(u) * Math.ceil(Math.abs(u) / st - 1e-6) * st : u); } return Math.round(z * 20) / 20; };

  // geometry + logic only (used by the checker too)
  H.layout = room => {
    const th = { ...H.themes[room.theme], ...(room.tweak || {}) }, map = room.map, h = map.length, w = Math.max(...map.map(r => r.length));
    const lg = room.legend || {}, at = (x, y) => { const ch = (map[y] || '')[x]; return lg[ch] || H.tile(ch) || { t: 'void' }; }, open = (x, y) => ['floor', 'pillar', 'half'].includes(at(x, y).t);
    const boxes = [], T = th.wallH, cut = H.mats.cut(th.cutRamp), shell = th.skirt || (() => th.cutRamp[1].map(v => v * 1.6)), base = th.base ?? -.3, wet = th.wz !== undefined;
    const add = (x0, y0, z0, x1, y1, z1, m, o = {}) => boxes.push({ x0, y0, z0, x1, y1, z1, mt: o.mt || m, mx: o.mx || m, my: o.my || m, o });
    const sl = (room.lights || []).find(l => l[0] === 'sun'), sun = sl ? [sl[1], sl[2]].map(v => v / Math.hypot(sl[1], sl[2])) : [-.7, .7];   // a sun's x,y is the way to it, not a place
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const t = at(x, y);
      if (t.t === 'void') continue;
      const out = (a, b) => at(a, b).t === 'void', skirt = { ...(out(x + 1, y) ? { mx: shell } : {}), ...(out(x, y + 1) ? { my: shell } : {}) };
      if (th.hang && (t.t === 'wall' || t.t === 'lip') && (out(x + 1, y) || out(x, y + 1))) for (let k = 0; k < 4; k++) {   // the ragged underside of an island
        const ax = out(x, y + 1), u = ((ax ? x : y) + k / 4) / (ax ? w : h), z = base - th.hang * Math.sin(Math.PI * u) ** .7 * (.55 + .6 * H.noise((ax ? x : y + 40) * 1.3 + k * .33, 2, 5)) - .35 * H.hash(x * 4 + k, y, 6);
        ax ? add(x + k / 4, y, z, x + (k + 1) / 4, y + 1, base, shell, { soft: 1, ghost: 1 }) : add(x, y + k / 4, z, x + 1, y + (k + 1) / 4, base, shell, { soft: 1, ghost: 1 });
      }
      if (t.t === 'lip') { add(x, y, base, x + 1, y + 1, .3, th.wall, { mt: th.ledge || th.floor, wall: 1, ...(th.shell ? skirt : {}) }); continue; }
      if (t.t === 'wall') {
        const near = (out(x + 1, y) || out(x, y + 1) || out(x + 1, y + 1)) && (open(x - 1, y) || open(x, y - 1) || open(x - 1, y - 1));
        const key = (room.lowered || []).some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d);
        const deep = [[1, 0], [0, 1]].some(([a, b]) => (at(x + a, y + b).z ?? 0) < 0);
        add(x, y, deep ? -2.2 : base, x + 1, y + 1, near || key ? th.cut : T, th.wall, { mt: cut, wall: 1, dry: !deep, ...(th.shell ? skirt : {}) });
        continue;
      }
      const under = (t.m === 'pool' || t.z < (th.deep ?? 0)) && th.pool ? th.pool : th.floor, side = th.deep || t.m === 'pool' ? under : th.pool || th.floor;
      const low = Math.min(...[[1, 0], [0, 1]].map(([a, b]) => { const q = at(x + a, y + b); return q.t === 'void' ? Math.min(t.z, -.3) : q.z ?? t.z; }));
      const hz = (a, b) => H.hill(room, a, b), S8 = 1 / SUB, hilly = (room.hills || room.ramps) && t.z >= 0 && [0, .5, 1].some(a => [0, .5, 1].some(b => hz(x + a, y + b)));
      if (!hilly) add(x, y, Math.min(t.z, low) - .05, x + 1, y + 1, t.z, side, { mt: under, floor: 1 });
      else for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) {
        const a = x + (i + .5) * S8, b = y + (j + .5) * S8, slope = ((hz(a - .25, b) - hz(a + .25, b)) * sun[0] + (hz(a, b - .25) - hz(a, b + .25)) * sun[1]) * 1.1;
        add(x + i * S8, y + j * S8, Math.min(t.z, low) - .05, x + (i + 1) * S8, y + (j + 1) * S8, t.z + hz(a, b), side, { mt: under, floor: 1, ...((room.ramps || []).some(r => r[6] && a >= r[0] && b >= r[1] && a <= r[2] && b <= r[3]) ? {} : { soft: 1, sh: slope }) });
      }
      if (th.tuft && t.t === 'floor' && t.z >= 0) th.tuft(x, y, (a, b, z0, z1, d, m) => add(a, b, t.z + hz(a, b) + z0, a + d, b + d, t.z + hz(a, b) + z1, m, { soft: 1, ghost: 1, noshadow: 1 }));
      if (t.t === 'pillar') add(x + t.in, y + t.in, t.z, x + 1 - t.in, y + 1 - t.in, T, th.wall, { mt: cut, wall: 1 });
      if (t.t === 'half') add(x, y, 0, x + 1, y + 1, 1.1, th.wall, { mt: th.ledge || th.floor, wall: 1 });
    }
    for (const [x0, y0, z0, x1, y1, z1] of room.blocks || []) add(x0, y0, z0, x1, y1, z1, th.wall, { unseen: 1 });      // stands in the way and throws a shadow, but is drawn by somebody else (the frog)
    const spots = [], entries = { ...(room.entries || {}) };
    (room.props || []).forEach(([name, x, y, o = {}], i) => {
      const p = H.props[name]; if (!p) throw Error(`${room.id}: unknown prop "${name}"`);
      const [sw, sd] = p.size, cx = x + (o.dir & 1 ? sd : sw) / 2, cy = y + (o.dir & 1 ? sw : sd) / 2;
      const z = o.z0 ?? o.z ?? (p.float ? 0 : Math.max(-9, at(Math.floor(x + .5), Math.floor(y + .5)).z ?? 0) + H.hill(room, cx, cy) - (o.sink || 0));
      const use = H.spotOf(p, o), tag = use ? spots.length + 1 : 0;
      p.make((bx, by, bz, bw, bd, bh, m, q = {}) => add(x + bx, y + by, (p.float ? 0 : z) + bz, x + bx + bw, y + by + bd, (p.float ? 0 : z) + bz + bh, m, { ...q, prop: name, spot: tag }), o, th);
      if (use) spots.push({ id: `${room.id}/p${i}`, x: cx, y: cy, z: z + 1.6, r: 1.05 + Math.max(sw, sd) / 2, name, ...use });
      if (o.id) entries[o.id] = o.dir & 1 ? { x: cx + 1, y: cy, dir: 1 } : { x: cx, y: cy + 1, dir: 7 };   // a doorway standing on the floor
    });
    (room.walls || []).forEach(([name, face, tx, ty, o = {}], i) => {
      const p = H.walls[name]; if (!p) throw Error(`${room.id}: unknown wall item "${name}"`);
      const use = H.spotOf(p, o), tag = use ? spots.length + 1 : 0, wdt = o.w || p.w;                       // tx,ty = wall tile under the item's left edge
      p.make((u, z, bw, bh, out, m, q = {}) => {
        const side = q.side || m, oo = { ...q, prop: name, spot: tag, ghost: !q.solid, deco: 1, ff: face === 'y' ? 2 : 1 };
        if (face === 'y') add(tx + u, ty + 1, z, tx + u + bw, ty + 1 + out, z + bh, m, { ...oo, mx: side });
        else add(tx + 1, ty + 1 - u - bw, z, tx + 1 + out, ty + 1 - u, z + bh, m, { ...oo, my: side });
      }, o, th);
      const s = face === 'y' ? { x: tx + wdt / 2, y: ty + 1.6 } : { x: tx + 1.6, y: ty + 1 - wdt / 2 };
      if (use) spots.push({ id: `${room.id}/w${i}`, ...s, mx: face === 'y' ? s.x : tx + 1, my: face === 'y' ? ty + 1 : s.y, z: o.z !== undefined ? o.z + 1 : 3.0, r: 1.15 + Math.max(0, wdt - 2) / 2, name, ...use });
      if (o.id) entries[o.id] = { x: s.x, y: s.y, dir: face === 'y' ? 7 : 1 };
    });
    (room.gates || []).forEach((q, i) => {           // walk-through openings: [x0,y0,x1,y1] tiles
      spots.push({ id: `${room.id}/g${i}`, gate: q.area, to: q.to, at: q.at, say: q.say, name: 'gate' });
      if (q.id) entries[q.id] = { x: q.spawn[0], y: q.spawn[1], dir: q.dir ?? 0 };
    });

    for (const t of room.tubes || []) H.tubes.posts(t, (x, y) => { const f = at(Math.floor(x), Math.floor(y)); return f.t === 'floor' ? f.z + H.hill(room, x, y) : null; }, add);

    const gw = w * SUB, gh = h * SUB, top = new Float32Array(gw * gh), bot = new Float32Array(gw * gh), fz = new Float32Array(gw * gh).fill(-99), solid = new Uint8Array(gw * gh);
    const each = (b, f) => { const x0 = Math.max(0, Math.round(b.x0 * SUB)), x1 = Math.min(gw, Math.max(x0 + 1, Math.round(b.x1 * SUB))), y0 = Math.max(0, Math.round(b.y0 * SUB)), y1 = Math.min(gh, Math.max(y0 + 1, Math.round(b.y1 * SUB))); for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) f(y * gw + x); };
    for (const b of boxes) if (b.o.floor) each(b, i => { fz[i] = b.z1; });
    for (const b of boxes) if (!b.o.floor) {
      if (!b.o.noshadow && !b.o.deco) each(b, i => { if (b.z1 > top[i]) { const join = top[i] > 0 && b.z0 <= top[i] + .02; if (!join) bot[i] = Math.max(0, b.z0); top[i] = b.z1; } });
      if (!b.o.ghost) each(b, i => { const f = fz[i] < -90 ? 0 : fz[i]; if (b.z1 > f + .3 && b.z0 < f + 1.9) solid[i] = 1; });
    }
    for (const t of room.tubes || []) H.tubes.grid(t, gw, gh, fz, top, bot, solid);
    for (let i = 0; i < solid.length; i++) if (fz[i] < -90 || (wet && fz[i] < th.wz - .64)) solid[i] = 1;

    const lights = (room.lights || []).map(([kind, x, y, o = {}], i) => {
      const d = { panel: { z: T - .05, s: [.95, .34], dir: [0, 0, -1], r: 11, p: 1 }, strip: { z: T - .05, s: [2.0, .12], dir: [0, 0, -1], r: 11, p: 1 }, shaft: { z: 7, s: [.8, .8], dir: [0, 0, -1], r: 16, p: 1.3 }, bulb: { z: 2.0, s: [.2, .2], dir: [0, 0, 0], r: 8, p: 1 }, glow: { z: 1.3, s: [.3, .3], dir: o.face === 'x' ? [1, 0, 0] : [0, 1, 0], r: 6, p: .6 }, under: { z: -1.2, s: [.3, .3], dir: [0, 0, 0], r: 6, p: .7 }, sun: { z: 40 * (o.high ?? 1), s: [1.1, 1.1], dir: [0, 0, 0], r: 400, p: 1 } }[kind];
      if (!d) throw Error(`${room.id}: unknown light "${kind}"`);
      if (kind === 'sun') { const k = 40 / Math.hypot(x, y); x = w / 2 + x * k; y = h / 2 + y * k; }
      const L = { kind, x, y, flag: o.flag, z: o.z ?? d.z, s: o.size || (o.turn ? [d.s[1], d.s[0]] : d.s), dir: d.dir, r: o.r || d.r, p: (o.p ?? d.p) * th.power, c: o.color || th.light, mode: o.mode || 'steady', id: o.id || 'L' + i, under: kind === 'under', ...(o.tune ? { tune: o.tune, part: o.part, step: o.step } : {}) };
      L.k = kind === 'sun' ? L.p * (1600 + L.z * L.z) : L.p * (L.dir[2] < 0 ? L.z * L.z + .6 : kind === 'glow' ? 4.2 : kind === 'bulb' ? 2.7 : 1.6);
      return L;
    });
    return { id: room.id, room, th, w, h, floor: room.items || [], boxes, spots, entries, lights, gw, gh, top, bot, fz, solid, at };
  };

  // what a prop or wall item lets you do: look, go somewhere, hold things, take something to work
  H.spotOf = (p, o) => { const store = o.store === false ? null : p.holds; if (!(o.say || o.to || o.loot || store || o.takes || o.ride || o.sets || o.hold || o.split || o.tune)) return null; return { ...(o.smooth ? { smooth: o.smooth } : {}), ...(o.fork ? { fork: o.fork } : {}), ...(o.pace ? { pace: o.pace } : {}), ...(o.hold ? { hold: o.hold, grace: o.grace, alone: o.alone } : {}), ...(o.split ? { split: o.split, fail: o.fail ?? o.split.fail } : {}), tune: o.tune, part: o.part, ride: o.ride, verb: o.verb, wardrobe: o.wardrobe, pack: o.pack, sets: o.sets, lasts: o.lasts, down: o.down, label: o.label || p.label, say: o.say, to: o.to, at: o.at, key: o.key, need: o.need, shut: o.shut, oneway: o.oneway, takes: o.takes, flag: o.flag, done: o.done, store: store || (o.loot || o.split ? { cap: 10 } : null), loot: o.loot }; };

  H.compile = room => {
    const L = H.layout(room), { w, h, th, boxes, lights, gw, gh, top, bot, fz } = L;
    let maxZ = th.wallH, minZ = 0; for (const b of boxes) { if (b.z1 > maxZ) maxZ = b.z1; if (b.z0 < minZ) minZ = b.z0; }
    const ox = h * HW + PAD, oy = PAD + Math.ceil(maxZ * ZH), PW = (w + h) * HW + PAD * 2, PH = oy + (w + h) * HH + PAD + (th.hang ? Math.ceil(-minZ * ZH) : 0), N = PW * PH;
    const dep = new Float32Array(N).fill(-1e9), id = new Int32Array(N).fill(-1), face = new Uint8Array(N), pos = new Float32Array(N * 4), alb = new Uint8Array(N * 4), mis = new Uint8Array(N * 4);
    const c = { a: 0, b: 0, la: 0, lb: 0, lw: 0, lh: 0, f: 0, e: 0, g: 0 }, e = 1e-4;
    const setc = (b, f, x, y, z) => {
      c.f = f; c.e = c.g = 0;
      if (f === 0) { c.a = Math.floor(x * 16 + e); c.b = Math.floor(y * 16 + e); c.la = Math.floor((x - b.x0) * 16 + e); c.lb = Math.floor((y - b.y0) * 16 + e); c.lw = Math.round((b.x1 - b.x0) * 16); c.lh = Math.round((b.y1 - b.y0) * 16); }
      else { const al = f === 2 ? x : -y; c.a = Math.floor(al * 16 + e); c.b = Math.floor(z * 20 + e); c.la = Math.floor((f === 2 ? x - b.x0 : b.y1 - y) * 16 + e); c.lb = Math.floor((z - b.z0) * 20 + e); c.lw = Math.round((f === 2 ? b.x1 - b.x0 : b.y1 - b.y0) * 16); c.lh = Math.round((b.z1 - b.z0) * 20); }
    };
    const matOf = (b, f) => f === 0 ? b.mt : f === 1 ? b.mx : b.my;
    boxes.forEach((b, bi) => {
      if (b.o.unseen) return;
      for (let f = 0; f < 3; f++) {
        if (b.o.skin && f !== b.o.ff) continue;
        const zs = f ? [b.z0, b.z1] : [b.z1, b.z1], xs = f === 1 ? [b.x1, b.x1] : [b.x0, b.x1], ys = f === 2 ? [b.y1, b.y1] : [b.y0, b.y1];
        const px0 = Math.max(0, Math.floor((xs[0] - ys[1]) * HW + ox) - 1), px1 = Math.min(PW - 1, Math.ceil((xs[1] - ys[0]) * HW + ox) + 1);
        const py0 = Math.max(0, Math.floor((xs[0] + ys[0]) * HH - zs[1] * ZH + oy) - 1), py1 = Math.min(PH - 1, Math.ceil((xs[1] + ys[1]) * HH - zs[0] * ZH + oy) + 1);
        for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
          const u = (px + .5 - ox) / HW, v = py + .5 - oy; let x, y, z;
          if (f === 0) { z = b.z1; const s = (v + z * ZH) / HH; x = (s + u) / 2; y = (s - u) / 2; if (x < b.x0 || x >= b.x1 || y < b.y0 || y >= b.y1) continue; }
          else if (f === 1) { x = b.x1; y = x - u; z = ((x + y) * HH - v) / ZH; if (y < b.y0 || y >= b.y1 || z < b.z0 || z >= b.z1) continue; }
          else { y = b.y1; x = y + u; z = ((x + y) * HH - v) / ZH; if (x < b.x0 || x >= b.x1 || z < b.z0 || z >= b.z1) continue; }
          const i = py * PW + px, d = x + y; if (d <= dep[i]) continue;
          if (b.o.skin) { setc(b, f, x, y, z); if (!matOf(b, f)(c)) continue; }
          dep[i] = d; id[i] = bi; face[i] = f; pos[i * 4] = x; pos[i * 4 + 1] = y; pos[i * 4 + 2] = z;
        }
      }
    });
    const tubes = room.tubes || [], first = boxes.length, round = tubes.length ? H.tubes.draw(tubes, { PW, PH, ox, oy, dep, id, face, pos, first }) : null, nrm = round && new Uint8Array(N * 4), runs = [];   // round things: they bring their own normals
    if (round) { L.boxes = [...boxes]; for (const t of tubes) boxes.push({ x0: 0, y0: 0, z0: 0, x1: 9, y1: 9, z1: 9, o: { prop: 'tube', tube: t, ghost: 1 } }); }
    const grp = Object.fromEntries(lights.map((l, i) => [l.id, i + 1])), col = new Float32Array(N * 3), wz = th.wz ?? -99; let lost = 0;
    for (let i = 0; i < N; i++) {
      if (id[i] < 0) { pos[i * 4 + 3] = 64; continue; }
      if (face[i] === 3) {
        const [nx, ny, nz, s, A, kind, ti] = round.get(i), l = Math.hypot(nx, ny, nz) || 1, n = [nx / l, ny / l, nz / l], z = pos[i * 4 + 2], wet = z < wz - .01, t = tubes[ti]; c.t = H.tubes.build(t).at(s).t;
        const q = H.tubes.paint(t, n, s, A, kind, c, i % PW, Math.floor(i / PW)); col[i * 3] = q[0]; col[i * 3 + 1] = q[1]; col[i * 3 + 2] = q[2]; for (let k = 0; k < 3; k++) nrm[i * 4 + k] = Math.round(n[k] * 127 + 128);
        pos[i * 4 + 3] = 3 + (wet ? 4 : 0) + (kind ? 16 : 0); mis[i * 4 + 1] = wet ? 158 : 0; if (c.flow && !wet) runs.push(i, Math.floor(s * 16) & 255, Math.floor(A * 9) & 255, c.flow); continue;
      }
      const b = boxes[id[i]], f = face[i]; setc(b, f, pos[i * 4], pos[i * 4 + 1], pos[i * 4 + 2]); c.sh = b.o.sh || 0;
      const q = matOf(b, f)(c) || (lost++, [255, 0, 255]); col[i * 3] = q[0]; col[i * 3 + 1] = q[1]; col[i * 3 + 2] = q[2];
      const water = pos[i * 4 + 2] < wz - .01 && !b.o.dry;
      const cutTop = f === 0 && b.o.wall && b.mt !== (th.ledge || th.floor);
      const roll = b.o.soft && !b.o.ghost; pos[i * 4 + 3] = (roll ? 0 : f) + (water ? 4 : 0) + (cutTop ? 8 : 0);               // the object number is added above bit 7 at the end
      mis[i * 4] = c.e * 255; mis[i * 4 + 1] = (water ? .62 : f === 0 && !cutTop ? c.g : c.g * .0) * 255; mis[i * 4 + 3] = b.o.grp ? grp[b.o.grp] || 0 : 0;
    }
    // line work: dark line on a silhouette, light line on an outer corner, dark line where things meet the floor
    const mul = (i, k) => { col[i * 3] *= k; col[i * 3 + 1] *= k; col[i * 3 + 2] *= k; };
    const K = new Float32Array(N).fill(1);
    for (let y = 1; y < PH - 1; y++) for (let x = 1; x < PW - 1; x++) {
      const i = y * PW + x; if (id[i] < 0 || mis[i * 4] > 60) continue;
      const f = face[i], d = dep[i], up = i - PW, dn = i + PW, lf = i - 1, rt = i + 1, cutT = pos[i * 4 + 3] & 8;
      if (cutT) { for (const j of [up, dn, lf, rt]) if (id[j] >= 0 && !(pos[j * 4 + 3] & 8)) K[i] = 2.1; continue; }
      let sil = 0; for (const j of [up, lf, rt]) if (d - dep[j] > .42 && !(pos[j * 4 + 3] & 8)) sil = 1;
      const bb = boxes[id[i]], soft = bb.o.soft, both = j => soft && boxes[id[j]].o.soft, thin = Math.min(bb.x1 - bb.x0, bb.y1 - bb.y0, bb.z1 - bb.z0) < .11 && Math.min(bb.x1 - bb.x0, bb.y1 - bb.y0) < .11;
      if (sil && (thin || soft)) K[i] = thin ? 1 : .86; else if (sil && bb.o.prop) K[i] = .42; else if (sil) K[i] = .62;
      else if (f === 0) { for (const j of [up, lf, rt]) if (face[j] !== 0 && Math.abs(dep[j] - d) < .3 && pos[j * 4 + 2] >= pos[i * 4 + 2] - .05 && !both(j)) K[i] = .58; if (face[dn] !== 0 && id[dn] >= 0 && Math.abs(dep[dn] - d) < .3 && pos[dn * 4 + 2] < pos[i * 4 + 2] && !soft) K[i] = 1.22; }
      else if (soft) K[i] = 1;
      else if (f === 2 && face[rt] === 1 && Math.abs(dep[rt] - d) < .3 && pos[rt * 4] >= pos[i * 4]) K[i] = 1.18;
      else if (f === 1 && face[rt] === 2 && Math.abs(dep[rt] - d) < .3) K[i] = .70;
    }
    // ambient occlusion from the height grid
    const dirs = []; for (let k = 0; k < 14; k++) { const a = k * 2.39996, zz = (k + .5) / 14, r = Math.sqrt(1 - zz * zz); dirs.push([Math.cos(a) * r, Math.sin(a) * r, zz]); }
    const inside = (x, y, z) => { const gx = Math.floor(x * SUB), gy = Math.floor(y * SUB); if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return 0; const j = gy * gw + gx; return (z < top[j] && z > bot[j]) || (fz[j] > -90 && z < fz[j]) ? 1 : 0; };
    for (let i = 0; i < N; i++) {
      if (id[i] < 0) continue; const bo = boxes[id[i]].o, f = bo.soft && !bo.ghost ? 0 : face[i], X = pos[i * 4], Y = pos[i * 4 + 1], Z = pos[i * 4 + 2]; let o = 0;
      if (f === 3) { const n = [0, 1, 2].map(k => (nrm[i * 4 + k] - 128) / 127); for (const d of dirs) { const k = 2 * Math.min(0, d[0] * n[0] + d[1] * n[1] + d[2] * n[2]), v = [d[0] - k * n[0], d[1] - k * n[1], d[2] - k * n[2]]; for (const r of [.28, .75]) if (inside(X + n[0] * .16 + v[0] * r, Y + n[1] * .16 + v[1] * r, Z + n[2] * .16 + v[2] * r)) { o += r < .5 ? 1 : .6; break; } } }
      else if (!(pos[i * 4 + 3] & 8)) for (const d of dirs) { const [a, b, q] = f === 0 ? d : f === 1 ? [d[2], d[0], d[1]] : [d[0], d[2], d[1]]; for (const r of [.28, .75]) if (inside(X + a * r + (f === 1) * .03, Y + b * r + (f === 2) * .03, Z + q * r + (f === 0) * .03)) { o += r < .5 ? 1 : .6; break; } }
      const k = K[i]; alb[i * 4] = Math.min(255, col[i * 3] * k); alb[i * 4 + 1] = Math.min(255, col[i * 3 + 1] * k); alb[i * 4 + 2] = Math.min(255, col[i * 3 + 2] * k);
      alb[i * 4 + 3] = 255 * Math.max(.25, 1 - 1.05 * o / dirs.length);
    }
    // mirror lookup: for a shiny floor the reflected ray climbs straight up the screen, 32 px per unit
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = y * PW + x; if (id[i] < 0 || !mis[i * 4 + 1]) continue;
      let sd = dep[i]; const uw = pos[i * 4 + 3] & 4; if (uw) sd += 2 * (wz - pos[i * 4 + 2]) / .8;
      for (let k = 2; k < (round ? 250 : 150) && y - k >= 0; k++) { const j = i - k * PW; const ray = sd - k / 16; if (id[j] >= 0 && dep[j] >= ray - .02 && dep[j] < ray + .45 && !(uw && (pos[j * 4 + 3] & 4))) {   // past .45 the ray went behind it, not into it
        if (!(pos[j * 4 + 3] & 8)) mis[i * 4 + 2] = k; break; } }
    }
    for (let k = 0; k < runs.length; k += 4) { const i = runs[k] * 4; mis[i + 1] = runs[k + 3] * 255; mis[i + 2] = runs[k + 1]; mis[i + 3] = runs[k + 2]; }      // running water: how strong, how far down, which thread of it
    const hg = new Uint8Array(gw * gh * 4); for (let i = 0; i < gw * gh; i++) { hg[i * 4] = Math.min(255, Math.round(top[i] * 50)); hg[i * 4 + 1] = Math.round(bot[i] * 50); hg[i * 4 + 2] = fz[i] < -90 ? 125 : Math.min(255, Math.round((fz[i] + 2.5) * 50)); if (fz[i] > 2.6 && top[i] <= fz[i]) { hg[i * 4] = Math.min(255, Math.round(fz[i] * 50)); hg[i * 4 + 1] = 0; } hg[i * 4 + 3] = 255; }
    const bb = [PW, PH, 0, 0]; for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) if (id[y * PW + x] >= 0) { if (x < bb[0]) bb[0] = x; if (x > bb[2]) bb[2] = x; if (y < bb[1]) bb[1] = y; if (y > bb[3]) bb[3] = y; }
    for (let i = 0; i < N; i++) if (id[i] >= 0 && boxes[id[i]].o.spot) pos[i * 4 + 3] += boxes[id[i]].o.spot * 128;
    return Object.assign(L, { bb, PW, PH, ox, oy, alb, pos, mis, hg, nrm, lost });
  };
})(typeof window !== 'undefined' ? window : globalThis);
