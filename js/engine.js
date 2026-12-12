// The agents: six dots that build the page. Each tab is one agent's home; the agent for the
// current tab waits in its dock ring and the other five share the work evenly.
import { ACC, CYAN, COLS, TAU, clamp, ease, lerp, trail, drawMark, markPoints, markEdge, MARK_EDGES } from './draw.js';

const PI = Math.PI;
const SPEED = 2.3;          // how fast tasks run
const TRAVEL = 3600;        // px per second between tasks
const UNSEEN = 4;           // work nobody is watching runs this much faster: same tasks, same order, no pause for an audience
const MONO = '12px "JetBrains Mono", ui-monospace, monospace';
const IDLE = 20;             // seconds without input before the canvas stops redrawing

export const st = {
  phase: 'idle',            // 'intro' | 'build' | 'idle' (before start)
  home: 0,
  modalOpen: false,
  lite: matchMedia('(prefers-reduced-motion: reduce)').matches,   // no agents: everything is built instantly
  W: 0, H: 0,
};

let cv, ctx, tabs = [], hooks = {};
const after = [];
let guides = [], flashes = [], guideAlpha = 0, introT = 0, markSize = 46;
let px = 0, py = 0, hasPtr = false, slowFrames = 0, frames = 0;
let running = false, lastInput = 0, lastFrame = 0, clock = 0;
// The mark is also the way in to the site's agent. `charge` rises while the pointer is on it; `asking` is true while the
// agent's dialog is open, where the mark sits top centre and shows what the agent is doing (0 idle, 1 thinking, 2 using a tool, 3 answering).
let charge = 0, chargeTo = 0, asking = false, doing = 0, compact = false, dartT = 0, markT = null, orbT = 0, mx = null, my = null;
const ENERGY = [0.22, 1, 1, 0.55];

const rect = el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };

