// RULES.md as code. Used by tools/check.js on hand-made rooms and by gen.js on generated ones. No DOM.
// H.check(room, { listed, credits, links, pixels }) -> { err, warn, Q, info }
(function (g) {
  const H = g.HUM, S = H.SUB, R = .27, lay = {};
  const layout = id => { if (lay[id] === undefined) { const r = H.get(id); try { lay[id] = r ? H.layout(r) : null; } catch (e) { lay[id] = null; } } return lay[id]; };
  H.forget = () => { for (const k in lay) delete lay[k]; };
  H.check = (r, o = {}) => {
    const err = [], warn = [], E = (c, m) => { if (!c) err.push(m); }, W = (c, m) => { if (!c) warn.push(m); }; let Q;
    try { Q = H.layout(r); } catch (e) { return { err: [e.message], warn, info: {} }; }
    const id = r.id, th = Q.th;
    if (o.listed) E(o.listed.includes(id), 'R1 not listed in index.html (file name must equal the id)');
    for (const k of ['level', 'name', 'theme', 'wrong', 'start']) E(r[k], `R1 missing "${k}"`);
    if (r.source && o.credits !== undefined) E(o.credits.includes(`/${r.source}`), `R9 CREDITS.md does not credit wiki page "${r.source}"`);
    // R2 map
    const lim = r.vast ? 64 : 36; E(Q.w + Q.h <= lim, `R2 ${Q.w}+${Q.h} tiles: over ${lim}${r.vast ? '' : ', the room will not fit one screen'}`);
    r.map.forEach((row, y) => { E(row.length === Q.w, `R2 row ${y} is ${row.length} wide, expected ${Q.w}`); [...row].forEach((c, x) => E((r.legend || {})[c] || H.tile(c), `R2 unknown tile "${c}" at ${x},${y}`)); });
    const floor = (x, y) => ['floor', 'pillar', 'half'].includes(Q.at(x, y).t);
    for (let y = 0; y < Q.h; y++) for (let x = 0; x < Q.w; x++) if (floor(x, y) && !(r.vast && Q.at(x, y).z <= -2)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) E(Q.at(x + a, y + b).t !== 'void', `R2 floor at ${x},${y} is open to the void`);
    // R3 walking
    const hit = (x, y) => { for (let b = Math.floor((y - R) * S); b <= Math.floor((y + R) * S); b++) for (let a = Math.floor((x - R) * S); a <= Math.floor((x + R) * S); a++) { if (a < 0 || b < 0 || a >= Q.gw || b >= Q.gh || Q.solid[b * Q.gw + a]) { const nx = Math.max(a / S, Math.min(x, (a + 1) / S)) - x, ny = Math.max(b / S, Math.min(y, (b + 1) / S)) - y; if (nx * nx + ny * ny < R * R) return true; } } return false; };
    const G = 4, gw = Q.w * G, gh = Q.h * G, fz = (a, b) => Q.fz[Math.floor((b + .5) / G * S) * Q.gw + Math.floor((a + .5) / G * S)], free = []; for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) free.push(!hit((a + .5) / G, (b + .5) / G));
    const near = p => { let best = -1, bd = .5; for (let b = 0; b < gh; b++) for (let a = 0; a < gw; a++) if (free[b * gw + a]) { const d = Math.hypot((a + .5) / G - p.x, (b + .5) / G - p.y); if (d < bd) { bd = d; best = b * gw + a; } } return best; };
    const s0 = near(r.start || { x: -9, y: -9 }), seen = new Uint8Array(gw * gh), st = []; E(s0 >= 0 && !hit(r.start.x, r.start.y), 'R3 start is inside something'); if (s0 >= 0) { seen[s0] = 1; st.push(s0); }
    const fill = () => { while (st.length) { const i = st.pop(), a = i % gw, b = (i - a) / gw; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (b + y) * gw + a + x; if (a + x < 0 || b + y < 0 || a + x >= gw || b + y >= gh || seen[j] || !free[j] || Math.abs(fz(a, b) - fz(a + x, b + y)) > .3) continue; seen[j] = 1; st.push(j); } } };
    const reach = (p, d) => { for (let i = 0; i < seen.length; i++) if (seen[i]) { const a = i % gw, b = (i - a) / gw; if (Math.hypot((a + .5) / G - p.x, (b + .5) / G - p.y) < d) return true; } return false; };
    fill(); for (let k = 0, more = 1; more && k < 9; k++) { more = 0; for (const s of Q.spots) if (s.ride && reach(s, s.r - .1)) { const e = s.ride[s.ride.length - 1], i = near({ x: e[0], y: e[1] }); E(i >= 0, `R3 ride from ${s.name} ends inside something`); if (i >= 0 && !seen[i]) { seen[i] = 1; st.push(i); fill(); more = 1; } } }   // a ride carries you somewhere walking cannot
    for (const [k, e] of Object.entries(Q.entries)) { const i = near(e); E(i >= 0 && seen[i], `R3 entry "${k}" cannot be reached from the start`); E(!hit(e.x, e.y), `R3 entry "${k}" drops you inside something`); }
    for (const s of Q.spots) if (!s.gate) E(reach(s, s.r - .1), `R3 cannot get close enough to use ${s.name} at ${s.x},${s.y}`);
    const all = free.filter(Boolean).length, got = seen.reduce((a, b) => a + b, 0); W(got / all > .9, `R3 ${Math.round(100 - got / all * 100)}% of the floor is cut off`);
    // R4 exits
    const outs = Q.spots.filter(s => s.to); E(outs.length, 'R4 no way out'); E(outs.length <= (r.hub ? 12 : 4), 'R4 more than four exits');
    if (o.links !== false) for (const s of outs) { if (s.to[0] === '@') continue; const t = layout(s.to); if (!t) { err.push(`R4 leads to missing room "${s.to}"`); continue; } E(t.entries[s.at], `R4 leads to "${s.to}" entry "${s.at}", which does not exist`); W(t.spots.some(q => q.to === id) || s.oneway, `R4 no way back from "${s.to}"`); }
    // R5 light. Lights that need a flag count as on, but there must be others
    E(Q.lights.length && Q.lights.length <= H.MAXL, `R5 ${Q.lights.length} lights (1 to ${H.MAXL})`); E(Q.lights.some(l => !l.flag), 'R5 every light is switched off'); const ids = Q.lights.map(l => l.id); E(new Set(ids).size === ids.length, 'R5 duplicate light id');
    const odd = Q.lights.filter(l => l.mode === 'flicker' || l.mode === 'dying').length; W(odd <= 3, `R5 ${odd} lights misbehave`);
    for (const b of Q.boxes) if (b.o.grp && !ids.includes(b.o.grp)) { err.push(`R5 ${b.o.prop} glows with light "${b.o.grp}", which does not exist`); break; }
    const lum = []; for (let y = 0; y < Q.h; y++) for (let x = 0; x < Q.w; x++) if (Q.at(x, y).t === 'floor' && !(r.vast && Q.at(x, y).z <= -2)) { let v = 0; const P = [x + .5, y + .5, Q.at(x, y).z + H.hill(r, x + .5, y + .5)]; for (const l of Q.lights) { const d = [l.x - P[0], l.y - P[1], l.z - P[2]], q = Math.hypot(...d), m = d[2] > 0 ? Math.min(1, (5.1 - P[2]) / d[2]) : 1; if (q > l.r) continue; let on = 1; for (let k = 1; k < 40; k++) { const t = k / 40 * m, z = P[2] + d[2] * t, a = Math.floor((P[0] + d[0] * t) * S), b = Math.floor((P[1] + d[1] * t) * S), i = b * Q.gw + a; if (a < 0 || b < 0 || a >= Q.gw || b >= Q.gh) continue; if (z < Q.top[i] - .01 && z > Q.bot[i] + .01) { on = 0; break; } } const up = l.dir[2] < 0 ? d[2] / q : Math.hypot(...l.dir) ? Math.max(0, -(l.dir[0] * d[0] + l.dir[1] * d[1]) / q) : 1; v += on * Math.max(0, d[2] / q) * up * (1 - (q / l.r) ** 4) ** 2 * l.k / (q * q + .6); } lum.push(v + (th.outdoor ? th.amb[1] : 0)); }
    lum.sort((a, b) => a - b); const at = q => lum[Math.floor(q * (lum.length - 1))], lit = lum.filter(v => v > .12).length / lum.length;
    W(lit > (r.vast ? .2 : .35), `R5 only ${Math.round(lit * 100)}% of the floor is lit`); W(at(.95) / Math.max(.02, at(.1)) > (th.outdoor ? 1.5 : 2.5), 'R5 light is flat: bright and dark floor are too close');
    // R6 how much floor is hidden behind tall things
    let hid = 0, tot = 0; for (let i = 0; i < seen.length; i++) if (seen[i]) { const a = i % gw, b = (i - a) / gw; tot++; for (let t = .4; t < 4; t += .06) { const x = (a + .5) / G + t, y = (b + .5) / G + t, z = fz(a, b) + 1.2 + .8 * t, j = Math.floor(y * S) * Q.gw + Math.floor(x * S); if (x >= Q.w || y >= Q.h) break; if (z < Q.top[j] && z > Q.bot[j]) { hid++; break; } } }
    W(hid / tot < .30, `R6 the player is hidden on ${Math.round(hid / tot * 100)}% of the floor (keep under 30%)`);
    if (o.pixels !== false && !err.length) {          // and every usable thing shows enough of itself to be clicked
      const C = H.compile(r), P = C.pos, n = {}; E(!C.lost, `R10 ${C.lost} pixels have no colour (drawn magenta)`); for (let i = 3; i < P.length; i += 4) { const k = P[i] >> 7; if (k) n[k] = (n[k] || 0) + 1; }
      Q.spots.forEach((s, i) => { if (!s.gate) E((n[i + 1] || 0) >= (s.to ? 220 : 40), `R6 ${s.name} at ${s.x.toFixed(1)},${s.y.toFixed(1)} is hidden: only ${n[i + 1] || 0} pixels of it can be clicked`); });
    }
    // R7 props, and wall items that sit on real wall with floor in front and do not overlap
    const np = (r.props || []).length; W(np >= 2 && np <= 16, `R7 ${np} floor props (2 to 16)`);
    const used = {}; (r.walls || []).forEach(([name, f, x, y, q = {}]) => { const w = q.w || H.walls[name].w; for (let u = .05; u < w; u += .2) { const tx = f === 'y' ? Math.floor(x + u) : x, ty = f === 'y' ? y : Math.floor(y + 1 - u - 1e-6); if (Q.at(tx, ty).t !== 'wall') { err.push(`R7 ${name} at ${x},${y} hangs off its wall`); break; } if (!floor(f === 'y' ? tx : tx + 1, f === 'y' ? ty + 1 : ty)) { err.push(`R7 ${name} at ${x},${y} faces no floor`); break; } } });
    const solid = Q.boxes.filter(b => b.o.deco && b.z0 < 2.4); for (const a of solid) for (const b of solid) if (a !== b && a.o.prop !== b.o.prop && a.x0 < b.x1 - .03 && b.x0 < a.x1 - .03 && a.y0 < b.y1 - .03 && b.y0 < a.y1 - .03 && a.z0 < b.z1 && b.z0 < a.z1) used[[a.o.prop, b.o.prop].sort().join(' and ')] = 1; Object.keys(used).forEach(k => err.push(`R7 ${k} overlap on the wall`));
    for (const b of Q.boxes) if (b.o.prop && !b.o.deco && !b.o.wall && !b.o.ghost) { const t = Q.at(Math.floor((b.x0 + b.x1) / 2), Math.floor((b.y0 + b.y1) / 2)).t; if (t === 'wall' || t === 'void') { err.push(`R7 ${b.o.prop} is inside a wall`); break; } }
    // R8 words
    const says = Q.spots.flatMap(s => [].concat(s.say || [], s.shut || [], s.done || [])); says.forEach(t => { E(t.length <= 140, `R8 line over 140 characters: "${t.slice(0, 40)}..."`); E(/^[\x20-\x7e]*$/.test(t), `R8 the pixel font cannot draw: "${t.replace(/[\x20-\x7e]/g, '')}"`); }); W(says.length, 'R8 nothing in here to look at');
    // R12 items and locks
    const item = (i, w) => E(H.items[i], `R12 ${w}: no such item "${i}"`);
    for (const [i, x, y] of r.items || []) { item(i, 'floor'); E(reach({ x, y }, H.bag.REACH - .2), `R12 ${i} at ${x},${y} cannot be reached`); E(!Q.solid[Math.floor(y * S) * Q.gw + Math.floor(x * S)], `R12 ${i} at ${x},${y} is inside something`); }
    for (const s of Q.spots) { if (Array.isArray(s.loot)) { let kg = 0; for (const q of s.loot) { const [i, n] = [].concat(q); item(i, s.name); if (H.items[i]) kg += H.items[i].kg * (n || 1); } E(kg <= s.store.cap, `R12 ${s.name} holds ${s.store.cap} kg but is packed with ${kg.toFixed(1)}`); } else if (s.loot) E(H.loot[s.loot], `R12 ${s.name}: no such loot table "${s.loot}"`);
      if (s.key) item(s.key, 'lock'); if (s.takes) { item(s.takes, s.name); E(s.flag && s.say && s.done, `R12 ${s.name} takes an item, so it needs flag, say and done`); } E(!(s.key || s.need) || s.shut, `R12 ${s.name} can be locked, so it needs a "shut" line`); }
    return { err: [...new Set(err)], warn, Q, info: { lit, hid: hid / tot, exits: outs.length } };
  };
})(typeof window !== 'undefined' ? window : globalThis);
