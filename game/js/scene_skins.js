// Skins: what is glued, printed or cut into the front of a piece. Each painter gets a context whose origin is the
// top left corner of the piece, its size in pixels and q {k, r, arg, mat, look, u, body}. The material is already there.
import { clamp, lighter, darker, mix, alpha, paint, lookOf, fillMat, LOOK } from './scene_tex.js';
import { MORE, MORE_FREE, MORE_TONES } from './scene_skins2.js';

const TAU = Math.PI * 2;
export const FONT = "'Saira Stencil One', 'Arial Black', sans-serif", TEXT = "'Saira Semi Condensed', 'Arial Narrow', sans-serif";

// ------------------------------------------------------------ small joinery
export function grad(g, x0, y0, x1, y1, ...stops) { const a = g.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => (Array.isArray(s) ? a.addColorStop(s[0], s[1]) : a.addColorStop(i / (stops.length - 1), s))); return a; }
// A strip or tile of card glued on: small shadow to the lower right, light on the upper left edge.
export function strip(g, x, y, w, h, c, q, lift = 0.05) {
  const d = Math.max(q.k > 20 ? 1 : 0.5, Math.min(q.k * lift, 6));
  if (q.k > 9) { g.fillStyle = 'rgba(30,16,6,.30)'; g.fillRect(x + d * 0.7, y + d, w, h); }
  g.fillStyle = c; g.fillRect(x, y, w, h);
  if (w > 5 && h > 3 && q.k > 14) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + h - 1, w, 1); g.fillRect(x + w - 1, y, 1, h); }
}
// A paint coat over the material: the grain still shows a little.
export function coat(g, x, y, w, h, c, q, a = 0.9) {
  g.fillStyle = alpha(c, a); g.fillRect(x, y, w, h);
  if (q.k > 24) { const n = Math.min(60, (w * h) / 900); for (let i = 0; i < n; i++) { g.fillStyle = q.r() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.05)'; const s = 6 + q.r() * 40; g.fillRect(x + q.r() * w, y + q.r() * h, Math.min(s, w), 1 + q.r() * 2); } }
}
const LIT = ['#ffe3a0', '#ffd37e', '#ffecc0'], DARK = ['#2c4254', '#34506a', '#273845', '#3d5a6c'];
// An opening cut right through the card: you see the cut edge on the left and the bottom, then glass or a lit room.
export function hole(g, x, y, w, h, q, o = {}) {
  const lit = o.lit ?? q.r() < 0.38, d = clamp(q.k * (o.deep ?? 0.09), 0.7, Math.min(w, h) * 0.22);
  if (w < 2 || h < 2) return;
  if (w < 5 || h < 5) { g.fillStyle = lit ? '#ffd98c' : '#31485a'; g.fillRect(x, y, w, h); return; }
  const c = lit ? LIT[(q.r() * 3) | 0] : DARK[(q.r() * 4) | 0];
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = o.fill || grad(g, x, y, x + w * 0.3, y + h, lit ? mix(c, '#ffffff', 0.3) : darker(c, 0.25), lit ? mix(c, '#e8964a', 0.45) : lighter(c, 0.16)); g.fillRect(x, y, w, h);
  if (o.inside) o.inside(g, x + d, y, w - d, h - d);
  else if (w > 9 && h > 9) {
    if (lit) {
      const t = q.r();
      if (t < 0.35) { g.fillStyle = 'rgba(170,84,34,.55)'; g.fillRect(x + d, y, w * 0.2, h); g.fillRect(x + w * 0.82, y, w * 0.2, h); } // curtains
      else if (t < 0.55) { g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x + w * 0.55, y + h * 0.26, Math.min(w, h) * 0.12, 0, TAU); g.fill(); g.fillStyle = 'rgba(120,60,20,.5)'; g.fillRect(x + w * 0.55 - 0.5, y, 1, h * 0.16); }
      else if (t < 0.7) { g.fillStyle = 'rgba(92,48,22,.6)'; const m = x + w * 0.6, b = y + h; g.beginPath(); g.arc(m, b - h * 0.42, w * 0.11, 0, TAU); g.rect(m - w * 0.16, b - h * 0.3, w * 0.32, h * 0.3); g.fill(); }
    } else {
      g.fillStyle = 'rgba(190,226,244,.20)'; const s = w * (0.2 + q.r() * 0.5); g.beginPath(); g.moveTo(x + s, y); g.lineTo(x + s + w * 0.3, y); g.lineTo(x + s + w * 0.3 - h * 0.6, y + h); g.lineTo(x + s - h * 0.6, y + h); g.fill();
      if (q.r() < 0.4) { g.fillStyle = 'rgba(240,232,214,.72)'; g.fillRect(x + d, y, w, h * (0.15 + q.r() * 0.3)); } // a blind
    }
  }
  g.fillStyle = grad(g, 0, y, 0, y + Math.max(3, d * 2.2), 'rgba(10,8,14,.55)', 'rgba(10,8,14,0)'); g.fillRect(x, y, w, Math.max(3, d * 2.2));
  const edge = o.edge || q.look; // the thickness of the card
  g.fillStyle = darker(edge.side, 0.12); g.beginPath(); g.moveTo(x, y); g.lineTo(x + d, y - d * 0.7); g.lineTo(x + d, y + h - d * 0.7); g.lineTo(x, y + h); g.fill();
  g.fillStyle = edge.top; g.beginPath(); g.moveTo(x, y + h); g.lineTo(x + d, y + h - d * 0.7); g.lineTo(x + w + d, y + h - d * 0.7); g.lineTo(x + w, y + h); g.fill();
  g.restore();
  if (q.k > 16) { g.strokeStyle = 'rgba(30,18,8,.42)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
}
export function window_(g, x, y, w, h, q, o = {}) {
  hole(g, x, y, w, h, q, o);
  const c = o.frame || '#fbf7ee', t = clamp(q.k * 0.05, 0.6, 5);
  if (w < 6 || h < 6) return;
  if (o.bars !== 0) { const nx = o.nx ?? (w > h * 1.5 ? 2 : 1), ny = o.ny ?? 1; for (let i = 1; i <= nx; i++) strip(g, x + (w * i) / (nx + 1) - t / 2, y, t, h, c, q, 0.02); for (let i = 1; i <= ny; i++) strip(g, x, y + (h * i) / (ny + 1) - t / 2, w, t, c, q, 0.02); }
  g.fillStyle = c; g.fillRect(x - t, y - t, w + 2 * t, t); g.fillRect(x - t, y, t, h); g.fillRect(x + w, y, t, h);
  strip(g, x - t * 1.9, y + h, w + t * 3.8, t * 1.5, lighter(c, 0.4), q, 0.05);
}
export function text(g, s, x, y, size, c, font = FONT, max) { g.font = `${font === TEXT ? '700 ' : ''}${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; if (max) { const m = g.measureText(s).width; if (m > max) { g.save(); g.translate(x, y); g.scale(max / m, 1); g.fillText(s, 0, 0); g.restore(); return; } } g.fillText(s, x, y); }

// ------------------------------------------------------------ patterns
export function bricks(g, x, y, w, h, q, c = '#b5532f', mortar = '#e2c9ae', bw = 0.42, bh = 0.17) {
  const W = Math.max(5, bw * q.k), H = Math.max(2.4, bh * q.k), m = clamp(q.k * 0.022, 0.5, 2.5);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = mortar; g.fillRect(x, y, w, h);
  const rows = Math.ceil(h / H);
  for (let i = 0; i < rows; i++) for (let X = x - ((i % 2) * W) / 2; X < x + w; X += W) {
    const t = q.r(); g.fillStyle = t < 0.12 ? darker(c, 0.28) : t < 0.3 ? lighter(c, 0.16) : t < 0.5 ? darker(c, 0.1) : c;
    const Y = y + h - (i + 1) * H; g.fillRect(X, Y, W - m, H - m);
    if (H > 7) { g.fillStyle = 'rgba(255,230,200,.28)'; g.fillRect(X, Y, W - m, 1); g.fillStyle = 'rgba(40,10,0,.25)'; g.fillRect(X, Y + H - m - 1, W - m, 1); }
  }
  g.restore();
}
function stones(g, x, y, w, h, q, c = '#b9b2a4') {
  const H = Math.max(4, 0.42 * q.k), m = clamp(q.k * 0.03, 0.6, 3); g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = darker(c, 0.42); g.fillRect(x, y, w, h);
  const rows = Math.max(1, Math.round(h / H)), hh = h / rows;
  for (let i = 0; i < rows; i++) { let X = x - q.r() * H; while (X < x + w) { const W = H * (1.1 + q.r() * 1.3), t = q.r(); const f = t < 0.3 ? lighter(c, 0.22) : t < 0.55 ? darker(c, 0.12) : t < 0.7 ? mix(c, '#b48c62', 0.3) : c; g.fillStyle = f; g.beginPath(); g.roundRect(X + m / 2, y + i * hh + m / 2, W - m, hh - m, Math.min(3, hh * 0.15)); g.fill(); if (hh > 9) { g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(X + m + 1, y + i * hh + m / 2, W - 2 * m - 2, 1.2); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(X + m + 1, y + (i + 1) * hh - m / 2 - 1.4, W - 2 * m - 2, 1.4); } X += W; } }
  g.restore();
}
function planks(g, x, y, w, h, q, vertical = h >= w * 0.6, c = null, size = 0.3) {
  const L = vertical ? w : h, n = Math.max(1, Math.round(L / Math.max(4, size * q.k))), s = L / n;
  for (let i = 0; i < n; i++) {
    const t = q.r(), X = vertical ? x + i * s : x, Y = vertical ? y : y + i * s, W = vertical ? s : w, H = vertical ? h : s;
    if (c) { g.fillStyle = alpha(t < 0.5 ? darker(c, t * 0.25) : lighter(c, (t - 0.5) * 0.25), 0.88); g.fillRect(X, Y, W, H); } else { g.fillStyle = t < 0.5 ? `rgba(120,70,24,${t * 0.3})` : `rgba(255,244,214,${(t - 0.5) * 0.5})`; g.fillRect(X, Y, W, H); }
    if (i) { g.fillStyle = 'rgba(52,28,8,.55)'; const d = clamp(q.k * 0.022, 0.7, 2.2); if (vertical) g.fillRect(X - d / 2, Y, d, H); else g.fillRect(X, Y - d / 2, W, d); g.fillStyle = 'rgba(255,246,222,.35)'; if (vertical) g.fillRect(X + d / 2, Y, 1, H); else g.fillRect(X, Y + d / 2, W, 1); }
    if (s > 9) { g.fillStyle = 'rgba(50,30,14,.6)'; for (const e of [0.06, 0.94]) { g.beginPath(); if (vertical) g.arc(X + s / 2, Y + H * e, 1.1, 0, TAU); else g.arc(X + W * e, Y + s / 2, 1.1, 0, TAU); g.fill(); } }
  }
}
function tiles(g, x, y, w, h, q, c = '#c4573a') { // overlapping roof tiles
  const H = Math.max(4, 0.26 * q.k), W = H * 1.05, rows = Math.max(1, Math.round(h / H)), hh = h / rows; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = darker(c, 0.5); g.fillRect(x, y, w, h);
  for (let i = 0; i < rows; i++) for (let X = x - (i % 2 ? W / 2 : 0); X < x + w; X += W) { const t = q.r(); g.fillStyle = t < 0.25 ? darker(c, 0.18) : t < 0.5 ? lighter(c, 0.18) : c; g.beginPath(); g.moveTo(X + 0.5, y + i * hh - hh * 0.2); g.lineTo(X + W - 0.5, y + i * hh - hh * 0.2); g.lineTo(X + W - 0.5, y + (i + 0.55) * hh); g.ellipse(X + W / 2, y + (i + 0.55) * hh, W / 2 - 0.5, hh * 0.4, 0, 0, Math.PI); g.fill(); if (hh > 8) { g.strokeStyle = 'rgba(255,220,190,.35)'; g.lineWidth = 1; g.beginPath(); g.ellipse(X + W / 2, y + (i + 0.55) * hh, W / 2 - 1.2, hh * 0.36, 0, 0.6, 2.5); g.stroke(); } }
  g.restore();
}
function stripes(g, x, y, w, h, q, a, b, vertical = true, size = 0.4) { const L = vertical ? w : h, n = Math.max(2, Math.round(L / Math.max(3, size * q.k))) | 1, s = L / n; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; if (vertical) g.fillRect(x + i * s, y, s + 0.5, h); else g.fillRect(x, y + i * s, w, s + 0.5); } }
export function awning(g, x, y, w, h, q, a = '#d94434', b = '#fbf6ea') { // hangs in front, scalloped
  const n = Math.max(3, Math.round(w / Math.max(4, 0.36 * q.k))) | 1, s = w / n; g.fillStyle = 'rgba(20,10,4,.35)'; g.fillRect(x + 2, y + h, w - 1, Math.max(2, h * 0.35));
  for (let i = 0; i < n; i++) { g.fillStyle = grad(g, 0, y, 0, y + h * 1.3, lighter(i % 2 ? b : a, 0.25), i % 2 ? b : a, darker(i % 2 ? b : a, 0.16)); g.beginPath(); g.rect(x + i * s, y, s + 0.4, h); g.ellipse(x + (i + 0.5) * s, y + h, s / 2, h * 0.28, 0, 0, Math.PI); g.fill(); }
}
export function dial(g, x, y, R, q, face = '#fdf9ee') {
  g.fillStyle = 'rgba(30,16,6,.35)'; g.beginPath(); g.arc(x + R * 0.08, y + R * 0.1, R * 1.05, 0, TAU); g.fill();
  g.fillStyle = grad(g, x - R, y - R, x + R, y + R, '#ffe9a6', '#c8932a', '#7c560f'); g.beginPath(); g.arc(x, y, R * 1.03, 0, TAU); g.fill();
  g.fillStyle = grad(g, x - R, y - R, x + R, y + R, face, darker(face, 0.08)); g.beginPath(); g.arc(x, y, R * 0.86, 0, TAU); g.fill();
  g.strokeStyle = '#26222a'; g.lineCap = 'butt'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.lineWidth = R * (i % 3 ? 0.05 : 0.1); g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.78, y + Math.sin(a) * R * 0.78); g.lineTo(x + Math.cos(a) * R * 0.62, y + Math.sin(a) * R * 0.62); g.stroke(); }
  g.lineCap = 'round'; g.lineWidth = Math.max(1, R * 0.11); g.beginPath(); g.moveTo(x, y); g.lineTo(x - R * 0.36, y - R * 0.24); g.stroke(); g.lineWidth = Math.max(0.8, R * 0.07); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R * 0.3, y - R * 0.55); g.stroke(); g.fillStyle = '#c23a2c'; g.beginPath(); g.arc(x, y, R * 0.08, 0, TAU); g.fill();
}
function rivets(g, x, y, w, h, q) { if (q.k < 16) return; const s = Math.max(7, 0.3 * q.k), R = clamp(q.k * 0.028, 0.8, 2.4); for (let X = x + s / 2; X < x + w; X += s) for (const Y of [y + R * 2.4, y + h - R * 2.4]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(X + 0.6, Y + 0.6, R, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(X, Y, R * 0.8, 0, TAU); g.fill(); } }
function cylinder(g, x, y, w, h, a = 0.5) { g.fillStyle = grad(g, x, 0, x + w, 0, [0, `rgba(20,12,4,${a * 0.7})`], [0.2, `rgba(255,255,255,${a * 0.9})`], [0.36, 'rgba(255,255,255,.08)'], [0.7, `rgba(20,12,4,${a * 0.35})`], [1, `rgba(20,12,4,${a * 1.2})`]); g.fillRect(x, y, w, h); }
const words = (arg, d) => (arg || d).replace(/_/g, ' ');

// ------------------------------------------------------------ the list
export const SKINS = {
  windows(g, w, h, q) {
    const [a, col] = (q.arg || '2x2').split(':'), [nx, ny] = a.split('x').map((v) => Math.max(1, +v || 1));
    if (col) coat(g, 0, 0, w, h, paint(col), q, 0.85);
    const cw = w / nx, ch = h / ny, ww = cw * 0.58, wh = Math.min(ch * 0.62, ww * 1.7);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) window_(g, i * cw + (cw - ww) / 2, j * ch + (ch - wh) * 0.45, ww, wh, q);
  },
  door(g, w, h, q) {
    planks(g, 0, 0, w, h, q, true);
    const dw = Math.min(w * 0.7, h * 0.52), dh = Math.min(h * 0.86, dw * 2.1), x = w * 0.5 - dw / 2, y = h - dh, c = q.arg ? paint(q.arg) : '#5f9a86', t = clamp(q.k * 0.07, 1, 7);
    strip(g, x - t, y - t, dw + 2 * t, dh + t, '#fbf7ee', q); g.fillStyle = c; g.fillRect(x, y, dw, dh);
    planks(g, x, y, dw, dh, q, true, c, 0.24);
    if (dw > 16) { strip(g, x, y + dh * 0.16, dw, t * 1.3, darker(c, 0.12), q, 0.03); strip(g, x, y + dh * 0.8, dw, t * 1.3, darker(c, 0.12), q, 0.03); }
    g.fillStyle = grad(g, 0, y, 0, y + t * 2, 'rgba(0,0,0,.4)', 'rgba(0,0,0,0)'); g.fillRect(x, y, dw, t * 2);
    const R = clamp(q.k * 0.045, 0.8, 4); g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.arc(x + dw * 0.86 + 1, y + dh * 0.53 + 1.4, R, 0, TAU); g.fill(); g.fillStyle = '#ffd766'; g.beginPath(); g.arc(x + dw * 0.86, y + dh * 0.53, R, 0, TAU); g.fill();
  },
  glass(g, w, h, q) {
    g.clearRect(0, 0, w, h); fillMat(g, 'acrylic', 0, 0, w, h, q.k, q.r); if (q.mat !== 'acrylic') { g.fillStyle = 'rgba(60,110,140,.45)'; g.fillRect(0, 0, w, h); }
    const n = Math.max(1, Math.round(w / Math.max(10, 0.9 * q.k))), m = Math.max(1, Math.round(h / Math.max(12, 1.1 * q.k))), t = clamp(q.k * 0.05, 0.7, 4);
    for (let i = 1; i < n; i++) strip(g, (w * i) / n - t / 2, 0, t, h, '#f7fbfa', q, 0.03); for (let i = 1; i < m; i++) strip(g, 0, (h * i) / m - t / 2, w, t, '#f7fbfa', q, 0.03);
  },
  shopfront(g, w, h, q) {
    const c = q.arg ? paint(q.arg) : ['#2f7f8c', '#b8452f', '#5b7f3a', '#3b5a94'][(q.r() * 4) | 0]; coat(g, 0, 0, w, h, c, q, 0.92);
    const p = Math.max(1.5, q.k * 0.12), top = h * 0.3, dw = Math.min(w * 0.3, h * 0.45), foot = h * 0.14;
    hole(g, p, top, w - dw - 3 * p, h - top - foot, q, { lit: true, inside: goods(q) });
    hole(g, w - dw - p, top, dw, h - top, q, { lit: true }); const t = clamp(q.k * 0.05, 0.7, 4); g.strokeStyle = '#fbf7ee'; g.lineWidth = t; g.strokeRect(w - dw - p + t / 2, top + t / 2, dw - t, h - top); g.fillStyle = '#ffd766'; g.fillRect(w - p - t * 2.5, h * 0.62, t, t * 3);
    awning(g, p * 0.4, h * 0.05, w - p * 0.8, h * 0.2, q, lighter(c, 0.1) === c ? '#d94434' : mix(c, '#ff5a3a', 0.35));
  },
  garage(g, w, h, q) {
    const p = Math.max(1, q.k * 0.12), n = Math.max(3, Math.round(h / Math.max(4, q.k * 0.3))), c = q.arg ? paint(q.arg) : '#dfe3e4'; hole(g, p, p * 1.4, w - 2 * p, h - p * 1.4, q, { lit: false });
    const x = p + p * 0.35, W = w - 2 * p - p * 0.35, H = h - p * 1.6; for (let i = 0; i < n; i++) { const y = p * 1.4 + (i * H) / n; g.fillStyle = grad(g, 0, y, 0, y + H / n, lighter(c, 0.5), c, darker(c, 0.22)); g.fillRect(x, y, W, H / n + 0.5); }
    if (q.k > 14) { g.fillStyle = 'rgba(20,20,30,.6)'; g.fillRect(x + W / 2 - q.k * 0.12, h - H / n * 0.7, q.k * 0.24, Math.max(1, q.k * 0.05)); }
  },
  brick(g, w, h, q) { bricks(g, 0, 0, w, h, q, q.arg ? paint(q.arg) : '#b5532f'); },
  stone(g, w, h, q) { stones(g, 0, 0, w, h, q, q.arg ? paint(q.arg) : '#c1baab'); },
  planks(g, w, h, q) { planks(g, 0, 0, w, h, q, undefined, q.arg ? paint(q.arg) : null); },
  roof(g, w, h, q) { // roofing felt with battens
    const c = q.arg ? paint(q.arg) : '#6d6f7c'; g.fillStyle = c; g.fillRect(0, 0, w, h);
    for (let i = 0; i < (w * h) / 26; i++) { g.fillStyle = q.r() < 0.5 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.16)'; g.fillRect(q.r() * w, q.r() * h, 1.2, 1.2); }
    const s = Math.max(8, 0.62 * q.k), n = Math.max(1, Math.round(w / s)), t = clamp(q.k * 0.07, 1, 6); for (let i = 0; i <= n; i++) strip(g, clamp((w * i) / n - t / 2, 0, w - t), 0, t, h, lighter(c, 0.2), q, 0.03);
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(0, 0, w, Math.max(1, h * 0.1)); strip(g, 0, h - Math.max(1.5, h * 0.2), w, Math.max(1.5, h * 0.2), '#fbf7ee', q, 0.02);
  },
  tiles(g, w, h, q) { tiles(g, 0, 0, w, h, q, q.arg ? paint(q.arg) : '#c9583a'); },
  stripes(g, w, h, q) { stripes(g, 0, 0, w, h, q, paint(q.arg), '#fbf6ea', w >= h, 0.42); g.fillStyle = grad(g, 0, 0, 0, h, 'rgba(255,255,255,.2)', 'rgba(0,0,0,.1)'); g.fillRect(0, 0, w, h); },
  sign(g, w, h, q) {
    const [t, col] = words(q.arg, 'OPEN').split(':'), c = col ? paint(col) : ['#d94434', '#2f6fae', '#2c7a68', '#e2a21f'][q.pick % 4], p = clamp(q.k * 0.06, 0.8, 6); g.fillStyle = grad(g, 0, 0, 0, h, lighter(c, 0.14), darker(c, 0.08)); g.fillRect(0, 0, w, h);
    g.strokeStyle = '#fff8e6'; g.lineWidth = Math.max(0.7, p * 0.45); if (h > 9) g.strokeRect(p, p, w - 2 * p, h - 2 * p);
    const tall = h > w * 1.6 && t.length > 2;
    if (tall) { const s = Math.min(w * 0.8, (h * 0.9) / t.length); [...t].forEach((ch, i) => { const y = h / 2 + (i - (t.length - 1) / 2) * s * 1.02; text(g, ch, w / 2 + 1, y + 1.4, s, 'rgba(30,10,0,.45)'); text(g, ch, w / 2, y, s, '#fffaf0'); }); } else { const s = Math.min(h * 0.72, (w * 1.55) / Math.max(2, t.length)); text(g, t, w / 2 + s * 0.04, h * 0.53 + s * 0.06, s, 'rgba(30,10,0,.45)', FONT, w * 0.86); text(g, t, w / 2, h * 0.53, s, '#fffaf0', FONT, w * 0.86); }
  },
  clock(g, w, h, q) { if (q.arg === 'brick') bricks(g, 0, 0, w, h, q); dial(g, w / 2, h / 2, Math.min(w, h) * 0.4, q); },
  billboard(g, w, h, q) {
    const n = q.pick % 4, p = clamp(q.k * 0.09, 1, 8), c = ['#f2c230', '#e8574a', '#5fb7d4', '#f29a4a'][n]; strip(g, 0, 0, w, h, '#fbf7ee', q); g.fillStyle = grad(g, 0, p, 0, h - p, lighter(c, 0.25), c); g.fillRect(p, p, w - 2 * p, h - 2 * p); g.save(); g.beginPath(); g.rect(p, p, w - 2 * p, h - 2 * p); g.clip();
    const R = Math.min(w, h), tall = w < h * 1.6, X = tall ? w / 2 : w * 0.22, Y = tall ? h * 0.36 : h * 0.52, t = words(q.arg, ['EAT PIE', 'BUY NOW', 'FLY!', 'SOAP'][n]), tx = tall ? w / 2 : w * 0.66, ty = tall ? h * 0.8 : h * 0.53, ts = tall ? Math.min(h * 0.24, (w * 1.5) / Math.max(3, t.length)) : Math.min(h * 0.46, (w * 0.95) / t.length), tm = tall ? w * 0.84 : w * 0.56;
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; g.beginPath(); g.moveTo(X, Y); g.arc(X, Y, w + h, a, a + 0.26); g.fill(); }
    g.fillStyle = '#fff8e8'; g.beginPath(); g.arc(X, Y, R * 0.27, 0, TAU); g.fill();
    if (n === 0) { g.fillStyle = '#c9843c'; g.beginPath(); g.ellipse(X, Y + R * 0.06, R * 0.2, R * 0.09, 0, 0, Math.PI); g.fill(); g.fillStyle = '#e8ab5c'; g.beginPath(); g.ellipse(X, Y + R * 0.06, R * 0.22, R * 0.13, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#fff8e8'; g.lineWidth = R * 0.022; g.beginPath(); for (const u of [-0.08, 0, 0.08]) { g.moveTo(X + R * u, Y - R * 0.04); g.lineTo(X + R * u, Y + R * 0.02); } g.stroke(); }
    else if (n === 2) { g.fillStyle = '#d94434'; g.beginPath(); g.moveTo(X - R * 0.2, Y + R * 0.02); g.lineTo(X + R * 0.2, Y - R * 0.13); g.lineTo(X + R * 0.02, Y + R * 0.15); g.lineTo(X - R * 0.02, Y + R * 0.04); g.fill(); } else if (n === 3) { g.fillStyle = '#5fb7d4'; for (const [u, v, z] of [[-0.06, 0.03, 0.12], [0.1, -0.06, 0.08], [0.06, 0.12, 0.06]]) { g.beginPath(); g.arc(X + R * u, Y + R * v, R * z, 0, TAU); g.fill(); } } else { g.fillStyle = '#d94434'; g.beginPath(); g.arc(X, Y, R * 0.17, 0, TAU); g.fill(); }
    text(g, t, tx + ts * 0.04, ty + ts * 0.06, ts, 'rgba(60,20,0,.35)', FONT, tm); text(g, t, tx, ty, ts, '#2a2230', FONT, tm); g.restore();
  },
  tank(g, w, h, q) {
    const c = q.arg ? paint(q.arg) : null; if (c) coat(g, 0, 0, w, h, c, q); planks(g, 0, 0, w, h, q, true, c, 0.26); cylinder(g, 0, 0, w, h, 0.55);
    const n = Math.max(2, Math.round(h / Math.max(8, 0.8 * q.k))), t = clamp(q.k * 0.06, 0.8, 5); for (let i = 0; i <= n; i++) { const y = clamp((h * i) / n - t / 2, 0, h - t); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, y + t, w, 1.4); g.fillStyle = grad(g, 0, 0, w, 0, '#5b5f68', '#dfe4ea', '#8a8f99', '#4b4e56'); g.fillRect(0, y, w, t); }
  },
  tarp(g, w, h, q) {
    const c = q.arg ? paint(q.arg) : '#3f87c4'; g.fillStyle = c; g.fillRect(0, 0, w, h); const n = Math.max(3, Math.round(w / Math.max(6, q.k * 0.35)));
    for (let i = 0; i < n; i++) { const x = ((i + q.r() * 0.6) * w) / n, s = w / n; g.fillStyle = grad(g, x, 0, x + s, 0, 'rgba(255,255,255,.28)', 'rgba(255,255,255,0)', 'rgba(0,10,40,.30)'); g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + s * 0.5, h * 0.5, x - s * 0.1, h); g.lineTo(x + s, h); g.quadraticCurveTo(x + s * 1.2, h * 0.5, x + s * 0.9, 0); g.fill(); }
    g.fillStyle = '#f4e9c8'; for (let i = 0; i <= n; i++) { g.beginPath(); g.arc(clamp((i * w) / n, 2, w - 2), 3, clamp(q.k * 0.03, 0.7, 2.5), 0, TAU); g.fill(); }
  },
  grid(g, w, h, q) { // a lattice truss cut out of card
    g.fillStyle = 'rgba(28,18,10,.52)'; g.fillRect(0, 0, w, h); const long = Math.max(w, h), sh = Math.min(w, h), n = Math.max(1, Math.round(long / sh)), s = long / n, t = clamp(sh * 0.13, 0.8, 9), v = h > w; const c = q.arg ? paint(q.arg) : q.look.base;
    g.save(); if (v) { g.translate(w, 0); g.rotate(Math.PI / 2); }
    for (const [o, col] of [[1.4, 'rgba(0,0,0,.35)'], [0, c]]) { g.strokeStyle = col; g.lineWidth = t; g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(i * s + o, o); g.lineTo((i + 1) * s + o, sh + o); g.moveTo(i * s + o, sh + o); g.lineTo((i + 1) * s + o, o); } g.stroke(); }
    g.fillStyle = lighter(c, 0.15); g.fillRect(0, 0, long, t); g.fillStyle = darker(c, 0.1); g.fillRect(0, sh - t, long, t); g.fillStyle = c; g.fillRect(0, 0, t, sh); g.fillRect(long - t, 0, t, sh); g.restore();
  },
  paint(g, w, h, q) { coat(g, 0, 0, w, h, paint(q.arg), q, 0.92); },
  cross(g, w, h, q) { const s = Math.min(w, h), t = s * 0.24, L = s * 0.78, c = q.arg ? paint(q.arg) : '#d94434'; strip(g, w / 2 - t / 2, h / 2 - L / 2, t, L, c, q, 0.03); strip(g, w / 2 - L / 2, h / 2 - t / 2, L, t, c, q, 0.03); g.fillStyle = c; g.fillRect(w / 2 - t / 2 + 1, h / 2 - t / 2 + 1, t - 2, t - 2); },
  rivets(g, w, h, q) { if (q.arg) coat(g, 0, 0, w, h, paint(q.arg), q); rivets(g, 0, 0, w, h, q); },
  ...MORE,
};
const GOODS = ['#d94434', '#f0bd33', '#3576b8', '#4d8a4f', '#fbf7ee', '#e8823a', '#7a5aa5'];
function goods(q) { return (g, x, y, w, h) => { const s = Math.max(2, q.k * 0.16); for (const f of [0.52, 1]) { const Y = y + h * f; g.fillStyle = 'rgba(120,70,30,.75)'; g.fillRect(x, Y - 1.5, w, 1.5); for (let X = x + s * 0.4; X < x + w - s; X += s * (1.1 + q.r() * 0.6)) { const H = s * (0.8 + q.r() * 1.1); g.fillStyle = GOODS[(q.r() * 7) | 0]; if (q.r() < 0.4) { g.beginPath(); g.arc(X + s / 2, Y - 1.5 - s / 2, s / 2, 0, TAU); g.fill(); } else g.fillRect(X, Y - 1.5 - H, s, H); } } }; }

// Skins that are not a rectangle: they paint the whole thing themselves, thickness too. e: the thickness in pixels {x, y}.
export function solid(g, path, fill, side, e) { // extrudes a path up and to the right
  const n = Math.max(2, Math.ceil(Math.hypot(e.x, e.y) / 1.2)); g.fillStyle = side;
  for (let i = n; i > 0; i--) { g.save(); g.translate((e.x * i) / n, (-e.y * i) / n); g.beginPath(); path(g); g.fill(); g.restore(); }
  g.fillStyle = fill; g.beginPath(); path(g); g.fill();
  if (e.x > 4) { g.strokeStyle = 'rgba(255,255,250,.45)'; g.lineWidth = 1.6; g.save(); g.clip(); g.translate(1, 1); g.beginPath(); path(g); g.stroke(); g.restore(); }
  g.strokeStyle = 'rgba(34,18,12,.62)'; g.lineWidth = 1; g.beginPath(); path(g); g.stroke();
}
export const FREE = {
  flag(g, w, h, q, e) { // the piece is the pole; the cloth flies from its top
    const c = paint(q.arg), t = Math.max(1, Math.min(w, h * 0.09)), L = Math.min(Math.max(t * 5, h * 0.34), h * 0.7), H = L * 0.62; solid(g, (p) => p.rect(w / 2 - t / 2, 0, t, h), '#fbf7ee', '#b9b1a0', { x: e.x * 0.3, y: e.y * 0.3 });
    const cloth = (p) => { p.moveTo(w / 2 + t / 2, 2); p.bezierCurveTo(w / 2 + L * 0.35, 2 - H * 0.18, w / 2 + L * 0.65, 2 + H * 0.16, w / 2 + L, 2); p.lineTo(w / 2 + L, 2 + H); p.bezierCurveTo(w / 2 + L * 0.65, 2 + H * 1.16, w / 2 + L * 0.35, 2 + H * 0.82, w / 2 + t / 2, 2 + H); }; g.fillStyle = 'rgba(0,0,0,.2)'; g.save(); g.translate(2, 3); g.beginPath(); cloth(g); g.fill(); g.restore();
    g.fillStyle = grad(g, w / 2, 0, w / 2 + L, 0, c, lighter(c, 0.25), darker(c, 0.12), c); g.beginPath(); cloth(g); g.fill(); g.fillStyle = '#ffd766'; g.beginPath(); g.arc(w / 2, 0, t * 0.9, 0, TAU); g.fill();
  },
  'gnome-body'(g, w, h, q, e) {
    solid(g, (p) => { p.moveTo(w * 0.08, h); p.quadraticCurveTo(-w * 0.04, h * 0.35, w * 0.24, 0); p.lineTo(w * 0.76, 0); p.quadraticCurveTo(w * 1.04, h * 0.35, w * 0.92, h); }, grad(g, 0, 0, w, h, '#5b93cf', '#2f66a8', '#234e86'), '#1b3a66', e);
    g.fillStyle = '#5a3418'; g.beginPath(); g.ellipse(w * 0.27, h * 0.98, w * 0.24, h * 0.13, 0, Math.PI, 0); g.ellipse(w * 0.73, h * 0.98, w * 0.24, h * 0.13, 0, Math.PI, 0); g.fill();
    g.fillStyle = '#3a2412'; g.fillRect(w * 0.05, h * 0.56, w * 0.9, h * 0.13); g.fillStyle = '#ffd34d'; g.fillRect(w * 0.41, h * 0.53, w * 0.18, h * 0.19); g.fillStyle = '#3a2412'; g.fillRect(w * 0.45, h * 0.57, w * 0.1, h * 0.11);
    g.fillStyle = '#f3c39b'; g.beginPath(); g.arc(w * 0.1, h * 0.5, w * 0.1, 0, TAU); g.arc(w * 0.9, h * 0.5, w * 0.1, 0, TAU); g.fill();
    g.fillStyle = '#fffdf6'; g.beginPath(); g.moveTo(w * 0.18, -h * 0.04); g.quadraticCurveTo(w * 0.2, h * 0.36, w * 0.5, h * 0.52); g.quadraticCurveTo(w * 0.8, h * 0.36, w * 0.82, -h * 0.04); g.fill(); g.strokeStyle = 'rgba(120,130,150,.5)'; g.lineWidth = 1; for (const f of [0.38, 0.5, 0.62]) { g.beginPath(); g.moveTo(w * f, h * 0.02); g.lineTo(w * (0.5 + (f - 0.5) * 0.5), h * 0.4); g.stroke(); }
  },
  'gnome-head'(g, w, h, q, e) {
    solid(g, (p) => { p.arc(w / 2, h * 0.68, w * 0.46, 0, TAU); }, grad(g, 0, h * 0.3, w, h, '#ffdcb8', '#efb185'), '#b9764c', { x: e.x * 0.7, y: e.y * 0.7 });
    g.fillStyle = '#fffdf6'; g.beginPath(); g.ellipse(w * 0.5, h * 1.0, w * 0.5, h * 0.24, 0, 0, TAU); g.fill();
    solid(g, (p) => { p.moveTo(-w * 0.08, h * 0.52); p.quadraticCurveTo(w * 0.5, h * 0.72, w * 1.08, h * 0.52); p.quadraticCurveTo(w * 0.8, h * 0.06, w * 0.66, -h * 0.62); p.quadraticCurveTo(w * 0.2, -h * 0.1, -w * 0.08, h * 0.52); }, grad(g, 0, 0, w, h * 0.3, '#f2654d', '#d83a28', '#ad2517'), '#80180d', { x: e.x * 0.7, y: e.y * 0.7 });
    g.fillStyle = '#2a1a12'; g.beginPath(); g.arc(w * 0.33, h * 0.7, w * 0.045, 0, TAU); g.arc(w * 0.67, h * 0.7, w * 0.045, 0, TAU); g.fill(); g.fillStyle = '#ef8f6a'; g.beginPath(); g.ellipse(w * 0.5, h * 0.78, w * 0.13, w * 0.11, 0, 0, TAU); g.fill();
  },
  ...MORE_FREE,
};

// The colour of the side faces when a skin changes it.
export function skinLook(mat, name, arg) {
  if (MORE_TONES[name]) { const t = MORE_TONES[name](arg); if (t) return lookOf(t); }
  if ((name === 'paint' || name === 'stripes') && arg !== undefined) return lookOf(paint(arg));
  if (name === 'brick') return lookOf(arg ? paint(arg) : '#ad5231');
  if (name === 'stone') return lookOf(arg ? paint(arg) : '#bdb6a7');
  if (name === 'roof') return lookOf(arg ? paint(arg) : '#6d6f7c');
  if (name === 'tiles') return lookOf(arg ? paint(arg) : '#c9583a');
  if (name === 'tarp') return lookOf(arg ? paint(arg) : '#3f87c4');
  if (name === 'glass') return LOOK.acrylic;
  if ((name === 'tank' || name === 'planks' || name === 'garage') && arg) return lookOf(paint(arg));
  if (name === 'billboard') return LOOK.board;
  return LOOK[mat] || LOOK.balsa;
}

export { stones, planks, tiles, stripes, cylinder, rivets };
