// The opening was a tape. Once the children have spelled the credit and the picture has narrowed, it turns out to be on a television
// in a dark room, playing off a video recorder. Then the tape stops, the picture tears and the set goes off. src/intro.js says when.
// H.tv.draw(c, VW, VH, v, bars, pic): c the 2D context over everything, v { zoom, off, dark } each 0 to 1, bars the letterbox, pic the game's canvas
(function (g) {
  const H = g.HUM, Z = .4;                             // the screen, at the end, against the whole view
  const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), slow = u => { u = Math.max(0, Math.min(1, u)); return u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  let made = null;

  // the room, built once per screen size: what everything is (albedo), and how much of the set's light reaches it
  function build(VW, VH) {
    const sw = Math.round(VW * Z), sh = Math.round(VH * Z), x0 = Math.round((VW - sw) / 2), y0 = Math.round(VH * .40 - sh / 2);
    const bl = Math.max(5, Math.round(sw * .075)), bt = Math.max(4, Math.round(sh * .09)), bb = Math.max(9, Math.round(sh * .24));
    const tx = x0 - bl, ty = y0 - bt, tw = sw + 2 * bl, th = sh + bt + bb, cy = ty + th, fy = Math.min(VH - 6, cy + Math.max(14, Math.round(sh * .38))), r = Math.max(3, Math.round(sw * .045));
    const cw = Math.round(tw * 1.18), cx = Math.round(VW / 2 - cw / 2), vw = Math.round(tw * .62), vx = Math.round(VW / 2 - vw / 2), vy = cy + 4, vh = Math.max(6, Math.round((fy - cy) * .38));
    const A = new Uint8ClampedArray(VW * VH * 4), L = new Float32Array(VW * VH), hole = new Uint8Array(VW * VH);
    const put = (x, y, col, l) => { if (x < 0 || y < 0 || x >= VW || y >= VH) return; const i = y * VW + x, [r0, g0, b0] = col; A[i * 4] = r0; A[i * 4 + 1] = g0; A[i * 4 + 2] = b0; A[i * 4 + 3] = 255; if (l !== undefined) L[i] = l; };
    const box = (x, y, w, h, col, l) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) put(i, j, col, l); };
    const WALL = hex('#b8a75e'), STRIPE = hex('#a8984f'), BASE = hex('#6e6238'), RUG = hex('#7d6c3c'), RUG2 = hex('#6f5f33');
    const mx = VW / 2, my = y0 + sh / 2, reach = Math.hypot(VW, VH) * .42;
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {      // wallpaper in faint stripes, a skirting board, damp carpet; the set lights them from where it stands
      const floor = y >= fy, d = Math.hypot((x - mx) * (floor ? .8 : 1), (y - my) * (floor ? 1.9 : 1.15)) / reach, l = 1 / (1 + (d * 2.6) ** 2) * (floor ? 1.25 : 1) * (y < 3 ? .6 : 1);
      const col = floor ? (H.hash(x >> 1, y, 77) < .3 ? RUG2 : RUG) : y >= fy - 3 ? BASE : x % 7 === 0 || x % 7 === 3 && y % 9 < 4 ? STRIPE : WALL; put(x, y, col, l);
    }
    // the cabinet it stands on, and the recorder on its shelf
    const WOOD = hex('#4a3322'), WOODL = hex('#5c412c'), SHELF = hex('#150f0a'), VCR = hex('#26262b'), VCRL = hex('#38383f'), SLOT = hex('#0c0c0e');
    box(cx, cy, cw, fy - cy + 4, WOOD, .62); box(cx, cy, cw, 1, WOODL, .85); box(cx + 3, cy + 3, cw - 6, fy - cy - 4, SHELF, .45);
    box(vx, vy, vw, vh, VCR, .8); box(vx, vy, vw, 1, VCRL, 1); box(vx + 4, vy + Math.round(vh * .45), Math.round(vw * .46), 1, SLOT, .5);
    box(vx + vw - 2 - Math.round(vw * .2), vy + 2, Math.round(vw * .2), Math.max(3, vh - 4), hex('#0a0d0b'), .5);      // the clock's window
    // the set: a deep plastic case seen from the front, the glass with rounded corners, a strip of controls under it
    const BODY = hex('#35353b'), HI = hex('#4c4c55'), LO = hex('#232328'), RIM = hex('#141417'), GRILL = hex('#1d1d21');
    box(tx, ty, tw, th, BODY, .62); box(tx + 1, ty, tw - 2, 1, HI, .8); box(tx, ty + th - 1, tw, 1, LO, .45);
    for (const [x, y] of [[tx, ty], [tx + tw - 1, ty], [tx, ty + th - 1], [tx + tw - 1, ty + th - 1]]) put(x, y, WALL, 0);    // the case is rounded too
    box(x0 - 2, y0 - 2, sw + 4, sh + 4, LO, .5); box(x0 - 1, y0 - 1, sw + 2, sh + 2, RIM, .4);
    for (let k = 0; k < 5; k++) box(tx + tw - bl - Math.round(sw * .28), y0 + sh + Math.round(bb * .35) + k * 2, Math.round(sw * .26), 1, GRILL, .5);
    box(tx + bl + 5, y0 + sh + Math.round(bb * .45), 4, 3, LO, .5);                                   // the power button, with its light beside it
    for (let y = y0; y < y0 + sh; y++) for (let x = x0; x < x0 + sw; x++) {                            // the glass, rounded at the corners
      const ax = Math.max(0, x0 + r - x, x - (x0 + sw - 1 - r)), ay = Math.max(0, y0 + r - y, y - (y0 + sh - 1 - r));
      if (ax && ay && Math.hypot(ax, ay) > r + .2) put(x, y, RIM, .4); else { hole[y * VW + x] = 1; A[(y * VW + x) * 4 + 3] = 0; }
    }
    // the light baked in steps, with a Bayer dither between them, so it reads as pixels and not a gradient. lit is the set on, dark the set off
    const lit = document.createElement('canvas'), dark = document.createElement('canvas'); lit.width = dark.width = VW; lit.height = dark.height = VH;
    const li = lit.getContext('2d').createImageData(VW, VH), di = dark.getContext('2d').createImageData(VW, VH), T = [.80, .88, 1.08];     // the set's light is cold
    for (let y = 0; y < VH; y++) for (let x = 0; x < VW; x++) {
      const i = y * VW + x; if (!A[i * 4 + 3]) continue; const q = Math.floor(L[i] * 10 + BAYER[(y & 3) * 4 + (x & 3)]) / 10;
      for (let c = 0; c < 3; c++) { li.data[i * 4 + c] = A[i * 4 + c] * q * T[c]; di.data[i * 4 + c] = A[i * 4 + c] * .035; } li.data[i * 4 + 3] = di.data[i * 4 + 3] = 255;
    }
    lit.getContext('2d').putImageData(li, 0, 0); dark.getContext('2d').putImageData(di, 0, 0);
    const snow = [0, 1, 2].map(s => { const n = document.createElement('canvas'); n.width = sw; n.height = sh; const x = n.getContext('2d'), d = x.createImageData(sw, sh); for (let i = 0; i < sw * sh; i++) { const v = H.hash(i % sw, Math.floor(i / sw), 91 + s) * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return n; });
    const frame = document.createElement('canvas'); frame.width = VW; frame.height = VH;
    return { VW, VH, sw, sh, x0, y0, lit, dark, snow, frame, led: [tx + bl + 11, y0 + sh + Math.round(bb * .45) + 1], clock: [vx + vw - 2 - Math.round(vw * .2), vy + 2, Math.round(vw * .2), Math.max(3, vh - 4)] };
  }

  // 3 by 5 digits for the recorder's clock, which nobody ever set
  const DIG = { 1: '010110010010111', 2: '111001111100111', 0: '111101101101111', ':': '000010000010000' };
  const digits = (c, s, x, y) => { for (const ch of s) { const p = DIG[ch]; for (let k = 0; k < 15; k++) if (p[k] === '1') c.fillRect(x + k % 3, y + Math.floor(k / 3), 1, 1); x += ch === ':' ? 2 : 4; } };

  H.tv = {
    Z,
    draw(c, VW, VH, v, bars, pic, t) {
      if (!made || made.VW !== VW || made.VH !== VH) made = build(VW, VH); const M = made;
      const e = slow(v.zoom), z = 1 - (1 - Z) * e, k = z / Z, w = Math.round(VW * z), h = Math.round(VH * z);
      const px = Math.round(M.x0 * e), py = Math.round(M.y0 * e);                  // where the glass is: the whole view at first, its place in the room at the end
      const o = v.off, sq = o < .4 ? 1 : 1 - smooth((o - .4) / .28), wide = o < .68 ? 1 : 1 - smooth((o - .68) / .22), on = v.dark > 0 ? 0 : 1;
      // the picture: the game's own frame, narrowed by the same bars as before, then made into a tape on a tube
      const f = M.frame.getContext('2d'); f.imageSmoothingEnabled = false; f.clearRect(0, 0, VW, VH); f.drawImage(pic, 0, 0, VW, VH);
      const bh = Math.round(VH * .10 * bars); if (bh > 0) { f.fillStyle = '#020203'; f.fillRect(0, 0, VW, bh); f.fillRect(0, VH - bh, VW, bh); }
      c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH);
      const tape = Math.min(1, v.zoom * 2.2);                                                           // how much it looks like tape: none while it still fills the view
      if (on && wide > 0) {
        c.save(); c.beginPath(); c.rect(px, py, w, h); c.clip(); c.imageSmoothingEnabled = true;
        const ph = Math.max(1, Math.round(h * sq)), pw = Math.max(1, Math.round(w * wide)), qx = px + Math.round((w - pw) / 2), qy = py + Math.round((h - ph) / 2);
        if (o > 0 && o < .4) {                                                                             // the tape stops: the picture tears in bands
          const n = 9, a = o / .4; for (let s = 0; s < n; s++) { const sy = Math.floor(VH * s / n), sh2 = Math.ceil(VH / n), dx = (H.hash(s, Math.floor(t * 24), 13) - .5) * 40 * a * a * (s > n * .6 ? 2 : 1); c.drawImage(M.frame, 0, sy, VW, sh2, qx + dx * z, qy + sy * z, w, sh2 * z + 1); }
        } else c.drawImage(M.frame, qx, qy, pw, ph);
        if (tape > 0) {
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = .07 * tape; c.drawImage(M.frame, qx + Math.max(1, Math.round(k * .7)), qy, pw, ph); c.globalCompositeOperation = 'source-over';   // the red runs a little to the right
          const band = (t * .09) % 1.3 - .15, by = py + Math.round(h * band), bn = Math.max(2, Math.round(h * .035));                                                               // tracking: a band of noise creeping up the picture
          c.globalAlpha = .10 * tape + (o > 0 ? .32 * Math.min(1, o / .3) : 0); if (o > 0) c.drawImage(M.snow[Math.floor(t * 30) % 3], qx, qy, pw, ph); else c.drawImage(M.snow[Math.floor(t * 30) % 3], px, by, w, bn);
          c.globalAlpha = .22 * tape; c.fillStyle = '#000'; for (let y = py + (py & 1); y < py + h; y += 2) c.fillRect(px, y, w, 1);                                                // scan lines, one row in two
          c.globalAlpha = .08 * tape * sq * wide; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(px, py); c.lineTo(px + w * .34, py); c.lineTo(px, py + h * .5); c.fill();                        // the glass catches the room
          c.fillStyle = '#000'; for (let i = 0; i < 4; i++) { c.globalAlpha = .07 * tape; c.fillRect(px + i, py + i, w - 2 * i, 1); c.fillRect(px + i, py + h - 1 - i, w - 2 * i, 1); c.fillRect(px + i, py + i, 1, h - 2 * i); c.fillRect(px + w - 1 - i, py + i, 1, h - 2 * i); }
        }
        if (sq < 1) { c.globalAlpha = Math.min(1, (1 - sq) * 1.3); c.fillStyle = '#eef4ff'; c.fillRect(qx, qy, pw, ph); }                                                          // the tube collapses to a bright line, then a point
        c.restore();
      }
      if (v.dark > 0) {                                                                                   // what the tube keeps for a moment after
        const a = (1 - smooth(v.dark * 1.6)) * .8; if (a > 0) { c.globalAlpha = a; c.fillStyle = '#cfdcff'; const cx0 = px + Math.round(w / 2), cy0 = py + Math.round(h / 2); c.fillRect(cx0 - 1, cy0, 2, 1); c.globalAlpha = a * .35; c.fillRect(cx0 - 2, cy0 - 1, 4, 3); c.globalAlpha = 1; }
      }
      // the room around it, which the set lights, and which is lost when it goes off
      const glow = on * (o < .4 ? 1 : sq * .7 + wide * .3) * (.95 + .05 * Math.sin(t * 50) * Math.sin(t * 7.3));
      c.imageSmoothingEnabled = false; const ox = px - M.x0 * k, oy = py - M.y0 * k;
      c.drawImage(M.dark, Math.round(ox), Math.round(oy), Math.round(VW * k), Math.round(VH * k));
      if (glow > 0) { c.globalAlpha = glow; c.drawImage(M.lit, Math.round(ox), Math.round(oy), Math.round(VW * k), Math.round(VH * k)); }
      c.globalAlpha = 1;
      if (on) { const [lx, ly] = M.led; c.fillStyle = '#ff4a30'; c.fillRect(Math.round(ox + lx * k), Math.round(oy + ly * k), Math.max(1, Math.round(k)), Math.max(1, Math.round(k))); }
      if (Math.floor(t * 1.2) % 2 === 0 && v.dark < .5) {                                                 // 12:00, blinking, green, as it always was
        const [cx0, cy0, cw0, ch0] = M.clock; c.globalAlpha = .55; c.fillStyle = '#5dff8a'; const w0 = 17;
        if (k < 1.12) digits(c, '12:00', Math.round(ox + (cx0 + Math.max(0, (cw0 - w0) / 2)) * k), Math.round(oy + (cy0 + Math.max(0, (ch0 - 5) / 2)) * k)); c.globalAlpha = 1;
      }
    }
  };
})(window);
