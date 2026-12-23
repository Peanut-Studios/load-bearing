// The model maker's cupboard: colour helpers, seeded random, and the material textures (painted in code).
export function rng(seed) {
  let a = seed >>> 0 || 1;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const hash = (a, b = 0) => { let h = Math.imul(a + 0x9e37, 0x85ebca6b) ^ Math.imul(b + 0x7f4a, 0xc2b2ae35); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; };
export function strHash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
export function cv(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const parsed = new Map();
export function rgb(hex) {
  let c = parsed.get(hex);
  if (!c) { let h = hex.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); c = [n >> 16, (n >> 8) & 255, n & 255]; parsed.set(hex, c); }
  return c;
}
export function mix(a, b, t) { const p = rgb(a), q = rgb(b), h = (i) => Math.round(clamp(p[i] + (q[i] - p[i]) * t, 0, 255)).toString(16).padStart(2, '0'); return '#' + h(0) + h(1) + h(2); }
export const lighter = (c, t) => mix(c, '#fffaf0', t);
export const darker = (c, t) => mix(c, '#1c1208', t);
export const alpha = (c, a) => { const p = rgb(c); return `rgba(${p[0]},${p[1]},${p[2]},${a})`; };

// base: the front. top, side: faces that look up and right. pale: a fresh break.
export const LOOK = {
  balsa: { base: '#eac88b', top: '#fae6ba', side: '#a87840', pale: '#fff0cd', line: '#5d3d18' },
  card: { base: '#c8965c', top: '#e3bd8b', side: '#80562c', pale: '#ecd0a6', line: '#472c10' },
  board: { base: '#f5f1e8', top: '#ffffff', side: '#a3a5ab', pale: '#d9dde2', line: '#55555c' },
  cork: { base: '#b36b3e', top: '#d59563', side: '#6a3819', pale: '#e0a878', line: '#3c1d0a' },
  acrylic: { base: '#8fd0ea', top: '#dcf5ff', side: '#4c9cc0', pale: '#f2fcff', line: '#1f6283' },
  brass: { base: '#d9a93a', top: '#ffeaa0', side: '#80590f', pale: '#fff2bd', line: '#472f04' },
  lead: { base: '#4a4d55', top: '#8b909b', side: '#25272d', pale: '#a0a4ad', line: '#0d0e12' },
};
export const PAINT = { red: '#d94434', blue: '#3576b8', yellow: '#f0bd33', white: '#f7f3ea', green: '#4d8a4f', black: '#3a3a40', orange: '#e8823a', pink: '#eb8fa6', grey: '#a9adb2', gray: '#a9adb2', cream: '#f2e3bf', brown: '#8a5a36', teal: '#2f9a96', purple: '#7a5aa5', silver: '#cfd4d9', gold: '#d9a93a', navy: '#2c3f63', mint: '#a8dcc4', sky: '#9fd0ea', beige: '#dfcba4' };
export const paint = (c, d = '#d94434') => PAINT[c] || (/^#[0-9a-f]{3,6}$/i.test(c || '') ? c : d);

// Six shades of one colour for the side faces: 0 turned away from the lamp, 5 facing it.
const tones = new Map();
export function tone(look) {
  const key = look.top + look.side;
  let t = tones.get(key);
  if (!t) { t = [darker(look.side, 0.3), look.side, mix(look.side, look.top, 0.3), mix(look.side, look.top, 0.62), look.top, lighter(look.top, 0.45)]; tones.set(key, t); }
  return t;
}
export const lookOf = (hex) => ({ base: hex, top: lighter(hex, 0.38), side: darker(mix(hex, '#3a3040', 0.12), 0.36), pale: lighter(hex, 0.7), line: darker(hex, 0.72) });

function noise(c, amt, seed, tint = 0) { // fine paper grain on every pixel
  const g = c.getContext('2d'), im = g.getImageData(0, 0, c.width, c.height), d = im.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n * (1 - tint); }
  g.putImageData(im, 0, 0);
}
export { noise };
const TW = 640, THt = 256;
function wrap(g, fn) { fn(); g.save(); g.translate(-TW, 0); fn(); g.restore(); }

function balsa(g, r, s) {
  g.fillStyle = LOOK.balsa.base; g.fillRect(0, 0, TW, THt);
  for (let i = 0; i < 26; i++) { const y = r() * THt, h = (4 + r() * 22) * s; g.fillStyle = r() < 0.5 ? 'rgba(255,240,205,.35)' : 'rgba(196,142,72,.20)'; g.fillRect(0, y, TW, h); }
  g.lineCap = 'round';
  for (let i = 0; i < 620; i++) {
    const x = r() * TW, y = r() * THt, l = (40 + r() * 260) * Math.max(0.6, s), w = (0.5 + r() * 0.9) * Math.max(0.8, s), k = r();
    g.strokeStyle = k < 0.55 ? `rgba(150,96,38,${0.10 + r() * 0.20})` : k < 0.9 ? 'rgba(255,246,220,.38)' : 'rgba(110,64,20,.34)'; g.lineWidth = w;
    const d = (r() - 0.5) * 3 * s; wrap(g, () => { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + d, x + l, y + d * 0.4); g.stroke(); });
  }
  for (let i = 0; i < 240; i++) { g.fillStyle = 'rgba(120,72,24,.35)'; g.fillRect(r() * TW, r() * THt, (2 + r() * 7) * s, Math.max(0.7, 0.8 * s)); }
}
function card(g, r, s) {
  g.fillStyle = LOOK.card.base; g.fillRect(0, 0, TW, THt);
  const p = Math.max(3, Math.round(6 * s)); // the flutes show through the paper
  for (let x = 0; x < TW; x += p) { const a = g.createLinearGradient(x, 0, x + p, 0); a.addColorStop(0, 'rgba(90,52,18,.17)'); a.addColorStop(0.5, 'rgba(255,225,180,.13)'); a.addColorStop(1, 'rgba(90,52,18,.17)'); g.fillStyle = a; g.fillRect(x, 0, p, THt); }
  for (let i = 0; i < 900; i++) { const x = r() * TW, y = r() * THt, a = r() * 6.3, l = (2 + r() * 8) * s; g.strokeStyle = r() < 0.6 ? 'rgba(92,54,20,.22)' : 'rgba(255,232,196,.30)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * 0.5); g.stroke(); }
}
function board(g, r, s) {
  g.fillStyle = LOOK.board.base; g.fillRect(0, 0, TW, THt);
  for (let i = 0; i < 90; i++) { const x = r() * TW, y = r() * THt, q = (20 + r() * 70) * s, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, r() < 0.5 ? 'rgba(255,255,255,.35)' : 'rgba(205,196,178,.16)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(x - q, y - q, 2 * q, 2 * q); }
  for (let i = 0; i < 420; i++) { const x = r() * TW, y = r() * THt; g.strokeStyle = 'rgba(150,140,120,.16)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 14 * s, y + (r() - 0.5) * 9 * s); g.stroke(); }
}
function cork(g, r, s) {
  g.fillStyle = LOOK.cork.base; g.fillRect(0, 0, TW, THt);
  const cols = ['rgba(96,46,20,.55)', 'rgba(232,170,116,.50)', 'rgba(142,78,42,.55)', 'rgba(214,142,88,.45)', 'rgba(66,30,12,.55)'];
  for (let i = 0; i < 3800; i++) { const x = r() * TW, y = r() * THt, q = (0.6 + r() * r() * 3.4) * Math.max(0.55, s); g.fillStyle = cols[(r() * 5) | 0]; g.beginPath(); g.ellipse(x, y, q * (0.7 + r()), q, r() * 3, 0, 6.3); g.fill(); }
}
function acrylic(g, r) {
  g.clearRect(0, 0, TW, THt); g.fillStyle = 'rgba(138,206,236,.52)'; g.fillRect(0, 0, TW, THt);
  for (let i = 0; i < 9; i++) { const x = r() * TW, w = 14 + r() * 50; g.fillStyle = `rgba(255,255,255,${0.10 + r() * 0.14})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w - THt, THt); g.lineTo(x - THt, THt); g.fill(); }
}
function brass(g, r) {
  g.fillStyle = LOOK.brass.base; g.fillRect(0, 0, TW, THt);
  for (let i = 0; i < 2600; i++) { const x = r() * TW, y = r() * THt, l = 20 + r() * 160; g.fillStyle = r() < 0.5 ? 'rgba(255,240,176,.20)' : 'rgba(112,74,8,.17)'; wrap(g, () => g.fillRect(x, y, l, 0.8)); }
}
function lead(g, r) { g.fillStyle = LOOK.lead.base; g.fillRect(0, 0, TW, THt); for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.14)'; g.beginPath(); g.arc(r() * TW, r() * THt, 1 + r() * 5, 0, 7); g.fill(); } }
const MAKE = { balsa, card, board, cork, acrylic, brass, lead };
const cache = new Map();
export function texture(mat, k) { // k: pixels per world unit; the grain gets finer when the building is far away
  const s = k > 75 ? 1.5 : k > 45 ? 1.05 : k > 24 ? 0.75 : 0.5, key = mat + s;
  let c = cache.get(key);
  if (!c) { c = cv(TW, THt); const g = c.getContext('2d', { willReadFrequently: true }); MAKE[mat](g, rng(strHash(mat)), s); if (mat !== 'acrylic') noise(c, mat === 'cork' ? 26 : mat === 'brass' ? 9 : 12, 5, 0.1); cache.set(key, c); }
  return c;
}
// Fills a rectangle with a material, grain along the longer side.
export function fillMat(g, mat, x, y, w, h, k, r, along = w >= h) {
  const t = texture(mat, k), ox = r() * TW, oy = r() * THt, p = g.createPattern(t, 'repeat');
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  if (along || mat === 'cork' || mat === 'board' || mat === 'card') { g.translate(x - ox, y - oy); g.fillStyle = p; g.fillRect(ox, oy, w, h); }
  else { g.translate(x + w, y); g.rotate(Math.PI / 2); g.translate(-ox, -oy); g.fillStyle = p; g.fillRect(ox, oy, h, w); }
  g.restore();
}
