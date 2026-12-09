// A small local language model through ollama's HTTP API. Every call has a hard timeout and resolves to null on any failure.
const URL0 = (process.env.OLLAMA_HOST ? (/^http/.test(process.env.OLLAMA_HOST) ? '' : 'http://') + process.env.OLLAMA_HOST : 'http://127.0.0.1:11434').replace(/\/$/, '');
const HOW = 'missing: a running ollama with a small model. ollama is installed here; start it with: open -a Ollama  (or: ollama serve). Then a small model: ollama pull qwen3:1.7b  (1.4 GB; qwen3:4b is 2.5 GB). Set HUM_LLM=<name> to choose one';
const get = async (u, ms, body, signal) => {
  const request = new AbortController(), cancel = () => request.abort();
  if (signal?.aborted) return { ok: false, err: 'AbortError' };
  const timer = setTimeout(cancel, ms);
  signal?.addEventListener('abort', cancel, { once: true });
  try {
    const r = await fetch(u, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: request.signal });
    return { ok: r.ok, j: await r.json().catch(() => null) };
  } catch (e) { return { ok: false, err: e.name }; }
  finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
};

async function models(url = URL0, ms = 800) { const r = await get(url + '/api/tags', ms); return r.ok && r.j ? r.j.models : null; }
// HUM_LLM wins; otherwise the smallest text model that is pulled (vision and embedding models skipped unless nothing else is there).
async function pick(url = URL0) {
  const l = await models(url); if (!l) return { model: null, missing: HOW, why: 'ollama is not answering at ' + url };
  if (process.env.HUM_LLM) return { model: process.env.HUM_LLM };
  const text = l.filter(m => !/embed|vl|vision|llava/i.test(m.name)), pool = (text.length ? text : l).sort((a, b) => a.size - b.size);
  return pool.length ? { model: pool[0].name, size: pool[0].size, all: l.map(m => m.name) } : { model: null, missing: HOW, why: 'ollama has no models pulled' };
}
// schema: a JSON schema for constrained output (ollama `format`). Returns the text, or parsed JSON when schema is given.
async function ask({ url = URL0, model, system, prompt, schema, signal, timeout = 3000, max = 48, temp = .8 }) {
  if (!model) return null;
  const body = { model, system, prompt, stream: false, think: false, keep_alive: '15m', options: { num_predict: max, temperature: temp }, ...(schema && { format: schema }) };
  let r = await get(url + '/api/generate', timeout, body, signal);
  if (!r.ok && r.j && /think/i.test(r.j.error || '')) { delete body.think; r = await get(url + '/api/generate', timeout, body, signal); }    // older models refuse the think flag
  if (!r.ok || !r.j || typeof r.j.response !== 'string') return null;
  const s = r.j.response.replace(/<think>[\s\S]*?<\/think>/g, '').trim(); if (!schema) return s || null;
  try { return JSON.parse(s); } catch { return null; }
}
// Loads the model into memory so the first real line is not a cold start. Safe to call and forget.
const warm = (o = {}) => ask({ ...o, prompt: 'ok', max: 1, timeout: o.timeout || 60000 });
module.exports = { URL0, HOW, models, pick, ask, warm };
