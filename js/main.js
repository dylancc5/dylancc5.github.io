// Boot, routing and interaction. Tabs live at #work, #projects, #academics, #build-log, #music, #photos;
// a project pop-up is #projects/<slug>, a photo pop-up is #photos/<id>, and #work/<key> opens Work on one role.
import * as E from './engine.js';
import { COLS, ACC, setAccent, drawCloud, drawSteps, drawCases, drawEq, drawGrid, drawHours } from './draw.js';
import { initAgent } from './agent.js';
import { loadData, renderStatic, fillWork, fillTracks, fillModal, fillPhoto, placeRail } from './render.js';

const TABS = ['work', 'projects', 'academics', 'build-log', 'music', 'photos'];
const TITLES = ['Work', 'Projects', 'Academics', 'Build log', 'Music', 'Photos'];
const $ = (q, el = document) => el.querySelector(q);
const $$ = q => [...document.querySelectorAll(q)];
const root = document.documentElement;
const phone = matchMedia('(max-width: 720px)');
const EASE = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
// the pop-up's picture moves on a critically damped spring: quick off the mark, a soft landing, no overshoot
const spring = Array.from({ length: 16 }, (_, i) => i === 15 ? 1 : +(1 - (1 + 7.4 * i / 15) * Math.exp(-7.4 * i / 15)).toFixed(4));
const SPRING = CSS.supports('transition-timing-function', 'linear(0, 1)') ? `linear(${spring.join(', ')})` : EASE;

const tabs = $$('.tab'), pages = TABS.map(t => $('#p-' + t)), modal = $('.modal'), behind = [$('.skip'), $('.top'), $('.stage')];
let D, tab = -1, role = null, playlist = 0, slug = null, ready = false, lastFocus = null;
let fromTile = null, endClose = null, opening = null, fontsIn = false, hotTrack = -1, viaTile = false;

tabs.forEach((t, i) => { t.firstElementChild.style.borderColor = COLS[i]; });

function parse() {
  const [t, s] = location.hash.replace(/^#/, '').split('/');
  const i = TABS.indexOf(t.toLowerCase());
  return { tab: i < 0 ? 0 : i, slug: (i === 1 || i === 5) && s ? s : null, role: i === 0 && s ? s : null };
}

function openTab(i, focus) {
  root.classList.toggle('back', i === 0 && tab > 0);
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
  const a = from && !E.st.lite && $('.media', from).offsetParent ? $('.media', from).getBoundingClientRect() : null;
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
    opening = media.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transform: 'none' }], { duration: 400, easing: SPRING });
    // a tile that shows one region of its picture: the picture pulls back to the whole as it grows
    if (from._focus) $('.mbody img', modal).animate([{ transform: `scale(${from._focus.scale})`, transformOrigin: from._focus.at }, { transform: 'none', transformOrigin: from._focus.at }], { duration: 400, easing: SPRING });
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
    modal.hidden = true; modal.classList.remove('closing', 'grow'); if (tile) tile.classList.remove('lent'); root.classList.remove('locked'); E.st.modalOpen = false; slug = null; viaTile = false;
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
  anim = media.animate([{ transform: now }, { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }], { duration: 300, easing: SPRING, fill: 'forwards' });
  if (tile._focus) $('.mbody img', modal).animate([{ transform: 'none', transformOrigin: tile._focus.at }, { transform: `scale(${tile._focus.scale})`, transformOrigin: tile._focus.at }], { duration: 300, easing: SPRING, fill: 'forwards' });
  anim.onfinish = () => { if (endClose === done) done(); };
}

