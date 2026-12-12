// Checks the word-limit safeguard offline: real over-long answers, streamed in random pieces, must come out as a prefix
// that ends on a whole sentence within the limit. A single sentence longer than the limit passes whole.
//   node eval/gate.js      (no API use)
import { sentenceGate } from '../lib/agent.js';

const words = s => (s.match(/\S+/g) || []).length;
const CASES = [
  { max: 60, rounds: ['Let me check the ATHANOR write-up.', ' ATHANOR sets its agents against each other. The Strategist writes each hypothesis with a falsification test in advance, and the Analyst judges results only against that test. The Skeptic rejects candidates that can\'t be synthesized or that fall outside what the physics models can be trusted on. Real physics engines (MACE, Open Catalyst, GFN2-xTB) do the scoring.'] },
  { max: 60, rounds: ['Dylan built a QA agent on Bedrock AgentCore that turns plain language into automated QA flows driving real browsers through a live WebRTC call. It cut each test run from 10 minutes to 90 seconds and now handles 6,700+ runs a year at about $0.005 each. He also authored four packages (Runner, Planner, Lambda, CDK) and chose deterministic WebRTC-stats verdicts over LLM judging.'] },
  { max: 60, rounds: ['He is a U.S. citizen who interned at AWS. He graduates in spring 2027 from UC Berkeley, with a 3.87 GPA.'] },
  { max: 60, rounds: ['One very long sentence that keeps going with clause after clause about agents and evals and reliability and metrics and dashboards and more words than any limit should allow in a single breath, far past sixty words, without ever stopping for a period until the very end of all of these many many words here at last'] },
];

let failures = 0;
for (const { max, rounds } of CASES) {
  const full = rounds.join('');
  for (let trial = 0; trial < 200; trial++) {
    const gate = sentenceGate(max);
    let out = '';
    for (const r of rounds) {
      for (let i = 0; i < r.length;) { const n = 1 + Math.floor(Math.random() * 9); out += gate.push(r.slice(i, i + n)); i += n; }
      out += gate.end();
    }
    const whole = out === full, oneSentence = !/[.!?]\s/.test(full);
    const why = !full.startsWith(out) ? 'not a prefix' : !whole && !/[.!?]["”’')]*$/.test(out) ? 'stopped mid-sentence'
      : words(out) > max && !oneSentence ? `${words(out)} words > ${max}` : null;
    if (why) { failures++; console.log(`FAIL ${why}: ${out.slice(-80)}`); break; }
    if (trial === 0) console.log(`${words(full)} words -> ${words(out)}${gate.cut ? ' (cut at a sentence)' : ''}`);
  }
}
console.log(failures ? `${failures} case(s) failed` : 'all cases pass over 200 random chunkings each');
process.exit(failures ? 1 : 0);
