// Where each question and answer is recorded. Locally: a file under agent/.logs. On Vercel: the function's own log
// until Blob storage is wired in at deploy (see the plan); nothing is stored in the browser.
import { appendFile, mkdir } from 'node:fs/promises';

const dir = new URL('../.logs/', import.meta.url);
export async function log(entry) {
  if (process.env.VERCEL) { console.log(JSON.stringify({ agent_log: entry })); return; }
  await mkdir(dir, { recursive: true });
  await appendFile(new URL(`${entry.at.slice(0, 10)}.jsonl`, dir), JSON.stringify(entry) + '\n');
}
