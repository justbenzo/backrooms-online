// The locker in Base Alpha: a picker with a row per slot and arrows either side. Your own character on screen is the mirror.
// What you have goes on as you land on it. What you have not is greyed out, with what earns it written underneath.
(function (g) {
  const H = g.HUM;
  const NAME = { cone: 'Traffic cone', lampshade: 'Lampshade', hardhat: 'Hard hat', propeller: 'Propeller cap', santa: 'Santa hat', earmuffs: 'Earmuffs', party: 'Party hat', flippers: 'Swim flippers', duck: 'Rubber duck', suit_orange: 'Orange', suit_white: 'White', suit_pink: 'Pink', suit_camo: 'Camo' };
  const SLOTS = [['hat', 'Head', 'Nothing'], ['suit', 'Suit', 'Yellow'], ['feet', 'Feet', 'Boots'], ['kit', 'Shoulder', 'Nothing']];
  const DIM = '#8f8688', TXT = '#f7e9c4', HI = '#fffbe6', GOLD = '#e9b548', LOCK = '#5c5660', HINT = '#a8927c';
  H.outfitName = it => NAME[it] || it;

  const K = H.closet = { on: false, row: 0, view: {}, spot: null };
  const live = () => !!(g.ACH && H.net && H.net.live && H.outfit);
  const owned = () => H.outfit.owned(), has = it => !it || g.ACH.FREE.includes(it) || g.ACH.list.some(a => a.gives === it && owned().includes(a.id));
  const hint = it => { const a = g.ACH.list.find(a => a.gives === it); return a ? a.line : 'Not in any locker yet. Keep exploring.'; };
  const items = slot => [null, ...Object.keys(g.ACH.ITEMS).filter(it => g.ACH.ITEMS[it] === slot)];
  K.rows = () => SLOTS.map(([slot, label, none]) => {
    const list = items(slot), cur = H.outfit.mine()[slot] || null, v = K.view[slot] ?? list.indexOf(cur), it = list[(v + list.length) % list.length];
    return { slot, label, it, name: it ? NAME[it] || it : none, have: has(it), wearing: cur, n: list.length };
  });
  K.open = spot => {
    if (!live()) { H.ui && H.ui.say(['Your locker. What you earn is kept with your account, so it opens when you play online.']); return; }
    K.on = true; K.spot = spot || null; K.row = 0; K.view = {}; H.ui && H.ui.menu && H.ui.menu(null, []);
  };
  K.close = () => { K.on = false; K.spot = null; };
  K.step = (r, d) => {
    const row = K.rows()[r], list = items(row.slot), v = ((K.view[row.slot] ?? list.indexOf(row.wearing)) + d + list.length) % list.length; K.view[row.slot] = v; K.row = r;
    const it = list[v]; H.sound && H.sound.rattle && H.sound.rattle();
    if (has(it) && it !== row.wearing) { const o = { ...H.outfit.mine() }; if (it) o[row.slot] = it; else delete o[row.slot]; H.outfit.set(o); }
  };
  K.key = code => {                                    // true when the locker used the key
    if (!K.on) return false;
    if (['ArrowUp', 'KeyW'].includes(code)) K.row = (K.row + SLOTS.length - 1) % SLOTS.length;
    else if (['ArrowDown', 'KeyS'].includes(code)) K.row = (K.row + 1) % SLOTS.length;
    else if (['ArrowLeft', 'KeyA'].includes(code)) K.step(K.row, -1);
    else if (['ArrowRight', 'KeyD'].includes(code)) K.step(K.row, 1);
    else if (['Escape', 'Enter', 'KeyE', 'Tab'].includes(code)) K.close();
    else return false;
    return true;
  };

  K.draw = U => {
    if (!K.on) return; if (!live()) { K.close(); return; }
    const { text, width, wrap, rect, reg, frame, shade } = U.pen, rows = K.rows(), w = Math.min(232, U.W - 16), rh = 30, top = 34;
    const sel = rows[K.row], foot = sel.have ? [] : wrap(hint(sel.it), w - 24), h = top + rows.length * rh + 18 + (foot.length ? 9 + foot.length * 10 : 0);
    const x = U.W - w - 12, y = Math.max(40, Math.round((U.H - h) / 2));
    reg(x, y, w, h, {}); frame(x, y, w, h);
    text('Locker', x + 10, y + 9, HI);
    const got = Object.keys(g.ACH.ITEMS).filter(it => has(it)).length, n = Object.keys(g.ACH.ITEMS).length, c = `${got} of ${n} unlocked`; text(c, x + w - 10 - width(c), y + 9, DIM);
    rect(x + 6, y + 22, w - 12, 1, '#2e2a38');
    rows.forEach((r, i) => {
      const ry = y + top + i * rh, on = i === K.row, hot = reg(x + 4, ry - 3, w - 8, rh - 2, { hit: () => { K.row = i; } });
      if (on || hot) rect(x + 4, ry - 3, w - 8, rh - 2, on ? '#25222d' : '#1a1822');
      text(r.label, x + 10, ry, on ? GOLD : DIM);
      const aw = 14, ax = x + 10, bx = x + w - 10 - aw, ay = ry + 10;
      for (const [d, px, s] of [[-1, ax, '<'], [1, bx, '>']]) { const h2 = reg(px, ay - 2, aw, 13, { hit: () => K.step(i, d), tip: d < 0 ? 'Previous' : 'Next' }); frame(px, ay - 2, aw, 13, h2 ? GOLD : '#3a3644', h2 ? '#2a2320' : '#14121b'); text(s, px + 5, ay + 1, h2 ? HI : TXT); }
      const label = r.have ? r.name : r.name + '  (locked)', lx = Math.round(x + (w - width(label)) / 2);
      text(label, lx, ay + 1, r.have ? (r.it === r.wearing || (!r.it && !r.wearing) ? HI : TXT) : LOCK);
      if (r.have && (r.it === r.wearing || (!r.it && !r.wearing))) rect(lx, ay + 11, width(label), 1, GOLD);
    });
    let fy = y + top + rows.length * rh + 4;
    if (foot.length) { rect(x + 6, fy, w - 12, 1, '#2e2a38'); fy += 7; foot.forEach((l, i) => text(l, x + 12, fy + i * 10, HINT)); fy += foot.length * 10 + 2; }
    const tip = 'Arrows to change   Esc to close'; text(tip, x + Math.round((w - width(tip)) / 2), y + h - 12, DIM);
  };
})(window);
