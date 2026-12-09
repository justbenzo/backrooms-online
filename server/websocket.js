const crypto = require('crypto');
const frame = (op, buf) => { const n = buf.length, h = Buffer.alloc(n < 126 ? 2 : n < 65536 ? 4 : 10); h[0] = 0x80 | op; if (n < 126) h[1] = n; else if (n < 65536) { h[1] = 126; h.writeUInt16BE(n, 2); } else { h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); } return Buffer.concat([h, buf]); };
function socket(sock, got, gone, limit = 1 << 20, head) {
  let acc = Buffer.alloc(0), parts = [], size = 0, kind = 0;
  const data = d => {
    acc = Buffer.concat([acc, d]);
    while (acc.length >= 2) {
      const fin = acc[0] & 0x80, op = acc[0] & 15, mk = acc[1] & 0x80; let n = acc[1] & 127, o = 2;
      if (n === 126) { if (acc.length < 4) return; n = acc.readUInt16BE(2); o = 4; } else if (n === 127) { if (acc.length < 10) return; n = Number(acc.readBigUInt64BE(2)); o = 10; }
      if (!mk || n > limit) return sock.destroy(); if (acc.length < o + 4 + n) return;
      const m = acc.subarray(o, o + 4), p = Buffer.from(acc.subarray(o + 4, o + 4 + n)); for (let i = 0; i < n; i++) p[i] ^= m[i & 3]; acc = acc.subarray(o + 4 + n);
      if (op === 8) { sock.end(frame(8, p.subarray(0, 2))); return; } if (op === 9) { sock.write(frame(10, p)); continue; } if (op === 10) continue;
      if (op === 1 || op === 2) {
        if (kind) return sock.destroy();
        kind = op;
      } else if (op !== 0 || !kind) return sock.destroy();
      parts.push(p); size += n;
      if (size > (kind === 2 ? 3205 : limit)) return sock.destroy();
      if (fin) {
        const buf = Buffer.concat(parts, size), binary = kind === 2;
        parts = []; size = kind = 0;
        got(binary ? buf : buf.toString());
        if (sock.destroyed) return;
      }
    }
  };
  sock.on('data', data); sock.on('close', gone); sock.on('error', () => sock.destroy());
  if (head?.length) data(head);
}

function upgrade(sock, key) {
  sock.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')}\r\n\r\n`);
  sock.setNoDelay(true);
}
module.exports = { frame, socket, upgrade };
