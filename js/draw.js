// Canvas drawing: agent trails, the dodecahedron mark, and the small live canvases.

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

// Goplai: a wireframe court, a tracked ball on its arc, and the hoop.
export function drawWire(cv, t) {
  const g = sizeCanvas(cv); if (!g) return;
  const [c, w, h] = g;
  const a = -0.35 + 0.45 * Math.sin(t * 0.35), b = 0.4, S = Math.min(w / 3.5, h / 2.1), cx = w / 2, cy = h * 0.55;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const P = (x, y, z) => { const x1 = x * ca + z * sa, z1 = -x * sa + z * ca, y1 = y * cb - z1 * sb, z2 = y * sb + z1 * cb, k = 4 / (4 + z2); return [cx + x1 * S * k, cy + y1 * S * k]; };
  const path = (pts, close) => { c.beginPath(); pts.forEach((p, i) => { const q = P(...p); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); if (close) c.closePath(); c.stroke(); };
  c.strokeStyle = ACC; c.lineWidth = 1; c.globalAlpha = 0.3;
  for (let i = 0; i <= 8; i++) { const x = -1.4 + i * 0.35; path([[x, 0.55, -0.8], [x, 0.55, 0.8]]); }
  for (let j = 0; j <= 4; j++) { const z = -0.8 + j * 0.4; path([[-1.4, 0.55, z], [1.4, 0.55, z]]); }
  c.globalAlpha = 0.45; path([[1.2, -0.2, 0], [1.2, 0.55, 0]]);
  c.globalAlpha = 1; c.lineWidth = 1.4; c.shadowColor = ACC; c.shadowBlur = 8;
  path([[1.2, -0.58, -0.24], [1.2, -0.58, 0.24], [1.2, -0.2, 0.24], [1.2, -0.2, -0.24]], true);
  path(Array.from({ length: 21 }, (_, i) => [1.05 + 0.13 * Math.cos(i / 20 * TAU), -0.25, 0.13 * Math.sin(i / 20 * TAU)]));
  c.shadowBlur = 0;
  const ball = u => { const f = Math.min(1, u / 0.8); return u <= 0.8 ? [-1.05 + 2.1 * f, 0.25 - 0.5 * f - 1.5 * f * (1 - f), 0] : [1.05, -0.25 + (u - 0.8) / 0.2 * 0.6, 0]; };
  const u = (t / 2.6) % 1, pts = [];
  for (let k = 14; k >= 0; k--) { const uu = u - k * 0.012; if (uu >= 0) pts.push(P(...ball(uu))); }
  trail(c, pts, ACC, Math.max(1.2, S * 0.022));
  if (w < 220) return;
  const bp = P(...ball(u)), rp = P(1.05, -0.25, 0);
  c.strokeStyle = CYAN; c.fillStyle = CYAN; c.lineWidth = 1; c.font = `9px ${MONO}`; c.textBaseline = 'bottom'; c.textAlign = 'left';
  c.strokeRect(bp[0] - 11, bp[1] - 11, 22, 22); c.fillText('ball', bp[0] - 11, bp[1] - 13);
  c.strokeRect(rp[0] - 26, rp[1] - 16, 52, 32); c.fillText('hoop', rp[0] - 26, rp[1] - 18);
  if (u > 0.8) { c.font = '700 13px "Space Grotesk", sans-serif'; c.textBaseline = 'top'; c.fillText('made', rp[0] - 26, rp[1] + 20); }
}

// A result as horizontal bars on one scale. m = { title, min, max, rows: [[label, value, 'hi' | 'lo' | '']], note }.
// 'hi' rows take the accent, 'lo' rows are the ones that added nothing, the rest are neutral.
export function drawBars(cv, m) {
  const g = sizeCanvas(cv); if (!g || !m) return;
  const [c, w, h] = g, small = w < 300, pad = small ? 10 : 14, top = small ? 26 : 32, foot = small ? 20 : 26;
  const lw = small ? 118 : 146, vw = 40, x0 = pad + lw, x1 = w - pad - vw, rh = (h - top - foot) / m.rows.length, fs = small ? 9 : 10;
  const X = v => x0 + (x1 - x0) * clamp((v - m.min) / (m.max - m.min));
  c.font = fs + 'px ' + MONO; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = 'rgb(154,151,147)'; c.fillText(m.title, pad, small ? 8 : 11);
  // the scale: a faint rule at each tick
  c.strokeStyle = 'rgb(42,44,49)'; c.lineWidth = 1; c.textAlign = 'center'; c.textBaseline = 'bottom';
  for (const tk of m.ticks) { const x = Math.round(X(tk)) + 0.5; c.beginPath(); c.moveTo(x, top); c.lineTo(x, h - foot + 2); c.stroke(); c.fillStyle = 'rgb(90,92,98)'; c.fillText(tk.toFixed(1), x, h - (small ? 4 : 8)); }
  c.textBaseline = 'middle';
  m.rows.forEach(([label, v, kind], i) => {
    const y = top + i * rh + rh / 2, bh = Math.min(12, rh * 0.5), col = kind === 'hi' ? ACC : kind === 'lo' ? 'rgb(90,92,98)' : 'rgb(154,151,147)';
    c.textAlign = 'left'; c.fillStyle = kind === 'hi' ? 'rgb(243,241,238)' : 'rgb(154,151,147)'; c.fillText(label, pad, y);
    c.fillStyle = col; c.globalAlpha = kind === 'hi' ? 1 : 0.7; c.shadowColor = ACC; c.shadowBlur = kind === 'hi' ? 8 : 0;
    c.fillRect(x0, y - bh / 2, Math.max(2, X(v) - x0), bh); c.shadowBlur = 0; c.globalAlpha = 1;
    c.fillStyle = kind === 'hi' ? ACC : 'rgb(154,151,147)'; c.fillText(v.toFixed(3), X(v) + 6, y);
  });
  if (!small && m.note) { c.textAlign = 'right'; c.textBaseline = 'top'; c.fillStyle = 'rgb(90,92,98)'; c.fillText(m.note, w - pad, 11); }
}

// One run travelling through a pipeline's stages, laid out in rows that snake back and forth.
// m = { cols, nodes: [[name, note]], cmd, cmdShort, done, timer: [seconds, unit] }.
export function drawFlow(cv, t, m) {
  const g = sizeCanvas(cv); if (!g || !m) return;
  const [c, w, h] = g, small = w < 300, n = m.nodes.length, cols = m.cols, rows = Math.ceil(n / cols), tight = cols > 3;
  const pad = small ? 10 : 14, top = small ? 28 : 34, gx = tight ? (small ? 8 : 12) : small ? 12 : 18, gy = small ? 16 : 22, foot = small ? 20 : 24;
  const bw = (w - pad * 2 - gx * (cols - 1)) / cols, bh = (h - top - foot - gy * (rows - 1)) / rows;
  const ctr = m.nodes.map((_, i) => { const r = Math.floor(i / cols), k = i % cols, col = r % 2 ? cols - 1 - k : k; return [pad + bw / 2 + col * (bw + gx), top + bh / 2 + r * (bh + gy)]; });
  // where the run is: 5.2 s to cross, then it rests finished for 1.8 s. With motion off it is shown finished.
  const u = t ? clamp((t % 7) / 5.2) : 1, last = n - 1, at = u * last;
  const pos = v => { const k = Math.min(last - 1, Math.floor(v)), f = v - k; return [lerp(ctr[k][0], ctr[k + 1][0], f), lerp(ctr[k][1], ctr[k + 1][1], f)]; };
  c.lineWidth = 1; c.strokeStyle = 'rgb(42,44,49)'; c.beginPath(); ctr.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.stroke();
  c.strokeStyle = ACC; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(ctr[0][0], ctr[0][1]);
  for (let k = 1; k <= Math.floor(at); k++) c.lineTo(ctr[k][0], ctr[k][1]);
  if (at < last) { const p = pos(at); c.lineTo(p[0], p[1]); }
  c.stroke(); c.globalAlpha = 1;
  if (u < 1) { const pts = []; for (let k = 9; k >= 0; k--) { const v = at - k * 0.035; if (v >= 0) pts.push(pos(v)); } trail(c, pts, CYAN, 2); }
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const fn = tight ? (small ? 9 : 11) : small ? 11 : 13, fsub = tight ? (small ? 8 : 9) : small ? 9 : 10;
  m.nodes.forEach(([name, sub], i) => {
    const lit = at >= i - 0.02, x = ctr[i][0] - bw / 2, y = ctr[i][1] - bh / 2, done = i === last && lit;
    c.fillStyle = 'rgb(10,12,15)'; c.fillRect(x, y, bw, bh);
    c.strokeStyle = lit ? ACC : 'rgb(42,44,49)'; c.shadowColor = ACC; c.shadowBlur = lit ? 10 : 0; c.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1); c.shadowBlur = 0;
    c.font = `500 ${fn}px "Space Grotesk", sans-serif`; c.fillStyle = lit ? 'rgb(243,241,238)' : 'rgb(154,151,147)'; c.fillText(name, ctr[i][0], ctr[i][1] - (sub ? fn * 0.65 : 0));
    if (sub) { c.font = `${fsub}px ${MONO}`; c.fillStyle = done ? CYAN : lit ? ACC : 'rgb(90,92,98)'; c.fillText(lit ? sub : '...', ctr[i][0], ctr[i][1] + fn * 0.75); }
  });
  c.font = `${small ? 9 : 10}px ${MONO}`; c.textBaseline = 'top'; c.textAlign = 'left'; c.fillStyle = 'rgb(154,151,147)';
  c.fillText(small ? m.cmdShort || m.cmd : m.cmd, pad, small ? 9 : 12);
  c.textBaseline = 'bottom';
  if (m.timer) c.fillText(Math.round(u * m.timer[0]) + ' ' + m.timer[1], pad, h - (small ? 5 : 7));
  c.textAlign = 'right'; c.fillStyle = u >= 1 ? CYAN : 'rgb(90,92,98)'; c.fillText(u >= 1 ? (small ? m.doneShort || m.done : m.done) : 'running', w - pad, h - (small ? 5 : 7));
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
  if (w < 260) return;
  c.font = '10px ' + MONO; c.fillStyle = 'rgb(154,151,147)'; c.textBaseline = 'top'; c.textAlign = 'left';
  c.fillText(d.points.length + ' failed jobs · ' + d.clusters + ' clusters · t-SNE of log embeddings', 12, 11);
}

