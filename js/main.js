// Boot, routing and interaction. Tabs live at #work, #projects, #academics, #build-log, #music, #photos;
// a project pop-up is #projects/<slug> and a photo pop-up is #photos/<id>.
import * as E from './engine.js';
import { COLS, ACC, setAccent, drawCloud, drawSteps, drawCases, drawEq, drawGrid, drawHours } from './draw.js';
import { loadData, renderStatic, fillWork, fillTracks, fillModal, fillPhoto, placeRail } from './render.js';

const TABS = ['work', 'projects', 'academics', 'build-log', 'music', 'photos'];
const TITLES = ['Work', 'Projects', 'Academics', 'Build log', 'Music', 'Photos'];
const $ = (q, el = document) => el.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const root = document.documentElement;
const phone = matchMedia('(max-width: 720px)');
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

const tabs = $$('.tab'), pages = TABS.map(t => $('#p-' + t)), modal = $('.modal'), behind = [$('.skip'), $('.top'), $('.stage')];
let D, tab = -1, role = null, playlist = 0, slug = null, ready = false, lastFocus = null;
let fromTile = null, endClose = null, opening = null, fontsIn = false;

tabs.forEach((t, i) => { t.firstElementChild.style.borderColor = COLS[i]; });

function parse() {
  const [t, s] = location.hash.replace(/^#/, '').split('/');
  const i = TABS.indexOf(t);
  return { tab: i < 0 ? 0 : i, slug: (i === 1 || i === 5) && s ? s : null };
}

function openTab(i, focus) {
  tab = i; E.setHome(i); E.drop();
  tabs.forEach((t, j) => { if (j === i) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
  root.style.setProperty('--accent', COLS[i]); setAccent(COLS[i]);
  root.classList.toggle('sub', i !== 0);
  pages.forEach((p, j) => { p.hidden = j !== i; });
  document.title = i === 0 ? 'Dylan Chen' : `${TITLES[i]} · Dylan Chen`;
  window.scrollTo({ top: 0, behavior: 'instant' });
  if (i === 0) role = fillWork(D, role, E.st.lite);
  if (i === 4) fillTracks(D, playlist);
  E.buildScope(pages[i], 'page');
  if (focus) pages[i].focus({ preventScroll: true });   // so the next Tab press starts inside the new page
}

// Open a project or a photo. When it was opened from its tile, the tile's picture grows into the pop-up's frame and the agents build the rest.
function openModal(s, from) {
  if (endClose) endClose();
  const p = tab === 5 ? fillPhoto(D, s) : fillModal(D, s, E.st.lite);
  if (!p) { closeModal(true); history.replaceState(null, '', '#' + TABS[tab]); return; }
  const a = from && !E.st.lite ? $('.media', from).getBoundingClientRect() : null;
  slug = s; lastFocus = from || document.activeElement;   // Safari does not focus a link when it is clicked
  modal.hidden = false; modal.scrollTop = 0; root.classList.add('locked'); E.st.modalOpen = true;
  behind.forEach(el => { el.inert = true; });   // keyboard and screen readers stay inside the pop-up
  document.title = `${p.name || p.title} · Dylan Chen`;
  const media = $('.media', modal);
  E.drop('modal'); E.flushAll();   // the page behind is finished at once, so its build never runs over the pop-up
  E.buildScope(modal, 'modal', a ? media : null);
  if (a) {
    from.classList.add('lent');
    const b = media.getBoundingClientRect();
    opening = media.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: 'none' }], { duration: 380, easing: EASE });
    modal.classList.remove('grow'); void modal.offsetWidth; modal.classList.add('grow');
  }
  $('.mclose').focus({ preventScroll: true, focusVisible: false });
}
function closeModal(instant) {
  if (modal.hidden || endClose) return;
  const tile = $(`.tile[data-slug="${slug}"]`, pages[tab]), media = $('.media', modal);
  E.drop('modal');
  let anim = null;
  const done = () => {
    endClose = null; if (anim) anim.cancel();
    modal.hidden = true; modal.classList.remove('closing', 'grow'); if (tile) tile.classList.remove('lent'); root.classList.remove('locked'); E.st.modalOpen = false; slug = null;
    behind.forEach(el => { el.inert = false; });
    document.title = `${TITLES[tab]} · Dylan Chen`;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    E.wake();
  };
  // the picture shrinks back into its tile, unless motion is off or the tile is not on this page
  if (instant || E.st.lite || !tile) return done();
  // closed while still growing: shrink from where the picture is now
  const now = getComputedStyle(media).transform; if (opening) opening.cancel();
  const a = $('.media', tile).getBoundingClientRect(), b = media.getBoundingClientRect();
  modal.classList.add('closing'); endClose = done;
  anim = media.animate([{ transform: now }, { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }], { duration: 260, easing: EASE, fill: 'forwards' });
  anim.onfinish = () => { if (endClose === done) done(); };
}

