// The front of the game: the studio card, the sign that lights up, and the menu. The same menu opens with Esc.
// Letters are glass tubes: strokes on a grid ten units tall, drawn at the game's own pixel size.
(function (g) {
  const H = g.HUM, GAME = 'BACKROOMS', SUB = 'ONLINE', KEEP = 'hum-set';
  const arc = (x, y, a, b, f, t) => { const n = Math.max(4, Math.ceil(Math.abs(t - f) / 14)), o = []; for (let i = 0; i <= n; i++) { const q = (f + (t - f) * i / n) * Math.PI / 180; o.push([x + Math.cos(q) * a, y + Math.sin(q) * b]); } return o; };
  const ring = (x, y, a, b) => arc(x, y, a, b, 0, 360), bowl = ring(3, 6.5, 3, 3.5);
  const GLYPH = {
    B: [6.8, [[0, 0], [0, 10]], [[0, 0], [4, 0], ...arc(4, 2.4, 2.3, 2.4, -90, 90), [0, 4.8]], [[4, 4.8], ...arc(4.1, 7.4, 2.7, 2.6, -90, 90), [0, 10]]], A: [7.2, [[0, 10], [3.6, 0], [7.2, 10]], [[1.3, 6.6], [5.9, 6.6]]], C: [6.4, arc(3.8, 5, 3.8, 5, -48, -312)],
    K: [6.6, [[0, 0], [0, 10]], [[6.2, 0], [0, 6]], [[2.3, 3.9], [6.6, 10]]], R: [6.8, [[0, 10], [0, 0], [4, 0], ...arc(4, 2.7, 2.6, 2.7, -90, 90), [0, 5.4]], [[3.4, 5.4], [6.8, 10]]], O: [7.6, ring(3.8, 5, 3.8, 5)], M: [8, [[0, 10], [0, 0], [4, 6.4], [8, 0], [8, 10]]],
    S: [6.4, [...arc(3.3, 2.6, 3, 2.6, -25, -270), ...arc(3.2, 7.55, 3.2, 2.45, -90, 155)]], N: [6.6, [[0, 10], [0, 0], [6.6, 10], [6.6, 0]]], L: [5.4, [[0, 0], [0, 10], [5.4, 10]]], I: [.1, [[0, 0], [0, 10]]], E: [5.6, [[5.6, 0], [0, 0], [0, 10], [5.6, 10]], [[0, 4.9], [4.6, 4.9]]],
    b: [6, [[0, 0], [0, 10]], bowl], e: [6, [[.1, 6.3], [6, 6.3], ...arc(3, 6.5, 3, 3.5, -4, -310)]], n: [5.6, [[0, 3], [0, 10]], [...arc(2.8, 6, 2.8, 3, 180, 360), [5.6, 10]]], z: [5.4, [[.1, 3.1], [5.2, 3.1], [0, 10], [5.4, 10]]], o: [6, bowl], y: [6, [[0, 3], [3, 9.8]], [[6, 3], [3, 9.8], [1.2, 12.8]]],
    g: [6, bowl, [[6, 3], [6, 10.6], ...arc(3, 10.6, 3, 2.6, 0, 155)]], a: [6, bowl, [[6, 3], [6, 10]]], m: [8.8, [[0, 3], [0, 10]], [...arc(2.2, 5.5, 2.2, 2.5, 180, 360), [4.4, 10]], [[4.4, 5.5], ...arc(6.6, 5.5, 2.2, 2.5, 180, 360), [8.8, 10]]], s: [5, [...arc(2.6, 4.75, 2.3, 1.75, -25, -270), ...arc(2.5, 8.25, 2.5, 1.75, -90, 155)]], ' ': [3.4]
  };
  const gap = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dy * t); };
  const PAD = 12, cache = {};
  // paint(d, r, x, y) -> colour or null: d is how far this pixel is from the middle of the tube
  const letter = (ch, k, r, key, paint) => { const id = ch + k + key; if (cache[id]) return cache[id]; const [w, ...L] = GLYPH[ch], c = document.createElement('canvas'); c.width = Math.ceil(w * k) + PAD * 2 + 1; c.height = Math.ceil(14 * k) + PAD * 2; const x = c.getContext('2d'); if (L.length) for (let b = 0; b < c.height; b++) for (let a = 0; a < c.width; a++) { const p = [(a - PAD) / k, (b - PAD) / k]; let d = 99; for (const l of L) for (let i = 1; i < l.length; i++) d = Math.min(d, gap(p, l[i - 1], l[i])); const col = paint(d * k, r, a, b); if (col) { x.fillStyle = col; x.fillRect(a, b, 1, 1); } } return cache[id] = c; };
  const LIT = (d, r, x, y) => d < r * .42 ? '#fffdf0' : d < r * .78 ? '#fff0b4' : d < r ? '#e9b548' : d < r + 1.1 ? '#4a2c10' : d < r + 9 && (1 - (d - r) / 9) ** 1.7 * .62 > H.bayer(x, y) ? 'rgba(233,165,66,.34)' : null;
  const OFF = (d, r) => d < r * .42 ? '#6a675e' : d < r ? '#36342f' : d < r + 1.1 ? '#08080b' : null;

  const HELP = () => H.touch ? [['Drag', 'walk, further to run'], ['Tap', 'use, take, open'], ['Hold', 'everything else you can do with it'], ['Top left', 'bag, map, flashlight, hide, sound, menu'], ['Walk slowly', 'you keep your eyes on whatever is there']]
    : [['W A S D', 'walk'], ['Shift', 'run. It is loud'], ['Left click', 'use, take, open'], ['Right click', 'everything else you can do with it'], ['Hold right', 'face the cursor and walk slowly'], ['F', 'flashlight'], ['C', 'sit down, or hide'], ['Tab', 'bag'], ['M', 'map'], ['N', 'sound'], ['Esc', 'this menu']];
  const CREDITS = ['#benzo games', 'Game, music and direction', 'Ballroom (hotel) — benzo', '', '#Adapted from The Backrooms Wiki', 'backrooms-wiki.wikidot.com', 'Released under CC BY-SA 3.0, as the wiki is', '', 'Level 0: u/Deveyerr, DivineAtlas, Robert Goerman, DrAkimoto', 'Level 1: Praetor3005, DivineAtlas, u/ThePizzaEater1000, etoisle, EnderMitten', 'Level 2: u/M654z, 1000dumplings, Boring Talking', 'Level 4: u/M654zy', 'Level 5: Discord13, Stretchsterz, ratscrapz', 'Level 7: u/Bart0nius, u/M654z', 'Level 37: egglord, Sariastuff', 'Entity 3, Smilers: Palico22, Stretchsterz', 'Entity 10, Skin-Stealers: AndromedaMapping1, 1000dumplings', '', 'Full list with links in CREDITS.md'];

  H.set = { music: 7, fx: 7, skip: 0 };
  H.loadSet = () => { if (H.TEST && !H.TEST_SAVE) return; try { Object.assign(H.set, JSON.parse(localStorage.getItem(KEEP)) || {}); } catch (e) { } };
  H.useSet = () => { if (H.sound) for (const k of ['music', 'fx']) H.sound.level(k, H.set[k] / 7); if (H.TEST && !H.TEST_SAVE) return; try { localStorage.setItem(KEEP, JSON.stringify(H.set)); } catch (e) { } };

  H.Front = U => {
    const { c, text, width, wrap, rect, shade, reg, frame, hot } = U.pen; let page = 'main', sel = 0, rows = [], scroll = 0, shown = 0;
    const dialog = document.querySelector('#online-name'), player = dialog.querySelector('input');
    const storedName = () => { try { return localStorage.getItem('hum-name'); } catch (e) { return ''; } };
    const changeOnline = () => {
      const url = new URL(location.href);
      if (H.online) { try { localStorage.removeItem('hum-online'); } catch (e) { } url.searchParams.delete('net'); }
      else {
        const name = player.value.trim(); if (!name) return;
        try { localStorage.setItem('hum-name', name); localStorage.setItem('hum-online', '1'); url.searchParams.delete('name'); }
        catch (e) { url.searchParams.set('net', ''); url.searchParams.set('name', name); }
      }
      if (url.href === location.href) location.reload(); else location.replace(url.href);
    };
    for (const type of ['keydown', 'pointerdown', 'pointerup']) dialog.addEventListener(type, e => e.stopPropagation());
    dialog.addEventListener('submit', e => { if (e.submitter && e.submitter.value === 'cancel') return; e.preventDefault(); changeOnline(); });
    const word = (s, x, y, k, r, gapk, state) => { let i = 0; for (const ch of s) { const on = state(i), im = letter(ch, k, r, on ? 'on' : 'off', on ? LIT : OFF); if (on !== null) c.drawImage(im, Math.round(x) - PAD, Math.round(y) - PAD); x += (GLYPH[ch][0] + gapk) * k; i++; } };
    const wide = (s, k, gapk) => [...s].reduce((a, ch) => a + (GLYPH[ch][0] + gapk) * k, -gapk * k);
    const clamp = v => Math.max(0, Math.min(1, v)), smooth = v => { const q = clamp(v); return q * q * (3 - 2 * q); };
    const pixels = (w, h, paint) => {
      const im = document.createElement('canvas'); im.width = w; im.height = h; const ctx = im.getContext('2d'), data = ctx.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const col = paint(x, y); if (col) { const i = (x + y * w) * 4; data.data.set(col, i); data.data[i + 3] = 255; } }
      ctx.putImageData(data, 0, 0); return im;
    };
    const puff = (w, h, lobes) => {
      const tones = [[139, 179, 186], [177, 202, 205], [209, 222, 218], [233, 238, 230], [249, 248, 236]];
      return pixels(w, h, (x, y) => {
        let body = -1, light = -1; const d = H.bayer(x, y) - .5;
        for (const [cx, cy, rx, ry] of lobes) {
          const u = (x - cx) / rx, v = (y - cy) / ry, n = 1 - u * u - v * v;
          body = Math.max(body, n); light = Math.max(light, n - v * 1.25 - u * .28);
        }
        return body + d * .15 > 0 ? tones[Math.round(clamp(.24 + light * .61 + d * .23) * 4)] : null;
      });
    };
    let sky, clouds, vox;
    const studio = (t, len, w, h, over) => {
      if (!over) {
      if (!sky || sky.height !== h) sky = pixels(128, h, (x, y) => {
        const p = Math.floor((y / h * 5 + H.bayer(x, y)) * .99), n = Math.floor(H.hash(x, y, 31) * 7) - 3;
        return [28 + p * 6 + n, 133 + p * 8 + n, 142 + p * 6 + n];
      });
      clouds ??= [
        puff(330, 140, [[44, 96, 37, 21], [87, 79, 47, 33], [140, 61, 49, 49], [190, 76, 51, 40], [243, 91, 56, 29], [286, 103, 37, 17]]),
        puff(300, 126, [[42, 89, 38, 22], [82, 82, 45, 31], [133, 60, 43, 46], [177, 63, 39, 35], [211, 83, 47, 28], [251, 96, 38, 16]])
      ];
      c.imageSmoothingEnabled = false; for (let x = 0; x < w; x += sky.width) c.drawImage(sky, x, 0);
      for (const [i, x, y, size, speed] of [[1, .71, .055, .58, 4], [0, -.16, .28, .75, 6], [0, .57, .56, 1.15, 8], [1, -.26, .72, 1.35, 10]]) {
        const kk = Math.min(w / 640, h / 360), im = clouds[i], z = kk * size; c.drawImage(im, Math.round(x * w - t * speed * kk), Math.round(y * h), Math.round(im.width * z), Math.round(im.height * z));
      }
      }
      // Biplane, isometric: a little voxel model (a = along the nose, b = across the wings, z = up), nose to the upper right
      if (!vox) { vox = []; const box = (a0, a1, b0, b1, z0, z1, col) => { for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (let z = z0; z <= z1; z++) vox.push([a, b, z, col]); };
        box(0, 17, -1, 1, 2, 4, 1); box(17, 18, -1, 1, 2, 4, 2); box(7, 9, -1, 1, 5, 5, 3); box(0, 3, -4, 4, 4, 4, 1); box(0, 2, 0, 0, 5, 8, 2);
        box(10, 14, -12, 12, 1, 1, 1); box(10, 14, -12, 12, 7, 7, 2); for (const y of [-8, 8]) box(12, 12, y, y, 2, 6, 3); box(13, 13, -1, 1, 5, 6, 3); for (const y of [-3, 3]) box(14, 14, y, y, -1, 0, 3);
        vox.sort((p, q) => (p[1] + p[0]) - (q[1] + q[0]) || p[2] - q[2]); }
      const P = Math.max(1, Math.round(Math.min(w / 640, h / 360) * 3)), u = t / len, px0 = w * (-.12 + 1.25 * u), py0 = h * (.70 - .62 * u) + Math.sin(t * 2.1) * 2 * P, COL = [null, ['#c89b6a', '#9c7448'], ['#f2deb0', '#c9b384'], ['#5a5450', '#3c3836']];
      c.globalAlpha = .18; for (const [a, b, z] of vox) if (z <= 2) rect(Math.round(px0 + (b + a) * P), Math.round(py0 + ((b - a) / 2 + 26) * P), P, P, '#1d3b24'); c.globalAlpha = 1;   // its shadow, far below
      for (const [a, b, z, k] of vox) { const top = !vox.some(v => v[0] === a && v[1] === b && v[2] === z + 1), col = COL[k][top || b < 0 ? 0 : 1]; rect(Math.round(px0 + (b + a) * P), Math.round(py0 + ((b - a) / 2 - z) * P), P, P, col); }
      const spin = Math.floor(t * 30) % 2; for (let i = -4; i <= 4; i++) { const a = 19, b = spin ? i : 0, z = 3 + (spin ? 0 : i); rect(Math.round(px0 + (b + a) * P), Math.round(py0 + ((b - a) / 2 - z) * P), P, P, '#fff4d8'); }
      const k = Math.min(w / 640, h / 360), small = Math.max(1.1, Math.min(2, k * 2)), big = small * 2.55, G = 2.1;
      const credit = (s, x, y, size, at, name) => {
        if (t < at) return; c.globalAlpha = smooth((t - at) / .30);
        const imKey = name ? 'studio name' : 'studio credit', paint = (d, r, a, b) => d < r ? (name && (b - PAD) / (size * 12) > H.bayer(a, b) + .20 ? '#eadcb7' : name ? '#fff8df' : '#e2eddf') : d < r + 1.4 ? '#2d6267' : null;
        for (const ch of s) { c.drawImage(letter(ch, size, size * .51, imKey, paint), Math.round(x) - PAD, Math.round(y) - PAD); x += (GLYPH[ch][0] + G) * size; }
      };
      const left = (w - wide('a game by', small, G)) / 2, top = h * .78;
      credit('a', left, top, small, .75); credit('game', left + wide('a ', small, G) + G * small, top, small, 1.28); credit('by', left + wide('a game ', small, G) + G * small, top, small, 1.82);
      credit('benzo', (w - wide('benzo', big, G)) / 2, top + small * 16, big, 2.4, true);
      c.globalAlpha = smooth((t - len + .72) / .72); rect(0, 0, w, h, '#000'); c.globalAlpha = 1;
    };
    const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min` : 'under a minute'; };
    const title = s => s.toLowerCase().replace(/(^|[ -])[a-z]/g, q => q.toUpperCase());
    // when each letter comes on, with a stutter first. One of them never quite settles
    const strike = (t, i) => { const at = i * .065 + H.hash(i, 3, 8) * .30; if (t < at) return false; if (t < at + .34) return H.hash(Math.floor(t * 26), i, 4) < .55; return !(i === 3 && (t % 11.3 < .09 || (t + .21) % 11.3 < .05 || t % 17.9 < .06)); };

    function sign(f, x, y, k, t, centre) {
      const G = 2.5, w = wide(GAME, k, G), k2 = k * .60, G2 = 4.2, w2 = wide(SUB, k2, G2), r = Math.max(1.7, k * .60), r2 = Math.max(1.3, r * .62); if (centre) x = Math.round(x - w / 2);
      word(GAME, x, y, k, r, G, i => t === null ? null : strike(t, i)); word(SUB, x, y + k * 10 + Math.round(k * 4.4), k2, r2, G2, i => t === null ? null : strike(t - .5, i + 9));
      if (t !== null) { const a = Math.round(x + w2 + k2 * 5.5), len = Math.max(4, (x + w - a) / k2), id = 'line' + Math.round(len * 10); GLYPH[id] = [len, [[0, 5], [len, 5]]]; const on = strike(t - .8, 19); c.drawImage(letter(id, k2, r2, on ? 'on' : 'off', on ? LIT : OFF), a - PAD, Math.round(y + k * 10 + Math.round(k * 4.4)) - PAD); } return [w, k * 10 + Math.round(k * 4.4) + k2 * 10];
    }
    const list = f => {
      const S = H.set, bar = k => ({ bar: S[k], left: () => { S[k] = Math.max(0, S[k] - 1); H.useSet(); }, right: () => { S[k] = Math.min(10, S[k] + 1); H.useSet(); }, go: () => { S[k] = (S[k] + 1) % 11; H.useSet(); } }), back = { t: 'Back', go: () => open('main') };
      if (page === 'settings') return [{ t: 'Music', ...bar('music') }, { t: 'Effects', ...bar('fx') }, { t: 'Skip the opening', val: S.skip ? 'Yes' : 'No', go: () => { S.skip = +!S.skip; H.useSet(); } }, back];
      if (page === 'controls' || page === 'credits') return [back];
      if (page === 'sure') return [{ t: 'Keep it', go: () => open('main') }, { t: 'Erase it and start again', go: () => { open('main'); H.begin(true); } }];
      const online = { t: H.online ? 'Play alone' : 'Play with friends', go: () => {
        if (H.online) changeOnline(); else if (!dialog.open) { player.value = new URLSearchParams(location.search).get('name') || storedName() || ''; dialog.showModal(); }
      } };
      const more = [{ t: 'Controls', go: () => open('controls') }, { t: 'Settings', go: () => open('settings') }, { t: 'Credits', go: () => open('credits') }];
      if (f.pause) return [{ t: 'Resume', go: () => H.pause(false) }, online, ...more, { t: 'New game', go: () => open('sure') }];
      return f.saved ? [{ t: 'Continue', sub: `${title(f.where.level)}, ${title(f.where.name)}. ${clock(f.where.time)} played`, go: () => H.begin() }, { t: 'New game', go: () => open('sure') }, online, ...more] : [{ t: 'Start', go: () => H.begin() }, online, ...more];
    };
    const open = p => { page = p; sel = 0; scroll = 0; };
    const dark = (x, w, a, f = v => v) => { const n = 24; for (let i = 0; i < n; i++) { c.globalAlpha = a * f(1 - i / n); rect(Math.round(x + w * i / n), 0, Math.ceil(w / n), U.H, '#05060a'); } c.globalAlpha = 1; };

    const F = {
      get page() { return page; }, open, rows: () => rows,
      key(k) { if (['ArrowUp', 'KeyW'].includes(k)) sel = (sel + rows.length - 1) % rows.length; else if (['ArrowDown', 'KeyS'].includes(k)) sel = (sel + 1) % rows.length; else if (['ArrowLeft', 'KeyA'].includes(k)) rows[sel].left && rows[sel].left(); else if (['ArrowRight', 'KeyD'].includes(k)) rows[sel].right && rows[sel].right(); else if (['Enter', 'Space', 'KeyE'].includes(k)) rows[sel] && rows[sel].go(); else if (k === 'Escape') { if (page !== 'main') open('main'); else return false; } else return false; return true; },
      // f: { gate, studio, title, pause, saved, where, t }. title: seconds since the name lit, null before
      draw(f) {
        const VW = U.W, VH = U.H, mid = s => Math.round((VW - width(s)) / 2); rows = [];
        if (f.gate) { rect(0, 0, VW, VH, '#05060a'); const s = H.touch ? 'Tap to begin' : 'Click to begin'; c.globalAlpha = .55 + .35 * Math.sin(f.t * 2.2); text(s, mid(s), Math.round(VH / 2) - 4, '#dcc79c'); c.globalAlpha = 1; const q = 'Best with sound on'; text(q, mid(q), Math.round(VH / 2) + 12, '#4d4850'); return; }
        const bars = k => { const h = Math.round(VH * .10 * k); if (h > 0) { rect(0, 0, VW, h, '#020203'); rect(0, VH - h, VW, h, '#020203'); } };
        if (f.shots) { bars(1); if (f.t < H.SHOW.studio + 3.5) { const s = H.touch ? 'Tap to skip' : 'Any key to skip'; text(s, VW - width(s) - 10, VH - 14, '#6a6268'); } return; }
        if (f.studio !== undefined) { studio(f.studio, f.len, VW, VH, f.over); return; }
        if (!f.pause && f.title !== null && f.title < 1.6) bars(1 - Math.min(1, f.title / 1.4) ** 2); else if (!f.pause && f.title === null) bars(1);
        // the menu over the room
        const tall = VH > VW * .95, t = f.title, a = f.pause ? 1 : t === null ? 0 : Math.max(0, Math.min(1, (t - 1.1) * 1.6)), x0 = tall ? Math.round(VW / 2) : Math.round(VW * .065), k = Math.max(2, Math.min(5, Math.floor((tall ? VW * .88 : VW * .44) / 84))), y0 = Math.round(tall ? VH * .085 : VH * .13), wide1 = page === 'credits' || page === 'controls';
        if (f.pause) { c.globalAlpha = .55; rect(0, 0, VW, VH, '#05060a'); c.globalAlpha = 1; }
        if (tall) { const n = 30, h = VH * .56; for (let i = 0; i < n; i++) { c.globalAlpha = .86 * a * Math.min(1, i / n * 1.7); rect(0, Math.round(VH - h + h * i / n), VW, Math.ceil(h / n), '#05060a'); } c.globalAlpha = 1; if (page !== 'main') { c.globalAlpha = .84 * a; rect(0, 0, VW, VH, '#05060a'); c.globalAlpha = 1; } } else dark(0, VW * (wide1 ? 1.1 : .62), (wide1 ? .94 : .80) * Math.max(a, t === null ? 0 : .5), v => v ** .8);
        const [, sh] = sign(f, x0, y0, k, f.pause ? 9 : t, tall); if (a <= 0) return; c.globalAlpha = a; rows = list(f); sel = Math.min(sel, rows.length - 1);
        let y = tall ? Math.round(page === 'main' ? VH * .60 : VH * .36) : Math.round(y0 + sh + VH * .085); const put = (s, yy, col, kk = 1) => text(s, tall ? Math.round(x0 - width(s, kk) / 2) : x0 + 12, yy, col, kk), roomy = VH > 300;
        if (page === 'sure') { wrap('There is one game saved in this browser. A new one replaces it.', Math.min(VW - 30, 215)).forEach(l => { put(l, y, '#dcc79c'); y += 11; }); y += 8; }
        if (page === 'controls') { for (const [p, q] of HELP()) { const l = wrap(q, tall ? VW - 110 : 260); text(p, tall ? 14 : x0 + 12, y, '#e9b548'); l.forEach((s, i) => text(s, tall ? 92 : x0 + 84, y + i * 10, '#f7e9c4')); y += l.length * 10 + (roomy ? 4 : 1); } y += 6; }
        if (page === 'credits') { const L = CREDITS.flatMap(l => l[0] === '#' ? [l] : wrap(l, tall ? VW - 24 : Math.min(VW - x0 - 24, 420))), fit = Math.max(6, Math.floor((VH - y - 34) / 10)), max = Math.max(0, L.length - fit); scroll = Math.max(0, Math.min(max, scroll)); L.slice(scroll, scroll + fit).forEach(l => { const s = l.replace('#', ''), col = l[0] === '#' ? '#e9b548' : '#dcc79c'; put(s, y, col); const dash = s.indexOf('—'); if (dash >= 0) rect((tall ? Math.round(x0 - width(s) / 2) : x0 + 12) + width(s.slice(0, dash)) + 1, y + 4, 5, 1, col); y += 10; }); if (max) [['^', -3, 0], ['v', 3, 14]].forEach(([s, d, o]) => { const bx = tall ? VW - 16 : x0 - 4, by = Math.round(y - fit * 5) + o; reg(bx - 4, by - 3, 14, 13, { hit: () => { scroll += d; } }); text(s, bx, by, '#e9b548'); }); y += 8; }
        rows.forEach((q, i) => {
          const big = roomy ? 2 : 1, h = (big === 2 ? 21 : 14) + (q.sub ? 10 : 0), tw = width(q.t, big), w = Math.max(150, tw + 24), set = tall && (q.bar !== undefined || !!q.val), bx = set ? x0 - 102 : tall ? Math.round(x0 - w / 2) : x0; let on = reg(bx, y - 4, q.bar !== undefined || q.val ? w + 110 : w, h, { hit: () => { if (a > .6) { sel = i; H.sound && H.sound.tick(); q.go(); } } }); if (on && hot()) sel = i; on = sel === i;
          if (on && !tall) { rect(x0, y - 1, 3, big * 7 + 2, '#4a2c10'); rect(x0 + 1, y, 1, big * 7, '#fff0b4'); rect(x0, y, 1, big * 7, '#e9b548'); rect(x0 + 2, y, 1, big * 7, '#e9b548'); } if (!set) put(q.t, y, on ? '#fffbe6' : '#b3a488', big); else text(q.t, x0 - 98, y, on ? '#fffbe6' : '#b3a488', big); if (on && tall && !set) { rect(Math.round(x0 - tw / 2), y + big * 7 + 3, tw, 1, '#e9b548'); }
          if (q.sub) put(q.sub, y + big * 7 + 4, on ? '#dcc79c' : '#7d7468');
          if (q.bar !== undefined) { const ux = tall ? x0 + 14 : x0 + 120; for (let n = 1; n <= 10; n++) { const r = { x: ux + n * 8 - 8, y: y - 2 }; reg(r.x, r.y, 8, big * 7 + 4, { hit: () => { H.set[q.t === 'Music' ? 'music' : 'fx'] = n === 1 && q.bar === 1 ? 0 : n; H.useSet(); H.sound && H.sound.tick(); } }); rect(r.x, y, 5, big * 7, n <= q.bar ? (on ? '#fff0b4' : '#b98f3e') : '#25222d'); } }
          if (q.val) text(q.val, tall ? x0 - 86 + tw : x0 + 24 + tw, y, '#e9b548', big); y += h;
        });
        c.globalAlpha = 1;
      },
      wheel(d) { if (page === 'credits') { scroll += Math.sign(d) * 2; return true; } return false; }
    };
    return F;
  };
})(window);
