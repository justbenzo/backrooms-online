// Player voice. Only signalling travels through the game server.
(function (g) {
  const H = g.HUM;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const exitsTo = (map, id) => map?.spots.some(s => s.to === id || (s.to === '@' + id && s.to !== '@case'));
  H.voiceRoomsNear = (a, b, layout) => !!(a && b && (a === b || exitsTo(layout(a), b) || exitsTo(layout(b), a)));
  H.voiceMix = (a, b, map, adjacent = false) => {
    if (a.room !== b.room) return { gain: adjacent ? .14 : 0, pan: 0, muffled: adjacent };
    const dx = b.x - a.x, dy = b.y - a.y, distance = Math.hypot(dx, dy);
    if (!Number.isFinite(distance) || distance >= 14) return { gain: 0, pan: 0, muffled: false };
    const muffled = !!map && !H.grid.clear(map, a.x, a.y, b.x, b.y);
    return { gain: clamp((14 - distance) / 12, 0, 1) * (muffled ? .35 : 1), pan: clamp(dx / 8, -1, 1), muffled };
  };

  const net = H.net;
  if (!net) return;
  const KEEP = 'hum-voice', peers = new Map(), layouts = new WeakMap();
  const time = () => g.performance.now();
  let enabled = false, active = false, held = false, mic, micAudio, request, session = 0, nextMix = 0, nextReady = 0, currentMap;
  H.voiceThreshold = .003;
  H.voiceMeter = context => {
    const node = context.createAnalyser(), samples = new Float32Array(node.fftSize);
    let level = 0, last = -Infinity;
    return {
      node,
      read() {
        if (context.state !== 'running') return 0;
        const now = time(), dt = now - last;
        if (dt < 8) return level;
        last = now;
        node.getFloatTimeDomainData(samples);
        let power = 0;
        for (const sample of samples) power += sample * sample;
        const rms = clamp(Math.sqrt(power / samples.length), 0, 1);
        level += (rms - level) * (1 - Math.exp(-dt / (rms > level ? 18 : 60)));
        return level;
      },
      reset() { level = 0; last = -Infinity; }
    };
  };
  const layout = id => {
    if (currentMap?.id === id) return currentMap;
    const room = H.get(id);
    if (!room) return null;
    if (!layouts.has(room)) layouts.set(room, { spots: H.layout(room).spots.filter(s => s.to) });
    return layouts.get(room);
  };
  const nearby = peer => H.voiceRoomsNear(net.room, peer.room, layout);
  const available = () => !H.TEST && net.live && !!g.RTCPeerConnection && !!g.navigator?.mediaDevices?.getUserMedia;
  const send = (to, data) => net.send('voice', { to, data });
  const alive = p => peers.get(p.id) === p;
  const signal = (p, data) => { if (alive(p)) send(p.id, { ...data, session: p.session }); };
  function drop(p, notify = true) {
    if (!alive(p)) return;
    if (notify) signal(p, { kind: 'bye' });
    peers.delete(p.id);
    p.pc.close();
    if (p.audio) { for (const node of p.audio.nodes) node.disconnect(); if (p.audio.keep) p.audio.keep.srcObject = null; }
  }
  function stop() {
    active = held = V.listening = false;
    currentMap = null;
    nextMix = nextReady = 0;
    request = null;
    mic?.getTracks().forEach(track => track.stop());
    micAudio?.source.disconnect();
    micAudio = mic = null;
    for (const p of peers.values()) drop(p);
  }
  function attachAudio(p, track) {
    const bus = H.sound.voiceBus();
    if (!alive(p) || !bus || p.audio) return;
    const { context, output } = bus;
    const stream = new g.MediaStream([track]), source = context.createMediaStreamSource(stream);
    const keep = g.document ? Object.assign(g.document.createElement('audio'), { muted: true, autoplay: true, srcObject: stream }) : null;   // Chrome gives Web Audio only silence from a remote track that no media element is playing
    keep?.play?.().catch(() => { });
    const filter = context.createBiquadFilter(), gain = context.createGain();
    const pan = context.createStereoPanner(), meter = H.voiceMeter(context);
    filter.type = 'lowpass';
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(pan).connect(meter.node).connect(output);
    p.audio = { context, keep, filter, gain, pan, meter, nodes: [source, filter, gain, pan, meter.node] };
  }
  function open(id, token) {
    const pc = new g.RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const p = { id, pc, session: token, pending: Promise.resolve(), candidates: [], deadline: time() + 15000 };
    peers.set(id, p);
    pc.ontrack = e => attachAudio(p, e.track);
    pc.onicecandidate = ({ candidate }) => {
      if (!candidate || !alive(p)) return;
      const data = { kind: 'ice', candidate: candidate.toJSON() };
      if (p.candidates) p.candidates.push(data);
      else signal(p, data);
    };
    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') p.deadline = Infinity;
      if (pc.connectionState === 'disconnected') p.deadline = time() + 5000;
      if (pc.connectionState === 'failed') drop(p);
    };
    return p;
  }
  const enqueue = (p, work) => {
    p.pending = p.pending.then(() => { if (alive(p)) return work(); }).catch(() => drop(p));
  };
  const track = () => mic?.getAudioTracks().find(t => t.readyState === 'live');
  async function describe(p, description) {
    await p.pc.setLocalDescription(description);
    if (!alive(p)) return;
    const { type, sdp } = p.pc.localDescription;
    signal(p, { kind: type, sdp });
    for (const candidate of p.candidates) signal(p, candidate);
    p.candidates = null;
  }
  function receive({ from, data } = {}) {
    let p = peers.get(from);
    if (!active || !data || !net.roster().some(o => o.id === from && nearby(o))) return;
    // Only the lower player id makes offers. Ready messages from the higher id also allow retries.
    if (data.kind === 'ready' && net.id < from && !p) {
      p = open(from, ++session);
      enqueue(p, async () => {
        p.sender = p.pc.addTransceiver('audio', { direction: 'sendrecv' }).sender;
        if (track()) await p.sender.replaceTrack(track());
        await describe(p, await p.pc.createOffer());
      });
    } else if (data.kind === 'offer' && from < net.id && Number.isSafeInteger(data.session) && p?.session !== data.session) {
      if (p) drop(p, false);
      p = open(from, data.session);
      enqueue(p, async () => {
        await p.pc.setRemoteDescription({ type: 'offer', sdp: data.sdp });
        const audio = p.pc.getTransceivers().find(t => t.receiver.track.kind === 'audio');
        audio.direction = 'sendrecv';
        p.sender = audio.sender;
        if (track()) await p.sender.replaceTrack(track());
        await describe(p, await p.pc.createAnswer());
      });
    } else if (p && data.session === p.session) {
      if (data.kind === 'bye') drop(p, false);
      else if (data.kind === 'answer' && net.id < from) enqueue(p, () => p.pc.setRemoteDescription({ type: 'answer', sdp: data.sdp }));
      else if (data.kind === 'ice') enqueue(p, () => p.pc.addIceCandidate(data.candidate));
    }
  }

  const V = H.voice = {
    get available() { return available(); },
    get enabled() { return enabled; },
    get sending() { return !!track()?.enabled && [...peers.values()].some(p => p.pc.connectionState === 'connected' && p.sender?.track === track()); },
    level(id) {
      const p = peers.get(id);
      return !H.muted && p?.pc.connectionState === 'connected' ? p.audio?.meter.read() ?? 0 : 0;
    },
    myLevel() { return track()?.enabled ? micAudio?.meter.read() ?? 0 : 0; },
    listening: false,
    load() {
      if (!H.TEST) try { enabled = g.localStorage.getItem(KEEP) === '1'; } catch (e) { }
    },
    toggle() {
      if (!available()) return;
      enabled = !enabled;
      try { g.localStorage.setItem(KEEP, enabled ? '1' : '0'); } catch (e) { }
      if (enabled) H.sound.voiceBus(true);
      else stop();
    },
    hold(on) {
      if (on && (!enabled || !available())) return;
      held = on;
      if (on) H.sound.voiceBus(true);
      const t = track();
      if (t) t.enabled = on;
      if (!on) micAudio?.meter.reset();
      if (!on || t || request) return;
      const pending = request = g.navigator.mediaDevices.getUserMedia({ audio: true });
      pending.then(stream => {
        if (request !== pending) { stream.getTracks().forEach(t => t.stop()); return; }
        mic = stream;
        const t = track();
        if (!t) return;
        t.enabled = held;
        micAudio?.source.disconnect();
        const bus = H.sound.voiceBus();
        if (bus) {
          const source = bus.context.createMediaStreamSource(new g.MediaStream([t]));
          const meter = H.voiceMeter(bus.context);
          source.connect(meter.node);
          micAudio = { source, meter };
        }
        for (const p of peers.values()) enqueue(p, () => p.sender?.replaceTrack(t));
      }, () => { if (request === pending) H.ui.toast('Mic unavailable'); })
        .finally(() => { if (request === pending) request = null; });
    },
    stop,
    update(playing, map, me) {
      if (!playing || !enabled || !available() || !net.room) {
        if (active || mic || request) stop();
        return;
      }
      currentMap = map;
      active = true;
      const now = time();
      if (now < nextMix) return;
      nextMix = now + 100;
      V.listening = false;
      const close = net.roster().filter(nearby);
      for (const p of peers.values()) if (!close.some(o => o.id === p.id) || now >= p.deadline) drop(p);
      if (now >= nextReady) {
        nextReady = now + 1000;
        for (const o of close) if (net.id > o.id && !peers.has(o.id)) send(o.id, { kind: 'ready' });
      }
      const listener = { x: me.x, y: me.y, room: net.room };
      for (const o of close) {
        const p = peers.get(o.id), a = p?.audio;
        if (!a) continue;
        const mix = H.voiceMix(listener, o, map, true), t = a.context.currentTime;
        a.gain.gain.setTargetAtTime(mix.gain, t, .025);
        a.pan.pan.setTargetAtTime(mix.pan, t, .025);
        a.filter.frequency.setTargetAtTime(mix.muffled ? 800 : 20000, t, .025);
        if (mix.gain && !H.muted) {
          if (V.level(o.id) > H.voiceThreshold) p.talkingUntil = now + 250;
          if (p.talkingUntil > now) V.listening = true;
        }
      }
    }
  };
  net.on('voice', receive).on('close', stop).on('leave', o => {
    const p = peers.get(o.id);
    if (p) drop(p, false);
  });
})(typeof window !== 'undefined' ? window : globalThis);
