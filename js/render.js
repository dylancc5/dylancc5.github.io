// Turns the JSON in /data into page elements. Nothing here animates; the engine builds what this creates.

const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const link = (label, url) => { const a = h('a', '', label); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
const mmss = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export async function loadData() {
  const names = ['work', 'projects', 'courses', 'spotify', 'github', 'claude', 'andromeda'];
  const got = await Promise.all(names.map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(`data/${n}.json: ${r.status}`); return r.json(); })));
  return Object.fromEntries(names.map((n, i) => [n, got[i]]));
}

// Put one piece of media into a .mbody frame. `m` is null when there is no visual yet.
export function setMedia(mb, m, still) {
  mb.className = 'mbody' + (m && m.contain ? ' contain' : '');
  mb.style.clipPath = ''; mb.textContent = '';
  mb.parentElement.classList.toggle('fit', !!m && m.kind === 'log');   // a log frame is as tall as its text
  if (!m) { mb.appendChild(h('div', 'phx', 'visual to come')); return; }
  if (m.kind === 'image') { const i = h('img'); i.src = m.src; i.alt = m.alt || ''; i.decoding = 'async'; mb.appendChild(i); }
  else if (m.kind === 'video') { const v = h('video'); v.src = m.src; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata'; if (m.poster) v.poster = m.poster; if (still) v.controls = true; v.setAttribute('aria-label', m.alt || 'Demo video'); mb.appendChild(v); }
  else if (m.kind === 'wire') { const c = h('canvas', 'wire'); c.setAttribute('aria-label', 'Animated wireframe of a basketball shot being tracked'); c.setAttribute('role', 'img'); mb.appendChild(c); }
  else if (m.kind === 'bars') { const c = h('canvas', 'bars'); c._m = m; c.setAttribute('aria-label', m.alt || m.title); c.setAttribute('role', 'img'); mb.appendChild(c); }
  else if (m.kind === 'flow') { const c = h('canvas', 'flow'); c._m = m; c.setAttribute('aria-label', m.alt || 'Diagram of a run'); c.setAttribute('role', 'img'); mb.appendChild(c); }
  else if (m.kind === 'cloud') { const c = h('canvas', 'cloud'); c.setAttribute('aria-label', m.alt || 'Rotating 3D plot of clustered points'); c.setAttribute('role', 'img'); mb.appendChild(c); }
  else if (m.kind === 'stat') { const s = h('div', 'stat'); s.append(h('b', '', m.big), h('span', '', m.small)); mb.appendChild(s); }
  else if (m.kind === 'log') { const p = h('pre', 'log'); p._t = m.text; p.textContent = m.text; mb.appendChild(p); }
}

function contributionsIn(github, year) {
  const start = new Date(github.start + 'T00:00:00Z'); let n = 0;
  github.weeks.forEach((wk, i) => wk.forEach((c, j) => { const d = new Date(start.getTime() + (i * 7 + j) * 864e5); if (d.getUTCFullYear() === year) n += c; }));
  return n;
}

// Build everything that is listed rather than written by hand in index.html.
export function renderStatic(D, still) {
  const rows = $('#p-work .rows');
  D.work.forEach(w => {
    const b = h('button', 'row'); b.type = 'button'; b.dataset.b = 'row'; b.dataset.k = w.key;
    b.append(h('span', 'rn', w.name), h('span', 'ry', w.year), h('span', 'ro', w.role)); rows.appendChild(b);
  });

  const tiles = $('#p-projects .tiles');
  // After the feature, tiles run three to a row. When the count leaves one or two over, the first rows go two across so no row has a gap.
  const rest = D.projects.length - 1, halves = rest % 3 === 1 ? 4 : rest % 3 === 2 ? 2 : 0;
  D.projects.forEach((p, n) => {
    const b = h('button', !n ? 'tile top1' : n <= halves ? 'tile half' : 'tile'); b.type = 'button'; b.dataset.slug = p.slug;   // the first project is the feature
    const media = h('div', 'media'); media.dataset.b = 'box'; const mb = h('div', 'mbody'); media.appendChild(mb); setMedia(mb, p.media, still);
    const lbl = h('p', 'lbl', p.label); lbl.dataset.b = 'pop';
    const name = h('h3', '', p.name); name.dataset.b = 'type';
    const one = h('p', 'td', p.one); one.dataset.b = 'type';
    const tx = h('div', 'tx'); tx.append(lbl, name, one);
    if (!n) { const res = h('p', 'tr', p.results); res.dataset.b = 'type'; tx.appendChild(res); }
    b.append(media, tx); tiles.appendChild(b);
  });

  const courses = $('.courses');
  D.courses.forEach(c => { const a = link('', c.url); a.dataset.b = 'pop'; a.append(h('b', '', c.code), h('em', '', c.name), h('span', '', 'description ↗')); courses.appendChild(a); });

  const pls = $('.pls');
  D.spotify.playlists.forEach((p, i) => { const b = h('button', 'row'); b.type = 'button'; b.dataset.b = 'row'; b.dataset.pl = i; b.append(h('span', 'rn', p.name), h('span', 'ry', p.count + ' tracks')); pls.appendChild(b); });

  const c = D.claude, set = (q, v) => { $(q).textContent = v; };
  set('.s-sessions', c.sessions.toLocaleString('en-US'));
  set('.s-week', c.sessionsPerWeek);
  set('.s-streak', c.longestStreakDays + ' days');
  set('.s-tokens', (c.tokens / 1e9).toFixed(1) + 'B');
  set('.s-projects', D.projects.length);
  set('.s-hacks', D.projects.filter(p => p.hackathon).length);
  set('.s-gh', contributionsIn(D.github, 2026));
  set('.s-skills', c.skills);
  set('.s-busy', `Messages per day, one column per week. Busiest week: ${c.busiestWeekSessions} sessions.`);
  set('.s-ghnote', `${D.github.total} contributions in the last 12 months, as of ${D.github.updated}`);
}

export function fillWork(D, key, still) {
  const d = D.work.find(w => w.key === key) || D.work[0];
  $$('#p-work .rows .row').forEach(r => r.setAttribute('aria-pressed', r.dataset.k === d.key));
  const feat = $('#p-work .feat');
  // a role with no visual drops the frame and sets its text large across the full width
  feat.classList.toggle('nomedia', !d.media); $('.media', feat).hidden = !d.media; $('.facts', feat).hidden = !d.facts.length;
  setMedia($('.mbody', feat), d.media, still);
  $('.kick')._t = d.kick; $('#p-work .ftitle')._t = d.title; $('#p-work .feat .fdesc')._t = d.desc;
  $$('#p-work .feat .facts > div').forEach((f, i) => { const v = d.facts[i]; f.hidden = !v; if (v) { f.firstElementChild.textContent = v[0]; f.lastElementChild.textContent = v[1]; } });
  $('.dp1')._t = d.contribution[0] || ''; $('.dp2')._t = d.contribution[1] || ''; $('.dp2').hidden = !d.contribution[1];
  $('.dst')._t = d.stack;
  const wl = $('.wlinks'); wl.textContent = ''; d.links.forEach(([l, u]) => wl.appendChild(link(l, u)));
  wl.hidden = $('.dll').hidden = !d.links.length;
  return d.key;
}

export function fillTracks(D, i) {
  const p = D.spotify.playlists[i]; if (!p) return;
  $$('.pls .row').forEach((r, j) => r.setAttribute('aria-pressed', j === i));
  const pc = $('.plc'); pc.textContent = `${p.name} · ${p.count} tracks`; pc.appendChild(link('Open in Spotify ↗', 'https://open.spotify.com/playlist/' + p.id));
  const box = $('.tracks'); box.textContent = ''; box.scrollTop = 0;
  // agents build the rows you can see; the rest are already there when you scroll
  p.tracks.forEach((t, n) => { const r = h('div', n < 9 ? 'row' : 'row in ruled'); if (n < 9) r.dataset.b = 'row'; r.append(h('span', 'rn', t.name), h('span', 'ro', t.artists), h('span', 'ry', mmss(t.ms))); box.appendChild(r); });
}

export function fillModal(D, slug, still) {
  const p = D.projects.find(x => x.slug === slug); if (!p) return null;
  const m = $('.modal');
  setMedia($('.mbody', m), p.media, still);
  $('.mlbl', m).textContent = p.label;
  $('.mname', m)._t = p.name; $('.mone', m)._t = p.one; $('.mhow', m)._t = p.how; $('.mstack', m)._t = p.stack; $('.mres', m)._t = p.results;
  $('.mwhy', m)._t = p.why || ''; $('.mwhy', m).hidden = $('.mwhyl', m).hidden = !p.why;
  const ml = $('.mlinks', m); ml.textContent = ''; p.links.forEach(([l, u]) => ml.appendChild(link(l, u)));
  m.setAttribute('aria-label', p.name);
  return p;
}
