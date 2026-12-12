// One turn of the agent: a short tool loop against Claude that yields events as they happen.
//   text     { delta }                 a piece of the answer
//   tool     { name }                  it is using a tool (the mark shows "fetching")
//   sources  { targets: [{id,label,hash|url}] }   buttons to show under the answer
//   done     { usage, ms, firstTextMs, rounds, textRound, stop, aborted, cut, calls }
//   error    { message, retryable }
import Anthropic from '@anthropic-ai/sdk';
import { SYSTEM, TOOLS, TARGET_IDS, DEEP_IDS, kb } from './prompt.js';

export const MODEL = 'claude-sonnet-5-5';
const MAX_ROUNDS = 2;
const JOB_POST_CHARS = 600;
const client = new Anthropic();

// thinking: null leaves the model's default (adaptive)
export const SETTINGS = { effort: 'low', thinking: null };

// The request settings shared by real turns and the cache warm-up: the cache only hits when these match.
const base = (s = SETTINGS) => ({
  model: MODEL,
  system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral', ttl: '1h' } }],
  tools: TOOLS,
  output_config: { effort: s.effort },
  ...(s.thinking ? { thinking: s.thinking } : {}),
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
const pageOf = c => (c.name === 'lookup' ? `project:${c.input?.id}` : c.name === 'recent_activity' ? 'tab:build-log' : null);

// Ends the visible answer at the last whole sentence within the word limit, so it never stops mid-sentence.
export function sentenceGate(max) {
  const words = s => (s.match(/\S+/g) || []).length;
  const END = /(?<!\b[A-Z])[.!?]["”’')]*(?=\s)/g, ENDED = /[.!?]["”’')]*\s*$/;
  let text = '', sent = 0, closed = false;
  const midSentence = () => sent > 0 && !ENDED.test(text.slice(0, sent));
  const release = i => { const out = text.slice(sent, i); sent = i; return out; };
  return {
    push(delta) {
      text += delta;
      if (closed) return '';
      if (words(text) <= max - 20) return release(text.length);
      const from = sent, ends = [...text.slice(from).matchAll(END)].map(m => from + m.index + m[0].length);
      let out = '';
      for (const b of ends) {
        if (!midSentence() && words(text.slice(0, b)) > max) { closed = true; break; }
        out += release(b);
      }
      return out;
    },
    end() {
      if (closed || sent === text.length) return '';
      if (midSentence() || words(text) <= max) return release(text.length);
      closed = true;
      return '';
    },
    get cut() { return closed; },
  };
}

const usageOf = u => ({
  input: u?.input_tokens || 0, output: u?.output_tokens || 0, cacheRead: u?.cache_read_input_tokens || 0,
  cacheWrite: u?.cache_creation_input_tokens || 0, cacheWrite1h: u?.cache_creation?.ephemeral_1h_input_tokens || 0,
});

export async function* runAgent(history, { signal, settings = SETTINGS } = {}) {
  const t0 = Date.now(), ms = () => Date.now() - t0;
  const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, cacheWrite1h: 0 }, calls = [];
  const messages = history.map(m => ({ role: m.role, content: m.content }));
  let firstTextMs = null, textRound = null, stop = null, rounds = 0, aborted = false, stream = null, said = '';
  const gate = sentenceGate(history.at(-1).content.length > JOB_POST_CHARS ? 150 : 60);
  function* show(delta) {
    if (!delta) return;
    if (firstTextMs === null) { firstTextMs = ms(); textRound = rounds; }
    said += delta;
    yield { type: 'text', delta };
  }
  try {
    while (rounds < MAX_ROUNDS) {
      rounds++;
      // This model returns text written between two tool calls as hidden thinking, so after a tool round the answer must end the turn.
      const last = rounds > 1 ? { tool_choice: { type: 'none' } } : {};
      const call = { sent: ms(), attempts: [], start: null, firstBlock: null, firstText: null, end: null, blocks: [] };
      calls.push(call);
      const timed = async (req, next) => {
        const a = { at: ms(), retry: +(req.headers.get('x-stainless-retry-count') || 0) };
        call.attempts.push(a);
        const res = await next(req);
        a.status = res.status; a.headers = ms();
        return res;
      };
      stream = client.beta.messages.stream({ ...base(settings), ...last, max_tokens: 2048, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', messages }, { signal, middleware: [timed] });
      const queue = []; let wake = null, ended = false, failure = null;
      const push = e => { queue.push(e); if (wake) { wake(); wake = null; } };
      stream.on('text', delta => { if (delta) push({ type: 'text', delta }); });
      stream.on('streamEvent', e => {
        if (e.type === 'message_start') call.start ??= ms();
        if (e.type !== 'content_block_start') return;
        call.blocks.push(e.content_block.type); call.firstBlock ??= ms();
        if (e.content_block.type === 'tool_use') push({ type: 'tool', name: e.content_block.name });
      });
      const final = stream.finalMessage().then(m => { ended = true; if (wake) wake(); return m; }, err => { failure = err; ended = true; if (wake) wake(); });
      while (!ended || queue.length) {
        if (!queue.length) { await new Promise(r => { wake = r; }); continue; }
        const e = queue.shift();
        if (e.type !== 'text') { yield e; continue; }
        if (call.firstText === null) { call.firstText = ms(); if (said && !/\s$/.test(said) && !/^\s/.test(e.delta)) e.delta = ' ' + e.delta; }
        yield* show(gate.push(e.delta));
      }
      const message = await final;
      call.end = ms();
      if (failure) throw failure;
      yield* show(gate.end());
      const u = call.usage = usageOf(message.usage);
      for (const k in usage) usage[k] += u[k];
      call.model = message.model; call.stop = stop = message.stop_reason;
      if (stop === 'refusal') { yield* show(`${said ? ' ' : ''}I can't help with that. I can answer questions about Dylan and his work.`); break; }
      const toolCalls = message.content.filter(b => b.type === 'tool_use');
      if (!toolCalls.length || stop === 'max_tokens') break;
      const results = [], shown = new Map();
      for (const c of toolCalls) {
        const r = runTool(c.name, c.input);
        for (const s of r.sources || []) if (!shown.has(s.id) || s.url?.includes('?')) shown.set(s.id, s);
        results.push({ type: 'tool_result', tool_use_id: c.id, content: r.result, ...(r.error ? { is_error: true } : {}) });
      }
      if (!toolCalls.some(c => c.name === 'point_to')) for (const id of toolCalls.map(pageOf)) if (TARGET_IDS.includes(id) && !shown.has(id)) shown.set(id, byId.get(id));
      if (shown.size) yield { type: 'sources', targets: [...shown.values()] };
      if (said && toolCalls.every(c => SHOWS.has(c.name))) break;
      messages.push({ role: 'assistant', content: message.content }, { role: 'user', content: results });
    }
  } catch (err) {
    if (err instanceof Anthropic.APIUserAbortError || signal?.aborted) {
      aborted = true;
      const last = calls[calls.length - 1];
      if (last && !last.usage) { last.end = ms(); last.usage = usageOf(stream?.currentMessage?.usage); for (const k in usage) usage[k] += last.usage[k]; }
    }
    else if (err instanceof Anthropic.RateLimitError) { yield { type: 'error', message: 'busy', retryable: true }; return; }
    else if (err instanceof Anthropic.APIConnectionError) { yield { type: 'error', message: 'connection', retryable: true }; return; }
    else if (err instanceof Anthropic.APIError) { yield { type: 'error', message: `api ${err.status}`, retryable: err.status >= 500 }; return; }
    else throw err;
  }
  yield { type: 'done', usage, ms: ms(), firstTextMs, rounds, textRound, stop, aborted, cut: gate.cut, calls };
}

// Writes the prompt cache without generating anything, so the first real question reads a warm cache.
export async function warm(settings = SETTINGS) {
  const r = await client.messages.create({ ...base(settings), max_tokens: 0, messages: [{ role: 'user', content: 'hi' }] });
  return { input: r.usage.input_tokens || 0, cacheRead: r.usage.cache_read_input_tokens || 0, cacheWrite: r.usage.cache_creation_input_tokens || 0 };
}
