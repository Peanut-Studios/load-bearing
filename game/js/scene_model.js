// The model itself: every piece a cut-out with thickness. art(): the front of a piece as a small canvas, made once.
// paintModel(): all side faces first (batched by colour), then the panels, then all fronts. Used by the scene, the
// thumbnails and the cover.
import { cv, rng, hash, strHash, clamp, LOOK, tone, fillMat, darker, alpha } from './scene_tex.js';
import { SKINS, FREE, skinLook } from './scene_skins.js';
import { force } from './format.js';

const TAU = Math.PI * 2;
export const depthOf = (t) => 0.4 + 0.008 * t;              // how thick the model is, in units
export const DEPTH_X = 0.82, DEPTH_Y = 0.57;                // the way it recedes on screen
export const WALL_BACK = 0.42;                              // panels stand this far back in the thickness

const parse = new Map();
export function skinOf(b) { // {name, arg, look}
  const key = b.mat + '|' + (b.skin || '');
  let s = parse.get(key);
  if (!s) {
    const i = b.skin ? b.skin.indexOf(':') : -1, name = b.skin ? (i < 0 ? b.skin : b.skin.slice(0, i)) : '', arg = i < 0 ? undefined : b.skin.slice(i + 1);
    s = { name, arg, look: name ? skinLook(b.mat, name, arg) : LOOK[b.mat] || LOOK.balsa, free: !!FREE[name], known: !!(SKINS[name] || FREE[name]), mat: b.mat };
    s.tone = tone(s.look); s.lines = s.look === LOOK[b.mat] || b.mat === 'board' ? b.mat : 'none';
    parse.set(key, s);
  }
  return s;
}
export const unknownSkins = () => [...parse.values()].filter((s) => s.name && !s.known).map((s) => s.name);

