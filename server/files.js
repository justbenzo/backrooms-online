const fs = require('fs'), path = require('path');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.md': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const ROOT = path.join(__dirname, '..');
function route(req, res, data, status) {
  const u = new URL(req.url, 'http://x'); let p;
  try { p = decodeURIComponent(u.pathname); } catch { res.writeHead(400); return res.end(); }
  if (p === '/' || p === '/join') { res.writeHead(302, { location: '/index.html' + u.search }); return res.end(); }
  if (p === '/status') { return json(res, 200, status()); }
  const f = path.normalize(path.join(ROOT, p)); if ((data !== ROOT && f.startsWith(data + path.sep) || f === path.join(data, 'accounts.json') || f === path.join(data, 'accounts.json.tmp') || f.startsWith(path.join(data, 'sessions') + path.sep) || path.dirname(f) === data && /^world-\d+\.json(?:\.tmp)?$/.test(path.basename(f))) || !f.startsWith(ROOT + path.sep) || /[\\/]\.|[\\/]server[\\/]/.test(f.slice(ROOT.length))) { res.writeHead(404); return res.end(); }
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    const h = { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' }, rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (rg) { const a = rg[1] ? +rg[1] : st.size - +rg[2], b = rg[1] && rg[2] ? Math.min(+rg[2], st.size - 1) : st.size - 1; if (a > b || a < 0) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }); return res.end(); } res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
    res.writeHead(200, { ...h, 'content-length': st.size }); fs.createReadStream(f).pipe(res);
  });
}
function json(res, code, body, headers) { res.writeHead(code, { 'content-type': MIME['.json'], ...headers }); res.end(JSON.stringify(body)); }
module.exports = { route, json };
