// The table the model stands on: cutting mat, base plate, trees, little white people and tools. Painted once per job.
import { cv, rng, clamp, lighter, darker } from './scene_tex.js';
import { DEPTH_X, DEPTH_Y } from './scene_model.js';
import { TEXT, FONT, grad } from './scene_skins.js';

const TAU = Math.PI * 2;
const PRINT = 'rgba(214,255,228,';
let rubber = null;
function matTile() { // the fine pebble of the rubber, laid over everything green
  if (rubber) return rubber;
  rubber = cv(256, 256); const g = rubber.getContext('2d'), im = g.createImageData(256, 256), r = rng(3);
  for (let i = 0; i < im.data.length; i += 4) { const v = r(); im.data[i] = im.data[i + 1] = im.data[i + 2] = v < 0.5 ? 0 : 255; im.data[i + 3] = r() * 13; }
  g.putImageData(im, 0, 0); return rubber;
}
export const plateSize = (k, S, d) => ({ front: clamp(k * 1.05, 26 * S, 50 * S), back: Math.max(d * DEPTH_Y * k * 1.7, 15 * S), thick: 14 * S });

// o: {W, H, mx, my (extra margin around the view), k, ox, oy, d, S (canvas pixels per CSS pixel), free {l, t, r, b} in pixels, occ [l, r] in units, t, seed, style}
export function makeBack(o) {
  const { W, H, mx, my, k, S, d, free } = o, c = cv(W + 2 * mx, H + 2 * my), g = c.getContext('2d'), r = rng(o.seed || 1);
  g.translate(mx, my);
  const L = -mx, T = -my, R = W + mx, B = H + my, p = plateSize(k, S, d), back = o.oy - p.back, front = o.oy + p.front;
  mat(g, o, r, { L, T, R, B, back, front: front + p.thick });
  behind(g, o, r, { L, R, back, p });
  plate(g, o, r, { L, R, back, front, p });
  tools(g, o, r, front + p.thick);
  void free;
  // the lamp hangs upper left; the corners fall away
  let a = g.createRadialGradient(W * 0.3, H * 0.12, 0, W * 0.3, H * 0.12, Math.hypot(W, H) * 0.62); a.addColorStop(0, 'rgba(255,252,214,.23)'); a.addColorStop(0.5, 'rgba(255,252,214,.05)'); a.addColorStop(1, 'rgba(255,252,214,0)'); g.fillStyle = a; g.fillRect(L, T, R - L, B - T);
  a = g.createRadialGradient(W * 0.46, H * 0.46, Math.min(W, H) * 0.45, W * 0.5, H * 0.5, Math.hypot(W, H) * 0.64); a.addColorStop(0, 'rgba(0,28,24,0)'); a.addColorStop(1, 'rgba(0,28,24,.44)'); g.fillStyle = a; g.fillRect(L, T, R - L, B - T);
  return c;
}

