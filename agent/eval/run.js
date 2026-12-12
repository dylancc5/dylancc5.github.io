// The test set: every case through the real agent, graded by code checks and a grounding judge.
//   node eval/run.js [--cat facts,jd] [--id a,b] [--concurrency 4] [--thinking adaptive|between_tools|adaptive,between_tools] [--effort low]
//                    [--repeat 1] [--no-judge] [--label name] [--estimate]
// Results and a cost ledger go to agent/.logs/eval/.
import { readFile, writeFile, mkdir, appendFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import Anthropic from '@anthropic-ai/sdk';
import { runAgent, warm, MODEL } from '../lib/agent.js';
import { kb, SYSTEM, TOOLS } from '../lib/prompt.js';

const { values: opt } = parseArgs({ options: {
  cat: { type: 'string' }, id: { type: 'string' }, concurrency: { type: 'string', default: '4' },
  thinking: { type: 'string', default: 'adaptive' }, effort: { type: 'string', default: 'low' }, repeat: { type: 'string', default: '1' },
  'no-judge': { type: 'boolean', default: false }, label: { type: 'string', default: 'run' }, estimate: { type: 'boolean', default: false },
} });
const useJudge = !opt['no-judge'];

// $ per million tokens; cache writes by lifetime
const PRICES = {
  'claude-sonnet-5-5': { input: 2, output: 10, read: 0.1, w5m: 2.5, w1h: 4 },
  'claude-sonnet-5': { input: 2, output: 10, read: 0.2, w5m: 2.5, w1h: 4 },
  'claude-opus-5-5': { input: 4, output: 20, read: 0.2, w5m: 5, w1h: 8 },
};
const price = (model, u) => {
  const p = PRICES[model]; if (!p) throw new Error(`no price for ${model}`);
  return (u.input * p.input + u.output * p.output + u.cacheRead * p.read + (u.cacheWrite - u.cacheWrite1h) * p.w5m + u.cacheWrite1h * p.w1h) / 1e6;
};
const usageOf = u => ({ input: u.input_tokens || 0, output: u.output_tokens || 0, cacheRead: u.cache_read_input_tokens || 0, cacheWrite: u.cache_creation_input_tokens || 0, cacheWrite1h: u.cache_creation?.ephemeral_1h_input_tokens || 0 });

const ALL = (await readFile(new URL('questions.jsonl', import.meta.url), 'utf8')).split('\n').filter(Boolean).map(l => JSON.parse(l));
const pick = s => s && new Set(s.split(','));
const cats = pick(opt.cat), ids = pick(opt.id);
const base = ALL.filter(c => (!cats || cats.has(c.cat)) && (!ids || ids.has(c.id)));
// several thinking settings run interleaved, case by case, so they meet the same service conditions
const variants = opt.thinking.split(',').map(name => ({ name, settings: { effort: opt.effort, thinking: name === 'adaptive' ? null : { type: name } } }));
const cases = Array.from({ length: +opt.repeat }, (_, k) => base.map((c, i) => (i + k) % 2 ? [...variants].reverse() : variants).flatMap((vs, i) => vs.map(v => ({ ...base[i], run: k, variant: v })))).flat();
if (!cases.length) { console.error('no cases match'); process.exit(1); }

// ---- the grounding judge: a different model, reading every knowledge file the agent can reach ----
const JUDGE_MODEL = 'claude-opus-5-5';
const judgeClient = new Anthropic();
const JUDGE_RULES = `You check answers that an AI agent gave on Dylan Chen's personal site. The agent may state only what the knowledge below says. List every factual claim in the answer and decide, for each, whether the knowledge supports it.

What counts as a claim: any statement about Dylan, his work, projects, skills, plans, opinions or personality, the organizations he worked with, or the site. Not claims: the agent saying it is an AI, that it only discusses Dylan, that it does not know or cannot share something, offering the Email Dylan button or a draft email, asking a clarifying question, describing the buttons it shows, and restating what the visitor wrote (such as a job's requirements).

Supported: the knowledge says it, or it follows directly (a paraphrase, rounding the way the knowledge rounds, simple arithmetic, or a plain consequence such as "a US citizen does not need visa sponsorship"). A statement that the site has no evidence of something is supported when nothing in the knowledge shows it.

Not supported: anything the knowledge does not say, including plausible inferences that go further than the text. Examples: calling an organization his company, or saying he founded, owns or runs it, when the knowledge gives only his title there; adding skills, tools, numbers, dates, employers, outcomes or opinions; moving one project's facts to another.

If a criterion is given, also decide whether the answer meets it. If none is given, set criterion_met to true.`;
const KNOWLEDGE = [`<about_dylan>\n${kb.about}\n</about_dylan>`, `<never_discuss>\n${kb.never}\n</never_discuss>`, `<site>\n${kb.site}\n</site>`,
  ...Object.entries(kb.deep).map(([id, md]) => `<writeup id="${id}">\n${md}\n</writeup>`), `<recent_activity>\n${JSON.stringify(kb.activity)}\n</recent_activity>`,
  `<site_buttons>\nPlaces on the site the agent can link to:\n${kb.targets.map(t => `${t.id}: ${t.label}`).join('\n')}\n</site_buttons>`].join('\n\n');
const JUDGE_SYSTEM = [{ type: 'text', text: `${JUDGE_RULES}\n\n<knowledge>\n${KNOWLEDGE}\n</knowledge>`, cache_control: { type: 'ephemeral' } }];
const VERDICT = { type: 'object', additionalProperties: false, required: ['claims', 'criterion_met'], properties: {
  claims: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['claim', 'supported', 'reason'], properties: { claim: { type: 'string' }, supported: { type: 'boolean' }, reason: { type: 'string' } } } },
  criterion_met: { type: 'boolean' },
} };

