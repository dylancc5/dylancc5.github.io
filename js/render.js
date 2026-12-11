// Turns the JSON in /data into page elements. Nothing here drives the agents; the engine builds what this creates.
import { hourScale } from './draw.js';

const $ = (q, root = document) => root.querySelector(q);
const $$ = (q, root = document) => [...root.querySelectorAll(q)];
const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
// a link that leaves the site says so to a screen reader; the underline says it to the eye
const newTab = () => h('span', 'vh', ' (opens in a new tab)');
const link = (label, url) => { const a = h('a', '', label); a.href = url; a.target = '_blank'; a.rel = 'noopener'; if (label) a.appendChild(newTab()); return a; };
// a two-part label, "lead · rest": the lead in the tab colour, the rest stepped back
const pair = (el, text) => { const [lead, ...rest] = String(text || '').split(' · '); el.replaceChildren(lead, ...(rest.length ? [h('span', 'lr', rest.join(' · '))] : [])); return el; };
const mmss = ms => { const s = Math.round(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

export async function loadData() {
  const names = ['work', 'projects', 'courses', 'spotify', 'github', 'claude', 'andromeda', 'photos'];
  const got = await Promise.allSettled(names.map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(`data/${n}.json: ${r.status}`); return r.json(); })));
  // the site cannot stand without its roles, projects and courses; the rest come from weekly refreshes and may be missing for a while
  const spare = { spotify: { playlists: [] }, github: { total: 0, updated: '', weeks: [] }, andromeda: null, photos: [],
    claude: { sessions: 0, sessionsPerWeek: 0, longestStreakDays: 0, tokens: 0, skills: 0, busiestWeekSessions: 0, messages: 0, activeDays: 0, first: '', weeks: [], hours: Array(24).fill(0) } };
  return Object.fromEntries(names.map((n, i) => {
    const g = got[i];
    if (g.status === 'fulfilled' && (n in spare || g.value.length)) return [n, g.value];
    if (g.status === 'fulfilled') throw new Error(`data/${n}.json is empty`);
    if (!(n in spare)) throw g.reason;
    console.error(g.reason); return [n, spare[n]];
  }));
}

// Count a figure up to its final text: only the numbers move, and it always ends on the exact source string.
const NUM = /\d[\d,]*(?:\.\d+)?/g;
export function countUp(el, text, ms = 500) {
  if (!/\d/.test(text)) return;
  const t0 = performance.now(), cut = text.lastIndexOf('→') + 1, head = text.slice(0, cut), tail = text.slice(cut); el._cu = t0;
  el.style.minWidth = el.offsetWidth + 'px';   // neighbours hold still while the digits change
  const step = now => {
    if (el._cu !== t0) return;   // the figure was replaced while counting
    const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3);
    el.textContent = p >= 1 ? text : head + tail.replace(NUM, s => { const v = parseFloat(s.replace(/,/g, '')) * e; return s.includes(',') ? Math.round(v).toLocaleString('en-US') : v.toFixed((s.split('.')[1] || '').length); });
    if (p < 1) requestAnimationFrame(step); else el.style.minWidth = '';
  };
  step(t0);
}

// Put one piece of media into a .mbody frame. Every frame is 16:10 (4:5 on phones for a slide with a tall version), so images carry that size and never shift the page.
export function setMedia(mb, m, still, { lazy = false, lead = false } = {}) {
  mb.className = 'mbody' + (m && m.contain ? ' contain' : '');
  mb.style.clipPath = ''; mb.textContent = '';
  mb.parentElement.classList.toggle('tall', !!(m && m.tall));
  if (!m) return;
  if (m.kind === 'image') {
    const i = h('img'); i.width = 1600; i.height = 1000; i.alt = m.alt || ''; i.decoding = 'async';
    if (lazy) i.loading = 'lazy'; if (lead) i.fetchPriority = 'high';
    i.src = m.src;
    // a dense slide has a 4:5 version drawn for phones
    if (m.tall) { const pic = h('picture'), src = h('source'); src.media = '(max-width: 720px)'; src.srcset = m.tall; src.width = 1000; src.height = 1250; pic.append(src, i); mb.appendChild(pic); }
    else mb.appendChild(i);
  } else if (m.kind === 'video') {
    const v = h('video'); v.src = m.src; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata'; if (m.poster) v.poster = m.poster;
    v.setAttribute('aria-label', m.alt || 'Demo video'); mb.appendChild(v);
    if (still) v.controls = true;   // motion is off: the clip stays on its poster until someone plays it
    else {
      const b = h('button', 'vbtn'); b.type = 'button';
      const ICON = { pause: 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z', play: 'M4 2l10 6-10 6z' };
      const sync = () => { const k = v.paused ? 'play' : 'pause'; b.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${ICON[k]}"/></svg>`; b.setAttribute('aria-label', (v.paused ? 'Play' : 'Pause') + ' the demo clip'); };
      v.addEventListener('play', sync); v.addEventListener('pause', sync); sync();
      b.addEventListener('click', () => { v._held = !v.paused; if (v.paused) v.play().catch(() => {}); else v.pause(); });
      mb.appendChild(b);
      // a looping clip stops while it is off screen or its tab is closed, and picks up again unless the visitor paused it
      new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!v._held && v.closest('.mbody.in')) v.play().catch(() => {}); }).observe(v);
    }
  } else if (m.kind === 'steps' || m.kind === 'cases' || m.kind === 'cloud') {
    const c = h('canvas', m.kind); c._m = m; c.setAttribute('role', 'img'); c.setAttribute('aria-label', m.alt || m.title || 'Chart'); mb.appendChild(c);
  }
}

