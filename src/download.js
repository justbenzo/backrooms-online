(function () {
  if ('desktop' in window || HUM.TEST || new URLSearchParams(location.search).has('test')) return;

  const style = document.createElement('style');
  style.textContent = `
    #app-download {
      position: fixed;
      top: 12px;
      right: 12px;
      z-index: 1;
      color: #f7e9c4;
      font: 12px/1.4 ui-monospace, Menlo, monospace;
    }
    #app-download [hidden] { display: none; }
    #app-download button, #app-download-panel {
      background: #05060acc;
      border: 1px solid #e9b548;
    }
    #app-download button {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 4px 12px 4px 5px;
      border-radius: 999px;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    #app-download img { image-rendering: pixelated; border-radius: 6px; }
    #app-download-panel {
      position: absolute;
      top: calc(100% + 6px);
      right: 0;
      width: max-content;
      border-radius: 10px;
      padding: 9px 11px;
    }
    #app-download a { color: inherit; text-underline-offset: 3px; }
    #app-download :focus-visible { outline: 2px solid #e9b548; outline-offset: 2px; }
    #app-download p { margin: 6px 0 0; }
    #app-download .unavailable { color: #a19d94; }
    @media (width < 520px) { #app-download { display: none; } }
  `;
  document.head.append(style);

  const overlay = document.createElement('div');
  overlay.id = 'app-download';
  overlay.hidden = true;
  overlay.innerHTML = `
    <button type="button" aria-controls="app-download-panel" aria-expanded="false">
      <img src="icon-180.png" width="28" height="28" alt="">Get the app
    </button>
    <div id="app-download-panel" hidden>
      <a href="https://github.com/justbenzo/backrooms-online/releases/latest/download/Backrooms-Online-mac-arm64.dmg">Mac (Apple silicon)</a>
      <p class="unavailable" aria-disabled="true">Windows · soon</p>
      <p>Updates itself. Shows your game on Discord.</p>
    </div>
  `;
  document.body.append(overlay);

  const button = overlay.querySelector('button');
  const panel = overlay.querySelector('#app-download-panel');
  const narrow = matchMedia('(width < 520px)');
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

  const isVisible = () => !narrow.matches && HUM.front?.page === 'main' && HUM.info?.().mode === 'menu';
  window.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || panel.hidden || !isVisible()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    setOpen(false);
    if (panel.contains(document.activeElement)) button.focus();
  }, true);

  const poll = () => {
    const visible = isVisible();
    if (!visible && !panel.hidden) setOpen(false);
    overlay.hidden = !visible;
  };
  poll();
  setInterval(poll, 100);
})();
