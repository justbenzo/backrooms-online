// Effects are synthesised: mains hum per room, footsteps by surface, drips in wet rooms.
// Music is streamed from assets/music and cross-faded. A theme or a room names its track.
(function (g) {
  const H = g.HUM;
  // rubber boots on: thick damp carpet, thin carpet over a hard floor, a runner over boards, wet tile, waist-deep water, bare concrete, lawn, sand
  const STEP = {
    damp: [[0, .018, .16, 'lowpass', 150, .5, .34], [.075, .022, .13, 'lowpass', 190, .5, .15], [.02, .05, .17, 'bandpass', 520, .6, .016, 300]],
    office: [[0, .012, .12, 'lowpass', 210, .6, .24], [.07, .014, .09, 'lowpass', 260, .6, .11], [.005, .02, .07, 'bandpass', 480, 1, .020], [.03, .04, .11, 'bandpass', 1500, .5, .0045]],
    boards: [[0, .016, .17, 'lowpass', 125, .9, .36], [.085, .018, .14, 'lowpass', 150, .9, .17], [.004, .012, .15, 'bandpass', 176, 5, .075]],
    tile: [[0, .007, .08, 'lowpass', 340, .7, .13], [.062, .008, .07, 'lowpass', 420, .7, .065], [.002, .010, .06, 'bandpass', 950, .8, .020], [.05, .03, .12, 'bandpass', 1900, .6, .0055, 1200]],
    water: [[0, .13, .60, 'lowpass', 260, .7, .20, 520], [.16, .16, .62, 'bandpass', 620, .7, .040, 340], [.30, .10, .50, 'bandpass', 1150, 1.1, .010, 700]],
    concrete: [[0, .009, .10, 'lowpass', 250, .7, .20], [.066, .010, .08, 'lowpass', 310, .7, .10], [.004, .012, .06, 'bandpass', 620, .9, .017], [.045, .03, .10, 'bandpass', 2100, .5, .0050]],
    grass: [[0, .030, .14, 'lowpass', 130, .5, .20], [.01, .07, .24, 'bandpass', 2300, .4, .0125, 1500], [.10, .06, .20, 'bandpass', 3200, .5, .0060, 2000]],
    sand: [[0, .030, .18, 'lowpass', 125, .5, .23], [.005, .06, .26, 'bandpass', 850, .4, .019, 420], [.10, .05, .20, 'bandpass', 1300, .5, .012, 600]]
  };
  H.Sound = () => {
    let side = 1, hiss = null, seaG, subG;
    const TRACKS = { 'a-comforting-enclosure': .42, 'the-water-holds-memories': .42, 'dont-believe-the-grass': .70, 'beware-the-sand': .66, ballroom: .55, emptyness: .22, 'the-real-backrooms': .195 };   // evens out how loud they were recorded. Level 0's stays 10 dB under the rest, so that the hum and your own steps are on top
    const tape = {}, vol = { music: 1, fx: 1 }; let track = null, live = false, dreadG, span = .5;      // span: how long one track takes to become the next
    const seek = q => { if (q.from === undefined || !q.e.readyState) return; try { q.e.currentTime = Math.min(q.from, q.e.duration || q.from); } catch (e) { } q.from = undefined; };
    const load = name => {
      if (tape[name]) return tape[name]; const q = tape[name] = { e: Object.assign(new Audio(), { loop: true, volume: 0, preload: 'auto' }), v: 0 };
      q.e.addEventListener('loadedmetadata', () => seek(q)); q.e.src = `assets/music/${name}.mp3`; return q;
    };
    const run = e => { const p = e.play(); p && p.catch(() => { }); };
    const play = (name, from) => {
      if (track && track !== name) tape[track].from = undefined;
      track = name || null; if (!track) return; const q = load(track); if (from !== undefined && q.cued !== from) { q.from = from; seek(q); } q.cued = undefined;
      if (live && !H.muted && !document.hidden && vol.music && q.e.paused) run(q.e);
    };
    let last = 0; const mix = () => { const now = performance.now(), still = H.muted || document.hidden, step = Math.min(.12, (now - last) / 1000) / (still ? .15 : span); last = now; for (const k in tape) { const q = tape[k], to = k === track && !still && q.from === undefined ? 1 : 0; q.v += Math.max(-step, Math.min(step, to - q.v)); if (q.v < 1e-6) q.v = 0; q.e.volume = Math.min(1, TRACKS[k] * vol.music) * Math.sin(q.v * q.v * (3 - 2 * q.v) * Math.PI / 2); if (!to && q.v <= 0 && !q.e.paused && !(k === track && q.from !== undefined)) q.e.pause(); else if (to && q.e.paused) run(q.e); } };   // a paused track picks up where it left off
    let a = null, out, dry, wet, humG, th = null, nl = 0;
    const noise = (d, f) => { const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * f(i / q.length); return b; };
    // one warp: in, through a wavering delay, a filter closing to the size of a little speaker, and an echo, to dest
    let wv = 0, wl = 1; const W = [], fed = new Set();
    const bend = dest => {
      const i = a.createGain(), d = a.createDelay(.1), lf = a.createOscillator(), dep = a.createGain(), lp = a.createBiquadFilter(), hp = a.createBiquadFilter(), ec = a.createDelay(1), fb = a.createGain(), eo = a.createGain();
      d.delayTime.value = .012; lf.frequency.value = .9; dep.gain.value = 0; lf.connect(dep); dep.connect(d.delayTime); lf.start(); lp.type = 'lowpass'; lp.frequency.value = 22000; lp.Q.value = .9; hp.type = 'highpass'; hp.frequency.value = 10;
      ec.delayTime.value = .19; fb.gain.value = 0; eo.gain.value = 0; i.connect(d); d.connect(hp); hp.connect(lp); const lv = a.createGain(); lp.connect(lv); lv.connect(dest); lp.connect(ec); ec.connect(fb); fb.connect(ec); ec.connect(eo); eo.connect(dest);
      return { i, set(v, t, l) { const k = v ? .06 : .003; lv.gain.setTargetAtTime(l, t, .05); dep.gain.setTargetAtTime(.0022 * v * v, t, k); lp.frequency.setTargetAtTime(22000 * Math.pow(2600 / 22000, v), t, k); hp.frequency.setTargetAtTime(10 + 250 * v, t, k); fb.gain.setTargetAtTime(.42 * v, t, k); eo.gain.setTargetAtTime(.5 * v, t, k); } };
    };
    const feed = k => { if (!k || fed.has(k) || !tape[k] || !W.length) return; try { a.createMediaElementSource(tape[k].e).connect(W[1].i); fed.add(k); } catch (e) { fed.add(k); } };   // a track, once it has gone through, stays wired through: untouched while v is 0
    const into = () => W.length ? W[0].i : dry;
    const S = {
      start() {
        if (live) return; live = true; play(track); setInterval(mix, 30); const C = g.AudioContext || g.webkitAudioContext; if (!C) return; a = new C(); out = a.createGain(); out.gain.value = H.muted ? 0 : .7 * vol.fx; out.connect(a.destination); dry = a.createGain(); dry.connect(out); hiss = noise(3, () => 1);
        const rv = a.createConvolver(), b = a.createBuffer(2, a.sampleRate * 2.6, a.sampleRate); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } rv.buffer = b; wet = a.createGain(); wet.gain.value = .12; rv.connect(wet); wet.connect(out); dry.connect(rv);
        humG = a.createGain(); humG.gain.value = 0; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; humG.connect(lp); lp.connect(out); [[60, .5], [120, 1], [180.3, .22], [240, .34], [360.5, .14], [600, .05]].forEach(([f, v]) => { const o = a.createOscillator(), q = a.createGain(); o.type = f > 100 ? 'sawtooth' : 'sine'; o.frequency.value = f; q.gain.value = v * (f > 100 ? .3 : 1); o.connect(q); q.connect(humG); o.start(); });
        // open water: a slow swell. And the note you feel when something passes
        seaG = a.createGain(); seaG.gain.value = 0; const sw = a.createGain(), lf = a.createOscillator(), la = a.createGain(), sn = a.createBufferSource(), sl = a.createBiquadFilter(); sw.gain.value = .6; lf.frequency.value = .11; la.gain.value = .35; lf.connect(la); la.connect(sw.gain); lf.start(); sn.buffer = hiss; sn.loop = true; sl.type = 'lowpass'; sl.frequency.value = 240; sn.connect(sl); sl.connect(sw); sw.connect(seaG); seaG.connect(out); sn.start();
        subG = a.createGain(); subG.gain.value = 0; for (const f of [31, 46.6, 47.3]) { const o = a.createOscillator(), k = a.createGain(); o.frequency.value = f; k.gain.value = .33; o.connect(k); k.connect(subG); o.start(); } subG.connect(out);
        // something near you: breath through teeth, and two notes that do not agree
        dreadG = a.createGain(); dreadG.gain.value = 0; const bn = a.createBufferSource(), bf = a.createBiquadFilter(), bl = a.createOscillator(), bg = a.createGain(), bv = a.createGain(); bn.buffer = hiss; bn.loop = true; bf.type = 'bandpass'; bf.frequency.value = 1150; bf.Q.value = 1.6; bv.gain.value = .10; bl.frequency.value = .38; bg.gain.value = .09; bl.connect(bg); bg.connect(bv.gain); bl.start(); bn.connect(bf); bf.connect(bv); bv.connect(dreadG); bn.start(); for (const [f, v] of [[58, .5], [61.6, .45], [174, .05], [184.5, .05]]) { const o = a.createOscillator(), k = a.createGain(); o.frequency.value = f; k.gain.value = v; o.connect(k); k.connect(dreadG); o.start(); } dreadG.connect(out);
        S.room(th, nl, track, undefined, span); setInterval(() => { if (th && th.wet && !document.hidden && Math.random() < .55) S.drop(); }, 1500);
      },
      room(t, n, tr, from, over = .5) { th = t; nl = n; span = over; play(tr, from); if (a) { const k = over * .28; seaG.gain.setTargetAtTime(t?.sea ? .16 : 0, a.currentTime, k); humG.gain.setTargetAtTime(!t || t.quiet ? 0 : t.wet ? .006 : .012 + Math.min(n, 10) * .0014, a.currentTime, k); wet.gain.setTargetAtTime(t?.echo ?? .05, a.currentTime, k); } },
      hit(dur, freq, q, v, type = 'lowpass', curve = x => Math.pow(1 - x, 3)) { if (!a) return; const s = a.createBufferSource(), f = a.createBiquadFilter(), k = a.createGain(); s.buffer = noise(dur, curve); f.type = type; f.frequency.value = freq * (.9 + Math.random() * .2); f.Q.value = q; k.gain.value = v; s.connect(f); f.connect(k); k.connect(dry); s.start(); },
      // A step is heel, then toe, then whatever the floor does about it. Every layer fades in: an instant start is what makes a step sound sharp.
      // layer: [delay, fade in, length, filter, frequency, Q, loudness, frequency at the end]
      foot(m, run, at = 0, loud = 1, bus = dry) {
        if (!a) return; const L = STEP[m] || STEP.concrete, t = a.currentTime + at, v = loud * (run ? 1.3 : 1) * (.82 + Math.random() * .36), k = .92 + Math.random() * .16, pan = a.createStereoPanner(); side = -side; pan.pan.value = side * .10; pan.connect(bus);
        for (const [d, up, len, type, f, q, g0, f1] of L) { const n = a.createBufferSource(), b = a.createBiquadFilter(), e = a.createGain(), t0 = t + d * (run ? .7 : 1) * k; n.buffer = hiss; n.loop = true; b.type = type; b.frequency.setValueAtTime(f * k, t0); if (f1) b.frequency.linearRampToValueAtTime(f1 * k, t0 + len); b.Q.value = q; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(g0 * v, t0 + up); e.gain.setTargetAtTime(0, t0 + up, (len - up) / 3.5); n.connect(b); b.connect(e); e.connect(pan); n.start(t0, Math.random() * 2); n.stop(t0 + len * 1.6); }
      },
      step(m, run) { S.foot(m, run); },
      // down a slide: v how fast, closed: inside a tube, where it all goes hollow
      rush(v, closed) {
        if (!a) return; if (!S.r) { if (!v) return; const n = a.createBufferSource(), m = a.createBufferSource(), b = a.createBiquadFilter(), c = a.createBiquadFilter(), k = a.createGain(), h = a.createGain(); n.buffer = m.buffer = hiss; n.loop = m.loop = true; m.playbackRate.value = .43; b.type = 'lowpass'; b.frequency.value = 900; b.Q.value = .4; c.type = 'bandpass'; c.frequency.value = 190; c.Q.value = 5; k.gain.value = h.gain.value = 0; n.connect(b); b.connect(k); k.connect(dry); m.connect(c); c.connect(h); h.connect(dry); n.start(); m.start(0, .7); S.r = { b, c, k, h }; }
        const t = a.currentTime, q = S.r; q.k.gain.setTargetAtTime(v * (closed ? .055 : .10), t, .12); q.h.gain.setTargetAtTime(closed ? v * .55 : 0, t, .09); q.b.frequency.setTargetAtTime((closed ? 420 : 1100) + v * (closed ? 350 : 1500), t, .10); q.c.frequency.setTargetAtTime(150 + v * 90, t, .2);
      },
      splash(v) { if (!a) return; const up = x => (x < .05 ? x / .05 : Math.pow(1 - x, 2.2)); S.hit(.9, 420, .5, .55 * (.5 + v * .5), 'lowpass', up); S.hit(.7, 1700, .5, .16 * (.4 + v * .6), 'bandpass', up); for (let i = 0; i < 5; i++) setTimeout(() => S.drop(), 260 + i * 110 + Math.random() * 90); },
      tone(f0, f1, len, v, type = 'sine', at = 0) { if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), k = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); k.gain.setValueAtTime(0, t); k.gain.linearRampToValueAtTime(v, t + .012); k.gain.setTargetAtTime(0, t + len * .4, len / 4); o.connect(k); k.connect(dry); o.start(t); o.stop(t + len * 2); },
      // the frog: a big hollow jaw on a spring, its lips, its throat
      jaw(open) { if (open) { S.hit(.55, 240, 6, .30, 'bandpass', x => Math.sin(x * 95) ** 2 * Math.sin(x * Math.PI)); S.tone(88, 132, .5, .06, 'triangle'); } else { S.hit(.20, 190, .9, .75); S.tone(120, 62, .22, .16, 'triangle'); } },
      boing() { S.hit(.12, 240, .8, .55); S.tone(150, 330, .16, .16); S.tone(320, 170, .34, .10, 'sine', .14); },
      gulp() { S.tone(260, 92, .16, .20); S.tone(120, 210, .12, .13, 'sine', .17); S.hit(.25, 300, 1.2, .20, 'lowpass'); },
      dread(v) { if (dreadG) dreadG.gain.setTargetAtTime(v * .30, a.currentTime, v > .6 ? .12 : .5); },
      // wooden blocks, and small boots on grass: k is wood, kick, puff or step. v how hard, x where from left to right, -1 to 1
      toy(k, v, x) {
        if (!a) return; if (k === 'step') return S.foot('grass', true, 0, v * .5, into()); const t = a.currentTime, pan = a.createStereoPanner(); pan.pan.value = Math.max(-.6, Math.min(.6, x * .6)); pan.connect(into());
        const puff = (f, len, g0) => { const n = a.createBufferSource(), b = a.createBiquadFilter(), e = a.createGain(); n.buffer = hiss; n.loop = true; b.type = 'lowpass'; b.frequency.value = f; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g0, t + .008); e.gain.setTargetAtTime(0, t + .008, len / 3.5); n.connect(b); b.connect(e); e.connect(pan); n.start(t, Math.random() * 2); n.stop(t + len * 2); };
        const knock = (f, len, g0) => { const o = a.createOscillator(), e = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f, t + .02); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g0, t + .003); e.gain.setTargetAtTime(0, t + .003, len / 4); o.connect(e); e.connect(pan); o.start(t); o.stop(t + len * 2); };
        const r = .92 + Math.random() * .16; if (k === 'wood') { const low = v > .6; knock((low ? 290 : 430) * r, .07, .10 * v); knock((low ? 705 : 1090) * r, .035, .045 * v); puff(420, .12, .16 * v); } else if (k === 'kick') { puff(260, .10, .34 * v); knock(330 * r, .05, .07 * v); } else puff(700, .10, .07 * v);
      },
      tick() { S.hit(.02, 3200, 4, .10, 'bandpass'); },
      // the opening's television. stop: the recorder's mechanism lets go of the tape, which hisses as the picture tears. off: the set goes, a thump and the high note of the tube dying away
      // the opening's television. click: the switch, a hard little snap and the case knocking, and the hum of the tube gone with it
      tape(k) {
        if (!a || k !== 'click') return; S.hit(.012, 3400, .8, .55, 'bandpass', x => Math.pow(1 - x, 2)); S.hit(.03, 1200, 1.5, .22, 'bandpass'); S.hit(.09, 160, .9, .22); S.tone(7400, 6800, .12, .006, 'sine');
      },
      // static rising on the glass: v 0 to 1
      snow(v) {
        if (!a) return; if (!S.sn) { if (!v) return; const n = a.createBufferSource(), b = a.createBiquadFilter(), hp = a.createBiquadFilter(), k = a.createGain(); n.buffer = hiss; n.loop = true; b.type = 'lowpass'; b.frequency.value = 7000; hp.type = 'highpass'; hp.frequency.value = 500; k.gain.value = 0; n.connect(hp); hp.connect(b); b.connect(k); k.connect(dry); n.start(); S.sn = k; }
        S.sn.gain.setTargetAtTime(v ? .015 + .11 * v * v : 0, a.currentTime, v ? .08 : .004);
      },
      // the sound going into the television as the picture draws back: v 0 to 1. Thinner, echoing, the speed of the tape wavering. 0 is untouched
      warp(v, l = 1) {
        if (!a || v === wv && l === wl) return; if (v > 0 && !W.length) { W.push(bend(dry), bend(a.destination)); for (const k in tape) feed(k); }
        wv = v; wl = l; const t = a.currentTime; for (const w of W) w.set(v, t, l); if (v > 0) feed(track);
      },
      turned() { S.hit(.5, 320, 3, .34, 'bandpass', x => Math.sin(x * 60) ** 2 * (1 - x)); },
      caught(k) { if (!a) return; S.hit(1.4, k === 'smiler' ? 900 : 160, 1.2, .8, k === 'smiler' ? 'bandpass' : 'lowpass', x => (x < .04 ? x / .04 : Math.pow(1 - x, 2))); },
      ready(name) { if (name) load(name); },
      cue(name, from) { if (!name || name === track) return; const q = load(name); if (q.cued === from || q.v > 0) return; q.from = q.cued = from; seek(q); },      // wound to its place before it is wanted, so that it starts at once
      level(k, v) { vol[k] = v; if (k === 'fx' && out) out.gain.setTargetAtTime(H.muted ? 0 : .7 * v, a.currentTime, .03); },
      voiceBus(wake = false) {
        if (wake) { S.start(); if (a?.state === 'suspended') a.resume().catch(() => {}); }
        return a && { context: a, output: out };
      },
      get awake() { return !!a && a.state === 'running'; }, get playing() { return track; },
      deep(v) { if (subG) subG.gain.setTargetAtTime(v * .42, a.currentTime, .5); },
      drop() { if (!a) return; const o = a.createOscillator(), k = a.createGain(), t = a.currentTime, f = 900 + Math.random() * 900; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.7, t + .05); k.gain.setValueAtTime(.0001, t); k.gain.exponentialRampToValueAtTime(.05, t + .008); k.gain.exponentialRampToValueAtTime(.0001, t + .12); o.connect(k); k.connect(dry); o.start(t); o.stop(t + .15); },
      door() { S.hit(.05, 1800, 2, .18, 'bandpass'); setTimeout(() => S.hit(.22, 180, .8, .4), 120); },
      rustle() { S.hit(.12, 2100, .5, .10, 'bandpass', x => Math.sin(x * 9) ** 2 * (1 - x)); },
      rattle() { for (const t of [0, 90, 170]) setTimeout(() => S.hit(.05, 1500, 3, .16, 'bandpass'), t); },
      power() { S.hit(.06, 900, 1.5, .3, 'bandpass'); setTimeout(() => S.hit(.5, 120, 1.2, .5), 160); },
      mute() { H.muted = !H.muted; if (out) out.gain.setTargetAtTime(H.muted ? 0 : .7 * vol.fx, a.currentTime, .03); }
    };
    return S;
  };
})(window);
