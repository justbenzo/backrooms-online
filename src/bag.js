// Carrying things. Plain functions over plain lists, no DOM, so a server can run the same code.
// A pile is { i: item id, n: how many, inv: [...] if it is a bag }. Floor piles also have x and y.
(function (g) {
  const H = g.HUM, B = H.bag = { POCKETS: 4, REACH: 1.9 };
  const r2 = v => Math.round(v * 100) / 100;
  B.kg = p => r2(H.items[p.i].kg * p.n + (p.inv ? B.sum(p.inv) : 0));
  B.sum = l => r2(l.reduce((a, p) => a + B.kg(p), 0));
  B.room = (l, cap, p) => { const one = B.kg(p) / p.n; return Math.max(0, Math.min(p.n, Math.floor((cap - B.sum(l)) / one + 1e-6))); };   // how many of p still fit
  B.put = (l, p) => {                                // merge into part-full piles first
    const max = H.items[p.i].stack; let n = p.n;
    if (!p.inv) for (const q of l) if (q.i === p.i && !q.inv && q.n < max && n) { const k = Math.min(n, max - q.n); q.n += k; n -= k; }
    while (n > 0) { const k = Math.min(n, max); l.push(p.inv ? { i: p.i, n: 1, inv: p.inv } : { i: p.i, n: k }); n -= k; }
  };
  B.take = (l, k, n) => { const p = l[k]; if (n >= p.n) { l.splice(k, 1); const { x, y, ...q } = p; return q; } p.n -= n; return { i: p.i, n }; };
  // move up to n from one list to another. Returns how many went, or 0 and why
  B.move = (from, k, to, cap, n = 1e9) => {
    const p = from[k]; if (!p || from === to) return { n: 0 };
    if (p.inv && p.inv === to) return { n: 0, why: 'A bag will not go inside itself' };
    const q = Math.min(n, B.room(to, cap, p)); if (!q) return { n: 0, why: 'Too heavy' };
    const one = B.take(from, k, q); B.put(to, one); return { n: q, i: one.i };
  };
  B.count = (me, id) => [me.inv, me.pack ? me.pack.inv : []].reduce((a, l) => a + l.reduce((s, p) => s + (p.i === id ? p.n : 0), 0), 0);
  B.spend = (me, id) => { for (const l of [me.inv, me.pack ? me.pack.inv : []]) { const k = l.findIndex(p => p.i === id); if (k >= 0) { B.take(l, k, 1); return true; } } return false; };
  // what is inside something, decided the first time it is opened and the same for everyone in that world
  B.fill = (spot, seed) => {
    if (Array.isArray(spot.loot)) { const l = []; for (const q of spot.loot) { const [i, n] = [].concat(q); B.put(l, { i, n: n || 1, ...(H.items[i].cap ? { inv: [] } : {}) }); } return l; }
    const t = H.loot[spot.loot || spot.store.table] || [], R = H.rng(H.str(spot.id) ^ seed), l = []; let n = Math.floor(R() * 3.6), all = t.reduce((a, q) => a + q[1], 0);
    while (n-- > 0 && all) { let v = R() * all; const q = t.find(q => (v -= q[1]) < 0) || t[0], p = { i: q[0], n: 1 + Math.floor(R() * (q[2] || 1)) }; p.n = B.room(l, spot.store.cap, p); if (p.n) B.put(l, p); }
    return l;
  };
})(typeof window !== 'undefined' ? window : globalThis);
