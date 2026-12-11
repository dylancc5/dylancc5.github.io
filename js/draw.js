// Canvas drawing: agent trails, the dodecahedron mark, and the small live canvases. Text in a canvas is never under 12px.

export const GOLD = '#ffab2e';
export const CYAN = '#22e0ff';
// The six agents, one per tab, sampled along one gradient from gold to cyan.
export const COLS = ['#ffab2e', '#ff8456', '#ff5f7a', '#d96fc0', '#b87bff', CYAN];
// The open tab's colour: numbers, frames and the small canvases take it.
export let ACC = GOLD;
export const setAccent = c => { ACC = c; };
export const TAU = Math.PI * 2;
const PI = Math.PI;
const MONO = '"JetBrains Mono", ui-monospace, monospace';
const NAME = '"Red Hat Display", "Space Grotesk", Arial, sans-serif';

export const clamp = v => Math.max(0, Math.min(1, v));
export const ease = p => 1 - Math.pow(1 - clamp(p), 3);
export const lerp = (a, b, f) => a + (b - a) * f;

// A moving head with a short fading tail. Nothing is left behind once it passes.
export function trail(c, pts, col, lw) {
  const n = pts.length;
  if (n < 2) return;
  c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 12; c.lineCap = 'round'; c.lineJoin = 'round';
  const bands = 7, step = Math.ceil(n / bands);
  for (let b = 0; b < bands; b++) {
    const i0 = b * step, i1 = Math.min(n - 1, i0 + step);
    if (i0 >= n - 1) break;
    const f = (b + 1) / bands;
    c.globalAlpha = f * f; c.lineWidth = lw * (0.35 + 0.65 * f);
    c.beginPath(); c.moveTo(pts[i0][0], pts[i0][1]);
    for (let i = i0 + 1; i <= i1; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.stroke();
  }
  c.globalAlpha = 1; c.fillStyle = col; c.shadowBlur = 16;
  c.beginPath(); c.arc(pts[n - 1][0], pts[n - 1][1], lw * 1.1, 0, TAU); c.fill();
  c.shadowBlur = 0;
}

/* ---------- the mark: a turning dodecahedron with projected initials ---------- */
const DODECA = (() => {
  const f = (1 + Math.sqrt(5)) / 2, s = 1 / Math.sqrt(3), v = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    for (const c of [-1, 1]) v.push([a * s, b * s, c * s]);
    v.push([0, a * s / f, b * s * f], [a * s / f, b * s * f, 0], [a * s * f, 0, b * s / f]);
  }
  const e = [], d = 2 * s / f;
  for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
    if (Math.abs(Math.hypot(v[i][0] - v[j][0], v[i][1] - v[j][1], v[i][2] - v[j][2]) - d) < 0.02) e.push([i, j]);
  }
  return { v, e };
})();
export const MARK_EDGES = DODECA.e.length;

// Rotated, tilted points of the mark at time t: [x, y, depth] in unit size.
export function markPoints(t) {
  const a = t * 0.7, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(0.42), sb = Math.sin(0.42);
  return DODECA.v.map(p => { const x1 = p[0] * ca + p[2] * sa, z1 = -p[0] * sa + p[2] * ca; return [x1, p[1] * cb - z1 * sb, p[1] * sb + z1 * cb]; });
}
export const markEdge = j => DODECA.e[j];

