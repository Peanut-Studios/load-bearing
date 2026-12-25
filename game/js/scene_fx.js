// Everything that flies: cotton wool smoke, tissue paper flames, splinters, confetti, bubbles. Capped, no blur, no
// filters. Positions are in world units, so the camera may move while they live.
import { cv, rng, clamp, mix, LOOK } from './scene_tex.js';
import { skinOf } from './scene_model.js';
import { FONT, grad } from './scene_skins.js';

const TAU = Math.PI * 2, MAX_PUFF = 76, MAX_BIT = 320, R = rng(99);
const puffs = [], dusts = [], flames = [], tints = []; // tints: coloured smoke, painted the first time it is needed
let flash = null, glow = null;
function cotton(seed, lo, mid, hi) {
  const N = 168, c = cv(N, N), g = c.getContext('2d'), r = rng(seed), m = N / 2, lumps = [];
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + r() * 0.5, q = N * (0.17 + r() * 0.09); lumps.push([m + Math.cos(a) * q, m + Math.sin(a) * q * 0.88, N * (0.145 + r() * 0.075)]); } lumps.push([m, m, N * 0.27]);
  g.lineCap = 'round'; // loose fibres first
  for (let i = 0; i < 150; i++) { const [x, y, q] = lumps[(r() * lumps.length) | 0], a = r() * TAU; g.strokeStyle = `rgba(255,255,255,${0.12 + r() * 0.3})`; g.lineWidth = 0.6 + r() * 0.9; g.beginPath(); const X = x + Math.cos(a) * q * 0.9, Y = y + Math.sin(a) * q * 0.9, l = q * (0.25 + r() * 0.4), b = a + (r() - 0.5) * 1.8; g.moveTo(X, Y); g.quadraticCurveTo(X + Math.cos(a) * l * 0.6, Y + Math.sin(a) * l * 0.6, X + Math.cos(b) * l, Y + Math.sin(b) * l); g.stroke(); }
  for (const [x, y, q] of lumps) { const a = g.createRadialGradient(x, y, q * 0.6, x, y, q * 1.12); a.addColorStop(0, lo); a.addColorStop(0.75, lo); a.addColorStop(1, 'rgba(200,205,214,0)'); g.fillStyle = a; g.beginPath(); g.arc(x, y, q * 1.12, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'source-atop';
  for (const [x, y, q] of lumps) { const a = g.createRadialGradient(x - q * 0.3, y - q * 0.38, 0, x - q * 0.12, y - q * 0.15, q * 1.05); a.addColorStop(0, hi); a.addColorStop(0.5, mid); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.beginPath(); g.arc(x, y, q * 1.05, 0, TAU); g.fill(); }
  for (let i = 0; i < 260; i++) { const a = r() * TAU, q = Math.sqrt(r()) * N * 0.36, x = m + Math.cos(a) * q, y = m + Math.sin(a) * q, l = 5 + r() * 13, b = r() * TAU; g.strokeStyle = r() < 0.62 ? 'rgba(255,255,255,.42)' : 'rgba(116,126,146,.17)'; g.lineWidth = 0.7 + r() * 0.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(b) * l, y + Math.sin(b) * l, x + Math.cos(b + 1.6) * l, y + Math.sin(b + 1.6) * l); g.stroke(); }
  return c;
}
function flame(seed) { // a tongue of tissue paper, root at the bottom
  const r = rng(seed), w = 72, h = 108, c = cv(w, h), g = c.getContext('2d'), cols = [['#d92f1c', 1], ['#f4691f', 0.78], ['#ffb21e', 0.55], ['#ffe875', 0.3]], bend = (r() - 0.5) * 18;
  for (const [col, s] of cols) { const X = w / 2, H = h * (0.28 + 0.7 * s), W = w * 0.46 * s, j = () => (r() - 0.5) * 7 * s; g.fillStyle = col; g.globalAlpha = 0.93; g.beginPath(); g.moveTo(X, h); g.bezierCurveTo(X - W * 1.25 + j(), h - H * 0.1, X - W * 1.1 + j(), h - H * 0.5, X - W * 0.4 + j(), h - H * 0.66); g.lineTo(X - W * 0.34 + j(), h - H * 0.55); g.lineTo(X + bend * s, h - H); g.lineTo(X + W * 0.3 + j(), h - H * 0.58); g.lineTo(X + W * 0.62 + j(), h - H * 0.74); g.bezierCurveTo(X + W * 1.2 + j(), h - H * 0.45, X + W * 1.2 + j(), h - H * 0.08, X, h); g.fill(); }
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 13; i++) { const x = w * (0.2 + r() * 0.6), y = h * (0.25 + r() * 0.7), l = 8 + r() * 24; g.strokeStyle = i % 2 ? 'rgba(255,255,255,.42)' : 'rgba(130,20,0,.28)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 9, y - l); g.stroke(); }
  return c;
}
function radial(...st) { const c = cv(128, 128), g = c.getContext('2d'), a = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [o, col] of st) a.addColorStop(o, col); g.fillStyle = a; g.fillRect(0, 0, 128, 128); return c; }
export function warmUp() {
  if (puffs.length) return;
  for (let i = 0; i < 5; i++) { puffs.push(cotton(11 + i, '#c3cbd6', 'rgba(250,251,253,.95)', '#ffffff')); dusts.push(cotton(31 + i, 'rgba(214,204,186,.86)', 'rgba(242,235,220,.8)', 'rgba(255,250,240,.9)')); }
  for (let i = 0; i < 6; i++) flames.push(flame(50 + i));
  flash = radial([0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,252,226,.95)'], [0.65, 'rgba(255,226,130,.45)'], [1, 'rgba(255,200,90,0)']); glow = radial([0, 'rgba(255,70,30,.85)'], [0.4, 'rgba(255,50,20,.38)'], [1, 'rgba(255,40,10,0)']);
}
function tinted() { if (!tints.length) [['#f08db5', '#ffd3e3'], ['#7cc3ee', '#d3edff'], ['#f3cd55', '#fff1bd'], ['#f08db5', '#ffd3e3'], ['#7cc3ee', '#d3edff']].forEach(([lo, mid], i) => tints.push(cotton(11 + i, lo, mid, '#ffffff'))); return tints; }
// Cotton in many sizes, so that a frame only copies pictures and never scales or turns them.
const mips = new Map();
function wool(set, i, s) { const n = Math.round(Math.log(s / 10) / 0.12); if (n < 0) return null; const key = (set === dusts ? 1000 : set === tints ? 2000 : 0) + i * 100 + n; let c = mips.get(key); if (!c) { const q = Math.round(10 * Math.exp(n * 0.12)); c = cv(q, q); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.translate(q / 2, q / 2); g.rotate(n * 0.4 + i); const z = q / 168; g.scale(z, z); g.drawImage(set[i], -84, -84); mips.set(key, c); } return c; }
// The bang: tissue paper flames in stop motion, seven pictures for each of three bangs. R: reach in pixels.
const bangs = new Map();
function bang(R, v, f) {
  const key = `${Math.round(R / 4)}|${v}|${f}`; let c = bangs.get(key); if (c) return c; if (bangs.size > 120) bangs.clear();
  const grow = [0.62, 1, 1.12, 1.02, 0.82, 0.58, 0.32][f], N = Math.ceil(R * 3.5), g = (c = cv(N, N)).getContext('2d'), r = rng(v * 71 + 5); g.imageSmoothingQuality = 'high'; g.translate(N / 2, N / 2);
  const tongue = (a, l, w, i) => { g.save(); g.rotate(a + Math.PI / 2); g.scale((w * R) / 72, (l * R) / 108); g.drawImage(flames[i % 6], -36, -106); g.restore(); };
  g.globalAlpha = 0.4; g.fillStyle = 'rgba(40,10,0,.5)'; g.beginPath(); g.arc(R * 0.06, R * 0.1, R * 0.7 * grow, 0, TAU); g.fill(); g.globalAlpha = 1;
  const n = 15; for (let ring = 0; ring < 2; ring++) for (let i = 0; i < n; i++) { const a = ((i + r() * 0.9) / n) * TAU + ring * 0.2, big = r(), up = 1 + 0.28 * -Math.sin(a); tongue(a + ((f % 3) - 1) * 0.05, grow * up * (ring ? 0.62 + big * 0.4 : 0.85 + big * big * 0.8), (ring ? 0.5 : 0.62) * (0.7 + r() * 0.6) * (0.6 + 0.4 * grow), ((r() * 6) | 0) + f); }
  if (f < 5) { const q = R * [0.62, 0.7, 0.55, 0.4, 0.24][f]; g.fillStyle = '#ffe06a'; star(g, q * 1.15, r, 11); g.fillStyle = '#fff8dc'; star(g, q * 0.8, r, 9); }
  bangs.set(key, c); return c;
}
function star(g, q, r, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI + r() * 0.12, l = q * (i % 2 ? 0.66 : 0.9 + r() * 0.35); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); } g.closePath(); g.fill(); }
export const prepareBang = (R) => { warmUp(); for (let v = 0; v < 3; v++) for (let f = 0; f < 7; f++) bang(R, v, f); };
const CONFETTI = ['#fbf7ee', '#ffcf3f', '#e8452f', '#f59a2d', '#7fd0e6', '#fbf7ee'];
const out = (t) => 1 - (1 - t) * (1 - t) * (1 - t);

