// People being carried (slides, rings, rafts), the things that float, and the frog: which picture, where, in front of what.
// The sheets are only fetched once somebody is in Level 37, so the first screen does not wait for them.
(function (g) {
  const H = g.HUM, C = H.coop, N = H.grid, K = H.riders = {}, TAU = Math.PI * 2, asked = {}, memo = new Map();
  const bring = k => asked[k] ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = `assets/${k}.js`; s.onload = ok; s.onerror = no; document.head.append(s); }).then(async () => {
    const pic = u => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = u; }), L = g.LOOKS[k], [c, n] = await Promise.all([pic(L.color), pic(L.normal)]); H.R.addLook(k, c, n); L.ready = 1;
  }).catch(() => { delete asked[k]; });
  K.need = room => { const l = [...(room.tubes || room.rafts ? ['ride', 'ride_pack'] : []), ...(room.rafts ? ['raft', 'ring'] : []), ...(room.frog ? ['frog'] : [])]; if (room.level === 'LEVEL 37') l.push('ride', 'ride_pack', 'raft', 'ring', 'frog'); return K.ready = Promise.all([...new Set(l)].map(bring)); };
  const has = k => g.LOOKS[k] && g.LOOKS[k].ready;
  K.enter = q => { K.q = q; memo.clear(); wet.length = 0; K.jaw = 0; K.need(q.room); };

  // the tube somebody is in, if any: { closed, in }
  K.tube = (q, carry) => {
    if (!carry || !carry.ride || carry.branch === 'shut' || !q.room.tubes) return null; const s = q.spots.find(s => s.id === carry.ride); if (!s) return null;
    for (const t of q.room.tubes) if (t.path === s.ride && carry.s > t.from - .35 && carry.s < t.to + .3) { const b = H.tubes.build(t), s = carry.s; return { t, closed: b.shut(s), flat: b.shut(s) || b.shut(s + .7), all: b.shut(s + .4) && b.shut(s - .6) }; } return null;
  };
  // sixteen ways to face out of eight rows: the second half of each pose is turned an eighth further
  const face = h => { const k = (Math.round(Math.atan2(Math.cos(h) - Math.sin(h), Math.cos(h) + Math.sin(h)) / (Math.PI / 8)) + 16) % 16; return [k >> 1, k & 1]; };
  // who: any stable key. o: { look, x, y, carry, raft, seat, busy }. Gives { look, cell, lift, ride } or null for somebody on their own feet
  K.pose = (q, who, o, t) => {
    const r = o.raft && C.state.rafts.find(r => r.id === o.raft), ride = !r && o.carry && o.carry.ride && q.spots.find(s => s.id === o.carry.ride); let m = memo.get(who); if (!m) memo.set(who, m = { x: o.x, y: o.y, h: null, t });
    const dx = o.x - m.x, dy = o.y - m.y, dt = Math.max(0, t - m.t); if (Math.hypot(dx, dy) > .004) { const h = Math.atan2(dy, dx), d = m.h === null || dt > .5 ? TAU : 14 * dt; m.h = m.h === null ? h : m.h + Math.max(-d, Math.min(d, Math.atan2(Math.sin(h - m.h), Math.cos(h - m.h)))); } m.x = o.x; m.y = o.y; m.t = t;
    const down = !r && ride && ride.down; if (m.down && !down && q.th.wz !== undefined && N.floor(q, o.x, o.y) < q.th.wz - .05) K.splash(o.x, o.y, q.th.wz); m.down = down;
    if (!r && !(ride && ride.down)) { if (!o.carry) m.h = null; return null; }
    const base = o.look === 'hazmat_pack' ? 'ride_pack' : 'ride'; if (!has(base)) return { look: o.look, cell: [(g.LOOKS[o.look] || g.LOOKS.hazmat).wake[0] + 1, o.dir], lift: 0, ride: 0 }; const A = g.LOOKS[base];
    if (r) {
      const ring = r.d.kind === 'ring', [row, half] = face(r.a), go = o.busy ?? Math.abs(r.v || 0) > .5, beat = Math.floor(t * 5.2 + (ring ? 0 : (o.seat >> 1) * .5)); let f = 0;
      if (go) f = ring ? 1 + (Math.floor(t * 2.2) & 1) : 1 + beat % 4 + (o.seat & 1 ? 4 : 0);
      const k = ring ? 'float' : 'row'; return { look: base, cell: [A[k][0] + f + half * A[k][1] / 2, row], lift: (ring ? .18 : .12) + K.bob(r, t), ride: 0, raft: r };
    }
    const tube = K.tube(q, o.carry), [row, half] = face(m.h ?? N.turn(o.dir)), steep = o.carry.slope < -.26, glee = m.glee = o.carry.branch === 'shut' || !tube?.flat && (steep && o.carry.v > 6 || !!m.glee && o.carry.v > 5);
    return { look: base, cell: [A.slide[0] + (steep ? 3 : 0) + (glee ? 1 : tube && tube.flat ? 2 : 0) + half * 6, row], lift: 0, ride: tube ? tube.all ? 2 : 1 : 0 };
  };
  // water thrown up where somebody lands, drawn here: a crown that opens, drops that fly and fall back, and the rings they leave
  const spray = () => {
    if (has('splash')) return; const W = 116, HT = 92, F = 10, ax = 58, ay = 70, cv = () => Object.assign(document.createElement('canvas'), { width: W * F, height: HT }), c = cv(), n = cv(), g2 = c.getContext('2d'), h = n.getContext('2d'); h.fillStyle = 'rgb(128,128,255)'; h.fillRect(0, 0, W * F, HT); let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, COL = ['#5fb4b4', '#8fd8d2', '#c8f3ec', '#f6fffc'];
    const drops = Array.from({ length: 210 }, () => { const a = rnd() * TAU, v = .30 + rnd() * .70, k = rnd(); return { x: Math.cos(a) * v * 44, y: Math.sin(a) * v * 21, up: 46 + (1 - v * .55) * 110 * (.35 + .65 * k), r: k < .18 ? 3 : k < .55 ? 2 : 1, q: rnd(), d: rnd() * .10 }; }).sort((a, b) => a.y - b.y);
    const ring = (f, R, col, gap) => { g2.fillStyle = col; for (let a = 0; a < TAU; a += .012) if (Math.sin(a * 5 + f * .7) + Math.sin(a * 11 + 2) * .6 > gap) g2.fillRect(f * W + Math.round(ax + Math.cos(a) * R), Math.round(ay + Math.sin(a) * R * .5), 2, 1); };
    for (let f = 0; f < F; f++) { const t = (f + .5) / F; ring(f, 8 + 40 * Math.sqrt(t), f < 5 ? COL[2] : COL[1], t * 2.2 - 1.6); if (f > 2) ring(f, 4 + 26 * Math.sqrt(t - .22), COL[1], t * 2.2 - 1.2);
      for (const o of drops) { const u = t - o.d, z = o.up * u - 150 * u * u; if (u < 0 || z < 0) continue; const r = Math.max(1, o.r - (u > .45 ? 1 : 0)), x = f * W + Math.round(ax + o.x * (.25 + u)), y = Math.round(ay + o.y * (.25 + u) - z), k = Math.min(3, Math.floor(o.q * 3 + (u < .3 ? 1.4 : .3))); g2.fillStyle = COL[k]; g2.fillRect(x, y, r, r + (u < .25 ? 2 : 0)); if (r > 2) { g2.fillStyle = COL[Math.max(0, k - 2)]; g2.fillRect(x, y + r - 1, r, 1); } } }
    g.LOOKS.splash = { w: W, h: HT, ax, ay, frames: F, ready: 1 }; H.R.addLook('splash', c, n);
  };
  const wet = []; K.splash = (x, y, z) => { spray(); wet.push({ x, y, z, t: 0 }); };
  K.bob = (r, t) => Math.sin(t * 1.7 + r.d.x * 2) * .03;
  // rings, rafts and the frog, as things to draw. px: place to pixel. light(x, y, z) -> what reaches it. aboard: the raft the player is on
  K.things = (q, t, dt, me, flags, px, light, aboard) => {
    const out = []; for (const w of wet) { w.t += dt; const f = Math.floor(w.t * 14); if (f < 10) out.push({ look: 'splash', cell: [f, 0], x: w.x, y: w.y, z: w.z, foot: px(w.x, w.y, w.z), vis: light(w.x, w.y, w.z + .5), plus: [.10, .13, .13], sort: .6, hd: -1e6 }); } while (wet.length && wet[0].t > .75) wet.shift();
    for (const r of C.state.rafts) {
      const k = r.d.kind === 'ring' ? 'ring' : 'raft'; if (!has(k)) continue; const A = g.LOOKS[k], z = r.z + K.bob(r, t) - .1, a = Math.atan2(Math.cos(r.a) - Math.sin(r.a), Math.cos(r.a) + Math.sin(r.a)), spin = k === 'ring' ? t * .12 + r.d.x : 0, col = ((Math.round((a + spin) / TAU * A.head) % A.head) + A.head) % A.head, row = (r.d.hue || 0) % A.kinds * 2;
      const it = { x: r.x, y: r.y, z: Math.max(z, (q.th.wz ?? -99) + .01), foot: px(r.x, r.y, z), vis: light(r.x, r.y, z + .5), plus: [0, 0, 0] }, mine = aboard === r.id;
      out.push({ ...it, look: k, cell: [col, row], sort: -1.5, ...(mine ? { hd: 1e6 } : {}) }, { ...it, look: k, cell: [col, row + 1], sort: 1.5, ...(mine ? { hd: -1e6 } : {}) });      // all of it behind whoever is aboard, then its near side again in front of them
    }
    const f = q.room.frog; if (f && has('frog')) {
      const open = flags[f.open] ? 1 : 0, was = K.jaw || 0; K.jaw = open ? Math.min(1, was + dt * 3.4) : Math.max(0, was - dt * 8); if (H.sound && H.sound.jaw) { if (open && !was && K.jaw) H.sound.jaw(1); if (!open && was && !K.jaw) H.sound.jaw(0); }
      const e = K.jaw * K.jaw * (3 - 2 * K.jaw), a = Math.atan2(me.y - f.y, me.x - f.x), gaze = a > .42 ? 2 : a < -.22 ? 0 : 1;
      out.push({ look: 'frog', cell: [Math.round(e * 4), f.turn ? 2 - gaze : gaze], x: f.x + 2.0, y: f.y, z: f.z, foot: px(f.x, f.y, f.z), vis: light(f.x + 3.2, f.y + .4, f.z + 3), plus: [0, 0, 0], ride: 3 });      // sorted at its lips, so whoever it swallows goes behind them. ride 3: its feet stand on floor further out than that
    }
    return out;
  };
})(window);
