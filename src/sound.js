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
    const TRACKS = { 'a-comforting-enclosure': .42, 'the-water-holds-memories': .42, 'dont-believe-the-grass': .70, 'beware-the-sand': .66 };   // evens out how loud they were recorded
    const tape = {}, vol = { music: 1, fx: 1 }; let track = null, live = false, cue = null, dreadG, buzzG;
    const load = name => tape[name] || (tape[name] = { e: Object.assign(new Audio(`assets/music/${name}.mp3`), { loop: true, volume: 0, preload: 'auto' }), v: 0 });
    const run = e => { const p = e.play(); p && p.catch(() => { }); };
    const play = name => { track = name || null; if (live && track && !cue) run(load(track).e); };
    const mix = () => { const now = cue ? cue.track : track; for (const k in tape) { const q = tape[k], to = k === now && !H.muted && !document.hidden ? Math.min(1, (cue ? cue.loud : TRACKS[k]) * vol.music) : 0; q.v += Math.max(-.02, Math.min(cue ? .05 : .012, to - q.v)); q.e.volume = Math.max(0, Math.min(1, q.v)); if (!to && q.v <= 0 && !q.e.paused) q.e.pause(); else if (to && q.e.paused) run(q.e); } };   // a paused track picks up where it left off
    let a = null, out, dry, wet, humG, th = null, nl = 0, drip = 0;
    const noise = (d, f) => { const b = a.createBuffer(1, a.sampleRate * d, a.sampleRate), q = b.getChannelData(0); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * f(i / q.length); return b; };
    const S = {
      start() {
        if (live) return; live = true; play(track); setInterval(mix, 60); const C = g.AudioContext || g.webkitAudioContext; if (!C) return; a = new C(); out = a.createGain(); out.gain.value = H.muted ? 0 : .7 * vol.fx; out.connect(a.destination); dry = a.createGain(); dry.connect(out); hiss = noise(3, () => 1);
        const rv = a.createConvolver(), b = a.createBuffer(2, a.sampleRate * 2.6, a.sampleRate); for (let c = 0; c < 2; c++) { const q = b.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); } rv.buffer = b; wet = a.createGain(); wet.gain.value = .12; rv.connect(wet); wet.connect(out); dry.connect(rv);
        humG = a.createGain(); humG.gain.value = 0; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; humG.connect(lp); lp.connect(out); [[60, .5], [120, 1], [180.3, .22], [240, .34], [360.5, .14], [600, .05]].forEach(([f, v]) => { const o = a.createOscillator(), q = a.createGain(); o.type = f > 100 ? 'sawtooth' : 'sine'; o.frequency.value = f; q.gain.value = v * (f > 100 ? .3 : 1); o.connect(q); q.connect(humG); o.start(); });
        // open water: a slow swell. And the note you feel when something passes
        seaG = a.createGain(); seaG.gain.value = 0; const sw = a.createGain(), lf = a.createOscillator(), la = a.createGain(), sn = a.createBufferSource(), sl = a.createBiquadFilter(); sw.gain.value = .6; lf.frequency.value = .11; la.gain.value = .35; lf.connect(la); la.connect(sw.gain); lf.start(); sn.buffer = hiss; sn.loop = true; sl.type = 'lowpass'; sl.frequency.value = 240; sn.connect(sl); sl.connect(sw); sw.connect(seaG); seaG.connect(out); sn.start();
        subG = a.createGain(); subG.gain.value = 0; for (const f of [31, 46.6, 47.3]) { const o = a.createOscillator(), k = a.createGain(); o.frequency.value = f; k.gain.value = .33; o.connect(k); k.connect(subG); o.start(); } subG.connect(out);
        // something near you: breath through teeth, and two notes that do not agree. And the buzz of one tube, for the studio card
        dreadG = a.createGain(); dreadG.gain.value = 0; const bn = a.createBufferSource(), bf = a.createBiquadFilter(), bl = a.createOscillator(), bg = a.createGain(), bv = a.createGain(); bn.buffer = hiss; bn.loop = true; bf.type = 'bandpass'; bf.frequency.value = 1150; bf.Q.value = 1.6; bv.gain.value = .10; bl.frequency.value = .38; bg.gain.value = .09; bl.connect(bg); bg.connect(bv.gain); bl.start(); bn.connect(bf); bf.connect(bv); bv.connect(dreadG); bn.start(); for (const [f, v] of [[58, .5], [61.6, .45], [174, .05], [184.5, .05]]) { const o = a.createOscillator(), k = a.createGain(); o.frequency.value = f; k.gain.value = v; o.connect(k); k.connect(dreadG); o.start(); } dreadG.connect(out);
        buzzG = a.createGain(); buzzG.gain.value = 0; const bz = a.createBiquadFilter(); bz.type = 'lowpass'; bz.frequency.value = 1600; for (const [f, v] of [[120, .5], [240.4, .3], [360, .16]]) { const o = a.createOscillator(), k = a.createGain(); o.type = 'sawtooth'; o.frequency.value = f; k.gain.value = v; o.connect(k); k.connect(bz); o.start(); } bz.connect(buzzG); buzzG.connect(out);
        S.room(th, nl, track); setInterval(() => { if (th && th.wet && !document.hidden && Math.random() < .55) S.drop(); }, 1500);
      },
      room(t, n, tr) { th = t; nl = n; play(tr); if (a && t) { seaG.gain.setTargetAtTime(t.sea ? .16 : 0, a.currentTime, .8); humG.gain.setTargetAtTime(t.quiet ? 0 : t.wet ? .006 : .012 + Math.min(n, 10) * .0014, a.currentTime, .6); wet.gain.setTargetAtTime(t.echo ?? .05, a.currentTime, .2); } },
      hit(dur, freq, q, v, type = 'lowpass', curve = x => Math.pow(1 - x, 3)) { if (!a) return; const s = a.createBufferSource(), f = a.createBiquadFilter(), k = a.createGain(); s.buffer = noise(dur, curve); f.type = type; f.frequency.value = freq * (.9 + Math.random() * .2); f.Q.value = q; k.gain.value = v; s.connect(f); f.connect(k); k.connect(dry); s.start(); },
      // A step is heel, then toe, then whatever the floor does about it. Every layer fades in: an instant start is what makes a step sound sharp.
      // layer: [delay, fade in, length, filter, frequency, Q, loudness, frequency at the end]
      foot(m, run, at = 0, loud = 1) {
        if (!a) return; const L = STEP[m] || STEP.concrete, t = a.currentTime + at, v = loud * (run ? 1.3 : 1) * (.82 + Math.random() * .36), k = .92 + Math.random() * .16, pan = a.createStereoPanner(); side = -side; pan.pan.value = side * .10; pan.connect(dry);
        for (const [d, up, len, type, f, q, g0, f1] of L) { const n = a.createBufferSource(), b = a.createBiquadFilter(), e = a.createGain(), t0 = t + d * (run ? .7 : 1) * k; n.buffer = hiss; n.loop = true; b.type = type; b.frequency.setValueAtTime(f * k, t0); if (f1) b.frequency.linearRampToValueAtTime(f1 * k, t0 + len); b.Q.value = q; e.gain.setValueAtTime(0, t0); e.gain.linearRampToValueAtTime(g0 * v, t0 + up); e.gain.setTargetAtTime(0, t0 + up, (len - up) / 3.5); n.connect(b); b.connect(e); e.connect(pan); n.start(t0, Math.random() * 2); n.stop(t0 + len * 1.6); }
      },
      step(m, run) { S.foot(m, run); },
      dread(v) { if (dreadG) dreadG.gain.setTargetAtTime(v * .30, a.currentTime, v > .6 ? .12 : .5); },
      buzz(v) { if (buzzG) buzzG.gain.setTargetAtTime(v * .030, a.currentTime, .012); },
      tick() { S.hit(.02, 3200, 4, .10, 'bandpass'); },
      turned() { S.hit(.5, 320, 3, .34, 'bandpass', x => Math.sin(x * 60) ** 2 * (1 - x)); },
      caught(k) { if (!a) return; S.hit(1.4, k === 'smiler' ? 900 : 160, 1.2, .8, k === 'smiler' ? 'bandpass' : 'lowpass', x => (x < .04 ? x / .04 : Math.pow(1 - x, 2))); },
      // the opening holds one track over whatever the room would play. null lets go
      ready(name) { load(name); },
      cue(c, at) { const was = cue; cue = c; if (c) { const q = load(c.track), e = q.e; if (at !== undefined) { const set = () => { try { e.currentTime = at; } catch (x) { } }; e.readyState ? set() : e.addEventListener('loadedmetadata', set, { once: true }); } if (live) run(e); } else if (was && live && track) run(load(track).e); },
      level(k, v) { vol[k] = v; if (k === 'fx' && out) out.gain.setTargetAtTime(H.muted ? 0 : .7 * v, a.currentTime, .03); },
      get awake() { return !!a && a.state === 'running'; }, get playing() { return cue ? cue.track : track; },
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
