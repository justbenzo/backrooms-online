// The front of the game: the sign that lights up, and the menu. The same menu opens with Esc.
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
  const CREDITS = ['#benzo games', 'Game and direction', 'All of the music', '', '#Adapted from The Backrooms Wiki', 'backrooms-wiki.wikidot.com', 'Released under CC BY-SA 3.0, as the wiki is', '', 'Level 0: u/Deveyerr, DivineAtlas, Robert Goerman, DrAkimoto', 'Level 1: Praetor3005, DivineAtlas, u/ThePizzaEater1000, etoisle, EnderMitten', 'Level 2: u/M654z, 1000dumplings, Boring Talking,', 'Greggita Mahayfaio', 'The M.E.G.: Greggita Mahayfaio, Natedagreat563,', 'Poliacci, Positive123, Praetor3005, SquibbleZombie', 'Level 4: u/M654zy', 'Level 5: Discord13, Stretchsterz, ratscrapz', 'Level 7: u/Bart0nius, u/M654z', 'Level 37: egglord, Sariastuff', 'Entity 3, Smilers: Palico22, Stretchsterz', 'Entity 10, Skin-Stealers: AndromedaMapping1, 1000dumplings', '', 'Full list with links in CREDITS.md'];

  H.set = { music: 7, fx: 7, skip: 0 };
  H.loadSet = () => { if (H.TEST && !H.TEST_SAVE) return; try { Object.assign(H.set, JSON.parse(localStorage.getItem(KEEP)) || {}); } catch (e) { } };
  H.useSet = () => { if (H.sound) for (const k of ['music', 'fx']) H.sound.level(k, H.set[k] / 7); if (H.TEST && !H.TEST_SAVE) return; try { localStorage.setItem(KEEP, JSON.stringify(H.set)); } catch (e) { } };

  H.Front = U => {
    const { c, text, width, wrap, rect, shade, reg, frame, place, hot } = U.pen; let page = 'main', sel = 0, rows = [], scroll = 0, shown = 0;
    const dialog = document.querySelector('#online-name'), player = dialog.querySelector('#player-name'), pin = dialog.querySelector('#player-pin'), error = dialog.querySelector('#online-error'), submit = dialog.querySelector('[value="join"]'), back = dialog.querySelector('[value="cancel"]');
    const parts = [player, pin, submit, back], now = () => performance.now(); let since = 0, typed = 0, dots = 0, joining = false;
    const storedName = () => { try { return localStorage.getItem('hum-name') || ''; } catch (e) { return ''; } };
    const signIn = (name = storedName(), code = false) => {
      if (dialog.open && joining === code) return;
      joining = code; pin.hidden = pin.disabled = code; player.maxLength = code ? 5 : 16;
      player.autocomplete = code ? 'off' : 'username'; player.setAttribute('aria-label', code ? 'Session code' : 'Name');
      open('signin'); player.value = name; pin.value = ''; error.textContent = ''; submit.disabled = false; since = typed = now(); dialog.show(); (name ? pin : player).focus();
    };
    const wrong = (why, el) => { error.textContent = why; el.focus(); };
    for (const type of ['keydown', 'pointerdown', 'pointerup']) dialog.addEventListener(type, e => e.stopPropagation());
    dialog.addEventListener('keydown', e => {
      typed = now(); const i = parts.indexOf(e.target), d = e.code === 'ArrowDown' || e.code === 'Tab' && !e.shiftKey ? 1 : e.code === 'ArrowUp' || e.code === 'Tab' ? -1 : 0;
      if (e.code === 'Escape') { e.preventDefault(); open('main'); } else if (d && i >= 0) { e.preventDefault(); let k = i; do k = (k + d + parts.length) % parts.length; while (parts[k].disabled); parts[k].focus(); }
    });
    // a click on the room takes the focus away: typing brings it back, Esc still leaves
    addEventListener('keydown', e => { if (!dialog.open || dialog.contains(e.target)) return; if (e.code === 'Escape') { e.stopImmediatePropagation(); open('main'); } else if (e.code === 'Tab' || e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { if (e.code === 'Tab') e.preventDefault(); (player.value && !joining ? pin : player).focus(); } }, true);
    for (const el of [submit, back]) el.addEventListener('click', e => { if (e.detail && now() - since < 300) e.preventDefault(); });   // the tap that opened this, landing again
    for (const el of [player, pin]) {
      for (const type of ['input', 'focus']) el.addEventListener(type, () => { typed = now(); });
      // the see-through text has another font, so the caret goes where the drawn letters say
      el.addEventListener('click', e => { typed = now(); if (e.detail !== 1 || el.selectionStart !== el.selectionEnd || !el._x) return; const [x, k] = el._x, at = e.clientX / H.px - x; let i = 0; while (i < el.value.length && (reach(el, i, k) + reach(el, i + 1, k)) / 2 < at) i++; el.setSelectionRange(i, i); });
    }
    const DOT = b => b === 2 ? 9 : 5, reach = (el, i, b) => el === pin ? i * DOT(b) : i ? wid(el.value.slice(0, i), b) + b : 0;
    dialog.addEventListener('submit', e => {
      if (e.submitter?.value === 'cancel') return; e.preventDefault(); const name = player.value.trim();
      if (joining) {
        const code = H.sessionCode(name.toUpperCase());
        if (!code) return wrong('Enter a five-letter session code', player);
        open('main'); H.chooseSession(code); return;
      }
      if (document.activeElement === player && name && !pin.value) { pin.focus(); return; }
      if (!/^[a-zA-Z0-9 _-]{2,16}$/.test(name)) return wrong('A name is 2–16 letters or digits', player); if (!/^\d{4,8}$/.test(pin.value)) return wrong('A PIN is 4–8 digits', pin);
      dots = pin.value.length; submit.disabled = true; error.textContent = 'Signing in…'; H.signIn({ name, pin: pin.value }); pin.value = '';
    });
    dialog.addEventListener('close', () => { if (dialog.open || joining) return; H.cancelSignIn?.(); if (page === 'signin') open('main'); });
    // the sign-in panel, at the menu's own pixel size. It places the real fields as it goes
    const form = (x0, y, tall, roomy) => {
      const w = Math.min(244, U.W - 20), x = tall ? Math.round(x0 - w / 2) : x0, b = roomy ? 2 : 1, fh = TALL(b) + 12, lw = 12 + Math.max(wid(joining ? 'Code' : 'Name', b), wid('PIN', b)) + 10, blink = (now() - typed) % 1060 < 580, busy = submit.disabled;
      const hint = joining ? ['Ask your friend for the code.'] : ['New here? Pick a name and a PIN', 'of 4–8 digits.'], note = error.textContent ? wrap(error.textContent, w - 24) : [], h = (joining ? 1 : 2) * (fh + 7) + 50 + Math.max(1, note.length) * 10 + fh; frame(x, y, w, h, '#4f4530', 'rgba(13,13,22,.92)'); y += 11;
      for (const [el, label] of (joining ? [[player, 'Code']] : [[player, 'Name'], [pin, 'PIN']])) {
        const on = document.activeElement === el, fx = x + lw, fw = w - lw - 12, ty = y + 5, n = el === pin && busy ? dots : el.value.length, [p, q] = [el.selectionStart, el.selectionEnd], over = Math.max(0, reach(el, q, b) - fw + 16), tx = fx + 6 - over; place(el, fx, y, fw, fh); el._x = [tx, b];
        write(label, x + 12, ty, on ? 'on' : 'off', b); rect(fx, y, fw, fh, on ? '#b98f3e' : el.matches(':hover') ? '#8f8688' : '#3a3644'); rect(fx + 1, y + 1, fw - 2, fh - 2, on ? '#1d1922' : '#131118'); c.save(); c.beginPath(); c.rect(fx + 2, y + 1, fw - 4, fh - 2); c.clip();
        if (on && q > p) rect(tx + reach(el, p, b) - 1, ty - 2, reach(el, q, b) - reach(el, p, b) + 1, TALL(b) + 4, '#5a4322');
        if (el === pin) for (let i = 0; i < n; i++) rect(tx + i * DOT(b), ty + Math.floor(TALL(b) / 2) - b, 2 * b, 2 * b, busy ? '#8f8688' : '#f7e9c4'); else if (b === 2) H.face.draw(c, el.value, tx, ty, busy ? TONE.no : TONE.on); else text(el.value, tx, ty, '#f7e9c4');
        if (on && blink && !busy && p === q) rect(tx + reach(el, q, b) - (q ? 0 : 1), ty - 2, 1, TALL(b) + 4, '#fff0b4'); c.restore(); y += fh + 7;
      }
      y += 4; for (const l of hint) { text(l, x + 12, y, '#b3a488'); y += 10; } y += 3; note.forEach((l, i) => text(l, x + 12, y + i * 10, busy ? '#e9b548' : '#ff8a6c')); y += Math.max(1, note.length) * 10 + 5; rect(x + 6, y, w - 12, 1, '#2e2a38'); y += 8;
      let bx = x + 12; for (const [el, s] of [[submit, joining ? 'Join' : 'Sign in'], [back, 'Back']]) { const on = !el.disabled && (el.matches(':hover') || document.activeElement === el), tw = wid(s, b); place(el, bx - 6, y - 6, tw + 12, TALL(b) + 12); write(s, bx, y, el.disabled ? 'no' : on ? 'on' : 'off', b); if (on) rect(bx, y + TALL(b) + 3, tw, 1, '#b98f3e'); bx += tw + 24; }
    };
    const lit = (x, y, b, tw) => tw ? rect(Math.round(x - tw / 2), y + TALL(b) + 4, tw, 1, '#b98f3e') : rect(x, y + (TALL(b) >> 1), 6, 1, '#e9b548');   // the chosen row: a short rule, and its letters in better light
    // a hood in the colour friends see: the same sum as the tint in render.js
    const HOOD = ['..kkkkk..', '.kaaaabk.', 'kaaaaaabk', 'kakkkkkbk', 'kakgKKkbk', 'kakKKKkbk', 'kbakkkbdk', '.kbbbbdk.', '..kkkkk..'], SUIT = { a: [243, 220, 43], b: [212, 179, 14], d: [152, 116, 12] }, GLASS = { k: '#140c18', K: '#1a2734', g: '#a9dbe6' };
    const hood = (x, y, col) => { const tint = H.net.TINT[col], tone = v => `rgb(${(tint ? tint.map(t => Math.min(255, Math.round((v[0] * .299 + v[1] * .587 + v[2] * .114) * t * 1.1))) : v).join(',')})`, ink = { ...GLASS, a: tone(SUIT.a), b: tone(SUIT.b), d: tone(SUIT.d) }; HOOD.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') rect(x + i, y + j, 1, 1, ink[ch]); })); };
    const word = (s, x, y, k, r, gapk, state) => { let i = 0; for (const ch of s) { const on = state(i), im = letter(ch, k, r, on ? 'on' : 'off', on ? LIT : OFF); if (on !== null) c.drawImage(im, Math.round(x) - PAD, Math.round(y) - PAD); x += (GLYPH[ch][0] + gapk) * k; i++; } };
    const wide = (s, k, gapk) => [...s].reduce((a, ch) => a + (GLYPH[ch][0] + gapk) * k, -gapk * k);
    const clock = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h} h ${m} min` : m ? `${m} min` : 'under a minute'; };
    const title = s => s.toLowerCase().replace(/(^|[ -])[a-z]/g, q => q.toUpperCase());
    // the menu's own face where there is room for it, the small one where there is not
    const TONE = { on: ['#fffbe6', '#f0dfae'], off: ['#bcae92', '#a0927a'], no: ['#69625a', '#5a544d'] }, UNDER = 'rgba(5,6,10,.5)', wid = (s, b) => b === 2 ? H.face.width(s) : width(s), write = (s, x, y, tone, b) => b === 2 ? H.face.draw(c, s, x, y, TONE[tone], UNDER) : text(s, x, y, TONE[tone][0]), TALL = b => b === 2 ? H.face.tall : 7;
    // when each letter comes on, with a stutter first. One of them never quite settles
    const strike = (t, i) => { const at = i * .065 + H.hash(i, 3, 8) * .30; if (t < at) return false; if (t < at + .34) return H.hash(Math.floor(t * 26), i, 4) < .55; return !(i === 3 && (t % 11.3 < .09 || (t + .21) % 11.3 < .05 || t % 17.9 < .06)); };

    function sign(f, x, y, k, t, centre) {
      const G = 2.5, w = wide(GAME, k, G), k2 = k * .60, G2 = 4.2, w2 = wide(SUB, k2, G2), r = Math.max(1.7, k * .60), r2 = Math.max(1.3, r * .62); if (centre) x = Math.round(x - w / 2);
      word(GAME, x, y, k, r, G, i => t === null ? null : strike(t, i)); word(SUB, x, y + k * 10 + Math.round(k * 4.4), k2, r2, G2, i => t === null ? null : strike(t - .5, i + 9));
      if (t !== null) { const a = Math.round(x + w2 + k2 * 5.5), len = Math.max(4, (x + w - a) / k2), id = 'line' + Math.round(len * 10); GLYPH[id] = [len, [[0, 5], [len, 5]]]; const on = strike(t - .8, 19); c.drawImage(letter(id, k2, r2, on ? 'on' : 'off', on ? LIT : OFF), a - PAD, Math.round(y + k * 10 + Math.round(k * 4.4)) - PAD); } return [w, k * 10 + Math.round(k * 4.4) + k2 * 10];
    }
    const list = f => {
      const S = H.set, bar = k => ({ bar: S[k], left: () => { S[k] = Math.max(0, S[k] - 1); H.useSet(); }, right: () => { S[k] = Math.min(10, S[k] + 1); H.useSet(); }, go: () => { S[k] = (S[k] + 1) % 11; H.useSet(); } }), back = { t: 'Back', go: () => open('main') };
      if (page === 'settings') return [{ t: 'Music', ...bar('music') }, { t: 'Effects', ...bar('fx') }, { t: 'Skip the opening', val: S.skip ? 'Yes' : 'No', go: () => { S.skip = +!S.skip; H.useSet(); } }, ...(H.voice.available ? [{ t: 'Voice (hold V)', val: H.voice.enabled ? 'On' : 'Off', go: H.voice.toggle }] : []), ...(H.entityVoice?.available ? [{ t: 'Characters and entities hear you (talk to Brian)', val: H.entityVoice.enabled ? 'On' : 'Off', go: H.entityVoice.toggle }, { t: 'Open mic (no need to hold V)', val: H.entityVoice.openMic ? 'On' : 'Off', go: H.entityVoice.toggleOpen }] : []), back];
      if (page === 'controls' || page === 'credits') return [back];
      // Erase is offline-only. Online progress belongs to the account's character and session.
      if (page === 'sure' && !H.online && !H.net?.used) return [{ t: 'Keep it', go: () => open('main') }, { t: 'Erase it and start again', go: () => { open('main'); H.begin(true); } }];
      const net = H.net, signed = net?.live;
      const restart = { t: 'Start over', go: () => open('restart') };
      if (page === 'restart' && signed) return [{ ...back, t: 'Keep it' }, { t: 'Start over', go: () => H.restart() }];
      const controls = { t: 'Controls', go: () => open('controls') }, settings = { t: 'Settings', go: () => open('settings') }, credits = { t: 'Credits', go: () => open('credits') }, more = [controls, settings, credits];
      const roster = { t: `Online now: ${1 + (net?.roster().length || 0)}`, go: () => open('online') }, out = { t: 'Sign out', go: () => H.signOut() };
      const resume = { t: 'Resume', go: () => H.pause(false) }, offline = { t: 'Play offline', go: () => H.playOffline() };
      const leave = H.leave ? [{ t: 'Exit to menu', go: () => H.leave() }] : [], exit = g.desktop?.desktop ? [{ t: 'Exit', go: () => { if (net?.live) net.save(); setTimeout(() => g.desktop.quit ? g.desktop.quit() : g.close(), 150); } }] : [];   // only the desktop app may close itself
      if (page === 'online') return [back]; if (page === 'signin') return [];
      const session = net?.code ? [{ t: `Session ${net.code}`, go: roster.go }] : [];
      if (signed) return f.pause ? [resume, ...session, roster, controls, settings, restart, out, ...leave] : [{ t: 'Play', sub: `${net.name} · ${title(f.where.level)}, ${title(f.where.name)}`, go: () => H.begin() }, ...session, roster, ...more, restart, out, { ...offline, small: true }, ...exit];
      if (H.online && H.sessions) {
        const choose = code => () => { if (!H.connecting) H.chooseSession(code); };
        return [ ...(H.lastSession ? [{ t: `Continue ${H.lastSession}`, go: choose(H.lastSession) }] : []),
          { t: H.connecting ? 'Signing in…' : 'Start a session', go: choose('new') },
          { t: 'Join a session', go: () => { if (!H.connecting) signIn('', true); } }, offline, ...more, ...exit ];
      }
      if (H.online) return [{ t: H.connecting ? 'Signing in…' : 'Sign in', go: () => { if (!H.connecting) signIn(); } }, offline, ...more, ...exit];
      const anew = { t: 'New game', go: () => open('sure') };
      if (f.pause) return [resume, ...more, anew, ...leave];
      return f.saved ? [{ t: 'Continue', sub: `${title(f.where.level)}, ${title(f.where.name)}. ${clock(f.where.time)} played`, go: () => H.begin() }, anew, ...more, ...exit] : [{ t: 'Start', go: () => H.begin() }, ...more, ...exit];
    };
    const open = p => { page = p; sel = 0; scroll = 0; if (p !== 'signin' && dialog.open) dialog.close(); };
    // a fade to the dark with no bands in it: steps of alpha, dithered into each other. f(u) is how dark, u running 0 to 1 along it
    const veils = {}, veil = (id, at, len, down, a, f) => {
      len = Math.max(1, Math.ceil(len)); let v = veils[id];
      if (!v || v.len !== len) { const im = document.createElement('canvas'), n = 28; im.width = down ? 4 : len; im.height = down ? len : 4; const q = im.getContext('2d'), d = q.createImageData(im.width, im.height); for (let y = 0; y < im.height; y++) for (let x = 0; x < im.width; x++) d.data.set([5, 6, 10, Math.round(Math.min(1, Math.floor(f(((down ? y : x) + .5) / len) * n + H.bayer(x, y)) / n) * 255)], (x + y * im.width) * 4); q.putImageData(d, 0, 0); v = veils[id] = { len, p: c.createPattern(im, 'repeat') }; }
      c.save(); c.globalAlpha = a; c.translate(down ? 0 : at, down ? at : 0); c.fillStyle = v.p; c.fillRect(0, 0, down ? U.W : len, down ? len : U.H); c.restore();
    };

    const F = {
      get page() { return page; }, open, rows: () => rows, signIn,
      authDone() { if (dialog.open) dialog.close(); },
      authError(why, name) { if (name !== undefined) signIn(name); error.textContent = why; submit.disabled = false; if (dialog.open) (joining ? player : pin).focus(); },
      key(k) { if (dialog.open || !rows.length) return false; if ((page === 'credits' || page === 'online') && /^(Arrow(Up|Down)|Key[WS])$/.test(k)) scroll += /Up|W/.test(k) ? -1 : 1; else if (['ArrowUp', 'KeyW'].includes(k)) sel = (sel + rows.length - 1) % rows.length; else if (['ArrowDown', 'KeyS'].includes(k)) sel = (sel + 1) % rows.length; else if (['ArrowLeft', 'KeyA'].includes(k)) rows[sel].left && rows[sel].left(); else if (['ArrowRight', 'KeyD'].includes(k)) rows[sel].right && rows[sel].right(); else if (['Enter', 'Space', 'KeyE'].includes(k)) rows[sel] && rows[sel].go(); else if (k === 'Escape') { if (page !== 'main') open('main'); else return false; } else return false; return true; },
      // f: { open, since, shown, bars, hold, nudge } over the opening (hold: how much of the bar is full, nudge: seconds since something was pressed), or { title, bars, pause, saved, where, t }. title: seconds since the name lit, null before
      draw(f) {
        const VW = U.W, VH = U.H, mid = s => Math.round((VW - width(s)) / 2); rows = [];
        const note = (s, x, y, a, col) => { c.globalAlpha = a * a; for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1, 2]) text(s, x + dx, y + dy, '#14283a'); c.globalAlpha = a; text(s, x, y, col); c.globalAlpha = 1; };      // over a bright sky
        const bars = k => { const h = Math.round(VH * .10 * k); if (h > 0) { rect(0, 0, VW, h, '#020203'); rect(0, VH - h, VW, h, '#020203'); } };
        if (f.open) {                              // over the opening: what to press, low on the screen, gone as soon as you have
          bars(f.bars); const ask = window.TEASER_EDIT ? 0 : f.since === null ? Math.max(0, Math.min(1, (f.shown - 1) * 1.4)) : Math.max(0, 1 - f.since * 3), k = f.since === null ? .80 + .20 * Math.sin(f.t * 2.2) : 1; if (ask > 0) { const s = H.touch ? 'Tap to begin' : 'Click to begin'; note(s, mid(s), VH > VW ? Math.round(VH * .70) : VH - 14, ask * k, '#fffbe6'); }
          const hint = f.since === null ? 0 : Math.max(Math.min(1, f.nudge * 8, (2.6 - f.nudge) * 2), Math.min(1, f.hold * 8)); if (hint > 0) { const s = H.touch ? 'Hold to skip' : H.pad ? 'Hold A to skip' : 'Hold Space to skip', w = width(s), x = VW - w - 10, y = VH - 10; note(s, x, VH - 21, hint * (.7 + .3 * Math.min(1, f.hold * 8)), '#fffbe6'); c.globalAlpha = hint * .8; rect(x - 1, y - 1, w + 2, 5, '#14283a'); c.globalAlpha = hint * .35; rect(x, y, w, 3, '#fffbe6'); c.globalAlpha = hint; rect(x, y, Math.round(w * Math.min(1, f.hold)), 3, '#fffbe6'); c.globalAlpha = 1; } return;
        }
        if (!f.pause && f.title !== null && f.title < 1.6) bars((1 - Math.min(1, f.title / 1.4) ** 2) * f.bars); else if (!f.pause && f.title === null) bars(f.bars);
        // the menu over the room
        const tall = VH > VW * .95, t = f.title, a = f.pause ? 1 : t === null ? 0 : Math.max(0, Math.min(1, (t - 1.1) * 1.6)), x0 = tall ? Math.round(VW / 2) : Math.round(VW * .065), k = Math.max(2, Math.min(5, Math.floor((tall ? VW * .88 : VW * .44) / 84))), y0 = Math.round(tall ? VH * .085 : VH * .13), wide1 = page === 'credits' || page === 'controls' || page === 'online';
        if (f.pause) { c.globalAlpha = .55; rect(0, 0, VW, VH, '#05060a'); c.globalAlpha = 1; }
        if (tall) { const h = Math.ceil(VH * .56); veil('foot', VH - h, h, true, a, u => .86 * Math.min(1, u * 1.7)); if (page !== 'main') { c.globalAlpha = (page === 'signin' ? .45 : .84) * a; rect(0, 0, VW, VH, '#05060a'); c.globalAlpha = 1; } } else veil(wide1 ? 'page' : 'side', 0, VW * (wide1 ? 1.1 : .62), false, Math.max(a, t === null ? 0 : .5), u => (wide1 ? .94 : .80) * (1 - u) ** .8);
        const [, sh] = sign(f, x0, y0, k, f.pause ? 9 : t, tall); if (a <= 0) return; c.globalAlpha = a; rows = window.TEASER_EDIT ? window.TEASER_ROWS || [] : list(f); sel = Math.max(0, Math.min(sel, rows.length - 1));      // the teaser films the title alone
        let y = tall ? Math.round(page === 'main' ? VH * (H.net?.live ? .48 : .60) : VH * .36) : Math.round(y0 + sh + VH * .07); const arrows = (d, at) => [['^', -d, 0], ['v', d, 14]].forEach(([s, d, o]) => { const bx = tall ? VW - 16 : x0 - 4, by = Math.round(at) + o; reg(bx - 4, by - 3, 14, 13, { hit: () => { scroll += d; } }); text(s, bx, by, '#e9b548'); }), put = (s, yy, col, kk = 1) => text(s, tall ? Math.round(x0 - width(s, kk) / 2) : x0 + 12, yy, col, kk), roomy = VH > 300;
        if (page === 'sure') { wrap('There is one game saved in this browser. A new one replaces it.', Math.min(VW - 30, 215)).forEach(l => { put(l, y, '#dcc79c'); y += 11; }); y += 8; }
        if (page === 'restart') { wrap('Return to the start and clear your items and progress in this session? You keep your outfit and achievements.', Math.min(VW - 30, 215)).forEach(l => { put(l, y, '#dcc79c'); y += 11; }); y += 8; }
        if (page === 'controls') { for (const [p, q] of HELP()) { const l = wrap(q, tall ? VW - 110 : 260); text(p, tall ? 14 : x0 + 12, y, '#e9b548'); l.forEach((s, i) => text(s, tall ? 92 : x0 + 84, y + i * 10, '#f7e9c4')); y += l.length * 10 + (roomy ? 4 : 1); } y += 6; }
        if (page === 'credits') { const L = CREDITS.flatMap(l => l[0] === '#' ? [l] : wrap(l, tall ? VW - 24 : Math.min(VW - x0 - 24, 420))), fit = Math.max(6, Math.floor((VH - y - 34) / 10)), max = Math.max(0, L.length - fit); scroll = Math.max(0, Math.min(max, scroll)); L.slice(scroll, scroll + fit).forEach(l => { const s = l.replace('#', ''), col = l[0] === '#' ? '#e9b548' : '#dcc79c'; put(s, y, col); const dash = s.indexOf('—'); if (dash >= 0) rect((tall ? Math.round(x0 - width(s) / 2) : x0 + 12) + width(s.slice(0, dash)) + 1, y + 4, 5, 1, col); y += 10; }); if (max) arrows(3, y - fit * 5); y += 8; }
        if (page === 'online' && H.net?.live) {
          const players = [{ name: H.net.name, col: H.net.col, room: H.state.room }, ...H.net.roster()], x = tall ? Math.max(12, x0 - 85) : x0 + 12; const hd = `Online now: ${players.length}`, hb = roomy ? 2 : 1; write(hd, tall ? Math.round(x0 - wid(hd, hb) / 2) : x0 + 12, y, 'on', hb); y += TALL(hb) + 12;
          const left = VH - y - 46, rh = players.length * 23 <= left ? 23 : 14, fit = Math.max(1, Math.floor(left / rh)), max = Math.max(0, players.length - fit); scroll = Math.max(0, Math.min(max, scroll));   // two lines each, one when it is crowded, then it scrolls
          for (const p of players.slice(scroll, scroll + fit)) {
            const room = p.room && H.get(p.room), place = room && `${title(room.level)}, ${title(room.name)}`, nx = x + 14 + width(p.name) + 8; hood(x, y - 1, p.col); text(p.name, x + 14, y, '#f7e9c4');
            if (place && rh > 20) text(place, x + 14, y + 10, '#b3a488'); else if (place && nx + width(place) < VW - 8) text(place, nx, y, '#b3a488'); y += rh;
          }
          if (max) arrows(1, y - fit * rh / 2 - 10); y += rh > 20 ? 10 : 12;
        }
        if (page === 'signin') form(x0, tall ? Math.min(y, Math.round(y0 + sh + 28)) : y - 8, tall, roomy);
        rows.forEach((q, i) => {
          const big = roomy && !q.small ? 2 : 1, h = (big === 2 ? 21 : 14) + (q.sub ? 10 : 0), tw = wid(q.t, big), w = Math.max(150, tw + 24), set = tall && (q.bar !== undefined || !!q.val), bx = set ? x0 - 102 : tall ? Math.round(x0 - w / 2) : x0; let on = reg(bx, y - 4, q.bar !== undefined || q.val ? w + 110 : w, h, { hit: () => { if (a > .6) { sel = i; H.sound && H.sound.tick(); q.go(); } } }); if (on && hot()) sel = i; on = sel === i;
          if (on && !tall) lit(x0, y, big); write(q.t, set ? x0 - 98 : tall ? Math.round(x0 - tw / 2) : x0 + 12, y, on ? 'on' : 'off', big); if (on && tall && !set) lit(x0, y, big, tw);
          if (q.sub) put(q.sub, y + TALL(big) + 5, on ? '#dcc79c' : '#7d7468');
          if (q.bar !== undefined) { const ux = tall ? x0 + 14 : x0 + 120; for (let n = 1; n <= 10; n++) { const r = { x: ux + n * 8 - 8, y: y - 2 }; reg(r.x, r.y, 8, big * 7 + 4, { hit: () => { H.set[q.t === 'Music' ? 'music' : 'fx'] = n === 1 && q.bar === 1 ? 0 : n; H.useSet(); H.sound && H.sound.tick(); } }); rect(r.x, y + 1, 5, TALL(big) - 2, n <= q.bar ? (on ? '#f0dfae' : '#9c8450') : '#25222d'); } }
          if (q.val) write(q.val, tall ? x0 - 86 + tw : x0 + 26 + tw, y, on ? 'on' : 'off', big); y += h;
        });
        if (page === 'main' && H.netMessage) put(H.netMessage, y + 4, '#fffbe6'); if (page === 'main' && !f.pause) H.app?.draw(U);
        c.globalAlpha = 1;
      },
      wheel(d) { if (page === 'credits' || page === 'online') { scroll += Math.sign(d) * 2; return true; } return false; }
    };
    return F;
  };
})(window);
