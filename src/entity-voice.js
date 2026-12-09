// Entity listening is a separate microphone opt-in from peer voice chat.
(function (g) {
  const H = g.HUM, net = H.net, KEEP = 'hum-entity-voice';
  const available = () => !H.TEST && net.live && !!g.navigator?.mediaDevices?.getUserMedia;
  let enabled = false, capture, joined, seq = -1, listener, map;
  const sounds = new Set(), layouts = new WeakMap(), impulses = new WeakMap();
  const elapsed = () => g.performance.now() - joined;

  function stopCapture() {
    const c = capture;
    capture = null;
    if (!c) return;
    if (c.processor) c.processor.onaudioprocess = null;
    c.source?.disconnect();
    c.processor?.disconnect();
    c.silent?.disconnect();
    c.stream?.getTracks().forEach(track => track.stop());
  }

  function sample(c, data, rate) {
    // Average source samples over each 16 kHz sample's interval, including across callbacks.
    const width = rate / 16000;
    for (const value of data) {
      let left = 1;
      while (left > 1e-8) {
        const n = Math.min(left, width - c.weight);
        c.sum += value * n;
        c.weight += n;
        left -= n;
        if (c.weight < width - 1e-8) continue;
        const x = Math.max(-1, Math.min(1, c.sum / width));
        c.packet.setInt16(5 + 2 * c.samples++, Math.round(x * (x < 0 ? 32768 : 32767)), true);
        c.weight = c.sum = 0;
        if (c.samples === 1600) {
          const wallSeq = Math.floor((elapsed() - 100) / 100);
          if (c.seq == null || c.seq < wallSeq - 5) c.seq = Math.max(seq + 1, wallSeq, 0);
          seq = c.seq++;
          c.packet.setUint32(1, seq, true);
          net.sendBinary(c.packet.buffer);
          c.samples = 0;
        }
      }
    }
  }

  async function hold(on) {
    if (!on) { stopCapture(); return; }
    if (!enabled || !available() || capture) return;
    const bus = H.sound?.voiceBus(true);
    if (!bus) return;
    const { context, output } = bus;
    const c = capture = { packet: new DataView(new ArrayBuffer(3205)), samples: 0, weight: 0, sum: 0 };
    c.packet.setUint8(0, 1);
    try {
      const stream = await g.navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
      if (capture !== c) { stream.getTracks().forEach(track => track.stop()); return; }
      c.stream = stream;
      c.source = context.createMediaStreamSource(stream);
      c.processor = context.createScriptProcessor(2048, 1, 1);
      c.silent = context.createGain();
      c.silent.gain.value = 0;
      c.processor.onaudioprocess = e => {
        if (capture === c && enabled && available()) sample(c, e.inputBuffer.getChannelData(0), context.sampleRate);
      };
      c.source.connect(c.processor).connect(c.silent).connect(output);
    } catch {
      if (capture === c) { stopCapture(); H.ui?.toast('Mic unavailable'); }
    }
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
  async function play({ at, wav, fx } = {}) {
    const bus = H.sound?.voiceBus();
    if (!at || !wav || !fx || !bus || !listener || !H.voiceRoomsNear(listener.room, at.room, layout)) return;
    const { context, output } = bus, connection = joined;
    let buffer;
    try { buffer = await context.decodeAudioData(Uint8Array.from(g.atob(wav), c => c.charCodeAt(0)).buffer); }
    catch { return; }
    if (!net.live || joined !== connection || !listener || !H.voiceRoomsNear(listener.room, at.room, layout)) return;
    const source = context.createBufferSource(), high = context.createBiquadFilter(), low = context.createBiquadFilter();
    const gain = context.createGain(), pan = context.createStereoPanner(), dry = context.createGain(), wet = context.createGain();
    const reverb = context.createConvolver();
    source.buffer = buffer;
    source.playbackRate.value = fx.rate;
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
    gain.connect(pan).connect(output);
    const sound = { at, context, fx, gain, pan, low, source };
    const cleanup = () => {
      clearTimeout(tail);
      sounds.delete(sound);
      for (const node of [source, high, low, dry, reverb, wet, gain, pan]) node.disconnect();
    };
    let tail;
    sound.stop = () => { source.onended = null; source.stop(); cleanup(); };
    source.onended = () => { tail = setTimeout(cleanup, 700); };
    sounds.add(sound);
    spatial(sound);
    source.start();
  }
  const sendOpt = () => net.sendObject({ t: 'voice-opt', on: enabled });
  const V = H.entityVoice = {
    hold,
    stop() {
      stopCapture();
      listener = null;
      for (const sound of sounds) sound.stop();
    },
    load() { if (!H.TEST) try { enabled = g.localStorage.getItem(KEEP) === '1'; } catch { } },
    get enabled() { return enabled; }, get available() { return available(); },
    toggle() {                                         // a row in Settings: off until the player turns it on
      enabled = !enabled;
      if (!enabled) stopCapture();
      try { g.localStorage.setItem(KEEP, enabled ? '1' : '0'); } catch { }
      if (net.live) sendOpt();
      if (enabled) H.ui?.toast('Your voice goes to the game server, and may be turned into text there');   // where it goes, said once each time it is turned on
    },
    update(playing, q, me) {
      listener = playing && net.live && net.room ? { room: net.room, x: me.x, y: me.y } : null;
      map = q;
      if (!listener && capture) stopCapture();
      for (const sound of sounds) spatial(sound);
    },
  };
  net.on('welcome', () => { joined = g.performance.now(); seq = -1; if (enabled && available()) sendOpt(); })
    .on('ent-say', play).on('close', V.stop);
})(window);
