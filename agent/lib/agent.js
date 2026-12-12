// One turn of the agent: a short tool loop against Claude that yields events as they happen.
//   text     { delta }                 a piece of the answer
//   tool     { name }                  it is using a tool (the mark shows "fetching")
//   sources  { targets: [{id,label,hash|url}] }   buttons to show under the answer
//   done     { usage, ms, firstTextMs, rounds, stop }
//   error    { message, retryable }
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM, TOOLS, TARGET_IDS, DEEP_IDS, kb } from './prompt.js';

export const MODEL = 'claude-sonnet-5-5';
const MAX_ROUNDS = 3;
const client = new Anthropic();

// The request settings shared by real turns and the cache warm-up: the cache only hits when these match.
const base = () => ({
  model: MODEL,
  system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral', ttl: '1h' } }],
  tools: TOOLS,
  output_config: { effort: 'low' },
});

const byId = new Map(kb.targets.map(t => [t.id, t]));

function runTool(name, input) {
  if (name === 'lookup') return DEEP_IDS.includes(input?.id) ? { result: kb.deep[input.id] } : { result: 'No write-up with that id.', error: true };
  if (name === 'recent_activity') return { result: JSON.stringify(kb.activity) };
  if (name === 'point_to') {
    const ids = Array.isArray(input?.targets) ? [...new Set(input.targets)].filter(id => TARGET_IDS.includes(id)).slice(0, 3) : [];
    return { result: ids.length ? 'Buttons shown.' : 'No valid targets.', error: !ids.length, sources: ids.map(id => byId.get(id)) };
  }
  if (name === 'draft_email') {
    const subject = String(input?.subject || '').slice(0, 140), body = String(input?.body || '').slice(0, 1500);
    if (!subject || !body) return { result: 'Subject and body are both needed.', error: true };
    const url = `${byId.get('link:email').url}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    return { result: 'Email button shown.', sources: [{ id: 'link:email', label: 'Email Dylan', url }] };
  }
  return { result: 'Unknown tool.', error: true };
}
const SHOWS = new Set(['point_to', 'draft_email']);   // tools whose whole effect is something the visitor sees

export async function* runAgent(history, { signal } = {}) {
  const t0 = Date.now(), usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
  const messages = history.map(m => ({ role: m.role, content: m.content }));
  let firstTextMs = null, stop = null, rounds = 0;
  try {
    while (rounds < MAX_ROUNDS) {
      rounds++;
      const stream = client.beta.messages.stream({ ...base(), max_tokens: 2048, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', messages }, { signal });
      const queue = []; let wake = null, ended = false, failure = null;
      const push = e => { queue.push(e); if (wake) { wake(); wake = null; } };
      stream.on('text', delta => push({ type: 'text', delta }));
      stream.on('streamEvent', e => { if (e.type === 'content_block_start' && e.content_block.type === 'tool_use') push({ type: 'tool', name: e.content_block.name }); });
      const final = stream.finalMessage().then(m => { ended = true; if (wake) wake(); return m; }, err => { failure = err; ended = true; if (wake) wake(); });
      while (!ended || queue.length) {
        if (!queue.length) { await new Promise(r => { wake = r; }); continue; }
        const e = queue.shift();
        if (e.type === 'text' && firstTextMs === null) firstTextMs = Date.now() - t0;
        yield e;
      }
      const message = await final;
      if (failure) throw failure;
      const u = message.usage;
      usage.input += u.input_tokens || 0; usage.output += u.output_tokens || 0; usage.cacheRead += u.cache_read_input_tokens || 0; usage.cacheWrite += u.cache_creation_input_tokens || 0;
      stop = message.stop_reason;
      if (stop === 'refusal') { yield { type: 'text', delta: 'I can\'t help with that. I can answer questions about Dylan and his work.' }; break; }
      const calls = message.content.filter(b => b.type === 'tool_use');
      if (!calls.length || stop === 'max_tokens') break;
      const results = [], shown = [];
      for (const c of calls) {
        const r = runTool(c.name, c.input);
        if (r.sources) shown.push(...r.sources);
        results.push({ type: 'tool_result', tool_use_id: c.id, content: r.result, ...(r.error ? { is_error: true } : {}) });
      }
      if (shown.length) yield { type: 'sources', targets: shown };
      // a turn whose only tool calls were things the visitor sees is finished: no second model call
      if (calls.every(c => SHOWS.has(c.name)) && shown.length) break;
      messages.push({ role: 'assistant', content: message.content }, { role: 'user', content: results });
    }
    yield { type: 'done', usage, ms: Date.now() - t0, firstTextMs, rounds, stop };
  } catch (err) {
    if (err instanceof Anthropic.RateLimitError) yield { type: 'error', message: 'busy', retryable: true };
    else if (err instanceof Anthropic.APIConnectionError) yield { type: 'error', message: 'connection', retryable: true };
    else if (err instanceof Anthropic.APIError) yield { type: 'error', message: `api ${err.status}`, retryable: err.status >= 500 };
    else throw err;
  }
}

// Writes the prompt cache without generating anything, so the first real question reads a warm cache.
export async function warm() {
  const r = await client.messages.create({ ...base(), max_tokens: 0, messages: [{ role: 'user', content: 'hi' }] });
  return { cacheRead: r.usage.cache_read_input_tokens || 0, cacheWrite: r.usage.cache_creation_input_tokens || 0 };
}
