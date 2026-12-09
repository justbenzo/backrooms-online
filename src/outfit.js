// What people wear: the suit sheet with outfit sheets laid over it, baked once per combination into a look of its own.
// The outfit sheets come from tools/hero.py (`hero.py outfits <folder>`): assets/outfit-<item>.js, fetched the first time anyone wears the item.
// Pixels an outfit adds carry alpha 254 in the normal map, which tells the renderer not to tint them in the player's colour: a red Santa hat stays red.
(function (g) {
  const H = g.HUM, KIT = g.OUTFIT_KIT || { slot: {}, suit: [] };
  const SUITS = { suit_orange: '5c1c14 a84212 e2741c fba63e ffe094', suit_white: '4c5478 8a92ac c0c8d2 e8ece6 fffdf2', suit_pink: '4c0f2c 8e2450 d04a80 f27aa8 ffbcd8' };      // plain colours: swapped in place of the suit's own ramp
  const R5 = s => s.split(' ').map(h => [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)));
  const pic = s => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = s; });
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const files = {}, made = new Set(), busy = new Set(), bases = {};
  const fetchItem = it => files[it] ??= new Promise((a, b) => { if (g.OUTFITS?.[it]) return a(); const s = document.createElement('script'); s.src = `assets/outfit-${it}.js`; s.onload = a; s.onerror = b; document.head.append(s); });
  const base = k => bases[k] ??= Promise.all([pic(g.LOOKS[k].color), pic(g.LOOKS[k].normal)]);
  const parts = o => o ? ['suit', 'feet', 'kit', 'hat'].map(s => o[s]).filter(Boolean) : [];          // the order they go on in
  const keyOf = (b, o) => [b, ...parts(o)].join('|');

  async function bake(b, o, key) {
    const drawn = parts(o).filter(it => KIT.slot[it]);
    const [[c0, n0]] = await Promise.all([base(b), ...drawn.map(fetchItem)]);
    const over = await Promise.all(drawn.map(it => { const s = g.OUTFITS[it][b]; return Promise.all([pic(s.color), pic(s.normal)]); }));
    const w = c0.width, h = c0.height, c = canvas(w, h), n = canvas(w, h), m = canvas(w, h), cx = c.getContext('2d', { willReadFrequently: true }), nx = n.getContext('2d', { willReadFrequently: true }), mx = m.getContext('2d', { willReadFrequently: true });
    cx.drawImage(c0, 0, 0); nx.drawImage(n0, 0, 0);
    for (const [oc, on] of over) { cx.drawImage(oc, 0, 0); nx.drawImage(on, 0, 0); mx.drawImage(oc, 0, 0); }
    const SUIT = new Set(KIT.suit.map(hx => parseInt(hx, 16))), cd = cx.getImageData(0, 0, w, h), cp = cd.data;
    if (over.length) {                                      // mark what the outfit added, so it keeps its own colours. Bits of suit it uncovered or re-shaded stay the suit's
      const d = nx.getImageData(0, 0, w, h), p = d.data, k = mx.getImageData(0, 0, w, h).data;
      for (let i = 3; i < p.length; i += 4) if (k[i] && p[i] && !SUIT.has(cp[i - 3] << 16 | cp[i - 2] << 8 | cp[i - 1])) p[i] = 254; nx.putImageData(d, 0, 0);
    }
    if (SUITS[o.suit]) {                                    // a plain suit colour: the suit's ramp, swapped, after the outfit so no yellow is left on it
      const to = new Map(), b5 = R5(SUITS[o.suit]); KIT.suit.forEach((hx, i) => to.set(parseInt(hx, 16), b5[i]));
      for (let i = 0; i < cp.length; i += 4) if (cp[i + 3]) { const q = to.get(cp[i] << 16 | cp[i + 1] << 8 | cp[i + 2]); if (q) { cp[i] = q[0]; cp[i + 1] = q[1]; cp[i + 2] = q[2]; } } cx.putImageData(cd, 0, 0);
    }
    g.LOOKS[key] = { ...g.LOOKS[b], color: null, normal: null, ready: 1 }; H.R.addLook(key, c, n); made.add(key);
  }

  // the look to draw for someone wearing o over the sheet b. Until it is baked, the plain sheet
  H.dress = (b, o) => {
    if (!parts(o).length || !H.R || !g.LOOKS[b] || !(b.startsWith('hazmat') || b.startsWith('ride'))) return b;
    const key = keyOf(b, o); if (made.has(key)) return key;
    if (!busy.has(key) && g.LOOKS[b].color && (b.startsWith('hazmat') || g.LOOKS[b].ready)) { busy.add(key); bake(b, o, key).catch(e => { console.warn('outfit', key, e); }); }
    return b;
  };
  H.dressTint = (o, tint) => o && o.suit ? null : tint;      // a chosen suit colour replaces the player's tint
  H.OUTFIT_SUITS = SUITS;
})(window);