/* ---------- what an agent can do ---------- */
const T = {
  // type text with a caret; the untyped part is kept in place, invisible, so nothing shifts
  type(el, text, cps = 44) {
    let on, off, last = -1, cp = null, cpScroll = 0;
    return {
      dur: Math.max(0.2, text.length / cps),
      start() { el.classList.add('in'); el.innerHTML = '<span class="on"></span><span class="off"></span>'; on = el.firstChild; off = el.lastChild; off.textContent = text; },
      tick(p) { const n = Math.round(p * text.length); if (n !== last) { last = n; on.textContent = text.slice(0, n); off.textContent = text.slice(n); cp = null; } },
      pos() {
        if (!on) { const r = rect(el); return [r.x, r.y + Math.min(r.h, 40) / 2, 20]; }
        if (!cp || cpScroll !== window.scrollY) {
          cpScroll = window.scrollY;
          const a = off.getClientRects();
          if (a.length) cp = [a[0].left, a[0].top + a[0].height / 2, a[0].height];
          else { const q = on.getClientRects(), r = q[q.length - 1]; cp = r ? [r.right, r.top + r.height / 2, r.height] : [0, 0, 0]; }
        }
        return cp;
      },
      end() { el.textContent = text; },
      mark(c) { const q = this.pos(); c.strokeStyle = CYAN; c.lineWidth = 1.5; c.beginPath(); c.moveTo(q[0] + 1, q[1] - q[2] * 0.4); c.lineTo(q[0] + 1, q[1] + q[2] * 0.4); c.stroke(); },
    };
  },
  // drag out a frame, with a size badge
  box(el, dur = 0.5) {
    return {
      dur, pos(p) { const r = rect(el), e = ease(p); return [r.x + r.w * e, r.y + r.h * e]; }, end() { el.classList.add('in'); },
      mark(c, p) {
        const r = rect(el), e = ease(p);
        c.strokeStyle = CYAN; c.lineWidth = 1; c.setLineDash([5, 4]); c.strokeRect(r.x + 0.5, r.y + 0.5, r.w * e, r.h * e); c.setLineDash([]);
        c.font = MONO; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillStyle = CYAN;
        c.fillText(`${Math.round(r.w * e)} × ${Math.round(r.h * e)}`, r.x + r.w * e + 8, r.y + r.h * e + 6);
      },
    };
  },
  // scan media in from the top
  scan(el, dur = 0.8) {
    return {
      dur, start() { el.classList.add('in'); el.style.clipPath = 'inset(0 0 100% 0)'; const v = el.querySelector('video'); if (v && !st.lite) v.play().catch(() => {}); },
      tick(p) { el.style.clipPath = `inset(0 0 ${(1 - p) * 100}% 0)`; },
      pos(p) { const r = rect(el); return [r.x + r.w * (0.5 - 0.5 * Math.cos(p * PI * 7)), r.y + r.h * p]; },
      end() { el.style.clipPath = ''; },
      mark(c, p) { const r = rect(el); c.strokeStyle = CYAN; c.shadowColor = CYAN; c.shadowBlur = 10; c.globalAlpha = 0.85; c.lineWidth = 1; c.beginPath(); c.moveTo(r.x, r.y + r.h * p); c.lineTo(r.x + r.w, r.y + r.h * p); c.stroke(); c.globalAlpha = 1; c.shadowBlur = 0; },
    };
  },
  pop(el, dur = 0.14) { return { dur, pos() { const r = rect(el); return [r.x + Math.min(r.w, 120) / 2, r.y + r.h / 2]; }, end() { el.classList.add('in'); if (el._onIn) el._onIn(); } }; },
  // rule a line along the top edge
  line(el, dur = 0.26) {
    return {
      dur, pos(p) { const r = rect(el); return [r.x + r.w * p, r.y]; }, end() { el.classList.add('ruled'); },
      mark(c, p) { const r = rect(el); c.strokeStyle = ACC; c.lineWidth = 1; c.beginPath(); c.moveTo(r.x, r.y + 0.5); c.lineTo(r.x + r.w * p, r.y + 0.5); c.stroke(); },
    };
  },
  // pull a layout guide across the viewport; guides fade once the build is done
  guide(axis, el, edge, dur = 0.4) {
    const g = { axis, p: 0, val() { const r = rect(el); return edge === 'l' ? r.x : edge === 'r' ? r.x + r.w : r.y; } };
    return { dur, start() { guides.push(g); }, tick(p) { g.p = p; }, pos(p) { const v = g.val(); return axis === 'v' ? [v, st.H * p] : [st.W * p, v]; } };
  },
  // run round a finished block's outline, in the checking agent's own colour
  verify(el) {
    const pt = (r, p) => { const d = p * 2 * (r.w + r.h); return d < r.h ? [r.x, r.y + d] : d < r.h + r.w ? [r.x + d - r.h, r.y + r.h] : d < 2 * r.h + r.w ? [r.x + r.w, r.y + r.h - (d - r.h - r.w)] : [r.x + r.w - (d - 2 * r.h - r.w), r.y]; };
    return {
      dur: 0.42, pos(p) { return pt(rect(el), p); },
      mark(c, p, col) { const r = rect(el); c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha = 0.85; c.beginPath(); c.moveTo(r.x, r.y); for (let k = 1; k <= 24 && k / 24 <= p; k++) { const q = pt(r, k / 24); c.lineTo(q[0], q[1]); } const q = pt(r, p); c.lineTo(q[0], q[1]); c.stroke(); c.globalAlpha = 1; },
      // a block checked while nobody was looking keeps its outline longer, so arriving just after still shows it was checked
      end() { if (!st.lite) flashes.push({ el, a: 1, col: this.col || CYAN, fade: seen(el) ? 2.2 : 0.67 }); },
    };
  },
};

/* ---------- scheduling: least-loaded assignment, idle agents take queued work ---------- */
export const AG = COLS.map(col => ({ col, x: 0, y: 0, q: [], cur: null, tr: [] }));
const workers = () => AG.filter((a, i) => i !== st.home);
const ready = tk => !tk.after || tk.after.every(x => x.done);
const load = a => a.q.reduce((s, k) => s + k.dur + 0.08, a.cur ? a.cur.dur * (1 - (a.cur.p || 0)) : 0);
// Is any of this element on screen? Guides and other whole-page tasks count as seen.
const seen = el => { if (el === document.body) return true; const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < st.H && r.width > 0; };
// Agents work where you are looking first: a ready task on screen is taken before one that is not, from any agent's queue.
function takeNext(a) {
  const want = t => ready(t) && seen(t.el);
  let k = a.q.findIndex(want);
  if (k >= 0) return a.q.splice(k, 1)[0];
  for (const o of workers()) if (o !== a && o.q.length > (o.cur ? 0 : 1) && (k = o.q.findIndex(want)) >= 0) return o.q.splice(k, 1)[0];
  k = a.q.findIndex(ready);
  if (k >= 0) return a.q.splice(k, 1)[0];
  let best = null;
  workers().forEach(o => { if (o !== a && o.q.length > (o.cur ? 0 : 1) && o.q.some(ready) && (!best || load(o) > load(best))) best = o; });
  if (!best) return null;
  for (k = best.q.length - 1; k >= 0; k--) if (ready(best.q[k])) return best.q.splice(k, 1)[0];
  return null;
}
function put(tk, el, after, group) {
  tk.after = after ? [].concat(after) : null; tk.group = group; tk.st = 0; tk.el = el;
  workers().reduce((m, x) => (load(x) < load(m) ? x : m)).q.push(tk);
  return tk;
}
function finish(tk) { if (tk.done) return; if (tk.st !== 1 && tk.start) tk.start(); if (tk.tick) tk.tick(1); if (tk.end) tk.end(); tk.done = true; }
const hold = (el, text) => { el.innerHTML = '<span class="off"></span>'; el.firstChild.textContent = text; };

