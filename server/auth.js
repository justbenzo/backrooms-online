// The same name, PIN and token rules for standalone worlds and the global store.
const crypto = require('crypto');
const digest = token => crypto.createHash('sha256').update(token).digest('hex');
const pinHash = (pin, salt) => new Promise((resolve, reject) => crypto.scrypt(pin, salt, 32, (e, hash) => e ? reject(e) : resolve(hash)));
const deny = (code, why) => ({ code, why });

function create(accounts, fresh = () => ({})) {
  const attempts = new Map(), claiming = new Set();
  let hashing = 0;
  return async (d, ip, alive = () => true) => {
    const name = typeof d?.name === 'string' ? d.name.trim() : '', token = d?.token;
    let key = name.toLowerCase(), rec = accounts[key];
    if (token) {
      if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token)) return deny('token', 'Sign in with your PIN');
      const hash = digest(token);
      if (!key) { key = Object.keys(accounts).find(k => accounts[k].token === hash); rec = accounts[key]; }
      if (!rec || rec.token !== hash) return deny('token', 'Sign in with your PIN');
      return { key, rec, issued: token };
    }
    if (!/^[a-zA-Z0-9 _-]{2,16}$/.test(name)) return deny('name', 'Use 2–16 letters, digits, spaces, underscores or hyphens');
    if (d.pin == null) return deny('pin', 'Enter your PIN');
    if (typeof d.pin !== 'string' || !/^\d{4,8}$/.test(d.pin)) return deny('pin', 'Use 4–8 digits for your PIN');
    const now = Date.now(), rateKey = ip + '|' + key;
    for (const [k, window] of attempts) if (window.until <= now) attempts.delete(k);
    const window = attempts.get(rateKey) || { n: 0, until: now + 60000 };
    if (window.n >= 5) return deny('rate', 'Too many PIN attempts. Try again in a minute');
    if (claiming.has(key) || hashing >= 4 || attempts.size >= 10000 && !attempts.has(rateKey)) return deny('busy', 'Sign-in is busy. Try again shortly');
    window.n++; attempts.set(rateKey, window); claiming.add(key); hashing++;
    try {
      const salt = rec?.salt || crypto.randomBytes(16).toString('hex'), hash = await pinHash(d.pin, salt);
      if (!alive()) return;
      if (rec && !crypto.timingSafeEqual(hash, Buffer.from(rec.pin, 'hex'))) return deny('pin', 'Wrong PIN');
      return { key, rec: rec || { ...fresh(key), name, salt, pin: hash.toString('hex') }, issued: crypto.randomBytes(32).toString('hex') };
    } catch (e) { console.error('sign-in', e); return deny('busy', 'Could not sign in. Try again shortly'); }
    finally { claiming.delete(key); hashing--; }
  };
}
module.exports = { create, digest };
