// One authenticated worker, with bounded requests that fail back to the game.
const { timingSafeEqual } = require('crypto');
const LIMIT = 2 << 20;
const npcStyle = '\nWrite dialogue that sounds natural aloud. Let it ramble a little with fillers like "uh" or "like", false starts, or a thought trailing off with "...". Occasionally use an Orpheus cue such as <chuckle>, <laugh>, or <sigh>. Keep it to at most two sentences.';
const valid = {
  hear: r => typeof r === 'string',
  pick: r => r && (r.model === null || typeof r.model === 'string'),
  ask: (r, a) => a.schema ? (a.schema.type !== 'object' || (r && typeof r === 'object' && !Array.isArray(r))) : typeof r === 'string',
  npc: r => typeof r?.say === 'string' && r.say.length <= 240 && !Array.isArray(r),
  say(r) {
    if (typeof r !== 'string') return false;
    const wav = Buffer.from(r, 'base64');
    return wav.length >= 44 && wav.toString('ascii', 0, 4) === 'RIFF' && wav.toString('ascii', 8, 12) === 'WAVE' && wav.toString('base64') === r;
  },
  voices: r => Array.isArray(r) && r.every(v => typeof v === 'string')
};

function create({ key = process.env.HUM_BRAIN_KEY, log = () => {}, authTimeout = 5000 } = {}) {
  const secret = Buffer.from(key || '');
  let active = null, id = 0;

  function attach(sock, send) {
    if (!secret.length) { sock.destroy(); return () => {}; }
    const pending = new Map(), brain = { sock, send, pending };
    const deadline = setTimeout(() => sock.destroy(), authTimeout);
    function gone() {
      clearTimeout(deadline);
      for (const done of pending.values()) done(null);
      if (active === brain) { active = null; log('brain disconnected'); }
    }
    sock.once('close', gone);
    return s => {
      if (sock.destroyed) return;
      let m;
      try {
        if (typeof s !== 'string' || Buffer.byteLength(s) > LIMIT) return sock.destroy();
        m = JSON.parse(s);
      } catch { return sock.destroy(); }
      if (active !== brain) {
        const k = Buffer.from(m?.t === 'brain' && typeof m.key === 'string' ? m.key : '');
        if (k.length !== secret.length || !timingSafeEqual(k, secret)) return sock.destroy();
        clearTimeout(deadline);
        if (active) {
          for (const done of active.pending.values()) done(null);
          active.sock.destroy();
          log('brain disconnected (replaced)');
        }
        active = brain;
        log('brain connected');
        try { send({ t: 'brain', ok: true }); } catch { sock.destroy(); }
      } else if (Number.isSafeInteger(m?.id)) pending.get(m.id)?.(m.r);
    };
  }

  function call(op, a = {}, { timeout = a.timeout ?? 6000, signal } = {}) {
    const brain = active;
    if (!brain || brain.sock.destroyed || brain.pending.size >= 64 || signal?.aborted || !Object.hasOwn(valid, op)) return Promise.resolve(null);
    return new Promise(resolve => {
      const n = ++id, cancel = () => done(null);
      const done = r => {
        clearTimeout(timer);
        brain.pending.delete(n);
        signal?.removeEventListener('abort', cancel);
        resolve(r != null && valid[op](r, a) ? r : null);
      };
      const timer = setTimeout(cancel, timeout);
      brain.pending.set(n, done);
      signal?.addEventListener('abort', cancel, { once: true });
      try {
        brain.send({ id: n, op, a: op === 'npc' ? { ...a, system: (a.system || '') + npcStyle } : a });
      } catch { cancel(); }
    });
  }

  return { enabled: !!secret.length, get connected() { return !!active && !active.sock.destroyed; }, attach, call };
}
module.exports = { create, LIMIT };
