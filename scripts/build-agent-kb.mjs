// Builds what the site's agent knows, and where it may point, from the same data the pages render.
//   node scripts/build-agent-kb.mjs      writes agent/kb/site.md, agent/kb.json and data/agent-targets.json
// Never edit those two files by hand: change data/*.json or index.html and run this again.
import { readFile, writeFile } from 'node:fs/promises';

const here = p => new URL(`../${p}`, import.meta.url);
const json = async p => JSON.parse(await readFile(here(p), 'utf8'));
const [work, projects, courses, photos, claude, github, spotify, html] = await Promise.all([
  json('data/work.json'), json('data/projects.json'), json('data/courses.json'), json('data/photos.json'),
  json('data/claude.json'), json('data/github.json'), json('data/spotify.json'), readFile(here('index.html'), 'utf8'),
]);
const text = s => s.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const all = re => [...html.matchAll(re)].map(m => text(m[1]));
const href = label => (html.match(new RegExp(`<a href="([^"]+)"[^>]*>(?:<svg[^>]*><use[^>]*/></svg>)?<span>${label}</span>`)) || [])[1];

// ---- where a button may point ----
const targets = [
  ...[['work', 'Work'], ['projects', 'Projects'], ['academics', 'Academics'], ['build-log', 'Build log'], ['music', 'Music'], ['photos', 'Photos']].map(([id, label]) => ({ id: 'tab:' + id, label, hash: '#' + id })),
  ...work.map(w => ({ id: 'role:' + w.key, label: w.name, hash: '#work/' + w.key })),
  ...projects.map(p => ({ id: 'project:' + p.slug, label: p.name, hash: '#projects/' + p.slug })),
  ...photos.map(p => ({ id: 'photo:' + p.id, label: p.title, hash: '#photos/' + p.id })),
  { id: 'link:resume', label: 'Resume', url: href('Resume') },
  { id: 'link:linkedin', label: 'LinkedIn', url: href('LinkedIn') },
  { id: 'link:github', label: 'GitHub', url: href('GitHub') },
  { id: 'link:email', label: 'Email Dylan', url: href('Email') },
];
for (const t of targets) if (!t.hash && !t.url) throw new Error(`no destination for ${t.id}`);

// ---- what it knows ----
const L = [];
const say = (...lines) => L.push(...lines);
say('# What the site says about Dylan Chen', '',
  'Generated from the site\'s own data. Each heading carries the id to pass to point_to.', '',
  '## Summary',
  `- Pitch: ${text((html.match(/<p class="pitch">(.*?)<\/p>/) || [])[1] || '')}`,
  ...all(/<p class="it" data-b="type">(.*?)<\/p>/g).map(x => '- ' + x),
  `- GPA: ${text((html.match(/<p class="gpa"[^>]*>(.*?)<\/p>/) || [])[1] || '')} (UC Berkeley)`,
  '', '## Honors [tab:academics]',
  ...[...html.matchAll(/<span class="rn">(.*?)<\/span><span class="ro">(.*?)<\/span><span class="ry">(.*?)<\/span>/g)].map(m => `- ${text(m[1])}, ${text(m[2])}, ${m[3]}`),
  '', '## Coursework [tab:academics]', courses.map(c => `${c.code} ${c.name}`).join('; '), '');

say('## Work', 'His role at each organization, as the site gives it. The site does not say who founded or owns any of them.', '');
for (const w of work) say(`### ${w.name}. His role: ${w.role}, ${w.year} [role:${w.key}]`, `${w.title}. ${w.desc}`,
  ...w.facts.map(([n, l]) => `- ${n}: ${l}`), ...w.contribution.filter(Boolean).map(c => '- ' + c),
  `- Stack: ${w.stack}`, ...(w.links.length ? [`- Links: ${w.links.map(([l, u]) => `${l} ${u}`).join('; ')}`] : []), '');

say('## Projects (personal, outside any company)', '');
for (const p of projects) say(`### ${p.name} (${p.label}) [project:${p.slug}]`, p.one,
  ...(p.why ? [`- Why he built it: ${p.why}`] : []), `- How it works: ${p.how}`, `- Stack: ${p.stack}`, `- Results: ${p.results}`,
  ...((p.links || []).length ? [`- Links: ${p.links.map(([l, u]) => `${l} ${u}`).join('; ')}`] : []), '');

say('## Build log: his use of coding agents, last 12 months [tab:build-log]',
  `- ${claude.sessions.toLocaleString('en-US')} Claude Code sessions (${claude.sessionsPerWeek} a week), longest streak ${claude.longestStreakDays} days, ${(claude.tokens / 1e9).toFixed(1)}B tokens, counted to ${claude.updated}`,
  `- ${github.total} GitHub contributions in the last 12 months, counted to ${github.updated}`,
  `- ${projects.length} personal projects, ${projects.filter(p => p.hackathon).length} of them hackathon builds`, '',
  '## Music [tab:music]', `Public Spotify playlists he keeps: ${spotify.playlists.map(p => `${p.name} (${p.count} tracks)`).join(', ')}.`, '',
  '## Photos he has taken [tab:photos]', ...photos.map(p => `- ${p.title}, ${[p.place, p.date].filter(Boolean).join(', ')} [photo:${p.id}]`), '');

await writeFile(here('agent/kb/site.md'), L.join('\n'));

// ---- one file the server imports: no file reads at run time ----
import { readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const read = p => readFile(here(p), 'utf8');
const deep = {};
for (const f of (await readdir(here('agent/kb/deep'))).filter(f => f.endsWith('.md')).sort()) deep[f.slice(0, -3)] = await read('agent/kb/deep/' + f);
const kb = {
  site: L.join('\n'), about: await read('agent/kb/about.md'), never: await read('agent/kb/never.md'), deep, targets,
  activity: { github: { total: github.total, updated: github.updated, lastWeeks: github.weeks.slice(-4).map(w => w.reduce((a, b) => a + b, 0)) }, claude: { sessions: claude.sessions, sessionsPerWeek: claude.sessionsPerWeek, updated: claude.updated } },
};
kb.version = createHash('sha256').update(JSON.stringify(kb)).digest('hex').slice(0, 12);
await writeFile(here('agent/kb.json'), JSON.stringify(kb) + '\n');
await writeFile(here('data/agent-targets.json'), JSON.stringify(targets, null, 1) + '\n');
console.log(`site.md: ${L.join('\n').length} characters; ${targets.length} targets`);
