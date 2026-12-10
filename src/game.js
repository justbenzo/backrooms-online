// The game itself: the world's state, walking, using things, the clock and the controls.
// WASD walks. The cursor does everything else.
(function (g) {
  const H = g.HUM, B = H.bag, N = H.grid, D = H.beings, C = H.coop, K = H.riders, $ = s => document.querySelector(s), SAVE = 'hum-save';
  // ---- world state: plain data only, so it can be saved, or owned by a server
  const fresh = () => ({ v: 2, seed: Math.floor(Math.random() * 2 ** 31), room: null, t: 0, me: { x: 0, y: 0, z: 0, dir: 0, inv: [], pack: null, lamp: 160, on: 0 }, seen: {}, read: {}, flags: {}, store: {}, floor: {}, life: {}, play: 0 });
  const CELL = 260, AFK = 180;                        // seconds of light in a battery, and without input before you sit down
  const W = H.state = fresh();
  let Q = null, R, anim = { k: 'idle', f: 0 }, fade = 1, fading = null, cam = [0, 0], stir = 0, near = null, talk = null, flick = {}, stepD = 0, things = [], hover = null, dirty = 0, saved = false, armed = false;
  // mode: open (the opening), menu, play. pose: sitting, hiding or getting up. end: something reached you
  let mode = 'menu', paused = false, sign = null, vk = 0, pose = null, auto = null, idle = 0, pan = 1, aim = 0, held = false, end = null, chase = null, vt = 0, pw = [], slow = [], ghosts = [], near0 = null, ray0 = [], intro = null, ride = null, mapOn = false, paddling = false, drawn = 0, gone = null; const rays = new Float32Array(N.RAYS * 2);
  let resumeRoom, menuNotice;
  const keys = new Set(), joy = { x: 0, y: 0 }, mouse = { x: -99, y: -99 };

  const px = (x, y, z) => N.px(Q, x, y, z), cellAt = (x, y) => N.cell(Q, x, y), floorZ = (x, y) => N.floor(Q, x, y);
  const look = () => W.me.pack ? 'hazmat_pack' : 'hazmat';
  const live = () => H.net && H.net.live;
  const drawFront = front => H.ui.draw({ t: vt, front });

  // The same scene runner uses the local player and world when playing alone.
  const solo = { id: 'me', name: 'you' }, pings = new Map();
  let speech, bagWas;
  const scenePacket = (kind, d) => {
    if ((d.room || d.at?.room) !== W.room) return;
    if (kind === 'npc-line') { speech = d; H.entityVoice.line(d); }
    if (kind === 'npc-card') say(d.lines);
    if (kind === 'npc-stop') { if (speech?.e === d.e) speech = null; H.entityVoice.hush(d.e); }
    if (kind === 'ping') pings.set(d.id, { ...d, until: vt + 2 });
  };
  let localScenes;
  const makeLocalScenes = () => H.scenes?.create({
    W, players: () => [solo], pack: () => W.me, emit: (room, kind, d) => scenePacket(kind, d),
    flag: (k, v) => { if (v) W.flags[k] = v; else delete W.flags[k]; },
    drop: (id, p) => { W.floor[id].push({ ...p, ...(H.items[p.i].cap && { inv: [] }) }); lay(); },
    save: () => save(), audioTime: H.entityVoice.audioTime
  });
  const sceneFact = (fact, on) => {
    if (live()) H.net.sendObject({ t: 'npc-fact', room: W.room, fact, on });
    else localScenes?.fact(solo, fact, on);
  };
  const localPlayer = () => Object.assign(solo, know().me, { room: W.room, z: W.me.z, holding: Q.spots.find(s => s.id === C.state.holding) });
  const ping = () => {
    if (live()) H.net.sendObject({ t: 'ping' });
    else if (localScenes) localScenes.ping(localPlayer());
    else scenePacket('ping', { id: 'me', room: W.room });
  };
  const guideVisible = b => sees(b.x, b.y) && N.clear(Q, W.me.x, W.me.y, b.x, b.y);
  const askGuide = (b, x, y) => {
    const opts = (b.talk || []).map(q => [q, () => {
      if (live()) H.net.sendObject({ t: 'npc-ask', npc: b.id, q });
      else localScenes?.ask(localPlayer(), b.id, q);
    }]);
    H.ui.menu('Talk to ' + b.name, opts, x, y);
  };


  // for the owner's Developer menu: every hand-made room, then the set pieces the generators put at fixed places
  H.devRooms = () => [...H.order.map(id => [id, H.rooms[id].level || 'OTHER', H.rooms[id].name || id]),
    ...['l2~1,0', 'l2~0,1', 'l2~-1,0', 'l2~0,-1', 'l37~0,1', 'l37~1,0', 'l37~-1,0', 'l37~0,-1', 'l37~1,1'].map(id => { try { const r = H.get(id); return r && [id, r.level || 'OTHER', r.name || id]; } catch (e) { return null; } }).filter(Boolean)];
  H.enter = (id, at, keep) => {
    speech = null; pings.clear(); bagWas = false;
    const was = Q && W.room !== id && !live() ? D.leave(know(), id) : null; if (Q) R.unload(Q);
    if (H.ui?.bagFrom) H.ui.bag(false);
    Q = H.compile(H.get(id)); R.load(Q); H.Q = Q; W.room = id; C.enter(Q); K.enter(Q); const m = W.me;
    const repaired = keep && C.relocate(Q, m);
    if (repaired) Object.assign(m, repaired);
    else if (!keep || blocked(m.x, m.y) || floorZ(m.x, m.y) <= -90) { const e = (at && (typeof at === 'object' ? at : Q.entries[at])) || Q.room.start || Object.values(Q.entries)[0]; Object.assign(m, { x: e.x, y: e.y, dir: e.dir || 0 }); unstick(); }
    m.z = floorZ(m.x, m.y); anim = { k: 'idle', f: 0 }; pose = auto = ride = null; found(id, Q.room); keys.clear(); armed = false; hover = null; aim = N.turn(m.dir); ghosts = []; pw = Q.lights.map((l, i) => power(l, i) * D.sceneLight(Q, i, W.flags)); slow = [...pw]; near0 = null; ray0 = [];
    if (!W.floor[id]) W.floor[id] = Q.floor.map(([i, x, y, n]) => ({ i, n: n || 1, x, y, ...(H.items[i].cap ? { inv: [] } : {}) }));
    if (!live()) C.relocateFloor(Q, W.floor[id]);
    lay(); if (live()) H.net.onEnterRoom(id); else D.enter(know()); chase = was && { ...was, x: m.x, y: m.y }; camera(); if (H.ui && mode !== 'open') H.ui.title(Q.room.level, Q.room.name, !W.seen[id]); W.seen[id] = 1; dirty = 1;
    if (mode !== 'open') roomSound();
  };
  // a level counts as found once anyone has stood in it. The Hub's doors open on what is found
  const found = (id, r) => { const l = r ? r.level : (/^l(\d+)~/.exec(id) || [])[1] !== undefined && 'LEVEL ' + /^l(\d+)~/.exec(id)[1]; if (l) { const k = 'lv:' + l; W.flags[k] = 1; H.net && H.net.onFlag(k); } };
  function unstick() { const m = W.me; if (!blocked(m.x, m.y) && floorZ(m.x, m.y) > -90) return; for (let r = .2; r < 3; r += .2) for (let a = 0; a < 12; a++) { const x = m.x + Math.cos(a * .52) * r, y = m.y + Math.sin(a * .52) * r; if (!blocked(x, y) && floorZ(x, y) > -90 && !(Q.th.wz !== undefined && floorZ(x, y) < Q.th.wz - .64)) { m.x = x; m.y = y; return; } } }
  H.mapToggle = () => { if (mode === 'play' && !end) mapOn = !mapOn; };
  const go = (to, at) => { if (fading || end) return;
    if (!live()) localScenes?.crossing(localPlayer(), to, Q);
    if (live()) H.net.save();
    talk = null; H.ui && H.ui.close(); fading = { to, at, d: -1 }; };   // a gate only fires after you have stepped off it

  function camera() {                                 // stationary: the whole room sits on one screen when it fits
    const [fx, fy] = px(W.me.x, W.me.y, W.me.z), b = Q.bb, cx = (b[0] + b[2] - R.VW) / 2, cy = (b[1] + b[3] - R.VH) / 2, mx = Math.max(0, (b[2] - b[0] - R.VW) / 2 + (b[2] - b[0] > R.VW ? 12 : 0)), my = Math.max(0, (b[3] - b[1] - R.VH) / 2 - 10);
    const at = [Math.max(cx - mx, Math.min(cx + mx, fx - R.VW / 2)), Math.max(cy - my, Math.min(cy + my, fy - 24 - R.VH / 2))]; if (pan > 0) { const tall = R.VH > R.VW * .95, e = pan * pan * (3 - 2 * pan), to = [fx - R.VW * (tall ? .5 : .68), fy - R.VH * (tall ? .50 : .62)]; at[0] += (to[0] - at[0]) * e; at[1] += (to[1] - at[1]) * e; }
    cam = at.map(Math.round);
  }

  // ---- movement: a circle pushed out of solid cells
  const blocked = (x, y, r) => N.hit(Q, x, y, r), move = (dx, dy) => N.step(Q, W.me, dx, dy);
  const face = (x, y) => { const dx = x - W.me.x, dy = y - W.me.y; if (Math.hypot(dx, dy) > .05) W.me.dir = N.dir(dx, dy); };
  const dist = (a, b = W.me) => Math.hypot(a.x - b.x, a.y - b.y), canUse = s => s && (s.pile ? dist(s.pile) < B.REACH : dist(s) < s.r + .45 && !(s.down && Math.abs(s.ride[0][2] - W.me.z) > 1));
  const reach = new Set();
  H.reachClose = (spot, close) => {                   // one shot; cancel when the panel closes on its own
    const rule = { q: Q, spot, close }; reach.add(rule);
    return () => reach.delete(rule);
  };

  // ---- things lying on the floor
  const pile = () => W.floor[W.room];
  function lay() {                                    // work out once where each one is drawn and how much of each light reaches it
    things = pile().map(p => { const z = Math.max(floorZ(p.x, p.y), -9), [a, b] = px(p.x, p.y, z); return { pile: p, x: p.x, y: p.y, z, a: a - 8, b: b - 13, icon: H.items[p.i].n, w: N.reach(Q, p.x, p.y, z + .2) }; });
    if (H.net) H.net.onFloorChange(W.room);
  }
  function drop(p) {                                  // at your feet, on floor you could reach
    const same = pile().find(q => q.i === p.i && !q.inv && !p.inv && dist(q) < .8 && q.n + p.n <= H.items[p.i].stack); if (same) { same.n += p.n; return; }
    for (let k = 0; k < 24; k++) { const a = W.me.dir * Math.PI / 4 + k * 2.4, r = .45 + (k % 6) * .12, u = Math.sin(a) * r, v = Math.cos(a) * r, x = W.me.x + (u + v) / 1.414, y = W.me.y + (v - u) / 1.414, i = cellAt(x, y); if (i < 0 || Q.solid[i] || Math.abs(floorZ(x, y) - W.me.z) > .3 || pile().some(q => Math.hypot(q.x - x, q.y - y) < .3)) continue; pile().push({ ...p, x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }); return; }
    pile().push({ ...p, x: W.me.x, y: W.me.y });
  }

  // ---- carrying
  const inside = s => s.split ? C.loot(s) : W.store[s.id] || (W.store[s.id] = B.fill(s, W.seed));
  H.holds = () => {
    const m = W.me, G = H.glyph;
    return { mine: [{ key: 'pockets', name: 'Suit pockets', icon: G.pockets, list: m.inv, cap: B.POCKETS }, ...(m.pack ? [{ key: 'pack', name: H.items[m.pack.i].name, icon: H.items[m.pack.i].n, list: m.pack.inv, cap: H.items[m.pack.i].cap }] : [])],
      near: [{ key: 'floor', name: 'Floor', icon: G.floor, list: pile().filter(p => dist(p) < B.REACH) }, ...Q.spots.filter(s => s.store && canUse(s) && (!s.split || !live() || C.state.splits[s.id]?.done)).sort((a, b) => dist(a) - dist(b)).map(s => ({ key: s.id, name: H.nameOf(s), icon: G.store, list: inside(s), cap: s.store.cap }))] };
  };
  const hold = k => { const h = H.holds(); return [...h.mine, ...h.near].find(q => q.key === k); };
  const moved = ok => { if (!ok) return; lay(); dirty = 1; if (live() && ghosts.some(b => b.k === 'guide')) H.net.save(); H.sound && H.sound.rustle(); };
  const raw = (h, row) => h.key === 'floor' ? [pile(), pile().indexOf(h.list[row])] : [h.list, row];   // the floor tab is a filtered view
  H.shift = (from, row, to, n) => {
    if (C.state.claim) return 0;
    if (live() && Q.spots.some(s => s.split && s.id === from)) return C.claimOnline(from, row, n, to);
    if (live() && Q.spots.some(s => s.split && s.id === to)) return 0;
    const a = hold(from), b = hold(to); if (!a || !b || a.key === b.key || !a.list[row]) return 0; const [l, k] = raw(a, row);
    if (to === 'floor') { const p = B.take(l, k, n || 1e9); drop(p); moved(1); return p.n; }
    const r = B.move(l, k, b.list, b.cap, n); if (r.why) H.ui && H.ui.toast(r.why); moved(r.n); return r.n;
  };
  H.grab = (from, row, n) => {                        // into the pack first, then pockets
    if (C.state.claim) return 0;
    if (live() && Q.spots.some(s => s.split && s.id === from)) return C.claimOnline(from, row, n, 'auto');
    const a = hold(from), p = a && a.list[row]; if (!p) return 0; let left = Math.min(n || 1e9, p.n), got = 0; const id = p.i;
    for (const h of H.holds().mine.reverse()) { if (!left) break; const [l, k] = raw(a, row); if (k < 0 || l[k] !== p) break; const r = B.move(l, k, h.list, h.cap, left); got += r.n; left -= r.n; }
    if (H.ui) H.ui.toast(got ? H.items[id].name + (got > 1 ? ' x' + got : '') : 'Too heavy to carry'); moved(got); return got;
  };
  H.takeAll = key => { if (live() && Q.spots.some(s => s.split && s.id === key)) return C.claimOnline(key, -1, 200, 'auto'); const h = hold(key); if (!h) return; let any = 0; for (let i = h.list.length - 1; i >= 0; i--) any += H.grab(key, i) ? 1 : 0; if (H.ui && any) H.ui.toast(hold(key).list.length ? 'The rest is too heavy' : 'Took everything'); };
  H.wear = (key, row) => { if (W.me.pack || C.state.claim) return; if (live() && Q.spots.some(s => s.split && s.id === key)) return C.claimOnline(key, row, 1, 'wear'); const h = hold(key), [l, k] = raw(h, row), p = B.take(l, k, 1); W.me.pack = { i: p.i, n: 1, inv: p.inv || [] }; H.ui && (H.ui.mine('pack'), H.ui.toast(H.items[p.i].name + ' on')); moved(1); };
  H.unwear = () => { const p = W.me.pack; if (!p || C.state.claim) return; W.me.pack = null; drop(p); H.ui && H.ui.toast('You set it down'); moved(1); };
  const apply = (key, row) => { if (C.state.claim || live() && Q.spots.some(s => s.split && s.id === key)) return; const h = hold(key), [l, k] = raw(h, row), it = H.items[l[k].i], u = it.use; if (!u.keep) { B.take(l, k, 1); if (u.leaves) B.put(W.me.inv, { i: u.leaves, n: 1 }); moved(1); } say(u.say); };
  H.itemVerbs = (key, row, side, other) => {
    if (row < 0) return [['Take it off', H.unwear]];
    const h = hold(key), p = h.list[row], it = H.items[p.i], v = [];
    if (p.i === 'torch' && side === 'mine') v.push([W.me.on ? 'Switch off' : 'Switch on', H.torch]); if (it.use) v.push([it.use.verb, () => apply(key, row)]); if (it.wear && !W.me.pack) v.push(['Wear', () => H.wear(key, row)]);
    if (side === 'mine') { const b = other && other.key !== 'floor' && other; if (b) v.push([`Put in ${b.name.toLowerCase()}`, () => H.shift(key, row, b.key)]); if (W.me.pack) v.push(key === 'pack' ? ['Move to pockets', () => H.shift(key, row, 'pockets')] : ['Move to backpack', () => H.shift(key, row, 'pack')]); v.push(['Drop', () => H.shift(key, row, 'floor')]); if (p.n > 1) v.push(['Drop one', () => H.shift(key, row, 'floor', 1)]); }
    else { if (p.i === 'suitcase' && key === 'floor') v.push(['Climb in', () => H.unpack(p)]); v.push(['Take', () => H.grab(key, row)]); if (p.n > 1) v.push(['Take one', () => H.grab(key, row, 1)]); }
    v.push(['Look', () => say(it.desc)]); return v;
  };

  // ---- using the world
  const NAMES = { crt: 'Monitor', tv: 'Television', phone: 'Telephone', wetsign: 'Wet floor sign', lounger: 'Sun lounger', glitch: 'Wallpaper', tunnel: 'Passage', exit: 'Exit sign', crate: 'Crate', bin: 'Bin' };
  H.nameOf = s => s.label || NAMES[s.name] || s.name[0].toUpperCase() + s.name.slice(1);
  const say = (s, then) => { talk = 1; H.ui.say(s, () => { talk = null; then && then(); }); };
  function use(s) {
    if (fading || talk || end || C.state.claim || C.state.carry && !s.raft) return; if (s.pile) { const i = hold('floor').list.indexOf(s.pile); face(s.pile.x, s.pile.y); if (s.pile.i === 'suitcase') { H.unpack(s.pile); return; } if (H.items[s.pile.i].wear && !W.me.pack) H.wear('floor', i); else H.grab('floor', i); return; }
    face(s.mx ?? s.x, s.my ?? s.y); const F = W.flags; dirty = 1;
    if (s.tune) {
      const m = W.me;
      if (canUse(s) && (!s.need || lit(s.need)) && N.walkable(Q, m.x, m.y) && N.clear(Q, m.x, m.y, s.x, s.y) && Math.abs(m.z - N.floor(Q, m.x, m.y)) <= .65) {
        C.use(Q, s); pose = auto = null;
      }
      return;
    }
    if (s.takes) { if (!F[s.flag] && B.spend(W.me, s.takes)) { F[s.flag] = 1; H.net && H.net.onFlag(s.flag); H.sound && H.sound.power(); say(s.done); } else say(F[s.flag] ? s.done : s.say); return; }
    if (s.need && !lit(s.need)) { H.sound && H.sound.rattle(); say(s.shut); return; }
    if (s.key && !F[s.id]) { if (!B.count(W.me, s.key)) { H.sound && H.sound.rattle(); say(s.shut); return; } F[s.id] = 1; H.net && H.net.onFlag(s.id); H.ui.toast(`${H.items[s.key].name} turns`); }
    if ((!s.ride || s.smooth) && C.use(Q, s)) { pose = auto = null; if (s.hold) { if (!live() && C.state.holding) sceneFact('held'); C.state.left = null; H.sound && H.sound.rattle(); if (C.state.holding && !W.read[s.id] && s.say) { W.read[s.id] = 1; say(s.say); } } return; }
    if (s.store) { H.sound && H.sound.rustle(); H.ui.bag(true, s.id); return; }
    if (s.sets) { W.flags[s.sets] = s.lasts ? W.t + s.lasts : 1; H.net && H.net.onFlag(s.sets, W.flags[s.sets]); H.sound && H.sound.power(); if (s.say) say(s.say); return; }
    if (s.ride) { const on = () => mount(s); if (s.say && !W.read[s.id]) { W.read[s.id] = 1; say(s.say, on); } else on(); return; }
    const leave = () => { if (!s.to) return; H.sound && H.sound.door(); if (s.to[0] === '@') { const [to, at] = outOfCase(s); go(to, at); } else go(s.to, s.at); };
    if (s.say) { W.read[s.id] = 1; say(s.say, leave); } else leave();
  }
  const verb = s => s.npc ? 'Talk' : s.pile ? s.pile.i === 'suitcase' ? 'Climb in' : (H.items[s.pile.i].wear && !W.me.pack ? 'Wear' : 'Take') : s.verb || (s.tune ? 'Strike' : s.hold ? 'Hold' : s.takes ? 'Look' : s.store ? 'Search' : s.to ? 'Go through' : s.ride ? 'Climb' : 'Look');
  const verbs = s => {
    if (s.pile) { const i = hold('floor').list.indexOf(s.pile); return H.itemVerbs('floor', i, 'near'); }
    const v = [[verb(s), () => use(s)]]; if ((s.store || s.hold || s.smooth || s.tune) && s.say) v.push(['Look', () => { face(s.x, s.y); W.read[s.id] = 1; say(s.say); }]);
    if (s.takes && !W.flags[s.flag] && B.count(W.me, s.takes)) v[0] = [`Use ${H.items[s.takes].name.toLowerCase()}`, v[0][1]]; return v;
  };
  const label = s => s.npc ? s.npc.name : s.pile ? (s.pile.name || H.items[s.pile.i].name) + (s.pile.n > 1 ? ' x' + s.pile.n : '') : H.nameOf(s);
  function pick(vx, vy) {                             // what is under the cursor, to the pixel, with a little slack
    const sx = vx + cam[0], sy = vy + cam[1], P = Q.pos, w = (x, y) => x < 0 || y < 0 || x >= Q.PW || y >= Q.PH ? 64 : P[(y * Q.PW + x) * 4 + 3];
    const guide = ghosts.filter(b => b.k === 'guide' && b.talk?.length && (b.a ?? 1) > .15 && guideVisible(b))
      .sort((a, b) => b.x + b.y - a.x - a.y).find(b => {
        const [x, y] = px(b.x, b.y, b.z), A = g.LOOKS.hazmat;
        return Math.abs(sx - x) <= 12 && sy >= y - A.ay && sy <= y + 3;
      });
    if (guide) return { npc: guide, x: guide.x, y: guide.y, r: 5.55 };
    let best = null; for (const t of things) { if (t.seen === false) continue; const x = sx - t.a, y = sy - t.b; if (x < -2 || y < -2 || x > 17 || y > 17) continue; const art = H.items[t.pile.i].art, on = [-2, -1, 0, 1, 2].some(a => [-2, -1, 0, 1, 2].some(b => ((art[y + b] || '')[x + a] || '.') !== '.')); if (!on) continue; const i = (Math.max(0, Math.min(Q.PH - 1, sy)) * Q.PW + Math.max(0, Math.min(Q.PW - 1, sx))) * 4; if (!(P[i + 3] & 64) && P[i] + P[i + 1] > t.x + t.y + .55 && P[i + 2] > t.z + .06) continue; if (!best || t.x + t.y > best.x + best.y) best = t; }
    if (best) return best;
    const raft = C.spot(); if (raft) { const [x, y] = px(raft.x, raft.y, raft.raft.z); if (Math.abs(sx - x) <= H.HW && Math.abs(sy - y) <= H.HH + 3) return raft; }
    for (const r of [0, 1, 2, 3]) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const s = w(sx + a * r, sy + b * r) >> 7; if (s) return Q.spots[s - 1]; }
    return null;
  }
  function click(x, y, right) { if (pose) { up(); return; } const s = pick(x, y); if (right && !H.touch && (!s || !canUse(s))) { held = true; return; } if (!s) return; if (!canUse(s)) { H.ui.toast('Too far away'); return; } if (s.npc) { face(s.x, s.y); askGuide(s.npc, x, y); return; } if (s.wardrobe && H.closet) { face(s.mx ?? s.x, s.my ?? s.y); H.closet.open(s); if (H.closet.on) H.reachClose(s, H.closet.close); return; } if (right) H.ui.menu(label(s), verbs(s), x, y); else use(s); }
  const act = () => { if (pose || auto) up(); else if (talk) H.ui.next(); else if (C.state.carry?.raft) { const s = C.spot(); if (s) use(s); } else if (near) use(near); };

  // ---- the suitcase: set it down, climb in. It stays where it was put, and you come out there
  const busy = () => ghosts.find(b => !b.staged && (dist(b) < 8 || ['hunt', 'rush', 'creep', 'turn'].includes(b.mode)));
  H.caseWhy = () => Q.room.nocase || Q.room.vast ? 'There is nowhere here it will stand open.' : busy() ? 'The zip will not move. Something is close enough to hear it.' : know().out ? 'You cannot find the zip in the dark.' : null;
  H.unpack = p => { if (fading || talk || end || C.state.claim) return; const why = H.caseWhy(); if (why) { H.sound && H.sound.rattle(); say(why); return; } C.stopHolding(); W.case = { room: W.room, x: p.x, y: p.y }; H.sound && H.sound.rustle(); go('case-inside', 'in'); };
  const theCase = () => { const c = W.case, l = c && W.floor[c.room]; return l ? l.find(q => q.i === 'suitcase') : null; };
  const outOfCase = s => {                            // '@case' is wherever the suitcase stands. `pack: 1` takes it along with you
    const c = W.case, p = theCase(); if (s.pack) { if (p) { const { x, y, ...q } = p; const to = [[W.me.inv, B.POCKETS], ...(W.me.pack ? [[W.me.pack.inv, H.items[W.me.pack.i].cap]] : [])].find(([l, k]) => B.room(l, k, q)); if (to) { const l = W.floor[c.room]; l.splice(l.indexOf(p), 1); B.put(to[0], q); W.case = null; } } return [s.to.slice(1), s.at]; }
    if (!c || !p) return [H.order[0]];
    return [c.room, { x: p.x + .4, y: p.y + .4, dir: 0 }];
  };
  H.theCase = theCase;
  // ---- rides: the game carries you along a path, slides and ladders. Climbing is slow, going down gets faster
  // ladders work both ways, slides only down
  const mount = s => { C.stopHolding(); if (live()) { C.use(Q, s); pose = auto = null; return; } const m = W.me, d = p => Math.hypot(p[0] - m.x, p[1] - m.y, p[2] - m.z), back = !s.down && d(s.ride[s.ride.length - 1]) < d(s.ride[0]); ride = { pts: [[m.x, m.y, m.z], ...(back ? [...s.ride].reverse() : s.ride)], k: 1, v: 1.5 }; pose = auto = null; H.sound && H.sound.rustle(); };
  function riding(dt) {
    const m = W.me, p = ride.pts[ride.k], q = ride.pts[ride.k - 1], dx = p[0] - m.x, dy = p[1] - m.y, dz = p[2] - m.z, l = Math.hypot(dx, dy, dz), run = Math.hypot(p[0] - q[0], p[1] - q[1]), fall = (q[2] - p[2]) / Math.max(.05, run);
    ride.v = fall > .2 ? Math.min(9, ride.v + fall * 7 * dt) : fall > -.2 ? Math.max(1.6, ride.v - 6 * dt) : 1.3; const st = ride.v * dt;
    if (Math.hypot(dx, dy) > .05) m.dir = N.dir(dx, dy);
    if (fall > .2) { anim.k = 'wake'; anim.c = 1; } else { anim.k = 'walk'; anim.f += st * 3.55; anim.c = Math.floor(anim.f) % 8; }
    if (l > st) { m.x += dx / l * st; m.y += dy / l * st; m.z += dz / l * st; return; }
    m.x = p[0]; m.y = p[1]; m.z = p[2]; if (++ride.k < ride.pts.length) return;
    const wet = Q.th.wz !== undefined && floorZ(m.x, m.y) < Q.th.wz - .05; ride = null; anim = { k: 'idle', f: 0, c: 0 }; unstick(); if (H.sound) wet && ride === null && fall > .2 ? (H.sound.step('water', true), H.sound.step('water', true)) : H.sound.step(Q.th.step, false); if (wet) stir = 1;
  }

  // what the bottom of the screen says while a lever is held, and while what it opened is still open for somebody alone
  const stays = () => {
    const c = C.state, T = Q.room.stays, s = c.holding && Q.spots.find(s => s.id === c.holding); if (s) return { text: T ? T[0] : 'Holding. Move to let go', k: 1 };
    if (c.left && (c.left.until <= vt || !W.flags[c.left.k])) c.left = null; return c.left && T ? { text: T[1], k: (c.left.until - vt) / c.left.all } : null;
  };
  // the noise of being carried: water rushing past, louder the faster, hollow inside a closed tube. And what happens at the end of it
  const flow = (on, dt) => {
    const c = on && C.state.carry, r = c && c.ride && Q.spots.find(s => s.id === c.ride), down = r && r.down, tube = down ? K.tube(Q, c) : null, S = H.sound;
    if (down && !gone) S && S.rustle(); if (c && c.branch === 'shut' && gone && gone.branch !== 'shut') { S && S.boing && S.boing(); } if (c && c.branch === 'open' && gone && gone.branch !== 'open') S && S.gulp && S.gulp();
    if (gone && gone.down && !down) { const wet = Q.th.wz !== undefined && floorZ(W.me.x, W.me.y) < Q.th.wz - .05; if (wet) stir = 1.6; if (S) wet && S.splash ? S.splash(Math.min(1, (gone.v || 3) / 7)) : S.step(Q.th.step, true); }
    if (S && S.rush) S.rush(down ? Math.min(1, .25 + (c.v || 0) / 8) : 0, !!(tube && tube.closed)); if (c && c.raft && paddling && S && Math.floor(vt * 1.3) !== Math.floor((vt - dt) * 1.3)) S.step('water', false); gone = c ? { down, v: c.v, branch: c.branch } : null;
  };

  // ---- light behaviour
  // lights in some levels fail for a while. Worked out from the clock and the room's name, so it is the same for everyone in that world
  H.blackout = (id, th, t, seed) => { const SLOT = 200, n = Math.floor(t / SLOT); if (!th.fails || n < 1 || H.hash(H.str(id), n, seed ^ 91) >= th.fails) return null; const s = n * SLOT + 15 + H.hash(H.str(id), n, 92) * 90; return { s, e: s + 24 + H.hash(H.str(id), n, 93) * 36 }; };
  function power(l, i) {
    if (l.flag && !lit(l.flag)) return 0; if (l.kind === 'sun') return 1; const k = l.kind === 'panel' || l.kind === 'strip' ? H.blackout(W.room, Q.th, W.t, W.seed) : null;
    if (k) { const a = k.s + H.hash(i, 4, 17) * 4, b = k.e + H.hash(i, 5, 18) * 2.5; if (W.t > a && W.t < b) return 0; if (W.t > a - .5 && W.t < a || W.t > b && W.t < b + .6) return H.hash(Math.floor(W.t * 24), i, 6) < .5 ? .1 : .85; }
    const s = flick[i] || (flick[i] = { v: 1, n: 0 }), t = vt;
    if (l.mode === 'steady') return 1 + .015 * Math.sin(t * 31 + i * 5);
    if (l.mode === 'pulse') return .75 + .25 * Math.sin(t * .9 + i);
    if (l.mode === 'glint') return glint(i, t);
    if (l.mode === 'tune' || l.mode === 'tuneok') return tuneLit(l);
    if (l.mode === 'sway') return .86 + .14 * Math.sin(t * .7 + i * 2);
    if (t > s.n) { const bad = l.mode === 'dying'; if (s.v > .5) { s.v = H.hash(t * 60, i) < .5 ? .12 : .45; s.n = t + .03 + Math.random() * .09; } else { s.v = 1; s.n = t + (Math.random() < .4 ? .05 : bad ? .4 : 2.5) + Math.random() * (bad ? 1.2 : 6); if (bad && Math.random() < .3) { s.v = .05; s.n = t + .5 + Math.random() * 1.4; } } }
    return s.v;
  }
  // glints: a room's `glints` lists moments in its music, each leaning left or right. Each moment lights the glint lamp on that side of the screen,
  // a quick flash that fades, so the room glistens with the track. Keeps the track's own time while it plays, and the clock's when it does not
  H.glint = (i, t) => glint(i, t);      // for tools
  function glint(i, vt) {
    const G = Q.room.glints; if (!G) return 0;
    if (!Q.gl) { const ids = Q.lights.map((l, k) => l.mode === 'glint' ? k : -1).filter(k => k >= 0), sx = k => Q.lights[k].x - Q.lights[k].y, lo = Math.min(...ids.map(sx)), hi = Math.max(...ids.map(sx)); let last = -1;
      Q.gl = G.at.map(([, pan], n) => { const want = lo + (Math.max(-1, Math.min(1, pan * 2.2)) + 1) / 2 * (hi - lo), by = ids.filter(k => k !== last).sort((a, b) => Math.abs(sx(a) - want) + H.hash(n, a, 3) * (hi - lo) * .35 - Math.abs(sx(b) - want) - H.hash(n, b, 3) * (hi - lo) * .35); return last = by[0]; }); }
    const now = H.sound?.at(Q.room.music) ?? vt % G.len; let v = 0;
    G.at.forEach(([t0], n) => { if (Q.gl[n] !== i) return; const d = (now - t0 + G.len) % G.len; if (d < 2) v = Math.max(v, d < .12 ? d / .12 : Math.exp(-(d - .12) / .45)); });
    return v;
  }
  // a rhythm lock. The row light lights the amber bulbs of the steps its pipe plays: dim between them, a flash on each, so you open the valve on the flash.
  // The pipe's green lamp (mode 'tuneok') is on while its part is in: played clean this loop or still echoing. Open, every lamp is on
  function tuneLit(l) {
    const R = H.rhythm, d = Q.room.tunes?.[l.tune]; if (!d) return 0; const lk = (R.locks || (R.locks = {}))[l.tune] || (R.locks[l.tune] = R.fresh(d)), t = R.now ? R.now() : W.t;
    const st = R.step(d, t), row = lk.rows[l.part]; if (!row) return 0;
    if (l.mode === 'tuneok') return lit(l.tune) || row.clean === st.loop || (row.clean < st.loop && R.sounding(d, lk, l.part, st.loop)) ? 1 : row.loop === st.loop && row.hits.length ? .35 : 0;
    if (lit(l.tune)) return .5;
    const want = R.wants(d, lk, l.part, st.step); return .07 + (want ? Math.max(0, 1 - st.phase * 1.6) * 1.3 : 0);
  }
  // the Hub's lights sometimes turn red together for a while. From the clock, so everyone sees it at once
  const redden = dt => { const n = Math.floor(W.t / 50), f = W.t / 50 - n, on = H.hash(n, 7, W.seed ^ 5) < .2 && f > .35 && f < .75; Q.red = (Q.red || 0) + ((on ? 1 : 0) - (Q.red || 0)) * Math.min(1, dt * .9); for (const l of Q.lights) if (l.kind === 'strip') { l.c0 = l.c0 || l.c; l.c = l.c0.map((v, j) => v + ([1, .16, .10][j] - v) * Q.red); } };
  const lit = k => { const v = W.flags[k]; return v === 1 || v === true || v > W.t; };   // a switch with `lasts` sets a flag until a time
  const share = () => { let a = 0, n = 0; Q.lights.forEach((l, i) => { if ((l.kind === 'panel' || l.kind === 'strip') && !(l.flag && !lit(l.flag))) { n++; a += Math.min(1, slow[i] ?? 1); } }); return n ? a / n : 1; };   // how much of the ceiling is on
  // how bright the floor is at a point, to half a tile, with the lights as they have been for the last second
  const bright = (x, y) => { const m = Q.lm || (Q.lm = new Map()), a = Math.floor(x * 2), b = Math.floor(y * 2), k = b * 999 + a; let v = m.get(k); if (!v) m.set(k, v = N.reach(Q, (a + .5) / 2, (b + .5) / 2, Math.max(floorZ(x, y), -1) + .3)); return N.bright(v, slow); };

  // ---- the flashlight: anything within the beam that nothing waist high is in front of
  const BEAM = [10.5, .46], lamp = () => W.me.on && W.me.lamp > 0 && !end ? (W.me.lamp < 25 && H.hash(Math.floor(vt * 16), 2) < .35 ? .35 : 1) : 0;
  const clearTo = (x, y, ch) => { const dx = x - W.me.x, dy = y - W.me.y, r = Math.hypot(dx, dy), i = ((Math.round(Math.atan2(dy, dx) / Math.PI / 2 * N.RAYS) % N.RAYS) + N.RAYS) % N.RAYS; return r < rays[i * 2 + ch] + .5; };
  const beam = (x, y) => { const k = lamp(); if (!k) return 0; const r = Math.hypot(x - W.me.x, y - W.me.y); if (r > BEAM[0]) return 0; const a = N.apart(aim, Math.atan2(y - W.me.y, x - W.me.x)); return a > BEAM[1] || !clearTo(x, y, 1) ? 0 : k * (1 - r / BEAM[0]) ** 2 * (1 - (a / BEAM[1]) ** 2) * 1.5; };
  const sees = (x, y) => { if (!Q.th.view || vk < .2) return true; const r = Math.hypot(x - W.me.x, y - W.me.y); return r < 2.1 || clearTo(x, y, 0) && (r < 3 || N.apart(aim, Math.atan2(y - W.me.y, x - W.me.x)) < 1.9); };
  H.torch = () => {
    const m = W.me; if (pose || end || mode !== 'play') return; H.sound && H.sound.tick(); dirty = 1; if (m.on) { m.on = 0; sceneFact('torch', false); return; } if (!B.count(m, 'torch')) { H.ui.toast('You have no flashlight'); return; }
    if (m.lamp <= 0) { if (!B.spend(m, 'battery')) { H.ui.toast('Dead. It needs a battery'); return; } m.lamp = CELL; H.ui.toast('New battery'); } m.on = 1; sceneFact('torch', true);
  };

  // ---- sitting down, hiding, getting up
  const REST = () => Q.th.risk ? 'hide' : 'sleep', up = () => { if (pose && pose.k !== 'wake') pose = { k: 'wake', f: pose.k === 'hide' || pose.to === 'hide' ? 3 / 7 : 0 }; auto = null; };
  const sit = (p, k) => { auto = null; W.me.on = 0; W.me.dir = p.dir ?? W.me.dir; pose = { k: 'down', to: k || REST(), f: 0, cover: !!p.s }; };
  const settle = p => { const pts = N.route(Q, W.me, p, { near: .3 }); if (pts) auto = { pts: [...pts.slice(1), [p.x, p.y]], k: 0, p, n: 0 }; else sit(W.me); };
  H.hide = () => { if (mode !== 'play' || talk || end || fading || C.state.carry) return; if (pose || auto) { up(); return; } const p = N.rest(Q, W.me, true); Math.hypot(p.x - W.me.x, p.y - W.me.y) < 1 && p.s ? settle(p) : sit({}); };
  const tuck = (p = N.rest(Q, W.me, !!Q.th.risk)) => { Object.assign(W.me, { x: p.x, y: p.y, z: floorZ(p.x, p.y), dir: p.dir }); pose = { k: REST(), f: 0, cover: !!p.s }; };   // already there, as on the menu

  // ---- what an entity can know about you
  const doing = { moving: 0, run: 0, slow: 0 };
  const know = () => { const R0 = H.rng(H.str(W.room) ^ W.seed ^ Math.floor(W.t * 10)); return { W, q: Q, t: W.t, lit: bright, rand: R0, out: (k => k && W.t > k.s + 6 && W.t < k.e - 4 ? k.s : 0)(H.blackout(W.room, Q.th, W.t, W.seed)), me: { x: W.me.x, y: W.me.y, aim, ...doing, torch: lamp() > 0, safe: !!(pose && pose.k === 'hide' && pose.cover), gone: !!(end || fading) } }; };
  const heard = {
    turned() { H.sound && H.sound.turned(); },
    shed(b, ps) { for (const p of ps || []) W.floor[W.room].push({ ...p, x: Math.round((b.x + (Math.random() - .5) * .7) * 100) / 100, y: Math.round((b.y + (Math.random() - .5) * .7) * 100) / 100 }); lay(); dirty = 1; },
    reached(b) {                                      // what happens depends on what it was
      if (end || fading || mode !== 'play') return; C.caught(Q); const m = W.me, pack = m.pack; m.on = 0; talk = null; H.ui && H.ui.clear(); H.sound && (H.sound.caught(b.k), H.sound.dread(0)); dirty = 1;
      if (b.k === 'smiler') { end = { k: 'smiler', t: 0, len: 5.6, words: ['You are somewhere else.', pack ? 'Your backpack is not.' : 'You did not walk here.'] }; if (pack) { W.floor[W.room].push({ ...pack, x: Math.round(m.x * 100) / 100, y: Math.round(m.y * 100) / 100 }); m.pack = null; } b.mode = 'gone'; b.heat = 0; b.until = W.t + 90; end.to = elsewhere(); }
      else { const has = [...(b.has || []), ...m.inv, ...(pack ? [pack] : [])]; end = { k: b.k, t: 0, len: 5.2, words: ['It has your suit now.', has.length ? 'And everything you were carrying.' : 'It is learning how you walk.'], to: H.order[0] }; Object.assign(b, { wears: look(), has, off: W.t + D.KINDS.stealer.worn, hun: .05, mode: 'stand', until: W.t + 6 }); m.inv = []; m.pack = null; m.lamp = 0; W.died = (W.died || 0) + 1; wander(b); }
    }
  };
  // it walks on. Half the time it is in the next room when you come back
  const wander = b => { const next = Q.spots.filter(s => s.to && H.get(s.to) && H.get(s.to).level in D.KINDS.stealer.levels).map(s => s.to); if (!next.length || Math.random() < .5) return; const to = next[Math.floor(Math.random() * next.length)], L = W.life[W.room].list; L.splice(L.indexOf(b), 1); b.lost = 1; (W.life[to] || (W.life[to] = { t: W.t - 999, n: -1, list: [] })).list.push(b); };
  // another level, and one you can walk home from without a key
  const elsewhere = () => { const ids = H.order.filter(id => !H.rooms[id].dev && !H.rooms[id].inner), out = Object.fromEntries(ids.map(id => [id, H.layout(H.rooms[id]).spots.filter(s => s.to && !s.key && (!s.need || W.flags[s.need])).map(s => s.to)])), home = new Set([ids[0]]); for (let k = 0; k < ids.length; k++) for (const id of ids) if (out[id].some(t => home.has(t))) home.add(id); const l = ids.filter(id => home.has(id) && H.rooms[id].level !== Q.room.level); return l[Math.floor(Math.random() * l.length)] || ids[0]; };
  const vis = (l, x, y, z) => N.vis(Q, l, x, y, z);
  const vs = new Float32Array(H.MAXL);

  function tick(dt) {
    advance(dt);
    if (mode === 'play' && H.ui.bagOn && !bagWas) sceneFact('pack');
    bagWas = H.ui.bagOn;
    const from = H.ui.bagFrom;
    if (from && !H.holds().near.some(h => h.key === from)) H.ui.bag(false);
    for (const rule of [...reach]) if (reach.has(rule) && (rule.q !== Q || !canUse(rule.spot))) { reach.delete(rule); rule.close(); }
  }
  function advance(dt) {
    vt += dt; if (mode === 'open') { opening(dt); return; } if (intro && intro.left !== null) intro.tick(dt); if (paused) return;
    W.t += dt; const m = W.me; if (mode === 'menu') { const was = sign; sign += dt; if (was < 0 && sign >= 0 && H.sound) H.sound.power(); } else { W.play += dt; pan = Math.max(0, pan - dt / 1.9); idle += dt; }
    pw = Q.lights.map((l, i) => power(l, i) * D.sceneLight(Q, i, W.flags)); if (Q.room.redshift) redden(dt); pw.forEach((v, i) => { slow[i] = (slow[i] ?? v) + (v - (slow[i] ?? v)) * Math.min(1, dt * 2.2); });
    if (end) { end.t += dt; if (!end.done && end.t > 1.95) { end.done = 1; H.enter(end.to); tuck(); pose.k = 'sleep'; pan = 0; vk = 0; } if (end.t > end.len) { end = null; fade = 0; fading = { d: 1 }; up(); save(); } else return; }
    if (fading && !(intro && intro.left !== null)) { fade += fading.d * dt * 2.6; if (fade <= 0 && fading.d < 0) { fade = 0; H.enter(fading.to, fading.at); fading.d = 1; } if (fade >= 1 && fading.d > 0) { fade = 1; fading = null; } }
    let ix = joy.x, iy = joy.y; const on = (...k) => k.some(q => keys.has(q)); if (on('ArrowLeft', 'KeyA')) ix--; if (on('ArrowRight', 'KeyD')) ix++; if (on('ArrowUp', 'KeyW')) iy--; if (on('ArrowDown', 'KeyS')) iy++;
    const started = mode === 'play', push = Math.hypot(joy.x, joy.y), asked = started && Math.hypot(ix, iy) > .01; if (asked) { idle = 0; if (auto) auto = null; if (pose && (pose.k === 'sleep' || pose.k === 'hide')) up(); }
    if (idle > AFK && !C.state.carry && !pose && !auto && !talk && !fading && !H.ui.bagOn) { idle = 0; settle(N.rest(Q, m, !!Q.th.risk)); }
    if (ride && started && !end) { riding(dt); m.z = ride ? m.z : floorZ(m.x, m.y); camera(); hover = null; return; }
    const free = started && !talk && !pose && !(fading && fading.d < 0), wary = held || H.touch && push > .05 && push < .62 && ghosts.some(b => b.k !== 'guide' && b.sure > .5), run = !wary && !auto && (on('ShiftLeft', 'ShiftRight') || push > .92);
    let dx = free ? ix + iy : 0, dy = free ? iy - ix : 0;
    if (auto && free) { const p = auto.pts[auto.k], x = p && p[0] - m.x, y = p && p[1] - m.y; if (!p || auto.n++ > 900) sit(auto.p); else if (Math.hypot(x, y) < .07) auto.k++; else { dx = x; dy = y; } }
    paddling = Math.hypot(dx, dy) > .01; const carried = started && C.frame(Q, dt, dx, dy); flow(carried, dt); if (carried) dx = dy = 0;
    // where you are looking: the cursor when it matters, otherwise where you are going
    const [fx, fy] = px(m.x, m.y, m.z), seen = ghosts.filter(b => b.k !== 'guide' && b.sure > .5).sort((a, b) => dist(a) - dist(b))[0]; let want = N.turn(m.dir); if (started && !pose) { if (!H.touch && mouse.x >= 0 && (held || lamp())) { const u = (mouse.x + cam[0] - fx) / H.HW, v = (mouse.y + cam[1] - fy + 18) / H.HH; if (Math.hypot(u, v) > .4) want = Math.atan2(v - u, u + v); } else if (wary && H.touch && seen) want = Math.atan2(seen.y - m.y, seen.x - m.x); }
    aim += Math.atan2(Math.sin(want - aim), Math.cos(want - aim)) * Math.min(1, dt * 11);
    const l = Math.hypot(dx, dy), wade = Q.th.wz !== undefined && m.z < Q.th.wz - .05; let moved = 0, back = 1;
    const before = { x: m.x, y: m.y };
    if (l > .01) { const k = Math.min(auto ? l : 9, (run ? 5.6 : wary ? 1.75 : 3.1) * (wade ? .62 : 1) * dt) / l; moved = move(dx * k, dy * k); if (!wary) m.dir = N.dir(dx, dy); }
    let drift = 0;
    if (started && !pose && !carried && Q.room.flows) {
      const [x, y] = C.current(Q, m.x, m.y, W.flags, W.t);
      if (x || y) drift = move(x * dt, y * dt);
    }
    if (!carried && !pose && started && (wary || l <= .01 && lamp() && !H.touch && !auto)) { const t = N.turn(m.dir); if (N.apart(t, aim) > .5) m.dir = N.dir(Math.cos(aim), Math.sin(aim)); } if (wary && l > .01 && N.apart(Math.atan2(dy, dx), N.turn(m.dir)) > 1.7) back = -1;
    doing.moving = moved > .001; doing.run = doing.moving && run; doing.slow = wary;
    if (pose) {                                       // the six frames of getting up, backwards to sit down
      pose.f += dt; anim.k = pose.k === 'down' ? 'wake' : pose.k; if (pose.k === 'sleep') anim.c = [0, 1, 2, 3, 3, 2, 1, 0][Math.floor(pose.f * 2.1) % 8]; else if (pose.k === 'hide') anim.c = pose.f % 5 < 3.4 ? Math.floor(pose.f * 7) % 2 : 2 + Math.floor(pose.f * 2) % 2;
      else if (pose.k === 'wake') { anim.c = Math.min(5, Math.floor(pose.f * 7)); if (pose.f * 7 >= 6) { pose = null; anim = { k: 'idle', f: 0, c: 0 }; } } else { anim.c = 5 - Math.floor(pose.f * 8); if (anim.c < (pose.to === 'hide' ? 3 : 0)) { pose = { k: pose.to, f: 0, cover: pose.cover }; anim.k = pose.k; anim.c = 0; } }
    } else {
      const k = moved > .001 ? (run ? 'run' : 'walk') : 'idle'; if (k !== anim.k) { if (k === 'idle' || anim.k === 'idle') anim.f = 0; anim.k = k; }
      if (k === 'idle') { anim.f += dt; const q = anim.f % 4.2; anim.c = q > 4.05 ? 3 : [0, 1, 2, 1][Math.floor(q * 1.6) % 4]; } else { anim.f += back * moved * (run ? 2.75 : 3.55); anim.c = ((Math.floor(anim.f) % 8) + 8) % 8; }
    }
    stepD += moved; if (stepD > (run ? 1.45 : 1.12)) { stepD = 0; H.sound && H.sound.step(wade ? 'water' : Q.th.step, run); }
    const fz = carried ? m.z : floorZ(m.x, m.y); m.z += (fz - m.z) * Math.min(1, dt * 14); if (Math.abs(fz - m.z) < .01) m.z = fz;
    stir += ((wade ? (moved + drift > .001 ? 1 : .18) : 0) - stir) * Math.min(1, dt * 4);
    if (m.on) { m.lamp -= dt; if (!B.count(m, 'torch')) m.on = 0; else if (m.lamp <= 0) { m.lamp = 0; m.on = 0; H.ui.toast('The flashlight dies'); H.sound && H.sound.tick(); } }
    if (Q.th.view && (!near0 || Math.hypot(near0[0] - m.x, near0[1] - m.y) > .02) || lamp() && !near0) { near0 = [m.x, m.y]; N.rays(Q, m.x, m.y, rays); } else if (lamp() && Math.hypot(near0[0] - m.x, near0[1] - m.y) > .02) { near0 = [m.x, m.y]; N.rays(Q, m.x, m.y, rays); }
    vk += ((started && !(pose && pose.k !== 'wake') ? 1 : 0) - vk) * Math.min(1, dt * 2.5);
    // anyone else
    if (live()) H.net.onTick({ ...know().me, z: m.z, dir: m.dir, anim: [anim.k, anim.c || 0], look: look(), gone: !started || !!(end || fading) });
    else if (started && !fading) {
      const c = know();
      if (localScenes) {
        localScenes.enter(c); localScenes.walked(localPlayer(), before, Q, dt); localScenes.tick(c, dt);
      }
      D.tick(dt, c, heard); if (end) return;
      if (chase && W.t > chase.at) { if (W.room === chase.to) D.add(c, 'stealer', [chase.x, chase.y], { ...chase.b, x: chase.x, y: chase.y, z: floorZ(chase.x, chase.y), mode: 'hunt', saw: W.t, last: [m.x, m.y], a: 0 }); chase = null; H.sound && H.sound.door(); }
    }
    let dread = 0; ghosts = D.list(W); for (const b of ghosts) { const d = dist(b); b.sure = Math.max(0, Math.min(1, (b.sure || 0) + ((b.k === 'guide' ? guideVisible(b) : sees(b.x, b.y)) ? 5 : -4) * dt)); if (b.k === 'smiler') dread = Math.max(dread, (b.a || 0) * (b.mode === 'rush' ? 1 : b.mode === 'creep' ? .5 : .2) * Math.max(0, 1 - d / 12)); else { if (b.mode === 'hunt' || b.mode === 'turn') dread = Math.max(dread, .8); b.foot = (b.foot || 0) + (b.went || 0); if (b.foot > 1.3) { b.foot = 0; H.sound && d < 12 && H.sound.foot(Q.th.step, b.mode === 'hunt', 0, 1.1 * (1 - d / 12)); } } }
    if (H.sound) H.sound.dread(started ? dread : 0);
    near = null; let bd = 9, inGate = false;
    for (const s of Q.spots) { if (s.gate) { const q = s.gate; if (m.x > q[0] && m.y > q[1] && m.x < q[2] && m.y < q[3]) { inGate = true; if (armed && !fading && started && !carried) go(s.to, s.at); } continue; } const d = dist(s); if (d < s.r && d < bd) { bd = d; near = s; } }
    for (const t of things) { t.seen = sees(t.x, t.y); const d = dist(t); if (d < 1.1 && d < bd) { bd = d; near = t; } }
    const raft = C.spot(); if (raft && (C.state.carry?.raft || dist(raft) < bd)) near = raft;
    if (!inGate) armed = true;
    if (H.sound) { const b = beast(); H.sound.deep(b ? b[4] * Math.exp(-Math.hypot(b[0] + 3 - m.x, b[1] + 3 - m.y) / 7) : 0); }
    camera(); hover = started && !fading && !talk && !pose && !held && !(H.ui && H.ui.over()) ? pick(mouse.x, mouse.y) : null;
    if (started && (dirty ? (dirty += dt) > 2 : (W.t % 10) < dt)) save();
  }

  // ---- the opening, and the menu it turns into
  const press = { on: null, v: 0, at: -9 };      // holding to skip. on: what is held down, v: how far along, at: when something was last pressed
  const hush = how => { press.at = vt; if (how) press.on = how; }, loose = how => { if (!how || press.on === how) press.on = null; };
  function opening(dt) {
    if (intro.t !== null) { press.v = press.on ? press.v + dt / 1.1 : Math.max(0, press.v - dt * 3); if (press.v >= 1) { H.skip(); return; } } intro.tick(dt); if (!intro.on) toMenu(-1, 2.4);
  }
  let blend; const roomSound = (over = blend) => { if (H.sound) H.sound.room(Q.th, Q.lights.length, Q.room.music || Q.th.music, undefined, over); };      // blend: seconds for the music to change, while the opening hands over
  const toMenu = (t, over) => { mode = 'menu'; sign = t; pan = 1; press.on = null; press.v = 0; fade = 0; fading = { d: .36, lids: 1 }; blend = over; if (resumeRoom) { const resume = resumeRoom; resumeRoom = null; resume(); } else roomSound(); blend = undefined; if (menuNotice) { const notice = menuNotice; menuNotice = null; notice(); } };
  const wakeSound = () => { if (H.sound) { H.sound.start(); H.useSet(); } };
  H.skip = () => {                                     // before the click: the children start spelling. After it: the menu. Only holding Space gets here then, see press
    if (mode !== 'open') return; if (intro.t === null && !H.set.skip) { intro.go(); wakeSound(); return; }
    intro.end(.32); toMenu(-1, 1); wakeSound();
  };
  H.pause = on => { if (mode !== 'play' || end) return; paused = on; if (on) { C.stopHolding(); H.voice.hold(false); H.entityVoice.hold(false); } keys.clear(); held = false; if (on) H.front.open('main'); if (H.sound) { H.sound.dread(0); } if (on) save(); };
  H.leave = () => {                                    // from the pause menu back to the title. You lie down where you are, and Play picks you up again
    if (mode !== 'play' || end) return; if (C.state.carry) { H.pause(false); H.ui.toast('Get off first'); return; } if (ride) { [W.me.x, W.me.y] = ride.pts[ride.pts.length - 1]; ride = null; unstick(); W.me.z = floorZ(W.me.x, W.me.y); } W.me.on = 0; save(); paused = false; mode = 'menu'; saved = true; talk = auto = null; held = mapOn = false; keys.clear(); H.ui.close(); pose = { k: REST(), f: 0 };
    sign = -.3; pan = 1; intro.bars = 0; fade = 0; fading = { d: 1 }; H.front.open('main');
  };
  // something very large on a slow crossing. Worked out from the clock alone, so it is in the same place for everyone
  const beast = () => { const b = Q.room.beast; if (!b) return null; const n = Math.floor(W.t / b.every), k = (W.t / b.every - n) * b.every / b.takes; if (k > 1) return null; const [p, q] = n & 1 ? [b.to, b.from] : [b.from, b.to], s = (H.hash(n, 5, 3) - .5) * b.stray, dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return [p[0] + dx * k - dy / l * s, p[1] + dy * k + dx / l * s, dx / l, dy / l, Math.min(1, k * 6, (1 - k) * 6)]; };
  const frameState = () => {
    const A = g.LOOKS[look()], m = W.me, [fx, fy] = px(m.x, m.y, m.z), on = Q.th.fails ? share() : 1, amb = Q.th.amb.map(c => c * (.26 + .74 * on)), ok = canUse(hover), hs = hover && !hover.pile ? Q.spots.indexOf(hover) + 1 : 0, k = lamp(); Q.lights.forEach((l, i) => { const t = vis(l, m.x, m.y, Math.max(m.z, 0) + 1.2); vs[i] += (t - vs[i]) * .3; });
    const glow = Q.th.sight || (on < .98 ? [.060, .062, .070, 3.6].map((v, i) => i < 3 ? v * (1 - on) : v) : null);
    const folk = ghosts.filter(b => (b.a ?? 1) * (b.sure || 0) > .03).map(b => { const v = D.look(b, vt), t = b.k === 'smiler' ? 0 : beam(b.x, b.y); return { ...v, being: b.id, x: b.x, y: b.y, z: b.z, foot: px(b.x, b.y, b.z), a: (b.a ?? 1) * b.sure * (b.k === 'smiler' && lamp() && beam(b.x, b.y) > .3 ? .55 : 1), vis: Q.lights.map(l => vis(l, b.x, b.y, Math.max(b.z, 0) + 1.2)), plus: [t * 1.0, t * .94, t * .8].map(q => q * 1.5 + (1 - on) * .02 + (b.lamp ? .12 : 0)) }; });
    if (live()) for (const o of H.net.others(W.room)) {
      o.sure = Math.max(0, Math.min(1, (o.sure || 0) + (sees(o.x, o.y) ? .3 : -.25))); if (o.sure < .03) continue;
      const A2 = g.LOOKS[o.look] || g.LOOKS.hazmat, t = beam(o.x, o.y), p = K.pose(Q, o.id, o, vt);
      folk.push({ look: H.dress(p ? p.look : o.look, o.outfit), ride: p ? p.ride : 0, cell: p ? p.cell : [(A2[o.anim[0]] || A2.idle)[0] + (o.anim[1] || 0), o.dir], x: o.x, y: o.y, z: o.z + (p ? p.lift : 0), foot: px(o.x, o.y, o.z + (p ? p.lift : 0)), a: o.sure, vis: Q.lights.map(l => vis(l, o.x, o.y, Math.max(o.z, 0) + 1.2)), plus: [t, t * .94, t * .8].map(q => q * 1.5), tint: H.dressTint(o.outfit, o.tint), name: o.name, col: o.col, player: o.id, outfit: o.outfit });
    }
    const mine = K.pose(Q, 'me', { look: look(), x: m.x, y: m.y, dir: m.dir, carry: C.state.carry, raft: C.state.carry?.raft, seat: C.state.carry?.seat || 0, busy: C.state.carry?.raft ? paddling : undefined }, vt); folk.push(...K.things(Q, vt, Math.min(.1, Math.max(0, vt - drawn)), m, W.flags, px, (x, y, z) => Q.lights.map(l => vis(l, x, y, z)), C.state.carry?.raft)); drawn = vt;
    const wear = live() && H.outfit ? H.outfit.mine() : null;
    return { cam, t: vt, stir, look: H.dress(mine ? mine.look : look(), wear), ride: mine ? mine.ride : 0, tint: live() ? H.dressTint(wear, H.net.tint) : null, beast: beast(), hot: hs, hotNear: ok, amb, sight: glow, lc: Q.lights.flatMap((l, i) => l.c.map(c => c * pw[i])), vis: [...vs].slice(0, Q.lights.length), em: [1, ...Array.from({ length: H.MAXL }, (_, i) => pw[i] ?? 0)], hero: [m.x, m.y, m.z + (mine ? mine.lift : 0)], cell: mine ? mine.cell : [A[anim.k][0] + (anim.c || 0), m.dir], foot: mine ? px(m.x, m.y, m.z + mine.lift) : [fx, fy], fade: end ? 0 : fading && fading.lids ? 1 : fade, lid: fading && fading.lids ? fade * fade * (3 - 2 * fade) : 1,
      rays: near0 ? rays : null, view: [near0 ? (Q.th.view || 0) * vk : 0, aim, 0, 0], torch: [aim, near0 ? k : 0, ...BEAM], folk,
      things: things.filter(t => t.seen !== false).map(t => { const b = beam(t.x, t.y) * .9; return { ...t, sx: t.a - cam[0], sy: t.b - cam[1], hot: t === hover ? (ok ? 2 : 1) : 0, L: [0, 1, 2].map(c => amb[c] * 1.8 + b + (glow ? glow[c] * Math.max(0, 1 - dist(t) / glow[3]) ** 2 : .05) + t.w.reduce((s, w, i) => s + w * pw[i] * Q.lights[i].c[c], 0)) }; }) };
  };
  const headAt = b => { const [x, y] = px(b.x, b.y, b.z ?? 0); return [x - cam[0], y - cam[1] - g.LOOKS.hazmat.ay]; };
  function sceneUI(frame) {
    const actors = D.list(W);
    let line = speech;
    for (const b of actors) if (b.say && (!line || b.say.id > line.say.id)) line = { e: b.id, name: b.name, say: b.say };
    const b = line && actors.find(b => b.id === line.e);
    const bubble = line && W.t < line.say.end + 4 && {
      ...line.say, speaker: line.e, name: line.name, elapsed: Math.max(0, W.t - line.say.at),
      anchor: b && guideVisible(b) && (b.a ?? 1) > .15 ? headAt(b) : null
    };
    const peers = live() ? H.net.others(W.room) : [];
    const marks = [];
    for (const [id, p] of pings) {
      if (vt >= p.until) { pings.delete(id); continue; }
      const at = id === (live() ? H.net.id : 'me') ? W.me : peers.find(o => o.id === id) || p;
      if (Number.isFinite(at.x) && guideVisible(at)) marks.push(headAt(at));
    }
    const placed = o => ({
      x: o.foot[0] - cam[0], y: o.foot[1] - cam[1] - (g.LOOKS[o.look] || g.LOOKS.hazmat).ay + 3,
      a: o.a * frame.fade
    });
    const names = frame.folk.filter(o => o.name).map(o => ({
      ...placed(o), name: o.name, col: o.col, guide: o.guide
    }));
    const speakers = [], threshold = H.voiceThreshold;
    const add = (speaker, level, figure) => {
      if (level > threshold) speakers.push({ ...speaker, level, head: figure && placed(figure) });
    };
    const sending = H.voice.sending || H.entityVoice.sending;
    const micLevel = Math.max(H.voice.myLevel(), H.entityVoice.myLevel());
    add({ col: H.net.col }, micLevel, { foot: frame.foot, look: frame.look, a: 1 });
    for (const o of live() ? H.net.others() : []) {
      const level = H.voice.level(o.id);
      if (level <= threshold) continue;
      const figure = frame.folk.find(f => f.player === o.id && guideVisible(f));
      add({ name: o.name, label: figure?.name, col: o.col }, level, figure);
    }
    const lines = new Map();
    for (const b of actors) {
      if (b.k === 'guide' && b.say && W.t >= b.say.at && W.t < b.say.end) {
        lines.set(b.id, { name: b.name, level: .035 + .02 * Math.sin(vt * 21), room: W.room });
      }
    }
    if (speech && W.t >= speech.say.at && W.t < speech.say.end && !lines.has(speech.e)) {
      lines.set(speech.e, { name: speech.name, level: .035 + .02 * Math.sin(vt * 21), room: W.room });
    }
    const playback = new Map();
    for (const sound of H.entityVoice.speakers()) {
      const prior = playback.get(sound.id);
      if (!prior || prior.level < sound.level) playback.set(sound.id, sound);
    }
    for (const [id, sound] of playback) lines.set(id, { ...lines.get(id), ...sound });
    for (const [id, sound] of lines) {
      if (sound.level <= threshold) continue;
      const cast = W.life[sound.room]?.list.find(actor => actor.id === id);
      const figure = sound.room === W.room && frame.folk.find(f => f.being === id && guideVisible(f));
      const guide = cast?.k === 'guide' || (!cast && typeof id === 'string' && id.startsWith('scene:'));
      add({ id, name: sound.name || cast?.name || D.KINDS[cast?.k]?.name || (guide ? 'Guide' : 'Skin-Stealer'),
        label: figure?.name, guide, hostile: !guide }, sound.level, figure);
    }
    return { bubble, pings: marks, names, speakers, sending, micLevel };
  }
  function draw() {
    const started = mode === 'play', where = { level: Q.room.level, name: Q.room.name, time: W.play };
    if (mode === 'open') { intro.draw(zoom); drawFront({ open: 1, since: intro.t, shown: intro.shown, bars: intro.bars, hold: press.v, nudge: vt - press.at, t: vt }); cursor('point'); return; }
    const frame = frameState(); if (intro.left !== null) intro.draw(zoom); else R.draw(Q, frame); if (!H.ui) return; if (!started || paused) { drawFront({ title: sign >= 0 ? sign : null, bars: intro.bars, pause: paused, saved, where, t: vt }); cursor('point'); return; }
    const s = near && near !== hover && !talk && !fading && !pose && !H.ui.bagOn ? near : null, p = s && (s.pile ? px(s.x, s.y, s.z + .9) : px(s.mx ?? s.x, s.my ?? s.y, s.z)), ok = canUse(hover), m = W.me, left = Math.ceil(m.lamp / 60);
    H.ui.draw({ ...sceneUI(frame), map: mapOn && { room: W.room, me: [m.x, m.y], t: vt, case: Object.entries(W.floor).flatMap(([r, l]) => l.filter(q => q.i === 'suitcase').map(q => ({ room: r, x: q.x, y: q.y })))[0] }, mark: p && [p[0] - cam[0], p[1] - cam[1]], t: vt, end, rest: !!pose, torch: B.count(m, 'torch') ? { on: m.on, k: m.lamp / CELL, left: m.lamp > 0 ? `about ${left} min left` : 'no battery' } : null, stays: stays(), stick: joy.on && { x: joy.ox, y: joy.oy, dx: joy.dx, dy: joy.dy }, tip: hover && { t: label(hover), sub: !ok ? 'Too far away' : hover.to && W.seen[hover.to] ? 'To ' + H.get(hover.to).name.toLowerCase() : verb(hover), off: !ok } }); cursor(H.ui.over() ? 'point' : hover ? (ok ? 'use' : 'far') : 'point');
  }

  // ---- cursor: drawn at the game's own pixel size
  const ARROW = ['k.........', 'kk........', 'kwk.......', 'kwwk......', 'kwwwk.....', 'kwwwwk....', 'kwwwwwk...', 'kwwwkkkk..', 'kwkwk.....', 'kk.kwk....', 'k..kwk....', '....kk....'], HAND = ['...kk.......', '..kwwk......', '..kwwk......', '..kwwkkk....', '..kwwkwwkk..', '..kwwkwwkwk.', 'kkkwwwwwwwwk', 'kwwkwwwwwwwk', '.kwwwwwwwwwk', '.kwwwwwwwwwk', '..kwwwwwwwk.', '...kwwwwwk..', '...kkkkkkk..'];
  let cur = '', curs = {};
  function cursor(k) { if (k === cur) return; cur = k; $('#view').style.cursor = curs[k] || 'crosshair'; }
  function makeCursors(S, d) { const mk = (art, w, hx, hy) => { const c = document.createElement('canvas'); c.width = art[0].length * S; c.height = art.length * S; const x = c.getContext('2d'); art.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = ch === 'k' ? '#0c0a10' : w; x.fillRect(i * S, j * S, S, S); } })); return `image-set(url(${c.toDataURL()}) ${d}x) ${Math.round(hx * S / d)} ${Math.round(hy * S / d)}, crosshair`; }; curs = { point: mk(ARROW, '#f7e9c4', 0, 0), use: mk(HAND, '#ffe69a', 3, 0), far: mk(HAND, '#8f8688', 3, 0) }; cur = ''; }

  // the opening stands one whole step closer
  let close = 0; const zoom = n => { if (n === close) return; close = n; const d = g.devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), S = Math.round(H.px * d) + n; R.lens(Math.ceil(w / S), Math.ceil(h / S), S); };
  function fit() {
    const d = g.devicePixelRatio || 1, w = Math.round(innerWidth * d), h = Math.round(innerHeight * d), S = Math.max(1, Math.ceil(d - .01), w < h ? Math.ceil(w / 800) : 1, Math.floor(Math.min(w / 592, h / 350))), VW = Math.ceil(w / S), VH = Math.ceil(h / S);
    R.resize(VW, VH, S); for (const c of document.querySelectorAll('canvas')) { c.style.width = VW * S / d + 'px'; c.style.height = VH * S / d + 'px'; } if (H.ui) H.ui.resize(VW, VH); H.px = S / d; close = 0; if (intro) intro.far = VW < 540 && S > 1 ? -1 : 0; makeCursors(S, d); if (Q) camera();
  }

  // ---- saving: this browser only, and the game still runs where storage is not allowed
  function save() { dirty = 0; if (H.net && H.net.used) { H.net.save(); return; } if (H.TEST && !H.TEST_SAVE) return; try { localStorage.setItem(SAVE, JSON.stringify({ ...W, flags: C.savedFlags(W.flags) })); } catch (e) { } }
  function load() { if (H.TEST && !H.TEST_SAVE) return false; try { const s = JSON.parse(localStorage.getItem(SAVE)); if (!s || s.v !== W.v) return false; H.world(s.seed); if (!H.get(s.room)) return false; for (const l of [s.me.inv, s.me.pack ? s.me.pack.inv : [], ...Object.values(s.store), ...Object.values(s.floor)]) for (let i = l.length - 1; i >= 0; i--) if (!H.items[l[i].i]) l.splice(i, 1); const f = fresh(), old = s.me.lamp === undefined; s.play ??= s.t; s.life ??= {}; s.me = { ...f.me, ...s.me, on: 0 }; if (old) s.gift = 1; Object.assign(W, s); H.scenes?.clean(W); for (const id in W.seen) found(id, H.rooms[id]); return true; } catch (e) { return false; } }
  H.save = save; H.load = load;
  const gift = () => { if (!W.gift) return; delete W.gift; drop({ i: 'torch', n: 1 }); drop({ i: 'battery', n: 2 }); lay(); };   // a save from before there were flashlights
  H.restart = () => H.net?.restart();
  H.begin = anew => {
    if (mode === 'open' || mode === 'play' && !anew || anew && (H.online || H.net?.used)) return;
    if (anew) {
      // Reboot through the offline start so room, co-op timers and UI all start fresh.
      mode = 'menu'; paused = true;                   // pagehide must not save the old run
      try { localStorage.removeItem(SAVE); } catch (e) { }
      const next = new URL(location.href);
      for (const k of ['room', 'at', 'seed']) next.searchParams.delete(k);
      next.searchParams.set('offline', 'play'); location.replace(next.href); return;
    }
    mode = 'play'; paused = false; idle = 0; saved = true;
    wakeSound(); up(); H.ui && H.ui.title(Q.room.level, Q.room.name, true); save();
  };

  H.boot = async () => {
    localScenes = makeLocalScenes();
    for (const id of H.scenes?.audio() || []) H.entityVoice.audioTime(id);
    H.touch = matchMedia('(hover: none) and (pointer: coarse)').matches;      // until the first click or tap says otherwise
    const img = s => new Promise((a, b) => { const i = new Image(); i.onload = () => a(i); i.onerror = b; i.src = s; });
    R = H.Renderer($('#view')); if (!R) { $('#fail').hidden = false; return; }
    H.R = R; H.figures(); const pic = s => typeof s === 'string' ? img(s) : s; for (const k in g.LOOKS) R.addLook(k, ...await Promise.all([pic(g.LOOKS[k].color), pic(g.LOOKS[k].normal)]));
    const sheet = H.iconSheet(); R.setIcons(sheet); H.ui = H.UI($('#ui'), sheet); H.front = H.Front(H.ui); H.loadSet(); H.voice.load(); if (H.Sound) { H.sound = H.Sound(); H.useSet(); } intro = H.Intro(R); H.intro = intro; fit();
    const q = new URLSearchParams(location.search), want = q.get('room'), offlinePlay = q.get('offline') === 'play', NT = H.net;
    const show = !offlinePlay && (H.TEST ? q.has('intro') : !want);
    if (NT) NT.on('split', d => {
      if (d.room !== W.room || mode !== 'play' || end || fading || !d.participant) return;
      const s = Q.spots.find(s => s.id === d.id); if (!s) return; const all = s.split.wait ?? 20, two = d.n > 1;
      if (d.canPick) H.ui.deal({ key: d.id, title: 'Enough for two. Nobody sees what you pick.', left: d.left, all, note: two ? 'They have their hand on it too.' : 'Nobody else has opened it yet.', opts: [['Share', 'Half each. Nothing, if they take it all.', () => C.pick(d.id, 'share')], ['Take it all', 'All of it, if they share. Nothing, if you both take.', () => C.pick(d.id, 'take')]] });
      else if (!d.done) H.ui.deal({ key: d.id, title: two ? 'You have picked. They have not.' : 'You have picked. Waiting for a second hand.', left: d.left, all });
      else {
        const was = H.ui.dealOn; H.ui.deal(null); if (!was && !canUse(s)) return; const open = () => { if (d.loot.length && canUse(s)) H.ui.bag(true, d.id); };
        if (was && d.how === 'lost') { H.sound && H.sound.splash && H.sound.splash(.6); say('You both pull. The lid comes off in your hands, and all of it goes over the edge into the water.'); }
        else if (was && d.how === 'robbed') say('You shared. They took all of it.'); else { open(); H.ui.toast({ shared: 'You both shared', all: 'They shared. You took all of it', half: 'Your half' }[was ? d.how : ''] || (d.loot.length ? '' : 'Empty')); }
      }
    }).on('claim', d => { if (d.room === W.room && !d.got) H.ui.toast('Nothing taken'); });
    if (NT) for (const kind of ['npc-line', 'npc-card', 'npc-stop', 'ping']) NT.on(kind, d => scenePacket(kind, d));
    H.online = !!NT && !q.has('offline') && (!H.TEST || q.has('net'));
    if (show && H.online) mode = 'open';
    saved = !want && load(); if (q.get('seed')) W.seed = +q.get('seed'); H.world(W.seed); H.enter(want && H.get(want) ? want : saved ? W.room : H.order[0], q.get('at'), saved); gift(); if (!want) tuck(); else pan = 0;
    let name, token;
    try { name = localStorage.getItem('hum-name'); token = localStorage.getItem('hum-token'); } catch (e) { }
    const reload = offline => {
      const next = new URL(location.href); next.searchParams.delete('name'); next.searchParams.delete('s');
      if (offline) { next.searchParams.set('offline', 'play'); next.searchParams.delete('net'); }
      else next.searchParams.delete('offline');
      location.replace(next.href);
    };
    H.playOffline = () => { if (H.online) { if (live()) save(); reload(true); } else H.begin(); };
    H.signOut = () => {
      if (live()) save();
      try { localStorage.removeItem('hum-token'); localStorage.removeItem('hum-name'); } catch (e) { }
      reload(false);
    };
    if (show) { mode = 'open'; intro.lead = over => { if (!resumeRoom) roomSound(over); }; intro.open(); if (H.sound && !H.TEST) try { const C = g.AudioContext || g.webkitAudioContext, a = new C(); setTimeout(() => { if (a.state === 'running' && H.set.skip) H.skip(); a.close(); }, 250); } catch (e) { } } else sign = 9;
    if (offlinePlay) {
      const next = new URL(location.href); next.searchParams.set('offline', ''); history.replaceState(null, '', next); H.begin();
    }
    if (H.online) {
      name = (!token && q.get('name')) || name || '';
      const notice = f => { if (mode === 'open') menuNotice = f; else f(); };
      const say = s => { if (mode !== 'open') H.ui.toast(s); }, local = /^https?:$/.test(location.protocol) && (location.port || location.host === new URL(H.SERVER).host);
      const friend = g.desktop?.server, url = friend ? new URL('ws', friend).href.replace(/^http/, 'ws') : local ? `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws` : H.SERVER;
      const api = H.sessionServer(url), invite = q.get('s');
      H.sessions = !friend && (!local || new URL(url).host === new URL(H.SERVER).host || q.has('sessions'));      // a local server runs sessions only when it is front.js: add ?sessions to try one
      const lastKey = 'hum-session:' + new URL(url).host;
      try { H.lastSession = H.sessionCode(localStorage.getItem(lastKey)); } catch (e) { }
      let timer, pending, selected;
      const finish = () => { clearTimeout(timer); pending?.abort.abort(); pending = null; H.connecting = false; };
      const fail = (why = "Can't reach the server — Play offline") => {
        finish(); NT.close(); H.netMessage = why; notice(() => H.front.authDone());
      };
      H.cancelSignIn = () => { if (pending) { finish(); NT.close(); } };
      H.chooseSession = code => {
        if (live() || pending) return;
        selected = code;
        if (token) H.signIn({ name, token }, true);
        else notice(() => H.front.signIn(name));
      };
      H.signIn = async (credentials, automatic = false) => {
        if (live() || pending) return;
        const abort = new AbortController(), request = { automatic, abort };
        H.connecting = true; H.netMessage = ''; pending = request;
        timer = setTimeout(() => fail(), 12000);
        try {
          if (H.sessions) {
            if (selected === 'new') {
              const { code } = await api('/session', { method: 'POST', signal: abort.signal });
              if (pending !== request) return;
              selected = code;
            } else await api('/session/' + selected + '?join=1', { signal: abort.signal });
          }
          if (pending === request) NT.connect(url, credentials, selected);
        } catch (e) { if (pending === request) fail(H.sessions ? e.message : undefined); }
      };
      const resume = w => { H.front.authDone(); delete W.gift; H.enter(w.room, w.rest, !w.fresh); if (w.fresh) tuck(w.rest); save(); };
      NT.on('restarted', w => {
        H.entityVoice.stop();
        H.closet?.close(); H.ui.clear();
        mode = 'menu'; paused = false; saved = true; sign = 9; pan = 1;
        end = talk = fading = gone = null; fade = 1; held = mapOn = paddling = false; W.play = idle = 0;
        H.front.open('main'); resume(w); H.begin();
      }).on('welcome', w => {
        finish(); H.netMessage = '';
        name = w.name; token = w.token;
        if (NT.code) H.lastSession = NT.code;
        try { localStorage.setItem('hum-name', name); localStorage.setItem('hum-token', token); if (NT.code) localStorage.setItem(lastKey, NT.code); } catch (e) { }
        if (mode === 'open') resumeRoom = () => resume(w); else resume(w);
      }).on('denied', d => {
        const automatic = pending?.automatic;
        finish(); NT.close();
        if (d.code === 'token') { token = null; try { localStorage.removeItem('hum-token'); } catch (e) { } }
        notice(() => H.front.authError(d.why, automatic ? name : undefined));
      }).on('full', () => {
        finish(); NT.close(); H.netMessage = 'That world is full'; notice(() => H.front.authDone());
      }).on('floor', id => { if (Q && id === W.room) lay(); })
        .on('chat', m => say(`${m.name}: ${m.text}`)).on('join', p => say(`${p.name} joined`)).on('leave', p => p.name && say(`${p.name} left`))
        .on('error', async () => {
          const request = pending; if (!request) return;
          let why;
          if (H.sessions) try { await api('/session/' + selected + '?join=1', { signal: request.abort.signal }); } catch (e) { why = e.message; }
          if (pending === request) fail(why);
        })
        .on('close', () => { if (pending) { if (!H.sessions) fail(); } else if (NT.used) { H.netMessage = 'Lost the server'; notice(() => H.front.open('main')); if (mode === 'play') { mode = 'menu'; paused = false; keys.clear(); sign = 9; } } });
      if (H.sessions) {
        const code = H.sessionCode(invite?.trim().toUpperCase());
        if (code) H.chooseSession(code);
        else if (invite) H.netMessage = 'Enter a five-letter session code';
      } else if (token) H.signIn({ name, token }, true);
      else notice(() => H.front.signIn(name));
    }
    H.entityVoice.load();
    addEventListener('resize', fit); addEventListener('pagehide', () => { H.voice.stop(); H.entityVoice.stop(); if (mode === 'play') save(); });
    addEventListener('keydown', e => {
      if ($('#online-name').open || e.metaKey || e.ctrlKey || e.altKey) return; if (/^(Arrow|Space|Tab)/.test(e.code)) e.preventDefault(); if (e.repeat) return; const c = e.code;
      idle = 0; if (['ShiftLeft', 'ShiftRight'].includes(c) && mode !== 'play') return; if (mode === 'open') { H.touch = H.pad = false; if (intro.t !== null) { if (c === 'Space') hush('key'); } else if (['Space', 'Enter', 'NumpadEnter'].includes(c)) H.skip(); return; } if (mode === 'menu' || paused) { if (c === 'KeyN') H.sound && H.sound.mute(); else if (!H.front.key(c) && c === 'Escape' && paused) H.pause(false); return; } if (end) return;
      if (mode === 'play' && H.closet && H.closet.key(c)) return;
      if (c === 'KeyV') { H.voice.hold(true); H.entityVoice.hold(true); if (!H.entityVoice.enabled && ghosts.some(b => b.k === 'guide' && dist(b) < 9)) H.ui.toast('To talk to Brian: Settings, then "Characters and entities hear you"', 5); return; } if (H.ui.dealKey(c)) return; if (c === 'KeyG') ping(); else if (c === 'KeyN') H.sound && H.sound.mute(); else if (c === 'KeyM') H.mapToggle(); else if (c === 'Tab' || c === 'KeyI') { if (!talk) H.ui.bag(); } else if (c === 'Escape') { if (talk) H.ui.next(); else if (mapOn) mapOn = false; else if (!H.ui.close()) H.pause(true); } else if (c === 'KeyF') H.torch(); else if (c === 'KeyT' && live()) { H.voice.hold(false); H.entityVoice.hold(false); keys.clear(); const s = prompt('Say something'); if (s) H.net.chat(s); } else if (c === 'KeyC') H.hide(); else if (['KeyE', 'Space', 'Enter'].includes(c)) act(); else keys.add(c);
    });
    addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') loose('key'); if (e.code === 'KeyV') { H.voice.hold(false); H.entityVoice.hold(false); } }); const rest = () => { H.voice.hold(false); H.entityVoice.hold(false); held = false; loose(); keys.clear(); joy.x = joy.y = 0; joy.on = joy.at = null; }; addEventListener('blur', rest); document.addEventListener('visibilitychange', rest); addEventListener('contextmenu', e => e.preventDefault());
    // mouse: left uses, right lists. Touch: drag walks, tap uses, hold lists
    const at = e => [Math.floor(e.clientX / H.px), Math.floor(e.clientY / H.px)]; let last = { t: 0, x: 0, y: 0 }, timer = 0;
    addEventListener('pointerdown', e => {
      const [x, y] = at(e), n = performance.now(), dbl = n - last.t < 350 && Math.hypot(x - last.x, y - last.y) < 6, tch = e.pointerType !== 'mouse'; if (joy.at && joy.at.id !== e.pointerId) return; H.touch = tch; idle = 0; last = { t: dbl ? 0 : n, x, y }; mouse.x = x; mouse.y = y; if (mode === 'open') { H.pad = false; if (intro.t === null) H.skip(); else hush(tch && 'touch'); return; } if (end) return;
      if (H.ui.down(x, y, e.button, dbl)) { if (tch) timer = setTimeout(() => H.ui.hold(), 450); return; } if (mode !== 'play' || paused) return;
      if (tch) { joy.at = { id: e.pointerId, x, y }; timer = setTimeout(() => { if (joy.at && !joy.on) { joy.at = null; click(x, y, true); } }, 450); } else if (e.button === 0 || e.button === 2) click(x, y, e.button === 2);
    });
    addEventListener('pointermove', e => { const [x, y] = at(e); idle = 0; if (!(e.buttons & 2)) held = false; if (joy.at) { if (e.pointerId !== joy.at.id) return; const dx = x - joy.at.x, dy = y - joy.at.y, l = Math.hypot(dx, dy); if (!joy.on && l < 7) return; clearTimeout(timer); const k = Math.min(1, l / 26) / (l || 1); Object.assign(joy, { on: 1, dx: dx * k, dy: dy * k, x: dx * k, y: dy * k }); joy.ox = joy.at.x; joy.oy = joy.at.y; return; } mouse.x = x; mouse.y = y; H.ui.move(x, y); });
    const lift = e => { held = false; loose('touch'); clearTimeout(timer); const [x, y] = at(e); if (joy.at) { if (e.pointerId !== joy.at.id) return; const tap = !joy.on && e.type === 'pointerup'; joy.at = joy.on = null; joy.x = joy.y = 0; if (tap) click(x, y); } else H.ui.up(x, y); if (e.pointerType !== 'mouse') { mouse.x = mouse.y = -99; H.ui.move(-99, -99); } }; addEventListener('pointerup', lift); addEventListener('pointercancel', lift);
    addEventListener('wheel', e => { H.ui.wheel(e.deltaY); }, { passive: true });
    const pad = () => { const p = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); if (!p) return; const [x, y] = p.axes; if (Math.hypot(x, y) > .25) { joy.x = x; joy.y = y; joy.pad = 1; } else if (joy.pad) joy.x = joy.y = joy.pad = 0; const b = p.buttons[0] && p.buttons[0].pressed; if (!b && joy.b) loose('pad'); if (b && !joy.b) { if (mode === 'open') { H.pad = true; H.touch = false; if (intro.t === null) H.skip(); else hush('pad'); } else if (mode === 'menu' || paused) H.front.key('Enter'); else act(); } joy.b = b; };
    let t0 = performance.now(); const loop = n => { const dt = Math.min(.05, (n - t0) / 1000); t0 = n; pad(); tick(dt); H.voice.update(mode === 'play' && !end, Q, W.me);
      H.entityVoice.update(mode === 'play' && !paused && !end, Q, W.me);
      draw(); requestAnimationFrame(loop); };
    const add = { step: (n, dt = 1 / 60) => { for (let i = 0; i < n; i++) tick(dt); draw(); }, keys, joy, cam: () => cam, act, use, under: pick, click, point: (x, y) => { mouse.x = x; mouse.y = y; H.ui.move(x, y); }, near: () => near, things: () => things, canUse, blocked, floorZ, riding: () => ride, info: () => ({ fade, fading, talk: !!talk, armed, started: mode === 'play', hover, mode, paused, pose, end, aim, sign, held, pan, share: share(), auto: !!auto }), tuck, bright, know, caught: heard.reached, lamp, idle: v => { idle = v; }, clock: () => vt };
    for (const k in add) { if (k in H) throw Error(`HUM.${k} is already something else`); H[k] = add[k]; }
    if (!H.TEST) requestAnimationFrame(loop); else { fade = 1; fading = null; H.ready = true; }
  };
})(window);
