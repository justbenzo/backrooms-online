// Playing with friends: the browser side of hum/server/server.js. Loaded only by a <script> tag; does nothing until HUM.net.connect().
// The server owns the world (flags, floors, containers, entities, the clock); this browser owns its own walking and pockets.
// Game code mutates W.floor / W.store as always and calls onFloorChange; this file sends the difference and puts things right if someone was quicker.
// No DOM beyond WebSocket, so Node can run it in a test.
(function (g) {
  const H = g.HUM, B = H.bag, W = () => H.state, NT = H.net = { live: false, used: false, id: 0, col: 0, room: null };   // used: this page has joined a server, so it must never write the single-player save
  let outfit = {}, owned = [], lastMe;
  H.outfit = {
    mine: () => ({ ...outfit }),
    set: outfit => { if (NT.live) NT.sendObject({ t: 'outfit', outfit }); },
    owned: () => [...owned]
  };
  // per-player suit colours, multiplied into the yellow of the hazmat sheet. 0 is the suit as drawn
  NT.TINT = [null, [1.0, .42, .36], [.42, .78, 1.0], [.50, 1.0, .46], [.92, .52, 1.0], [1.0, .66, .30], [.95, .95, .95], [.40, .50, 1.0]];
  NT.nameColour = col => `rgb(${[247, 233, 196].map((c, i) => Math.round(c * (.65 + .35 * (NT.TINT[col]?.[i] ?? 1)))).join(',')})`;
  const now = () => (g.performance || Date).now() / 1000, clone = v => JSON.parse(JSON.stringify(v)), r2 = v => Math.round(v * 100) / 100;
  let ws = null, seq = 0, sentAt = 0, sent = '', beat = 0, revision = 0, gen = 0, paddleAt = 0, claimAt = -1, clockAt = 0, offset = Infinity; const raftSamples = new Map(), rideSamples = []; let attachment, claim; const ev = {}, base = {}, pend = {}, peers = new Map();
  const emit = (t, d) => (ev[t] || []).forEach(f => f(d));
  NT.on = (t, f) => { (ev[t] || (ev[t] = [])).push(f); return NT; };
  NT.send = (t, d) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify([t, d])); };
  NT.sendObject = packet => { if (ws?.readyState === 1) ws.send(JSON.stringify(packet)); };
  NT.sendBinary = packet => { if (NT.live && ws?.readyState === 1 && ws.bufferedAmount < 32050) ws.send(packet); };
  NT.connect = (url, credentials, code) => {
    NT.close();
    if (code || H.TEST) {
      url = new URL(url, g.location?.href);
      if (code) url.searchParams.set('s', code);
      if (H.TEST) url.searchParams.set('test', '');
    }
    lastMe = null; outfit = {}; owned = [];
    const sock = ws = new g.WebSocket(url);
    sock.onopen = () => { if (ws === sock) NT.send('hello', credentials); };
    sock.onerror = () => { if (ws === sock) emit('error'); };
    sock.onmessage = e => { if (ws !== sock) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } const [t, d] = Array.isArray(m) ? m : ['ent-say', 'ach', 'outfit'].includes(m?.t) ? [m.t, m] : []; if (!t) return; if (t === 'welcome') NT.code = code; if (got[t]) got[t](d); emit(t, d); };
    sock.onclose = () => { if (ws !== sock) return; ws = null; NT.live = false; NT.code = null; peers.clear(); resetCoop(); emit('close'); }; return NT;
  };
  NT.close = () => { const sock = ws; ws = null; NT.live = false; peers.clear(); resetCoop(); NT.code = null; if (sock) { H.voice?.stop(); H.entityVoice?.stop(); sock.close(); } };
  NT.chat = text => NT.send('chat', { text });
  NT.restart = () => {
    if (!NT.live || ws?.readyState !== 1) return false;
    NT.send('restart', {});
    return true;
  };
  NT.save = () => { if (NT.live) NT.send('me', { me: W().me, read: W().read, rev: revision }); };   // call instead of writing localStorage

  const resetCoop = () => { attachment = claim = null; offset = Infinity; raftSamples.clear(); rideSamples.length = 0; if (H.coop) Object.assign(H.coop.state, { carry: null, holding: null, rafts: [], claim: false }); };
  NT.coop = (action, d) => {
    if (!NT.live) return;
    if (action === 'paddle') { const t = now(); if (t - paddleAt < .1) return; paddleAt = t; }
    NT.send('coop', { ...d, action, room: NT.room });
  };
  NT.claim = (id, slot, n, dest) => {
    const t = now(); if (claim || !NT.live || t - claimAt < .17 || Object.values(pend).some(Boolean)) return;
    claimAt = t; NT.save(); claim = { room: NT.room, id }; H.coop.state.claim = true;
    NT.coop('claim', { id, slot, n, dest, rev: revision });
  };

  // ---- other players, drawn .12 s behind so there are always two points to go between
  const LAG = .12, ELAG = .22;
  const at = (s, t) => { if (!s.length) return null; if (t <= s[0][0]) return s[0]; for (let k = s.length - 1; k > 0; k--) if (t >= s[k - 1][0]) { const a = s[k - 1], b = s[k], u = Math.min(1, (t - a[0]) / Math.max(1e-3, b[0] - a[0])); return [t, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u, a[3] + (b[3] - a[3]) * u]; } return s[s.length - 1]; };
  const ride = d => d.ride ? { ride: d.ride, s: d.s, v: d.v, slope: d.slope, branch: d.branch ?? null, branchAt: d.branchAt ?? null } : null;
  const peer = d => {
    let p = peers.get(d.id); if (!p) peers.set(d.id, p = { id: d.id, s: [], step: 0 }); if (p.room !== d.room) { p.s = []; p.rideS = null; p.rideEnd = null; p.ride = p.carry = null; p.x = undefined; p.sure = 0; }
    Object.assign(p, { name: d.name ?? p.name, col: d.col ?? p.col, room: d.room, outfit: d.outfit || p.outfit || {}, dir: d.dir ?? p.dir, look: d.look || p.look || 'hazmat', torch: d.torch, aim: d.aim, raft: d.raft, seat: d.seat, busy: d.raft ? !!d.oar : undefined, net: d.anim || p.net || ['idle', 0] }); p.tint = NT.TINT[p.col] || null; p.anim ??= p.net;
    if (d.x !== undefined && Number.isFinite(d.t) && (d.ride || p.ride)) {
      clock(d.t); p.rideS ||= []; remember(p.rideS, d); p.rideEnd = d.ride ? null : d.t;
    }
    if (d.ride && !p.ride) p.carry = ride(d);
    else if (!p.rideS) p.carry = null;
    p.ride = d.ride;
    if (d.x !== undefined) { p.s.push([now(), d.x, d.y, d.z || 0]); if (p.s.length > 6) p.s.shift(); if (p.x === undefined) Object.assign(p, { x: d.x, y: d.y, z: d.z || 0 }); }
  };
  // {id, name, col, tint, room, x, y, z, dir, anim: [k, frame], look}. The same object every frame, so the game can keep things on it
  NT.roster = () => [...peers.values()];
  NT.others = room => [...peers.values()].filter(p => p.x !== undefined && (!room || p.room === room));

  // ---- what this browser tells the server
  NT.onEnterRoom = id => { if (!NT.live) return; NT.room = id; lastMe = null; attachment = null; raftSamples.clear(); rideSamples.length = 0; const m = W().me; NT.send('room', { id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dir: m.dir }); sent = ''; };
  // m: { x, y, z, dir, aim, moving, run, slow, torch, safe, gone, anim: [k, frame], look }. Call every frame
  NT.onTick = m => {
    if (!NT.live) return; lastMe = m; const t = now(), dt = Math.min(.1, t - (beat || t)); beat = t;
    if (!H.coop?.state.carry && t - sentAt > .1 && NT.room === W().room) { const d = { room: NT.room, gen, x: r2(m.x), y: r2(m.y), z: r2(m.z), dir: m.dir, aim: r2(m.aim || 0), moving: +!!m.moving, run: +!!m.run, slow: +!!m.slow, torch: +!!m.torch, safe: +!!m.safe, gone: +!!m.gone, anim: m.anim, look: m.look }, s = JSON.stringify(d); if (s !== sent || t - sentAt > 1) { NT.send('pos', d); sent = s; sentAt = t; } }
    for (const p of peers.values()) { if (p.raft || p.rideS) continue; const q = at(p.s, t - LAG); if (!q) continue; const went = Math.hypot(q[1] - p.x, q[2] - p.y), k = p.net[0]; p.x = q[1]; p.y = q[2]; p.z = q[3]; p.step += went; p.anim = k !== 'walk' && k !== 'run' ? p.net : went > 1e-4 ? [k, Math.floor(p.step * (k === 'run' ? 2.75 : 3.55)) % 8] : ['idle', 0]; }
    const L = W().life[W().room]; if (L) for (const b of L.list) { if (!b._s) continue; const q = at(b._s, t - ELAG), x = b.x, y = b.y; b.x = q[1]; b.y = q[2]; b.z = q[3]; b.went = Math.hypot(b.x - x, b.y - y); b.step = (b.step || 0) + b.went; if (b._a !== undefined) b.a = (b.a ?? b._a) + (b._a - (b.a ?? b._a)) * Math.min(1, dt * 8); }
  };
  const clock = t => {
    const n = now(); offset = Math.min(offset + Math.max(0, n - clockAt) * .12, n - t); clockAt = n;
  };
  const remember = (list, d) => { list.push([d.t, d.x, d.y, d.z, d.a ?? d.heading, ride(d), d.dir]); if (list.length > 8) list.shift(); };
  const sample = (list, t) => {
    const q = at(list, t); if (!q) return null;
    let a = list[0], b = list[0]; for (const next of list) { b = next; if (next[0] >= t) break; a = next; }
    const u = Math.max(0, Math.min(1, (t - a[0]) / Math.max(1e-3, b[0] - a[0]))), h = a[4] ?? b[4] ?? 0, dh = (b[4] ?? h) - h;
    const before = a[5], after = b[5];
    let carry = t >= b[0] ? after : before;
    if (before && after && before.ride === after.ride) {
      carry = { ...before };
      for (const k of ['s', 'v', 'slope']) if (Number.isFinite(before[k]) && Number.isFinite(after[k])) carry[k] += (after[k] - before[k]) * u;
      if (after.branch && t >= after.branchAt) { carry.branch = after.branch; carry.branchAt = after.branchAt; }
    }
    return { x: q[1], y: q[2], z: q[3], carry, dir: t >= b[0] ? b[6] : a[6], a: h + Math.atan2(Math.sin(dh), Math.cos(dh)) * u };
  };
  NT.coopTime = () => now() - offset;                    // the ride clock before interpolation delay
  NT.coopFrame = q => {
    const C = H.coop, state = C.state, t = NT.coopTime() - .15, m = W().me;
    state.rafts = [...raftSamples.values()].map(r => ({ ...r.data, ...sample(r.list, t), d: q.room.rafts?.find(d => d.id === r.data.id) })).filter(r => r.d);
    const seat = p => { const r = state.rafts.find(r => r.id === p.raft); if (r) { const s = C.seat(r, p.seat); return { ...s, dir: H.grid.dir(Math.cos(s.heading), Math.sin(s.heading)) }; } };
    for (const p of NT.others(q.id)) {
      if (p.raft) { p.carry = null; Object.assign(p, seat(p)); }
      else if (p.rideS) {
        const a = sample(p.rideS, t); Object.assign(p, { x: a.x, y: a.y, z: a.z, dir: a.dir ?? p.dir, carry: a.carry });
        if (p.rideEnd != null && t >= p.rideEnd) { p.rideS = null; p.rideEnd = null; }
      }
    }
    if (!attachment) return false;
    if (!attachment.ride && !attachment.raft && (!rideSamples.length || t >= attachment.t)) {
      const { x, y, z, dir } = attachment; Object.assign(m, { x, y, z, dir }); attachment = state.carry = null; rideSamples.length = 0; return false;
    }
    const p = attachment.raft ? seat(attachment) : sample(rideSamples, t);
    if (p) { if (p.carry) state.carry = p.carry; const { x, y, z } = p; Object.assign(m, { x, y, z, dir: attachment.raft ? p.dir : H.grid ? H.grid.dir(Math.cos(p.a), Math.sin(p.a)) : p.dir ?? attachment.dir }); }
    return true;
  };
  NT.onFlag = (k, v = 1) => { if (NT.live) NT.send('flag', { k, v }); };
  // call after anything on the floor or in a container changed (game.js lay() is the one place that always runs then)
  const sig = p => JSON.stringify([p.i, p.n, p.x ?? null, p.y ?? null, p.inv ? p.inv.map(q => [q.i, q.n]) : null]);
  const diff = (a, b) => { const m = new Map(); for (const p of b) m.set(sig(p), (m.get(sig(p)) || 0) + 1); const gone = []; for (const p of a) { const s = sig(p), k = m.get(s); if (k) m.set(s, k - 1); else gone.push(p); } return { gone, add: b.filter(p => { const s = sig(p), k = m.get(s); if (k) { m.set(s, k - 1); return true; } return false; }) }; };
  const list = (room, key) => key === 'floor' ? W().floor[room] : W().store[key];
  NT.onFloorChange = (room = W().room) => {
    if (!NT.live || room !== NT.room) return;
    for (const k in base) { const [r, key] = k.split('|'); if (r !== room) continue; const l = list(room, key); if (!l) continue; const { gone, add } = diff(base[k], l); if (!gone.length && !add.length) continue; pend[k] = (pend[k] || 0) + 1; NT.send('items', { room, key, gone, add, seq: ++seq }); base[k] = clone(l); }
  };
  const adopt = (room, key, l) => { const k = room + '|' + key, W0 = W(), m = key === 'floor' ? W0.floor : W0.store; if (m[key === 'floor' ? room : key]) { const o = m[key === 'floor' ? room : key]; o.length = 0; o.push(...clone(l)); } else m[key === 'floor' ? room : key] = clone(l); base[k] = clone(l); };   // in place: the game and the bag window hold these arrays
  // the server said no: someone else got there first. Undo in our own pockets what we did to the shared list
  const undo = (gone, add) => {
    const me = W().me, lists = () => [me.inv, me.pack ? me.pack.inv : []], gain = {};
    for (const p of gone || []) { if (p.inv) { if (me.pack && me.pack.i === p.i) me.pack = null; else for (const l of lists()) { const k = l.findIndex(q => q.i === p.i && q.inv); if (k >= 0) { l.splice(k, 1); break; } } } else gain[p.i] = (gain[p.i] || 0) + p.n; }
    for (const p of add || []) { if (p.inv) { if (!me.pack && H.items[p.i].wear) me.pack = { i: p.i, n: 1, inv: clone(p.inv) }; else me.inv.push({ i: p.i, n: 1, inv: clone(p.inv) }); } else gain[p.i] = (gain[p.i] || 0) - p.n; }
    for (const i in gain) { let n = gain[i]; if (n < 0) B.put(me.inv, { i, n: -n }); else for (const l of lists()) for (let k = l.length - 1; k >= 0 && n > 0; k--) if (l[k].i === i && !l[k].inv) { const t = Math.min(n, l[k].n); B.take(l, k, t); n -= t; } }
  };

  // ---- what the server tells this browser
  const life = d => {
    const w = W(); if (d.room !== w.room) return; const old = new Map(((w.life[d.room] || {}).list || []).map(b => [b.id, b])), t = now(), list = [];
    if (H.get(d.room)?.tunes) clock(d.t);
    if (lastMe && !lastMe.torch && !lastMe.gone && !w.me.on && !owned.includes('smiler_dark') && d.list.some(s => {
      const b = old.get(s.id), dx = s.x - w.me.x, dy = s.y - w.me.y, dist = Math.hypot(dx, dy);
      return b && b.mode !== 'gone' && s.k === 'smiler' && s.mode === 'gone' && s.held >= 2.2 && s.a > 0 &&
        dist > 2.3 && H.grid.apart(lastMe.aim, Math.atan2(dy, dx)) < .62 &&
        NT.others(d.room).every(p => Math.hypot(s.x - p.x, s.y - p.y) >= dist);
    })) NT.sendObject({ t: 'ach', id: 'smiler_dark' });
    for (const s of d.list) { let b = old.get(s.id); const { x, y, z, a, ...rest } = s; if (!b) b = { x, y, z, a, step: 0 }; if (!b._s) b._s = []; b._s.push([t, x, y, z]); if (b._s.length > 6) b._s.shift(); if (!('wears' in s)) delete b.wears; if (!('held' in s)) b.held = 0; Object.assign(b, rest); b._a = a; list.push(b); }
    w.life[d.room] = Object.assign(w.life[d.room] || {}, { t: w.t, n: 0, list }); if (Math.abs(w.t - d.t) > 1) w.t = d.t;
  };
  const got = {
    ach(d) {
      const a = g.ACH?.get(d.id);
      if (!a || owned.includes(a.id)) return;
      owned.push(a.id);
      const item = a.gives && (H.outfitName ? H.outfitName(a.gives) + (a.gives.startsWith('suit_') ? ' suit' : '') : a.gives.replaceAll('_', ' '));
      H.ui?.toast(`${a.name}${item ? ': the ' + item.toLowerCase() + ' is in your locker in Base Alpha' : ''}`, 6); H.sound?.power?.();
    },
    outfit(d) { outfit = d.outfit; },
    restarted(d) {
      resetCoop(); lastMe = null; NT.room = null;
      got.welcome(d);
      d.fresh = true;
    },
    welcome(d) {
      outfit = d.outfit || {}; owned = d.achievements || [];
      const w = W(), yu = d.you; revision = d.rev || 0; gen = 0; NT.id = d.id; NT.name = d.name; NT.col = d.col; NT.tint = NT.TINT[d.col]; if (w.seed !== d.seed || H.seed !== d.seed) H.world(d.seed); w.seed = d.seed; w.t = d.t; clock(d.t);
      for (const k of ['flags', 'seen', 'floor', 'store', 'life', 'read']) { for (const j in w[k]) delete w[k][j]; } Object.assign(w.flags, d.flags); Object.assign(w.seen, d.seen); Object.assign(w.read, yu && yu.read || {});
      for (const k in base) delete base[k]; for (const k in pend) delete pend[k]; peers.clear(); d.players.forEach(peer);
      Object.assign(w.me, { x: 0, y: 0, z: 0, dir: 0, inv: [], pack: null, lamp: 160, on: 0 }, yu && yu.me || {}); NT.live = NT.used = true;
      d.room = yu && yu.room && H.get(yu.room) ? yu.room : d.rest && H.get(d.rest.room) ? d.rest.room : H.order[0]; d.fresh = !(yu && yu.me);   // the game listens for 'welcome' and enters d.room
    },
    here(d) { if (d.room === NT.room) gen = d.carryGen || 0; adopt(d.room, 'floor', d.floor); for (const k in d.stores) adopt(d.room, k, d.stores[k]); life(d.life); emit('floor', d.room); },
    items(d) { const k = d.room + '|' + d.key; if (d.by === NT.id) pend[k] = Math.max(0, (pend[k] || 0) - 1); if (!pend[k]) { adopt(d.room, d.key, d.list); emit('floor', d.room); } },
    nope(d) { const k = d.room + '|' + d.key; pend[k] = Math.max(0, (pend[k] || 0) - 1); undo(d.gone, d.add); if (!pend[k]) adopt(d.room, d.key, d.list); emit('floor', d.room); },
    life,
    'npc-gift'(d) {
      if (d.rev <= revision) return;
      revision = d.rev;
      Object.assign(W().me, { inv: d.inv, pack: d.pack });
    },
    rafts(d) {
      if (!H.coop || d.room !== NT.room) return; clock(d.t);
      for (const r of d.list) {
        let o = raftSamples.get(r.id); if (!o) raftSamples.set(r.id, o = { list: [] });
        o.data = r; remember(o.list, { ...r, t: d.t });
      }
    },
    carry(d) {
      if (!H.coop || d.room !== NT.room) return; clock(d.t); gen = d.gen;
      const state = H.coop.state;
      if (d.changed && (d.ride || d.raft)) rideSamples.length = 0;
      if (d.ride || (!d.raft && attachment?.ride)) remember(rideSamples, d);
      attachment = d; if (d.raft) state.carry = d; else if (d.ride && (d.changed || !state.carry)) state.carry = ride(d);
    },
    tune(d) { if (H.rhythm && d.room === NT.room && d.room === W().room) { H.rhythm.locks[d.k] = d.lk; H.rhythm.onTune && H.rhythm.onTune(d); } },
    holding(d) { if (H.coop && d.room === NT.room) H.coop.state.holding = d.id; },
    split(d) { if (H.coop && d.room === NT.room) H.coop.state.splits[d.id] = d; },
    claim(d) {
      if (!claim || d.room !== claim.room || d.id !== claim.id) return;
      claim = null; H.coop.state.claim = false; if (d.rev < revision) return; revision = d.rev;
      if (d.room === NT.room && d.loot && H.coop.state.splits[d.id]) H.coop.state.splits[d.id].loot = d.loot;
      if (d.got) Object.assign(W().me, { inv: d.inv, pack: d.pack });
    },
    flag(d) { W().flags[d.k] = d.v; },
    pos(l) { l.forEach(peer); },
    join: peer,
    leave(d) { const p = peers.get(d.id); d.name = p && p.name; peers.delete(d.id); },
    fix(d) { const m = W().me; if (d.room === W().room) { m.x = d.x; m.y = d.y; if (d.z !== undefined) m.z = d.z; } },
    heard(d) { const S = H.sound; if (S && d.k === 'turned') S.turned(); if (S && d.k === 'door') S.door(); },
    caught(d) {                                      // an entity on the server reached us. The game decides what that means, as when playing alone
      const w = W(), room = w.room, L = w.life[room] || (w.life[room] = { t: w.t, n: 0, list: [] }); let b = L.list.find(q => q.id === d.id); if (!b) L.list.push(b = { id: d.id, k: d.k, x: w.me.x, y: w.me.y, z: w.me.z, dir: 0, n: 0 });
      if (d.at) { Object.assign(w.me, d.at); attachment = null; rideSamples.length = 0; if (H.coop) H.coop.state.carry = null; }
      const has = d.k === 'stealer' ? clone([...w.me.inv, ...(w.me.pack ? [w.me.pack] : [])]) : null; if (H.caught) H.caught(b);
      if (has) NT.send('being', { id: d.id, has }); NT.onFloorChange(room); NT.save();
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
