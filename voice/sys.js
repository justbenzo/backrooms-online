// Small helpers for running local programs with a hard timeout, and finding them.
const fs = require('fs'), os = require('os'), path = require('path'), { execFile } = require('child_process');
const run = (cmd, args, { timeout = 5000, env, signal } = {}) => new Promise(ok => execFile(cmd, args, { timeout, signal, env: env ? { ...process.env, ...env } : process.env, maxBuffer: 8e6 }, (e, out, err) => ok({ ok: !e, out: String(out), err: String(err), killed: !!(e && e.killed) })));
const which = n => { for (const d of [...(process.env.PATH || '').split(':'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin']) { const f = path.join(d, n); try { fs.accessSync(f, fs.constants.X_OK); return f; } catch {} } return null; };
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'hum-voice-'));
const rm = d => { try { fs.rmSync(d, { recursive: true, force: true }); } catch {} };
module.exports = { run, which, tmp, rm };
