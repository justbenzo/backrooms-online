// Text to speech with macOS `say`, straight to 16 kHz WAV. Hard timeout; null on failure.
const fs = require('fs'), path = require('path'), { run, which, tmp, rm } = require('./sys');
const HOW = 'missing: macOS `say` (only on macOS). No fallback voice: entities play back stage 1 clips instead';
let voices;
async function list() { if (voices) return voices; const s = which('say'); if (!s) return voices = []; const r = await run(s, ['-v', '?'], { timeout: 3000 }); return voices = r.ok ? r.out.split('\n').map(l => l.match(/^(.+?)\s{2,}[a-z]{2}_[A-Z]{2}/)).filter(Boolean).map(m => m[1].trim()) : []; }
// want: voice names in order of preference. First one installed wins; else the system voice.
async function voice(want = []) { const l = await list(); return want.find(v => l.includes(v)) || null; }
async function say(text, { voice: v = null, rate = 0, timeout = 4000, signal } = {}) {
  const s = which('say'); if (!s || !text || signal?.aborted) return null;
  const d = tmp(), f = path.join(d, 'o.wav');
  const cleanup = () => rm(d);
  signal?.addEventListener('abort', cleanup, { once: true });
  try { const r = await run(s, [...(v ? ['-v', v] : []), ...(rate ? ['-r', String(rate)] : []), '-o', f, '--file-format=WAVE', '--data-format=LEI16@16000', text], { timeout, signal }); return r.ok && fs.existsSync(f) ? fs.readFileSync(f) : null; }
  finally { signal?.removeEventListener('abort', cleanup); cleanup(); }
}
module.exports = { HOW, list, voice, say, has: () => !!which('say') };
