// Rhythm locks: a pattern played together, one part each, on the shared clock. No DOM, so the server runs it too.
// A room lists its locks in `tunes: { flag: { bpm, steps, rounds: [[part0, part1, ...], ...], echo, lasts } }`,
// each part a string like 'x...x.x.', and each valve says `tune: flag, part: k`.
// A part played clean keeps sounding by itself for `echo` more loops, so one player can build the chord alone.
// Every part sounding through the same loop opens the lock (the flag holds W.t + lasts) and moves on to the next round.
(function (g) {
  const H = g.HUM, R = H.rhythm = {};
  R.WINDOW = .14;                                           // seconds either side of a step that still count
  R.spec = d => ({ bpm: d.bpm || 100, steps: d.steps || 8, echo: d.echo ?? 2, lasts: d.lasts || 40, rounds: d.rounds });
  R.beat = d => 60 / R.spec(d).bpm;                          // one step, in seconds
  R.loopLen = d => R.beat(d) * R.spec(d).steps;
  // where the clock is: loop number, step in the loop, and how far through that step (0..1)
  R.step = (d, t) => { const b = R.beat(d), n = Math.floor(t / b), s = R.spec(d).steps; return { loop: Math.floor(n / s), step: n % s, phase: t / b - n, n }; };
  R.part = (d, lk, k) => { const rs = R.spec(d).rounds; return rs[lk.round % rs.length][k] || ''; };
  R.wants = (d, lk, k, s) => R.part(d, lk, k)[s] === 'x';
  R.fresh = d => ({ round: 0, rows: d.rounds[0].map(() => ({ loop: -1, hits: [], clean: -1e9, by: null })), open: 0 });
  // is part k sounding in loop m: played clean in it, or still echoing a clean loop before it
  R.sounding = (d, lk, k, m) => { const r = lk.rows[k]; return r.clean >= 0 && m - r.clean <= R.spec(d).echo && m >= r.clean; };

  // a valve pressed at time t by player `who`: 'hit', 'wrong' (a step this part rests on) or 'off' (between steps)
  R.judge = (d, lk, k, t, who = null) => {
    const b = R.beat(d), S = R.spec(d).steps, n = Math.round(t / b), off = Math.abs(t - n * b);
    const row = lk.rows[k]; if (!row) return { ok: 'off' };
    const loop = Math.floor(n / S), s = ((n % S) + S) % S;
    if (off > R.WINDOW || !R.wants(d, lk, k, s)) { row.hits = []; row.loop = loop; row.clean = -1e9; return { ok: off > R.WINDOW ? 'off' : 'wrong', loop, step: s }; }
    if (row.loop !== loop) { row.loop = loop; row.hits = []; }
    if (!row.hits.includes(s)) row.hits.push(s);
    row.by = who;
    const want = [...R.part(d, lk, k)].filter(c => c === 'x').length;
    if (row.hits.length === want) row.clean = loop;
    return { ok: 'hit', loop, step: s, clean: row.clean === loop };
  };

  // called every tick or frame. When a loop has just ended with every part sounding, the lock opens.
  // Returns 'open' then, and lk.played is who played each part in that loop (null for an echo).
  R.tick = (d, lk, t) => {
    const m = R.step(d, t).loop - 1;                         // the last finished loop
    if (lk.checked === m) return null; lk.checked = m;
    const rows = lk.rows, live = rows.some(r => r.clean === m);
    if (!live || !rows.every((r, k) => R.sounding(d, lk, k, m))) return null;
    lk.played = rows.map(r => r.clean === m ? r.by : null); lk.by = rows.map(r => r.by);
    lk.open = t + R.spec(d).lasts; lk.round++;
    for (const r of rows) { r.loop = -1; r.hits = []; r.clean = -1e9; }
    return 'open';
  };

  // every part played by a different player, at least two of them
  R.together = lk => { const b = lk.by || []; return b.length > 1 && b.every(x => x != null) && new Set(b).size === b.length; };
})(typeof window !== 'undefined' ? window : globalThis);
