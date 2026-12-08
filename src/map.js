// The map: a sketch of every room you have been in on this level, drawn from their real floor plans, joined where you walked through.
// Doors you have not tried are short marks off the edge. Built from HUM.state.seen and each room's exits, so a server could send the same thing.
(function (g) {
  const H = g.HUM, K = 2, SX = 64, SY = 32, INK = '#05060a', PAPER = '#141019', LINE = '#dcc79c', DIM = '#6d6070', GOLD = '#e9b548', WATER = '#3e7d86', CASE = '#c2814a';
  const levelOf = id => { const r = H.rooms[id]; if (r) return r.level; const m = /^l(\d+)~/.exec(id); return m ? 'LEVEL ' + m[1] : null; };
  const addr = id => { const m = /^l\d+~(-?\d+),(-?\d+)$/.exec(id); return m ? [+m[1], +m[2]] : null; };
  const plans = {};                                   // id -> { w, h, map, legend, outs: [{ to, d: [dx, dy] }] }, worked out once per world
  const plan = id => { const k = H.seed + '/' + id; if (plans[k]) return plans[k]; const r = H.get(id); if (!r) return null; const Q = H.layout(r);
    const outs = Q.spots.filter(s => s.to && s.to[0] !== '@').map(s => { const a = addr(id), b = addr(s.to); if (a && b) return { to: s.to, d: [b[0] - a[0], b[1] - a[1]] }; const u = s.x - Q.w / 2, v = s.y - Q.h / 2; return { to: s.to, d: Math.abs(u) / Q.w > Math.abs(v) / Q.h ? [Math.sign(u), 0] : [0, Math.sign(v)] }; });
    return plans[k] = { w: Q.w, h: Q.h, at: (x, y) => Q.at(x, y), outs }; };
  // where each room goes: rooms with an address keep it, the rest are placed off the room you reached them from, in the direction of the door
  function place(W, here) {
    const lv = levelOf(here), ids = Object.keys(W.seen).filter(id => levelOf(id) === lv), pos = { [here]: addr(here) || [0, 0] }, taken = new Set([pos[here] + '']), q = [here]; let shift = addr(here) ? [0, 0] : null;   // addresses keep their places relative to each other
    while (q.length) { const a = q.shift(), p = plan(a); if (!p) continue; for (const o of p.outs) { if (!W.seen[o.to] || pos[o.to] || levelOf(o.to) !== lv) continue; let A = addr(o.to); if (A) { if (!shift) shift = [pos[a][0] + o.d[0] - A[0], pos[a][1] + o.d[1] - A[1]]; A = [A[0] + shift[0], A[1] + shift[1]]; } let c = A || [pos[a][0] + o.d[0], pos[a][1] + o.d[1]]; if (!A) while (taken.has(c + '')) c = [c[0] + (o.d[0] || 0), c[1] + (o.d[1] || (o.d[0] ? 0 : 1))]; pos[o.to] = c; taken.add(c + ''); q.push(o.to); } }
    if (shift) for (const id of ids) { const A = addr(id); if (A && !pos[id]) pos[id] = [A[0] + shift[0], A[1] + shift[1]]; }   // reached some other way, but its address says where it is
    return { lv, ids: ids.filter(id => pos[id]), pos };
  }
  let cache = null;
  H.map = {
    forget() { cache = null; },
    draw(U, s) {                                       // s: { room, me: [x, y], t, case: { room, x, y } }
      const { c, text, width, rect, frame, shade } = U.pen, VW = U.W, VH = U.H, W = H.state, key = H.seed + s.room + Object.keys(W.seen).length;
      if (!cache || cache.key !== key) cache = { key, ...place(W, s.room) };
      const { lv, ids, pos } = cache, o = pos[s.room], cell = id => [(pos[id][0] - o[0] - (pos[id][1] - o[1])) * SX, (pos[id][0] - o[0] + pos[id][1] - o[1]) * SY];
      const w = Math.min(VW - 24, 560), h = Math.min(VH - 24, 300), x0 = Math.round((VW - w) / 2), y0 = Math.round((VH - h) / 2), P0 = plan(s.room), cx = Math.round(x0 + w / 2 - (P0.w - P0.h) * K / 2), cy = Math.round(y0 + h / 2 + 6 - (P0.w + P0.h) * K / 4);
      frame(x0, y0, w, h, LINE, PAPER); c.save(); c.beginPath(); c.rect(x0 + 2, y0 + 16, w - 4, h - 30); c.clip();
      const iso = (p, x, y, k = K) => [Math.round(cx + p[0] + (x - y) * k), Math.round(cy + p[1] + (x + y) * k / 2)];
      const mid = id => { const p = plan(id); return iso(cell(id), p.w / 2, p.h / 2); };
      for (const id of ids) for (const t of plan(id).outs) if (pos[t.to] && W.seen[t.to]) { const [a, b] = mid(id), [e, f] = mid(t.to), n = Math.max(1, Math.hypot(e - a, f - b)); for (let i = 0; i < n; i += 3) rect(Math.round(a + (e - a) * i / n), Math.round(b + (f - b) * i / n), 1, 1, DIM); }
      for (const id of ids) {
        const p = plan(id), at = cell(id), me = id === s.room, floor = (x, y) => { const t = p.at(x, y).t; return t === 'floor' || t === 'pillar' || t === 'half'; };
        for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { if (!floor(x, y)) continue; const edge = !floor(x - 1, y) || !floor(x + 1, y) || !floor(x, y - 1) || !floor(x, y + 1), [u, v] = iso(at, x, y), wet = (p.at(x, y).z ?? 0) < -.4; if (edge) rect(u, v, 2, 1, me ? GOLD : LINE); else if (wet || (x + y) % 2 === 0) rect(u, v, 1, 1, wet ? WATER : me ? '#5a4a30' : '#3a3240'); }
        for (const t of p.outs) if (!W.seen[t.to] || !pos[t.to]) { const [a, b] = mid(id), d = [(t.d[0] - t.d[1]) * SX * .42, (t.d[0] + t.d[1]) * SY * .42]; for (let i = 0; i < 6; i++) rect(Math.round(a + d[0] + (t.d[0] - t.d[1]) * i * 2), Math.round(b + d[1] + (t.d[0] + t.d[1]) * i), 2, 1, DIM); }
      }
      if (s.case && pos[s.case.room]) { const [u, v] = iso(cell(s.case.room), s.case.x, s.case.y); rect(u - 2, v - 2, 5, 4, INK); rect(u - 1, v - 1, 3, 2, CASE); }
      if (Math.floor(s.t * 2.5) % 2 === 0) { const [u, v] = iso([0, 0], s.me[0], s.me[1]); rect(u - 2, v - 2, 5, 5, INK); rect(u - 1, v - 1, 3, 3, '#ffe69a'); }
      c.restore();
      shade(lv || '', x0 + 8, y0 + 5, LINE); const n = ids.length + (ids.length === 1 ? ' room' : ' rooms'); text(n, x0 + w - 8 - width(n), y0 + 5, DIM);
      const tip = 'M to close'; text(tip, x0 + w - 8 - width(tip), y0 + h - 12, DIM);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
