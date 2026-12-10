// Everything on top of the world: text, bag, menus, tips. Drawn at art resolution with a 5x7 pixel font.
// It is redrawn every frame and notes where each button landed, so clicks are tested against what you see.
(function (g) {
  const H = g.HUM;
  // printable ASCII 32..126, five column bytes per glyph, bit 0 = top row
  const F = ('0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649552250 0005030000 001c224100 0041221c00 14083e0814 08083e0808 0050300000 0808080808 0060600000 2010080402 ' +
    '3e5149453e 00427f4000 4261514946 2141454b31 1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e 0036360000 0056360000 0814224100 1414141414 0041221408 0201510906 ' +
    '324979413e 7e1111117e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e4149497a 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e ' +
    '7f09090906 3e4151215e 7f09192946 4649494931 01017f0101 3f4040403f 1f2040201f 3f4038403f 6314081463 0708700807 6151494543 007f414100 0204081020 0041417f00 0402010204 4040404040 ' +
    '0001020400 2054545478 7f48444438 3844444420 384444487f 3854545418 087e090102 0c5252523e 7f08040478 00447d4000 2040443d00 7f10284400 00417f4000 7c04180478 7c08040478 3844444438 ' +
    '7c14141408 081414187c 7c08040408 4854545420 043f444020 3c4040207c 1c2040201c 3c4030403c 4428102844 0c5050503c 4464544c44 0008364100 00007f0000 0041360800 1008081008').split(' ').map(h => [0, 2, 4, 6, 8].map(i => parseInt(h.substr(i, 2), 16)));
  Object.entries({ p: [508, 68, 68, 68, 56], q: [56, 68, 68, 68, 508], g: [56, 324, 324, 324, 252], y: [60, 320, 320, 320, 252] }).forEach(([k, v]) => { F[k.charCodeAt(0) - 32] = v; });   // real descenders
  F['·'.charCodeAt(0) - 32] = [0, 0, 8, 0, 0]; F['—'.charCodeAt(0) - 32] = [8, 8, 8, 8, 8]; F['–'.charCodeAt(0) - 32] = [8, 8, 8, 8, 0]; F['…'.charCodeAt(0) - 32] = [64, 0, 64, 0, 64];
  // pictures that are not items: places things can be, and buttons
  const GLYPH = {
    pockets: ['................', '.....kkkkkk.....', '....kYYYYYYk....', '...kYkkkkkkYk...', '...kYksKKskYk...', '...kYkKKKKkYk...', '...kyYkkkkYyk...', '..kYYyyyyyyYYk..', '..kYYYkYYkYYYk..', '..kYyYYYYYYyYk..', '..kYykkkkkkyYk..', '..kYykyyyykyYk..', '..kYykyyyykyYk..', '..kyYkkkkkkYyk..', '...kkkkkkkkkk...', '................'],
    floor: ['................', '................', '................', '.......kk.......', '.....kkDdkk.....', '...kkDDddDDkk...', '.kkDDddDDddDDkk.', '.kddDDddDDddDDk.', '.kkDDddDDddDDkk.', '...kkDDddDDkk...', '.....kkDdkk.....', '.......kk.......', '................', '................', '................', '................'],
    store: ['................', '................', '..kkkkkkkkkkkk..', '..kDDDDDDDDDdk..', '..kdCCCCCCCCck..', '..kkkkkkkkkkkk..', '..kdddDkkDddCk..', '..kdddDwwDddCk..', '..kdddDkkDddCk..', '..kddddddddCCk..', '..kdCCCCCCCCck..', '..kddddddddCCk..', '..kCcccccccccK..', '..kkkkkkkkkkkk..', '................', '................'],
    sound: ['................', '................', '.......kk....kk.', '......kwk.kk.kwk', '.....kwwk.kwkkwk', '..kkkwwwkkkwkkwk', '..kwwwwwkwkwkkwk', '..kwwwwwkwkwkkwk', '..kwwwwwkwkwkkwk', '..kkkwwwkkkwkkwk', '.....kwwk.kwkkwk', '......kwk.kk.kwk', '.......kk....kk.', '................', '................', '................'],
    menu: ['................', '................', '................', '..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..', '..kkkkkkkkkkkk..', '................', '..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..', '..kkkkkkkkkkkk..', '................', '..kkkkkkkkkkkk..', '..kwwwwwwwwwwk..', '..kkkkkkkkkkkk..', '................', '................'],
    hide: ['................', '................', '................', '......kkkk......', '.....kYYYYk.....', '....kYkkkkYk....', '....kYkKKkYk....', '...kkYkkkkYkk...', '..kYYkYYYYkYYk..', '..kYyYkkkkYyYk..', '..kYyyYYYYyyYk..', '..kyYkyyyykYyk..', '..kYYYkkkkYYYk..', '..kkkkkkkkkkkk..', '................', '................'],
    map: ['................', '................', '..kkkkkkkkkkkk..', '..kDDDkdddkDDk..', '..kDdDkdDdkDdk..', '..kDDDkdddkDDk..', '..kDYDkdddkDDk..', '..kDDDkddYkDDk..', '..kDDDkdddkDDk..', '..kDdDkdDdkDdk..', '..kDDDkdddkDDk..', '..kkkkkkkkkkkk..', '................', '................', '................', '................'],
    mute: ['................', '................', '.......kk.......', '......kwk.......', '.....kwwkkk..kk.', '..kkkwwwkRRkkRRk', '..kwwwwwkkRRRRk.', '..kwwwwwk.kRRk..', '..kwwwwwkkRRRRk.', '..kkkwwwkRRkkRRk', '.....kwwkkk..kk.', '......kwk.......', '.......kk.......', '................', '................', '................']
  };
  // one sheet for everything, used by the bag, the buttons and the things on the floor
  H.iconSheet = () => {
    const all = [...Object.values(H.items).map(i => i.art), ...Object.values(GLYPH)], cv = document.createElement('canvas'); cv.width = 256; cv.height = 16 * Math.ceil(all.length / 16);
    const c = cv.getContext('2d'); all.forEach((art, k) => art.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = '#' + H.iconPal[ch]; c.fillRect((k % 16) * 16 + x, (k >> 4) * 16 + y, 1, 1); } })));
    H.glyph = Object.fromEntries(Object.keys(GLYPH).map((k, i) => [k, Object.keys(H.items).length + i])); return cv;
  };

  // the last thing you see. e: { k, t, words }
  H.ending = (U, e) => {
    const { c, text, width, rect } = U.pen, W = U.W, T = U.H; c.globalAlpha = Math.min(1, e.t * 6); rect(0, 0, W, T, '#020203'); c.globalAlpha = 1;
    if (e.k === 'smiler' && e.t < 1.9) { const A = g.LOOKS.smiler, f = e.t < .25 ? 0 : 4 + Math.min(2, Math.floor((e.t - .25) * 7)), k = Math.max(1, Math.round(2 + e.t * e.t * 7)); c.globalAlpha = e.t > 1.6 ? Math.max(0, (1.9 - e.t) / .3) : 1; c.imageSmoothingEnabled = false; c.drawImage(A.color, f * A.w, 0, A.w, A.h, Math.round(W / 2 - A.w * k / 2), Math.round(T / 2 - A.h * k * .55), A.w * k, A.h * k); c.globalAlpha = 1; }
    const t = e.t - (e.k === 'smiler' ? 2.1 : .9); if (t > 0) e.words.forEach((s, i) => { c.globalAlpha = Math.max(0, Math.min(1, (t - i * 1.1) * 1.6, (e.len - e.t) * 2)); text(s, Math.round((W - width(s)) / 2), Math.round(T / 2) - 8 + i * 14, i ? '#a8927c' : '#f7e9c4'); }); c.globalAlpha = 1;
  };

  const INK = '#05060a', BG = '#0d0d16', LINE = '#dcc79c', DIM = '#8f8688', TXT = '#f7e9c4', HI = '#fffbe6', GOLD = '#e9b548', RED = '#de5a42';
  H.UI = (canvas, icons) => {
    const c = canvas.getContext('2d'); let VW = 1, VH = 1, ttl = null, msg = null, menu = null, deal = null, toast = null, regs = [], m = { x: -99, y: -99 }, press = null, drag = null, lastRow = null, stirred = 0;
    const timedToasts = [];
    const width = (s, k = 1) => { let w = 0; for (const ch of s) w += adv(ch) * k; return w - k; };
    const adv = ch => { if (ch === ' ') return 4; const q = F[ch.charCodeAt(0) - 32]; if (!q) return 6; let a = 5; while (a > 1 && !q[a - 1]) a--; let b = 0; while (b < 4 && !q[b]) b++; return a - b + 1; };
    const text = (s, x, y, col, k = 1, gap = 0) => { c.fillStyle = col; for (const ch of s) { const q = F[ch.charCodeAt(0) - 32]; if (q && ch !== ' ') { let b = 0; while (b < 4 && !q[b]) b++; for (let i = b; i < 5; i++) for (let j = 0; j < 9; j++) if (q[i] >> j & 1) c.fillRect(x + (i - b) * k, y + j * k, k, k); } x += adv(ch) * k + gap; } };
    const wrap = (s, w) => { const out = []; let l = ''; for (const q of s.split(' ')) { if (l && width(l + ' ' + q) > w) { out.push(l); l = q; } else l = l ? l + ' ' + q : q; } out.push(l); return out; };
    const clip = (s, w) => { if (width(s) <= w) return s; while (s && width(s + '..') > w) s = s.slice(0, -1); return s + '..'; };
    const shade = (s, x, y, col, k = 1, gap = 0) => { for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [0, -1], [1, 1]]) text(s, x + a * k, y + b * k, INK, k, gap); text(s, x, y, col, k, gap); };
    const rect = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const voiceColour = o => o.guide ? '#9ce0d4' : o.hostile ? '#c8cbb1' : H.net.nameColour(o.col);
    const wave = (x, y, level, t, col) => {
      const strength = Math.min(1, Math.sqrt(level * 9));
      for (let i = 0; i < 3; i++) {
        const bounce = .65 + .35 * Math.sin(t * 23 + i * 2.2);
        const h = 1 + Math.round(strength * bounce * (i === 1 ? 6 : 4));
        rect(Math.round(x) + i * 2, Math.round(y - h / 2), 1, h, col);
      }
    };
    const frame = (x, y, w, h, line = LINE, bg = BG) => { rect(x - 1, y - 1, w + 2, h + 2, INK); rect(x, y, w, h, line); rect(x + 1, y + 1, w - 2, h - 2, bg); };
    const icon = (n, x, y, a = 1) => { const o = c.globalAlpha; c.globalAlpha = o * a; c.drawImage(icons, (n % 16) * 16, (n >> 4) * 16, 16, 16, x, y, 16, 16); c.globalAlpha = o; };
    // lays a real, see-through page element over something drawn here, for typing, links and screen readers
    const place = (el, x, y, w, h) => { const p = H.px || 1, s = [x, y, w, h].map(v => v * p + 'px'), cur = document.querySelector('#view').style.cursor, id = s + cur; if (el._at === id) return; el._at = id; [el.style.left, el.style.top, el.style.width, el.style.height] = s; el.style.cursor = cur; };
    const reg = (x, y, w, h, o) => { regs.push({ x, y, w, h, ...o }); return inside(regs[regs.length - 1]); };   // returns whether the cursor is on it
    const inside = (r, p = m) => p.x >= r.x && p.y >= r.y && p.x < r.x + r.w && p.y < r.y + r.h;
    const at = p => { for (let i = regs.length - 1; i >= 0; i--) if (inside(regs[i], p)) return regs[i]; return null; };
    const kg = v => v.toFixed(v < 10 && v % 1 ? (v * 10 % 1 ? 2 : 1) : v % 1 ? 1 : 0);

    const bag = { on: false, mine: 'pockets', near: 'floor', off: { mine: 0, near: 0 } };
    const sel = (side, hs) => hs[side].find(h => h.key === bag[side]) || hs[side][0];
    const otherOf = (side, hs) => sel(side === 'mine' ? 'near' : 'mine', hs);
    let foot = null;

    function panel(side, hs, x, y, w, rows) {
      const L = hs[side], cur = sel(side, hs), list = cur.list, rh = 18, h = 38 + rows * rh + 33, max = Math.max(0, list.length - rows), off = bag.off[side] = Math.min(bag.off[side], max);
      frame(x, y, w, h); reg(x, y, w, h, { side, key: cur.key });
      L.forEach((t, i) => { const tx = x + 4 + i * 21, on = t === cur; if (tx + 20 > x + w) return; const hot = reg(tx, y + 3, 20, 19, { side, key: t.key, tab: 1, tip: t.name }); rect(tx, y + 3, 20, 19, on ? '#3a3028' : hot ? '#25222d' : '#17141d'); if (on) rect(tx, y + 21, 20, 1, GOLD); icon(t.icon, tx + 2, y + 4, on || hot ? 1 : .6); });
      const sum = H.bag.sum(list), ws = cur.cap ? `${kg(sum)} / ${cur.cap} kg` : `${kg(sum)} kg`; text(clip(cur.name, w - 16 - width(ws)), x + 6, y + 26, HI); text(ws, x + w - 6 - width(ws), y + 26, cur.cap && sum > cur.cap * .9 ? RED : DIM);
      rect(x + 5, y + 35, w - 10, 1, '#2e2a38'); if (cur.cap) rect(x + 5, y + 35, Math.round((w - 10) * Math.min(1, sum / cur.cap)), 1, sum > cur.cap * .9 ? RED : GOLD);
      if (!list.length) text(cur.key === 'floor' ? 'Nothing at your feet.' : 'Empty.', x + 8, y + 45, DIM);
      for (let i = 0; i < rows && i + off < list.length; i++) {
        const p = list[i + off], it = H.items[p.i], ry = y + 38 + i * rh, on = reg(x + 2, ry, w - 4, rh, { side, key: cur.key, row: i + off }) && !menu && !drag, lift = drag && drag.key === cur.key && drag.row === i + off;
        if (on) { rect(x + 2, ry, w - 4, rh, '#25222d'); foot = { side, it, p }; } icon(it.n, x + 4, ry + 1, lift ? .3 : 1);
        const n = p.n > 1 ? ` x${p.n}` : '', kw = kg(H.bag.kg(p)); text(clip(it.name, w - 40 - width(kw) - (n ? width(n) + 3 : 0)) + n, x + 24, ry + 6, lift ? DIM : TXT); text(kw, x + w - 8 - width(kw), ry + 6, DIM);
      }
      if (max) { for (const [d, yy, s] of [[-1, y + 38, '^'], [1, y + 38 + rows * rh - 11, 'v']]) if (d < 0 ? off > 0 : off < max) { const on = reg(x + w - 12, yy, 10, 11, { side, key: cur.key, scroll: d }); rect(x + w - 12, yy, 10, 11, on ? '#3a3028' : BG); text(s, x + w - 10, yy + 2, GOLD); } }
      const fy = y + h - 32; rect(x + 5, fy, w - 10, 1, '#2e2a38');
      if (foot && foot.side === side) wrap(foot.it.desc, w - 14).slice(0, 3).forEach((l, i) => text(l, x + 6, fy + 4 + i * 9, '#a8927c'));
      else if (list.length && side === 'near') { const s = 'Take all', bw = width(s) + 12, on = reg(x + 6, fy + 7, bw, 15, { side, key: cur.key, all: 1 }); rect(x + 6, fy + 7, bw, 15, on ? '#4a3a24' : '#25222d'); text(s, x + 12, fy + 11, on ? HI : TXT); }
      return h;
    }

    const U = {
      pen: { c, text, width, wrap, rect, shade, reg, frame, icon, place, hot: () => { const v = stirred; return v > 0; } }, get W() { return VW; }, get H() { return VH; }, get open() { return !!(menu || deal || bag.on || msg); },
      get bagOn() { return bag.on; }, get talking() { return !!msg; }, get menuOn() { return !!menu; }, regs: () => regs,
      resize(w, h) { VW = w; VH = h; canvas.width = w; canvas.height = h; },
      title(a, b, big) { ttl = { a: a || '', b: b || '', t: 0, big }; },
      say(s, done) { msg = { p: [].concat(s), i: 0, t: 0, done }; menu = null; },
      next() { if (!msg) return false; if (msg.t * 48 < msg.p[msg.i].length) { msg.t = 99; return true; } if (++msg.i < msg.p.length) { msg.t = 0; return true; } const d = msg.done; msg = null; d && d(); return false; },
      toast(s, duration) { if (duration === undefined) toast = { s, t: 0, duration: 2 }; else timedToasts.push({ s, t: 0, duration }); },
      clear() { msg = menu = deal = toast = ttl = null; timedToasts.length = 0; U.bag(false); },
      menu(title, list, x = m.x, y = m.y) { menu = list.length ? { title, list, x, y } : null; },
      // two ways to answer something, with what each one risks. d: { key, title, opts: [[name, what it means, pick]], left, all, note }. Without opts: waiting. null puts it away
      deal(d) { deal = d && { ...d, sel: deal && deal.key === d.key ? deal.sel : -1 }; if (d) { menu = null; U.bag(false); } }, get dealOn() { return deal; },
      dealKey(c) { if (!deal || !deal.opts) return false; const k = { Digit1: 0, Digit2: 1 }[c]; if (k !== undefined) { const f = deal.opts[k][2]; f(); return true; } if (['ArrowLeft', 'KeyA'].includes(c)) deal.sel = 0; else if (['ArrowRight', 'KeyD'].includes(c)) deal.sel = 1; else if (['Enter', 'Space', 'KeyE'].includes(c)) { if (deal.sel >= 0) deal.opts[deal.sel][2](); } else return false; return true; },
      bag(on, key) {
        bag.on = on ?? !bag.on;
        if (bag.on && key) { bag.from = key === 'floor' ? null : key; bag.near = key; bag.off.near = 0; }
        if (!bag.on) { bag.from = null; bag.near = 'floor'; bag.off.near = 0; drag = press = lastRow = null; menu = null; }
      },
      get bagFrom() { return bag.from; },
      near: () => bag.near, mine: k => { bag.mine = k; },
      close() { if (menu) { menu = null; return true; } if (H.closet && H.closet.on) { H.closet.close(); return true; } if (bag.on) { U.bag(false); return true; } return false; },
      // pointer: each returns true when the interface used it, so the world does not
      move(x, y) { if (x !== m.x || y !== m.y) stirred = 2; m = { x, y }; if (press && !drag && Math.hypot(x - press.x, y - press.y) > 4) drag = press; },
      over: () => !!(menu || drag || at(m)),
      down(x, y, btn, dbl) {
        m = { x, y }; const r = at(m);
        if (msg) { U.next(); return true; }
        if (menu) { const k = r && r.pick; const l = menu.list; menu = null; if (k !== undefined) l[k][1](); return true; }
        if (!r) return false;
        if (r.hit) r.hit();
        else if (r.scroll) bag.off[r.side] += r.scroll;
        else if (r.tab && btn === 2 && r.key === 'pack') U.menu(null, H.itemVerbs('pack', -1));
        else if (r.tab) { bag[r.side] = r.key; bag.off[r.side] = 0; }
        else if (r.all) H.takeAll(r.key);
        else if (r.row !== undefined) {
          if (btn === 2) { const hs = H.holds(), o = otherOf(r.side, hs); U.menu(null, H.itemVerbs(r.key, r.row, r.side, o)); }
          else if (dbl && lastRow === r.key + r.row) { H.shift(r.key, r.row, otherOf(r.side, H.holds()).key); lastRow = null; }
          else { press = { key: r.key, row: r.row, side: r.side, x, y }; lastRow = r.key + r.row; }
        }
        return true;
      },
      hold() { if (!press || drag) return false; const p = press; press = null; U.down(p.x, p.y, 2); return true; },   // long press on a touch screen
      up(x, y) { m = { x, y }; if (drag) { const r = at(m); if (!r) H.shift(drag.key, drag.row, 'floor'); else if (r.key && r.key !== drag.key) H.shift(drag.key, drag.row, r.key); } const used = !!press; press = drag = null; return used; },
      wheel(d) { if (H.front && H.front.wheel(d)) return true; const r = at(m); if (r && r.side) { bag.off[r.side] = Math.max(0, bag.off[r.side] + Math.sign(d)); return true; } return false; },
      draw(s) {                                      // s: { mark, t, front, end, tip, stick, torch, rest }
        const { t } = s; c.clearRect(0, 0, VW, VH); const dt = Math.min(.1, Math.max(0, t - (U.last ?? t))); U.last = t; regs = []; foot = null;
        const notice = () => {
          if (toast && (toast.t += dt) > toast.duration) toast = null;
          const timed = timedToasts[0];
          if (timed && (timed.t += dt) > timed.duration) timedToasts.shift();
          const note = timedToasts[0] || toast;
          if (!note) return;
          c.globalAlpha = Math.min(1, (note.duration - note.t) * 3);
          const lines = timedToasts.length ? wrap(note.s, VW - 16) : [note.s];
          lines.forEach((s, i) => shade(s, Math.round((VW - width(s)) / 2), VH - 70 + i * 11, HI));
          c.globalAlpha = 1;
        };
        if (s.front) { H.front.draw(s.front); notice(); if (stirred > 0) stirred--; return; }
        if (s.end) { H.ending(U, s.end); return; }
        for (const o of s.names || []) { c.globalAlpha = o.a; shade(o.name, Math.round(o.x - width(o.name) / 2), Math.round(o.y), voiceColour(o)); } c.globalAlpha = 1;
        const offscreen = [];
        for (const o of s.speakers || []) {
          const head = o.head;
          if (!head || head.a <= .03 || head.x < 4 || head.x >= VW - 4 || head.y < 8 || head.y >= VH) {
            if (o.name) offscreen.push(o);
            continue;
          }
          const label = o.label ? width(o.label) : 0;
          const left = Math.round(head.x - label / 2), right = left + label + 4;
          const beside = label && (right + 5 <= VW || left >= 8);
          const x = beside ? (right + 5 <= VW ? right : left - 8) : head.x - 2;
          c.globalAlpha = head.a * .85;
          wave(x, head.y + (beside ? 4 : label ? -5 : -2), o.level, t, voiceColour(o));
        }
        c.globalAlpha = 1;
        for (const [x, y] of s.pings || []) {
          rect(x - 2, y - 16, 5, 8, INK); rect(x, y - 15, 1, 4, GOLD); rect(x, y - 10, 1, 1, GOLD);
        }
        const speech = s.bubble;
        let captionTop = VH - 42;
        if (speech) {
          const [ax, ay] = speech.anchor || [], on = ax >= 5 && ax < VW - 5 && ay >= 38 && ay < VH;
          const speaker = !on && offscreen.find(o => o.id === speech.speaker && o.id != null);
          const inset = on ? 0 : 9;
          const text0 = on ? speech.text : speech.name + ': ' + speech.text;
          const lines = wrap(text0, Math.min(VW - 24 - inset, 240)), w = Math.min(VW - 8, Math.max(...lines.map(width)) + 14 + inset);
          const h = lines.length * 10 + 10, x = Math.round(Math.max(4, Math.min(VW - w - 4, (on ? ax : VW / 2) - w / 2)));
          const y = Math.round(on ? Math.max(4, ay - h - 13) : VH - h - 42);
          frame(x, y, w, h);
          if (!on) captionTop = y;
          if (speaker) {
            wave(x + 7, y + 9, speaker.level, t, voiceColour(speaker));
            offscreen.splice(offscreen.indexOf(speaker), 1);
          }
          if (on) {
            const tail = Math.round(Math.max(x + 4, Math.min(x + w - 5, ax)));
            rect(tail - 2, y + h - 1, 5, 2, '#9ce0d4'); rect(tail - 1, y + h + 1, 3, 2, '#9ce0d4'); rect(tail, y + h + 3, 1, 2, '#9ce0d4');
          }
          let n = Math.floor(speech.elapsed * 48) + (on ? 0 : speech.name.length + 2);
          for (let i = 0; i < lines.length; i++) {
            text(lines[i].slice(0, Math.max(0, n)), x + 7 + inset, y + 5 + i * 10, TXT);
            n -= lines[i].length + 1;
          }
        }
        for (const o of offscreen) {
          const name = clip(o.name, VW - 38), w = width(name) + 23;
          const x = Math.round((VW - w) / 2), y = captionTop - 19;
          if (y < 32) break;
          frame(x, y, w, 16);
          wave(x + 7, y + 8, o.level, t, voiceColour(o));
          text(name, x + 16, y + 4, voiceColour(o));
          captionTop = y;
        }
        if (ttl) { ttl.t += dt; const o = Math.min(1, ttl.t * 2, (4.2 - ttl.t) * 1.2); if (o <= 0) ttl = null; else { c.globalAlpha = o; shade(ttl.a, 18, VH - 46, '#dcc79c', 1, 1); shade(ttl.b, 18, VH - 34, HI, 2, 1); c.globalAlpha = 1; } }
        if (s.mark) { const [x, y0] = s.mark, y = y0 - 5 + Math.round(Math.sin(t * 3)); rect(x - 3, y - 1, 7, 3, INK); rect(x - 2, y - 2, 5, 5, INK); rect(x - 2, y, 5, 1, TXT); rect(x - 1, y - 1, 3, 3, TXT); }
        const bt = [[H.items.backpack.n, () => U.bag(), 'Bag (Tab)', bag.on], [H.glyph.map, () => H.mapToggle(), 'Map (M)', !!s.map], ...(s.torch ? [[H.items.torch.n, () => H.torch(), `Flashlight (F), ${s.torch.left}`, s.torch.on]] : []), ...(H.touch ? [[H.glyph.hide, () => H.hide(), 'Hide', s.rest]] : []), [H.glyph[H.muted ? 'mute' : 'sound'], () => H.sound && H.sound.mute(), 'Sound (N)'], [H.glyph.menu, () => H.pause(true), 'Menu (Esc)']];
        bt.forEach(([ic, hit, tip, lit], i) => { const on = reg(8 + i * 25, 8, 22, 22, { hit, tip }); frame(8 + i * 25, 8, 22, 22, on || lit ? GOLD : '#3a3644', 'rgba(13,13,22,.8)'); icon(ic, 11 + i * 25, 11, on || lit ? 1 : .75); if (s.torch && ic === H.items.torch.n) { rect(11 + i * 25, 28, 16, 1, '#2e2a38'); rect(11 + i * 25, 28, Math.round(16 * s.torch.k), 1, s.torch.k < .2 ? RED : GOLD); } });
        const sending = s.sending, listening = H.voice.listening && !H.muted;
        if (sending || listening) {
          const x = 8 + bt.length * 25;
          reg(x, 8, 22, 22, { tip: sending ? 'Transmitting (V)' : 'Receiving voice' });
          frame(x, 8, 22, 22, sending ? GOLD : '#3a3644', 'rgba(13,13,22,.8)');
          if (sending) wave(x + (listening ? 5 : 9), 19, s.micLevel, t, GOLD);
          if (listening) for (let i = 0; i < 3; i++) rect(x + 12 + i * 2, 20 - i * 2, 1, 2 + i * 2, TXT);
        }
        if (s.map) H.map.draw(U, s.map);
        if (H.closet) H.closet.draw(U);
        if (bag.on) { const hs = H.holds(), w = Math.min(196, Math.floor((VW - 22) / 2)), rows = Math.max(4, Math.min(9, Math.floor((VH - 120) / 18), 1 + Math.max(sel('mine', hs).list.length, sel('near', hs).list.length))); if (!hs.near.some(h => h.key === bag.near)) { bag.near = 'floor'; } if (!hs.mine.some(h => h.key === bag.mine)) bag.mine = 'pockets'; panel('mine', hs, 8, 36, w, rows); panel('near', hs, VW - 8 - w, 36, w, rows); }
        if (s.stick) { const k = s.stick; c.globalAlpha = .5; for (let a = 0; a < 40; a++) rect(Math.round(k.x + Math.cos(a / 20 * Math.PI) * 26), Math.round(k.y + Math.sin(a / 20 * Math.PI) * 26), 2, 2, TXT); rect(Math.round(k.x + k.dx * 26) - 6, Math.round(k.y + k.dy * 26) - 6, 13, 13, TXT); c.globalAlpha = 1; }
        notice();
        if (s.stays && !msg && !deal) { const w = Math.max(70, width(s.stays.text)), x = Math.round((VW - w) / 2), y = VH - 34; shade(s.stays.text, Math.round((VW - width(s.stays.text)) / 2), y - 12, TXT); rect(x - 1, y - 1, w + 2, 4, INK); rect(x, y, w, 2, '#3a3644'); rect(x, y, Math.ceil(w * s.stays.k), 2, s.stays.k < .25 ? RED : GOLD); }
        if (deal) {
          const O = deal.opts, w = Math.min(VW - 16, O ? 300 : 190), bw = Math.floor((w - 27) / 2), N = O ? O.map(o => wrap(o[1], bw - 14)) : [], bh = O ? 24 + Math.max(...N.map(l => l.length)) * 10 : 0, T = wrap(deal.title, w - 24), h = 16 + T.length * 11 + (O ? bh + 8 : 0) + 12 + (deal.note ? 12 : 0), x = Math.round((VW - w) / 2), y = VH - h - 14; let yy = y + 11; frame(x, y, w, h); reg(x, y, w, h, {});
          T.forEach(l => { text(l, x + Math.round((w - width(l)) / 2), yy, HI); yy += 11; }); yy += 3;
          if (O) { O.forEach((o, i) => { const bx = x + 9 + i * (bw + 9), on = reg(bx, yy, bw, bh, { hit: o[2] }) || deal.sel === i; frame(bx, yy, bw, bh, on ? GOLD : '#3a3644', on ? '#2a2320' : '#14121b'); text(o[0], bx + 8, yy + 8, on ? HI : GOLD); N[i].forEach((l, k) => text(l, bx + 8, yy + 21 + k * 10, on ? TXT : DIM)); }); yy += bh + 8; }
          if (deal.note) { text(deal.note, x + Math.round((w - width(deal.note)) / 2), yy, DIM); yy += 12; }
          if (deal.left !== undefined) { deal.left = Math.max(0, deal.left - dt); rect(x + 9, yy + 2, w - 18, 2, '#2e2a38'); rect(x + 9, yy + 2, Math.ceil((w - 18) * deal.left / deal.all), 2, deal.left < 5 ? RED : GOLD); }
        }
        if (msg) { msg.t += dt; const w = Math.min(VW - 24, 380), L = wrap(msg.p[msg.i], w - 28), h = L.length * 11 + 19, x = Math.round((VW - w) / 2), y = VH - h - 14; frame(x, y, w, h); let n = Math.floor(msg.t * 48); L.forEach((l, i) => { text(l.slice(0, Math.max(0, n)), x + 14, y + 10 + i * 11, TXT); n -= l.length + 1; }); if (n > 0 && t % 1 < .6) { rect(x + w - 11, y + h - 8, 5, 1, GOLD); rect(x + w - 10, y + h - 7, 3, 1, GOLD); rect(x + w - 9, y + h - 6, 1, 1, GOLD); } }
        if (menu) { const T = menu.title, w = Math.max(64, ...menu.list.map(q => width(q[0]) + 18), T ? width(T) + 16 : 0), h = menu.list.length * 14 + (T ? 16 : 4), x = Math.min(menu.x, VW - w - 4), y = Math.min(menu.y, VH - h - 4); frame(x, y, w, h); if (T) { text(T, x + 7, y + 5, GOLD); rect(x + 4, y + 14, w - 8, 1, '#2e2a38'); } menu.list.forEach((q, i) => { const ry = y + (T ? 15 : 2) + i * 14, on = reg(x + 1, ry, w - 2, 14, { pick: i }); if (on) rect(x + 1, ry, w - 2, 14, '#3a3028'); text(q[0], x + 8, ry + 4, on ? HI : TXT); }); }
        else if (drag) { const l = H.holds(), p = [...l.mine, ...l.near].find(h => h.key === drag.key), q = p && p.list[drag.row]; if (q) icon(H.items[q.i].n, m.x - 8, m.y - 8, .9); }
        else { const r = at(m), tip = r ? r.tip && { t: r.tip } : !msg && s.tip; if (tip && !H.touch) { const w = Math.max(width(tip.t), tip.sub ? width(tip.sub) : 0) + 10, h = tip.sub ? 23 : 13, x = Math.max(2, Math.min(m.x + 12, VW - w - 3)), y = Math.max(2, Math.min(m.y + 12, VH - h - 3)); rect(x, y, w, h, 'rgba(5,6,10,.86)'); text(tip.t, x + 5, y + 3, tip.off ? DIM : HI); if (tip.sub) text(tip.sub, x + 5, y + 13, tip.off ? RED : '#a8927c'); } }
      }
    };
    return U;
  };
})(window);