const STEPS = [0.1, 0.2, 0.5, 1, 2, 5, 10];
function mat(g, o, r, v) {
  const { S, k, ox, oy, free, W, H } = o, { L, T, R, B } = v;
  g.fillStyle = grad(g, 0, T, 0, B, '#27a96d', '#1f9c64', '#178354'); g.fillRect(L, T, R - L, B - T);
  g.fillStyle = g.createPattern(matTile(), 'repeat'); g.fillRect(L, T, R - L, B - T);
  const step = STEPS.find((s) => s * k >= 11 * S) || 10, bold = step * 5, bl = free.l + 14 * S, br = free.r - 14 * S, bt = free.t + 14 * S, u0 = (bl - ox) / k, u1 = (br - ox) / k, h1 = (oy - bt) / k;
  const line = (x0, y0, x1, y1) => { g.moveTo(x0, y0); g.lineTo(x1, y1); };
  // outside the printed frame the grid goes on, fainter: the camera may step back, and the cards of the page lie there
  g.save(); g.beginPath(); g.rect(L, T, R - L, v.back - T); g.rect(bl - 4 * S, bt - 4 * S, br - bl + 8 * S, v.back - bt + 4 * S); g.clip('evenodd');
  for (const [s, c] of [[step, PRINT + '.08)'], [bold, PRINT + '.21)']]) {
    g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); for (let i = Math.ceil((L - ox) / k / s); i * s * k <= R - ox; i++) { const x = Math.round(ox + i * s * k) + 0.5; line(x, T, x, v.back); }
    for (let i = 0; i * s * k <= oy - T; i++) { const y = Math.round(oy - i * s * k) + 0.5; line(L, y, R, y); } g.stroke();
  } g.restore();
  g.save(); g.beginPath(); g.rect(bl, bt, br - bl, v.back - bt); g.clip();
  for (const [s, c, w] of [[step, PRINT + '.17)', 1], [bold, PRINT + '.40)', Math.max(1, 1.3 * S)]]) {
    g.strokeStyle = c; g.lineWidth = w; g.beginPath();
    for (let i = Math.ceil(u0 / s); i * s <= u1; i++) { const x = Math.round(ox + i * s * k) + 0.5; line(x, bt, x, v.back); }
    for (let i = 0; i * s <= h1; i++) { const y = Math.round(oy - i * s * k) + 0.5; line(bl, y, br, y); } g.stroke();
  }
  // guide lines at 45 and 60 degrees, and a protractor
  g.strokeStyle = PRINT + '.27)'; g.lineWidth = Math.max(1, 1.1 * S); g.beginPath(); const far = 3000 * S, cx = Math.round(ox) + 0.5;
  for (const [a, b] of [[1, 1], [0.5, 0.866]]) for (const q of [-1, 1]) line(cx, oy, cx + q * far * a, oy - far * b); g.stroke();
  g.beginPath(); for (const R0 of [bold * 2, bold * 4]) { g.moveTo(cx + R0 * k, oy); g.arc(cx, oy, R0 * k, 0, Math.PI, true); } g.stroke();
  g.restore();
  // border and rulers
  for (const [e, w, c] of [[0, 2, '.62)'], [4, 1, '.35)']]) { g.strokeStyle = PRINT + c; g.lineWidth = w * S; g.beginPath(); g.moveTo(bl - e * S, v.back); g.lineTo(bl - e * S, bt - e * S); g.lineTo(br + e * S, bt - e * S); g.lineTo(br + e * S, v.back); g.stroke(); }
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = PRINT + '.80)'; const n = [1, 2, 5, 10].find((s) => s * k >= 34 * S) || 10, tick = Math.max(step, n / 10);
  g.strokeStyle = PRINT + '.7)'; g.lineWidth = Math.max(1, S); g.beginPath();
  for (let i = 1; i * tick * k < oy - bt - 8 * S; i++) { const y = Math.round(oy - i * tick * k) + 0.5, whole = Math.abs((i * tick) / n - Math.round((i * tick) / n)) < 1e-6; line(bl, y, bl + (whole ? 13 : 6) * S, y); } g.stroke();
  g.font = `600 ${12 * S}px ${TEXT}`; for (let i = 1; i * n * k < oy - bt - 14 * S; i++) if (oy - i * n * k < v.back - 6 * S) g.fillText(String(i * n), bl + 17 * S, oy - i * n * k);
  g.beginPath(); for (let i = Math.ceil(u0 / tick); i * tick <= u1; i++) { const x = Math.round(ox + i * tick * k) + 0.5, whole = Math.abs((i * tick) / n - Math.round((i * tick) / n)) < 1e-6; line(x, bt, x, bt + (whole ? 10 : 5) * S); } g.globalAlpha = 0.6; g.stroke(); g.globalAlpha = 1;
  g.textAlign = 'right'; g.fillStyle = PRINT + '.55)'; g.font = `${15 * S}px ${FONT}`; g.fillText('LB·87', br - 12 * S, bt + 26 * S); g.font = `600 ${10 * S}px ${TEXT}`; g.fillText('SELF-HEALING MAT', br - 12 * S, bt + 42 * S);
  for (const [a, b, s] of [[0.7071, 0.7071, '45°'], [0.5, 0.866, '60°']]) { const q = Math.min(((br - cx) / a) * 0.8, ((oy - bt) / b) * 0.88); g.save(); g.translate(cx + q * a, oy - q * b); g.rotate(-Math.atan2(b, a)); g.textAlign = 'center'; g.fillStyle = PRINT + '.55)'; g.font = `600 ${11 * S}px ${TEXT}`; g.fillText(s, 0, -8 * S); g.restore(); }
  // a life of cutting: scars, rubbed places, a ring from a glue pot
  for (let i = 0; i < 40; i++) { const x = L + r() * (R - L), y = T + r() * (v.back - T), a = r() < 0.55 ? (r() - 0.5) * 0.12 : r() * TAU, l = (20 + r() * r() * 260) * S, X = Math.cos(a) * l, Y = Math.sin(a) * l; g.lineWidth = Math.max(0.8, 0.9 * S); g.strokeStyle = 'rgba(0,54,34,.36)'; g.beginPath(); line(x, y, x + X, y + Y); g.stroke(); g.strokeStyle = 'rgba(205,255,222,.17)'; g.beginPath(); line(x + S, y + S, x + X + S, y + Y + S); g.stroke(); }
  for (let i = 0; i < 9; i++) { const x = L + r() * (R - L), y = T + r() * (B - T), q = (60 + r() * 170) * S, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, r() < 0.6 ? 'rgba(206,255,224,.075)' : 'rgba(0,50,34,.09)'); a.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
  const rx = W * (0.1 + r() * 0.8), ry = oy * (0.2 + r() * 0.5), q = (22 + r() * 10) * S; g.strokeStyle = 'rgba(232,255,240,.12)'; g.lineWidth = 3 * S; g.beginPath(); g.arc(rx, ry, q, 0.5, 5.6); g.stroke();
  // the mat runs forward under the plate
  const y = v.front; g.fillStyle = grad(g, 0, y, 0, Math.max(H, y + 60 * S), 'rgba(0,46,30,.16)', 'rgba(255,255,255,.07)'); g.fillRect(L, y, R - L, B - y);
  g.save(); g.beginPath(); g.rect(L, y, R - L, B - y); g.clip(); for (const [s, c] of [[step, PRINT + '.13)'], [bold, PRINT + '.30)']]) { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); const h = B - y; for (let i = Math.floor((L - ox) / k / s) - 20; i * s * k < R - ox + h * 2; i++) { const x = ox + i * s * k; line(x, y, x - (h * DEPTH_X) / DEPTH_Y, B); } for (let i = 1; i * s * k * DEPTH_Y < h; i++) line(L, y + i * s * k * DEPTH_Y, R, y + i * s * k * DEPTH_Y); g.stroke(); } g.restore();
}

