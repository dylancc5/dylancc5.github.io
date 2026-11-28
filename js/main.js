// Boot, routing and interaction. Tabs live at #work, #projects, #academics, #build-log, #music, #photos;
// a project pop-up is #projects/<slug>.
import * as E from './engine.js';
import { COLS, setAccent, drawWire, drawCloud, drawFlow, drawBars, drawEq, drawGrid, drawHours } from './draw.js';
import { loadData, renderStatic, fillWork, fillTracks, fillModal } from './render.js';

const TABS = ['work', 'projects', 'academics', 'build-log', 'music', 'photos'];
const TITLES = ['Work', 'Projects', 'Academics', 'Build log', 'Music', 'Photos'];
const $ = q => document.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const root = document.documentElement;

const tabs = $$('.tab'), pages = TABS.map(t => $('#p-' + t)), modal = $('.modal');
let D, tab = -1, role = null, playlist = 0, slug = null, ready = false, lastFocus = null;

tabs.forEach((t, i) => { t.firstElementChild.style.borderColor = COLS[i]; });

function parse() {
  const [t, s] = location.hash.replace(/^#/, '').split('/');
  const i = TABS.indexOf(t);
  return { tab: i < 0 ? 0 : i, slug: i === 1 && s ? s : null };
}

function openTab(i) {
  tab = i; E.setHome(i); E.drop();
  tabs.forEach((t, j) => { if (j === i) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  root.style.setProperty('--accent', COLS[i]); setAccent(COLS[i]);
  root.classList.toggle('sub', i !== 0);
  pages.forEach((p, j) => { p.hidden = j !== i; });
  document.title = i === 0 ? 'Dylan Chen' : `${TITLES[i]} · Dylan Chen`;
  window.scrollTo(0, 0);
  if (i === 0) role = fillWork(D, role, E.st.lite);
  if (i === 4) fillTracks(D, playlist);
  E.buildScope(pages[i], 'page');
}

function openModal(s) {
  const p = fillModal(D, s, E.st.lite);
  if (!p) { history.replaceState(null, '', '#projects'); return; }
  slug = s; lastFocus = document.activeElement;
  modal.hidden = false; modal.scrollTop = 0; root.classList.add('locked'); E.st.modalOpen = true;
  document.title = `${p.name} · Dylan Chen`;
  E.drop('modal'); E.buildScope(modal, 'modal');
  $('.mclose').focus({ preventScroll: true, focusVisible: false });
}
function closeModal() {
  if (modal.hidden) return;
  E.drop('modal'); modal.hidden = true; root.classList.remove('locked'); E.st.modalOpen = false; slug = null;
  document.title = `${TITLES[tab]} · Dylan Chen`;
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

// Bring the page in line with the address bar.
function route() {
  if (!ready) return;
  const r = parse();
  if (r.tab !== tab) { closeModal(); openTab(r.tab); }
  if (r.slug && r.slug !== slug) openModal(r.slug);
  else if (!r.slug) closeModal();
}

document.addEventListener('click', e => {
  if (!ready) return;
  const row = e.target.closest('#p-work .rows .row'), pl = e.target.closest('.pls .row'), tile = e.target.closest('.tile');
  if (e.target.closest('.mclose')) location.hash = '#projects';
  else if (tile) location.hash = '#projects/' + tile.dataset.slug;
  else if (row && row.dataset.k !== role) {
    role = fillWork(D, row.dataset.k, E.st.lite); E.drop('feature'); E.buildScope($('.wright'), 'feature');
    // on a phone the selected role sits below the list, so bring it into view
    if (matchMedia('(max-width: 720px)').matches) $('.wright').scrollIntoView({ behavior: E.st.lite ? 'auto' : 'smooth', block: 'start' });
  }
  else if (pl && +pl.dataset.pl !== playlist) { playlist = +pl.dataset.pl; fillTracks(D, playlist); E.drop('tracks'); E.buildScope($('.tracks'), 'tracks'); }
});

document.addEventListener('keydown', e => {
  if (!ready || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && !modal.hidden) location.hash = '#projects';
  else if (modal.hidden && e.key >= '1' && e.key <= '6') location.hash = '#' + TABS[+e.key - 1];
});
window.addEventListener('hashchange', route);

// The small canvases inside pages are only drawn while they are on screen.
const onScreen = cv => { if (!cv.offsetParent) return false; const r = cv.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
function drawPageCanvases(t) {
  $$('canvas.wire').forEach(cv => { if (onScreen(cv)) drawWire(cv, t); });
  $$('canvas.cloud').forEach(cv => { if (onScreen(cv)) drawCloud(cv, t, D.andromeda); });
  $$('canvas.flow').forEach(cv => { if (onScreen(cv)) drawFlow(cv, t, cv._m); });
  $$('canvas.bars').forEach(cv => { if (onScreen(cv)) drawBars(cv, cv._m); });
  if (tab === 4) $$('canvas.eq').forEach(cv => { if (onScreen(cv)) drawEq(cv, t); });
  if (tab === 3) {
    const a = $('.ccg'), b = $('.ghc'), c = $('.hrs');
    if (onScreen(a)) drawGrid(a, D.claude.weeks, 1400);
    if (onScreen(b)) drawGrid(b, D.github.weeks, 8);
    if (onScreen(c)) drawHours(c, D.claude.hours);
  }
}

async function boot() {
  try { D = await loadData(); }
  catch (err) { console.error(err); root.classList.remove('js'); return; }   // show the plain page rather than nothing
  renderStatic(D, E.st.lite);
  E.captureText(document);
  role = D.work[0].key;
  window.__booted = true;

  let seen = false;
  try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch (_) { /* private mode */ }
  const first = parse();

  E.start({
    canvas: $('#fx'), tabEls: tabs,
    playIntro: !seen && first.tab === 0 && !first.slug,
    onIntroDone() {
      ['.name', '.pitch', '.links', '.dock'].forEach(q => $(q).classList.add('in'));
      ready = true;
      openTab(first.tab);
      E.pullGuides([['v', $('.hd'), 'l'], ['h', $('.pages'), 't']]);
      if (first.slug) openModal(first.slug);
    },
    onFrame: drawPageCanvases,
  });
}
boot();