function initials(c, x, y, size, t, a) {
  const yy = y + Math.sin(t * 1.3) * size * 0.05, pulse = 0.88 + 0.12 * Math.sin(t * 2.1);
  c.save();
  c.font = `800 ${size}px ${NAME}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  // the projector: a small emitter with a cone of light rising to the letters
  const by = y + size * 1.5, g = c.createLinearGradient(0, by, 0, yy - size * 0.4);
  g.addColorStop(0, 'rgba(34,224,255,0.34)'); g.addColorStop(1, 'rgba(34,224,255,0)');
  c.globalAlpha = a; c.fillStyle = g;
  c.beginPath(); c.moveTo(x - size * 0.12, by); c.lineTo(x + size * 0.12, by); c.lineTo(x + size * 0.95, yy - size * 0.4); c.lineTo(x - size * 0.95, yy - size * 0.4); c.closePath(); c.fill();
  c.strokeStyle = CYAN; c.lineWidth = Math.max(1, size * 0.06);
  c.beginPath(); c.moveTo(x - size * 0.22, by); c.lineTo(x + size * 0.22, by); c.stroke();
  c.shadowColor = CYAN; c.shadowBlur = size * 0.45;
  c.globalAlpha = 0.14 * a; c.fillStyle = CYAN; c.fillText('DC', x, yy);
  c.globalAlpha = a * pulse; c.lineWidth = Math.max(1, size * 0.055); c.strokeText('DC', x, yy);
  c.restore();
}

// prog: one number for every edge, or a list with one value per edge (used while agents draw it).
export function drawMark(c, x, y, s, prog, lettersAlpha, t, strokeAlpha = 0.4) {
  const pv = markPoints(t);
  c.strokeStyle = GOLD; c.shadowColor = GOLD; c.shadowBlur = s * 0.3 * strokeAlpha; c.lineWidth = Math.max(1, s * 0.04); c.lineCap = 'round';
  DODECA.e.forEach((ed, j) => {
    const p = typeof prog === 'number' ? prog : prog[j];
    if (p <= 0) return;
    const A = pv[ed[0]], B = pv[ed[1]];
    c.globalAlpha = strokeAlpha * ((A[2] + B[2]) / 2 > 0.05 ? 0.35 : 1);
    c.beginPath(); c.moveTo(x + A[0] * s, y + A[1] * s); c.lineTo(x + lerp(A[0], B[0], p) * s, y + lerp(A[1], B[1], p) * s); c.stroke();
  });
  c.globalAlpha = 1; c.shadowBlur = 0;
  if (lettersAlpha > 0) initials(c, x, y, s * 0.5, t, lettersAlpha);
}

/* ---------- small canvases inside the page ---------- */
export function sizeCanvas(cv) {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
  if (!w || !h) return null;
  if (cv.width !== Math.round(w * d) || cv.height !== Math.round(h * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
  const c = cv.getContext('2d');
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
  return [c, w, h];
}

// UCSF: cross-validated AUC as each block of data is added, drawn as one line. It jumps once, then runs flat: the
// flat stretch is the finding. m = { title, note, min, max, ticks, rows: [[label, mean, lo, hi, 'hi' | 'lo' | '']] }.
// 'hi' is the step that carried the signal, 'lo' the steps that added nothing. Whiskers are the repeat-to-repeat range.
export function drawSteps(cv, t, m) {
  const g = sizeCanvas(cv); if (!g || !m) return;
  const [c, w, h] = g, n = m.rows.length, small = w < 300;
  const padL = small ? 14 : 46, padR = small ? 14 : 30, top = small ? 30 : 40, foot = small ? 12 : 46;
  const x0 = padL + 14, x1 = w - padR - 8, X = i => x0 + (x1 - x0) * i / (n - 1);
  const Y = v => top + (h - top - foot) * (1 - (v - m.min) / (m.max - m.min));
  const DIM = 'rgb(154,151,147)', FAINT = 'rgb(122,124,130)', RULE = 'rgb(42,44,49)';
  c.font = '12px ' + MONO; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = DIM; c.fillText(m.title, 14, 12);
  if (m.note && w >= 470) { c.textAlign = 'right'; c.fillStyle = FAINT; c.fillText(m.note, w - 14, 12); }
  c.lineWidth = 1; c.strokeStyle = RULE; c.textBaseline = 'middle'; c.textAlign = 'right';
  for (const tk of m.ticks) { const y = Math.round(Y(tk)) + 0.5; c.beginPath(); c.moveTo(padL, y); c.lineTo(w - padR + 12, y); c.stroke(); if (!small) { c.fillStyle = FAINT; c.fillText(tk.toFixed(1), padL - 8, y); } }
  // how far the line has been drawn: 4.4 s to cross, then it rests. With motion off it is shown finished.
  const u = t ? clamp((t % 8.5) / 4.4) : 1, at = u * (n - 1), k = Math.min(n - 2, Math.floor(at)), f = at - k;
  const P = i => [X(i), Y(m.rows[i][1])], head = u >= 1 ? P(n - 1) : [lerp(P(k)[0], P(k + 1)[0], f), lerp(P(k)[1], P(k + 1)[1], f)];
  // the level reached at the jump, carried across: later points that sit on it added nothing
  const jump = m.rows.findIndex(r => r[4] === 'hi');
  if (jump >= 0 && at >= jump) { c.strokeStyle = FAINT; c.setLineDash([3, 5]); c.beginPath(); c.moveTo(X(jump), Math.round(Y(m.rows[jump][1])) + 0.5); c.lineTo(Math.max(X(jump), head[0]), Math.round(Y(m.rows[jump][1])) + 0.5); c.stroke(); c.setLineDash([]); }
  c.strokeStyle = ACC; c.lineWidth = 1.8; c.lineJoin = 'round'; c.shadowColor = ACC; c.shadowBlur = 10; c.beginPath(); c.moveTo(...P(0));
  for (let i = 1; i <= k; i++) c.lineTo(...P(i));
  c.lineTo(head[0], head[1]); c.stroke(); c.shadowBlur = 0;
  if (u < 1) { const pts = []; for (let j = 9; j >= 0; j--) { const v = at - j * 0.045; if (v >= 0) { const q = Math.min(n - 2, Math.floor(v)), e = v - q; pts.push([lerp(P(q)[0], P(q + 1)[0], e), lerp(P(q)[1], P(q + 1)[1], e)]); } } trail(c, pts, CYAN, 2); }
  m.rows.forEach(([label, v, lo, hi, kind], i) => {
    const x = X(i), y = Y(v), on = at >= i - 0.02, col = kind === 'hi' ? ACC : kind === 'lo' ? FAINT : 'rgb(207,204,199)';
    if (!small) {   // labels sit on two lines, alternating, so six of them fit a narrow frame
      c.font = '12px ' + MONO; c.textBaseline = 'alphabetic'; c.textAlign = 'center'; c.fillStyle = on && kind === 'hi' ? 'rgb(243,241,238)' : DIM;
      const tw = c.measureText(label).width; c.fillText(label, clamp((x - tw / 2 - 6) / (w - tw - 12)) * (w - tw - 12) + tw / 2 + 6, h - (i % 2 ? 8 : 24));
      c.strokeStyle = RULE; c.lineWidth = 1; c.beginPath(); c.moveTo(Math.round(x) + 0.5, h - foot + 4); c.lineTo(Math.round(x) + 0.5, h - (i % 2 ? 21 : 37)); c.stroke();
    }
    if (!on) return;
    c.strokeStyle = col; c.lineWidth = 1; c.globalAlpha = 0.8; c.beginPath(); c.moveTo(x, Y(hi)); c.lineTo(x, Y(lo)); c.moveTo(x - 3, Y(hi)); c.lineTo(x + 3, Y(hi)); c.moveTo(x - 3, Y(lo)); c.lineTo(x + 3, Y(lo)); c.stroke(); c.globalAlpha = 1;
    c.beginPath(); c.arc(x, y, kind === 'hi' ? 4.5 : 3.5, 0, TAU);
    if (kind === 'lo') { c.fillStyle = 'rgb(10,12,15)'; c.fill(); c.strokeStyle = DIM; c.lineWidth = 1.4; c.stroke(); }
    else { c.fillStyle = col; c.shadowColor = col; c.shadowBlur = kind === 'hi' ? 12 : 0; c.fill(); c.shadowBlur = 0; }
    c.font = (kind === 'hi' ? '700 13px ' : '12px ') + MONO; c.textAlign = 'center'; c.textBaseline = 'bottom'; c.fillStyle = kind === 'hi' ? ACC : kind === 'lo' ? DIM : 'rgb(207,204,199)';
    c.fillText(v.toFixed(small ? 2 : 3), clamp((x - 24) / (w - 48)) * (w - 48) + 24, Y(hi) - 6);
  });
}

// Specialization: every test case as one column, the base model's answer above and the tuned model's below.
// A filled dot is the exact right code. m = { title, note, base: '1100…', tuned: '1110…' }, columns already grouped:
// right both times, gained by tuning, lost by tuning, wrong both times. Losses are shown, not hidden.
export function drawCases(cv, t, m) {
  const g = sizeCanvas(cv); if (!g || !m) return;
  const [c, w, h] = g, n = m.base.length, small = w < 300, pad = 14, labW = small ? 0 : 96, cntW = small ? 0 : 50;
  const x0 = pad + labW, x1 = w - pad - cntW, pitch = (x1 - x0) / n, r = Math.max(2, Math.min(8, pitch * 0.34)), X = i => x0 + pitch * (i + 0.5);
  const yA = Math.round(h * (small ? 0.44 : 0.4)), yB = Math.round(h * (small ? 0.7 : 0.62));
  const DIM = 'rgb(154,151,147)', FAINT = 'rgb(122,124,130)', OFF = 'rgb(74,77,84)';
  const B = i => m.base[i] === '1', T = i => m.tuned[i] === '1';
  const u = t ? clamp((t % 8.5) / 3.8) : 1, pos = u * n;   // the tuned model's answers arrive left to right
  c.font = '12px ' + MONO; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = DIM; c.fillText(m.title, pad, 12);
  if (m.note && w >= 440) { c.textAlign = 'right'; c.fillStyle = FAINT; c.fillText(m.note, w - pad, 12); }
  let right = 0;
  for (let i = 0; i < n; i++) {
    const x = X(i), seen = i < pos;
    if (seen && B(i) !== T(i)) { c.strokeStyle = T(i) ? ACC : OFF; c.globalAlpha = T(i) ? 0.55 : 1; c.lineWidth = 1; c.beginPath(); c.moveTo(x, yA + r + 2); c.lineTo(x, yB - r - 2); c.stroke(); c.globalAlpha = 1; }
    c.beginPath(); c.arc(x, yA, r, 0, TAU);
    if (B(i)) { c.fillStyle = 'rgb(207,204,199)'; c.fill(); } else { c.strokeStyle = OFF; c.lineWidth = 1.2; c.stroke(); }
    c.beginPath(); c.arc(x, yB, seen ? r : r * 0.4, 0, TAU);
    if (!seen) { c.fillStyle = OFF; c.fill(); }
    else if (T(i)) { right++; c.fillStyle = ACC; c.shadowColor = ACC; c.shadowBlur = 10; c.fill(); c.shadowBlur = 0; }
    else { c.strokeStyle = OFF; c.lineWidth = 1.2; c.stroke(); }
  }
  if (u < 1) { const pts = []; for (let j = 8; j >= 0; j--) { const v = pos - j * 0.5; if (v >= 0) pts.push([x0 + pitch * v, yB]); } trail(c, pts, CYAN, 2); }
  if (small) return;
  c.font = '12px ' + MONO; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillStyle = DIM; c.fillText('base model', pad, yA); c.fillStyle = 'rgb(243,241,238)'; c.fillText('after tuning', pad, yB);
  c.textAlign = 'right'; c.fillStyle = DIM; c.fillText([...m.base].filter(v => v === '1').length + '/' + n, w - pad, yA);
  c.font = '700 13px ' + MONO; c.fillStyle = ACC; c.fillText(right + '/' + n, w - pad, yB);
  // name each group of columns under the rows, on two alternating lines so neighbours never collide
  const wide = w >= 480, names = wide ? { '11': 'right both times', '01': 'gained', '10': 'lost', '00': 'wrong both times' } : { '11': 'kept', '01': 'gained', '10': 'lost', '00': 'missed' };
  c.font = '12px ' + MONO; c.textAlign = 'center'; c.textBaseline = 'top';
  for (let i = 0, gi = 0; i < n; gi++) {
    let j = i; const key = m.base[i] + m.tuned[i]; while (j < n && m.base[j] + m.tuned[j] === key) j++;
    if (j <= pos || u >= 1) {
      const a = X(i) - r, b = X(j - 1) + r, text = (j - i) + ' ' + names[key], tw = c.measureText(text).width, y = yB + r + 9;
      const mid = Math.max(x0 + tw / 2, Math.min(x1 - tw / 2, (a + b) / 2));
      c.strokeStyle = key === '01' ? ACC : OFF; c.lineWidth = 1; c.beginPath(); c.moveTo(a, y + 0.5); c.lineTo(b, y + 0.5); c.stroke();
      c.fillStyle = key === '01' ? ACC : DIM; c.fillText(text, mid, y + (gi % 2 ? 23 : 6));
    }
    i = j;
  }
}

// NASA: failed supercomputer jobs as a turning 3D point cloud, one colour per failure cluster along the agents' gradient.
// Cheap to draw: each cluster's glowing dot is painted once to a small sprite and stamped per point (no per-point
// shadow blur), the canvas is kept at 1x, and the scene is redrawn about 24 times a second.
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const along = f => { const p = clamp(f) * (COLS.length - 1), i = Math.min(COLS.length - 2, Math.floor(p)), a = hex(COLS[i]), b = hex(COLS[i + 1]); return a.map((v, k) => Math.round(lerp(v, b[k], p - i))).join(','); };
const SPR = 32;
function sprite(rgb) {
  const s = document.createElement('canvas'); s.width = s.height = SPR;
  const x = s.getContext('2d'), g = x.createRadialGradient(SPR / 2, SPR / 2, 0, SPR / 2, SPR / 2, SPR / 2);
  g.addColorStop(0, 'rgba(' + rgb + ',1)'); g.addColorStop(0.2, 'rgba(' + rgb + ',0.95)'); g.addColorStop(0.36, 'rgba(' + rgb + ',0.28)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
  x.fillStyle = g; x.fillRect(0, 0, SPR, SPR);
  return s;
}
export function drawCloud(cv, t, d) {
  if (!d) return;
  const now = performance.now();
  if (cv._at && t && now - cv._at < 40) return;   // about 24 frames a second is plenty for a slow turn
  cv._at = now;
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h);
  if (!d.spr) { d.spr = Array.from({ length: d.clusters }, (_, i) => sprite(along(i / (d.clusters - 1)))); d.noise = sprite('154,151,147'); }
  const a = 0.7 + t * 0.32, b = 0.36, S = Math.min(w * 0.26, h * 0.5), cx = w / 2, cy = h * 0.53;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const P = (x, y, z) => { const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb, k = 4.2 / (4.2 + z2); return [cx + x1 * S * 1.35 * k, cy + y1 * S * 0.9 * k, z2, k]; };
  const line = (p, q) => { const A = P(...p), B = P(...q); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); };
  // the floor grid, then the frame of the space: one path each
  c.strokeStyle = ACC; c.lineWidth = 1;
  c.globalAlpha = 0.13; c.beginPath();
  for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; line([u, 1, -1], [u, 1, 1]); line([-1, 1, u], [1, 1, u]); }
  c.stroke();
  c.globalAlpha = 0.22; c.beginPath();
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) line([x, -1, z], [x, 1, z]);
  line([-1, -1, -1], [1, -1, -1]); line([1, -1, -1], [1, -1, 1]); line([1, -1, 1], [-1, -1, 1]); line([-1, -1, 1], [-1, -1, -1]);
  c.stroke();
  // every point drops a faint line to the floor so depth reads: all of them in one path
  const pts = d.points.map(p => { const q = P(p[0], -p[2] * 0.9, p[1]), f = P(p[0], 1, p[1]); return [q[0], q[1], q[2], q[3], p[3], f[0], f[1]]; }).sort((m, n) => n[2] - m[2]);
  c.globalAlpha = 0.07; c.beginPath();
  for (const q of pts) { c.moveTo(q[0], q[1]); c.lineTo(q[5], q[6]); }
  c.stroke();
  // the points themselves, far ones first
  const r0 = Math.max(1.6, w / 300) * 5;
  for (const q of pts) {
    const near = clamp(0.5 - q[2] * 0.42), r = r0 * q[3] * (q[4] < 0 ? 0.6 : 1);
    c.globalAlpha = q[4] < 0 ? 0.35 : 0.5 + 0.5 * near;
    c.drawImage(q[4] < 0 ? d.noise : d.spr[q[4]], q[0] - r, q[1] - r, r * 2, r * 2);
  }
  c.globalAlpha = 1;
  if (w < 420) return;
  c.font = '12px ' + MONO; c.fillStyle = 'rgb(154,151,147)'; c.textBaseline = 'top'; c.textAlign = 'left';
  c.fillText(d.points.length + ' failed jobs · ' + d.clusters + ' clusters · t-SNE of log embeddings', 12, 12);
}

// Music: an equaliser. Decorative; it does not read real audio.
// The open playlist as bars: one per track, as tall as the track is long, breathing slightly. The track under the
// pointer is lit. A long playlist shares bars between neighbouring tracks so no bar gets thinner than 3px.
export function drawEq(cv, t, tracks, hot = -1) {
  const g = sizeCanvas(cv); if (!g || !tracks || !tracks.length) return;
  const [c, w, h] = g, per = Math.ceil(tracks.length / Math.floor(w / 6)), n = Math.ceil(tracks.length / per), bw = w / n;
  const ms = tracks.map(x => x.ms), lo = Math.min(...ms), span = Math.max(...ms) - lo || 1;
  for (let i = 0; i < n; i++) {
    const mine = ms.slice(i * per, (i + 1) * per), len = mine.reduce((a, b) => a + b, 0) / mine.length;
    const v = (0.3 + 0.7 * (len - lo) / span) * (1 + 0.05 * Math.sin(t * 0.9 + i * 0.8)), bar = Math.min(4, Math.max(3, bw * 0.16));
    const col = hot >= i * per && hot < (i + 1) * per ? CYAN : ACC;
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = col === CYAN ? 12 : 8;
    c.fillRect(i * bw + (bw - bar) / 2, h * (0.5 - v * 0.42), bar, h * v * 0.84);
  }
  c.shadowBlur = 0;
}

// A calendar heat grid: one column per week, seven rows. `cap` is the value that reads as full brightness.
export function drawGrid(cv, weeks, cap) {
  const w0 = cv.clientWidth; if (!w0 || !weeks.length) return;
  const cell = w0 / weeks.length, hpx = Math.ceil(cell * 7) + 'px';
  if (cv.style.height !== hpx) cv.style.height = hpx;
  const g = sizeCanvas(cv); if (!g) return;
  const [c] = g;
  weeks.forEach((wk, x) => wk.forEach((n, y) => {
    c.fillStyle = n ? ACC : 'rgb(243,241,238)';
    c.globalAlpha = n ? 0.28 + 0.72 * Math.min(1, n / cap) : 0.06;
    c.shadowColor = ACC; c.shadowBlur = n >= cap * 0.75 ? 8 : 0;
    c.fillRect(x * cell + 1, y * cell + 1, Math.max(1, cell - 2.5), Math.max(1, cell - 2.5));
  }));
  c.globalAlpha = 1; c.shadowBlur = 0;
}

// Sessions by hour of day; the busiest hour is cyan.
// One hour far above the rest (a batch run) would set the scale and flatten every other bar. When the highest is more
// than 1.5 times the next, the chart is scaled to the next one and that bar is drawn running off the top.
export function hourScale(hours) {
  const order = hours.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0]), out = order[0][0] > order[1][0] * 1.5 && order[1][0] > 0;
  return { top: Math.max(out ? order[1][0] : order[0][0], 1), peak: out ? order[1][1] : order[0][1], off: out ? order[0][1] : -1 };
}
export function drawHours(cv, hours) {
  const g = sizeCanvas(cv); if (!g) return;
  const [c, w, h] = g, { top, peak, off } = hourScale(hours), bw = w / 24, base = h - 19;
  hours.forEach((n, i) => {
    const k = Math.min(1, n / top), col = i === peak ? CYAN : ACC, bh = i === off ? base - 1 : (base - 4) * k, x = i * bw + bw * 0.22, bwid = bw * 0.56;
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = i === peak ? 10 : 4; c.globalAlpha = 0.35 + 0.65 * k;
    c.fillRect(x, base - bh, bwid, Math.max(1, bh));
    if (i === off) {   // a break near the top: this bar goes on past the chart
      c.shadowBlur = 0; c.globalAlpha = 1; c.strokeStyle = '#050607'; c.lineWidth = 3;
      for (const y of [9, 15]) { c.beginPath(); c.moveTo(x - 3, y + 3); c.lineTo(x + bwid + 3, y - 3); c.stroke(); }
    }
  });
  c.globalAlpha = 1; c.shadowBlur = 0; c.font = `12px ${MONO}`; c.fillStyle = 'rgb(154,151,147)'; c.textBaseline = 'bottom'; c.textAlign = 'center';
  [[0, '12am'], [6, '6am'], [12, 'noon'], [18, '6pm'], [23, '11pm']].forEach(([i, l]) => c.fillText(l, Math.min(w - 18, Math.max(16, i * bw + bw / 2)), h));
}

export { PI };