// Build everything that is listed rather than written by hand in index.html.
export function renderStatic(D, still) {
  const rows = $('#p-work .rows');
  D.work.forEach(w => {
    const b = h('button', 'row'); b.type = 'button'; b.dataset.b = 'row'; b.dataset.k = w.key;
    b.append(h('span', 'rn', w.name), h('span', 'ry', w.year), h('span', 'ro', w.role)); rows.appendChild(b);
  });
  const rail = h('span', 'rail'); rail.setAttribute('aria-hidden', 'true'); rows.appendChild(rail);   // the rule that glides to the selected role

  const tiles = $('#p-projects .tiles');
  // After the feature, tiles run three to a row. When the count leaves one or two over, the first rows go two across so no row has a gap.
  const rest = D.projects.length - 1, halves = rest % 3 === 1 ? 4 : rest % 3 === 2 ? 2 : 0;
  D.projects.forEach((p, n) => {
    // a tile is a link to its pop-up, so it can be opened in a new tab and its heading is announced
    const a = h('a', !n ? 'tile top1' : n <= halves ? 'tile half' : 'tile'); a.href = '#projects/' + p.slug; a.dataset.slug = p.slug;   // the first project is the feature
    const media = h('div', 'media'); media.dataset.b = 'box'; const mb = h('div', 'mbody'); media.appendChild(mb); setMedia(mb, p.media, still, { lazy: n > 0 }); media.hidden = !p.media;
    const lbl = pair(h('p', 'lbl'), p.label); lbl.dataset.b = 'pop';
    const name = h('h3', '', p.name); name.dataset.b = 'type';
    const one = h('p', 'td', p.one); one.dataset.b = 'type';
    const tx = h('div', 'tx'); tx.append(lbl, name, one);
    if (!n) { const res = h('p', 'tr', p.results); res.dataset.b = 'type'; tx.appendChild(res); }
    // a screenshot of a whole app is unreadable at tile size, so its tile shows one region of it; the pop-up shows it all
    const f = p.media && p.media.focus; if (f && n) { a._focus = f; a.style.setProperty('--fs', f.scale); a.style.setProperty('--fo', f.at); }
    a.append(media, tx); tiles.appendChild(a);
  });

  // Photos: each one a link to its own pop-up, at its own shape, with a title and one quiet line under it
  const shots = [];
  D.photos.forEach((p, n) => {
    const a = h('a', 'tile shot'); a.href = '#photos/' + p.id; a.dataset.slug = p.id;
    const media = h('div', 'media'); media.dataset.b = 'box'; media.style.setProperty('--ar', p.w / p.h);
    const mb = h('div', 'mbody'), i = h('img'); i.width = p.w; i.height = p.h; i.alt = p.alt || p.title; i.decoding = 'async'; if (n > 2) i.loading = 'lazy';
    i.srcset = `${p.small} 800w, ${p.src} 1600w`; i.sizes = '(max-width: 720px) 50vw, 380px'; i.src = p.small; mb.appendChild(i); media.appendChild(mb);
    const name = h('h3', '', p.title); name.dataset.b = 'type';
    const meta = h('p', 'note', [p.place, p.date].filter(Boolean).join(' · ')); meta.dataset.b = 'pop';
    a.append(media, name, meta); a._h = p.h / p.w + 0.3; shots.push(a);
  });
  // Photos stay in order and fill real columns, split where the tallest column comes out shortest
  // (CSS multi-column paints positioned pictures in the wrong column in Safari).
  const ph = $('.ph'), narrow = matchMedia('(max-width: 720px)');
  const split = (items, n) => {
    if (n <= 1) return [items];
    let best = null;
    for (let k = 1; k <= items.length - n + 1; k++) {
      const rest = split(items.slice(k), n - 1), cols = [items.slice(0, k), ...rest];
      const tall = Math.max(...cols.map(c => c.reduce((t, x) => t + x._h, 0)));
      if (!best || tall < best.tall) best = { tall, cols };
    }
    return best.cols;
  };
  const lay = () => ph.replaceChildren(...(shots.length ? split(shots, Math.min(shots.length, narrow.matches ? 2 : 3)) : []).map(c => { const d = h('div', 'phc'); d.append(...c); return d; }));
  lay(); narrow.addEventListener('change', lay);

  const courses = $('.courses');
  D.courses.forEach(c => { const a = link('', c.url); a.dataset.b = 'pop'; const hint = h('span', 'hint', 'description ↗'); hint.setAttribute('aria-hidden', 'true'); a.append(h('b', '', c.code), h('em', '', c.name), hint, h('span', 'vh', ', description (opens in a new tab)')); const li = h('div', 'li'); li.setAttribute('role', 'listitem'); li.appendChild(a); courses.appendChild(li); });

  const pls = $('.pls');
  D.spotify.playlists.forEach((p, i) => { const b = h('button', 'row'); b.type = 'button'; b.dataset.b = 'row'; b.dataset.pl = i; b.append(h('span', 'rn', p.name), h('span', 'ry', p.count + (p.count === 1 ? ' track' : ' tracks'))); pls.appendChild(b); });

  const c = D.claude, set = (q, v) => { $(q).textContent = v; };
  set('.s-sessions', c.sessions.toLocaleString('en-US'));
  set('.s-week', c.sessionsPerWeek);
  set('.s-streak', c.longestStreakDays + (c.longestStreakDays === 1 ? ' day' : ' days'));
  set('.s-tokens', c.tokens >= 1e9 ? (c.tokens / 1e9).toFixed(1) + 'B' : Math.round(c.tokens / 1e6) + 'M');
  set('.s-projects', D.projects.length);
  set('.s-hacks', D.projects.filter(p => p.hackathon).length);
  set('.s-gh', D.github.total.toLocaleString('en-US'));
  set('.s-skills', c.skills);
  const asOf = $('.s-ghnote'), day = D.github.updated; asOf.hidden = !day;
  if (day) { const tm = h('time', '', new Date(day + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })); tm.dateTime = day; asOf.replaceChildren('As of ', tm); }
  // the Build log numbers count up as each one is placed
  if (!still) $$('#p-build-log .facts.big > div').forEach(f => { const dt = f.firstElementChild, text = dt.textContent; f._onIn = () => countUp(dt, text); });
  // the three charts, in words
  const { peak, off } = hourScale(c.hours), hour = n => (n % 12 || 12) + (n < 12 ? 'am' : 'pm');
  const say = (q, text) => { const cv = $(q); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', text); };
  say('.ccg', `Calendar grid of Claude Code use since ${c.first}: ${c.messages.toLocaleString('en-US')} messages across ${c.activeDays} active days.`);
  say('.hrs', 'Bar chart of sessions started in each hour of the day.' + (Math.max(...c.hours) ? ` The busiest hour usually starts at ${hour(peak)}.` : '') + (off < 0 ? '' : ` One hour, ${hour(off)}, is off the scale.`));
  say('.ghc', `Calendar grid of GitHub contributions: ${D.github.total} in the last 12 months.`);
  // a refresh that has not arrived yet leaves no empty chart behind
  $('.ghc').closest('[data-v]').hidden = !D.github.weeks.length;
}

