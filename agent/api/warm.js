// Vercel function: POST /api/warm writes the prompt cache before the first question.
import { handle } from '../lib/http.js';
import { log } from '../lib/log.js';

export const config = { runtime: 'nodejs', maxDuration: 60 };
export default { fetch: request => handle(request, { log }) };