// ------------------------------------------------------------ fronts
export function makeArt(b, k, depth, span) {
  const s = skinOf(b), w = Math.max(1, Math.round(b.hw * 2 * k)), h = Math.max(1, Math.round(b.hh * 2 * k)), r = rng(strHash(`${w}|${h}|${b.skin}|${b.mat}`) + (b.part % 5) * 977);
  const ex = depth * DEPTH_X * k, ey = depth * DEPTH_Y * k;
  const pad = s.free ? Math.ceil(2 + ex + Math.max(w, h) * 0.75) : 2, c = cv(w + 2 * pad, h + 2 * pad), g = c.getContext('2d', { willReadFrequently: s.free });
  const q = { k, r, arg: s.arg, mat: b.mat, look: s.look, pick: b.part || 0, wall: b.kind === 'wall', body: b, span };
  g.translate(pad, pad);
  if (s.free) FREE[s.name](g, w, h, q, { x: ex, y: ey });
  else {
    g.save(); g.beginPath(); if (b.r) g.arc(w / 2, h / 2, w / 2, 0, TAU); else g.rect(0, 0, w, h); g.clip();
    fillMat(g, b.mat, 0, 0, w, h, k, r);
    if (SKINS[s.name]) { g.save(); SKINS[s.name](g, w, h, q); g.restore(); } else plain(g, w, h, q, b);
    finish(g, w, h, q, b);
    g.restore();
  }
  return s.free ? trim(c, pad, w, h, k) : { c, pad, top: pad, w, h, k, free: false };
}
function trim(c, pad, w, h, k) { // free shapes leave a lot of air around them: cut it off
  const W = c.width, H = c.height, d = c.getContext('2d').getImageData(0, 0, W, H).data; let l = W, r = 0, t = H, b = 0;
  for (let y = 0; y < H; y++) { const o = y * W * 4 + 3; let x = 0; while (x < W && d[o + x * 4] < 6) x++; if (x === W) continue; if (x < l) l = x; let z = W - 1; while (d[o + z * 4] < 6) z--; if (z > r) r = z; if (y < t) t = y; b = y; }
  if (r < l) { l = t = 0; r = b = 1; } l = Math.max(0, l - 1); t = Math.max(0, t - 1); const e = cv(Math.min(W - l, r - l + 3), Math.min(H - t, b - t + 3)); e.getContext('2d').drawImage(c, -l, -t); return { c: e, pad: pad - l, top: pad - t, w, h, k, free: true };
}
function plain(g, w, h, q, b) {
  const m = q.mat, k = q.k, long = Math.max(w, h), sh = Math.min(w, h), hz = w >= h;
  if (m === 'cork' && !b.r && sh > k * 0.35) { // laid in blocks
    const H = Math.max(5, 0.5 * k), rows = Math.max(1, Math.round(h / H)), hh = h / rows, W = hh * 1.9; g.strokeStyle = 'rgba(58,24,8,.55)'; g.lineWidth = clamp(k * 0.02, 0.7, 2); g.beginPath();
    for (let i = 0; i < rows; i++) { if (i) { g.moveTo(0, i * hh); g.lineTo(w, i * hh); } for (let x = (i % 2 ? W / 2 : 0) + W * 0.02; x < w; x += W) if (x > 2) { g.moveTo(x, i * hh); g.lineTo(x, (i + 1) * hh); } } g.stroke();
    if (hh > 8) { g.strokeStyle = 'rgba(255,214,170,.28)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < rows; i++) { g.moveTo(0, i * hh + 1.2); g.lineTo(w, i * hh + 1.2); } g.stroke(); }
  } else if (m === 'brass') { const a = hz ? g.createLinearGradient(0, 0, 0, h) : g.createLinearGradient(0, 0, w, 0); a.addColorStop(0, 'rgba(255,248,205,.55)'); a.addColorStop(0.28, 'rgba(255,246,190,.28)'); a.addColorStop(0.55, 'rgba(120,76,6,.10)'); a.addColorStop(1, 'rgba(92,54,2,.42)'); g.fillStyle = a; g.fillRect(0, 0, w, h); if (sh > 9 && long > sh * 2.5) { const s = sh * 0.17; for (const e of [sh * 0.5, long - sh * 0.5]) { const x = hz ? e : w / 2, y = hz ? h / 2 : e; g.fillStyle = 'rgba(70,42,0,.5)'; g.beginPath(); g.arc(x + 1, y + 1, s, 0, TAU); g.fill(); g.fillStyle = '#ffe9a4'; g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); g.strokeStyle = 'rgba(80,48,0,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - s * 0.7, y - s * 0.3); g.lineTo(x + s * 0.7, y + s * 0.3); g.stroke(); } } }
  else if (m === 'board' && sh > 6) { // a paper skin above and below, the grey foam between
    if (long > sh * 2.2) { g.fillStyle = 'rgba(168,174,184,.42)'; if (hz) g.fillRect(0, h * 0.2, w, h * 0.6); else g.fillRect(w * 0.2, 0, w * 0.6, h); g.fillStyle = 'rgba(120,126,138,.20)'; for (let i = 0; i < (w * h) / 60; i++) { const a = q.r(), z = 0.22 + q.r() * 0.54; g.fillRect(hz ? a * w : z * w, hz ? z * h : a * h, 1.4, 1.4); } } }
  else if (m === 'balsa' && k > 26 && long > sh * 3 && q.r() < 0.6) { // pencil marks of the model maker
    g.strokeStyle = 'rgba(70,66,74,.5)'; g.lineWidth = Math.max(0.8, k * 0.014); const p = sh * (0.7 + q.r()); g.beginPath(); if (hz) { g.moveTo(p, 0); g.lineTo(p + 1, h * 0.6); } else { g.moveTo(w * 0.4, h - p); g.lineTo(w, h - p + 1); } g.stroke();
  } else if (m === 'card' && !b.r && sh > 14 && q.r() < 0.35) { g.fillStyle = 'rgba(255,240,206,.5)'; g.save(); g.translate(w * (0.2 + q.r() * 0.6), h * (0.2 + q.r() * 0.6)); g.rotate(q.r() - 0.5); g.fillRect(-sh * 0.22, -sh * 0.07, sh * 0.44, sh * 0.14); g.restore(); } // a scrap of masking tape
}
function finish(g, w, h, q, b) {
  const k = q.k, a = g.createLinearGradient(0, 0, w * 0.35 + h * 0.2, h); a.addColorStop(0, 'rgba(255,252,240,.16)'); a.addColorStop(0.5, 'rgba(255,255,255,0)'); a.addColorStop(1, 'rgba(36,16,20,.15)'); g.fillStyle = a; g.fillRect(0, 0, w, h);
  if (q.wall) { // it stands back: the ceiling and the post on its left throw a shadow
    const d = Math.min(h * 0.4, k * 0.34), s = Math.min(w * 0.3, k * 0.2), t = g.createLinearGradient(0, 0, 0, d); t.addColorStop(0, 'rgba(28,14,14,.52)'); t.addColorStop(0.45, 'rgba(28,14,14,.20)'); t.addColorStop(1, 'rgba(28,14,14,0)'); g.fillStyle = t; g.fillRect(0, 0, w, d);
    const l = g.createLinearGradient(0, 0, s, 0); l.addColorStop(0, 'rgba(28,14,14,.36)'); l.addColorStop(1, 'rgba(28,14,14,0)'); g.fillStyle = l; g.fillRect(0, 0, s, h);
  }
  const t = clamp(k * 0.03, 1, 3), line = alpha(q.look.line, k > 20 ? 0.75 : 0.6);
  if (b.r) { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = t; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 1.4 - t / 2, 2.6, 5.2); g.stroke(); g.strokeStyle = line; g.lineWidth = 1.6; g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 0.6, 0, TAU); g.stroke(); return; }
  if (Math.min(w, h) > 4) {
    g.fillStyle = q.mat === 'acrylic' ? 'rgba(255,255,255,.8)' : 'rgba(255,255,246,.62)'; g.fillRect(1, 1, w - 2, t); g.fillRect(1, 1, t, h - 2);
    g.fillStyle = q.mat === 'acrylic' ? 'rgba(240,252,255,.45)' : 'rgba(30,12,4,.22)'; g.fillRect(1, h - 1 - t, w - 2, t); g.fillRect(w - 1 - t, 1, t, h - 2);
  }
  g.strokeStyle = line; g.lineWidth = 1; g.strokeRect(0.5, 0.5, w - 1, h - 1);
}

// The fronts of one building, by piece number. Kept between rebuilds of the same site.
export class Shop {
  constructor() { this.map = new Map(); this.k = 0; this.d = 0; }
  prepare(pieces, k, depth) {
    if (this.k !== k || this.d !== depth) { this.map.clear(); this.k = k; this.d = depth; }
    let span = null; for (const b of pieces) if (b.skin === 'screen') { if (!span) span = { l: 1e9, r: -1e9, b: 1e9, t: -1e9 }; span.l = Math.min(span.l, b.x - b.hw); span.r = Math.max(span.r, b.x + b.hw); span.b = Math.min(span.b, b.y - b.hh); span.t = Math.max(span.t, b.y + b.hh); }
    this.list = pieces.map((b) => {
      const key = `${b.mat}|${b.skin}|${(b.hw * k).toFixed(1)}|${(b.hh * k).toFixed(1)}|${b.r ? 1 : 0}|${b.kind === 'wall'}|${b.skin === 'screen' ? 'p' + b.part : (b.part || 0) % 5}`;
      let a = this.map.get(key); if (!a) { a = makeArt(b, k, depth, span); this.map.set(key, a); } return a;
    });
    this.pieces = pieces; return this;
  }
}

// ------------------------------------------------------------ painting it all
const LINES = { // layers you can see in the cut edge: [how deep, colour, width]
  board: [[0.1, 'rgba(90,94,106,.6)', 1], [0.9, 'rgba(90,94,106,.6)', 1], [0.5, 'rgba(255,255,255,.22)', 2, 1]],
  balsa: [[0.36, 'rgba(110,64,18,.36)', 1], [0.68, 'rgba(110,64,18,.30)', 1], [0.13, 'rgba(255,232,186,.22)', 1, 1], [0.22, 'rgba(90,50,14,.24)', 1, 1], [0.5, 'rgba(255,232,186,.18)', 1.4, 1], [0.59, 'rgba(90,50,14,.2)', 1, 1], [0.84, 'rgba(90,50,14,.3)', 1, 1]],
  brass: [[0.3, 'rgba(255,250,214,.5)', 1]], cork: [[0.5, 'rgba(60,24,6,.28)', 1], [0.2, 'rgba(236,170,120,.2)', 2, 1], [0.75, 'rgba(50,18,4,.25)', 2, 1]], acrylic: [[0.06, 'rgba(255,255,255,.85)', 1.2], [0.94, 'rgba(255,255,255,.5)', 1]],
};
export const HOT = ['#2d62c9', '#2f7fd6', '#35a0d8', '#3dbbc4', '#58c98f', '#97d25c', '#d3d53f', '#f6cc35', '#fbab2e', '#f7852b', '#ef5a2a', '#e02c25'];
const quad = (g, p, i) => { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); g.lineTo(p[i + 4], p[i + 5]); g.lineTo(p[i + 6], p[i + 7]); g.closePath(); };

