// Shared set-piece rules. The caller supplies the room, clock, players and save data.
(function (g) {
  const H = g.HUM, C = H.coop = {}, clip = (v, a, b) => Math.max(a, Math.min(b, v));
  const gap = .65, near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const length = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
  const mix = (a, b, t) => a + (b - a) * t;
  const angle = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  C.near = near;
  C.path = (pts, end) => {
    pts = pts.filter((p, i) => !i || length(p, pts[i - 1]) > 1e-5);
    if (pts.length < 2) return null;
    const at = (u, tangent) => {
      const i = Math.min(pts.length - 2, Math.floor(u)), t = u - i, a = pts[i], b = pts[i + 1], p = pts[i - 1], q = pts[i + 2];
      return a.map((v, k) => {
        const w = b[k], m = p ? (w - p[k]) / 2 : w - v, n = q ? (q[k] - v) / 2 : end ? end[k] : w - v;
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
  C.ride = (q, s, p) => {
    const from = [p.x, p.y, p.z], back = !s.down && length(from, s.ride[s.ride.length - 1]) < length(from, s.ride[0]);
    if (!s.smooth) {
      const points = back ? [...s.ride].reverse() : s.ride, lead = length(from, points[0]), len = points.slice(1).reduce((n, at, i) => n + length(at, points[i]), 0);
      return { id: s.id, back, path: { len }, pts: [from, ...points], k: 1, s: -lead, v: 1.5, entered: false, heading: null };
    }
    const paths = q.ridePaths || (q.ridePaths = new Map());
    if (!paths.has(s.id)) {
      const pts = [...s.ride], ends = s.down ? [pts.length - 1] : [0, pts.length - 1];
      for (const i of ends) {
        const [x, y, z] = pts[i], f = H.grid.floor(q, x, y);
        if (!H.grid.walkable(q, x, y) || Math.abs(f - z) > .15) return null;
        pts[i] = [x, y, f];
      }
      paths.set(s.id, C.path(pts));
    }
    const path = paths.get(s.id); if (!path) return null;
    const start = C.sample(path, 0, back), end = [start.x, start.y, start.z], d = length(from, end); if (d > 3) return null;
    const tangent = path.at((path.arc.length - 1) / 32 * +back, true), l = Math.hypot(...tangent);
    const lead = d < 1e-5 ? null : C.path([from, end], tangent.map(v => v / (l || 1) * d * (back ? -1 : 1)));
    return { id: s.id, path, back, s: 0, v: 1.5, lead, along: 0, entered: false, heading: null };
  };
  const legacy = (p, stop, dt, update) => {
    const r = p.ride, a = r.pts[r.k - 1], b = r.pts[r.k], dx = b[0] - p.x, dy = b[1] - p.y, dz = b[2] - p.z, l = Math.hypot(dx, dy, dz);
    const fall = (a[2] - b[2]) / Math.max(.05, Math.hypot(b[0] - a[0], b[1] - a[1]));
    r.v = fall > .2 ? Math.min(9, r.v + fall * 7 * dt) : fall > -.2 ? Math.max(1.6, r.v - 6 * dt) : 1.3;
    const step = Math.min(l, r.v * dt, Math.max(0, stop - r.s)), heading = Math.hypot(dx, dy) > .05 ? Math.atan2(dy, dx) : r.heading, t = l ? step / l : 1;
    r.heading = heading; r.s += step; update(p, { x: mix(p.x, b[0], t), y: mix(p.y, b[1], t), z: mix(p.z, b[2], t), heading });
    if (step >= l - 1e-8) { r.entered = true; return ++r.k === r.pts.length; }
    return false;
  };
  const follow = (r, at, dt) => {
    const h = at.heading;
    if (h != null) r.heading = r.heading == null ? h : r.heading + clip(angle(r.heading, h), -11 * dt, 11 * dt);
    return { ...at, heading: r.heading };
  };
  C.rides = (ps, dt, update, done) => {
    const riders = ps.filter(p => p.ride).sort((a, b) => +b.ride.entered - +a.ride.entered || +!!b.ride.started - +!!a.ride.started || b.ride.s - a.ride.s), ahead = new Map();
    for (const p of riders) {
      let step = dt; const r = p.ride, f = ahead.get(r.id), stop = f ? f.back !== r.back ? -1 : f.s - gap : r.path.len;
      if (!r.entered && stop < Math.min(gap, r.path.len)) continue;   // opposite runs wait for the path to clear
      r.started = true;
      if (r.pts) { const end = legacy(p, stop, dt, update); ahead.set(r.id, r); if (end) done(p); continue; }
      if (!r.entered && r.lead) {
        const travel = Math.min(r.lead.len - r.along, r.v * step); r.along += travel; step -= travel / r.v;
        update(p, follow(r, C.sample(r.lead, r.along), travel / r.v));
        if (r.along < r.lead.len) { ahead.set(r.id, { back: r.back, s: 0 }); continue; }
      }
      r.entered = true;
      if (step <= 1e-8) { ahead.set(r.id, r); continue; }
      const q = C.sample(r.path, r.s, r.back), v = clip(r.v + (1.8 - 9 * q.slope - .8 * r.v) * step, 1.25, 12);
      const next = Math.max(r.s, Math.min(r.s + v * step, stop, r.path.len)); r.v = Math.min(v, (next - r.s) / step); r.s = next;
      update(p, follow(r, C.sample(r.path, r.s, r.back), step)); ahead.set(r.id, r);
      if (r.s >= r.path.len) done(p);
    }
  };

  const N = () => H.grid, rect = (b, x, y) => x >= b[0] && y >= b[1] && x <= b[2] && y <= b[3];
  C.rafts = q => (q.room.rafts || []).map(d => ({ id: d.id, d, x: d.x, y: d.y, z: Math.max(q.th.wz ?? -99, N().floor(q, d.x, d.y)) + .15, a: d.heading || 0, v: 0 }));
  C.seat = (r, i) => {
    const side = i % 2 ? 1 : -1, row = r.d.seats <= 2 ? 0 : i < 2 ? .36 : -.36, c = Math.cos(r.a), s = Math.sin(r.a);
    return { x: r.x + row * c - side * .36 * s, y: r.y + row * s + side * .36 * c, z: r.z, heading: r.a };
  };
  C.raftOK = (q, r) => {
    const b = r.d.bounds ? [r.d.bounds] : r.d.channel || [];
    return b.some(a => rect(a, r.x, r.y)) && !N().hit(q, r.x, r.y, .85) && N().walkable(q, r.x, r.y) &&
      Array.from({ length: r.d.seats }, (_, i) => C.seat(r, i)).every(s => N().walkLine(q, r, s));
  };
  C.paddle = (q, r, ps, dt) => {
    let x = 0, y = 0, left = 0, right = 0;
    for (const p of ps) {
      const [u, v] = p.paddle || [0, 0], n = Math.hypot(u, v); if (n < .01) continue;
      x += u / n; y += v / n; if (p.seat % 2) right++; else left++;
    }
    const together = left && right && Math.hypot(x, y) >= (left + right) * .7, drive = Math.hypot(x, y) > .05;
    const turn = drive ? angle(r.a, Math.atan2(y, x)) : 0;
    const a = r.a + clip(turn, -dt * (together ? 3 : .85), dt * (together ? 3 : .85)) + (drive && !together ? dt * (left ? .16 : -.16) : 0);
    const v = mix(r.v, drive ? (together ? 4.8 : 1.65) * (.32 + .68 * Math.max(0, Math.cos(turn))) : 0, Math.min(1, dt * 2.5));
    let dx = v * Math.cos(a), dy = v * Math.sin(a);
    for (const f of q.room.flows || []) if (rect(f, r.x, r.y)) { dx += f[4]; dy += f[5]; }
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dy) * dt / .1));
    for (let i = 0; i < n; i++) {
      const next = { ...r, x: r.x + dx * dt / n, y: r.y + dy * dt / n, a: r.a + angle(r.a, a) / (n - i) };
      if (!C.raftOK(q, next) || !N().walkLine(q, r, next)) {
        if (C.raftOK(q, { ...r, a })) r.a = a; r.v = 0; return;
      }
      Object.assign(r, next, { v, z: Math.max(q.th.wz ?? -99, N().floor(q, next.x, next.y)) + .15 });
    }
  };
  C.board = (q, r, p, ps) => {
    if (near(r, p) > 1.65 || Math.abs(p.z - N().floor(q, p.x, p.y)) > .5 || !C.raftOK(q, r) || !N().walkLine(q, p, r)) return false;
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
  C.leaveSplit = (round, key) => { const p = !round.done && round.players.find(p => p.key === key); if (p) p.pick = 'share'; };
  C.resolve = (round, s, t) => {
    if (round.done || (round.until > t && !(round.players.length === 2 && round.players.every(p => p.pick)))) return false;
    const halves = C.halves(s.of), takes = round.players.filter(p => p.pick === 'take'); round.done = true;
    round.players.forEach((p, i) => {
      p.loot = takes.length === 1 ? p === takes[0] ? [...halves[0], ...halves[1]] : [] : takes.length ? [] : halves[i];
      delete p.pick;
    });
    return takes.length === 2 ? 'fail' : 'done';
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
  const state = C.state = { rafts: [], splits: Object.create(null) }, local = {}, held = C.holds(), temporary = new Set();
  const online = () => H.net?.live, request = (action, d) => H.net.coop(action, d);
  const localFlag = (k, v) => { if (v) H.state.flags[k] = 1; else delete H.state.flags[k]; };
  C.savedFlags = flags => Object.fromEntries(Object.entries(flags).filter(([k]) => !temporary.has(k)));
  C.enter = q => {
    const w = H.state; C.release(held, local, w.t, true); delete local.ride; delete local.raft; delete local.seat;
    state.rafts = online() ? [] : C.rafts(q); state.carry = null; state.holding = null; state.splits = Object.create(null);
    for (const s of q.spots) if (s.hold && !temporary.has(s.hold)) { temporary.add(s.hold); if (!online()) delete w.flags[s.hold]; }
  };
  C.stopHolding = () => {
    if (online()) { if (state.holding) request('release'); state.holding = null; }
    else { C.release(held, local, H.state.t, true); C.flags(held, H.state.t, localFlag); state.holding = null; }
  };
  C.use = (q, s) => {
    const w = H.state, m = w.me;
    if (s.raft) {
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
      else if ((local.ride = C.ride(q, s, m))) { C.stopHolding(); local.ride.safe = { x: m.x, y: m.y, z: m.z }; state.carry = { ride: s.id }; }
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
    const m = H.state.me, riding = state.carry?.raft, r = riding ? state.rafts.find(r => r.id === riding) : state.rafts.filter(r => near(m, r) <= 1.65).sort((a, b) => near(m, a) - near(m, b))[0];
    return r && { raft: r, id: r.id, x: r.x, y: r.y, r: 1.2, name: 'raft', verb: riding ? 'Step off' : 'Board' };
  };
  C.frame = (q, dt, dx, dy) => {
    const w = H.state, m = w.me, n = Math.hypot(dx, dy);
    if (state.holding && (n > .01 || !online() && local.holding && Math.hypot(m.x - local.anchor[0], m.y - local.anchor[1]) > .04)) C.stopHolding();
    if (online()) {
      if (state.carry?.raft) request('paddle', { x: dx / Math.max(1, n), y: dy / Math.max(1, n) });
      return H.net.coopFrame(q);
    }
    C.flags(held, w.t, localFlag);
    const place = a => { const { x, y, z, heading } = a; Object.assign(m, { x, y, z }); if (heading != null) m.dir = N().dir(Math.cos(heading), Math.sin(heading)); };
    for (const r of state.rafts) {
      const aboard = local.raft === r.id; local.paddle = [dx, dy]; C.paddle(q, r, aboard ? [local] : [], dt);
      if (aboard) place(C.seat(r, local.seat));
    }
    C.rides([local], dt, (_, a) => place(a), () => { delete local.ride; state.carry = null; });
    return !!state.carry;
  };
  C.caught = q => {
    C.stopHolding();
    if (online()) return;
    if (local.raft) C.use(q, { raft: true });
    if (local.ride) Object.assign(H.state.me, local.ride.safe);
    delete local.ride; state.carry = null;
  };
  C.pallet = () => {
    const q = H.compile({ id: 'raft-preview', theme: 'office', map: [' '], props: [['pallet', 0, 0]] }), [x, y] = N().px(q, .5, .5, .15), w = H.HW * 2 + 4, h = H.HH * 2 + 10, ax = w / 2, ay = h / 2;
    const color = new Uint8ClampedArray(w * h * 4), normal = new Uint8ClampedArray(color.length);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const src = ((y - ay + j) * q.PW + x - ax + i) * 4, dst = (j * w + i) * 4, f = q.pos[src + 3]; if (f & 64) continue;
      color.set([q.alb[src], q.alb[src + 1], q.alb[src + 2], 255], dst);
      normal.set([...(f === 0 ? [128, 128, 255] : f === 1 ? [218, 218, 128] : [218, 37, 128]), 255], dst);
    }
    return { w, h, ax, ay, cast: true, color, normal };
  };
})(typeof window !== 'undefined' ? window : globalThis);
