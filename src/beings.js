// Entities. Each kind is data plus a `think`. What they know comes only from what the player does: light, noise, where you look.
// Where they are is plain data in HUM.state.life, so a server can run this file. No DOM.
// To add one: an entry in KINDS, a sheet in assets/ or figures.js, a line in CREDITS.md if it is from the wiki, and what `reached` does with you in game.js.
(function (g) {
  const H = g.HUM, N = H.grid, D = H.beings = {}, SHIFT = 300;   // who is where is drawn again every five minutes, if you have been away
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), head = (b, p) => Math.atan2(p.y - b.y, p.x - b.x);

  const voices = new WeakMap(), suggestions = new WeakMap();
  const nameWord = name => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9' ]+/g, ' ').trim();
  D.hearVoice = (list, speaker, event, players, t) => {
    if (event.kind === 'quiet') {
      for (const b of list) if (b.k === 'smiler' && voices.get(b)?.source === speaker.id) voices.delete(b);
    } else if (event.kind === 'loud') {
      const b = list.filter(b => b.k === 'smiler' && b.mode !== 'gone' && !b.lost && !b.staged)
        .sort((a, b) => apart(a, speaker) - apart(b, speaker))[0];
      if (b) voices.set(b, { source: speaker.id, x: speaker.x, y: speaker.y, until: t + 9 });
    } else if (event.kind === 'word') {
      const target = players.find(p => nameWord(p.name) === event.word);
      if (target) for (const b of list) if (b.k === 'stealer' && b.wears) {
        voices.set(b, { source: speaker.id, target: target.id, until: t + 12 });
      }
    }
  };
  D.forgetVoice = (list, id) => {
    for (const b of list) {
      const signal = voices.get(b);
      if (signal?.source === id || signal?.target === id) voices.delete(b);
      suggestions.delete(b);
    }
  };
  D.suggestVoice = (b, plan, t) => suggestions.set(b, { intent: plan.intent, until: t + 5 });
  function voiceCue(b, t) {
    const signal = voices.get(b), plan = suggestions.get(b);
    if (plan?.until > t && ['wait', 'leave'].includes(plan.intent)) return;
    if (signal?.until > t) return signal;
  }
  D.voiceTarget = (b, t) => b.wears ? voiceCue(b, t)?.target : undefined;

  D.sceneLight = (q, i, flags) => {
    const prefix = 'scene-light:' + q.id + ':', group = q.room.lights?.[i]?.[3]?.group;
    return flags[prefix + q.lights[i].id] || group && flags[prefix + group] ? .18 : 1;
  };
  D.KINDS = {
    guide: { name: 'Guide', levels: {}, look: 'hazmat' },
    // Entity 3. From the wiki: teeth and white eyes in the dark; comes to light; attacks if you run or make noise; eye contact holds it
    smiler: { name: 'Smiler', source: 'entity-3', levels: { 'LEVEL 1': .55, 'LEVEL 2': .50 }, look: 'smiler', glow: 1, creep: 1.5, rush: 4.5, touch: .75, dark: .15,
      place: (q, c, from) => c.lit(...from) < .15,
      think(b, dt, c) {
        const K = D.KINDS.smiler, m = c.me, d = apart(b, m), lit = c.lit(b.x, b.y) > K.dark * 1.35, sees = N.clear(c.q, b.x, b.y, m.x, m.y, 1.5);
        b.a = Math.max(0, Math.min(1, (b.a ?? 0) + (b.mode === 'gone' || lit ? -2.2 : .9) * dt)); if (b.mode === 'gone') { if (c.t > b.until) { const p = D.spot(c, 'smiler', 5); if (p) Object.assign(b, { x: p[0], y: p[1], mode: 'lurk', heat: 0, held: 0 }); else b.until = c.t + 10; } return; }
        if (lit && b.a <= 0) { b.mode = 'gone'; b.until = c.t + 20; return; }
        const looked = sees && !m.run && N.apart(m.aim, head(m, b)) < .62, held = looked && !m.torch && d > .5; b.held = held ? (b.held || 0) + dt : Math.max(0, (b.held || 0) - dt * 2);
        const lure = (m.torch ? (sees ? .95 : .25) * Math.max(0, 1 - d / 13) + (looked ? .35 : 0) : 0) + (m.run ? 1.7 * Math.max(0, 1 - d / 11) : m.moving && !m.slow && !held ? .5 * Math.max(0, 1 - d / 5) : 0) + (d < 1.8 && !held ? 1 : 0);
        const noise = voiceCue(b, c.t);
        b.heat = Math.max(0, Math.min(3.2, (b.heat || 0) + (lure - (held ? .75 : .16)) * dt)); if (m.safe && !m.torch) b.heat = Math.max(0, b.heat - dt);
        b.mode = b.heat > 1.9 ? 'rush' : b.heat > .45 ? 'creep' : 'lurk';
        if (b.held > 2.2 && b.heat <= .45 && d > 2.4) { b.mode = 'gone'; b.until = c.t + 70 + H.hash(Math.floor(c.t), 3) * 60; return; }      // it lets you go
        if (b.held < .3 && b.mode !== 'lurk' && !lit) D.toward(b, m, (b.mode === 'rush' ? K.rush : K.creep) * dt, c, (x, y) => c.lit(x, y) < K.dark, .12);
        else if (noise && b.mode === 'lurk' && !lit && !held) D.toward(b, noise, K.creep * dt, c, (x, y) => c.lit(x, y) < K.dark, .12);
        b.z = Math.max(N.floor(c.q, b.x, b.y), -.2) + .08 + Math.sin(c.t * 1.3 + b.n * 2) * .05; if (d < K.touch && b.mode !== 'lurk' && b.held < .3 && b.a > .5) return 'reached';
      } },
    // Entity 10. From the wiki: tall, pale yellow, sunken white eyes; wanders and ignores you until it is hungry or provoked; hunts people who are alone; wears them
    stealer: { name: 'Skin-Stealer', source: 'entity-10', levels: { 'LEVEL 1': .34, 'LEVEL 5': .60 }, look: 'stealer', walk: 1.15, hunt: 4.35, touch: .72, worn: 480,
      place: () => true,
      think(b, dt, c) {
        const K = D.KINDS.stealer, m = c.me, d = apart(b, m), front = N.apart(N.turn(b.dir), head(b, m)) < 1.8, sees = !m.gone && d < 11 && (front || d < 2.2) && (!m.safe || d < 1.5) && N.clear(c.q, b.x, b.y, m.x, m.y, 1.5); b.a = Math.min(1, (b.a ?? 1) + dt * 2);
        b.hun = (b.hun ?? .5) + dt / 260; const turn = p => { b.dir = N.dir(p.x - b.x, p.y - b.y); };
        if (b.mode !== 'hunt' && b.mode !== 'turn' && (d < .95 || m.run && d < 2.4 && sees)) b.hun = Math.max(b.hun, 1);   // provoked
        if (b.mode === 'turn') { turn(m); if (c.t > b.until) { b.mode = 'hunt'; b.saw = c.t; b.last = [m.x, m.y]; } return; }
        if (b.mode === 'hunt') {
          if (sees) { b.saw = c.t; b.last = [m.x, m.y]; } const to = sees || c.t - b.saw < .8 ? m : { x: b.last[0], y: b.last[1] }, went = D.toward(b, to, K.hunt * dt, c, null, .27);
          if (d < K.touch && !m.gone) return 'reached'; if (!sees && (c.t - b.saw > 6 || apart(b, to) < .5 || went === null)) { b.mode = 'stand'; b.until = c.t + 4; b.hun = .72; } return;
        }
        if (sees && b.hun >= 1) { b.mode = 'turn'; b.until = c.t + .85; turn(m); return 'turned'; }
        if (b.mode === 'walk') { const p = { x: b.goal[0], y: b.goal[1] }, went = D.toward(b, p, K.walk * dt, c, null, .27); if (sees && d < 3.6 && c.t > (b.bored || 0)) { b.mode = 'stare'; b.until = c.t + 2.6; b.bored = c.t + 14; } else if (went === null || apart(b, p) < .35) { b.mode = 'stand'; b.until = c.t + 2 + H.hash(Math.floor(c.t * 7), b.n, 2) * 7; } return; }
        if (b.mode === 'stare') { if (sees) turn(m); if (c.t > b.until) b.mode = 'stand'; return; }
        if (!(c.t < b.until)) { const l = D.open(c.q, b), p = l[Math.floor(H.hash(Math.floor(c.t * 11), b.n, 9) * l.length)]; if (p) { b.goal = p; b.mode = 'walk'; } else b.until = c.t + 3; } else b.mode = 'stand';
      } }
  };

  // ---- getting about
  const ways = new WeakMap(), rooms = new WeakMap();
  D.open = (q, b) => { let m = rooms.get(q); if (!m) rooms.set(q, m = N.around(q, b).filter(p => q.th.wz === undefined || N.floor(q, ...p) > q.th.wz - .05)); return m; };
  D.toward = (b, to, far, c, ok, r) => {              // returns how far it went, or null if there is no way
    let w = ways.get(b); if (!w || c.t > w.next || Math.hypot(w.x - to.x, w.y - to.y) > 1.2) { const pts = N.route(c.q, b, to, { near: .4, ok: ok || undefined, max: 5000 }); w = { pts, k: 1, next: c.t + (pts ? .45 : .8), x: to.x, y: to.y }; ways.set(b, w); }
    let goal = w.pts ? w.pts[w.k] || [to.x, to.y] : ok ? [to.x, to.y] : null; if (!goal) return null;
    while (w.pts && w.pts[w.k] && Math.hypot(goal[0] - b.x, goal[1] - b.y) < .16) { w.k++; goal = w.pts[w.k] || [to.x, to.y]; }
    const dx = goal[0] - b.x, dy = goal[1] - b.y, l = Math.hypot(dx, dy); if (l < .02) return 0; const k = Math.min(1, far / l), u = dx * k, v = dy * k; if (ok && !ok(b.x + u * 3, b.y + v * 3)) return 0; b.dir = N.dir(dx, dy); return N.step(c.q, b, u, v, r);
  };
  D.spot = (c, kind, min) => { const K = D.KINDS[kind], l = N.around(c.q, c.me).filter(p => Math.hypot(p[0] - c.me.x, p[1] - c.me.y) > min && !c.q.spots.some(s => s.to && Math.hypot(s.x - p[0], s.y - p[1]) < 2) && (c.q.th.wz === undefined || N.floor(c.q, ...p) > c.q.th.wz - .05) && K.place(c.q, c, p)); return l.length ? l[Math.floor(c.rand() * l.length)] : null; };
  // D.off = true empties the world, for tests that are about something else
  const make = (c, k, p, n) => ({ k, n, x: p[0], y: p[1], z: N.floor(c.q, ...p), dir: Math.floor(c.rand() * 8), mode: k === 'smiler' ? 'lurk' : 'stand', until: c.t + c.rand() * 4, ...(k === 'stealer' ? { hun: c.rand() * 1.1 } : { a: 0 }) });

  // ---- who is in a room. c: { W, q, t, me, lit, rand }
  D.enter = c => {
    const W = c.W, id = W.room, n = Math.floor(W.t / SHIFT), L = W.life[id], lv = c.q.room.level; for (const k in W.life) if (W.t - W.life[k].t > 900 && !W.life[k].list.some(b => b.wears || b.staged)) delete W.life[k];
    if (D.off) { W.life[id] = { t: W.t, n, list: [] }; return []; }
    for (const b of L ? L.list : []) if (!b.staged && (b.lost || apart(b, c.me) < 4)) { const p = D.spot(c, b.k, 5) || D.spot(c, b.k, 2); if (p) { Object.assign(b, { x: p[0], y: p[1], z: N.floor(c.q, ...p), mode: 'stand', until: c.t + 3 }); delete b.lost; } }    // it has moved while you were gone, and never to right behind the door
    if (L && (L.n === n || W.t - L.t < 60)) { L.t = W.t; return L.list; }
    const keep = L ? L.list.filter(b => b.wears || b.staged) : [], list = [...keep], first = !W.met && Object.keys(D.KINDS).some(k => lv in D.KINDS[k].levels); W.met = W.met || +first;    // the first dangerous room anyone walks into is empty. You should get to wonder
    if (!first) for (const k in D.KINDS) { const p = D.KINDS[k].levels[lv]; if (p && H.hash(H.str(id + k), n, W.seed) < p && !(k === 'stealer' && keep.length)) { const s = D.spot(c, k, 6); if (s) list.push(make(c, k, s, list.length)); if (k === 'smiler' && s && c.rand() < .4) { const s2 = D.spot(c, k, 8); if (s2) list.push(make(c, k, s2, list.length)); } } }
    W.life[id] = { t: W.t, n, list }; return list;
  };
  D.add = (c, k, p, more) => { const b = Object.assign(make(c, k, p, 7), more); (c.W.life[c.W.room] || (c.W.life[c.W.room] = { t: c.t, n: Math.floor(c.t / SHIFT), list: [] })).list.push(b); return b; };
  D.list = W => (W.life[W.room] || { list: [] }).list;
  D.tick = (dt, c, on) => {
    const W = c.W, L = W.life[W.room]; if (!L || D.off) return; L.t = W.t;
    // when the lights fail, the dark fills up
    if (c.out && L.out !== c.out) { L.out = c.out; if (c.q.room.level in D.KINDS.smiler.levels) for (let k = 0; k < 2 && c.rand() < .75 - k * .35; k++) { const p = D.spot(c, 'smiler', 5); if (p) L.list.push(make(c, 'smiler', p, L.list.length)); } }
    for (const b of [...L.list]) {
      if (b.staged || b.k === 'guide') continue;
      if (b.wears && c.t > b.off) { voices.delete(b); const ps = b.has; b.wears = b.has = null; b.hun = .2; on.shed(b, ps); }               // the suit only lasts so long. Then your things are on the floor
      const x = b.x, y = b.y, r = D.KINDS[b.k].think(b, dt, c); if (b.k !== 'smiler') b.z = N.floor(c.q, b.x, b.y); b.went = Math.hypot(b.x - x, b.y - y); b.step = (b.step || 0) + b.went; if (r) on[r](b);
    }
  };
  // if it was close behind when you left, it comes through after you
  D.leave = (c, to) => { const b = D.list(c.W).find(b => !b.staged && b.k === 'stealer' && b.mode === 'hunt' && apart(b, c.me) < 5); if (!b) return null; const r = H.get(to); if (!r || !(r.level in D.KINDS.stealer.levels)) return null; const L = c.W.life[c.W.room].list; L.splice(L.indexOf(b), 1); return { b, to, at: c.t + apart(b, c.me) / D.KINDS.stealer.hunt + 1.1 }; };
  // which picture. A worn suit does everything right except breathe
  D.look = (b, t) => {
    if (b.k === 'guide') {
      const look = H.dress?.('hazmat', b.look) || 'hazmat', A = g.LOOKS.hazmat;
      const k = b.went > .0005 ? b.mode === 'run' ? 'run' : 'walk' : 'idle', [start, n] = A[k];
      const f = k !== 'idle' ? Math.floor(b.step * (k === 'run' ? 2.75 : 3.55)) % n :
        { point: 3, shrug: 2, listen: 1, lamp: 1, still: 0 }[b.pose] ?? 0;
      return { look, name: b.name, guide: true, cell: [start + Math.min(f, n - 1), b.dir] };
    }
    if (b.k === 'smiler') return { look: 'smiler', cell: [b.mode === 'rush' ? 4 + Math.min(2, Math.floor((t * 9) % 4)) : b.held > .3 ? 2 : (t + b.n * 1.7) % 6.1 < .16 ? 3 : 0, 0], glow: 1 };
    const look = b.wears || 'stealer', A = g.LOOKS[look], k = b.went > .0005 ? (b.mode === 'hunt' ? 'run' : 'walk') : 'idle', n = A[k][1]; return { look, cell: [A[k][0] + (k === 'idle' ? (b.wears ? 0 : Math.floor(t * 1.4 + b.n) % Math.min(n, 3)) : Math.floor(b.step * (k === 'run' ? 2.4 : 3)) % n), b.dir] };
  };
})(typeof window !== 'undefined' ? window : globalThis);
