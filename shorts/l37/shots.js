// Brian explores Level 37 (Short). Times are from the first room opening; they follow lines.json.
window.TEASER_EDIT = S => {
  const H = window.HUM, BR = { hat: 'hardhat', suit: 'suit_white' }, GA = { suit: 'suit_orange' };
  const lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
  const who = (s, q, o, t, x, y, dx, dy, walking, sink = 0) => {           // someone in a hazmat suit: walking or standing, facing where they go (or the camera)
    const key = H.dress ? H.dress('hazmat', o) : 'hazmat', L = window.LOOKS[key] || window.LOOKS.hazmat, N = H.grid;
    const dir = walking ? N.dir(dx, dy) : 0, a = walking ? L.walk : L.idle, f = Math.floor(t * (walking ? 8 : 3)) % a[1];
    s.folk.push({ look: key, x, y, z: Math.max(0, N.floor(q, x, y)) - sink, cell: [a[0] + f, dir] });
  };
  const walk = (from, to, speed = 1.1, pause = 0) => (s, u, t, q) => {     // Brian walks from -> to at a stroll, then stands; the camera keeps him just under the middle
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]), d = Math.max(0, Math.min(len, (t - pause) * speed)), k = len ? d / len : 1, p = lerp(from, to, k);
    who(s, q, BR, t, p[0], p[1], to[0] - from[0], to[1] - from[1], d > 0 && d < len);
  };
  const cam = (from, to) => [[from[0] - .9, from[1] - .9], [to[0] - .9, to[1] - .9]];
  S.length = 0;
  S.push(
    { room: 'l37~0,1', from: 0, len: 10.5, look: cam([11.5, 7.6], [16.2, 7.6]), act: walk([11.5, 7.6], [16.2, 7.6], .55) },                 // the slides
    { room: 'l37-hall', from: 40, len: 14.6, look: cam([3.5, 14.2], [12.5, 14.2]), act: walk([3.5, 14.2], [12.5, 14.2], .7) },               // Sublimity
    { room: 'l37~1,0', from: 120, len: 8.0, look: cam([7.5, 10.5], [13, 10.5]), act: walk([7.5, 10.5], [13, 10.5], .75) },                    // the lazy river
    { room: 'l37-pit', from: 200, len: 14.1, look: [[9.6, 13.4], [9.0, 13.0]], act(s, u, t, q) {                                         // the deep end, and Gary
        walk([13.2, 14.6], [11.4, 14.6], .6)(s, u, t, q);
        const g0 = 3.6; if (t > g0) { const w = Math.min(1, (t - g0) / 1.9), p = lerp([5.2, 15.3], [7.3, 14.35], w);
          if (w < 1) who(s, q, GA, t, p[0], p[1], 1.8, -1.3, true);
          else { const k = t - g0 - 1.9, drop = Math.min(1, k / .45), z = k < .45 ? -1.1 * drop * drop : -1.1 - Math.min(1.7, (k - .45) * .55);      // off the edge, onto the water, then slowly under
            who(s, q, GA, t, 7.3, 14.1 - .7 * drop, .1, -1, false, -z); } }
      } },
    { room: 'l37-nook', from: 300, len: 5.2, look: cam([6.2, 9.6], [8.6, 9.6]), act: walk([6.2, 9.6], [8.6, 9.6], .6) });
};
window.TEASER_ROWS = [{ t: 'Coming soon' }, { t: 'Join the Discord' }, { t: 'Link in the description' }];
setTimeout(function warm() { const H = window.HUM; if (H && H.R && H.dress) { H.dress('hazmat', { hat: 'hardhat', suit: 'suit_white' }); H.dress('hazmat', { suit: 'suit_orange' }); } else setTimeout(warm, 300); }, 500);
