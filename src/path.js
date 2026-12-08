// The floor as numbers: what stops you, what stops sight, how light falls, and the way from here to there.
// Everything takes the compiled room first, so the player, entities, the opening and the tests share it. No DOM.
(function (g) {
  const H = g.HUM, S = H.SUB, N = H.grid = { RAD: .27, RAYS: 512, FAR: 18 };
  N.px = (q, x, y, z) => [Math.round((x - y) * H.HW + q.ox), Math.round((x + y) * H.HH - z * H.ZH + q.oy)];
  N.cell = (q, x, y) => { const a = Math.floor(x * S), b = Math.floor(y * S); return a < 0 || b < 0 || a >= q.gw || b >= q.gh ? -1 : b * q.gw + a; };
  N.floor = (q, x, y) => { const i = N.cell(q, x, y); return i < 0 || q.fz[i] < -90 ? -99 : q.fz[i]; };
  // a circle against solid cells. Returns the offset to the nearest point that is in the way
  N.hit = (q, x, y, r = N.RAD) => { const a0 = Math.floor((x - r) * S), a1 = Math.floor((x + r) * S), b0 = Math.floor((y - r) * S), b1 = Math.floor((y + r) * S); for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const o = a < 0 || b < 0 || a >= q.gw || b >= q.gh || q.solid[b * q.gw + a]; if (!o) continue; const nx = Math.max(a / S, Math.min(x, (a + 1) / S)) - x, ny = Math.max(b / S, Math.min(y, (b + 1) / S)) - y; if (nx * nx + ny * ny < r * r) return [nx, ny]; } return null; };
  // one step, sliding along whatever is in the way. m has x and y. Returns how far it went
  N.step = (q, m, dx, dy, R = N.RAD) => {
    const z = N.floor(q, m.x, m.y); let x = m.x + dx, y = m.y + dy;
    for (let k = 0; k < 6; k++) { const h = N.hit(q, x, y, R); if (!h) break; const l = Math.hypot(...h) || 1e-3, p = (R - l) + .002; x -= h[0] / l * p; y -= h[1] / l * p; }
    if (N.hit(q, x, y, R - .03)) { if (!N.hit(q, m.x + dx, m.y, R)) { x = m.x + dx; y = m.y; } else if (!N.hit(q, m.x, m.y + dy, R)) { x = m.x; y = m.y + dy; } else return 0; }
    if (Math.abs(N.floor(q, x, y) - z) > .3) return 0;
    const d = Math.hypot(x - m.x, y - m.y); m.x = x; m.y = y; return d;
  };
  N.walkable = (q, x, y, r) => N.floor(q, x, y) > -90 && !N.hit(q, x, y, r);
  N.walkLine = (q, a, b, r) => {
    if (![a.x, a.y, b.x, b.y].every(Number.isFinite) || !N.walkable(q, a.x, a.y, r)) return false;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / .12)); let z = N.floor(q, a.x, a.y);
    for (let i = 1; i <= n; i++) {
      const x = a.x + (b.x - a.x) * i / n, y = a.y + (b.y - a.y) * i / n, f = N.floor(q, x, y);
      if (!N.walkable(q, x, y, r) || Math.abs(f - z) > .3) return false; z = f;
    }
    return true;
  };
  // could someone have walked from a to b in a tenth of a second or so? They send rounded places, and may have gone round a corner in between
  N.stepped = (q, a, b) => {
    const r = .17, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy); if (N.walkLine(q, a, b, r)) return true; if (l < .02) return N.walkable(q, b.x, b.y, r);
    for (const k of [.12, -.12, .25, -.25, .4, -.4]) { const m = { x: a.x + dx / 2 - dy / l * k, y: a.y + dy / 2 + dx / l * k }; if (N.walkLine(q, a, m, r) && N.walkLine(q, m, b, r)) return true; } return false;
  };
  // facing: 0 is towards the camera, then every eighth turn towards screen right. `turn` is the same thing as an angle on the floor
  N.dir = (dx, dy) => (Math.round(Math.atan2(dx - dy, dx + dy) / (Math.PI / 4)) + 8) % 8;
  N.turn = d => Math.PI / 4 - d * Math.PI / 4;
  N.apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  // can a point see another? Only things taller than `tall` get in the way
  N.clear = (q, ax, ay, bx, by, tall = 1.6) => { const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d * S), z = Math.max(N.floor(q, ax, ay), -1); for (let k = 1; k < n; k++) { const i = N.cell(q, ax + (bx - ax) * k / n, ay + (by - ay) * k / n); if (i >= 0 && q.top[i] > z + tall && q.bot[i] < z + tall) return false; } return true; };
  // how far you can see in every direction, over two heights: [past head height, past a torch held at the waist] for each ray
  N.rays = (q, x, y, out) => {
    const n = N.RAYS, st = 1 / S, z = Math.max(N.floor(q, x, y), -1), hi = z + 1.6, lo = z + .85;
    for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, dx = Math.cos(a) * st * .7, dy = Math.sin(a) * st * .7; let u = x, v = y, A = 0, B = 0, d = 0; while (d < N.FAR) { u += dx; v += dy; d += st * .7; const c = N.cell(q, u, v); if (c < 0) continue; const t = q.top[c], b = q.bot[c]; if (!B && t > lo && b < lo) B = d; if (t > hi && b < hi) { A = d; break; } } out[k * 2] = A || N.FAR; out[k * 2 + 1] = B || A || N.FAR; }
    return out;
  };
  // how much of a light reaches a point, from 0 to 1, and how bright that point is with the lights at the strengths given
  N.vis = (q, l, x, y, z) => { let o = 0; for (const [a, b] of [[0, 0], [.2, -.2], [-.2, .2]]) { let hit = 0; const dx = l.x - x - a, dy = l.y - y - b, dz = l.z - z, n = 28, m = dz > 0 ? Math.min(1, (5.1 - z) / dz) : 1; for (let k = 1; k < n; k++) { const t = k / n * m, i = N.cell(q, x + a + dx * t, y + b + dy * t), w = z + dz * t; if (i >= 0 && w < q.top[i] && w > q.bot[i]) { hit = 1; break; } } o += 1 - hit; } return o / 3; };
  N.reach = (q, x, y, z) => q.lights.map(l => { if (l.kind === 'sun') return 1; const d = [l.x - x, l.y - y, l.z - z], r = Math.hypot(...d), w = Math.max(0, 1 - (r / l.r) ** 4); if (!w || l.z < -2) return 0; const lobe = l.dir.some(Boolean) ? Math.max(0, -(d[0] * l.dir[0] + d[1] * l.dir[1] + d[2] * l.dir[2]) / r) : 1; return lobe ? N.vis(q, l, x, y, z) * lobe * w * w * l.k / (r * r + .8) * (.3 + .7 * Math.max(0, d[2] / r)) : 0; });
  N.bright = (reach, pw) => reach.reduce((s, v, i) => s + v * pw[i], 0);

  // A* on quarter tiles. o: near (how close is close enough), r (body), ok(x, y) -> false to keep out of somewhere, max (give up after)
  const G = 4, c = v => (v + .5) / G, grids = new WeakMap();
  N.free = (q, a, b, r = .28) => { let m = grids.get(q); if (!m) grids.set(q, m = {}); const f = m[r] || (m[r] = new Int8Array(q.w * G * q.h * G)), i = b * q.w * G + a; if (a < 0 || b < 0 || a >= q.w * G || b >= q.h * G) return false; if (!f[i]) f[i] = N.hit(q, c(a), c(b), r) || N.floor(q, c(a), c(b)) < -90 ? -1 : 1; return f[i] > 0; };
  N.route = (q, from, to, o = {}) => {
    const gw = q.w * G, id = (a, b) => b * gw + a, near = o.near ?? .2, okay = (a, b) => N.free(q, a, b, o.r) && (!o.ok || o.ok(c(a), c(b)));
    let sa = Math.floor(from.x * G), sb = Math.floor(from.y * G); if (!N.free(q, sa, sb, o.r)) { let best = null; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (N.free(q, sa + a, sb + b, o.r)) { const d = Math.hypot(c(sa + a) - from.x, c(sb + b) - from.y); if (!best || d < best[0]) best = [d, sa + a, sb + b]; } if (!best) return null; sa = best[1]; sb = best[2]; }
    const cost = new Map([[id(sa, sb), 0]]), back = new Map(), open = [[0, sa, sb]], done = new Set(); let end = null, n = 0;
    const push = e => { let i = open.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (open[p][0] <= e[0]) break; open[i] = open[p]; i = p; } open[i] = e; }, pop = () => { const t = open[0], e = open.pop(); if (open.length) { let i = 0; for (; ;) { let k = i * 2 + 1; if (k >= open.length) break; if (k + 1 < open.length && open[k + 1][0] < open[k][0]) k++; if (open[k][0] >= e[0]) break; open[i] = open[k]; i = k; } open[i] = e; } return t; };
    while (open.length && n++ < (o.max || 1e5)) {
      const [, a, b] = pop(), i = id(a, b); if (done.has(i)) continue; done.add(i); if (Math.hypot(c(a) - to.x, c(b) - to.y) < near) { end = [a, b]; break; }
      for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) {
        if ((!x && !y) || !okay(a + x, b + y) || (x && y && (!okay(a + x, b) || !okay(a, b + y)))) continue; const z = N.floor(q, c(a), c(b)), z2 = N.floor(q, c(a + x), c(b + y)); if (Math.abs(z - z2) > .3) continue;
        if (x && y) { const p = N.floor(q, c(a + x), c(b)), w = N.floor(q, c(a), c(b + y)); if ([z, z2].some(v => Math.abs(v - p) > .3 || Math.abs(v - w) > .3)) continue; }
        const j = id(a + x, b + y), k = cost.get(i) + Math.hypot(x, y); if (k < (cost.get(j) ?? 1e9)) { cost.set(j, k); back.set(j, [a, b]); push([k + Math.hypot(c(a + x) - to.x, c(b + y) - to.y) * G, a + x, b + y]); }
      }
    }
    if (!end) return null; const pts = []; let p = end; while (p) { pts.unshift([c(p[0]), c(p[1])]); p = back.get(id(...p)); } return pts;
  };
  // everywhere that can be walked to from a point, as quarter-tile centres
  N.around = (q, from, o = {}) => { const gw = q.w * G, seen = new Set(), st = [[Math.floor(from.x * G), Math.floor(from.y * G)]], out = []; seen.add(st[0][1] * gw + st[0][0]); while (st.length) { const [a, b] = st.shift(); out.push([c(a), c(b)]); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (b + y) * gw + a + x; if (seen.has(i) || !N.free(q, a + x, b + y, o.r) || Math.abs(N.floor(q, c(a), c(b)) - N.floor(q, c(a + x), c(b + y))) > .3 || (o.within && Math.hypot(c(a + x) - from.x, c(b + y) - from.y) > o.within)) continue; seen.add(i); st.push([a + x, b + y]); } } return out; };
  // somewhere to sit down out of the way: back to a wall or something solid, nearest first. hide: anything waist high will do, and the darker the better
  N.rest = (q, from, hide) => {
    let best = null; for (const [x, y] of N.around(q, from, { within: 5 })) {
      const z = N.floor(q, x, y); if (q.th.wz !== undefined && z < q.th.wz - .05) continue; if (q.spots.some(s => s.to && Math.hypot(s.x - x, s.y - y) < 1.5)) continue;
      for (const [d, dx, dy] of [[1, -1, 0], [7, 0, -1], [0, -.71, -.71], [2, -.71, .71], [6, .71, -.71], [3, 0, 1], [5, 1, 0]]) {
        let u = 0; while (u < .5 && !N.hit(q, x + dx * (u + .03), y + dy * (u + .03))) u += .03; if (u >= .5) continue; const px = x + dx * u, py = y + dy * u;   // back up until something stops you
        let n = 0; for (const v of [-.2, 0, .2]) { const i = N.cell(q, px + dx * .4 - dy * v, py + dy * .4 + dx * v); if (i >= 0 && q.solid[i] && q.top[i] > z + (hide ? .7 : 1.1)) n++; } if (n < 3) continue;
        let open = 1; for (let t = .5; t < 3; t += .12) { const i = N.cell(q, px + t, py + t), w = z + .6 + .8 * t; if (i >= 0 && w < q.top[i] && w > q.bot[i]) { open = 0; break; } }
        const s = Math.hypot(px - from.x, py - from.y) + (d === 1 || d === 7 ? 0 : d === 0 ? .6 : 5) + (open ? 0 : 5); if (!best || s < best.s) best = { s, x: px, y: py, dir: d };
      }
    } return best || { x: from.x, y: from.y, dir: 0 };
  };
})(typeof window !== 'undefined' ? window : globalThis);