// Inside the photo pop-up, step to the photo before or after. `from` is where the new picture slides in from (px), 0 for no slide.
function stepPhoto(dir, from = 0) {
  if (tab !== 5 || modal.hidden || endClose || !modal.classList.contains('photo')) return false;
  const next = D.photos[D.photos.findIndex(p => p.id === slug) + dir]; if (!next) return false;
  const tileOf = id => $(`.tile[data-slug="${id}"]`, pages[5]), was = tileOf(slug), tile = tileOf(next.id), media = $('.media', modal);
  if (opening) opening.cancel();
  if (was) was.classList.remove('lent');
  if (tile && !E.st.lite) tile.classList.add('lent');   // closing shrinks into the photo you ended on
  fillPhoto(D, next.id); slug = next.id; lastFocus = tile || lastFocus;
  history.replaceState(null, '', '#photos/' + next.id); document.title = `${next.title} · Dylan Chen`;
  E.drop('modal'); E.buildScope(modal, 'modal', media);
  if (from && !E.st.lite) media.animate([{ transform: `translateX(${from}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });
  return true;
}
// On touch, the picture follows a sideways drag; past 40% of its width, or with a flick, it gives way to the next photo.
let drag = null;
modal.addEventListener('pointerdown', e => { if (e.pointerType === 'touch' && !drag && modal.classList.contains('photo') && e.target.closest('.media')) drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, dx: 0, on: false }; });
modal.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y, media = $('.media', modal);
  if (!drag.on) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.2) return; drag.on = true; try { media.setPointerCapture(e.pointerId); } catch (_) { /* the pointer is already gone */ } }
  const i = D.photos.findIndex(p => p.id === slug);
  drag.end = !D.photos[i + (dx < 0 ? 1 : -1)]; drag.dx = drag.end ? dx * 0.2 : dx;   // nothing further that way: it resists
  media.style.transform = `translateX(${drag.dx}px)`;
});
const letGo = e => {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag, media = $('.media', modal), w = media.offsetWidth; drag = null;
  if (!d.on) return;
  media.style.transform = '';
  const go = e.type === 'pointerup' && !d.end && (Math.abs(d.dx) > w * 0.4 || Math.abs(d.dx) / Math.max(1, e.timeStamp - d.t) > 0.11);
  if (go && stepPhoto(d.dx < 0 ? 1 : -1, d.dx < 0 ? w * 0.5 : -w * 0.5)) return;
  if (!E.st.lite) media.animate([{ transform: `translateX(${d.dx}px)` }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
};
modal.addEventListener('pointerup', letGo); modal.addEventListener('pointercancel', letGo);

// Bring the page in line with the address bar.
function route(e) {
  if (!ready) return;
  const r = parse(), from = fromTile; fromTile = null;
  const asked = r.role && D.work.some(w => w.key === r.role) ? r.role : null;
  if (r.tab !== tab) { closeModal(true); if (endClose) endClose(); if (asked) role = asked; openTab(r.tab, !!e && !r.slug); }
  else if (asked && asked !== role) pickRole(asked);
  if (r.slug && (r.slug !== slug || endClose)) { viaTile = !!from && from.dataset.slug === r.slug; openModal(r.slug, viaTile ? from : null); }
  else if (!r.slug) closeModal();
}

// A button under one of the agent's answers: go to that part of the site, and outline what it was pointing at.
function goTo(t) {
  if (location.hash === t.hash) route(); else location.hash = t.hash;
  const kind = t.id.split(':')[0];
  requestAnimationFrame(() => E.flash(kind === 'role' ? $('.wright') : kind === 'tab' ? pages[tab] : $('.minner', modal)));
}

function pickRole(k) { role = fillWork(D, k, E.st.lite); E.drop('feature'); E.buildScope($('.wright'), 'feature'); }

// Close the pop-up. One opened from its tile goes back in history, so Back does not reopen it; otherwise the address changes
// and route() follows it, or, if the address already names the tab, it closes directly.
function leave() { const home = '#' + TABS[tab]; if (viaTile) history.back(); else if (location.hash === home) closeModal(); else location.hash = home; }

document.addEventListener('click', e => {
  if (!ready) return;
  const row = e.target.closest('#p-work .rows .row'), pl = e.target.closest('.pls .row'), tile = e.target.closest('.tile');
  if (e.target.closest('.mclose')) leave();
  else if (tile) fromTile = tile;   // the link itself changes the address; remember which tile to grow from
  else if (row && row.dataset.k !== role) {
    pickRole(row.dataset.k); history.replaceState(null, '', '#work/' + role);
    // on a phone the roles are one sideways row: keep the chosen one in view
    const list = row.parentElement;
    if (phone.matches && list.scrollWidth > list.clientWidth) list.scrollTo({ left: row.offsetLeft - (list.clientWidth - row.offsetWidth) / 2, behavior: E.st.lite ? 'auto' : 'smooth' });
  }
  else if (pl && +pl.dataset.pl !== playlist) { playlist = +pl.dataset.pl; hotTrack = -1; fillTracks(D, playlist); E.drop('tracks'); E.buildScope($('.tracks'), 'tracks'); }
});

document.addEventListener('keydown', e => {
  if (!ready || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'Escape' && !modal.hidden) leave();
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') stepPhoto(e.key === 'ArrowRight' ? 1 : -1);
});
// the track under the pointer (or the last one touched) lights its bar above the list
const trackList = $('.tracks'), point = e => { const r = e.target.closest('.tracks .row'), n = r ? [...trackList.children].indexOf(r) : -1; if (n !== hotTrack) { hotTrack = n; E.wake(); } };
trackList.addEventListener('pointerover', point); trackList.addEventListener('pointerdown', point);
trackList.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hotTrack = -1; E.wake(); } });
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
    else if (k === 'eq') drawEq(cv, t, (D.spotify.playlists[playlist] || {}).tracks, hotTrack);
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
  if (first.role && D.work.some(w => w.key === first.role)) role = first.role;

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
      initAgent({ behind, goTo });
    },
    onFrame: drawPageCanvases,
  });
}
boot();