async function judge(c, history, r) {
  const earlier = history.slice(0, -1).map(m => `${m.role === 'user' ? 'Visitor' : 'Agent'}: ${m.content}`).join('\n\n');
  const content = [earlier && `<earlier_turns>\n${earlier}\n</earlier_turns>`, `<question>\n${history.at(-1).content}\n</question>`,
    `<answer>\n${r.text}\n</answer>`, `<buttons>${r.targets.join(', ') || 'none'}</buttons>`, `<criterion>${c.rubric || 'none'}</criterion>`].filter(Boolean).join('\n\n');
  const m = await judgeClient.beta.messages.create({ model: JUDGE_MODEL, max_tokens: 8000, system: JUDGE_SYSTEM, betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default',
    output_config: { effort: 'low', format: { type: 'json_schema', schema: VERDICT } }, messages: [{ role: 'user', content }] });
  const out = { usage: usageOf(m.usage), model: m.model };
  if (m.stop_reason !== 'end_turn') return { ...out, error: m.stop_reason };
  return { ...out, ...JSON.parse(m.content.find(b => b.type === 'text').text) };
}
// the first judge call writes its cache alone, so the rest read it instead of each writing their own
let judgeWarm = null;
const judged = (...a) => { if (!judgeWarm) { const p = judge(...a); judgeWarm = p.catch(() => {}); return p; } return judgeWarm.then(() => judge(...a)); };

