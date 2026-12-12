// Local server for the agent:  node dev.js [port]   then POST http://localhost:8787/api/chat
import { createServer } from 'node:http';
import { handle } from './lib/http.js';
import { log } from './lib/log.js';

const port = +process.argv[2] || 8787;
createServer(async (req, res) => {
  const chunks = []; for await (const c of req) chunks.push(c);
  const ac = new AbortController(); res.on('close', () => { if (!res.writableEnded) ac.abort(); });
  const request = new Request(`http://localhost:${port}${req.url}`, { method: req.method, headers: req.headers, body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : Buffer.concat(chunks), signal: ac.signal });
  const response = await handle(request, { log });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  if (response.body) for await (const chunk of response.body) res.write(chunk);
  res.end();
}).listen(port, () => console.log(`agent on http://localhost:${port}`));
