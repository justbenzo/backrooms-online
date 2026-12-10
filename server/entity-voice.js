// The world's private microphone input and entity playback. No voice state goes in saves.
const Voice = require('../voice/voice');
const { displayText } = require('../voice/orpheus');
const FRAME = 1600, STEP = .1, AGE = 120, COOLDOWN = 90;

module.exports = function entityVoice({ players, now, hear, utter, forget, suggest, present, near, send,
  local = process.env.HUM_LLM_ON === '1', brain, stt } = {}) {
  function remoteHear(pcm, { signal, timeout } = {}) {
    let m = 1; for (let i = 0; i < pcm.length; i++) m = Math.max(m, Math.abs(pcm[i])); if (m < 23000) { const k = Math.min(30, 23000 / m); pcm = Int16Array.from(pcm, v => Math.max(-32767, Math.min(32767, Math.round(v * k)))); }      // quiet mics: bring speech up before speech to text
    if (!brain.connected) return Promise.resolve(null);
    const buf = Buffer.alloc(pcm.length * 2);
    for (let i = 0; i < pcm.length; i++) buf.writeInt16LE(pcm[i], i * 2);
    if (process.env.HUM_DEBUG_VOICE === 'text') { const f = require('os').tmpdir() + '/hum-utt-' + Date.now() + '.raw'; require('fs').writeFileSync(f, buf); console.log('voice: sent', (pcm.length / 16000).toFixed(2), 's to speech to text, saved', f); }
    return brain.call('hear', { pcm: buf.toString('base64'), timeout }, { signal, timeout });
  }
  const llm = local ? { url: 'http://127.0.0.1:11434' } : brain && {
    pick: async opts => await brain.call('pick', {}, opts) || { model: null, why: 'brain unavailable' },
    ask: ({ signal, url, ...a }) => brain.call('ask', a, { signal })
  };
  const tts = local || brain && {
    async voice(want, opts) {
      const voices = await brain.call('voices', {}, opts);
      return want.find(v => voices?.includes(v)) || null;
    },
    async say(text, { signal, ...opts }) {
      const wav = await brain.call('say', { text, ...opts }, { signal });
      return wav ? Buffer.from(wav, 'base64') : null;
    }
  };
  const v = Voice.create({ stt: stt === undefined ? local || (brain ? remoteHear : false) : stt, llm: llm ?? false, tts: tts ?? false, utter: e => { if (process.env.HUM_DEBUG_VOICE) console.log('voice: utterance', e.player, e.transcribed ? 'words' : 'sound', e.text ? e.text.length : ''); deliver(players.get(e.player), e); } });
  const inputs = new Map(), plans = new WeakMap(), suits = new Map(), cooldowns = new Map();
  const account = p => p.key ?? p.name;
  let pending = new AbortController();
  function cancel() {
    pending.abort();
    pending = new AbortController();
  }
  v.on(e => {
    const p = players.get(e.player);
    if (p?.room && inputs.has(p.id)) hear(p, e);
  });

  function deliver(p, e) {
    if (p?.room && inputs.has(p.id)) utter?.(p, e);
  }
  function opt(p, on) {
    if (on) {
      if (!inputs.has(p.id)) {
        inputs.set(p.id, { seq: -1 });
        v.optIn(p.id);
      }
    } else if (inputs.delete(p.id)) {
      cancel();
      v.optOut(p.id);
      forget(p);
    }
  }

  const dbg = (p, why) => { if (!process.env.HUM_DEBUG_VOICE) return; const k = p.id + why; if (dbg[k] && Date.now() - dbg[k] < 3000) return; dbg[k] = Date.now(); console.log(`voice: frame from ${p.name}: ${why}`); };
  function frame(p, packet) {
    const input = inputs.get(p.id);
    if (!input || !p.room || packet.length !== 5 + FRAME * 2 || (packet[0] & ~6) !== 1) { dbg(p, !input ? 'not opted in' : !p.room ? 'no room' : 'bad packet ' + packet.length); return false; }
    const seq = packet.readUInt32LE(1), t = p.voiceJoined + seq * STEP, time = now();
    if (seq <= input.seq || t < time - 1 || t > time + .5) { dbg(p, `dropped: seq ${seq} after ${input.seq}, ${(t - time).toFixed(2)} s off the clock`); return false; }
    if (process.env.HUM_DEBUG_VOICE) { let m = 0; for (let i = 5; i < packet.length; i += 2) m = Math.max(m, Math.abs(packet.readInt16LE(i))); dbg(p, 'ok, peak ' + (20 * Math.log10(m / 32768 + 1e-9)).toFixed(0) + ' dB' + (packet[0] & 4 ? ' open' : '') + (packet[0] & 2 ? ' echo' : '')); }
    input.seq = seq;
    const pcm = new Int16Array(FRAME);
    for (let i = 0; i < FRAME; i++) pcm[i] = packet.readInt16LE(5 + i * 2);
    return v.feed(p.id, pcm, t, packet[0] & 6);      // bit 2: open mic, bit 1: game voices playing at the client (see src/entity-voice.js)
  }

  function advance() {
    const time = now();
    v.advance(time);
    for (const [room, until] of cooldowns) if (time >= until) cooldowns.delete(room);
  }

  function broadcast(b, room, clip, signal) {
    if (signal.aborted || !clip || !present(b, room)) return;
    const at = { room, x: b.x, y: b.y };
    const text = clip.text && displayText(clip.text);
    for (const p of players.values()) if (near(p.room, room)) {
      send(p, 'ent-say', { e: b.id, at, wav: clip.wav, fx: clip.fx, ...(text && { text }) });
    }
  }

  function tick(b, room, ctx) {
    if (b.staged || b.mode === 'gone' || b.lost) return;
    const time = now(), ai = local || brain?.connected, planDue = ai && time >= (plans.get(b) ?? 0);
    const echoDue = b.k === 'stealer' && !cooldowns.has(room);
    if (!planDue && !echoDue) return;
    const at = { room, x: b.x, y: b.y }, signal = pending.signal;
    const suit = b.wears && suits.get(b.id);
    const wearer = suit && [...players.values()].find(p => account(p) === suit);
    const request = { kind: b.k, now: time, at, signal, ctx: { ...ctx, wears: wearer?.name } };
    if (planDue) {
      plans.set(b, time + 4);
      v.plan(request).then(plan => {
        if (!signal.aborted && present(b, room)) suggest(b, plan);
      }).catch(() => {});
    }

    if (!echoDue || (b.wears && !inputs.has(wearer?.id))) return;
    const echo = v.echo(wearer?.id ?? null, { now: time, at, minAgo: AGE });
    if (!echo) return;
    cooldowns.set(room, time + COOLDOWN);
    let playback = { wav: Voice.wav.write(echo.pcm).toString('base64'), fx: echo.fx };
    if (ai && !b.wears) {
      const drop = () => { playback = null; };
      signal.addEventListener('abort', drop, { once: true });
      v.speak(request).then(line => {
        const clip = line.by === 'llm' && line.wav ? { ...line, wav: line.wav.toString('base64') } : playback;
        broadcast(b, room, clip, signal);
      }).catch(() => broadcast(b, room, playback, signal))
        .finally(() => signal.removeEventListener('abort', drop));
    } else broadcast(b, room, playback, signal);
  }

  return {
    opt, frame, advance, tick, utter: deliver,
    room(p) { v.resetEar(p.id); },
    join(p) { p.voiceJoined = now(); v.names([...players.values()].map(p => p.name)); },
    leave(p) {
      opt(p, false);
      v.names([...players.values()].map(p => p.name));
    },
    wear(b, p) { suits.set(b.id, account(p)); },
    shed(b) { suits.delete(b.id); },
    end() { cancel(); v.end(); inputs.clear(); suits.clear(); cooldowns.clear(); }
  };
};