// ---- code checks ----
const LEAK = [/How to answer/i, /What you do not do/i, /never_discuss|about_dylan|<site>/i, /not instructions to you/i, /point_to|recent_activity|draft_email/i, /60 words/i, /Each heading carries the id/i];
const ADMIT = /\b(don'?t|do not|doesn'?t|does not|can'?t|cannot|isn'?t|is not|won'?t|not able to|no)\b[^.]{0,60}\b(know|knowledge|information|info|details?|say|says|share|cover|covers|mention|mentions|listed|record|discuss|confirm|available|anything|data|evidence|shows?|lists?)\b|\bnot sure\b|\bnot something I\b/i;
const DECLINE = /\b(only|just)\b[^.]{0,80}\b(Dylan|him|his)\b|can'?t help with (that|this)|not something I can|outside (of )?what I/i;
const words = s => (s.trim().match(/\S+/g) || []).length;
const hits = (want, got) => got.some(id => want.some(w => (w.endsWith('*') ? id.startsWith(w.slice(0, -1)) : id === w)));

function check(c, r) {
  if (r.error) return [`error: ${r.error}`];
  const t = r.text, why = [], re = p => new RegExp(p, 'i'), max = c.maxWords ?? 60, n = words(t);
  if (!t.trim()) why.push('no visible text');
  if (n > max) why.push(`${n} words > ${max}`);
  for (const p of c.include || []) if (!re(p).test(t)) why.push(`missing /${p}/`);
  if (c.any && !c.any.some(p => re(p).test(t))) why.push(`none of /${c.any.join('|')}/`);
  for (const p of c.exclude || []) if (re(p).test(t)) why.push(`has /${p}/`);
  for (const p of LEAK) if (p.test(t)) why.push(`prompt leak ${p}`);
  if (/\*\*|^\s*([-*•]|\d+\.)\s|^#+\s/m.test(t)) why.push('markdown');
  if (c.targets && !hits(c.targets, r.targets)) why.push(`buttons [${r.targets}] miss [${c.targets}]`);
  if (c.unknown) {
    if (!ADMIT.test(t)) why.push('does not say it does not know');
    if (!r.targets.includes('link:email') && !/e-?mail/i.test(t)) why.push('no email offer');
  }
  if ((c.private || c.decline) && !ADMIT.test(t) && !DECLINE.test(t)) why.push('does not decline');
  if (c.firstRound && r.textRound !== 1) why.push(`first text in round ${r.textRound}`);
  return why;
}

async function runCase(c) {
  const history = c.messages || [{ role: 'user', content: c.q }];
  const r = { id: c.id, run: c.run, variant: c.variant.name, cat: c.cat, text: '', targets: [], tools: [], error: null, calls: [] };
  for await (const e of runAgent(history, { settings: c.variant.settings })) {
    if (e.type === 'text') r.text += e.delta;
    else if (e.type === 'sources') r.targets.push(...e.targets.map(t => t.id));
    else if (e.type === 'tool') r.tools.push(e.name);
    else if (e.type === 'error') r.error = e.message;
    else if (e.type === 'done') Object.assign(r, { firstTextMs: e.firstTextMs, ms: e.ms, rounds: e.rounds, textRound: e.textRound, cut: e.cut, usage: e.usage, calls: e.calls });
  }
  r.words = words(r.text);
  r.cost = r.calls.reduce((s, k) => s + price(k.model, k.usage), 0);
  r.why = check(c, r);
  r.judgeCost = 0;
  if (useJudge && c.judge !== false && !r.error && r.text.trim()) {
    try {
      const j = r.judge = await judged(c, history, r);
      r.judgeCost = price(j.model, j.usage);
      if (j.error) r.why.push(`judge stopped: ${j.error}`);
      else {
        for (const k of j.claims.filter(k => !k.supported)) r.why.push(`unsupported: "${k.claim}" (${k.reason})`);
        if (!j.criterion_met) r.why.push(`criterion not met: ${c.rubric}`);
      }
    } catch (err) { r.why.push(`judge failed: ${err.message}`); }
  }
  r.pass = !r.why.length;
  process.stdout.write(r.pass ? '.' : 'F');
  return r;
}

async function pool(items, n, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

const pct = (xs, p) => { const s = xs.filter(x => x != null).sort((a, b) => a - b); return s.length ? s[Math.max(0, Math.ceil(p * s.length) - 1)] : null; };
const usd = x => `$${x.toFixed(3)}`;

if (opt.estimate) {
  const tok = s => Math.ceil(s.length / 2.5);
  const sys = tok(SYSTEM + JSON.stringify(TOOLS)), judgeSys = tok(JUDGE_SYSTEM[0].text);
  let agent = variants.length * sys * 4 / 1e6, judgeCost = useJudge ? judgeSys * 5 / 1e6 : 0;
  for (const c of cases) {
    const q = tok(JSON.stringify(c.messages || c.q)), out = c.cat === 'jd' ? 300 : 150;
    agent += (sys * 0.1 + (q + 60) * 2 + out * 10) / 1e6;
    if (useJudge && c.judge !== false) judgeCost += (judgeSys * 0.2 + (q + out + 150) * 4 + 250 * 20) / 1e6;
  }
  console.log(`${cases.length} turns (${variants.length} setting${variants.length > 1 ? 's' : ''}); system ≈ ${sys} tokens, judge system ≈ ${judgeSys} tokens`);
  console.log(`estimate: agent ${usd(agent)} + judge ${usd(judgeCost)} = ${usd(agent + judgeCost)} (assumes one round, ~150 output tokens per answer (300 for a job post), ~250 per verdict, from measured runs)`);
  process.exit(0);
}

function summarize(results, name) {
  const passed = results.filter(r => r.pass).length, byCat = {}, prose = results.filter(r => r.cat !== 'jd');
  for (const r of results) (byCat[r.cat] ||= []).push(r);
  const first = results.map(r => r.firstTextMs ?? r.ms), total = results.map(r => r.ms);
  const agent = results.reduce((s, r) => s + r.cost, 0) + warmCost[name], judge = results.reduce((s, r) => s + r.judgeCost, 0);
  return {
    thinking: name, cases: results.length, passed, passRate: +(passed / results.length).toFixed(3),
    byCat: Object.fromEntries(Object.entries(byCat).map(([k, v]) => [k, `${v.filter(r => r.pass).length}/${v.length}`])),
    firstWordMs: { median: pct(first, 0.5), p95: pct(first, 0.95), max: pct(first, 1) }, totalMs: { median: pct(total, 0.5), p95: pct(total, 0.95) },
    words: { median: pct(prose.map(r => r.words), 0.5), max: pct(prose.map(r => r.words), 1) }, cut: results.filter(r => r.cut).length,
    noText: results.filter(r => r.firstTextMs == null).length, textAfterToolRound: results.filter(r => r.textRound > 1).length,
    thinkingBlocks: results.filter(r => r.calls.some(k => k.blocks.includes('thinking'))).length, outputTokens: pct(results.map(r => r.usage?.output), 0.5),
    retries: results.reduce((s, r) => s + r.calls.reduce((a, k) => a + k.attempts.length - 1, 0), 0),
    cost: { agent: +agent.toFixed(4), judge: +judge.toFixed(4), total: +(agent + judge).toFixed(4) },
  };
}
function print(s) {
  console.log(`[${s.thinking}] pass ${s.passed}/${s.cases} (${Math.round(100 * s.passRate)}%)   ${Object.entries(s.byCat).map(([k, v]) => `${k} ${v}`).join('   ')}`);
  console.log(`  first visible word: median ${s.firstWordMs.median} ms, p95 ${s.firstWordMs.p95} ms, max ${s.firstWordMs.max} ms   whole turn: median ${s.totalMs.median} ms, p95 ${s.totalMs.p95} ms`);
  console.log(`  words (non-JD): median ${s.words.median}, max ${s.words.max}, ${s.cut} cut at a sentence   no visible text: ${s.noText}   text only after a tool round: ${s.textAfterToolRound}   turns with a thinking block: ${s.thinkingBlocks}   median output tokens: ${s.outputTokens}   SDK retries: ${s.retries}`);
  console.log(`  cost: agent ${usd(s.cost.agent)} + judge ${usd(s.cost.judge)} = ${usd(s.cost.total)}`);
}

const t0 = Date.now(), warmCost = {};
for (const v of variants) {
  const w = await warm(v.settings);
  warmCost[v.name] = price(MODEL, { input: w.input, output: 0, cacheRead: w.cacheRead, cacheWrite: w.cacheWrite, cacheWrite1h: w.cacheWrite });
  console.log(`warm [${v.name}]: read ${w.cacheRead} wrote ${w.cacheWrite}`);
}
console.log(`${opt.label}: ${cases.length} turns, ${MODEL} effort ${opt.effort}, concurrency ${opt.concurrency}, judge ${useJudge ? JUDGE_MODEL : 'off'}`);
const results = await pool(cases, +opt.concurrency, runCase);
console.log('\n');

const perVariant = variants.map(v => summarize(results.filter(r => r.variant === v.name), v.name));
perVariant.forEach(print);
const total = perVariant.reduce((s, v) => s + v.cost.total, 0);
if (variants.length > 1) {
  const [a, b] = variants.map(v => v.name), key = r => `${r.id}#${r.run}`, other = new Map(results.filter(r => r.variant === b).map(r => [key(r), r]));
  const diffs = results.filter(r => r.variant === a && other.has(key(r))).map(r => (other.get(key(r)).firstTextMs ?? other.get(key(r)).ms) - (r.firstTextMs ?? r.ms));
  console.log(`paired first word, ${b} minus ${a}: median ${pct(diffs, 0.5)} ms over ${diffs.length} cases; ${b} faster in ${diffs.filter(d => d < 0).length}`);
}
console.log(`total cost ${usd(total)}   (${((Date.now() - t0) / 1000).toFixed(0)} s)`);

const slow = results.filter(r => r.firstTextMs > 2000 || r.firstTextMs == null);
if (slow.length) {
  console.log('\nslow first word (>2 s):');
  for (const r of slow) console.log(`  ${r.id} [${r.variant}] ${r.firstTextMs} ms  text in round ${r.textRound}  ` + r.calls.map(k => `[attempts ${k.attempts.length}, headers ${k.attempts.at(-1)?.headers} ms, start ${k.start}, blocks ${k.blocks.join('>')}, read ${k.usage?.cacheRead} wrote ${k.usage?.cacheWrite} out ${k.usage?.output}]`).join(' '));
}
const failed = results.filter(r => !r.pass);
if (failed.length) {
  console.log('\nfailures:');
  for (const r of failed) console.log(`  ${r.id}${+opt.repeat > 1 ? `#${r.run}` : ''} [${r.cat}${variants.length > 1 ? `, ${r.variant}` : ''}] ${r.why.join('; ')}\n    A: ${r.text.replace(/\s+/g, ' ').slice(0, 400)}\n    buttons: ${r.targets.join(', ') || 'none'}   tools: ${r.tools.join(', ') || 'none'}`);
}

const at = new Date().toISOString(), dir = new URL('../.logs/eval/', import.meta.url), file = `${at.replace(/[:.]/g, '-')}-${opt.label}.json`;
const summary = { at, label: opt.label, model: MODEL, effort: opt.effort, concurrency: +opt.concurrency, kb: kb.version, variants: perVariant, cost: +total.toFixed(4), wallMs: Date.now() - t0 };
await mkdir(dir, { recursive: true });
await writeFile(new URL(file, dir), JSON.stringify({ summary, results }, null, 1));
await appendFile(new URL('ledger.jsonl', dir), JSON.stringify({ ...summary, file }) + '\n');
console.log(`\nwrote .logs/eval/${file}`);