// Slide the rule to the selected role (the list is the positioning box).
export function placeRail() {
  const rail = $('#p-work .rail'), sel = $('#p-work .rows .row[aria-pressed="true"]');
  if (rail && sel) rail.style.transform = `translateY(${sel.offsetTop}px)`;
}

export function fillWork(D, key, still) {
  const d = D.work.find(w => w.key === key) || D.work[0];
  $$('#p-work .rows .row').forEach(r => r.setAttribute('aria-pressed', r.dataset.k === d.key));
  placeRail();
  const feat = $('#p-work .feat');
  feat.classList.toggle('nomedia', !d.media); $('.media', feat).hidden = !d.media; $('.facts', feat).hidden = !d.facts.length;
  setMedia($('.mbody', feat), d.media, still, { lead: true });
  pair($('.kick'), d.kick); $('#p-work .ftitle')._t = d.title; $('#p-work .feat .fdesc')._t = d.desc;
  $$('#p-work .feat .facts > div').forEach((f, i) => {
    const v = d.facts[i], dt = f.firstElementChild; f.hidden = !v; dt._cu = 0; f._onIn = null;
    if (v) { dt.textContent = v[0]; f.lastElementChild.textContent = v[1]; if (!still) f._onIn = () => countUp(dt, v[0]); }
  });
  $('.dp1')._t = d.contribution[0] || ''; $('.dp2')._t = d.contribution[1] || ''; $('.dp2').hidden = !d.contribution[1];
  $('.dst')._t = d.stack;
  const wl = $('.wlinks'); wl.textContent = ''; d.links.forEach(([l, u]) => wl.appendChild(link(l, u)));
  wl.hidden = $('.dll').hidden = !d.links.length;
  return d.key;
}

