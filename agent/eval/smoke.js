// A few real questions through the agent, printed plainly.  node eval/smoke.js ["question" ...]
import { runAgent, warm } from '../lib/agent.js';
const qs = process.argv.slice(2).length ? process.argv.slice(2) : ['What does Dylan do?', 'Does he have computer vision experience?', 'What is his salary expectation?'];
console.log('warm', JSON.stringify(await warm()));
for (const q of qs) {
  let text = '', sources = [], tools = [], done = null, err = null;
  for await (const e of runAgent([{ role: 'user', content: q }])) {
    if (e.type === 'text') text += e.delta; else if (e.type === 'sources') sources.push(...e.targets.map(t => t.id)); else if (e.type === 'tool') tools.push(e.name); else if (e.type === 'done') done = e; else if (e.type === 'error') err = e;
  }
  console.log(`\nQ: ${q}\nA: ${text}\nbuttons: ${sources.join(', ') || '(none)'}   tools: ${tools.join(', ') || '(none)'}`);
  console.log(err ? `ERROR ${JSON.stringify(err)}` : `first word ${done.firstTextMs} ms, total ${done.ms} ms, rounds ${done.rounds}, stop ${done.stop}, tokens in ${done.usage.input} out ${done.usage.output} cache read ${done.usage.cacheRead} write ${done.usage.cacheWrite}`);
}
