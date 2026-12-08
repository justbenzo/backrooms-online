// The opening was a tape. Once the children have spelled the credit, the picture draws back into an old 4:3 television standing alone
// in the dark, its glass lighting the air round it. Static creeps in over the picture, a switch clicks, and it is off. src/intro.js says when.
// H.tv.draw(c, VW, VH, v, bars, pic, t): c the 2D context over everything, v { zoom, off, dark } each 0 to 1 (off: how much static), bars the letterbox, pic the game's canvas
(function (g) {
  const H = g.HUM;
  const smooth = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u), slow = u => { u = Math.max(0, Math.min(1, u)); return u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2; };
  const lerp = (a, b, u) => a + (b - a) * u, rgb = (c, k = 1) => `rgb(${c.map(v => Math.round(Math.max(0, Math.min(255, v * k)))).join(',')})`;
  let made = null;

  // per screen size: the frame to draw the picture from, a few frames of snow, and a pixel to average the picture's colour in
  function build(VW, VH) {
    const sh = Math.round(VH * .46), sw = Math.round(sh * 4 / 3);
    const can = (w, h) => { const n = document.createElement('canvas'); n.width = w; n.height = h; return n; };
    const snow = [0, 1, 2, 3].map(s => { const n = can(sw, sh), x = n.getContext('2d'), d = x.createImageData(sw, sh); for (let i = 0; i < sw * sh; i++) { const v = H.hash(i % sw, Math.floor(i / sw), 91 + s) * 255; d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v; d.data[i * 4 + 3] = 255; } x.putImageData(d, 0, 0); return n; });
    const avg = can(1, 1);
    return { VW, VH, sw, sh, snow, frame: can(VW, VH), avg, ax: avg.getContext('2d', { willReadFrequently: true }), tint: [150, 170, 210] };
  }

  H.tv = {
    draw(c, VW, VH, v, bars, pic, t) {
      if (!made || made.VW !== VW || made.VH !== VH) made = build(VW, VH); const M = made;
      const e = slow(v.zoom), s = lerp(VH / M.sh, 1, e);                                    // s: how big the set is against its size at the end
      const w = Math.round(lerp(VW, M.sw, e)), h = Math.round(lerp(VH, M.sh, e)), px = Math.round(VW / 2 - w / 2), py = Math.round(lerp(0, VH * .42 - M.sh / 2, e));
      const r = M.sw * .085 * e * Math.min(s, 3), on = v.dark > 0 ? 0 : 1, st = v.off, tube = Math.min(1, v.zoom * 2.2);
      // the picture, as it was, its bars giving way as it becomes a tube
      const f = M.frame.getContext('2d'); f.imageSmoothingEnabled = false; f.clearRect(0, 0, VW, VH); f.drawImage(pic, 0, 0, VW, VH);
      const bh = Math.round(VH * .10 * bars * (1 - e)); if (bh > 0) { f.fillStyle = '#020203'; f.fillRect(0, 0, VW, bh); f.fillRect(0, VH - bh, VW, bh); }
      if (on && Math.floor(t * 12) !== M.at) { M.at = Math.floor(t * 12); M.ax.drawImage(M.frame, 0, 0, 1, 1); const d = M.ax.getImageData(0, 0, 1, 1).data; M.tint = M.tint.map((q, i) => q * .7 + (d[i] * .55 + [120, 140, 190][i] * .45) * .3); }
      const tint = st > 0 ? M.tint.map((q, i) => lerp(q, [190, 196, 205][i], st)) : M.tint;
      // how much light the glass gives: none at first, when it is the whole view; flickering a little; gone a moment after the click
      const glow = (on ? 1 : Math.max(0, 1 - v.dark * 5)) * smooth(v.zoom * 1.6) * (1 + .25 * st) * (.96 + .04 * Math.sin(t * 47) * Math.sin(t * 6.1));
      c.fillStyle = '#000'; c.fillRect(0, 0, VW, VH);
      const mx = px + w / 2, my = py + h / 2;
      if (glow > 0) {                                                                         // the soft light round it, in the dark
        const R = Math.max(w, h) * 1.25, gr = c.createRadialGradient(mx, my, Math.min(w, h) * .3, mx, my, R);
        gr.addColorStop(0, `rgba(${tint.map(Math.round).join(',')},${.42 * glow})`); gr.addColorStop(.45, `rgba(${tint.map(Math.round).join(',')},${.14 * glow})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = gr; c.fillRect(0, 0, VW, VH);
      }
      // the case: deep, rounded, a bezel round the glass and a panel under it, lit only by its own screen
      const bl = M.sw * .11 * s, bt = M.sw * .10 * s, bb = M.sh * .30 * s, bx = px - bl, by = py - bt, bw = w + 2 * bl, bhh = h + bt + bb, L = .05 + .6 * glow;
      if (e > 0) {
        const BODY = [58, 56, 62];
        const sh0 = c.createRadialGradient(mx, my, Math.min(w, h) * .5, mx, my + bb * .3, Math.max(bw, bhh) * .75); sh0.addColorStop(0, rgb(BODY, L * 1.35)); sh0.addColorStop(1, rgb(BODY, L * .55));   // lightest round the glass, falling off to its edges
        c.fillStyle = sh0; c.beginPath(); c.roundRect(bx, by, bw, bhh, M.sw * .07 * s); c.fill();
        c.fillStyle = rgb(BODY, L * 1.45); c.fillRect(bx + M.sw * .05 * s, by, bw - M.sw * .1 * s, Math.max(1, s * .6));              // the top edge catches the light
        c.fillStyle = rgb(BODY, L * .55); c.fillRect(bx + M.sw * .05 * s, by + bhh - Math.max(1, s * .6), bw - M.sw * .1 * s, Math.max(1, s * .6));
        const ins = M.sw * .022 * s; c.fillStyle = rgb([20, 20, 24], .5 + .5 * L); c.beginPath(); c.roundRect(px - ins, py - ins, w + 2 * ins, h + 2 * ins, r + ins); c.fill();   // the recess the glass sits in
        const cy = py + h + ins + (bb - ins) * .5, u = Math.max(1, Math.round(s * 1.6));                                                  // the panel: a row of buttons, a grille, a badge, the light that says it is on
        c.fillStyle = rgb([34, 33, 37], L * 1.6); for (let i = 0; i < 6; i++) c.fillRect(Math.round(px + w * (.16 + i * .065)), Math.round(cy - u / 2), u * 2, u);
        c.fillStyle = rgb([16, 16, 19], .7 + .3 * L); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) c.fillRect(Math.round(px + w * .80 + i * u * 2), Math.round(cy - u * 2.5 + j * u * 2), u, u);
        c.fillStyle = rgb([92, 90, 96], L); c.fillRect(Math.round(mx - u * 3), Math.round(py + h + ins + u * 1.5), u * 6, u);
        if (on) { c.fillStyle = '#ff4a30'; c.fillRect(Math.round(px + w * .06), Math.round(cy - u / 2), u, u); }
      }
      // the glass
      c.save(); c.beginPath(); c.roundRect(px, py, w, h, r); c.clip();
      if (on) {
        const A = w / h, cw = Math.min(VW, VH * A), ch = cw / A; c.imageSmoothingEnabled = true;
        c.drawImage(M.frame, (VW - cw) / 2, (VH - ch) / 2, cw, ch, px, py, w, h);
        if (tube > 0) {
          c.globalCompositeOperation = 'lighter'; c.globalAlpha = .06 * tube; c.drawImage(M.frame, (VW - cw) / 2, (VH - ch) / 2, cw, ch, px + Math.max(1, s * .7), py, w, h); c.globalCompositeOperation = 'source-over';   // the red runs a little to the right
          if (st > 0) { c.globalAlpha = Math.min(.92, .08 + .9 * st ** 1.4); c.imageSmoothingEnabled = false; c.drawImage(M.snow[Math.floor(t * 24) % 4], px, py, w, h); }          // static, creeping in until it is all there is
          c.globalAlpha = .20 * tube; c.fillStyle = '#000'; const ls = Math.max(2, Math.round(s * 2)); for (let y = py; y < py + h; y += ls) c.fillRect(px, y, w, Math.max(1, ls >> 1));   // scan lines
          const vg = c.createRadialGradient(mx, my, Math.min(w, h) * .35, mx, my, Math.hypot(w, h) * .56); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(0,0,0,${.55 * tube})`);   // the tube is darker at its corners
          c.globalAlpha = 1; c.fillStyle = vg; c.fillRect(px, py, w, h);
          const gl = c.createLinearGradient(px, py, px + w * .5, py + h * .6); gl.addColorStop(0, `rgba(255,255,255,${.07 * tube})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(px, py, w, h);   // and its glass bulges
        }
      } else {                                                                                  // off: dark glass, holding a little of its light for a moment
        c.fillStyle = '#08090b'; c.fillRect(px, py, w, h); const a = Math.max(0, 1 - v.dark * 2.2) ** 2;
        if (a > 0) { const q = c.createRadialGradient(mx, my, 0, mx, my, Math.max(w, h) * .5); q.addColorStop(0, `rgba(200,210,230,${.22 * a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(px, py, w, h); }
        const gl = c.createLinearGradient(px, py, px + w * .5, py + h * .6); gl.addColorStop(0, `rgba(255,255,255,${.03 * glow + .015})`); gl.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gl; c.fillRect(px, py, w, h);
      }
      c.restore(); c.globalAlpha = 1;
    }
  };
})(window);