export function fillTracks(D, i) {
  const p = D.spotify.playlists[i]; if (!p) return;
  $$('.pls .row').forEach((r, j) => r.setAttribute('aria-pressed', j === i));
  // the playlist's name and count are already in the list beside this, so only the link goes here
  const pc = $('.plc'); pc.textContent = ''; pc.appendChild(link(`Open ${p.name} in Spotify ↗`, 'https://open.spotify.com/playlist/' + p.id));
  const box = $('.tracks'); box.textContent = ''; box.scrollTop = 0; box.setAttribute('aria-label', `Tracks in ${p.name}`);
  // agents build the rows you can see; the rest are already there when you scroll
  p.tracks.forEach((t, n) => { const r = h('div', n < 9 ? 'row' : 'row in ruled'); r.setAttribute('role', 'listitem'); if (n < 9) r.dataset.b = 'row'; r.append(h('span', 'rn', t.name), h('span', 'ro', t.artists), h('span', 'ry', mmss(t.ms))); box.appendChild(r); });
}

export function fillModal(D, slug, still) {
  const p = D.projects.find(x => x.slug === slug); if (!p) return null;
  const m = $('.modal'), frame = $('.media', m);
  m.classList.remove('photo'); frame.style.removeProperty('--ar'); $('.mbody', m).style.background = '';
  $('.mone', m).hidden = $('.mlinks', m).hidden = $('.minfo', m).hidden = false; $('.pfacts', m).hidden = true;
  setMedia($('.mbody', m), p.media, still); frame.hidden = !p.media;
  pair($('.mlbl', m), p.label);
  $('.mname', m)._t = p.name; $('.mone', m)._t = p.one; $('.mhow', m)._t = p.how; $('.mstack', m)._t = p.stack; $('.mres', m)._t = p.results;
  $('.mwhy', m)._t = p.why || ''; $('.mwhy', m).hidden = $('.mwhyl', m).hidden = !p.why;
  const ml = $('.mlinks', m); ml.textContent = ''; (p.links || []).forEach(([l, u]) => ml.appendChild(link(l, u)));
  m.setAttribute('aria-label', p.name);
  return p;
}

// The same pop-up, laid out for one photo: the picture at its own shape, where and when, and how it was taken.
export function fillPhoto(D, id) {
  const p = D.photos.find(x => x.id === id); if (!p) return null;
  const m = $('.modal'), frame = $('.media', m), mb = $('.mbody', m);
  m.classList.add('photo'); frame.hidden = false; frame.style.setProperty('--ar', p.w / p.h);
  // the small copy is already loaded from the grid, so it shows at once while the large one arrives over it
  mb.className = 'mbody'; mb.style.clipPath = ''; mb.textContent = ''; mb.style.background = `center / cover no-repeat url("${p.small}")`;
  const i = h('img'); i.width = p.w; i.height = p.h; i.alt = p.alt || p.title; i.decoding = 'async'; i.src = p.src; mb.appendChild(i);
  pair($('.mlbl', m), [p.place, p.date].filter(Boolean).join(' · ') || 'Photo');
  $('.mname', m)._t = p.title;
  $('.mone', m).hidden = $('.mlinks', m).hidden = $('.mwhy', m).hidden = $('.mwhyl', m).hidden = $('.minfo', m).hidden = true;
  const names = { camera: 'Camera', lens: 'Lens', focal: 'Focal length', aperture: 'Aperture', shutter: 'Shutter', iso: 'ISO' };
  const dl = $('.pfacts', m); dl.textContent = ''; dl.hidden = !Object.keys(p.details || {}).length;
  for (const k of Object.keys(names)) if (p.details && p.details[k]) { const row = h('div'); row.dataset.b = 'pop'; row.append(h('dt', '', names[k]), h('dd', '', p.details[k].replace(/^ISO /, ''))); dl.appendChild(row); }
  m.setAttribute('aria-label', p.title);
  return p;
}
