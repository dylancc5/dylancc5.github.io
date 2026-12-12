// The web side of the agent, shared by the Vercel function and the local dev server: check the request, stream the events.
import { waitUntil } from '@vercel/functions';
import { runAgent, warm } from './agent.js';
import { kb } from './prompt.js';

const ORIGINS = new Set(['https://dylancc5.github.io', 'http://localhost:8000', 'http://localhost:8080', 'http://localhost:8090', 'http://localhost:8137']);
const MAX_TURNS = 12, MAX_CHARS = 2000, MAX_PASTE = 8000;

const cors = origin => ({ 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' });
const json = (status, body, origin) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...(origin ? cors(origin) : {}) } });

// The conversation arrives from the browser, so it is checked here: who spoke, in what order, and how much.
export function checkHistory(body) {
  const m = body && body.messages;
  if (!Array.isArray(m) || !m.length || m.length > MAX_TURNS * 2) return null;
  const out = [];
  for (let i = 0; i < m.length; i++) {
    const want = i % 2 ? 'assistant' : 'user', x = m[i];
    if (!x || x.role !== want || typeof x.content !== 'string' || !x.content.trim()) return null;
    const cap = want === 'user' && i === m.length - 1 ? MAX_PASTE : want === 'user' ? MAX_PASTE : 4000;
    if (x.content.length > cap) return null;
    out.push({ role: want, content: x.content.trim() });
  }
  if (out[out.length - 1].role !== 'user') return null;
  return out;
}

// POST /api/warm (rewritten to /api/chat on Vercel, so it warms the instance that answers) sends an empty body.
export async function handle(request, { log = () => {} } = {}) {
  const origin = request.headers.get('origin');
  if (!origin || !ORIGINS.has(origin)) return json(403, { error: 'origin' });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (request.method !== 'POST') return json(405, { error: 'method' }, origin);
  let body; try { body = await request.json(); } catch { return json(400, { error: 'json' }, origin); }

  if (body && typeof body === 'object' && !Object.keys(body).length) {
    try { return json(200, { ok: true, kb: kb.version, ...(await warm()) }, origin); } catch { return json(200, { ok: false }, origin); }
  }
  const history = checkHistory(body);
  if (!history) return json(400, { error: 'messages' }, origin);

  // A visitor who closes the chat stops the answer upstream too, so it stops spending tokens.
  const upstream = new AbortController(), stop = () => upstream.abort();
  request.signal?.addEventListener('abort', stop, { once: true });
  const logged = Promise.withResolvers();
  waitUntil(logged.promise);

  const enc = new TextEncoder(), started = new Date().toISOString();
  let open = true;
  const stream = new ReadableStream({
    async start(controller) {
      const send = e => { if (open) controller.enqueue(enc.encode(`data: ${JSON.stringify(e)}\n\n`)); };
      let answer = '', tools = [], sources = [], done = null, error = null;
      try {
        for await (const e of runAgent(history, { signal: upstream.signal })) {
          if (e.type === 'text') answer += e.delta;
          else if (e.type === 'tool') tools.push(e.name);
          else if (e.type === 'sources') sources.push(...e.targets.map(t => t.id));
          else if (e.type === 'done') done = e;
          else if (e.type === 'error') error = e.message;
          send(e);
        }
      } catch (err) { error = String(err?.message || err); send({ type: 'error', message: 'server', retryable: true }); }
      if (open) { open = false; controller.close(); }
      try { await log({ at: started, kb: kb.version, turns: Math.ceil(history.length / 2), question: history.at(-1).content, answer, tools, sources, error, ...(done || {}) }); }
      finally { logged.resolve(); }
    },
    cancel() { open = false; stop(); },
  });
  return new Response(stream, { headers: { 'content-type': 'text/event-stream', 'cache-control': 'no-store', ...cors(origin) } });
}