export const busy = () => AG.some(a => a.cur || a.q.length);
// Drop unfinished tasks. With a group, only that group's; without, everything.
export function drop(group) { wake(); AG.forEach(a => { if (a.cur && (!group || a.cur.group === group)) a.cur = null; a.q = group ? a.q.filter(k => k.group !== group) : []; }); }
export function flushAll() {
  let n = 0;
  while (busy() && n++ < 4000) AG.forEach(a => { if (a.cur) { finish(a.cur); a.cur = null; } else { const k = a.q.findIndex(ready); if (k >= 0) finish(a.q.splice(k, 1)[0]); } });
}

// Remember the text of every typed element so it can be re-typed on each visit.
export function captureText(root) { root.querySelectorAll('[data-b="type"]').forEach(el => { if (el._t == null) el._t = el.textContent; }); }

// Queue build tasks for everything inside root, in document order, then a check of each [data-v] block.
export function buildScope(root, group = 'page', skip = null) {
  // whatever was still being built in here (or has left the page) is abandoned first, so two builds never overlap
  const old = k => k.el !== document.body && (root.contains(k.el) || !k.el.isConnected) && (k.done = true);
  AG.forEach(a => { if (a.cur && old(a.cur)) a.cur = null; a.q = a.q.filter(k => !old(k)); });
  const made = [];
  root.querySelectorAll('[data-b]').forEach(el => {
    const k = el.dataset.b; el.classList.remove('in', 'ruled');
    if (el.closest('[hidden]')) return;
    if (el === skip) { el.classList.add('in'); const mb = el.querySelector('.mbody'); if (mb) { mb.classList.add('in'); mb.style.clipPath = ''; const v = mb.querySelector('video'); if (v && !st.lite) v.play().catch(() => {}); } return; }
    if (k === 'type') { hold(el, el._t || ''); made.push(put(T.type(el, el._t || '', (el._t || '').length > 60 ? 120 : 42), el, null, group)); }
    else if (k === 'pop') made.push(put(T.pop(el), el, null, group));
    else if (k === 'line') made.push(put(T.line(el), el, null, group));
    else if (k === 'row') { const l = put(T.line(el), el, null, group); made.push(l, put(T.pop(el), el, l, group)); }
    else if (k === 'box') {
      const bx = put(T.box(el), el, null, group), mb = el.querySelector('.mbody'); made.push(bx);
      if (mb) {
        mb.classList.remove('in'); mb.style.clipPath = '';
        made.push(put(T.scan(mb), el, bx, group));
      }
    }
  });
  const blocks = [...root.querySelectorAll('[data-v]')].filter(b => !b.closest('[hidden]'));
  if (root.matches('[data-v]')) blocks.push(root);
  blocks.forEach(b => { const dep = made.filter(t => b.contains(t.el)); if (dep.length) put(T.verify(b), b, dep, group); });
  if (st.lite) flushAll();
  wake();
}

export function pullGuides(pairs) { guides = []; pairs.forEach(([axis, el, edge]) => put(T.guide(axis, el, edge), document.body, null, 'frame')); if (st.lite) flushAll(); }

