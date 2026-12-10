// Entities that listen. One object per game session; the multiplayer server feeds it 16 kHz mono PCM per opted-in player and asks it what entities hear, say and want.
// Stages (ROADMAP.md section 4), each still works when the next is missing: 1 echo.js repeats you, 2 ear.js notices, 3 speak() talks, 4 plan() picks an intention.
const W = require('./wav'), { Echo, FX } = require('./echo'), { Ear } = require('./ear'), M = require('./minds'), STT = require('./stt'), LLM = require('./llm'), TTS = require('./tts');
const SAY = { type: 'object', properties: { say: { type: 'string' } }, required: ['say'] };   // only the words spoken: small models narrate otherwise
const BREAKS = /backrooms|skin.?stealer|entit|monster|\bAI\b|\bplayers?\b|\bas an?\b|\bI am the\b|imitat|mimic|lure/i;   // a line that gives itself away is dropped, and stage 1 plays instead

function create({ names = [], words, loud, quiet, ago = 600, stt = true, llm = true, tts = true, budget = 6000, think = 2500, utter = () => {} } = {}) {
  const echo = new Echo({ ago }), opted = new Set(), subs = new Set(), log = [];
  const hear = stt === true ? STT.hear : typeof stt === 'function' ? stt : null;
  const speak = tts === true ? TTS.say : typeof tts === 'function' ? tts : tts?.say?.bind(tts);
  const voiceFor = tts?.voice?.bind(tts) || TTS.voice;
  const custom = typeof llm?.pick === 'function' && typeof llm?.ask === 'function';
  const pick = opts => custom ? llm.pick(opts) : LLM.pick(llm.url);
  const ask = opts => custom ? llm.ask(opts) : LLM.ask(opts);
  const emit = e => { log.push(e); while (log.length && e.t - log[0].t > 180) log.shift(); for (const f of subs) f(e); };
  const ear = new Ear({ names, words, loud, quiet, hear, emit, utter: u => { echo.keep(u.player, u); utter({ player: u.player, loud: u.loud, quiet: u.quiet, speech: u.speech, open: u.open, echo: u.echo }); }, text: utter });
  let mc = null;                                                                    // which model, checked at most every 30 s
  const model = async opts => { if (!llm) return null; if (custom) { const p = await pick(opts); return p?.model ? { model: p.model } : null; } if (llm.model) return { url: llm.url, model: llm.model }; if (mc && Date.now() - mc.at < 30000) return mc.m; const p = await pick(); mc = { at: Date.now(), m: p.model ? { url: llm.url, model: p.model } : null }; return mc.m; };
  const back = (why, now, at) => { const c = echo.clip(null, { now, at }); return c ? { by: 'echo', why, ...c, wav: W.write(c.pcm) } : { by: 'none', why: why + '; nothing kept to play back', at }; };

  const V = {
    optIn(id) { opted.add(id); echo.optIn(id); },
    optOut(id) { opted.delete(id); echo.optOut(id); ear.drop(id); for (let i = log.length; i--;) if (log[i].player === id) log.splice(i, 1); },
    // pcm: Int16Array, 16 kHz mono, any length (100 ms = 1600 samples is the expected size). t: session seconds at its first sample. flags: see Ear.feed. Ignored unless opted in.
    feed(id, pcm, t, flags) { if (!opted.has(id)) return false; ear.feed(id, pcm, t, flags); return true; },
    on(f) { subs.add(f); return () => subs.delete(f); },
    events: (now, win = 30) => log.filter(e => now - e.t <= win),
    resetEar(id) { ear.drop(id); },
    names(l) { names = l; ear.words(l, words); },
    // Stage 1. at: the entity's position, passed straight back so the client plays it from there.
    echo: (id, options) => echo.clip(id ?? null, options),
    // Stage 3. e: { kind: 'stealer'|'smiler', at, now, wears?, ctx? }. Resolves within `budget` ms, always.
    async speak(e) {
      const K = M.KINDS[e.kind], t0 = Date.now(), left = () => budget - (Date.now() - t0);
      if (!K) return { by: 'none', why: 'unknown kind ' + e.kind };
      if (!K.speaks) { const s = M.sum(log, e.now, 10); return { by: 'sound', sound: s.loud ? 'grin' : 'breath', at: e.at, fx: { reverb: .5, gain: .6 } }; }   // the Smiler never says a word
      if (e.wears) { const c = echo.clip(e.wears, { now: e.now, at: e.at, ago: 30 }); if (c) return { by: 'echo', why: 'it wears their suit, so it uses their voice', ...c, wav: W.write(c.pcm) }; }
      const m = await model({ signal: e.signal, timeout: Math.max(1, left()) }); if (e.signal?.aborted) return { by: 'none' }; if (!m) return back('no language model', e.now, e.at);
      if (custom && left() <= 0) return back('language model too slow', e.now, e.at);
      const s = M.sum(log, e.now, 60, e.ctx), j = await ask({ ...m, system: K.talk, prompt: M.told(s, names) + '\nSay one line now, as their friend.', schema: SAY, signal: e.signal, timeout: Math.max(custom ? 1 : 300, left() - 1800), max: 40 });
      if (e.signal?.aborted) return { by: 'none' };
      const raw = j && typeof j.say === 'string' ? j.say : '', text = raw.replace(/^["'\s]+|["'\s]+$/g, '').split(/\s+/).slice(0, 14).join(' ');
      if (!text || BREAKS.test(text)) return back(text ? 'the model broke character' : 'language model too slow or failed', e.now, e.at);
      if (!speak) return { by: 'text', text, at: e.at, why: 'no text to speech' };
      const voice = await voiceFor(K.voices, { signal: e.signal, timeout: Math.min(3000, Math.max(1, left() - 300)) });
      if (e.signal?.aborted) return { by: 'none' };
      if (custom && left() <= 0) return back('text to speech too slow', e.now, e.at);
      const wav = await speak(text, { voice, rate: K.tts, timeout: Math.max(custom ? 1 : 300, left()), signal: e.signal });
      if (e.signal?.aborted) return { by: 'none' };
      if (!wav) return back('text to speech failed', e.now, e.at);
      return { by: 'llm', model: m.model, text, wav, at: e.at, ms: Date.now() - t0, fx: { ...FX, pitch: 0, rate: 1 } };
    },
    // Stage 4. Resolves to { intent, why, by }. The game decides whether and how to act on it.
    async plan(e) {
      const t0 = Date.now(), left = () => think - (Date.now() - t0);
      const K = M.KINDS[e.kind] || M.KINDS.smiler, s = M.sum(log, e.now, 30, e.ctx), r = M.rule(e.kind, s, names), m = await model({ signal: e.signal, timeout: think }); if (!m || e.signal?.aborted || (custom && left() <= 0)) return r;
      const schema = { type: 'object', properties: { intent: { type: 'string', enum: K.can }, why: { type: 'string' } }, required: ['intent', 'why'] };
      const j = await ask({ ...m, system: K.plan + ' Answer in JSON: {"intent": one of ' + K.can.join('|') + ', "why": a few words}.', prompt: M.told(s, names) + `\nWhat do you do next? One of: ${K.can.join(', ')}.`, schema, signal: e.signal, timeout: custom ? Math.max(1, left()) : think, max: 40, temp: .4 });
      return j && K.can.includes(j.intent) ? { intent: j.intent, why: String(j.why || '').slice(0, 80), by: 'llm', model: m.model } : { ...r, why: r.why + ' (model too slow or off)' };
    },
    async status() { const [s, l] = await Promise.all([hear === STT.hear && STT.detect(), llm ? pick() : { model: null, why: 'turned off' }]);
      return { stt: hear === STT.hear ? (s.name || s.missing) : hear ? 'custom' : 'off', llm: l.model || `${l.why}. ${l.missing || ''}`.trim(), tts: speak === TTS.say ? (TTS.has() ? 'macOS say' : TTS.HOW) : speak ? 'custom' : 'off', opted: [...opted], kept: echo.stats() }; },
    warm: async () => { const m = await model(); return m ? custom ? ask({ ...m, prompt: 'ok', max: 1, timeout: 60000 }) : LLM.warm(m) : null; },
    advance(now) { ear.advance(now); echo.advance(now); for (let i = log.length; i--;) if (now - log[i].t > 180) log.splice(i, 1); },
    flush() { ear.flush(); }, idle: () => ear.idle(),
    end() { for (const id of [...opted]) V.optOut(id); echo.end(); log.length = 0; subs.clear(); }      // session over: every clip, word and event is gone
  };
  return V;
}
module.exports = { create, FX, BREAKS, INTENTS: M.INTENTS, KINDS: M.KINDS, wav: W };
