// Pair requests with replies and release pending calls on timeout or cancellation.
module.exports = function sessionIPC() {
  let id = 0, connected = false;
  const pending = new Map();
  process.on('message', m => {
    if (typeof m?.brain === 'boolean') connected = m.brain;
    if (m?.reply) pending.get(m.reply)?.(m.result);
  });
  process.on('disconnect', () => { connected = false; for (const done of pending.values()) done(null); });
  function call(message, timeout, signal) {
    if (!process.connected || signal?.aborted) return Promise.resolve(null);
    return new Promise(resolve => {
      const n = ++id, cancel = () => done(null, true);
      const done = (result, cancelled) => {
        if (!pending.delete(n)) return;
        clearTimeout(timer); signal?.removeEventListener('abort', cancel);
        if (cancelled && process.connected) process.send({ cancel: n }, () => {});
        resolve(result);
      };
      const timer = setTimeout(cancel, timeout);
      pending.set(n, done); signal?.addEventListener('abort', cancel, { once: true });
      process.send({ ...message, id: n }, e => { if (e) cancel(); });
    });
  }
  return {
    auth: (credentials, ip) => call({ credentials, ip }, 8000),
    brain: { get connected() { return connected; }, call: (op, a = {}, { timeout = a.timeout ?? 6000, signal } = {}) => connected ? call({ op, a, timeout }, timeout, signal) : Promise.resolve(null) }
  };
};
