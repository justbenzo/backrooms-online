// WAV in and out. Everything in hum/voice is 16 kHz mono 16-bit PCM (Int16Array); other WAVs are mixed down and resampled on read.
const RATE = 16000;
const resample = (x, from, to) => { if (from === to) return Int16Array.from(x, v => Math.max(-32768, Math.min(32767, Math.round(v)))); const n = Math.floor(x.length * to / from), y = new Int16Array(n), k = from / to;
  for (let i = 0; i < n; i++) { const p = i * k, j = Math.floor(p), f = p - j, a = x[j], b = x[Math.min(j + 1, x.length - 1)]; y[i] = Math.max(-32768, Math.min(32767, Math.round(a + (b - a) * f))); } return y; };
function read(buf) {
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') throw Error('not a WAV file');
  let o = 12, fmt, data;
  while (o + 8 <= buf.length) { const id = buf.toString('ascii', o, o + 4), n = buf.readUInt32LE(o + 4); if (id === 'fmt ') fmt = { code: buf.readUInt16LE(o + 8), ch: buf.readUInt16LE(o + 10), rate: buf.readUInt32LE(o + 12), bits: buf.readUInt16LE(o + 22) }; else if (id === 'data') data = buf.subarray(o + 8, Math.min(buf.length, o + 8 + n)); o += 8 + n + (n & 1); }
  if (!fmt || !data) throw Error('WAV has no fmt or data chunk');
  if (fmt.bits !== 16 || (fmt.code !== 1 && fmt.code !== 0xFFFE)) throw Error(`need 16-bit PCM WAV, got ${fmt.bits}-bit format ${fmt.code} (convert: ffmpeg -i in -ac 1 -ar 16000 -sample_fmt s16 out.wav)`);
  const n = Math.floor(data.length / 2 / fmt.ch), m = new Float32Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let c = 0; c < fmt.ch; c++) s += data.readInt16LE((i * fmt.ch + c) * 2); m[i] = s / fmt.ch; }
  return { rate: RATE, pcm: resample(m, fmt.rate, RATE) };
}
function write(pcm, rate = RATE) {
  const b = Buffer.alloc(44 + pcm.length * 2); b.write('RIFF', 0); b.writeUInt32LE(36 + pcm.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(pcm.length * 2, 40);
  for (let i = 0; i < pcm.length; i++) b.writeInt16LE(pcm[i], 44 + i * 2); return b;
}
module.exports = { RATE, read, write, resample };