// Bring the page in line with the address bar.
function route(e) {
  if (!ready) return;
  const r = parse(), from = fromTile; fromTile = null;
  if (r.tab !== tab) { closeModal(true); if (endClose) endClose(); openTab(r.tab, !!e && !r.slug); }
  if (r.slug && (r.slug !== slug || endClose)) openModal(r.slug, from && from.dataset.slug === r.slug ? from : null);
  else if (!r.slug) closeModal();
}

// Close the pop-up. Normally the address changes and route() follows it; if the address already names the tab, close directly.
function leave() { const home = '#' + TABS[tab]; if (location.hash === home) closeModal(); else location.hash = home; }

document.addEventListener('click', e => {
  if (!ready) return;
  const row = e.target.closest('#p-work .rows .row'), pl = e.target.closest('.pls .row'), tile = e.target.closest('.tile');
  if (e.target.closest('.mclose')) leave();
  else if (tile) fromTile = tile;   // the link itself changes the address; remember which tile to grow from
  else if (row && row.dataset.k !== role) {
    role = fillWork(D, row.dataset.k, E.st.lite); E.drop('feature'); E.buildScope($('.wright'), 'feature');
    // on a phone the roles are one sideways row: keep the chosen one in view
    const list = row.parentElement;
    if (phone.matches && list.scrollWidth > list.clientWidth) list.scrollTo({ left: row.offsetLeft - (list.clientWidth - row.offsetWidth) / 2, behavior: E.st.lite ? 'auto' : 'smooth' });
  }
  else if (pl && +pl.dataset.pl !== playlist) { playlist = +pl.dataset.pl; fillTracks(D, playlist); E.drop('tracks'); E.buildScope($('.tracks'), 'tracks'); }
});

document.addEventListener('keydown', e => {
  if (!ready || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && !modal.hidden) leave();
  else if (modal.hidden && e.key >= '1' && e.key <= '6') location.hash = '#' + TABS[+e.key - 1];
});
window.addEventListener('hashchange', route);
window.addEventListener('resize', placeRail);

// The small canvases inside the open page (or pop-up) are drawn only while on screen. Charts that do not move are
// painted once, and again only when their size, the tab colour or the fonts change. The moving ones are passed 0 for time when motion is off.
const onScreen = cv => { if (!cv.offsetParent) return false; const r = cv.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
const stale = cv => { const k = `${cv.clientWidth}x${cv.clientHeight}|${ACC}|${fontsIn}`; if (cv._k === k) return false; cv._k = k; return true; };
function drawPageCanvases(t) {
  const scope = modal.hidden ? pages[tab] : modal; if (!scope) return;
  for (const cv of scope.querySelectorAll('canvas')) {
    if (!onScreen(cv)) continue;
    const k = cv.className;
    if (k === 'cloud') { if (D.andromeda) drawCloud(cv, t, D.andromeda); }
    else if (k === 'eq') drawEq(cv, t);
    else if (k === 'steps') drawSteps(cv, t, cv._m);
    else if (k === 'cases') drawCases(cv, t, cv._m);
    else if (!stale(cv)) continue;
    else if (k === 'ccg') drawGrid(cv, D.claude.weeks, 1400);
    else if (k === 'ghc') drawGrid(cv, D.github.weeks, 8);
    else if (k === 'hrs') drawHours(cv, D.claude.hours);
  }
}

async function boot() {
  // wait briefly for the fonts so text is measured and drawn once, in the right face
  const fonts = Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]);
  try { [D] = await Promise.all([loadData(), fonts]); }
  catch (err) { console.error(err); root.classList.remove('js'); return; }   // show the plain page rather than nothing
  document.fonts.ready.then(() => { fontsIn = true; placeRail(); E.wake(); });
  renderStatic(D, E.st.lite);
  E.captureText(document);
  role = D.work[0].key;
  window.__booted = true;

  let seen = false;
  try { seen = sessionStorage.getItem('intro') === '1'; sessionStorage.setItem('intro', '1'); } catch (_) { /* private mode */ }
  const first = parse();

  const playIntro = !seen && first.tab === 0 && !first.slug;
  E.start({
    canvas: $('#fx'), tabEls: tabs,
    playIntro,
    onIntroDone() {
      ['.name', '.pitch', '.links', '.dock'].forEach(q => $(q).classList.add('in'));
      ready = true;
      openTab(first.tab); root.classList.add('ready');
      E.pullGuides([['v', $('.hd'), 'l'], ['h', $('.pages'), 't']]);
      if (first.slug) openModal(first.slug);
    },
    onFrame: drawPageCanvases,
  });
}
boot();