// ------------------------------------------------------------ what stands behind the action
function behind(g, o, r, v) {
  const { S, k, ox, oy } = o; g.fillStyle = grad(g, 0, v.back - 34 * S, 0, v.back, 'rgba(0,38,26,0)', 'rgba(0,38,26,.30)'); g.fillRect(v.L, v.back - 34 * S, v.R - v.L, 34 * S);
  const base = oy - v.p.back * 0.62, l = ox + o.occ[0] * k, rr = ox + o.occ[1] * k, tall = clamp(o.t * 0.4, 2.4, 7);
  for (const [from, to] of [[v.L, l - 0.9 * k], [rr + 1.2 * k, v.R]]) {
    let x = from + r() * 1.5 * k; const list = []; while (x < to) { const h = tall * (0.55 + r() * 0.6); list.push([x + h * 0.22 * k, h]); x += h * (0.5 + r() * 0.75) * k; }
    for (const [X, h] of list) if (X + h * 0.24 * k < to || r() < 0.2) tree(g, X, base + (r() - 0.5) * v.p.back * 0.4, h * k, r, S, r() < (o.style === 2 ? 0.2 : 0.4));
  }
}
const LEAF = [['#38611f', '#5f8c2e', '#93b84a'], ['#7a4a14', '#c07a22', '#eeb048'], ['#6b6a2a', '#a3a045', '#d8d27c'], ['#2c5240', '#4d7f62', '#86b394'], ['#8a3a1c', '#c8622f', '#ee9a5c']];
export function tree(g, x, y, h, r, S, warm = false) { // sponge on twisted wire
  const pal = LEAF[warm ? 1 + ((r() * 4) | 0) : r() < 0.6 ? 0 : 3], w = h * (0.26 + r() * 0.08), top = y - h, cy = y - h * 0.62;
  g.fillStyle = 'rgba(0,36,26,.14)'; g.beginPath(); g.ellipse(x + h * 0.2, cy + h * 0.05, w * 0.95, h * 0.36, 0.1, 0, TAU); g.fill();
  g.lineCap = 'round'; const wire = (a, b, c, d, t) => { g.strokeStyle = '#3d2a18'; g.lineWidth = t + 1; g.beginPath(); g.moveTo(a, b); g.quadraticCurveTo((a + c) / 2 + (r() - 0.5) * h * 0.05, (b + d) / 2, c, d); g.stroke(); g.strokeStyle = '#8a6a45'; g.lineWidth = Math.max(0.7, t * 0.4); g.stroke(); };
  const t = Math.max(1.4, h * 0.026); wire(x, y, x + (r() - 0.5) * h * 0.06, y - h * 0.6, t); for (const q of [-1, 1, -0.5, 0.6]) wire(x, y - h * (0.26 + r() * 0.14), x + q * w * 0.7, y - h * (0.5 + r() * 0.2), t * 0.6);
  const lumps = []; for (let i = 0; i < 9; i++) { const a = r() * TAU, q = Math.sqrt(r()); lumps.push([x + Math.cos(a) * w * 0.62 * q, cy + Math.sin(a) * h * 0.25 * q, w * (0.36 + r() * 0.24)]); } lumps.push([x, top + w * 0.4, w * 0.4]);
  const n = clamp(h * 1.1, 60, 420), dot = clamp(h * 0.024, 0.9, 5);
  for (let p = 0; p < 3; p++) { g.fillStyle = pal[p]; g.beginPath(); for (let i = 0; i < n; i++) { const [lx, ly, lr] = lumps[(r() * lumps.length) | 0], a = r() * TAU, q = Math.sqrt(r()) * lr * (p ? 0.92 : 1), X = lx + Math.cos(a) * q - p * lr * 0.13, Y = ly + Math.sin(a) * q - p * lr * 0.16; if (p === 2 && Math.cos(a) + Math.sin(a) > 0.3) continue; const z = dot * (p ? 0.55 + r() * 0.7 : 1 + r()); g.moveTo(X + z, Y); g.arc(X, Y, z, 0, TAU); } g.fill(); }
}
export function person(g, x, y, h, r, wave = 0) { // a white 1:87 figure, straight from the sprue
  const kind = (r() * 5) | 0, q = r() < 0.5 ? -1 : 1, step = 0.05 + r() * 0.07, d = Math.max(0.9, h * 0.035);
  g.fillStyle = 'rgba(16,30,20,.30)'; g.beginPath(); g.ellipse(x + h * 0.13, y - h * 0.01, h * 0.24, h * 0.045, -0.08, 0, TAU); g.fill();
  const P = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * q * h, -p[i + 1] * h); g.closePath(); g.fill(); }, limb = (w, ...p) => { g.lineWidth = w * h; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i] * q * h, -p[i + 1] * h); g.stroke(); };
  const draw = (c) => {
    g.fillStyle = g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round';
    P(-0.075, 0.5, 0.075, 0.5, 0.05 + step, 0.02, step - 0.015, 0.02, 0.005, 0.42, -step - 0.015, 0.02, -step - 0.075, 0.02); P(step - 0.02, 0.03, step + 0.1, 0.03, step + 0.1, 0, step - 0.02, 0); P(-step - 0.08, 0.03, -step + 0.03, 0.03, -step + 0.03, 0, -step - 0.08, 0);
    if (kind === 1) P(-0.08, 0.6, 0.08, 0.6, 0.15, 0.2, -0.15, 0.2); // a skirt
    P(-0.115, 0.8, -0.05, 0.835, 0.05, 0.835, 0.115, 0.8, 0.09, 0.55, kind === 2 ? 0.13 : 0.085, kind === 2 ? 0.3 : 0.46, kind === 2 ? -0.13 : -0.085, kind === 2 ? 0.3 : 0.46, -0.09, 0.55);
    limb(0.055, -0.11, 0.78, -0.155, 0.6, -0.11, 0.45); if (wave) limb(0.055, 0.1, 0.79, 0.2, 0.88, 0.25, 1.02); else limb(0.055, 0.11, 0.78, 0.15, 0.6, 0.19, 0.47);
    if (kind === 3) P(-0.2, 0.44, -0.04, 0.44, -0.04, 0.32, -0.2, 0.32); // a bag
    limb(0.06, 0, 0.82, 0.005, 0.88); g.beginPath(); g.ellipse(q * h * 0.008, -h * 0.925, h * 0.058, h * 0.072, 0, 0, TAU); g.fill(); if (kind > 2) P(-0.09, 0.945, 0.1, 0.945, 0.1, 0.965, 0.06, 0.968, 0.05, 1.02, -0.05, 1.02, -0.055, 0.968, -0.09, 0.965); // a hat
  };
  g.save(); g.translate(x + d, y - d * 0.6); draw('#a39d93'); g.translate(-d * 0.55, d * 0.33); draw('#d5d0c5'); g.translate(-d * 0.45, d * 0.27); draw('#fdfaf3');
  if (h > 26) { g.fillStyle = 'rgba(120,106,96,.22)'; P(q > 0 ? 0.03 : -0.03, 0.8, q > 0 ? 0.1 : -0.1, 0.79, q > 0 ? 0.08 : -0.08, 0.48, q > 0 ? 0.02 : -0.02, 0.48); g.strokeStyle = 'rgba(110,96,90,.45)'; g.lineWidth = Math.max(0.7, h * 0.012); g.beginPath(); g.moveTo(0, -h * 0.8); g.lineTo(0, -h * 0.5); g.stroke(); }
  g.restore();
  if (r() < 0.16) { const X = x + h * 0.42, s = h * 0.3; for (const [o, c] of [[d * 0.7, '#a39d93'], [0, '#fdfaf3']]) { g.fillStyle = c; g.beginPath(); g.roundRect(X + o, y - s * 0.75 - o * 0.6, s, s * 0.36, s * 0.14); for (const u of [0.05, 0.22, 0.7, 0.86]) g.rect(X + s * u + o, y - s * 0.45 - o * 0.6, s * 0.1, s * 0.45); g.roundRect(X + s * 0.86 + o, y - s * 1.08 - o * 0.6, s * 0.38, s * 0.3, s * 0.1); g.rect(X - s * 0.08 + o, y - s * 1.0 - o * 0.6, s * 0.1, s * 0.4); g.fill(); } } // and a dog
}

