// "Get the app": drawn on the canvas like the buttons in the game, with a real button and link laid over it.
(function () {
  if ('desktop' in window || HUM.TEST || new URLSearchParams(location.search).has('test')) return;

  const style = document.createElement('style');
  style.textContent = `
    #app-download[hidden], #app-download [hidden] { display: none; }
    #app-download button, #app-download a { position: fixed; z-index: 1; margin: 0; padding: 0; border: 0; outline: 0; appearance: none; background: none; color: transparent; overflow: hidden; white-space: nowrap; font: 12px ui-monospace, Menlo, monospace; text-decoration: none; }
    #app-download p { position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); }
  `;
  document.head.append(style);

  const overlay = document.createElement('div'), MAC = 'Mac (Apple silicon)', NOTE = 'Updates itself. Shows your game on Discord.';
  overlay.id = 'app-download';
  overlay.hidden = true;
  overlay.innerHTML = `
    <button type="button" aria-controls="app-download-panel" aria-expanded="false">Get the app</button>
    <div id="app-download-panel" hidden>
      <a href="https://github.com/justbenzo/backrooms-online/releases/latest/download/Backrooms-Online-mac-arm64.dmg">${MAC}</a>
      <p>Windows: soon</p>
      <p>${NOTE}</p>
    </div>
  `;
  document.body.append(overlay);

  const button = overlay.querySelector('button'), panel = overlay.querySelector('#app-download-panel'), link = overlay.querySelector('a');
  const narrow = matchMedia('(width < 520px)'), lit = el => el.matches(':hover, :focus-visible');
  const setOpen = open => {
    panel.hidden = !open;
    button.setAttribute('aria-expanded', String(open));
  };
  button.addEventListener('click', () => setOpen(panel.hidden));
  for (const type of ['pointerdown', 'pointerup']) {
    overlay.addEventListener(type, event => event.stopPropagation());
  }
  overlay.addEventListener('keydown', event => {
    // Keep native activation and focus navigation on the download controls.
    if (['Enter', 'Space', 'Tab'].includes(event.code)) event.stopPropagation();
  });
  document.addEventListener('click', event => {
    if (!panel.hidden && !overlay.contains(event.target)) setOpen(false);
  }, true);

  // A Mac app is no use on a phone, and there is no room for the button there.
  const isVisible = () => !narrow.matches && !HUM.touch && HUM.front?.page === 'main' && HUM.info?.().mode === 'menu';
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden || !isVisible()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    setOpen(false);
    if (panel.contains(document.activeElement)) button.focus();
  }, true);

  // menu.js calls this last, at the menu's own opacity
  HUM.app = { draw(U) {
    if (overlay.hidden) return;
    const { text, width, wrap, rect, frame, icon, place } = U.pen, s = 'Get the app', w = width(s) + 31, x = U.W - w - 9, on = lit(button) || !panel.hidden;
    frame(x, 8, w, 22, on ? '#e9b548' : '#3a3644', 'rgba(13,13,22,.8)'); icon(HUM.glyph.pockets, x + 4, 11); text(s, x + 23, 15, on ? '#fffbe6' : '#dcc79c'); place(button, x, 8, w, 22);
    if (panel.hidden) return;
    const pw = 150, px = U.W - pw - 9, L = wrap(NOTE, pw - 16), over = lit(link); frame(px, 34, pw, 45 + L.length * 10, '#6b5a3a', 'rgba(13,13,22,.94)');
    if (over) rect(px + 1, 36, pw - 2, 15, '#3a3028'); text(MAC, px + 8, 40, over ? '#fffbe6' : '#f7e9c4'); rect(px + 8, 49, width(MAC), 1, over ? '#e9b548' : '#8a6a30'); place(link, px + 1, 36, pw - 2, 15);
    text('Windows', px + 8, 55, '#8f8688'); text('soon', px + pw - 8 - width('soon'), 55, '#8f8688'); rect(px + 5, 67, pw - 10, 1, '#2e2a38'); L.forEach((l, i) => text(l, px + 8, 72 + i * 10, '#b3a488'));
  } };

  const poll = () => {
    const visible = isVisible();
    if (!visible && !panel.hidden) setOpen(false);
    overlay.hidden = !visible;
  };
  poll();
  setInterval(poll, 100);
})();