// Music: an equaliser. Decorative; it does not read real audio.
export function drawEq(cv, t) {
  const g = sizeCanvas(cv); if (!g) return;
  const [c, w, h] = g, n = Math.max(10, Math.round(w / 16)), bw = w / n;
  for (let i = 0; i < n; i++) {
    const v = 0.18 + 0.7 * Math.abs(Math.sin(t * (1.3 + (i % 5) * 0.35) + i * 1.9)) * (0.55 + 0.45 * Math.sin(i * 0.7 + t * 0.4) ** 2);
    const col = i === Math.floor(n * 0.62) ? CYAN : ACC;
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 8;
    c.fillRect(i * bw + bw * 0.3, h * (0.5 - v * 0.42), Math.max(1.5, bw * 0.16), h * v * 0.84);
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
export function drawHours(cv, hours) {
  const g = sizeCanvas(cv); if (!g) return;
  const [c, w, h] = g, top = Math.max(...hours, 1), bw = w / 24, base = h - 16, peak = hours.indexOf(top);
  hours.forEach((n, i) => {
    const col = i === peak ? CYAN : ACC, bh = (base - 4) * n / top;
    c.fillStyle = col; c.shadowColor = col; c.shadowBlur = i === peak ? 10 : 4; c.globalAlpha = 0.35 + 0.65 * n / top;
    c.fillRect(i * bw + bw * 0.22, base - bh, bw * 0.56, Math.max(1, bh));
  });
  c.globalAlpha = 1; c.shadowBlur = 0; c.font = `9px ${MONO}`; c.fillStyle = 'rgb(154,151,147)'; c.textBaseline = 'bottom'; c.textAlign = 'center';
  [[0, '12am'], [6, '6am'], [12, 'noon'], [18, '6pm'], [23, '11pm']].forEach(([i, l]) => c.fillText(l, Math.min(w - 14, Math.max(14, i * bw + bw / 2)), h));
}

export { PI };
