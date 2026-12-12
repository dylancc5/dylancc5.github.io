// Vercel function: POST /api/chat streams one turn of the agent.
import { handle } from '../lib/http.js';
import { log } from '../lib/log.js';

export const config = { runtime: 'nodejs', maxDuration: 60 };
export default { fetch: request => handle(request, { log }) };
