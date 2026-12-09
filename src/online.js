HUM.SERVER = 'wss://backrooms-online.fly.dev/ws';
HUM.sessionCode = value => /^[A-HJ-KM-NP-Z]{5}$/.test(value) ? value : '';
HUM.sessionServer = url => {
  const origin = new URL(url); origin.protocol = origin.protocol === 'wss:' ? 'https:' : 'http:';
  return async (path, options) => {
    const r = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(5000), ...options });
    const data = await r.json();
    if (!r.ok) throw Error(data.why || 'Could not reach the session');
    return data;
  };
};
