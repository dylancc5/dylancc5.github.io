// Where each turn is recorded: one small private JSON file per turn in Vercel Blob when a store is connected,
// a local file under agent/.logs in development. A failed write never reaches the visitor.
import { put } from '@vercel/blob';
import { appendFile, mkdir } from 'node:fs/promises';

const hasBlob = Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const dir = new URL('../.logs/', import.meta.url);

export async function log(entry) {
  const day = entry.at.slice(0, 10), line = JSON.stringify(entry);
  try {
    if (hasBlob) await put(`turns/${day}/turn.json`, line, { access: 'private', addRandomSuffix: true, contentType: 'application/json' });
    else if (!process.env.VERCEL) { await mkdir(dir, { recursive: true }); await appendFile(new URL(`${day}.jsonl`, dir), line + '\n'); }
  } catch (err) {
    console.error('agent log not written:', err?.message || err);
  }
}
