// Vercel function: POST /api/chat streams one turn of the agent; POST /api/warm is rewritten here (vercel.json).
import { handle } from '../lib/http.js';
import { log } from '../lib/log.js';

export default { fetch: request => handle(request, { log }) };