// ------------------------------------------------------------ the base plate
function flock(g, r, x0, x1, y0, y1, S, dry = 0) {
  const c = dry ? ['#7d8a35', '#a3a548', '#c6c06a', '#5f6d28'] : ['#4f7d22', '#6d9c2f', '#93bd45', '#3b641b']; g.fillStyle = c[1]; g.fillRect(x0, y0, x1 - x0, y1 - y0);
  const n = ((x1 - x0) * (y1 - y0)) / (7 * S * S); for (let p = 0; p < 4; p++) { g.strokeStyle = c[[3, 0, 1, 2][p]]; g.lineWidth = Math.max(0.9, S); g.beginPath(); for (let i = 0; i < n / 4; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0 + 2 * S), l = (2 + r() * 3.4) * S; g.moveTo(x, y); g.lineTo(x + (r() - 0.4) * 2 * S, y - l); } g.stroke(); }
}
function plate(g, o, r, v) {
  const { S, k, ox, oy } = o, { L, R, back, front, p } = v, w = R - L, slant = DEPTH_X / DEPTH_Y, st = o.style ?? 1;
  g.fillStyle = '#d9d5cb'; g.fillRect(L, back, w, front - back);
  const ruled = (y0, y1, step, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); for (let x = L + ((ox - L) % step) - step * 3; x < R + step; x += step) { g.moveTo(x, y1); g.lineTo(x + (y1 - y0) * slant, y0); } g.stroke(); };
  const mid = oy + p.front * 0.44, kerb = 5 * S;
  // behind the building
  if (st === 2 || st === 3 || st === 6) { g.fillStyle = st === 2 ? '#c5b08c' : st === 3 ? '#b7b0a2' : '#c9c6be'; g.fillRect(L, back, w, oy - back); }
  if (st === 5) gravel(g, r, L, R, back, oy, S); else flock(g, r, L, R, back, st === 2 || st === 3 || st === 6 ? back + (oy - back) * 0.45 : oy + 1, S, st === 2);
  // before it
  if (st === 0 || st === 4) { flock(g, r, L, R, oy - 2 * S, st === 0 ? front - 10 * S : mid, S); }
  if (st === 1 || st === 4 || st === 6 || st === 7) {
    const y0 = st === 4 ? mid : oy - 2 * S; g.fillStyle = grad(g, 0, y0, 0, front, '#dcd8ce', '#c8c4ba'); g.fillRect(L, y0, w, front - y0); const s = clamp(0.8 * k, 16 * S, 60 * S);
    if (st !== 4) { ruled(y0, mid, s, 'rgba(70,64,60,.32)', S); g.fillStyle = 'rgba(70,64,60,.28)'; g.fillRect(L, oy + (mid - oy) * 0.46, w, S); for (let x = L; x < R; x += s) if (r() < 0.3) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.22)' : 'rgba(80,60,50,.10)'; const h = mid - y0; g.beginPath(); g.moveTo(x, mid); g.lineTo(x + s, mid); g.lineTo(x + s + h * slant, y0); g.lineTo(x + h * slant, y0); g.fill(); } }
    g.fillStyle = '#efece4'; g.fillRect(L, mid, w, kerb * 0.6); g.fillStyle = '#9d988e'; g.fillRect(L, mid + kerb * 0.6, w, kerb * 0.7); ruled(mid, mid + kerb * 1.3, s * 1.4, 'rgba(70,64,60,.4)', S);
    const ry = mid + kerb * 1.3, rh = front - ry; g.fillStyle = grad(g, 0, ry, 0, front, '#4a4c54', '#5d5f68'); g.fillRect(L, ry, w, rh); for (let i = 0; i < (w * rh) / (9 * S * S); i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.22)'; g.fillRect(L + r() * w, ry + r() * rh, 1.2 * S, 1.2 * S); }
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(L, ry, w, 2 * S); g.fillStyle = 'rgba(250,246,232,.85)'; const D = 34 * S, y = ry + rh * 0.56, dh = Math.max(2 * S, rh * 0.12); for (let x = L; x < R; x += D * 2) { g.beginPath(); g.moveTo(x, y + dh); g.lineTo(x + D, y + dh); g.lineTo(x + D + dh * slant, y); g.lineTo(x + dh * slant, y); g.fill(); }
  }
  if (st === 2) { // a plank quay and resin water
    const y0 = oy - 2 * S; g.fillStyle = '#c79a5f'; g.fillRect(L, y0, w, mid - y0); const s = clamp(0.3 * k, 8 * S, 26 * S); for (let x = L; x < R; x += s) { g.fillStyle = `rgba(${r() < 0.5 ? '90,52,18' : '255,232,190'},${r() * 0.24})`; const h = mid - y0; g.beginPath(); g.moveTo(x, mid); g.lineTo(x + s, mid); g.lineTo(x + s + h * slant, y0); g.lineTo(x + h * slant, y0); g.fill(); } ruled(y0, mid, s, 'rgba(66,34,10,.55)', S); g.fillStyle = '#e6bd80'; g.fillRect(L, mid, w, 2 * S); g.fillStyle = '#6f4418'; g.fillRect(L, mid + 2 * S, w, 5 * S);
    const y = mid + 7 * S; g.fillStyle = grad(g, 0, y, 0, front, '#1d6f93', '#3aa7c4'); g.fillRect(L, y, w, front - y); for (let i = 0; i < w / (7 * S); i++) { g.strokeStyle = r() < 0.6 ? 'rgba(220,250,255,.5)' : 'rgba(8,54,84,.35)'; g.lineWidth = S; const x = L + r() * w, Y = y + r() * (front - y), l = (5 + r() * 16) * S; g.beginPath(); g.moveTo(x, Y); g.quadraticCurveTo(x + l / 2, Y - 3 * S, x + l, Y); g.stroke(); } g.fillStyle = 'rgba(0,30,50,.35)'; g.fillRect(L, y, w, 3 * S);
  }
  if (st === 3) { // cobbles
    const y0 = oy - 2 * S; g.fillStyle = '#6f685e'; g.fillRect(L, y0, w, front - y0); const h = clamp(0.24 * k, 6 * S, 11 * S); for (let i = 0, y = y0; y < front - 3 * S; y += h, i++) for (let x = L - (i % 2) * h; x < R; x += h * 1.7) { const t = r(); g.fillStyle = t < 0.3 ? '#b5ac9d' : t < 0.6 ? '#a1998b' : t < 0.8 ? '#c4bcae' : '#a8947a'; g.beginPath(); g.roundRect(x + 0.7 * S, y + 0.7 * S, h * 1.7 - 1.4 * S, h - 1.4 * S, h * 0.35); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + h * 0.4, y + 1.2 * S, h, S); }
  }
  if (st === 5) { // ballast and a siding
    gravel(g, r, L, R, oy - 2 * S, front, S); const y1 = oy + p.front * 0.42, y2 = oy + p.front * 0.74, s = clamp(0.5 * k, 14 * S, 34 * S); g.lineWidth = s * 0.42; for (const [c, q] of [['rgba(20,12,6,.45)', 2 * S], ['#7c5530', 0]]) { g.strokeStyle = c; g.beginPath(); for (let x = L - 40 * S; x < R; x += s) { g.moveTo(x + q, y2 + 5 * S + q); g.lineTo(x + q + (y2 - y1 + 10 * S) * slant, y1 - 5 * S + q); } g.stroke(); }
    for (const y of [y1, y2]) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(L, y + 3 * S, w, 2 * S); g.fillStyle = '#6a4326'; g.fillRect(L, y, w, 3.4 * S); g.fillStyle = '#eef0f2'; g.fillRect(L, y - S, w, 1.8 * S); }
  }
  if (st === 0) { const y0 = front - 10 * S; g.fillStyle = '#e4d6b4'; g.fillRect(L, y0, w, 10 * S); ruled(y0, front, 22 * S, 'rgba(90,70,40,.4)', S); g.fillStyle = 'rgba(60,40,10,.3)'; g.fillRect(L, y0, w, 1.5 * S); for (let i = 0; i < w / (26 * S); i++) { const x = L + r() * w, y = oy + 4 * S + r() * (front - oy - 18 * S); g.fillStyle = ['#ffffff', '#ffd84a', '#f58aa0'][(r() * 3) | 0]; g.beginPath(); for (let j = 0; j < 3; j++) { const X = x + r() * 7 * S, Y = y + r() * 4 * S; g.moveTo(X + 1.6 * S, Y); g.arc(X, Y, 1.6 * S, 0, TAU); } g.fill(); } }
  // little people far left and right
  const l = ox + o.occ[0] * k, q = ox + o.occ[1] * k, ph = clamp(1.15 * k, 15 * S, 78 * S), crowd = (from, to) => { if (to - from < ph * 0.6) return; const n = clamp(Math.round((to - from) / (ph * 1.8)), 1, 5); for (let i = 0; i < n; i++) person(g, from + ((i + 0.2 + r() * 0.6) * (to - from)) / n, oy + (r() * 0.5 - 0.25) * Math.min(p.front * 0.4, 14 * S), ph * (0.92 + r() * 0.16), r, r() < 0.4 ? 1 : 0); };
  crowd(Math.max(0, L + ph), l - 2.2 * k); crowd(q + 2.4 * k, Math.min(o.W, R - ph));
  // chipboard edge
  const e = front; g.fillStyle = grad(g, 0, e, 0, e + p.thick, '#cfc9bd', '#a59e92'); g.fillRect(L, e, w, p.thick); for (let i = 0; i < w / (1.6 * S); i++) { const t = r(); g.fillStyle = t < 0.4 ? 'rgba(92,80,66,.40)' : t < 0.75 ? 'rgba(244,238,224,.62)' : 'rgba(150,118,80,.45)'; g.fillRect(L + r() * w, e + 1.5 * S + r() * (p.thick - 3 * S), (1.5 + r() * 6) * S, (0.8 + r() * 1.3) * S); }
  g.fillStyle = '#fbf8f0'; g.fillRect(L, e - S, w, 2 * S); g.fillStyle = 'rgba(50,40,34,.5)'; g.fillRect(L, e + p.thick - 1.5 * S, w, 1.5 * S);
  g.fillStyle = grad(g, 0, e + p.thick, 0, e + p.thick + 20 * S, 'rgba(0,30,20,.52)', 'rgba(0,30,20,.16)', 'rgba(0,30,20,0)'); g.fillRect(L, e + p.thick, w, 20 * S);
  g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(L, back, w, S);
}
function gravel(g, r, x0, x1, y0, y1, S) { g.fillStyle = '#a89f92'; g.fillRect(x0, y0, x1 - x0, y1 - y0); const n = ((x1 - x0) * (y1 - y0)) / (9 * S * S), c = ['#7b7268', '#c9c1b4', '#8f8478', '#ddd6ca', '#6a6158']; for (let p = 0; p < 5; p++) { g.fillStyle = c[p]; g.beginPath(); for (let i = 0; i < n / 5; i++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0), q = (0.8 + r() * 1.3) * S; g.moveTo(x + q, y); g.arc(x, y, q, 0, TAU); } g.fill(); } }

