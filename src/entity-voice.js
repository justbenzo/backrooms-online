// Entity listening is a separate microphone opt-in from peer voice chat.
(function (g) {
  const H = g.HUM, net = H.net, KEEP = 'hum-entity-voice';
  const available = () => !H.TEST && net.live && !!g.navigator?.mediaDevices?.getUserMedia;
  let openMic = false; try { openMic = g.localStorage.getItem('hum-open-mic') === '1'; } catch { }
  let enabled = false, capture, joined, seq = -1, listener, map, npcLine = 0;
  const sounds = new Set(), layouts = new WeakMap(), impulses = new WeakMap();
  const elapsed = () => g.performance.now() - joined;

  // The microphone. Opened when the player opts in (or first holds V) and kept open while opted in, so pressing V never loses
  // the first word: the last PRE seconds are always kept, and sent first. Nothing leaves the page unless V is held, plus a short
  // TAIL after letting go so the last word is not cut. Captured on the audio thread (an AudioWorklet), so a busy frame never drops sound.
  const PRE = .4, TAIL = .35, RING = Math.round(16000 * PRE);
  const WORKLET = 'class Cap extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(1024);this.n=0}process(i){const x=i[0]&&i[0][0];if(x){for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===1024){this.port.postMessage(this.b.slice());this.n=0}}}return true}}registerProcessor("hum-cap",Cap)';
  function stopCapture() {
    const c = capture;
    capture = null;
    if (!c) return;
    if (c.node) c.node.port.onmessage = null;
    c.source?.disconnect();
    c.node?.disconnect();
    c.silent?.disconnect();
    c.stream?.getTracks().forEach(track => track.stop());
  }
  // Flags in each packet's first byte, for the server: 4 = sent only because the mic is left open (not holding V), 2 = game voices
  // were coming out of the speakers just then, so an open mic may be hearing them back. With both, Brian waits for real words that
  // are not his own before he stops (server/scenes.js utter).
  let voiceOut = -1e9;
  function packetSample(c, v) {                       // one 16 kHz sample into the outgoing packet
    c.packet.setInt16(5 + 2 * c.samples++, v, true);
    if (c.samples === 1600) {
      const now = g.performance.now();
      if (!H.muted) for (const s of sounds) if (s.playing) { voiceOut = now; break; }
      c.packet.setUint8(0, 1 | (now - voiceOut < 900 ? 2 : 0) | (c.held || now < c.until ? 0 : 4));      // 900 ms: the room reverb and the speakers' own tail
      const wallSeq = Math.floor((elapsed() - 100) / 100);
      if (c.seq == null || c.seq < wallSeq - 5) c.seq = Math.max(seq + 1, wallSeq, 0);
      seq = c.seq++;
      c.packet.setUint32(1, seq, true);
      net.sendBinary(c.packet.buffer);
      c.samples = 0;
    }
  }
  function sample(c, data, rate) {
    // Average source samples over each 16 kHz sample's interval, including across chunks. Every sample goes into the ring;
    // while sending, it also goes out.
    const width = rate / 16000, send = c.held || openMic || g.performance.now() < c.until;
    for (const value of data) {
      let left = 1;
      while (left > 1e-8) {
        const n = Math.min(left, width - c.weight);
        c.sum += value * n; c.weight += n; left -= n;
        if (c.weight < width - 1e-8) continue;
        const x = Math.max(-1, Math.min(1, c.sum / width)), v = Math.round(x * (x < 0 ? 32768 : 32767));
        c.weight = c.sum = 0;
        c.ring[c.at] = v; c.at = (c.at + 1) % RING;
        if (send) packetSample(c, v);
      }
    }
    if (!send && c.samples) { while (c.samples) packetSample(c, 0); }      // finish the last packet with silence, so the end is sent now
  }
  async function open() {
    if (capture || !enabled || !available()) return capture;
    const bus = H.sound?.voiceBus(true);
    if (!bus) return null;
    const { context, output } = bus;
    const c = capture = { packet: new DataView(new ArrayBuffer(3205)), samples: 0, weight: 0, sum: 0, ring: new Int16Array(RING), at: 0, held: false, until: 0 };
    c.packet.setUint8(0, 1);
    try {
      if (!context.humCap) context.humCap = context.audioWorklet.addModule(URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' })));
      await context.humCap;
      const stream = await g.navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      if (capture !== c) { stream.getTracks().forEach(track => track.stop()); return null; }
      c.stream = stream;
      c.source = context.createMediaStreamSource(stream);
      c.node = new AudioWorkletNode(context, 'hum-cap');
      c.silent = context.createGain(); c.silent.gain.value = 0;
      c.node.port.onmessage = e => { if (capture === c && enabled && available()) sample(c, e.data, context.sampleRate); };
      c.meter = H.voiceMeter(context);
      c.source.connect(c.meter.node);
      c.source.connect(c.node).connect(c.silent).connect(output);
      return c;
    } catch {
      if (capture === c) { stopCapture(); H.ui?.toast('Mic unavailable'); }
      return null;
    }
  }
  async function hold(on) {
    if (!on) { if (capture) { capture.held = false; capture.until = g.performance.now() + TAIL * 1000; } return; }
    const c = capture || await open();
    if (!c || c.held) return;
    c.held = true;
    if (!openMic) for (let i = 0; i < RING; i++) packetSample(c, c.ring[(c.at + i) % RING]);      // what was said just before V went down (an open mic sent it already)
  }

  const layout = id => {
    if (map?.id === id) return map;
    const room = H.get(id);
    if (!room) return null;
    if (!layouts.has(room)) layouts.set(room, { spots: H.layout(room).spots.filter(s => s.to) });
    return layouts.get(room);
  };
  function spatial(sound) {
    const { at, context, gain, pan, low, fx } = sound;
    const near = listener && H.voiceRoomsNear(listener.room, at.room, layout);
    const mix = near ? H.voiceMix(listener, at, map, true) : { gain: 0, pan: 0 };
    const t = context.currentTime;
    gain.gain.setTargetAtTime(mix.gain * fx.gain, t, .025);
    pan.pan.setTargetAtTime(mix.pan, t, .025);
    low.frequency.setTargetAtTime(Math.min(fx.band[1], mix.muffled ? 800 : 20000), t, .025);
  }
  function impulse(context) {
    if (!impulses.has(context)) {
      const response = context.createBuffer(2, Math.floor(context.sampleRate * .65), context.sampleRate);
      for (let i = 0; i < response.numberOfChannels; i++) {
        const data = response.getChannelData(i);
        for (let j = 0; j < data.length; j++) data[j] = (Math.random() * 2 - 1) * (1 - j / data.length) ** 3;
      }
      impulses.set(context, response);
    }
    return impulses.get(context);
  }
  const NPC_FX = { gain: 1, rate: 1, band: [80, 14000], reverb: .14 };
  const durations = new Map();
  const asset = id => /^[\w-]+(?:\/[\w-]+)*$/.test(id) && 'assets/voice/' + id + '.mp3';
  function audioTime(id) {
    const url = id && asset(id);
    if (!url) return;
    if (!durations.has(id)) {
      durations.set(id, 0);
      const a = new Audio();
      a.preload = 'metadata';
      a.onloadedmetadata = () => durations.set(id, a.duration);
      a.src = url;
    }
    return durations.get(id);
  }
  async function play({ at, wav, audio, fx, npc, e = npc, more } = {}) {
    const bus = H.sound?.voiceBus();
    if (!at || !(wav || audio) || !fx || !bus || !listener || !H.voiceRoomsNear(listener.room, at.room, layout)) return;
    const { context, output } = bus, connection = joined, line = npcLine;
    let source, media;
    if (audio) {
      media = new Audio(audio);
      source = context.createMediaElementSource(media);
    } else {
      let buffer;
      try { buffer = await context.decodeAudioData(Uint8Array.from(g.atob(wav), c => c.charCodeAt(0)).buffer); }
      catch { return; }
      if (!net.live || joined !== connection || npc && line !== npcLine || !listener || !H.voiceRoomsNear(listener.room, at.room, layout)) return;
      source = context.createBufferSource();
      source.buffer = buffer; source.playbackRate.value = fx.rate;
    }
    const high = context.createBiquadFilter(), low = context.createBiquadFilter();
    const gain = context.createGain(), pan = context.createStereoPanner(), dry = context.createGain(), wet = context.createGain();
    const reverb = context.createConvolver();
    high.type = 'highpass';
    high.frequency.value = fx.band[0];
    low.type = 'lowpass';
    low.frequency.value = fx.band[1];
    reverb.buffer = impulse(context);
    dry.gain.value = 1 - fx.reverb;
    wet.gain.value = fx.reverb;
    gain.gain.value = 0;
    source.connect(high).connect(low);
    low.connect(dry).connect(gain);
    low.connect(reverb).connect(wet).connect(gain);
    const meter = H.voiceMeter(context);
    gain.connect(pan).connect(meter.node).connect(output);
    const sound = { at, context, fx, gain, pan, low, npc, e, meter, playing: !media };
    const prev = more && npc && [...sounds].filter(o => o.npc === npc && o.ends).pop();      // the next part of a reply: it starts when the part before it ends
    const when = prev ? Math.max(context.currentTime, prev.ends + .12) : 0;
    if (!media) sound.ends = (when || context.currentTime) + source.buffer.duration / fx.rate;
    const cleanup = () => {
      clearTimeout(tail);
      sounds.delete(sound);
      for (const node of [source, high, low, dry, reverb, wet, gain, pan, meter.node]) node.disconnect();
    };
    let tail;
    const playback = media || source;
    sound.stop = () => { playback.onended = null; media ? media.pause() : source.stop(); cleanup(); };
    playback.onended = () => {
      sound.playing = false;
      sound.stop = cleanup; tail = setTimeout(cleanup, 700);
    };
    sounds.add(sound);
    spatial(sound);
    if (media) media.play().then(() => { sound.playing = !media.paused; }, cleanup); else source.start(when);
  }
  const sendOpt = () => net.sendObject({ t: 'voice-opt', on: enabled });
  const V = H.entityVoice = {
    hold, audioTime,
    get sending() { return !!capture && (capture.held || openMic || g.performance.now() < capture.until) && !!capture.stream && available(); },
    myLevel() { return V.sending ? capture.meter?.read() ?? 0 : 0; },
    speakers() {
      return [...sounds].filter(s => s.playing && s.e != null)
        .map(s => ({ id: s.e, room: s.at.room, level: H.muted ? 0 : s.meter.read() }));
    },
    hush(e) { for (const sound of sounds) if (sound.npc === e) { try { sound.gain.gain.setTargetAtTime(0, sound.context.currentTime, .04); } catch { } setTimeout(() => sound.stop(), 160); } },      // cut off mid-word, quickly but not with a click
    line(d) {
      if (d.say.more) return;                          // the next part of the same reply: the part playing finishes, and its audio follows as ent-say
      npcLine++;
      for (const sound of sounds) if (sound.npc && sound.at.room === d.at.room) sound.stop();
      const id = d.say.audio, audio = id && asset(id);
      if (audio && listener?.room === d.at.room) play({ at: d.at, audio, fx: NPC_FX, npc: d.e });
    },
    stop() {
      stopCapture();
      listener = null;
      for (const sound of sounds) sound.stop();
    },
    load() { if (!H.TEST) try { enabled = g.localStorage.getItem(KEEP) === '1'; } catch { } },
    get enabled() { return enabled; }, get openMic() { return openMic; },
    toggleOpen() { openMic = !openMic; try { g.localStorage.setItem('hum-open-mic', openMic ? '1' : '0'); } catch { } if (openMic && !enabled) V.toggle(); if (openMic) H.ui?.toast('Open mic: everything you say goes to the game server while this is on', 4); }, get available() { return available(); },
    toggle() {                                         // a row in Settings: off until the player turns it on
      enabled = !enabled;
      if (!enabled) stopCapture(); else open();
      try { g.localStorage.setItem(KEEP, enabled ? '1' : '0'); } catch { }
      if (net.live) sendOpt();
      if (enabled) H.ui?.toast('Your mic stays open while this is on, but only what you say while holding V goes to the game server, where it may be turned into text');   // where it goes, said once each time it is turned on
    },
    update(playing, q, me) {
      listener = playing && q ? { room: q.id, x: me.x, y: me.y } : null;
      if (playing && enabled && !capture && available() && !V.opening) { V.opening = true; open().finally(() => { V.opening = false; }); }      // warm, so the first press keeps the first word
      map = q;
      if (!listener && capture) stopCapture();
      for (const sound of sounds) {
        if (sound.npc && listener?.room !== sound.at.room) { sound.stop(); continue; }
        const b = sound.npc && H.state?.life[sound.at.room]?.list.find(b => b.id === sound.npc);
        if (b) { sound.at.x = b.x; sound.at.y = b.y; }
        spatial(sound);
      }
    },
  };
  net.on('welcome', () => { joined = g.performance.now(); seq = -1; if (enabled && available()) sendOpt(); })
    .on('ent-say', d => play({ ...d, npc: d.e?.toString().startsWith('scene:') ? d.e : undefined })).on('close', V.stop);
})(window);
