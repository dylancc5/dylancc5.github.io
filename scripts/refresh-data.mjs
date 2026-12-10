// Refreshes data/github.json and data/spotify.json. Node 20+, no dependencies.
//
//   GITHUB_TOKEN            required for the GitHub contribution calendar
//   SPOTIFY_CLIENT_ID       optional; with the secret, refreshes the public playlists
//   SPOTIFY_CLIENT_SECRET
//
// Run locally:  GITHUB_TOKEN=$(gh auth token) node scripts/refresh-data.mjs
// If a source fails, its existing file is left untouched and the script still exits 0,
// so a bad day at one API never blanks the site.
import { readFile, writeFile } from 'node:fs/promises';

const USER = 'dylancc5';
const today = new Date().toISOString().slice(0, 10);
const here = p => new URL(`../${p}`, import.meta.url);

async function github() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return console.log('github: no GITHUB_TOKEN, skipped');
  const query = `query{user(login:"${USER}"){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount date}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', { method: 'POST', headers: { authorization: `bearer ${token}`, 'content-type': 'application/json', 'user-agent': 'site-data-refresh' }, body: JSON.stringify({ query }) });
  if (!res.ok) throw new Error(`github ${res.status}`);
  const cal = (await res.json()).data.user.contributionsCollection.contributionCalendar;
  const out = { updated: today, total: cal.totalContributions, start: cal.weeks[0].contributionDays[0].date, weeks: cal.weeks.map(w => w.contributionDays.map(d => d.contributionCount)) };
  await writeFile(here('data/github.json'), JSON.stringify(out) + '\n');
  console.log(`github: ${out.total} contributions`);
}

async function spotify() {
  const id = process.env.SPOTIFY_CLIENT_ID, secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return console.log('spotify: no credentials, skipped');
  const current = JSON.parse(await readFile(here('data/spotify.json'), 'utf8'));
  const auth = await fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'), 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=client_credentials' });
  if (!auth.ok) throw new Error(`spotify token ${auth.status}`);
  const headers = { authorization: 'Bearer ' + (await auth.json()).access_token };
  const get = async url => { const r = await fetch(url, { headers }); if (!r.ok) throw new Error(`spotify ${r.status} ${new URL(url).pathname}`); return r.json(); };

  const playlists = [];
  for (const p of current.playlists) {           // the list of playlists to show is whatever is already in the file
    const meta = await get(`https://api.spotify.com/v1/playlists/${p.id}?fields=name,public`);
    if (meta.public === false) { console.log(`spotify: ${meta.name} is private, dropped`); continue; }
    const tracks = [];
    let url = `https://api.spotify.com/v1/playlists/${p.id}/items?limit=100&fields=next,items(item(name,duration_ms,artists(name)))`;
    while (url) {
      const page = await get(url);
      for (const { item } of page.items) if (item && item.artists) tracks.push({ name: item.name, artists: item.artists.map(a => a.name).join(', '), ms: item.duration_ms });
      url = page.next;
    }
    playlists.push({ id: p.id, name: meta.name, count: tracks.length, tracks });
  }
  if (!playlists.length) throw new Error('spotify: no public playlists came back');
  await writeFile(here('data/spotify.json'), JSON.stringify({ updated: today, playlists }, null, 2) + '\n');
  console.log(`spotify: ${playlists.length} playlists, ${playlists.reduce((n, p) => n + p.count, 0)} tracks`);
}

for (const job of [github, spotify]) {
  try { await job(); } catch (err) { console.error(`${job.name} failed, keeping the existing file: ${err.message}`); }
}