// view: {k: pixels per unit, ox, oy: where (0, 0) is, d: thickness in units}. o: {tape, top: heaviest load, light: in a hurry}
// Side faces are slanted fillRects, many times cheaper than a path: tops first, then the darker ones.
export function paintModel(g, view, bodies, shop, o = {}) {
  const { k, ox, oy, d } = view, ex = d * DEPTH_X, ey = d * DEPTH_Y, X = ex * k, Y = ey * k, walls = [], fronts = [], discs = [], thin = [[], []];
  const faces = new Map(), fine = Math.hypot(X, Y) > 6.5, n0 = bodies.length, lines = {}, card = [], rims = [], outline = n0 < (o.light ? 60 : 260);
  for (const b of bodies) {
    if (b.kind === 'ground' || b.hook || b.kind === 'ball') continue;
    const s = skinOf(b), wall = b.kind === 'wall', c = b.c, n = b.s, hw = b.hw, hh = b.hh;
    (wall ? walls : fronts).push(b);
    if (s.free) continue;
    if (b.r) { discs.push(b); continue; }
    const px = ox + b.x * k, py = oy - b.y * k, wx = c * hw * k, wy = -n * hw * k, hx = -n * hh * k, hy = -c * hh * k; // half axes in pixels
    const sx = c * ex + n * ey > 0 ? 1 : -1, sy = -n * ex + c * ey > 0 ? 1 : -1; // which two edges show
    for (let i = 0; i < 2; i++) {
      const nx = i ? -n * sy : c * sx, ny = i ? c * sy : n * sx, ax = px + (i ? hx * sy - wx : wx * sx - hx), ay = py + (i ? hy * sy - wy : wy * sx - hy), dx = i ? 2 * wx : 2 * hx, dy = i ? 2 * wy : 2 * hy;
      if (nx * X + ny * Y < 0.4) continue;
      if (wall) { thin[ny > 0.4 ? 0 : 1].push(ax + X * WALL_BACK, ay - Y * WALL_BACK, dx, dy); continue; }
      const L = clamp(Math.round(((ny * 0.62 - nx * 0.42 + 0.42) / 1.04) * 4 + 0.35), 0, 5); let t = faces.get(s.tone); if (!t) { t = [[], [], [], [], [], []]; faces.set(s.tone, t); } t[L].push(ax, ay, dx, dy);
      if (outline) { rims.push(ax, ay, dx, dy); if (fine) { if (s.lines === 'card') card.push(ax + X / 2, ay - Y / 2, dx, dy); else if (LINES[s.lines]) (lines[s.lines] || (lines[s.lines] = [])).push(ax, ay, dx, dy); } }
    }
  }
  for (const b of discs) { // a coin: the shifted circle and what is between
    const px = ox + b.x * k, py = oy - b.y * k, R = b.r * k, t = skinOf(b).tone, a = Math.atan2(-Y, X); g.fillStyle = t[1]; g.beginPath(); g.arc(px, py, R, a + Math.PI / 2, a - Math.PI / 2); g.arc(px + X, py - Y, R, a - Math.PI / 2, a + Math.PI / 2); g.fill();
    const gl = g.createLinearGradient(px - R, py - R, px + R, py + R); gl.addColorStop(0, t[4]); gl.addColorStop(0.55, alpha(t[2], 0)); g.fillStyle = gl; g.fill();
  }
  const slab = (p, u, v) => { for (let i = 0; i < p.length; i += 4) { g.setTransform(p[i + 2], p[i + 3], u, v, p[i], p[i + 1]); g.fillRect(0, 0, 1, 1); } };
  for (let L = 5; L >= 0; L--) for (const [t, a] of faces) if (a[L].length) { g.fillStyle = t[L]; slab(a[L], X, -Y); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  const strokes = (p, f, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i < p.length; i += 4) { const x = p[i] + X * f, y = p[i + 1] - Y * f; g.moveTo(x, y); g.lineTo(x + p[i + 2], y + p[i + 3]); } g.stroke(); };
  if (fine && outline) {
    if (card.length) { const f = Math.max(1.4, k * 0.035); g.setLineDash([f, f * 1.1]); strokes(card, 0, 'rgba(82,46,14,.62)', Math.hypot(X, Y) * 0.5); g.setLineDash([]); }
    for (const m in lines) for (const [f, c, w, far] of LINES[m]) if (!far || X > 17) strokes(lines[m], f, c, w * (X > 24 ? 1.5 : 1));
  }
  if (rims.length) { g.strokeStyle = 'rgba(38,20,8,.42)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < rims.length; i += 4) { const x = rims[i], y = rims[i + 1], dx = rims[i + 2], dy = rims[i + 3]; g.moveTo(x, y); g.lineTo(x + X, y - Y); g.lineTo(x + X + dx, y - Y + dy); g.lineTo(x + dx, y + dy); } g.stroke(); }
  // panels, a little way back
  g.fillStyle = '#fdf0d8'; slab(thin[0], X * 0.22, -Y * 0.22); g.fillStyle = '#6b4a33'; slab(thin[1], X * 0.22, -Y * 0.22);
  if (o.tape) g.globalAlpha = 0.16;
  if (o.light) g.imageSmoothingEnabled = false;
  for (const b of walls) front(g, b, shop, ox + X * WALL_BACK, oy - Y * WALL_BACK, k, false);
  g.globalAlpha = 1;
  // fronts
  const ragged = new Map(), plain_ = !!o.light; g.fillStyle = '#3a2414';
  for (const b of fronts) if (b.kind === 'scrap') { g.setTransform(b.c, -b.s, b.s, b.c, ox + b.x * k, oy - b.y * k); g.fillRect(-b.hw * k - 1, -b.hh * k - 1, b.hw * 2 * k + 2, b.hh * 2 * k + 2); }
  for (const b of fronts) {
    front(g, b, shop, ox, oy, k, plain_);
    if (b.cut) { const p = skinOf(b).look.pale; let a = ragged.get(p); if (!a) ragged.set(p, (a = [])); rag(a, b, shop.pieces[b.part], ox, oy, k); }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
  for (const [c, list] of ragged) { g.fillStyle = c; g.beginPath(); for (const p of list) { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); } g.fill(); if (outline) { g.strokeStyle = 'rgba(60,34,12,.45)'; g.lineWidth = 1; g.stroke(); } }
  if (o.tape) tape(g, view, fronts, o.top || 1);
}
function front(g, b, shop, ox, oy, k, quick) {
  const a = shop.list[b.part]; if (!a) return;
  const z = k / a.k, px = ox + b.x * k, py = oy - b.y * k, still = b.s < 0.004 && b.s > -0.004 && b.c > 0 && z > 0.999 && z < 1.001;
  if (b.kind === 'scrap') { // a folded piece of its panel
    const W = b.hw * 2 * k, H = b.hh * 2 * k, f = (0.3 + 0.4 * hash(b.id, 3)) * W, l = skinOf(b).look; g.setTransform(b.c, -b.s, b.s, b.c, px, py);
    if (quick) { g.fillStyle = l.base; g.fillRect(-W / 2, -H / 2, W, H); }
    else { const sw = Math.min(a.w, b.hw * 2 * a.k), sh = Math.min(a.h, b.hh * 2 * a.k), sx = a.pad + (a.w - sw) * hash(b.id, 1), sy = a.top + (a.h - sh) * (0.25 + 0.7 * hash(b.id, 2)); g.drawImage(a.c, sx, sy, sw, sh, -W / 2, -H / 2, W, H); }
    g.fillStyle = 'rgba(255,250,235,.30)'; g.fillRect(-W / 2, -H / 2, f, H); g.fillStyle = 'rgba(40,18,6,.24)'; g.fillRect(f - W / 2, -H / 2, W - f, H); return;
  }
  let sx = 0, sy = 0, sw = a.c.width, sh = a.c.height, dx = -a.w / 2 - a.pad, dy = -a.h / 2 - a.top;
  if (b.cut) { sx = a.pad + b.cut.u * a.k; sw = b.hw * 2 * a.k; sh = b.hh * 2 * a.k; sy = a.top + a.h - b.cut.v * a.k - sh; dx = -sw / 2; dy = -sh / 2; sx = Math.max(0, sx); sy = Math.max(0, sy); sw = Math.min(sw, a.c.width - sx); sh = Math.min(sh, a.c.height - sy); }
  if (quick && b.cut && !a.free && sw * sh * z * z < 1500) { const l = skinOf(b).look; g.setTransform(b.c, -b.s, b.s, b.c, px, py); const W = b.hw * 2 * k, H = b.hh * 2 * k; g.fillStyle = l.line; g.fillRect(-W / 2, -H / 2, W, H); g.fillStyle = l.base; g.fillRect(1 - W / 2, 1 - H / 2, W - 2, H - 2); g.fillStyle = 'rgba(255,255,246,.5)'; g.fillRect(1 - W / 2, 1 - H / 2, W - 2, 1); return; }
  if (!still) { g.setTransform(b.c * z, -b.s * z, b.s * z, b.c * z, px, py); g.drawImage(a.c, sx, sy, sw, sh, dx, dy, sw, sh); return; }
  g.setTransform(1, 0, 0, 1, Math.round(px + dx), Math.round(py + dy)); if (b.cut) g.drawImage(a.c, sx, sy, sw, sh, 0, 0, sw, sh); else g.drawImage(a.c, 0, 0);
}
export function pushBox(out, b, ox, oy, k, grow = 0) {
  const px = ox + b.x * k, py = oy - b.y * k, wx = b.c * (b.hw * k + grow), wy = -b.s * (b.hw * k + grow), hx = -b.s * (b.hh * k + grow), hy = -b.c * (b.hh * k + grow);
  out.push(px - wx - hx, py - wy - hy, px + wx - hx, py + wy - hy, px + wx + hx, py + wy + hy, px - wx + hx, py - wy + hy);
}
// The torn end of a broken piece: pale teeth that stick out of it.
function rag(out, b, from, ox, oy, k) {
  if (!from) return;
  const hz = from.hw >= from.hh, L = hz ? b.hw : b.hh, T = hz ? b.hh : b.hw, at = hz ? b.cut.u : b.cut.v, whole = (hz ? from.hw : from.hh) * 2, amp = Math.min(0.2, T * 0.75, L * 0.4), n = clamp(Math.round((T * 2 * k) / 5), 3, 9);
  for (let e = 0; e < 2; e++) {
    if (e ? at + 2 * L > whole - 0.05 : at < 0.03) continue;
    const q = e ? 1 : -1, p = [], put = (l, t) => { const lx = hz ? l : t, ly = hz ? t : l; p.push(ox + (b.x + b.c * lx - b.s * ly) * k, oy - (b.y + b.s * lx + b.c * ly) * k); };
    put(q * (L - amp * 0.55), -T);
    for (let i = 0; i <= n; i++) put(q * (L + amp * (i % 2 ? 0.25 + 0.75 * hash(b.id * 31 + i, e) : -0.25 + 0.3 * hash(b.id * 17 + i, e))), -T + (2 * T * i) / n);
    put(q * (L - amp * 0.55), T);
    for (let i = 2; i >= 1; i--) put(q * (L - amp * (0.5 + 0.6 * hash(b.id * 7 + i, e))), -T + (2 * T * i) / 3);
    out.push(p);
  }
}
function tape(g, view, fronts, top) {
  const { k, ox, oy } = view, rows = HOT.map(() => []);
  for (const b of fronts) { if (b.group !== 'main') continue; const f = clamp(force(b) / top, 0, 1); rows[Math.min(HOT.length - 1, Math.floor(Math.sqrt(f) * HOT.length))].push(b); }
  g.globalAlpha = 0.8;
  rows.forEach((list, i) => { if (!list.length) return; const p = []; g.fillStyle = HOT[i]; g.beginPath(); for (const b of list) { if (b.r) { const x = ox + b.x * k, y = oy - b.y * k; g.moveTo(x + b.r * k, y); g.arc(x, y, b.r * k, 0, TAU); } else { p.length = 0; pushBox(p, b, ox, oy, k); quad(g, p, 0); } } g.fill(); });
  g.globalAlpha = 1; g.strokeStyle = 'rgba(20,16,40,.7)'; g.lineWidth = 1; g.beginPath(); for (const b of fronts) if (b.group === 'main' && !b.r) { const p = []; pushBox(p, b, ox, oy, k, -0.5); quad(g, p, 0); } g.stroke();
}
// Cables: thread with a twist.
export function cables(g, view, joints) {
  const { k, ox, oy } = view, p = [];
  for (const j of joints) if (j.cable && !j.dead) { const a = j.a, b = j.b; if (a.hook || b.kind === 'ball') continue; p.push(ox + (a.x + a.c * j.lax - a.s * j.lay) * k, oy - (a.y + a.s * j.lax + a.c * j.lay) * k, ox + (b.x + b.c * j.lbx - b.s * j.lby) * k, oy - (b.y + b.s * j.lbx + b.c * j.lby) * k); }
  if (p.length) thread(g, p, k);
}
export function thread(g, p, k, c = '#f3ead2') {
  const w = clamp(k * 0.09, 1.6, 5.5), go = () => { g.beginPath(); for (let i = 0; i < p.length; i += 4) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.stroke(); };
  g.lineCap = 'round'; g.strokeStyle = 'rgba(30,18,10,.8)'; g.lineWidth = w + 1.4; go(); g.strokeStyle = c; g.lineWidth = w; go(); g.lineCap = 'butt'; g.setLineDash([w * 0.5, w * 1.1]); g.strokeStyle = 'rgba(120,84,44,.55)'; go(); g.setLineDash([]);
  g.fillStyle = '#ffe08a'; g.strokeStyle = 'rgba(60,36,4,.8)'; g.lineWidth = 1; g.beginPath(); for (let i = 0; i < p.length; i += 2) { g.moveTo(p[i] + w, p[i + 1]); g.arc(p[i], p[i + 1], w, 0, TAU); } g.fill(); g.stroke();
}
void darker;