// ------------------------------------------------------------ tools lying on the mat in front
function tools(g, o, r, y0) {
  const { S, W, H } = o; if (H - y0 < 18 * S) return; const y = y0 + 27 * S, list = [[pencil, 250, 13, 0.035], [steel, 400, 30, 0.018], [knife, 210, 15, 0.05], [pins, 90, 26, 0], [pencil, 170, 12, 0.06, '#d8432f']]; const from = r() < 0.5 ? 0 : 1; const pick = from ? [list[1], list[3], list[0]] : [list[0], list[2], list[1]]; if (r() < 0.4) pick[1] = list[4]; if (r() < 0.5) pick.reverse();
  const L = Math.max(o.free.l + 20 * S, 0), room = Math.min(W, o.free.r) - L, sum = pick.reduce((a, t) => a + t[1] * S, 0); if (sum > room * 0.95) pick.length = 1; const gap = (room - pick.reduce((a, t) => a + t[1] * S, 0)) / pick.length; let x = L;
  for (const [f, l, h, tilt, c] of pick) { g.save(); g.translate(x + gap * (0.2 + r() * 0.6), y + r() * 9 * S); g.rotate((r() - 0.5) * 2 * tilt); f(g, l * S, h * S, c === undefined ? S : c); g.restore(); x += l * S + gap; }
}
function pins(g, w, h, S) { // spare map pins, dropped on the mat
  const r = rng(w | 0); for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h, a = r() * TAU, l = 19 * S; g.strokeStyle = 'rgba(0,34,22,.35)'; g.lineWidth = 2 * S; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + 2 * S, y + 4 * S); g.lineTo(x + Math.cos(a) * l + 2 * S, y + Math.sin(a) * l * 0.6 + 4 * S); g.stroke(); g.strokeStyle = '#dfe5ea'; g.lineWidth = 1.5 * S; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.6); g.stroke(); const q = g.createRadialGradient(x - 2 * S, y - 2 * S, 0, x, y, 6.5 * S); q.addColorStop(0, '#ffb9a4'); q.addColorStop(0.3, '#f0432c'); q.addColorStop(1, '#8a0f08'); g.fillStyle = q; g.beginPath(); g.arc(x, y, 6 * S, 0, TAU); g.fill(); }
}
function drop(g, w, h, q) { g.fillStyle = 'rgba(0,34,22,.24)'; for (const d of [0.8, 0.45]) { g.beginPath(); g.roundRect(q * d, q * d, w, h, h * 0.3); g.fill(); } }
export function pencil(g, L, h, c) { if (typeof c !== 'string') c = '#e8b820'; drop(g, L, h, h * 0.8); const tip = h * 2; for (const [a, b, q] of [[0, 0.3, lighter(c, 0.4)], [0.3, 0.68, c], [0.68, 1, darker(c, 0.3)]]) { g.fillStyle = q; g.fillRect(h * 1.7, a * h, L - tip - h * 1.7, (b - a) * h + 0.4); } g.fillStyle = '#e58a8f'; g.beginPath(); g.roundRect(0, 0, h * 1.2, h, h * 0.25); g.fill(); g.fillStyle = grad(g, 0, 0, 0, h, '#f4f0e6', '#b9b4aa', '#77726a'); g.fillRect(h * 0.9, 0, h * 0.9, h); g.fillStyle = grad(g, 0, 0, 0, h, '#f8dfae', '#c69a5d'); g.beginPath(); g.moveTo(L - tip, 0); g.lineTo(L, h / 2); g.lineTo(L - tip, h); g.fill(); g.fillStyle = '#2b2b33'; g.beginPath(); g.moveTo(L - tip * 0.34, h * 0.33); g.lineTo(L, h / 2); g.lineTo(L - tip * 0.34, h * 0.67); g.fill(); g.fillStyle = 'rgba(40,20,0,.75)'; g.font = `600 ${h * 0.55}px ${TEXT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('LOAD BEARING  2B', h * 3, h * 0.53); }
function steel(g, L, h, S) { drop(g, L, h, 7 * S); g.fillStyle = grad(g, 0, 0, L, h * 1.2, '#dfe4e8', '#f8fafb', '#b4bbc2', '#e9edf0', '#a7aeb6'); g.fillRect(0, 0, L, h); g.fillStyle = '#fff'; g.fillRect(0, 0, L, S); g.fillStyle = 'rgba(40,50,60,.5)'; g.fillRect(0, h - S, L, S); g.strokeStyle = '#2d343c'; g.lineWidth = S * 0.8; g.beginPath(); const s = 5 * S; for (let i = 1; i * s < L - 4 * S; i++) { g.moveTo(i * s, 0); g.lineTo(i * s, (i % 10 ? (i % 5 ? 4.5 : 7) : 10) * S); } g.stroke(); g.fillStyle = '#2d343c'; g.font = `600 ${9 * S}px ${TEXT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = 10; i * s < L; i += 10) g.fillText(String(i / 10), i * s, 16 * S); }
export function knife(g, L, h) { drop(g, L, h, h * 0.7); const b = L * 0.3; g.fillStyle = grad(g, 0, 0, 0, h, '#fdfefe', '#c3cad1', '#8d959e'); g.beginPath(); g.moveTo(0, h * 0.78); g.lineTo(b * 0.75, h * 0.14); g.lineTo(b, h * 0.2); g.lineTo(b, h * 0.8); g.fill(); g.strokeStyle = 'rgba(40,50,60,.7)'; g.lineWidth = 1; g.stroke(); g.fillStyle = grad(g, 0, 0, 0, h, '#f7f9fa', '#aab2ba', '#5f6770', '#9aa2aa'); g.beginPath(); g.roundRect(b * 0.92, 0, L - b * 0.92, h, h * 0.4); g.fill(); g.strokeStyle = 'rgba(30,36,44,.45)'; g.beginPath(); for (let x = b * 1.1; x < b * 1.75; x += h * 0.22) { g.moveTo(x, h * 0.06); g.lineTo(x + h * 0.1, h * 0.94); } g.stroke(); g.fillStyle = '#d94434'; g.beginPath(); g.roundRect(L * 0.72, 0, L * 0.28, h, h * 0.4); g.fill(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(L * 0.72, h * 0.18, L * 0.25, h * 0.14); }