export class Fx {
  constructor() { warmUp(); this.clear(); }
  clear() { this.big = []; this.bits = []; this.marks = []; this.shake = 0; this.sx = 0; this.sy = 0; this.phase = 0; this.room = 0; }
  get busy() { return this.big.length + this.bits.length + this.marks.length > 0 || this.shake > 0.3; }
  bit(x, y, w, h, c, v, up = 1, life = 1.1) { if (this.bits.length >= MAX_BIT) return; const a = R() * TAU, q = v * (0.3 + R()); this.bits.push({ x, y, w, h, c, vx: Math.cos(a) * q, vy: Math.sin(a) * q + up * v * 0.6, a: R() * 3, va: (R() - 0.5) * 16, age: 0, life: life * (0.7 + R() * 0.7), fall: 14 }); }
  puff(x, y, s, vx, vy, life, dust, late = 0) { if (this.big.length >= (this.light ? 44 : MAX_PUFF)) { const i = this.big.findIndex((p) => p.kind === 'puff' && p.age > p.life * 0.5); if (i < 0) return; this.big.splice(i, 1); } this.big.push({ kind: 'puff', set: dust ? dusts : this.tint ? tinted() : puffs, i: (R() * 5) | 0, x, y, s, vx, vy, a: R() * TAU, va: (R() - 0.5) * 0.5, age: -late, life }); }
  blast(e, k) {
    const q = e.radius, u = q * 0.62; this.big.push({ kind: 'flash', x: e.x, y: e.y, s: q * 2.6, age: 0, life: 0.13, vx: 0, vy: 0, a: 0, va: 0 });
    this.big.push({ kind: 'bang', i: (this.count = (this.count || 0) + 1) % 3, x: e.x, y: e.y, s: q, vx: 0, vy: 0, a: 0, va: 0, age: 0, life: 0.52 });
    const n = 13; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + R(), v = u * (1.6 + R() * 2.4); this.puff(e.x + Math.cos(a) * u * 0.3, e.y + Math.sin(a) * u * 0.3, u * (1.05 + R() * 0.9), Math.cos(a) * v, Math.sin(a) * v * 0.8 + u * 0.9, 1.5 + R() * 1.5, false, 0.05 + R() * 0.16); }
    const b = 3.2 / k; for (let i = 0; i < 26; i++) this.bit(e.x, e.y, b * (1 + R()), b * (0.8 + R() * 0.7), CONFETTI[(R() * 6) | 0], 5 + q * 3, 0.9, 1.7);
    this.shake = Math.min(11, this.shake + 3.5 + q * 1.6);
  }
  handle(events, k) {
    this.room = Math.max(this.room, 0);
    let small = 46; // splinters allowed for this batch
    for (const e of events) {
      if (e.type === 'blast') this.blast(e, k);
      else if (e.type === 'snap' || e.type === 'split') {
        const L = LOOK[e.mat] || LOOK.balsa, n = e.type === 'split' ? 6 : 3, s = 1 / Math.max(k, 14); for (let i = 0; i < n && small > 0; i++, small--) this.bit(e.x + (R() - 0.5) * 0.3, e.y + (R() - 0.5) * 0.3, s * (5 + R() * 9), s * (1.4 + R() * 1.6), i % 3 ? L.pale : L.base, 3.4, 0.5, 0.9);
        if (R() < 0.14) this.puff(e.x, e.y, 20 / k * (1 + R()), (R() - 0.5), 0.6, 0.7, true);
      } else if (e.type === 'crumple') { const L = skinOf(e.body).look, s = 1 / Math.max(k, 14); for (let i = 0; i < 7 && small > 0; i++, small--) this.bit(e.x + (R() - 0.5) * e.body.hw * 1.6, e.y + (R() - 0.5) * e.body.hh * 1.6, s * (5 + R() * 9), s * (3 + R() * 6), i % 2 ? L.base : L.top, 2.4, 0.3, 1.1); }
      else if (e.type === 'gone' && e.how === 'blast') { const b = e.body, L = skinOf(b).look, s = 1 / Math.max(k, 14), n = clamp(Math.round((b.hw * b.hh * k * k) / 90), 5, 16); for (let i = 0; i < n; i++) { const u = (R() * 2 - 1) * b.hw, v = (R() * 2 - 1) * b.hh; this.bit(b.x + b.c * u - b.s * v, b.y + b.s * u + b.c * v, s * (6 + R() * 16), s * (2.5 + R() * 5), i % 3 === 0 ? L.pale : i % 3 === 1 ? L.base : L.side, 7, 0.6, 1.4); } }
      else if (e.type === 'hit') { if (R() < 0.2) this.puff(e.x, e.y, 26 / k * (1 + R()), (R() - 0.5) * 2, 0.7, 0.8, true); }
      else if (e.type === 'cut') { for (let i = 0; i < 14; i++) this.bit(e.x, e.y, 2.5 / k, 2 / k, '#ffe6b4', 2.4, 0.2, 0.9); }
      else if (e.type === 'creak') { if (this.marks.length < 26) this.marks.push({ kind: 'creak', x: e.x, y: e.y, age: 0, life: 0.75, r: (R() * 99) | 0 }); }
      else if (e.type === 'oops') { this.marks.push({ kind: 'oops', x: e.x, y: 3.1, age: 0, life: 2.4, r: 0 }); this.shake = Math.min(11, this.shake + 2); }
    }
  }
  // A lot of weight came down at x: cotton dust rolls out along the ground both ways.
  land(x, f, k, wide) {
    const s = (0.5 + 1.7 * f) * clamp(34 / k, 0.55, 2.1), n = 2 + Math.round(f * 4); for (let i = 0; i < n; i++) { const q = i % 2 ? 1 : -1; this.puff(x + (R() - 0.5) * wide, s * 0.22 + R() * 0.1, s * (0.65 + R() * 0.6), q * s * (0.9 + R() * 2.2), s * (0.12 + R() * 0.3), 1 + R() * 0.9 + f * 0.6, true, R() * 0.12); }
    this.shake = Math.min(9, this.shake + f * 3);
  }
  spark(x, y, k) { for (let i = 0; i < 2; i++) this.bit(x, y, 2.6 / k, 2 / k, R() < 0.5 ? '#fff3a8' : '#ff9a2e', 60 / k, 0.5, 0.28); }
  update(dt) {
    this.phase += dt;
    const step = (l) => { let n = 0; for (const p of l) { p.age += dt; if (p.age < p.life) l[n++] = p; } l.length = n; };
    step(this.big); step(this.bits); step(this.marks);
    const drag = Math.max(0, 1 - 3.4 * dt); for (const p of this.big) if (p.age > 0) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= drag; p.vy = p.vy * drag + (p.kind === 'puff' && p.set !== dusts ? 0.5 * dt : 0); if (p.kind === 'puff' && p.y < p.s * 0.16) p.y = p.s * 0.16; p.a += p.va * dt; }
    const d2 = Math.max(0, 1 - 1.3 * dt); for (const p of this.bits) { p.vy -= p.fall * dt; p.vx *= d2; p.vy *= d2; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; if (p.y < 0.04) { p.y = 0.04; p.vy *= -0.3; p.vx *= 0.5; p.va *= 0.4; } }
    this.shake *= Math.max(0, 1 - 7 * dt); if (this.shake < 0.3) this.shake = 0;
    this.sx = this.shake * Math.sin(this.phase * 71); this.sy = this.shake * 0.8 * Math.sin(this.phase * 93 + 1);
  }
  draw(g, v, S) {
    const { k, ox, oy } = v;
    // bits, by colour
    const by = new Map(); for (const p of this.bits) { let l = by.get(p.c); if (!l) by.set(p.c, (l = [])); l.push(p); }
    for (const [c, l] of by) { g.fillStyle = c; g.beginPath(); for (const p of l) { const f = Math.min(1, (p.life - p.age) * 5), C = Math.cos(p.a), Q = Math.sin(p.a), w = (p.w * k * f) / 2, h = (p.h * k * f * (0.35 + 0.65 * Math.abs(Math.cos(p.a * 1.7)))) / 2, x = ox + p.x * k, y = oy - p.y * k; g.moveTo(x - C * w + Q * h, y - Q * w - C * h); g.lineTo(x + C * w + Q * h, y + Q * w - C * h); g.lineTo(x + C * w - Q * h, y + Q * w + C * h); g.lineTo(x - C * w - Q * h, y - Q * w + C * h); g.closePath(); } g.fill(); if (l.length < 120) { g.strokeStyle = 'rgba(40,20,6,.4)'; g.lineWidth = 0.8; g.stroke(); } }
    for (const pass of ['bang', 'puff', 'flash']) for (const p of this.big) {
      if (p.kind !== pass || p.age <= 0) continue; const t = p.age / p.life, x = ox + p.x * k, y = oy - p.y * k;
      if (pass === 'puff') { const c = wool(p.set, p.i, p.s * k * out(Math.min(1, p.age / 0.42)) * (t > 0.6 ? 1 - ((t - 0.6) / 0.4) ** 1.6 : 1) * 1.25); if (c) g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }
      else if (pass === 'bang') { const c = bang(p.s * k, p.i, Math.min(6, Math.floor(t * 7))); g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2)); }
      else { const s = p.s * k * (0.7 + t * 0.5); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1 - t * t; g.drawImage(flash, x - s / 2, y - s / 2, s, s); g.globalAlpha = 1; }
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    for (const m of this.marks) { const x = ox + m.x * k, y = oy - m.y * k, t = m.age / m.life; if (m.kind === 'creak') { const s = clamp(k * 1.1, 22 * S, 64 * S); g.globalAlpha = (1 - t) * (0.75 + 0.25 * Math.sin(m.age * 40)); g.drawImage(glow, x - s / 2, y - s / 2, s, s); const r = rng(m.r + 1); g.strokeStyle = '#2a2028'; g.lineWidth = 1.5 * S; g.lineJoin = 'miter'; g.beginPath(); for (let j = 0; j < 3; j++) { let a = j * 2.1 + r() * 1.2, X = x + Math.cos(a) * 5 * S, Y = y + Math.sin(a) * 5 * S; g.moveTo(X, Y); for (let i = 0; i < 3; i++) { a += (i % 2 ? 1 : -1) * 0.9; X += Math.cos(a) * 5 * S; Y += Math.sin(a) * 5 * S; g.lineTo(X, Y); } } g.stroke(); g.globalAlpha = 1; } else bubble(g, x, y, S * (t < 0.08 ? out(t / 0.08) * 1.15 : t > 0.9 ? (1 - t) * 10 : 1 + 0.06 * Math.sin(m.age * 14) * (1 - t))); }
  }
}
function bubble(g, x, y, s) {
  if (s <= 0.02) return; g.save(); g.translate(x, y); g.scale(s, s); g.rotate(-0.06); const p = () => { g.beginPath(); g.moveTo(-6, 15); g.lineTo(-12, 32); g.lineTo(8, 17); g.ellipse(0, -4, 25, 22, 0, 1.2, 1.2 + TAU - 0.55); g.closePath(); }; g.save(); g.translate(3, 4); g.fillStyle = 'rgba(0,30,20,.35)'; p(); g.fill(); g.restore(); g.fillStyle = grad(g, -20, -24, 20, 20, '#ffffff', '#f1ebdd'); p(); g.fill(); g.strokeStyle = '#3a2c28'; g.lineWidth = 1.6; g.stroke(); g.font = `34px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#d9341f'; g.fillText('!', 0, -3); g.restore();
}
export { bubble, puffs, dusts, flames }; void mix;
