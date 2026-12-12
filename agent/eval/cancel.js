// Shows that closing the chat stops the answer upstream: one request runs to the end, then the same request hangs up
// after its first piece of text, and the server's own log of both turns is compared.
//   node eval/cancel.js [port]      starts its own dev server on the port (default 8788); about a cent of API use
import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { request } from 'node:http';
import { once } from 'node:events';

const port = +process.argv[2] || 8788;
const question = 'Walk me through what he built during his AWS internship.';
const server = spawn(process.execPath, ['dev.js', String(port)], { cwd: new URL('..', import.meta.url), stdio: ['ignore', 'pipe', 'inherit'] });
await once(server.stdout, 'data');

function ask(hangUp) {
  return new Promise((resolve, reject) => {
    const t = { sent: Date.now() };
    const req = request({ port, path: '/api/chat', method: 'POST', headers: { origin: 'http://localhost:8000', 'content-type': 'application/json' } }, res => {
      let buf = '', texts = 0;
      res.on('data', chunk => {
        buf += chunk;
        for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
          const e = JSON.parse(buf.slice(6, i));
          if (e.type === 'text' && !texts++) t.firstText = Date.now();
          if (e.type === 'text' && hangUp) { t.hungUp = Date.now(); req.destroy(); return resolve({ ...t, texts }); }
        }
      });
      res.on('end', () => resolve({ ...t, texts, ended: Date.now() }));
    });
    req.on('error', err => (hangUp ? null : reject(err)));
    req.end(JSON.stringify({ messages: [{ role: 'user', content: question }] }));
  });
}

async function serverLog(since) {
  const file = new URL(`../.logs/${new Date(since).toISOString().slice(0, 10)}.jsonl`, import.meta.url);
  for (let tries = 0; tries < 40; tries++) {
    const lines = (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(Boolean).map(l => JSON.parse(l));
    const hit = lines.find(e => e.question === question && Date.parse(e.at) >= since - 5);
    if (hit) return hit;
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('no log entry for the turn');
}

const show = (name, c, e) => {
  const end = Date.parse(e.at) + e.ms;
  console.log(`${name}: first text after ${c.firstText - c.sent} ms; ${c.hungUp ? `client hung up at ${c.hungUp - c.sent} ms` : `stream ended at ${c.ended - c.sent} ms`}`);
  console.log(`  server: aborted ${e.aborted}, turn ended at ${end - c.sent} ms${c.hungUp ? ` (${end - c.hungUp} ms after the hang-up)` : ''}, ` +
    `answer ${e.answer.length} chars, buttons [${e.sources.join(', ')}], output tokens ${e.usage.output}, upstream call ended at ${e.calls.at(-1).end} ms of the turn`);
};
try {
  const full = await ask(false); show('control (reads to the end)', full, await serverLog(full.sent));
  const cut = await ask(true); show('hang-up after first text', cut, await serverLog(cut.sent));
} finally {
  server.kill();
}
