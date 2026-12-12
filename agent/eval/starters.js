// Answers the opening questions once, so the site can show them at once and without the server.
//   node eval/starters.js      writes ../data/agent-starters.json   (a few cents of API use)
import { writeFile } from 'node:fs/promises';
import { runAgent } from '../lib/agent.js';

const QUESTIONS = ['What does Dylan do?', 'What is he looking for, and when?', 'What is he proudest of?', 'What is Cairn?', 'Does he have computer vision experience?', 'What is he like to work with?'];
const out = [];
for (const q of QUESTIONS) {
  let a = '', targets = [];
  for await (const e of runAgent([{ role: 'user', content: q }])) { if (e.type === 'text') a += e.delta; else if (e.type === 'sources') targets.push(...e.targets); else if (e.type === 'error') throw new Error(`${q}: ${e.message}`); }
  out.push({ q, a: a.trim(), targets });
  console.log(`${q}\n  ${a.trim().slice(0, 110)}…  [${targets.map(t => t.id).join(', ')}]`);
}
await writeFile(new URL('../../data/agent-starters.json', import.meta.url), JSON.stringify(out, null, 1) + '\n');
