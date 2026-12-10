#!/usr/bin/env node
// Serve the game and run private worlds on demand.
const fs = require('fs'), path = require('path'), http = require('http'), net = require('net'), crypto = require('crypto'), { fork } = require('child_process');
const ACH = require('./achievements');
const Auth = require('./auth'), Brain = require('./brain'), { route, json } = require('./files'), { frame, socket, upgrade } = require('./websocket');
const DATA = path.resolve(process.env.DATA_DIR ?? __dirname), WORLDS = path.join(DATA, 'sessions'), ACCOUNTS = path.join(DATA, 'accounts.json');
const argv = process.argv.slice(2), PORT = Number(argv.find(a => /^\d+$/.test(a)) ?? process.env.PORT ?? 8080);
const limit = (value, fallback) => +value > 0 && Number.isSafeInteger(+value) ? +value : fallback;
const MAX = limit(process.env.HUM_MAX_SESSIONS, 3), IDLE = limit(process.env.HUM_SESSION_IDLE_MS, 600000), HOUR = 3600000;
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ', CODE = /^[A-HJ-KM-NP-Z]{5}$/;
const BUSY = 'All session slots are busy, try again in a few minutes', UNAVAILABLE = 'Could not start the session. Try again shortly';
const log = (...a) => { if (!argv.includes('--quiet')) console.log(...a); };
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
function write(f, data) { fs.writeFileSync(f + '.tmp', JSON.stringify(data), { mode: 0o600 }); fs.renameSync(f + '.tmp', f); }
fs.mkdirSync(WORLDS, { recursive: true });
const old = path.join(WORLDS, 'OLDWORLD');
const worlds = dir => fs.readdirSync(dir).filter(f => /^world-\d+\.json$/.test(f)).sort((a, b) => fs.statSync(path.join(dir, a)).mtimeMs - fs.statSync(path.join(dir, b)).mtimeMs);
for (const f of worlds(DATA)) {
  fs.mkdirSync(old, { recursive: true });
  fs.renameSync(path.join(DATA, f), path.join(old, f));
}
const accounts = Object.assign(Object.create(null), fs.existsSync(ACCOUNTS) ? read(ACCOUNTS) : {});
if (!fs.existsSync(ACCOUNTS) && fs.existsSync(old)) {
  for (const f of worlds(old)) for (const [key, rec] of Object.entries(read(path.join(old, f)).accounts || {})) {
    const { name, salt, pin, token, col } = rec;
    if (name && salt && pin) accounts[key] = { name, salt, pin, token, col, outfit: {}, achievements: [] };
  }
  write(ACCOUNTS, accounts);
}
const authenticate = Auth.create(accounts), active = new Map(), attempts = new Map(), brain = Brain.create({ log: (...a) => { log(...a); publishBrain(); } });
const dirs = () => fs.readdirSync(WORLDS, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name);
const exists = code => CODE.test(code || '') && fs.lstatSync(path.join(WORLDS, code), { throwIfNoEntry: false })?.isDirectory();
const ipOf = (req, sock = req.socket) => process.env.FLY_APP_NAME ? req.headers['fly-client-ip'] || sock.remoteAddress : sock.remoteAddress;
const send = (s, m) => { if (s.child.connected) s.child.send(m, () => {}); };
function publishBrain() { for (const s of active.values()) send(s, { brain: brain.connected }); }
let closing = false;
function idle(s) {
  clearTimeout(s.timer);
  if (s.port && !s.sockets.size && !s.stopping) s.timer = setTimeout(() => stop(s), IDLE);
}
function stop(s) {
  if (s.stopping) return;
  s.stopping = true; clearTimeout(s.timer); clearTimeout(s.boot);
  for (const sock of s.sockets) sock.destroy();
  for (const c of s.calls.values()) c.abort();
  s.child.kill('SIGTERM');
  s.kill = setTimeout(() => s.child.kill('SIGKILL'), 5000).unref();
}
function start(code) {
  const child = fork(path.join(__dirname, 'server.js'), argv.includes('--quiet') ? ['--quiet'] : [], { env: { ...process.env, DATA_DIR: path.join(WORLDS, code), PORT: '0', HUM_SESSION: code } });
  let ready;
  const s = { child, sockets: new Set(), calls: new Map(), players: [], ready: new Promise(resolve => { ready = resolve; }) };
  active.set(code, s);
  s.boot = setTimeout(() => stop(s), 10000);
  child.on('error', e => { console.error(code, e); });
  child.on('close', () => {
    stop(s); clearTimeout(s.kill); active.delete(code); ready(null);
    if (closing && !active.size) process.exit(0);
  });
  child.on('message', async m => {
    if (m.port) { clearTimeout(s.boot); s.port = m.port; idle(s); send(s, { brain: brain.connected }); ready(m.port); }
    if (m.players) s.players = m.players;
    if (m.award || m.outfit) {
      const { key, id, outfit } = m.award || m.outfit, rec = accounts[key];
      if (!rec) return;
      const achievements = rec.achievements || [];
      try {
        if (m.award && ACH.get(id) && !achievements.includes(id)) {
          const next = [...achievements, id];
          write(ACCOUNTS, { ...accounts, [key]: { ...rec, achievements: next } });
          rec.achievements = next;
          for (const world of active.values()) send(world, { award: { key, id } });
        } else if (m.outfit) {
          const next = ACH.clean(outfit, achievements);
          if (!next) return;
          write(ACCOUNTS, { ...accounts, [key]: { ...rec, outfit: next } });
          rec.outfit = next;
          for (const world of active.values()) send(world, { outfit: { key, outfit: next } });
        }
      } catch (e) { console.error(code, e); }
      return;
    }
    if (m.cancel) s.calls.get(m.cancel)?.abort();
    if (!m.id || s.stopping) return;
    const c = new AbortController();
    s.calls.set(m.id, c);
    let result;
    try {
      if (m.op) result = await brain.call(m.op, m.a, { timeout: m.timeout, signal: c.signal });
      else {
        const auth = await authenticate(m.credentials, m.ip, () => !c.signal.aborted && !s.stopping);
        if (auth?.rec) {
          const { key, issued, rec } = auth;
          const current = accounts[key] || rec;
          if (!m.credentials.token) {
            const saved = { outfit: {}, achievements: [], ...current, col: current.col ?? Object.keys(accounts).length % 8, token: Auth.digest(issued) };
            write(ACCOUNTS, { ...accounts, [key]: saved }); accounts[key] = saved;
          }
          const { name, col, outfit, achievements } = accounts[key];
          result = { key, issued, name, col, outfit, achievements };
        } else result = auth;
      }
    } catch (e) { console.error(code, e); result = m.op ? null : { code: 'busy', why: 'Could not sign in. Try again shortly' }; }
    finally { s.calls.delete(m.id); }
    if (!c.signal.aborted) send(s, { reply: m.id, result });
  });
  return s;
}
const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
const status = () => ({
  sessions: { saved: dirs().filter(code => CODE.test(code)).length, running: active.size, max: MAX },      // counts only: a code is the only key to a private session
  brain: brain.connected, players: [...active.values()].flatMap(s => s.players)
});
const srv = http.createServer((req, res) => {
  const p = new URL(req.url, 'http://x').pathname;
  const reply = (n, body) => json(res, n, body, cors);
  if (p === '/status') return reply(200, status());
  if (p === '/session' && req.method === 'POST') {
    if (closing || active.size >= MAX) return reply(503, { why: BUSY });
    const now = Date.now(), ip = ipOf(req);
    for (const [k, w] of attempts) if (w.until <= now) attempts.delete(k);
    const w = attempts.get(ip) || { n: 0, until: now + HOUR };
    if (w.n >= 5 || attempts.size >= 10000 && !attempts.has(ip)) return reply(429, { why: 'Too many new sessions. Try again later' });
    if (dirs().length >= 200) return reply(503, { why: 'The server has reached its saved session limit' });
    let code;
    do { code = Array.from({ length: 5 }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join(''); } while (exists(code));
    w.n++; attempts.set(ip, w);
    try {
      const dir = path.join(WORLDS, code), seed = crypto.randomInt(2 ** 31);
      fs.mkdirSync(dir); write(path.join(dir, `world-${seed}.json`), { seed }); start(code);
    }
    catch (e) { console.error(e); return reply(503, { why: UNAVAILABLE }); }
    return reply(201, { code });
  }
  if (p.startsWith('/session/') && req.method === 'GET') {
    const code = p.slice(9);
    if (!exists(code)) return reply(404, { why: 'Session not found' });
    const s = active.get(code);
    if (req.url.endsWith('?join=1') && (closing || (s ? s.stopping : active.size >= MAX))) return reply(503, { why: BUSY });
    return reply(200, { ok: true, players: s?.players.length || 0 });
  }
  const sc = (req.url || '').split('?')[0].match(/^\/server\/(scenes(?:\/[\w-]+)?)\.js$/);       // scene scripts, for offline play in the browser
  if (sc) { try { const js = fs.readFileSync(path.join(__dirname, sc[1] + '.js')); res.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' }); return res.end(js); } catch (e) { res.writeHead(404); return res.end(); } }
  if (!ACH.serve(req, res)) route(req, res, DATA, status);
});
const refuse = (sock, status, why = '') => sock.end(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: ${Buffer.byteLength(why)}\r\n\r\n${why}`);
const brains = new Set();
srv.on('upgrade', async (req, sock, head) => {
  sock.on('error', () => sock.destroy());
  const u = new URL(req.url, 'http://x'), key = req.headers['sec-websocket-key'];
  if (!key || closing) return sock.destroy();
  if (u.pathname === '/brain' && brain.enabled) {
    upgrade(sock, key); brains.add(sock);
    return socket(sock, brain.attach(sock, m => sock.write(frame(1, Buffer.from(JSON.stringify(m))))), () => { brains.delete(sock); publishBrain(); }, Brain.LIMIT, head);
  }
  const code = u.searchParams.get('s');
  if (u.pathname !== '/ws' || !exists(code)) return refuse(sock, '404 Not Found');
  let s = active.get(code);
  if (s ? s.stopping : active.size >= MAX) return refuse(sock, '503 Service Unavailable', BUSY);
  if (!s) try { s = start(code); } catch (e) { console.error(code, e); return refuse(sock, '503 Service Unavailable', UNAVAILABLE); }
  s.sockets.add(sock); idle(s);
  let upstream;
  sock.once('close', () => { upstream?.destroy(); s.sockets.delete(sock); idle(s); });
  const port = await s.ready;
  if (sock.destroyed || s.stopping || !port) return sock.destroy();
  upstream = net.connect(port, '127.0.0.1');
  upstream.on('error', () => sock.destroy());
  upstream.on('close', () => sock.end());
  upstream.once('connect', () => {
    const headers = [];
    for (let i = 0; i < req.rawHeaders.length; i += 2) if (req.rawHeaders[i].toLowerCase() !== 'x-hum-client-ip') headers.push(req.rawHeaders.slice(i, i + 2).join(': '));
    headers.push('X-Hum-Client-IP: ' + ipOf(req));
    upstream.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${headers.join('\r\n')}\r\n\r\n`, 'latin1');
    if (head.length) upstream.write(head);
    sock.pipe(upstream).pipe(sock);
  });
});
function quit() {
  if (closing) return;
  closing = true; srv.close();
  for (const sock of brains) sock.destroy();
  for (const s of active.values()) stop(s);
  if (!active.size) process.exit(0);
}
process.on('SIGTERM', quit); process.on('SIGINT', quit);
if (process.send) process.on('disconnect', quit);
srv.listen(PORT, () => { const { port } = srv.address(); log(`Sessions at http://localhost:${port}/`); if (process.send) process.send({ port }); });
