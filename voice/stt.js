// Speech to text, using whatever is already on this machine. Never downloads a model: a backend counts only if its model is already on disk.
const fs = require('fs'), os = require('os'), path = require('path'), { run, which, tmp, rm } = require('./sys'), W = require('./wav');
const HOME = os.homedir();
const MODELS = ['ggml-base.en.bin', 'ggml-tiny.en.bin', 'ggml-small.en.bin', 'ggml-base.bin', 'ggml-tiny.bin'];
const DIRS = [process.env.HUM_WHISPER_DIR, path.join(HOME, '.cache/whisper'), path.join(HOME, '.cache/whisper.cpp'), '/opt/homebrew/share/whisper-cpp', '/usr/local/share/whisper-cpp', path.join(__dirname, 'models')].filter(Boolean);
const HOW = 'missing: speech to text. Install with: brew install whisper-cpp && mkdir -p ~/.cache/whisper && curl -L -o ~/.cache/whisper/ggml-base.en.bin https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-base.en.bin   (whisper-cpp ~10 MB, model 148 MB; ggml-tiny.en.bin is 78 MB and less accurate)';

let found;
async function detect() {
  if (found !== undefined) return found;
  const model = process.env.HUM_WHISPER_MODEL || DIRS.flatMap(d => MODELS.map(m => path.join(d, m))).find(f => fs.existsSync(f));
  const bin = ['whisper-cli', 'whisper-cpp', 'whisper.cpp'].map(which).find(Boolean);
  if (bin && model) return found = { name: `whisper.cpp (${path.basename(model)})`, go: (f, ms, signal) => run(bin, ['-m', model, '-f', f, '-l', 'en', '-nt', '-np', '-t', '4'], { timeout: ms, signal }) };
  const py = which('python3'), why = [!bin && 'whisper-cli', bin && !model && 'a ggml whisper model'].filter(Boolean);
  if (py) {
    if ((await run(py, ['-c', 'import faster_whisper'], { timeout: 4000 })).ok) {
      const hub = path.join(HOME, '.cache/huggingface/hub'), m = fs.existsSync(hub) && fs.readdirSync(hub).find(d => /faster-whisper-(tiny|base|small)/.test(d));
      if (m) { const size = m.match(/(tiny|base|small)(\.en)?/)[0];
        return found = { name: `faster-whisper (${size})`, go: (f, ms, signal) => run(py, ['-c', `import sys;from faster_whisper import WhisperModel as M;s,_=M("${size}",device="cpu",compute_type="int8").transcribe(sys.argv[1],language="en");print(" ".join(x.text for x in s))`, f], { timeout: ms, signal, env: { HF_HUB_OFFLINE: '1' } }) }; }
      why.push('a cached faster-whisper model');
    }
    const pt = ['base.en', 'tiny.en', 'base', 'tiny'].find(m => fs.existsSync(path.join(HOME, '.cache/whisper', m + '.pt')));
    if (pt && (await run(py, ['-c', 'import whisper'], { timeout: 6000 })).ok)
      return found = { name: `openai-whisper (${pt})`, go: (f, ms, signal) => run(py, ['-c', `import sys,whisper;print(whisper.load_model("${pt}").transcribe(sys.argv[1],language="en",fp16=False)["text"])`, f], { timeout: ms, signal }) };
  }
  return found = { name: null, missing: HOW, why };
}

// pcm: Int16Array 16 kHz mono. Resolves to text, or null when there is no backend, it failed, or it ran past `timeout`.
async function hear(pcm, { timeout = 6000, signal } = {}) {
  const s = await detect(); if (!s.go || signal?.aborted) return null;
  const d = tmp(), f = path.join(d, 'u.wav');
  const cleanup = () => rm(d);
  signal?.addEventListener('abort', cleanup, { once: true });
  try { fs.writeFileSync(f, W.write(pcm)); const r = await s.go(f, timeout, signal); return r.ok ? r.out.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim() || null : null; }
  finally { signal?.removeEventListener('abort', cleanup); cleanup(); }
}
module.exports = { detect, hear, HOW, reset: () => { found = undefined; } };
