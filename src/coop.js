// Shared set-piece rules. The caller supplies the room, clock, players and save data.
(function (g) {
  const H = g.HUM, C = H.coop = {}, clip = (v, a, b) => Math.max(a, Math.min(b, v));
  const gap = .65, near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const length = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const mix = (a, b, t) => a + (b - a) * t;
  const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const on = (flags, k, t) => flags?.[k] === true || flags?.[k] === 1 || flags?.[k] > t;
  C.near = near;
  C.path = (pts, end, start) => {
    pts = pts.filter((p, i) => !i || length(p, pts[i - 1]) > 1e-5);
    if (pts.length < 2) return null;
    const at = (u, tangent) => {
      const i = Math.min(pts.length - 2, Math.floor(u)), t = u - i, a = pts[i], b = pts[i + 1], p = pts[i - 1], q = pts[i + 2];
      return a.map((v, k) => {
        const w = b[k], m = p ? (w - p[k]) / 2 : start ? start[k] : w - v, n = q ? (q[k] - v) / 2 : end ? end[k] : w - v;
        const c = 3 * (w - v) - 2 * m - n, d = 2 * (v - w) + m + n;
        return tangent ? m + t * (2 * c + 3 * t * d) : v + t * (m + t * (c + t * d));
      });
    };
    const arc = [0]; let p = pts[0];
    for (let i = 1; i <= (pts.length - 1) * 32; i++) { const q = at(i / 32); arc.push(arc[i - 1] + length(p, q)); p = q; }
    return { arc, at, len: arc[arc.length - 1] };
  };
  C.sample = (path, s, back) => {
    const { arc, at, len } = path; s = clip(back ? len - s : s, 0, len);
    let a = 0, b = arc.length - 1;
    while (b - a > 1) { const i = (a + b) >> 1; if (arc[i] <= s) a = i; else b = i; }
    const u = (a + (s - arc[a]) / (arc[b] - arc[a] || 1)) / 32, [x, y, z] = at(u), [dx, dy, dz] = at(u, true).map(v => back ? -v : v);
    return { x, y, z, heading: Math.hypot(dx, dy) > 1e-5 ? Math.atan2(dy, dx) : null, slope: dz / (Math.hypot(dx, dy, dz) || 1) };
  };
  C.fork = (path, pts, fork) => {
    const k = fork.at, joint = pts[k], u = pts.slice(0, k + 1).filter((p, i) => !i || length(p, pts[i - 1]) > 1e-5).length - 1;
    const next = fork.shut.find(p => length(joint, p) > 1e-5);
    if (!next || u < 0 || u * 32 >= path.arc.length - 1) return null;
    const tangent = path.at(u, true), dot = tangent.reduce((n, v, i) => n + v * (next[i] - joint[i]), 0);
    const shut = C.path([joint, ...fork.shut], null, dot > 1e-8 ? tangent : null);
    return { at: path.arc[u * 32], need: fork.need, shut };
  };
  C.rideState = r => {
    if (!r) return null;
    const along = r.branch === 'shut' ? r.fork.at : Math.max(0, r.s), s = r.back ? r.path.len - along : along;
    return { ride: r.id, s, v: r.v, slope: r.slope || 0, branch: r.branch ?? null, branchAt: r.branchAt ?? null };
  };
  const rideSample = r => r.branch === 'shut' ? C.sample(r.fork.shut, r.s - r.fork.at) : C.sample(r.path, r.s, r.back);
  C.ride = (q, s, p) => {
    const from = [p.x, p.y, p.z], back = !s.fork && !s.down && length(from, s.ride[s.ride.length - 1]) < length(from, s.ride[0]);
    if (!s.smooth) {
      const points = back ? [...s.ride].reverse() : s.ride, lead = length(from, points[0]), len = points.slice(1).reduce((n, at, i) => n + length(at, points[i]), 0);
      return { id: s.id, back, path: { len }, pts: [from, ...points], k: 1, s: -lead, v: 1.5, entered: false, heading: null };
    }
    const paths = q.ridePaths || (q.ridePaths = new Map());
    if (!paths.has(s.id)) {
      const pts = [...s.ride], ends = s.down || s.fork ? [pts.length - 1] : [0, pts.length - 1];
      for (const i of ends) {
        const [x, y, z] = pts[i], f = H.grid.floor(q, x, y);
        if (!H.grid.walkable(q, x, y) || Math.abs(f - z) > .15) return null;
        pts[i] = [x, y, f];
      }
      const path = C.path(pts);
      if (path && s.fork) {
        const shut = [...s.fork.shut], [x, y, z] = shut.at(-1) || [], f = H.grid.floor(q, x, y);
        if (![x, y, z].every(Number.isFinite) || !H.grid.walkable(q, x, y) || Math.abs(f - z) > .15) return null;
        shut[shut.length - 1] = [x, y, f];
        path.fork = C.fork(path, pts, { ...s.fork, shut });
        if (!path.fork) return null;
      }
      paths.set(s.id, path);
    }
    const path = paths.get(s.id); if (!path) return null;
    const start = C.sample(path, 0, back), end = [start.x, start.y, start.z], d = length(from, end); if (d > 3) return null;
    const tangent = path.at((path.arc.length - 1) / 32 * +back, true), l = Math.hypot(...tangent);
    const lead = d < 1e-5 ? null : C.path([from, end], tangent.map(v => v / (l || 1) * d * (back ? -1 : 1)));
    return { id: s.id, path, fork: path.fork, back, s: 0, v: 1.5, pace: s.pace || 1, lead, along: 0, entered: false, heading: null };
  };
  const legacy = (p, stop, dt, update) => {
    const r = p.ride, a = r.pts[r.k - 1], b = r.pts[r.k], dx = b[0] - p.x, dy = b[1] - p.y, dz = b[2] - p.z, l = Math.hypot(dx, dy, dz);
    const fall = (a[2] - b[2]) / Math.max(.05, Math.hypot(b[0] - a[0], b[1] - a[1]));
    r.v = fall > .2 ? Math.min(9, r.v + fall * 7 * dt) : fall > -.2 ? Math.max(1.6, r.v - 6 * dt) : 1.3;
    const step = Math.min(l, r.v * dt, Math.max(0, stop - r.s)), heading = Math.hypot(dx, dy) > .05 ? Math.atan2(dy, dx) : r.heading, t = l ? step / l : 1;
    r.heading = heading; r.slope = l ? dz / l : 0; r.s += step; update(p, { x: mix(p.x, b[0], t), y: mix(p.y, b[1], t), z: mix(p.z, b[2], t), heading });
    if (step >= l - 1e-8) { r.entered = true; return ++r.k === r.pts.length; }
    return false;
  };
  const follow = (r, at, dt) => {
    const h = at.heading; r.slope = at.slope;
    if (h != null) r.heading = r.heading == null ? h : r.heading + clip(angle(r.heading, h), -11 * dt, 11 * dt);
    return { ...at, heading: r.heading };
  };
  C.rides = (ps, dt, update, done, flags = {}, t = 0, forked = () => {}) => {
    const riders = ps.filter(p => p.ride).sort((a, b) => +b.ride.entered - +a.ride.entered || +!!b.ride.started - +!!a.ride.started || b.ride.s - a.ride.s), ahead = new Map();
    for (const p of riders) {
      let step = dt; const r = p.ride, queue = ahead.get(r.id) || {}; ahead.set(r.id, queue);
      const limit = (branch, end) => {
        const f = queue[branch || 'trunk'];
        return f ? f.back !== r.back ? -1 : Math.min(end, f.s - gap) : end;
      };
      const length = () => r.branch === 'shut' ? r.fork.at + r.fork.shut.len : r.path.len;
      const end = () => r.fork && !r.branch ? r.fork.at : length();
      const stop = limit(r.branch, end());
      if (!r.entered && stop < Math.min(gap, end())) continue;
      r.started = true;
      if (r.pts) { const finished = legacy(p, stop, dt, update); queue.trunk = r; if (finished) done(p); continue; }
      if (!r.entered && r.lead) {
        const travel = Math.min(r.lead.len - r.along, r.v * step); r.along += travel; step -= travel / r.v;
        update(p, follow(r, C.sample(r.lead, r.along), travel / r.v));
        if (r.along < r.lead.len) { queue.trunk = { back: r.back, s: 0 }; continue; }
      }
      r.entered = true;
      while (step > 1e-8) {
        const q = rideSample(r), v = clip(r.v + ((2.4 - 17 * q.slope) * r.pace - .8 * r.v) * step, 1.25, 12);
        let stop = limit(r.branch, end());
        if (r.fork && !r.branch && [queue.open, queue.shut].some(f => f && f.s < r.fork.at + gap)) stop = Math.min(stop, r.fork.at - gap);
        const next = Math.max(r.s, Math.min(r.s + v * step, stop));
        if (r.fork && !r.branch && next >= r.fork.at && stop >= r.fork.at) {
          const used = (next - r.s) / v; step -= used; r.s = next; r.v = v;
          update(p, follow(r, rideSample(r), used));
          r.branchAt = t - step; r.branch = on(flags, r.fork.need, r.branchAt) ? 'open' : 'shut';
          forked(p, r.branchAt);
          continue;
        }
        r.v = Math.min(v, (next - r.s) / step); r.s = next;
        update(p, follow(r, rideSample(r), step));
        break;
      }
      queue[r.branch || 'trunk'] = r;
      if (r.s >= length()) done(p);
    }
  };

  const N = () => H.grid, rect = (b, x, y) => x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3];
  C.current = (q, x, y, flags, t = 0) => {
    let dx = 0, dy = 0;
    for (const f of q.room.flows || []) if (x >= f[0] && y >= f[1] && x < f[2] && y < f[3] && !(f[6] && on(flags, f[6], t))) { dx += f[4]; dy += f[5]; }
    return [dx, dy];
  };
  // Only build a reachable floor map if somebody actually needs relocating.
  C.relocate = (q, p) => {
    if (Number.isFinite(p.x) && Number.isFinite(p.y) && N().walkable(q, p.x, p.y)) return null;
    if (!q.relocation) {
      const doors = Object.values(q.entries), starts = doors.length ? doors : [q.room.start].filter(Boolean);
      const seen = new Set(), places = [];
      for (const e of starts) {
        if (!N().walkable(q, e.x, e.y)) continue;
        const a = Math.floor(e.x * 4), b = Math.floor(e.y * 4);
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const seed = { x: (a + dx + .5) / 4, y: (b + dy + .5) / 4 };
          if (seen.has(N().cell(q, seed.x, seed.y)) || !N().walkLine(q, e, seed)) continue;
          for (const [x, y] of N().around(q, seed, { r: N().RAD })) {
            const key = N().cell(q, x, y); if (!seen.has(key)) { seen.add(key); places.push({ x, y, z: N().floor(q, x, y) }); }
          }
        }
      }
      q.relocation = places;
    }
    const start = q.room.start || Object.values(q.entries)[0] || { x: 0, y: 0 };
    const target = { x: Number.isFinite(p.x) ? p.x : start.x, y: Number.isFinite(p.y) ? p.y : start.y };
    let best = null, d = Infinity;
    for (const at of q.relocation) {
      const n = near(at, target);
      if (n < d) { d = n; best = at; }
    }
    // Refine nearby candidates toward the wall, keeping room for network rounding.
    for (const at of q.relocation) {
      const n = near(at, target);
      if (n > d + .36 || !n) continue;
      let lo = 0, hi = Math.min(1, .36 / n);
      for (let i = 0; i < 7; i++) {
        const f = (lo + hi) / 2, x = Math.round(mix(at.x, target.x, f) * 100) / 100, y = Math.round(mix(at.y, target.y, f) * 100) / 100;
        if (!N().walkLine(q, at, { x, y })) { hi = f; continue; }
        lo = f;
        const to = near(target, { x, y });
        if (to < d) { d = to; best = { x, y, z: N().floor(q, x, y) }; }
      }
    }
    return best;
  };
  C.relocateFloor = (q, piles) => {
    for (const p of piles) { const at = C.relocate(q, p); if (at) Object.assign(p, { x: at.x, y: at.y }); }
  };
  C.REACH = 2.3;                                     // how far you can be and still climb in: from the steps to the middle of the water
  C.radius = r => r.d.kind === 'ring' ? .48 : .85;
  C.rafts = q => (q.room.rafts || []).map(d => ({ id: d.id, d, x: d.x, y: d.y, z: Math.max(q.th.wz ?? -99, N().floor(q, d.x, d.y)) + .15, a: d.heading || 0, v: 0 }));
  C.seat = (r, i) => {
    if (r.d.kind === 'ring') return { x: r.x, y: r.y, z: r.z, heading: r.a };
    const side = i % 2 ? 1 : -1, row = r.d.seats <= 2 ? 0 : i < 2 ? .42 : -.42, c = Math.cos(r.a), s = Math.sin(r.a);
    return { x: r.x + row * c - side * .38 * s, y: r.y + row * s + side * .38 * c, z: r.z, heading: r.a };
  };
  C.raftOK = (q, r) => {
    const b = r.d.bounds ? [r.d.bounds] : r.d.channel || [];
    return b.some(a => rect(a, r.x, r.y)) && !N().hit(q, r.x, r.y, C.radius(r)) && N().walkable(q, r.x, r.y) &&
      Array.from({ length: r.d.seats }, (_, i) => C.seat(r, i)).every(s => N().walkLine(q, r, s));
  };
  const moveRaft = (q, r, next, rs) => {
    if (!C.raftOK(q, next) || !N().walkLine(q, r, next, C.radius(r))) return false;
    if (rs.some(o => o !== r && near(next, o) < C.radius(r) + C.radius(o))) return false;
    Object.assign(r, next, { z: Math.max(q.th.wz ?? -99, N().floor(q, next.x, next.y)) + .15 });
    return true;
  };
  C.paddle = (q, r, ps, dt, flags, rs = [], t = 0, hit = () => {}) => {
    let x = 0, y = 0, left = 0, right = 0;
    for (const p of ps) {
      const [u, v] = p.paddle || [0, 0], n = Math.hypot(u, v); if (n < .01) continue;
      x += u / n; y += v / n; if (p.seat % 2) right++; else left++;
    }
    const together = left && right && Math.hypot(x, y) >= (left + right) * .7, drive = Math.hypot(x, y) > .05;
    const ring = r.d.kind === 'ring';
    const turn = drive ? angle(r.a, Math.atan2(y, x)) : 0;
    const a = r.a + clip(turn, -dt * (ring ? .7 : together ? 3 : .85), dt * (ring ? .7 : together ? 3 : .85)) + (drive && !ring && !together ? dt * (left ? .16 : -.16) : 0);
    const v = mix(r.v, drive ? (ring ? 1.5 : together ? 4.8 : 1.65) * (.32 + .68 * Math.max(0, Math.cos(turn))) : 0, Math.min(1, dt * 2.5));
    const [cx, cy] = C.current(q, r.x, r.y, flags, t), dx = v * Math.cos(a) + cx, dy = v * Math.sin(a) + cy;
    if (Math.abs(dx) + Math.abs(dy) < 1e-7 && a === r.a) { r.v = 0; return; }
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) * dt / .08));
    for (let i = 0; i < n; i++) {
      const x = dx * dt / n, y = dy * dt / n, turn = r.a + angle(r.a, a) / (n - i);
      if (C.raftOK(q, { ...r, a: turn })) r.a = turn;
      const next = { ...r, x: r.x + x, y: r.y + y };
      for (const o of rs) if (o !== r) {
        const d = near(next, o), gap = C.radius(r) + C.radius(o);
        if (d < gap && d > 1e-6) {
          hit(r); hit(o);
          const push = Math.min(.04, (gap - d) * .55), px = (o.x - next.x) / d * push, py = (o.y - next.y) / d * push;
          moveRaft(q, o, { ...o, x: o.x + px, y: o.y + py }, rs);
          next.x -= px; next.y -= py;
        }
      }
      if (!moveRaft(q, r, next, rs)) {
        hit(r);
        const slide = { ...r };
        N().step(q, slide, x, y, C.radius(r));
        if (near(r, slide) > 1e-7 && moveRaft(q, r, slide, rs)) continue;
        // Try the free axis first, so a diagonal current slides along the bank.
        const axes = Math.abs(x) >= Math.abs(y) ? [[x, 0], [0, y]] : [[0, y], [x, 0]];
        for (const [u, v] of axes) if ((u || v) && moveRaft(q, r, { ...r, x: r.x + u, y: r.y + v }, rs)) break;
      }
    }
    r.v = v;
  };
  C.board = (q, r, p, ps) => {
    if (near(r, p) > C.REACH || Math.abs(p.z - N().floor(q, p.x, p.y)) > .5 || !C.raftOK(q, r) || !N().walkLine(q, p, r)) return false;
    const used = new Set(ps.filter(o => o.raft === r.id).map(o => o.seat));
    for (let i = 0; i < r.d.seats; i++) if (!used.has(i)) { p.raft = r.id; p.seat = i; return true; }
    return false;
  };
  C.stepOff = (q, r, p) => {
    const from = C.seat(r, p.seat);
    for (let i = 0; i < 12; i++) {
      const a = r.a + (p.seat % 2 ? 1 : -1) * Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6, x = r.x + Math.cos(a) * 1.15, y = r.y + Math.sin(a) * 1.15;
      if (N().walkLine(q, from, { x, y })) return { x, y, z: N().floor(q, x, y) };
    }
    return { x: from.x, y: from.y, z: N().floor(q, from.x, from.y) };
  };

  C.holds = () => new Map();
  C.press = (holds, s, p) => {
    const h = holds.get(s.hold) || { holders: new Set(), until: 0 }; holds.set(s.hold, h);
    p.holding = s; p.anchor = [p.x, p.y]; h.holders.add(p);
  };
  C.release = (holds, p, t, alone) => {
    const s = p.holding; if (!s) return;
    const h = holds.get(s.hold); h.holders.delete(p); delete p.holding;
    h.until = Math.max(h.until, t + Math.max(s.grace || 0, alone ? s.alone || 0 : 0));
  };
  C.flags = (holds, t, set) => {
    for (const [k, h] of holds) { const on = h.holders.size > 0 || h.until > t; set(k, +on); if (!on) holds.delete(k); }
  };

  // Alternate indivisible units across the two shares, including across item types.
  C.halves = of => {
    const l = [[], []]; let side = 0;
    for (const entry of of) { const [i, n = 1] = [].concat(entry); for (let k = 0; k < n; k++, side ^= 1) H.bag.put(l[side], { i, n: 1, ...(H.items[i].cap ? { inv: [] } : {}) }); }
    return l;
  };
  C.openSplit = (round, key, t, count, s) => {
    if (!round) round = { until: count === 1 ? t : t + (s.wait ?? 20), players: [], done: false };
    if (!round.done && round.players.length < 2 && !round.players.some(p => p.key === key)) round.players.push({ key, pick: count === 1 && round.players.length === 0 ? 'share' : null });
    return round;
  };
  C.leaveSplit = (round, key) => { const p = !round.done && round.players.find(p => p.key === key); if (p && p.pick !== 'share') { p.pick = 'share'; p.defaulted = true; } };
  C.resolve = (round, s, t) => {
    if (round.done || (round.until > t && !(round.players.length === 2 && round.players.every(p => p.pick)))) return false;
    const halves = C.halves(s.of), takes = round.players.filter(p => p.pick === 'take');
    const bothTake = takes.length === 2, all = takes.length === 1 && round.players.some(p => p.pick === 'share' && !p.defaulted);
    const shared = round.players.length === 2 && round.players.every(p => p.pick === 'share' && !p.defaulted);
    round.done = true;
    round.players.forEach((p, i) => {
      p.loot = bothTake ? [] : all ? p === takes[0] ? halves[1].reduce((l, o) => { H.bag.put(l, o); return l; }, halves[0]) : [] : halves[i];
      p.how = bothTake ? 'lost' : all ? p === takes[0] ? 'all' : 'robbed' : shared ? 'shared' : 'half';
      delete p.pick; delete p.defaulted;
    });
    return bothTake ? 'fail' : 'done';
  };
  C.claim = (loot, me, slot, n, dest) => {
    if (slot === -1) { let got = 0; for (let i = loot.length - 1; i >= 0; i--) got += C.claim(loot, me, i, n, dest); return got; }
    const bag = H.bag, p = loot[slot]; if (!p) return 0;
    if (dest === 'wear') { if (me.pack || !H.items[p.i].wear) return 0; me.pack = bag.take(loot, slot, 1); return 1; }
    const pack = me.pack?.inv && [me.pack.inv, H.items[me.pack.i].cap], pocket = [me.inv, bag.POCKETS], lists = dest === 'pack' ? [pack] : dest === 'pockets' ? [pocket] : [pack, pocket];
    let got = 0;
    for (const l of lists) if (l && n > got && loot[slot] === p) got += bag.move(loot, slot, l[0], l[1], n - got).n;
    return got;
  };

  // Browser-facing state and actions. Rendering and UI are left to game.js.
  const R = H.rhythm; R.locks = Object.create(null);
  const state = C.state = { rafts: [], splits: Object.create(null) }, local = {}, held = C.holds(), temporary = new Set();
  const online = () => H.net?.live, request = (action, d) => H.net.coop(action, d);
  R.now = () => online() ? H.net.coopTime() : H.state.t;
  const localFlag = (k, v) => { if (v) H.state.flags[k] = 1; else delete H.state.flags[k]; };
  C.savedFlags = flags => Object.fromEntries(Object.entries(flags).filter(([k]) => !temporary.has(k)));
  C.enter = q => {
    const w = H.state; C.release(held, local, w.t, true); delete local.ride; delete local.raft; delete local.seat;
    state.rafts = online() ? [] : C.rafts(q); state.carry = null; state.holding = state.left = null; state.splits = Object.create(null);
    R.locks = Object.create(null);
    const tunes = Object.entries(q.room.tunes || {});
    for (const [k, d] of tunes) R.locks[k] = R.fresh(d);
    for (const k of [...tunes.map(([k]) => k), ...q.spots.map(s => s.hold).filter(Boolean)]) {
      if (!temporary.has(k)) { temporary.add(k); if (!online()) delete w.flags[k]; }
    }
  };
  // what a lever leaves running for somebody alone: { k: flag, until, all }, on this screen's own clock
  const linger = () => { const s = state.holding && H.riders?.q?.spots.find(s => s.id === state.holding); if (s && s.alone && !(online() && H.net.others(H.state.room).length)) state.left = { k: s.hold, until: H.clock() + s.alone, all: s.alone }; };
  C.stopHolding = () => {
    linger();
    if (online()) { if (state.holding) request('release'); state.holding = null; }
    else { C.release(held, local, H.state.t, true); C.flags(held, H.state.t, localFlag); state.holding = null; }
  };
  C.use = (q, s) => {
    const w = H.state, m = w.me;
    if (s.tune) {
      const k = s.tune, d = q.room.tunes?.[k]; if (!d) return true;
      const lk = R.locks[k], t = R.now();
      // Prediction only needs the struck row. Keep the server's hits intact until its reply.
      const scratch = online() ? { ...lk, rows: lk.rows.map((r, i) => i === s.part ? { ...r, hits: [...r.hits] } : r) } : lk;
      const { ok } = R.judge(d, scratch, s.part, t);
      if (ok === 'hit') H.sound?.pipe && H.sound.pipe(s.part, d);
      else H.sound?.hiss && H.sound.hiss();
      if (online()) request('strike', { id: s.id, t });
    } else if (s.raft) {
      if (online()) request(state.carry?.raft ? 'off' : 'board', { id: s.id });
      else if (local.raft) {
        const r = state.rafts.find(r => r.id === local.raft); Object.assign(m, C.stepOff(q, r, local)); delete local.raft; delete local.seat; state.carry = null;
      } else if (C.board(q, s.raft, Object.assign(local, m), [local])) { C.stopHolding(); state.carry = { raft: local.raft }; }
    } else if (s.hold) {
      if (state.holding === s.id) C.stopHolding();
      else if (online()) { state.holding = s.id; request('hold', { id: s.id }); }
      else { C.stopHolding(); C.press(held, s, Object.assign(local, m)); C.flags(held, w.t, localFlag); state.holding = s.id; }
    } else if (s.ride && (s.smooth || online())) {
      if (online()) request('ride', { id: s.id });
      else if ((local.ride = C.ride(q, s, m))) { C.stopHolding(); local.ride.safe = { x: m.x, y: m.y, z: m.z }; state.carry = C.rideState(local.ride); }
    } else if (s.split && online()) request('open', { id: s.id });
    else return false;
    return true;
  };
  C.pick = (id, pick) => { if (online() && state.splits[id]?.canPick && ['share', 'take'].includes(pick)) request('pick', { id, pick }); };
  C.loot = s => {
    const w = H.state;
    if (online()) return state.splits[s.id]?.loot || [];
    return w.store[s.id] || (w.store[s.id] = C.halves(s.split.of)[0]);
  };
  C.claimOnline = (id, slot, n, dest) => {
    if (online() && (slot === -1 || state.splits[id]?.loot?.[slot])) H.net.claim(id, slot, Math.min(200, n || 200), dest);
    return 0;
  };
  C.spot = () => {
    const m = H.state.me, riding = state.carry?.raft, r = riding ? state.rafts.find(r => r.id === riding) : state.rafts.filter(r => near(m, r) <= C.REACH).sort((a, b) => near(m, a) - near(m, b))[0];
    return r && { raft: r, id: r.id, x: r.x, y: r.y, r: 1.2, name: r.d.kind || 'raft', verb: riding ? 'Step off' : 'Board' };
  };
  C.frame = (q, dt, dx, dy) => {
    const w = H.state, m = w.me, n = Math.hypot(dx, dy);
    if (state.holding && (n > .01 || !online() && local.holding && Math.hypot(m.x - local.anchor[0], m.y - local.anchor[1]) > .04)) C.stopHolding();
    if (online()) {
      if (state.carry?.raft) request('paddle', { x: dx / Math.max(1, n), y: dy / Math.max(1, n) });
      return H.net.coopFrame(q);
    }
    for (const [k, d] of Object.entries(q.room.tunes || {})) {
      const lk = R.locks[k];
      if (R.tick(d, lk, w.t) === 'open') { w.flags[k] = lk.open; H.sound && H.sound.power(); }
    }
    C.flags(held, w.t, localFlag);
    const place = a => { const { x, y, z, heading } = a; Object.assign(m, { x, y, z }); if (heading != null) m.dir = N().dir(Math.cos(heading), Math.sin(heading)); };
    local.paddle = [dx, dy];
    for (const r of state.rafts) C.paddle(q, r, local.raft === r.id ? [local] : [], dt, w.flags, state.rafts, w.t);
    const raft = state.rafts.find(r => r.id === local.raft);
    if (raft) place(C.seat(raft, local.seat));
    C.rides([local], dt, (_, a) => place(a), () => { delete local.ride; state.carry = null; }, w.flags, w.t);
    if (local.ride) state.carry = C.rideState(local.ride);
    return !!state.carry;
  };
  C.caught = q => {
    C.stopHolding();
    if (online()) return;
    if (local.raft) C.use(q, { raft: true });
    if (local.ride) Object.assign(H.state.me, local.ride.safe);
    delete local.ride; state.carry = null;
  };
})(typeof window !== 'undefined' ? window : globalThis);