/* ---------- positions ---------- */
const slot = i => { const r = rect(tabs[i].firstElementChild); return [r.x + r.w / 2, r.y + r.h / 2]; };
function markPos(dt = 0) {
  const big = st.W > 720, bar = big ? 104 : 92, k = st.lite || mx === null ? 1 : Math.min(1, dt * 9);
  const size = asking ? (compact ? (big ? 36 : 24) : (big ? 56 : 38)) : (big ? 44 : 27);
  markSize += (size - markSize) * (st.lite ? 1 : 0.2);
  const tx = asking ? st.W / 2 : st.W - (big ? Math.max(24, Math.min(40, st.W * 0.034)) : 12) - markSize, ty = asking ? (compact ? (big ? 92 : 62) : (big ? 154 : 104)) : bar / 2;
  if (mx === null) { mx = tx; my = ty; }
  mx += (tx - mx) * k; my += (ty - my) * k;
  return [mx, my];
}
// short bright flickers along the mark's edges while it is charged
function crackle(m, e) {
  const pv = markPoints(markT);
  ctx.strokeStyle = '#eaffff'; ctx.shadowColor = CYAN; ctx.shadowBlur = 10; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
  for (let k = 0; k < 2; k++) {
    if (Math.random() > e * 0.3) continue;
    const ed = markEdge(Math.floor(Math.random() * MARK_EDGES)), A = pv[ed[0]], B = pv[ed[1]], a = Math.random() * 0.6, b = a + 0.2 + Math.random() * 0.2;
    ctx.globalAlpha = 0.5 + 0.4 * Math.random();
    ctx.beginPath(); ctx.moveTo(m[0] + lerp(A[0], B[0], a) * markSize, m[1] + lerp(A[1], B[1], a) * markSize); ctx.lineTo(m[0] + lerp(A[0], B[0], b) * markSize, m[1] + lerp(A[1], B[1], b) * markSize); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.shadowBlur = 0;
}

/* ---------- intro: the agents fly in and draw the mark, which then settles top-right ---------- */
function intro(dt, t) {
  introT += dt;
  const it = introT, slots = Math.ceil(MARK_EDGES / 6);
  const cx = st.W / 2, cy = Math.min(st.H * 0.42, 300), S0 = 64, [mx, my] = markPos();
  const e2 = ease((it - 1.12) / 0.4), ox = lerp(cx, mx, e2), oy = lerp(cy, my, e2), s = lerp(S0, markSize, e2);
  const dp = (it - 0.4) / 0.6;
  const prog = Array.from({ length: MARK_EDGES }, (_, j) => clamp(dp * slots - Math.floor(j / 6)));
  if (dp > 0) drawMark(ctx, ox, oy, s, prog, clamp((it - 0.85) / 0.25), t, lerp(1, 0.4, e2));
  const pv = markPoints(t);
  AG.forEach((a, i) => {
    const k = Math.min(slots - 1, Math.max(0, Math.floor(dp * slots))), j = k * 6 + i;
    if (it < 0.4) { const r = lerp(Math.max(st.W, st.H) * 0.5, S0, ease(it / 0.4)), ang = -(it * 6.5) + i * TAU / 6 + PI / 8; a.x = cx + r * Math.cos(ang); a.y = cy + r * Math.sin(ang); }
    else if (dp < 1 && j < MARK_EDGES) { const ed = markEdge(j), A = pv[ed[0]], B = pv[ed[1]], p = prog[j]; a.x = ox + lerp(A[0], B[0], p) * s; a.y = oy + lerp(A[1], B[1], p) * s; }
    else { const ang = -(it * 4) + i * TAU / 6, r = s * 1.35, f = Math.min(1, dt * 12); a.x += (ox + r * Math.cos(ang) - a.x) * f; a.y += (oy + r * Math.sin(ang) - a.y) * f; }
  });
  return it > 1.55;
}

/* ---------- the frame ---------- */
function frame(t, dt, raw) {
  ctx.globalAlpha = 1; ctx.shadowBlur = 0; ctx.clearRect(0, 0, st.W, st.H);
  if (st.phase === 'intro') {
    if (intro(dt, t)) { st.phase = 'build'; if (hooks.onIntroDone) hooks.onIntroDone(); }
  } else if (st.phase === 'build') {
    // Each frame writes to the page, then reads positions, then writes again, so the browser lays the page out once per frame
    // rather than once per agent. First the writes: every task in progress moves on and updates its element.
    AG.forEach((a, i) => { const tk = a.cur; if (i !== st.home && tk && tk.st === 1) { tk.p = Math.min(1, tk.p + dt * SPEED * (tk.w === false ? UNSEEN : 1) / tk.dur); if (tk.tick) tk.tick(tk.p); } });
    guideAlpha += ((busy() ? 0.16 : 0) - guideAlpha) * Math.min(1, dt * 4);
    if (guideAlpha > 0.004 && !st.modalOpen) guides.forEach(g => { const v = g.val(); ctx.strokeStyle = CYAN; ctx.globalAlpha = guideAlpha; ctx.lineWidth = 1; ctx.beginPath(); if (g.axis === 'v') { ctx.moveTo(v + 0.5, 0); ctx.lineTo(v + 0.5, st.H * g.p); } else { ctx.moveTo(0, v + 0.5); ctx.lineTo(st.W * g.p, v + 0.5); } ctx.stroke(); });
    flashes = flashes.filter(f => { f.a -= dt * f.fade; if (f.a <= 0 || !f.el.offsetParent) return false; const r = rect(f.el); ctx.globalAlpha = f.a * 0.6; ctx.strokeStyle = f.col; ctx.lineWidth = 1; ctx.strokeRect(r.x - 4.5, r.y - 4.5, r.w + 9, r.h + 9); return true; });
    ctx.globalAlpha = 1;
    charge += (chargeTo - charge) * Math.min(1, dt * 8);
    const energy = st.lite ? 0 : Math.max(charge, asking ? ENERGY[doing] : 0);
    if (markT === null) markT = t;
    markT += dt * (1 + 1.5 * energy); orbT += dt * (0.9 + 0.9 * energy); dartT = Math.max(0, dartT - dt / 0.6);
    const m = markPos(dt);
    if (!st.modalOpen) { drawMark(ctx, m[0], m[1], markSize, 1, 1, st.lite ? 0 : markT, 0.4 + 0.45 * energy); if (energy > 0.05) crackle(m, energy); }
    let n = 0;
    AG.forEach((a, i) => {
      if (i === st.home) { const s = slot(i), k = st.lite ? 1 : Math.min(1, dt * 7); a.x += (s[0] - a.x) * k; a.y += (s[1] - a.y) * k; return; }
      const idx = n++;
      if (!a.cur) a.cur = takeNext(a);
      const tk = a.cur;
      if (tk && ready(tk)) {
        const watched = tk.w = seen(tk.el);
        if (tk.st === 0) {
          const p = tk.pos(0), d = Math.hypot(p[0] - a.x, p[1] - a.y), step = TRAVEL * dt * (watched ? 1 : UNSEEN);
          if (d <= step) { a.x = p[0]; a.y = p[1]; tk.st = 1; tk.p = 0; if (tk.start) after.push(() => tk.start()); } else { a.x += (p[0] - a.x) / d * step; a.y += (p[1] - a.y) / d * step; }
        } else {
          const p = tk.pos(tk.p); a.x = p[0]; a.y = p[1]; tk.col = a.col;
          if (tk.mark) tk.mark(ctx, tk.p, a.col);
          if (tk.p >= 1) { if (tk.end) after.push(() => tk.end()); tk.done = true; a.cur = null; }
        }
      } else {
        // nothing to do: circle the cursor (counterclockwise), or drift slowly
        if ((chargeTo || asking) && energy > 0.05 && !tk && !st.modalOpen) {
          // charged: the free agents circle the mark on three tilted paths, like an atom
          const ring = idx % 3, tilt = 0.4 + ring * PI / 3, ang = orbT * (ring === 1 ? -1.25 : 1) + idx * TAU / 5, R = markSize * (1.75 + 0.22 * ring) * (idx === 0 ? 1 + 1.5 * Math.sin(PI * dartT) : 1);
          const ex = R * Math.cos(ang), ey = R * 0.36 * Math.sin(ang), k = Math.min(1, dt * (5 + 9 * energy));
          a.x += (m[0] + ex * Math.cos(tilt) - ey * Math.sin(tilt) - a.x) * k; a.y += (m[1] + ex * Math.sin(tilt) + ey * Math.cos(tilt) - a.y) * k;
          return;
        }
        const orbit = hasPtr && !tk, ang = -t * 2.2 + idx * TAU / 5;
        const hx = orbit ? px + 24 * Math.cos(ang) : st.W * (0.5 + 0.4 * Math.sin(t * 0.21 + idx * 1.7));
        const hy = orbit ? py + 24 * Math.sin(ang) : st.H * (0.52 + 0.34 * Math.sin(t * 0.29 + idx * 2.3));
        const k = Math.min(1, dt * (orbit ? 18 : 1.1)); a.x += (hx - a.x) * k; a.y += (hy - a.y) * k;
      }
    });
  }
  AG.forEach((a, i) => {
    a.tr.push([a.x, a.y]); if (a.tr.length > 14) a.tr.shift();
    const isHome = st.phase === 'build' && i === st.home;
    if (isHome && (st.modalOpen || asking)) return;
    if (st.lite && !isHome) return;
    if (!st.lite) trail(ctx, a.tr, a.col, 2.2);
    if (isHome) { ctx.fillStyle = a.col; ctx.shadowColor = a.col; ctx.shadowBlur = st.lite ? 12 : 14 + 4 * Math.sin(t * 2); ctx.beginPath(); ctx.arc(a.x, a.y, 4.2, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; }
  });
  if (hooks.onFrame) hooks.onFrame(st.lite ? 0 : t);
  // the reads are done: now the tasks that started or finished this frame change the page
  after.forEach(f => f()); after.length = 0;

  // if this device cannot keep up, stop animating and just show the finished pages
  if (!st.lite && st.phase === 'build' && frames < 240) {
    // count genuinely slow frames only; very long gaps are the browser throttling a covered or background window
    if (raw < 0.25) { frames++; if (raw > 0.045) slowFrames++; }
    if (frames === 240 && slowFrames > 150) { st.lite = true; flushAll(); }
  }
}

function fit() {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  // measure the canvas's own box (it excludes the scrollbar) so drawing lines up with the page
  const W = cv.clientWidth || window.innerWidth, H = cv.clientHeight || window.innerHeight;
  if (W === st.W && H === st.H && cv.width === Math.round(W * d)) return;
  st.W = W; st.H = H;
  cv.width = Math.round(W * d); cv.height = Math.round(H * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  wake();
}

export function setHome(i) { st.home = i; }
export function setCharge(on) { chargeTo = on ? 1 : 0; wake(); }
export function setAsking(on) { asking = on; doing = 0; wake(); }
export function setDoing(n) { doing = n; wake(); }
export function setCompact(on) { compact = on; wake(); }
export function dart() { if (!dartT) dartT = 1; wake(); }
// Outline a block the way the checker does, once whatever is being built has finished.
export function flash(el) { const go = () => { if (busy()) return setTimeout(go, 120); if (!st.lite && el.offsetParent) { flashes.push({ el, a: 1.6, col: CYAN, fade: 0.9 }); wake(); } }; setTimeout(go, 120); }

export function start({ canvas, tabEls, playIntro, onIntroDone, onFrame }) {
  cv = canvas; ctx = cv.getContext('2d'); tabs = tabEls; hooks = { onIntroDone, onFrame };
  // the canvas's box also changes with no window resize: a short page loses its scrollbar and the box widens,
  // which would stretch everything drawn until the next resize
  fit(); new ResizeObserver(fit).observe(cv);
  window.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; px = e.clientX; py = e.clientY; hasPtr = true; });
  document.documentElement.addEventListener('pointerleave', () => { hasPtr = false; });
  window.addEventListener('blur', () => { hasPtr = false; });
  AG.forEach(a => { a.x = st.W / 2; a.y = -40; });
  if (playIntro && !st.lite) st.phase = 'intro';
  else { st.phase = 'build'; AG.forEach((a, i) => { const s = slot(i); a.x = s[0]; a.y = s[1]; a.tr = []; }); onIntroDone(); }
  ['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'focus'].forEach(k => window.addEventListener(k, wake, { passive: true }));
  window.addEventListener('scroll', wake, { passive: true }); window.addEventListener('resize', wake);
  document.addEventListener('visibilitychange', wake);
  wake();
}

// One frame, then another for as long as something is happening. With nothing to build and no input for IDLE seconds
// (straight away when motion is off) the loop stops; any input starts it again. Time is counted in drawn frames, so
// the mark does not jump when the loop resumes.
function loop(now) {
  const raw = (now - lastFrame) / 1000; lastFrame = now;
  if (!document.hidden) { const dt = Math.min(0.05, raw); clock += dt; frame(clock, dt, raw); }
  const quiet = (now - lastInput) / 1000;
  if (st.phase === 'intro' || busy() || flashes.length || asking || chargeTo || quiet < (st.lite ? 0.5 : IDLE)) requestAnimationFrame(loop);
  else running = false;
}
export function wake() {
  lastInput = performance.now();
  if (running || !cv) return;
  running = true; lastFrame = lastInput; requestAnimationFrame(loop);
}
