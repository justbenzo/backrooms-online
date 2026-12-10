// One Python worker per caller. The next request starts a replacement after a crash.
const { spawn } = require('child_process');
const path = require('path');
const { createInterface } = require('readline');

function create({ env = process.env } = {}) {
  const python = [process.env.HUM_ORPHEUS_PY, path.resolve(__dirname, '../../local/mlx/bin/python'), path.join(require('os').homedir(), 'Projects/backrooms-online/local/mlx/bin/python')].find(f => f && require('fs').existsSync(f)) || path.resolve(__dirname, '../../local/mlx/bin/python');      // the model lives in local/, which only the main checkout has
  let current, id = 0, closed = false, last;

  function stop(worker, error) {
    if (current === worker) current = null;
    worker.lines.close();
    worker.proc.kill('SIGKILL');
    for (const done of worker.pending.values()) done(error);
    if (worker.ok && last && !closed) setTimeout(() => { if (!current && !closed) warm(last); }, 500);      // a worker that had been working died or timed out: load the next one now, not on the next line
  }

  // Loads the model and renders one short line, so the first real line does not wait for it.
  function warm(voice) {
    const dir = require('fs').mkdtempSync(path.join(require('os').tmpdir(), 'hum-orpheus-'));
    return render('Uh, okay.', voice, path.join(dir, 'warm.wav'), { timeout: 60000 }).catch(() => {}).finally(() => require('fs').rmSync(dir, { recursive: true, force: true }));
  }

  function start() {
    const proc = spawn(python, [path.join(__dirname, 'orpheus.py')], {
      env: { ...env, HF_HUB_OFFLINE: '1', PYTHONDONTWRITEBYTECODE: '1' },
      stdio: ['pipe', 'pipe', 'inherit']
    });
    const lines = createInterface({ input: proc.stdout });
    const worker = { proc, lines, pending: new Map() };
    const fail = error => stop(worker, error);
    proc.on('error', fail);
    proc.stdin.on('error', fail);
    proc.on('close', (code, signal) => fail(Error(`Orpheus worker exited (${signal || code})`)));
    lines.on('line', line => {
      let reply;
      try { reply = JSON.parse(line); } catch { fail(Error('Invalid Orpheus worker response')); return; }
      const done = worker.pending.get(reply?.id);
      if (reply?.ok) worker.ok = true;
      if (done) done(reply.ok ? null : Error(reply.error || 'Orpheus synthesis failed'), reply);
    });
    return worker;
  }

  function render(text, { speaker, pitch, fx }, out, { timeout = 60000, signal } = {}) {
    if (signal?.aborted) return Promise.reject(signal.reason);
    last = { speaker, pitch, fx };
    const worker = current ||= start();
    const n = ++id;
    return new Promise((resolve, reject) => {
      // Keep the deadline until Python finishes, even if the caller stops waiting.
      const abort = () => reject(signal.reason || Error('Orpheus synthesis cancelled'));
      const done = (error, reply) => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', abort);
        worker.pending.delete(n);
        if (error) reject(error);
        else resolve(reply);
      };
      const timer = setTimeout(() => stop(worker, Error('Orpheus synthesis timed out')), timeout);
      worker.pending.set(n, done);
      signal?.addEventListener('abort', abort, { once: true });
      worker.proc.stdin.write(JSON.stringify({ id: n, text, speaker, pitch, fx, out }) + '\n');
    });
  }

  return { render, warm, close() { closed = true; if (current) stop(current, Error('Orpheus worker closed')); } };
}

function displayText(text) {
  return text.replace(/<(?:chuckle|laugh|sigh|groan|gasp|cough)>|\[\d+\]/gi, ' ')
    .replace(/\s+/g, ' ').replace(/ +([.,!?])/g, '$1').trim();
}

module.exports = { create, displayText };
