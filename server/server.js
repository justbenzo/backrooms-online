#!/usr/bin/env node
// Backrooms Online: one shared world for 2-8 friends.   node hum/server/server.js [port] [--seed N] [--quiet]
// Serves the hum/ folder over HTTP and a WebSocket at /ws. Node built-ins only, so nothing to install.
// The world (seed, flags, floors, containers, entities) lives here; each browser owns its own walking and pockets.
// Messages are JSON arrays: [type, data]. See hum/net/INTEGRATION.md for the list.
const createEntityVoice = require('./entity-voice'), Brain = require('./brain');
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..'), SRC = path.join(ROOT, 'src'), ROOMS = path.join(ROOT, 'rooms');
const argv = process.argv.slice(2); let PORT = Number(process.env.PORT ?? 8080), SEED = null; const QUIET = argv.includes('--quiet');
for (let k = 0; k < argv.length; k++) { if (argv[k] === '--seed') SEED = +argv[++k] >>> 0; else if (/^\d+$/.test(argv[k])) PORT = +argv[k]; }
const log = (...a) => QUIET || console.log(new Date().toTimeString().slice(0, 8), ...a);
const brain = Brain.create({ log });

// ---- the game's own files, loaded the way tools/check.js does. Rooms in index.html order, so H.order[0] is the same room as in the browser
for (const f of ['core', 'materials', 'themes', 'props', 'compile', 'tubes', 'items', 'bag', 'rules', 'gen', 'gen37', 'gen2', 'path', 'coop', 'beings', 'voice-chat']) require(path.join(SRC, f + '.js'));
const listed = [...fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').matchAll(/rooms\/([\w-]+)\.js/g)].map(m => m[1] + '.js');
for (const f of new Set([...listed, ...fs.readdirSync(ROOMS).filter(f => f.endsWith('.js'))])) require(path.join(ROOMS, f));
if (process.env.HUM_TEST_ROOMS && process.env.DATA_DIR && process.send && PORT === 0) {
  const rooms = JSON.parse(process.env.HUM_TEST_ROOMS);
  for (const r of rooms) {
    if (!/^test-coop-[\w-]+$/.test(r.id) || HUM.get(r.id)) throw Error('Invalid test room id');
    HUM.room(r);
  }
}
const H = HUM, B = H.bag, N = H.grid, D = H.beings, C = H.coop, MAX = 8, SAVE_EVERY = 30, r2 = v => Math.round(v * 100) / 100;
// same as H.blackout in game.js, which Node does not load. Keep the two equal or lights fail at different times for different people
const blackout = H.blackout || ((id, th, t, seed) => { const SLOT = 200, n = Math.floor(t / SLOT); if (!th.fails || n < 1 || H.hash(H.str(id), n, seed ^ 91) >= th.fails) return null; const s = n * SLOT + 15 + H.hash(H.str(id), n, 92) * 90; return { s, e: s + 24 + H.hash(H.str(id), n, 93) * 36 }; });

// ---- the world
const DATA = path.resolve(process.env.DATA_DIR ?? __dirname);
fs.mkdirSync(DATA, { recursive: true });
const file = s => path.join(DATA, `world-${s}.json`);
if (SEED === null) { const l = fs.readdirSync(DATA).filter(f => /^world-\d+\.json$/.test(f)).map(f => [f, fs.statSync(path.join(DATA, f)).mtimeMs]).sort((a, b) => b[1] - a[1]); SEED = l.length ? +l[0][0].match(/\d+/)[0] : Math.floor(Math.random() * 2 ** 31); }
const W = Object.assign({ v: 1, seed: SEED, t: 0, flags: {}, store: {}, floor: {}, seen: {}, life: {}, met: 0, nid: 1, players: {}, accounts: {}, splits: {} }, fs.existsSync(file(SEED)) ? JSON.parse(fs.readFileSync(file(SEED), 'utf8')) : {});
W.accounts = Object.assign(Object.create(null), W.accounts);
H.world(W.seed);
const holds = C.holds(), heldFlags = new Set(), splitFlags = new Set();
const register = q => { for (const s of q.spots) { if (s.hold && !heldFlags.has(s.hold)) { heldFlags.add(s.hold); delete W.flags[s.hold]; } if (s.split && s.fail) splitFlags.add(s.fail); } };
for (const r of Object.values(H.rooms)) for (const prop of [...r.props || [], ...r.walls || []]) {
  const o = prop[prop.length - 1];
  if (o?.hold) heldFlags.add(o.hold);
  if (o?.split && (o.fail || o.split.fail)) splitFlags.add(o.fail || o.split.fail);
}
for (const k of heldFlags) delete W.flags[k];
function save() { const { room, ...w } = W, f = file(W.seed); fs.writeFileSync(f + '.tmp', JSON.stringify({ ...w, flags: Object.fromEntries(Object.entries(W.flags).filter(([k]) => !heldFlags.has(k))) })); fs.renameSync(f + '.tmp', f); }

const QS = new Map();                                // compiled collision per room, kept while anyone is near it
const okId = id => typeof id === 'string' && id.length < 40 && (Object.hasOwn(H.rooms, id) || /^l(?:[01]|37)~-?\d{1,4},-?\d{1,4}$/.test(id));
const lay = id => { let q = QS.get(id); if (!q) { const r = okId(id) && H.get(id); if (!r) return null; QS.set(id, q = H.layout(r)); register(q); } q.used = W.t; return q; };
const floorOf = id => W.floor[id] || (W.floor[id] = lay(id).floor.map(([i, x, y, n]) => ({ i, n: n || 1, x, y, ...(H.items[i].cap ? { inv: [] } : {}) })));
const stores = id => Object.fromEntries(lay(id).spots.filter(s => s.store && !s.split).map(s => [s.id, W.store[s.id] || (W.store[s.id] = B.fill(s, W.seed))]));

// Old name-only saves are claimable by the first person who sets a PIN for that name.
const legacy = new Map();
for (const name of Object.keys(W.players).sort()) if (!legacy.has(name.toLowerCase())) legacy.set(name.toLowerCase(), name);
const attempts = new Map(), claiming = new Set(), MINUTE = 60000;
let hashing = 0;
const digest = token => crypto.createHash('sha256').update(token).digest('hex');
const pinHash = (pin, salt) => new Promise((resolve, reject) => crypto.scrypt(pin, salt, 32, (e, hash) => e ? reject(e) : resolve(hash)));
const equal = (hash, hex) => crypto.timingSafeEqual(hash, Buffer.from(hex, 'hex'));
const deny = (p, code, why) => { send(p, 'denied', { code, why }); p.sock.end(); };

// ---- players. P holds authenticated connections; W.accounts holds their saves
const P = new Map(), TINTS = 8;
const rideData = p => {
  const r = C.rideState(p.ride);
  if (!r) return {};
  const { s, v, slope, branch, branchAt } = r;
  return { ride: r.ride, s: r2(s), v: r2(v), slope: r2(slope), ...(branch && { branch, branchAt }) };
};
const pub = p => ({ id: p.id, name: p.name, col: p.col, room: p.room || null, ...(p.x === undefined ? {} : { x: r2(p.x), y: r2(p.y), z: r2(p.z) }), dir: p.dir, anim: p.anim, look: p.look, torch: p.torch ? 1 : 0, aim: r2(p.aim || 0), raft: p.raft, seat: p.seat, oar: p.raft && p.paddle && Math.hypot(...p.paddle) > .01 ? 1 : undefined, ...rideData(p), t: W.t });
// Hold fresh accounts' places until their first room message, even if both sign in on the same tick.
const rest = (q, occupied) => {
  const e = q.room.start || Object.values(q.entries)[0], p = N.rest(q, e, !!q.th.risk);
  const free = (x, y) => N.floor(q, x, y) > -90 && !N.hit(q, x, y) && occupied.every(o => Math.hypot(o.x - x, o.y - y) >= 1.2);
  if (free(p.x, p.y)) return p;
  const places = N.around(q, e).filter(([x, y]) => free(x, y) && (q.th.wz === undefined || N.floor(q, x, y) >= q.th.wz - .05) && !q.spots.some(s => s.to && Math.hypot(s.x - x, s.y - y) < 1.5));
  places.sort(([x, y], [a, b]) => Math.hypot(x - p.x, y - p.y) - Math.hypot(a - p.x, b - p.y));
  return places.length ? { x: places[0][0], y: places[0][1], dir: p.dir } : p;
};
const sendPacket = (p, packet) => { const s = p.sock; if (!s || s.destroyed) return; if (s.writableLength > 1 << 20) { s.destroy(); return; } s.write(frame(1, Buffer.from(JSON.stringify(packet)))); };
const send = (p, t, d) => sendPacket(p, [t, d]);
const all = (t, d, but) => { for (const p of P.values()) if (p !== but) send(p, t, d); };
const inRoom = id => [...P.values()].filter(p => p.room === id);
const toRoom = (id, t, d) => { for (const p of inRoom(id)) send(p, t, d); };

// ---- set pieces. Carried coordinates come from this clock, including the position check's baseline.
const rafts = new Map(), activeSplits = new Map();
const raftsOf = q => { if (!q.room.rafts?.length) return []; if (!rafts.has(q.id)) rafts.set(q.id, C.rafts(q)); return rafts.get(q.id); };
const raftState = q => raftsOf(q).map(({ id, x, y, z, a, v }) => ({ id, x, y, z, a, v }));
const splitState = (p, s, round) => {
  const o = round.players.find(o => o.key === p.key);
  send(p, 'split', { room: p.room, id: s.id, done: round.done, canPick: !!o && !round.done && !o.pick, participant: !!o, loot: round.done ? o?.loot || [] : undefined, how: round.done ? o?.how : undefined, n: round.players.length, left: r2(Math.max(0, round.until - W.t)), rev: p.account.rev || 0 });
};
const setFlag = (k, v) => { if ((W.flags[k] || 0) !== v) { if (v) W.flags[k] = v; else delete W.flags[k]; all('flag', { k, v }); } };
const resolve = (id, s, round) => {
  const result = C.resolve(round, s.split, W.t); if (!result) return false;
  if (result === 'fail' && s.fail) W.flags[s.fail] = 1;
  save(); activeSplits.delete(s.id);
  if (result === 'fail' && s.fail) all('flag', { k: s.fail, v: 1 });
  for (const p of inRoom(id)) splitState(p, s, round);
  return true;
};
for (const [id, round] of Object.entries(W.splits)) if (!round.done) {
  const room = id.slice(0, id.lastIndexOf('/')), s = lay(room)?.spots.find(s => s.id === id && s.split);
  if (!s) continue;
  for (const o of round.players) o.pick = 'share';
  round.until = W.t; resolve(room, s, round);
}
const coords = p => ({ x: r2(p.x), y: r2(p.y), z: r2(p.z), dir: p.dir });
const carry = (p, a) => {
  const { x, y, z, heading } = a; Object.assign(p, { x, y, z }); if (heading != null) p.dir = N.dir(Math.cos(heading), Math.sin(heading));
  p.last = { t: W.t, x, y }; p.moved = 1; p.fresh = 0;
};
const grounded = (p, a) => { carry(p, a); p.account.me = Object.assign(p.account.me || {}, coords(p)); };
const carried = p => !!(p.ride || p.raft);
const attachment = (p, at) => send(p, 'carry', { room: p.room, t: W.t, gen: p.carryGen || 0, ...rideData(p), raft: p.raft, seat: p.seat, heading: p.ride?.heading, ...coords(p), ...at });
const changeCarry = p => { p.carryGen = (p.carryGen || 0) + 1; attachment(p, { changed: true }); };
const release = (p, count) => { if (p.holding) send(p, 'holding', { room: p.room, id: null }); C.release(holds, p, W.t, count === 1); C.flags(holds, W.t, setFlag); };
const detach = (p, q) => {
  if (!carried(p)) return;
  const r = p.raft && raftsOf(q).find(r => r.id === p.raft);
  if (r) grounded(p, C.stepOff(q, r, p));
  else if (p.ride) grounded(p, N.walkable(q, p.x, p.y) && Math.abs(p.z - N.floor(q, p.x, p.y)) < .5 ? { ...p, z: N.floor(q, p.x, p.y) } : p.ride.safe);
  delete p.ride; delete p.raft; delete p.seat; delete p.paddle; changeCarry(p);
};
const depart = p => {
  if (!p.room) return; release(p, inRoom(p.room).length); detach(p, lay(p.room));
  for (const { room, s, round } of activeSplits.values()) if (room === p.room && round.players.some(o => o.key === p.key)) {
    C.leaveSplit(round, p.key); if (!resolve(room, s, round)) save();
  }
};
const tickCoop = (id, dt, broadcast) => {
  const q = lay(id), ps = inRoom(id);
  for (const p of ps) if (p.holding && W.t - p.last.t > 3) release(p, ps.length);
  if (q.room.rafts?.length) {
    const rs = raftsOf(q);
    for (const p of ps) if (p.raft && W.t - p.paddleAt > .35) delete p.paddle;
    for (const r of rs) C.paddle(q, r, ps.filter(p => p.raft === r.id), dt, W.flags, rs, W.t);
    for (const p of ps) if (p.raft) carry(p, C.seat(rs.find(r => r.id === p.raft), p.seat));
    if (broadcast) toRoom(id, 'rafts', { room: id, t: W.t, list: raftState(q) });
  }
  C.rides(ps, dt, carry, p => {
    grounded(p, N.walkable(q, p.x, p.y) ? { ...p, z: N.floor(q, p.x, p.y) } : p.ride.safe); delete p.ride; changeCarry(p);
  }, W.flags, W.t, (p, t) => {
    attachment(p, { t });
    all('pos', [{ ...pub(p), t }], p);
  });
  if (broadcast) for (const p of ps) if (carried(p)) attachment(p);
};

const entityVoice = createEntityVoice({
  players: P, brain, now: () => process.uptime(),
  hear(p, e) {
    const list = W.life[p.room]?.list || [];
    if (e.kind === 'quiet') {
      for (const L of Object.values(W.life)) D.hearVoice(L.list, p, e, [], W.t);
    } else if (Number.isFinite(p.x)) {
      D.hearVoice(list, p, e, [...P.values()], W.t);
    }
  },
  forget(p) {
    for (const L of Object.values(W.life)) D.forgetVoice(L.list, p.id);
    D.forgetVoice(chases.map(c => c.b), p.id);
  },
  suggest: (b, plan) => D.suggestVoice(b, plan, W.t),
  present: (b, room) => !b.lost && b.mode !== 'gone' && inRoom(room).length > 0 && W.life[room]?.list.includes(b),
  near: (a, b) => H.voiceRoomsNear(a, b, lay),
  send: (p, t, d) => sendPacket(p, { t, ...d })
});

// ---- entities, run per occupied room with a server-side know()
const lit = (q, pw) => (x, y) => { const m = q.lm || (q.lm = new Map()), a = Math.floor(x * 2), b = Math.floor(y * 2), k = b * 999 + a; let v = m.get(k); if (!v) m.set(k, v = N.reach(q, (a + .5) / 2, (b + .5) / 2, Math.max(N.floor(q, x, y), -1) + .3)); return N.bright(v, pw); };
const know = (id, p) => {
  const q = lay(id), t = W.t, k = blackout(id, q.th, t, W.seed), dark = k && t > k.s && t < k.e, pw = q.lights.map(l => l.flag && !W.flags[l.flag] ? 0 : dark && (l.kind === 'panel' || l.kind === 'strip') ? 0 : 1);
  return { W, q, t, lit: lit(q, pw), rand: H.rng(H.str(id) ^ W.seed ^ Math.floor(t * 10)), out: k && t > k.s + 6 && t < k.e - 4 ? k.s : 0,
    me: { x: p.x, y: p.y, aim: p.aim || 0, moving: !!p.moving, run: !!p.run, slow: !!p.slow, torch: !!p.torch, safe: !!p.safe, gone: !!p.gone || t - (p.caught ?? -99) < 8 } };
};
const ids = id => { for (const b of (W.life[id] || { list: [] }).list) if (!b.id) b.id = W.nid++; };
const wander = (id, b) => {                          // as in game.js: half the time it carries your suit into the next room
  const next = lay(id).spots.filter(s => s.to && okId(s.to) && H.get(s.to) && H.get(s.to).level in D.KINDS.stealer.levels).map(s => s.to); if (!next.length || Math.random() < .5) return;
  const to = next[Math.floor(Math.random() * next.length)], L = W.life[id].list; L.splice(L.indexOf(b), 1); b.lost = 1; (W.life[to] || (W.life[to] = { t: W.t - 999, n: -1, list: [] })).list.push(b);
};
const heard = (id, p) => ({
  turned() { send(p, 'heard', { k: 'turned' }); },
  shed(b, ps) { entityVoice.shed(b); const f = floorOf(id); for (const q of ps || []) f.push({ ...q, x: r2(b.x + (Math.random() - .5) * .7), y: r2(b.y + (Math.random() - .5) * .7) }); toRoom(id, 'items', { room: id, key: 'floor', list: f }); },
  reached(b) {
    if (W.t - (p.caught ?? -99) < 8) return; p.caught = W.t; p.caughtBy = b.id; depart(p);
    if (b.k === 'smiler') Object.assign(b, { mode: 'gone', heat: 0, until: W.t + 90 });
    else { entityVoice.wear(b, p); Object.assign(b, { wears: p.look || 'hazmat', has: [...(b.has || [])], off: W.t + D.KINDS.stealer.worn, hun: .05, mode: 'stand', until: W.t + 6 }); wander(id, b); }
    send(p, 'caught', { id: b.id, k: b.k, ...(p.coopRoom ? { at: coords(p) } : {}) }); log(`${p.name} was caught by ${b.k} in ${id}`);
  }
});
function tickRoom(id, dt) {
  const L = W.life[id], ps = inRoom(id).filter(p => p.x !== undefined); if (!L || !ps.length) return;
  const context = know(id, ps[0]);
  if (!D.off) for (const b of L.list) entityVoice.tick(b, id, {
    alone: ps.length === 1 ? ps[0].name : undefined, lit: context.lit(b.x, b.y) > .2
  });
  if (ps.length === 1) { W.room = id; D.tick(dt, context, heard(id, ps[0])); ids(id); return; }
  // beings.js thinks about one player. With several, each entity thinks about whoever is nearest
  const groups = new Map(ps.map(p => [p, []])); for (const b of L.list) { let best = ps[0], bd = 1e9; for (const p of ps) { const d = Math.hypot(p.x - b.x, p.y - b.y) + (p.gone ? 99 : 0); if (d < bd) { bd = d; best = p; } } const target = D.voiceTarget(b, W.t), preferred = ps.find(p => p.id === target && !p.gone && Math.hypot(p.x - b.x, p.y - b.y) < 11); groups.get(preferred || best).push(b); }
  const out = []; W.room = id;
  for (const [p, list] of groups) { const tmp = { t: L.t, n: L.n, out: L.out, list }; W.life[id] = tmp; D.tick(dt, know(id, p), heard(id, p)); L.out = tmp.out; L.t = tmp.t; out.push(...tmp.list); }
  L.list = out; W.life[id] = L; ids(id);
}
const lifeOf = id => ({ room: id, t: r2(W.t), list: (W.life[id] || { list: [] }).list.map(b => ({ id: b.id, k: b.k, n: b.n, x: r2(b.x), y: r2(b.y), z: r2(b.z ?? 0), dir: b.dir, mode: b.mode, ...(b.a !== undefined ? { a: r2(b.a) } : {}), ...(b.held ? { held: r2(b.held) } : {}), ...(b.wears ? { wears: b.wears } : {}) })) });
const chases = [];                                   // a Skin-Stealer close behind you comes through the door a moment later

// ---- checking what clients send
const pile = (p, deep, floor) => {                   // a clean copy of a pile, or null
  if (!p || typeof p !== 'object') return null; const it = typeof p.i === 'string' && Object.hasOwn(H.items, p.i) && H.items[p.i], n = p.n; if (!it || !Number.isInteger(n) || n < 1 || n > (it.cap ? 1 : it.stack)) return null;
  const q = { i: p.i, n }; if (floor) { if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return null; q.x = r2(p.x); q.y = r2(p.y); }
  if (it.cap) { if (deep > 1 || !Array.isArray(p.inv)) return null; q.inv = []; for (const c of p.inv) { const k = pile(c, deep + 1); if (!k) return null; q.inv.push(k); } if (B.sum(q.inv) > it.cap + 1e-6) return null; } return q;
};
const piles = (l, deep, floor) => { if (!Array.isArray(l) || l.length > 200) return null; const o = l.map(p => pile(p, deep, floor)); return o.every(Boolean) ? o : null; };
const sig = p => JSON.stringify([p.i, p.n, p.x ?? null, p.y ?? null, p.inv ? p.inv.map(q => [q.i, q.n]) : null]);   // same as net.js
const cleanMe = m => { if (!m || typeof m !== 'object') return null; const inv = piles(m.inv, 1), pack = m.pack ? pile(m.pack, 0) : null; if (!inv || m.pack && (!pack || !H.items[pack.i].wear)) return null; return { x: +m.x || 0, y: +m.y || 0, z: +m.z || 0, dir: m.dir & 7, inv, pack, lamp: Math.max(0, +m.lamp || 0), on: m.on ? 1 : 0 }; };

const on = {
  async hello(p, d) {
    if (p.name || p.auth || p.sock.destroyed || p.sock.writableEnded) return;
    const name = typeof d?.name === 'string' ? d.name.trim() : '', token = d?.token;
    let key = name.toLowerCase(), rec = W.accounts[key], issued;
    if (token) {
      if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return deny(p, 'token', 'Sign in with your PIN');
      const hash = digest(token);
      if (!key) { key = Object.keys(W.accounts).find(k => W.accounts[k].token === hash); rec = W.accounts[key]; }
      if (!rec || rec.token !== hash) return deny(p, 'token', 'Sign in with your PIN');
      issued = token;
    } else {
      if (!/^[a-zA-Z0-9 _-]{2,16}$/.test(name)) return deny(p, 'name', 'Use 2–16 letters, digits, spaces, underscores or hyphens');
      if (d.pin == null) return deny(p, 'pin', 'Enter your PIN');
      if (typeof d.pin !== 'string' || !/^\d{4,8}$/.test(d.pin)) return deny(p, 'pin', 'Use 4–8 digits for your PIN');
      const now = Date.now(), rateKey = p.ip + '|' + key;
      for (const [k, window] of attempts) if (window.until <= now) attempts.delete(k);
      const window = attempts.get(rateKey) || { n: 0, until: now + MINUTE };
      if (window.n >= 5) return deny(p, 'rate', 'Too many PIN attempts. Try again in a minute');
      if (claiming.has(key) || hashing >= 4 || attempts.size >= 10000 && !attempts.has(rateKey)) return deny(p, 'busy', 'Sign-in is busy. Try again shortly');
      window.n++; attempts.set(rateKey, window);
      p.auth = true; claiming.add(key); hashing++;
      try {
        const salt = rec?.salt || crypto.randomBytes(16).toString('hex'), hash = await pinHash(d.pin, salt);
        if (p.sock.destroyed || p.sock.writableEnded) return;
        if (rec && !equal(hash, rec.pin)) return deny(p, 'pin', 'Wrong PIN');
        const old = legacy.get(key), prev = old && W.players[old];
        if (!rec) rec = { ...prev, name, salt, pin: hash.toString('hex'), seen: { ...(prev && W.seen) } };
        issued = crypto.randomBytes(32).toString('hex');
      } catch (e) { console.error('sign-in', e); return deny(p, 'busy', 'Could not sign in. Try again shortly'); }
      finally { p.auth = false; claiming.delete(key); hashing--; }
    }
    const prior = [...P.values()].find(o => o.key === key);
    if (!prior && P.size >= MAX) { send(p, 'full', { max: MAX }); p.sock.end(); return; }
    if (prior) { depart(prior); send(prior, 'bye', { why: 'You joined from somewhere else' }); prior.sock.end(); P.delete(prior.id); entityVoice.leave(prior); prior.name = null; all('leave', { id: prior.id }); }
    const used = new Set([...P.values()].map(o => o.col));
    p.col = rec.col !== undefined && !used.has(rec.col) ? rec.col : [...Array(TINTS).keys()].find(c => !used.has(c));
    p.name = rec.name; p.key = key; p.account = rec; rec.col = p.col;
    if (!token) {
      rec.token = digest(issued); W.accounts[key] = rec;
      const old = legacy.get(key); if (old) { delete W.players[old]; legacy.delete(key); }
      save();
    }
    if (!rec.room || !rec.me) {
      const start = process.env.HUM_START, room = rec.room && lay(rec.room) ? rec.room : start && lay(start) ? start : H.order[0];      // HUM_START: where new players wake, for trying a level
      const occupied = [...P.values()].map(o => o.room === room ? o : o.rest?.room === room ? o.rest : null).filter(o => o && o.x !== undefined);
      p.rest = { ...rest(lay(room), occupied), room };
    }
    if (rec.room && rec.me) {
      const q = lay(rec.room), at = q && C.relocate(q, rec.me);
      if (at) Object.assign(rec.me, at);
    }
    send(p, 'welcome', { rest: p.rest, id: p.id, name: p.name, token: issued, col: p.col, seed: W.seed, t: r2(W.t), flags: W.flags, rev: rec.rev || 0, seen: rec.seen, you: rec.room ? { room: rec.room, me: rec.me, read: rec.read || {} } : null, players: [...P.values()].map(pub) });
    P.set(p.id, p); entityVoice.join(p); all('join', pub(p), p); log(`${p.name} joined (${P.size} here)`);
  },
  room(p, d) {
    const id = d && d.id, q = id && lay(id); if (!q) return send(p, 'err', { why: 'no such room', id });
    const old = p.room, initial = d;
    const coopRoom = q.room.rafts?.length || q.spots.some(s => s.hold || s.ride || s.split);
    if (old === id && coopRoom) return;
    if (old && old !== id) depart(p);
    const saved = p.account.room === id && p.account.me;
    const repaired = saved && (C.relocate(q, saved) || C.relocate(q, d) && { x: saved.x, y: saved.y, z: saved.z });
    if (repaired) { Object.assign(saved, repaired); d = { ...d, ...repaired }; }
    if (coopRoom) {
      const entries = [q.room.start, ...Object.values(q.entries), p.account.room === id && p.account.me].filter(Boolean);
      const at = entries.find(e => C.near(e, d) <= 2 && N.walkLine(q, e, d));
      if (!at) d = { ...d, ...rest(q, inRoom(id)) };
      d = { ...d, z: N.floor(q, d.x, d.y) };
    }
    if (old && old !== id && p.x !== undefined && W.life[old]) { W.room = old; const r = D.leave(know(old, p), id); if (r) chases.push({ ...r, pid: p.id }); }
    const empty = !inRoom(id).length; p.room = id; p.rest = null; p.fresh = coopRoom ? 0 : 1; p.coopRoom = !!coopRoom; p.gone = 0; Object.assign(p, pos(d, p)); if (coopRoom) { p.ex = p.x; p.ey = p.y; } p.last = { t: W.t, x: p.x, y: p.y }; W.seen[id] = 1; p.account.room = id; p.account.seen[id] = 1;
    if (p.x !== undefined) p.account.me = Object.assign(p.account.me || {}, { x: r2(p.x), y: r2(p.y), z: r2(p.z), dir: p.dir }); p.moved = 1;
    C.relocateFloor(q, floorOf(id)); const st = stores(id);
    if ((coopRoom || repaired) && (initial.x !== p.x || initial.y !== p.y)) send(p, 'fix', { room: id, ...coords(p) });
    p.wake = empty; if (empty && p.x !== undefined) wake(p);
    send(p, 'here', { room: id, floor: W.floor[id], stores: st, life: lifeOf(id), carryGen: p.carryGen || 0 });
    if (q.room.rafts?.length) send(p, 'rafts', { room: id, t: W.t, list: raftState(q) });
  },
  pos(p, d) {
    if (!d || d.room !== p.room || !p.room) return; const q = lay(p.room), n = pos(d, p); if (n.x === undefined) return;
    if (carried(p) || (d.gen ?? 0) !== (p.carryGen || 0)) return;
    const dt = W.t - p.last.t, far = Math.hypot(n.x - p.last.x, n.y - p.last.y);
    const currents = q.room.flows?.length;
    const flow = currents ? Math.max(...[p, n, { x: (p.x + n.x) / 2, y: (p.y + n.y) / 2 }].map(a => Math.hypot(...C.current(q, a.x, a.y, W.flags, W.t)))) : 0;
    const speed = 7.5 + flow;
    if (p.coopRoom && dt < .07) return;
    if (p.coopRoom && (!N.stepped(q, p, n) || far > speed * Math.min(dt, 1.25) + .5)) return send(p, 'fix', { room: p.room, ...coords(p) });
    if (!(n.x >= 0 && n.y >= 0 && n.x <= q.w && n.y <= q.h) || far > speed * Math.max(dt, .1) + 1.5 && !p.fresh) return send(p, 'fix', { room: p.room, x: p.last.x, y: p.last.y });
    if (p.holding && (n.moving || n.gone || Math.hypot(n.x - p.anchor[0], n.y - p.anchor[1]) > .04)) release(p, inRoom(p.room).length);
    if (p.fresh) { p.ex = n.x; p.ey = n.y; } p.fresh = 0; Object.assign(p, n); if (p.wake) wake(p); p.last = { t: W.t, x: p.x, y: p.y }; p.moved = 1;
    const rec = p.account; rec.me = Object.assign(rec.me || {}, { x: r2(p.x), y: r2(p.y), z: r2(p.z), dir: p.dir });
  },
  items(p, d) {
    if (!d || d.room !== p.room) return; const id = d.room, spot = d.key !== 'floor' && lay(id).spots.find(s => s.id === d.key && s.store && !s.split), list = d.key === 'floor' ? floorOf(id) : spot ? stores(id)[spot.id] : null; if (!list) return;
    const fl = d.key === 'floor', gone = piles(d.gone, 0, fl), add = piles(d.add, 0, fl), nope = () => send(p, 'nope', { room: id, key: d.key, list, seq: d.seq, gone: d.gone, add: d.add });
    if (!gone || !add) return nope(); const next = list.map(q => ({ ...q })), q = lay(id);
    for (const g of gone) { const k = next.findIndex(o => sig(o) === sig(g)); if (k < 0) return nope(); B.take(next, k, g.n); }
    for (const a of add) { if (fl && !(a.x >= 0 && a.y >= 0 && a.x <= q.w && a.y <= q.h)) return nope(); next.push(a); }
    if (spot && B.sum(next) > spot.store.cap + 1e-6) return nope();
    list.length = 0; list.push(...next); toRoom(id, 'items', { room: id, key: d.key, list, by: p.id, seq: d.seq });
  },
  coop(p, d) {
    if (!d || typeof d !== 'object' || Array.isArray(d) || d.room !== p.room || !p.room || p.x === undefined) return;
    const action = d.action, claimNo = () => send(p, 'claim', { room: p.room, id: d.id, got: 0, rev: p.account.rev || 0 });
    if (!['release', 'paddle', 'off', 'board', 'hold', 'ride', 'open', 'pick', 'claim'].includes(action)) return;
    const rates = p.coopRate || (p.coopRate = new Map()), rate = action === 'paddle' ? .06 : .13;
    if (W.t - (rates.get(action) ?? -1) < rate) {
      if (action === 'claim' && typeof d.id === 'string' && d.id.length <= 80 && W.t - (p.claimNoAt ?? -1) >= .1) { p.claimNoAt = W.t; claimNo(); }
      return;
    } rates.set(action, W.t);
    const q = lay(p.room), ps = inRoom(p.room);
    if (action === 'release') { release(p, ps.length); return; }
    if (action === 'off') { if (p.raft) detach(p, q); return; }
    if (action === 'paddle') {
      if (p.raft && Number.isFinite(d.x) && Number.isFinite(d.y) && Math.hypot(d.x, d.y) <= 1.001) { p.paddle = [d.x, d.y]; p.paddleAt = W.t; } return;
    }
    if (typeof d.id !== 'string' || d.id.length > 80) return;
    if (p.gone || W.t - (p.caught ?? -99) < 2 || carried(p)) { if (action === 'claim') claimNo(); return; }
    if (action === 'board') {
      const r = raftsOf(q).find(r => r.id === d.id);
      if (r && C.board(q, r, p, ps)) { release(p, ps.length); carry(p, C.seat(r, p.seat)); changeCarry(p); } return;
    }
    const s = q.spots.find(s => s.id === d.id);
    if (!s || C.near(s, p) >= s.r + .45 || !N.walkable(q, p.x, p.y) || !N.clear(q, p.x, p.y, s.x, s.y) || Math.abs(p.z - N.floor(q, p.x, p.y)) > .65 || s.need && !W.flags[s.need]) {
      if (action === 'claim') claimNo();
      return;
    }
    if (action === 'hold' && s.hold) { release(p, ps.length); C.press(holds, s, p); C.flags(holds, W.t, setFlag); send(p, 'holding', { room: p.room, id: s.id }); }
    if (action === 'ride' && s.ride && (!s.down || Math.abs(s.ride[0][2] - p.z) <= 1)) {
      const r = C.ride(q, s, p); if (r) { release(p, ps.length); r.safe = coords(p); p.ride = r; changeCarry(p); }
    }
    if (!s.split) { if (action === 'claim') claimNo(); return; }
    let round = W.splits[s.id];
    if (round && !round.done && W.t >= round.until) resolve(p.room, s, round);
    if (action === 'open') {
      round = W.splits[s.id] = C.openSplit(round, p.key, W.t, ps.length, s.split);
      if (!round.done) activeSplits.set(s.id, { room: p.room, s, round });
      if (!resolve(p.room, s, round)) { save(); for (const o of ps) if (round.players.some(q => q.key === o.key)) splitState(o, s, round); } return;
    }
    const slot = round?.players.find(o => o.key === p.key);
    if (action === 'pick' && slot && !round.done && !slot.pick && ['share', 'take'].includes(d.pick)) {
      slot.pick = d.pick; if (!resolve(p.room, s, round)) { save(); splitState(p, s, round); }
    }
    if (action === 'claim') {
      const rec = p.account; rec.me.inv ||= []; let got = 0;
      if (slot && round.done && (d.rev ?? 0) === (rec.rev || 0) && Number.isInteger(d.slot) && d.slot >= -1 && Number.isInteger(d.n) && d.n > 0 && d.n <= 200 && (d.slot >= 0 || d.dest === 'auto') && ['wear', 'pack', 'pockets', 'auto'].includes(d.dest)) {
        got = C.claim(slot.loot, rec.me, d.slot, d.n, d.dest);
        if (got) { rec.rev = (rec.rev || 0) + 1; save(); }
      }
      send(p, 'claim', { room: p.room, id: s.id, loot: slot?.loot || [], got, rev: rec.rev || 0, inv: rec.me.inv, pack: rec.me.pack });
    }
  },
  flag(p, d) { const k = d && typeof d.k === 'string' && d.k.length <= 80 && d.k; if (!k || heldFlags.has(k) || splitFlags.has(k) || ['__proto__', 'constructor', 'prototype'].includes(k)) return; const v = d.v === undefined ? 1 : d.v === 0 || d.v === false ? 0 : d.v === true ? 1 : +d.v || 0; W.flags[k] = v; all('flag', { k, v }); },
  me(p, d) { const m = cleanMe(d && d.me); if (!m) return; const rec = p.account; if ((d.rev ?? 0) !== (rec.rev || 0)) return; if (carried(p)) Object.assign(m, coords({ ...p, ...(p.ride?.safe || rec.me) })); else if (p.coopRoom) Object.assign(m, coords(p)); rec.me = m; if (d.read && typeof d.read === 'object') rec.read = Object.fromEntries(Object.keys(d.read).slice(0, 2000).map(k => [k.slice(0, 80), 1])); },
  being(p, d) {                                      // what the Skin-Stealer took off you, which only your browser knew
    if (!d || p.caughtBy !== d.id || W.t - p.caught > 15) return; const has = piles(d.has, 0); if (!has) return;
    for (const L of Object.values(W.life)) { const b = L.list.find(b => b.id === d.id); if (b && b.wears) { b.has = [...(b.has || []), ...has]; p.caughtBy = null; return; } }
  },
  chat(p, d) { const text = String(d && d.text || '').slice(0, 200).trim(); if (text) all('chat', { id: p.id, name: p.name, text }); },
  'voice-opt'(p, d) { if (typeof d?.on === 'boolean') entityVoice.opt(p, d.on); },
  voice(p, d) {
    const o = d && P.get(d.to);
    if (o && o !== p && H.voiceRoomsNear(p.room, o.room, lay) && JSON.stringify(d).length < 65536) {
      send(o, 'voice', { from: p.id, data: d.data });
    }
  }
};
const wake = p => { p.wake = 0; W.room = p.room; D.enter(know(p.room, p)); ids(p.room); };   // the first one in a room decides who else is there
const pos = (d, p) => { const o = {}; if (Number.isFinite(d.x) && Number.isFinite(d.y)) { o.x = +d.x; o.y = +d.y; o.z = Number.isFinite(d.z) ? +d.z : 0; }
  if (d.dir !== undefined) o.dir = d.dir & 7; for (const k of ['aim']) if (Number.isFinite(d[k])) o[k] = d[k]; for (const k of ['moving', 'run', 'slow', 'torch', 'safe', 'gone']) if (k in d) o[k] = !!d[k];
  if (Array.isArray(d.anim)) o.anim = [String(d.anim[0]).slice(0, 8), d.anim[1] | 0]; if (d.look === 'hazmat' || d.look === 'hazmat_pack') o.look = d.look; return o; };

// ---- the clock: entities at 20 Hz, players' positions out at 10 Hz, entities out at 5 Hz, the world to disk every 30 s
let last = Date.now(), n = 0, since = 0;
setInterval(() => {
  const now = Date.now(), dt = Math.min(.1, (now - last) / 1000); last = now; W.t += dt; n++;
  if (n % 4 === 0) entityVoice.advance();
  C.flags(holds, W.t, setFlag);
  for (const { room, s, round } of activeSplits.values()) if (W.t >= round.until) resolve(room, s, round);
  if (P.size) for (const id of new Set([...P.values()].map(p => p.room).filter(Boolean))) { tickCoop(id, dt, n % 2 === 0); tickRoom(id, dt); }
  for (let k = chases.length - 1; k >= 0; k--) { const c = chases[k]; if (W.t < c.at) continue; chases.splice(k, 1); const p = P.get(c.pid);
    if (p && p.room === c.to && p.ex !== undefined) { W.room = c.to; const q = lay(c.to); D.add(know(c.to, p), 'stealer', [p.ex, p.ey], { ...c.b, x: p.ex, y: p.ey, z: N.floor(q, p.ex, p.ey), mode: 'hunt', saw: W.t, last: [p.x, p.y], a: 0 }); toRoom(c.to, 'heard', { k: 'door' }); }
    else (W.life[c.to] || (W.life[c.to] = { t: W.t - 999, n: -1, list: [] })).list.push(Object.assign(c.b, { lost: 1 })); }
  if (n % 2 === 0) { const l = [...P.values()].filter(p => p.moved && p.name).map(p => (p.moved = 0, pub(p))); if (l.length) for (const p of P.values()) { const o = l.filter(q => q.id !== p.id); if (o.length) send(p, 'pos', o); } }
  if (n % 4 === 0) for (const id of new Set([...P.values()].map(p => p.room).filter(Boolean))) toRoom(id, 'life', lifeOf(id));
  if ((since += dt) > SAVE_EVERY) { since = 0; save(); for (const [id, q] of QS) if (W.t - q.used > 600) QS.delete(id); }
}, 50);
let done = false; const quit = () => { if (done) return; done = true; entityVoice.end(); try { save(); log('world saved'); } catch (e) { console.error(e); } process.exit(0); };
process.on('SIGINT', quit); process.on('SIGTERM', quit); process.on('exit', () => { if (!done) try { save(); } catch (e) { } });

// ---- WebSocket, RFC 6455, just enough: text and binary frames, fragments, ping, close
const frame = (op, buf) => { const n = buf.length, h = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10); h[0] = 0x80 | op; if (n < 126) h[1] = n; else if (n < 65536) { h[1] = 126; h.writeUInt16BE(n, 2); } else { h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } return Buffer.concat([h, buf]); };
function socket(sock, got, gone, limit = 1 << 20, head) {
  let acc = Buffer.alloc(0), parts = [], size = 0, kind = 0;
  const data = d => {
    acc = Buffer.concat([acc, d]);
    while (acc.length >= 2) {
      const fin = acc[0] & 0x80, op = acc[0] & 15, mk = acc[1] & 0x80; let n = acc[1] & 127, o = 2;
      if (n === 126) { if (acc.length < 4) return; n = acc.readUInt16BE(2); o = 4; } else if (n === 127) { if (acc.length < 10) return; n = Number(acc.readBigUInt64BE(2)); o = 10; }
      if (!mk || n > limit) return sock.destroy(); if (acc.length < o + 4 + n) return;
      const m = acc.subarray(o, o + 4), p = Buffer.from(acc.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= m[i & 3]; acc = acc.subarray(o + 4 + n);
      if (op === 8) { sock.end(frame(8, p.subarray(0, 2))); return; } if (op === 9) { sock.write(frame(10, p)); continue; } if (op === 10) continue;
      if (op === 1 || op === 2) {
        if (kind) return sock.destroy();
        kind = op;
      } else if (op !== 0 || !kind) return sock.destroy();
      parts.push(p); size += n;
      if (size > (kind === 2 ? 3205 : limit)) return sock.destroy();
      if (fin) {
        const buf = Buffer.concat(parts, size), binary = kind === 2;
        parts = []; size = kind = 0;
        got(binary ? buf : buf.toString());
        if (sock.destroyed) return;
      }
    }
  };
  sock.on('data', data); sock.on('close', gone); sock.on('error', () => sock.destroy());
  if (head?.length) data(head);
}

// ---- HTTP: the game files and /status
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.wav': 'audio/wav', '.md': 'text/plain; charset=utf-8', '.ico': 'image/x-icon' };
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'), p = decodeURIComponent(u.pathname);
  if (p === '/' || p === '/join') { res.writeHead(302, { location: '/index.html' + u.search }); return res.end(); }
  if (p === '/status') { res.writeHead(200, { 'content-type': MIME['.json'] }); return res.end(JSON.stringify({ seed: W.seed, t: r2(W.t), brain: brain.connected, players: [...P.values()].filter(o => o.name).map(pub) })); }
  const f = path.normalize(path.join(ROOT, p)); if (path.dirname(f) === DATA && /^world-\d+\.json(?:\.tmp)?$/.test(path.basename(f)) || !f.startsWith(ROOT + path.sep) || /[\\/]\.|[\\/]server[\\/]/.test(f.slice(ROOT.length))) { res.writeHead(404); return res.end(); }
  fs.stat(f, (e, st) => {
    if (e || !st.isFile()) { res.writeHead(404); return res.end('not found'); }
    const h = { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache', 'accept-ranges': 'bytes' }, rg = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (rg) { const a = rg[1] ? +rg[1] : st.size - +rg[2], b = rg[1] && rg[2] ? Math.min(+rg[2], st.size - 1) : st.size - 1; if (a > b || a < 0) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }); return res.end(); } res.writeHead(206, { ...h, 'content-range': `bytes ${a}-${b}/${st.size}`, 'content-length': b - a + 1 }); return fs.createReadStream(f, { start: a, end: b }).pipe(res); }
    res.writeHead(200, { ...h, 'content-length': st.size }); fs.createReadStream(f).pipe(res);
  });
});
let sid = 0;
srv.on('upgrade', (req, sock, head) => {
  const pth = new URL(req.url, 'http://x').pathname, key = req.headers['sec-websocket-key'];
  if (!key || (pth !== '/ws' && (pth !== '/brain' || !brain.enabled))) return sock.destroy();
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  sock.setNoDelay(true);
  if (pth === '/brain') return socket(sock, brain.attach(sock, m => sock.write(frame(1, Buffer.from(JSON.stringify(m))))), () => {}, Brain.LIMIT, head);
  const p = { id: ++sid, sock, ip: process.env.FLY_APP_NAME ? req.headers['fly-client-ip'] || sock.remoteAddress : sock.remoteAddress };
  const deadline = setTimeout(() => { if (!p.name) sock.destroy(); }, 10000);
  socket(sock, s => {
    if (Buffer.isBuffer(s)) {
      Promise.resolve().then(() => { if (P.get(p.id) === p && !sock.destroyed) entityVoice.frame(p, s); })
        .catch(e => { console.error('voice frame', e); sock.destroy(); });
      return;
    }
    let m;
    try { m = JSON.parse(s); } catch { return; }
    if (m?.t === 'voice-opt') m = [m.t, m];
    if (!Array.isArray(m) || !Object.hasOwn(on, m[0]) || (m[0] === 'coop' && s.length > 512) || (m[0] !== 'hello' && !p.name)) return;
    Promise.resolve().then(() => { if (!sock.destroyed && (m[0] === 'hello' || P.get(p.id) === p)) return on[m[0]](p, m[1]); })
      .catch(e => { console.error(m[0], e); sock.destroy(); });
  },
    () => { clearTimeout(deadline); if (!P.has(p.id) || P.get(p.id) !== p) return; depart(p); P.delete(p.id); entityVoice.leave(p); if (p.name) { all('leave', { id: p.id }); log(`${p.name} left (${P.size} here)`); try { save(); } catch (e) { console.error(e); } } }, undefined, head);
});
srv.listen(PORT, () => {
  const ips = Object.values(require('os').networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => a.address);
  log(`world ${W.seed}, ${Object.keys(W.players).length} legacy saves, ${Object.keys(W.accounts).length} accounts. Open http://${ips[0] || 'localhost'}:${srv.address().port}/ on the same network`);
  if (process.send) process.send({ port: srv.address().port });
});
