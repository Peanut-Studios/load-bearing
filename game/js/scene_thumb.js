// Small pictures of the sites for the job board: standing, done (a tidy heap and the outline that is gone) or locked.
// Nothing is simulated: the building is drawn the way it was put together, the heap is laid by hand.
import { World } from './physics.js';
import { Kit } from './build.js';
import { putThing } from './things.js';
import { rng, clamp, strHash } from './scene_tex.js';
import { Shop, paintModel, cables, depthOf, DEPTH_X, DEPTH_Y } from './scene_model.js';
import { FONT, grad } from './scene_skins.js';

const built = new Map();
function build(site) { // pieces and size, once per site
  const key = site.id + '|' + (site.seed || ''); let m = built.get(key); if (m) return m;
  const w = new World(site.seed || 7), k = new Kit(w); site.build(k); const main = k.pieces.slice(); for (const [type, x] of site.things || []) putThing(k, type, x, 1);
  let l = 1e9, r = -1e9, t = 0; for (const b of main) { b.aabb(); l = Math.min(l, b.l); r = Math.max(r, b.rt); t = Math.max(t, b.t); }
  const n = 72, sky = new Array(n).fill(0), s = (r - l) / n; for (const b of main) { if (b.y - b.hh * Math.abs(b.c) > t) continue; const steps = Math.max(2, Math.ceil((b.rt - b.l) / s) * 2); for (let i = 0; i <= steps; i++) { const x = b.l + ((b.rt - b.l) * i) / steps, c = clamp(Math.floor((x - l) / s), 0, n - 1); let y = b.t; if (b.r) y = b.y + Math.sqrt(Math.max(0, b.r * b.r - (x - b.x) * (x - b.x))); else if (Math.abs(b.s) > 0.02 && Math.abs(b.c) > 0.02) y = Math.min(b.t, b.y + ((x - b.x) * b.s) / b.c + b.hh / Math.abs(b.c)); if (y > sky[c]) sky[c] = y; } }
  m = { w, k, main, box: { l, r, t }, sky, step: s }; if (built.size > 60) built.clear(); built.set(key, m); return m;
}
function heap(m, line) { // the same pieces, sawn short and stacked
  const { box, main } = m, r = rng(main.length * 7 + 3), W = (box.r - box.l) * 1.02, mid = (box.l + box.r) / 2, top = Math.max(line * 0.92, 1), out = [], parts = []; let id = 1;
  for (const b of main) { if (b.r && b.r > top * 0.4) continue; const hz = b.hw >= b.hh, L = (hz ? b.hw : b.hh) * 2, T = (hz ? b.hh : b.hw) * 2;
    if (b.kind === 'wall') { for (let i = 0; i < 2; i++) parts.push({ kind: 'scrap', mat: b.mat, skin: b.skin, part: b.part, w: Math.min(W * 0.3, b.hw * (1 + r() * 0.5)), h: clamp(T * 0.18, 0.2, 0.5) }); continue; }
    const n = Math.max(1, Math.ceil(L / Math.max(W * 0.26, T * 1.2))), e = L / n; for (let i = 0; i < n; i++) parts.push({ kind: b.kind, mat: b.mat, skin: b.skin, part: b.part, w: hz ? e : T, h: hz ? T : e, hz, cut: b.r ? null : n > 1 ? { of: b, u: hz ? i * e : 0, v: hz ? 0 : i * e } : null, r: b.r }); }
  for (let i = parts.length - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [parts[i], parts[j]] = [parts[j], parts[i]]; }
  let y = 0, row = 0; while (parts.length && y < top) { const half = (W / 2) * Math.sqrt(Math.max(0.03, 1 - y / top)) * (0.94 + r() * 0.12); let x = mid - half, high = 0; while (x < mid + half && parts.length) { const p = parts.pop(), long = p.kind === 'scrap' || p.hz !== false ? p.w : p.h, thick = p.kind === 'scrap' || p.hz !== false ? p.h : p.w, tilt = (r() - 0.5) * (row ? 0.34 : 0.1) * Math.min(1, 1 / Math.max(0.5, long)); if (thick > top * 0.75) continue; const c = Math.cos(tilt), s = Math.sin(tilt), up = p.kind !== 'scrap' && p.hz === false; out.push({ ...p, id: id++, x: x + long / 2, y: y + thick / 2 + Math.abs(s) * long * 0.35, hw: p.w / 2, hh: p.h / 2, r: p.r || 0, c: up ? s : c, s: up ? -c : s, group: 'main', cut: p.cut || undefined }); x += long * (0.86 + r() * 0.16); high = Math.max(high, Math.min(thick, 0.55 * (top / 2 + 0.2))); } y += high * 0.8; row++; }
  return out;
}

export function drawThumb(canvas, site, { done = false, locked = false } = {}) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, m = build(site), { box } = m, r = rng(strHash(site.id || 'x')), S = Math.max(0.6, H / 150), d = depthOf(box.t) * 1.1;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; const oy = Math.round(H * 0.87), k = Math.round(Math.min((W * 0.84) / (box.r - box.l + d), (oy - H * 0.1) / (box.t + d * DEPTH_Y), H * 0.24) * 20) / 20, ox = Math.round(W / 2 - ((box.l + box.r + d * DEPTH_X) / 2) * k), X = d * DEPTH_X * k, Y = d * DEPTH_Y * k, back = oy - Math.max(Y * 1.6, 7 * S);
  // mat
  g.fillStyle = grad(g, 0, 0, W * 0.4, H, '#3cb87c', '#219d66', '#168052'); g.fillRect(0, 0, W, H); const cell = [0.5, 1, 2, 5, 10].find((q) => q * k > 8 * S) || 10; for (const [q, a] of [[cell, 0.16], [cell * 5, 0.34]]) { g.strokeStyle = `rgba(216,255,230,${a})`; g.lineWidth = 1; g.beginPath(); for (let x = Math.floor(-ox / k / q) * q; ox + x * k < W; x += q) { const p = Math.round(ox + x * k) + 0.5; g.moveTo(p, 0); g.lineTo(p, back); } for (let y = 0; oy - y * k > 0; y += q) { const p = Math.round(oy - y * k) + 0.5; g.moveTo(0, p); g.lineTo(W, p); } g.stroke(); }
  const sky = (grow = 0, dx = 0, dy = 0) => { g.beginPath(); g.moveTo(ox + box.l * k - grow + dx, oy + dy); let last = -1; m.sky.forEach((h, i) => { const x0 = ox + (box.l + i * m.step) * k + dx, y = oy - h * k - grow + dy; if (Math.abs(h - last) > 0.02) g.lineTo(x0 - (i ? 0 : grow), y); g.lineTo(x0 + m.step * k + (i === m.sky.length - 1 ? grow : 0), y); last = h; }); g.lineTo(ox + box.r * k + grow + dx, oy + dy); };
  if (!done) { g.save(); g.beginPath(); g.rect(0, 0, W, back); g.clip(); for (const q of [5, 2]) { g.fillStyle = 'rgba(0,38,28,.16)'; sky(q * 0.5 * S, X * 0.7 + 7 * S, 4 * S); g.fill(); } g.restore(); }
  // plate
  g.fillStyle = '#6d9c2f'; g.fillRect(0, back, W, oy - back + 1); g.lineWidth = Math.max(0.8, S * 0.8); for (const c of ['#4f7d22', '#93bd45', '#3b641b']) { g.strokeStyle = c; g.beginPath(); for (let i = 0; i < W / (2.6 * S); i++) { const x = r() * W, y = back + r() * (oy - back + 1); g.moveTo(x, y); g.lineTo(x + (r() - 0.4) * 1.5 * S, y - (1.4 + r() * 2.2) * S); } g.stroke(); }
  const f = oy + (H - oy) * 0.62; g.fillStyle = grad(g, 0, oy, 0, f, '#d9d5cb', '#c4c0b5'); g.fillRect(0, oy, W, f - oy); g.fillStyle = '#fbf8f0'; g.fillRect(0, f - S, W, S); g.fillStyle = '#aaa396'; g.fillRect(0, f, W, H - f); g.fillStyle = 'rgba(70,60,50,.3)'; for (let i = 0; i < W / (2.4 * S); i++) g.fillRect(r() * W, f + r() * (H - f), 2 * S, S * 0.8);
  if (locked) { // cut from white paper, nobody has seen inside
    g.fillStyle = '#b9bcb8'; for (let i = Math.ceil(Math.max(2, X)); i > 0; i -= 1) { sky(0, i, (-i * DEPTH_Y) / DEPTH_X); g.fill(); } g.fillStyle = grad(g, 0, oy - box.t * k, 0, oy, '#ffffff', '#ece8dd'); sky(); g.fill(); g.strokeStyle = 'rgba(90,86,80,.55)'; g.lineWidth = 1; g.stroke();
    let score = 0, best = 0, at = 0; const n = m.sky.length; for (const part of [0.24, 0.4, 0.6]) { const w = Math.round(n * part); for (let i = 0; i + w <= n; i++) { const q = Math.min(...m.sky.slice(i, i + w)), room = Math.min(q * k * 0.8, w * m.step * k * 1.15, H * 0.5) * (1 - 0.35 * Math.abs((i + w / 2) / n - 0.5)); if (room > score) { score = room; best = q; at = i + w / 2; } } }
    const thin = score < 26 * S, s = thin ? 38 * S : Math.min(score, H * 0.5); if (thin) { best = box.t; at = n / 2; } const x = ox + (box.l + at * m.step) * k, y = oy - Math.max(best * k * 0.5, s * 0.5); g.font = `${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; if (thin) { g.strokeStyle = '#f6f3ea'; g.lineWidth = s * 0.24; g.strokeText('?', x, y); } g.fillStyle = '#1f9a63'; g.fillText('?', x, y + s * 0.03);
  } else {
    const shop = m.shop && m.shopK === k ? m.shop : (m.shop = new Shop().prepare(m.k.pieces, k, d)); m.shopK = k; const things = m.k.pieces.slice(m.main.length), pile = done ? m.pile || (m.pile = heap(m, site.line || Math.max(1.2, box.t * 0.3))) : m.main;
    g.fillStyle = 'rgba(26,20,18,.26)'; for (const b of pile) { const e = b.r || Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hh, h = b.r || Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hh; if (b.y - h < 0.2) { const x0 = ox + (b.x - e) * k - S, x1 = ox + (b.x + e) * k + 2 * S; g.beginPath(); g.moveTo(x0, oy + 2.4 * S); g.lineTo(x1, oy + 2.4 * S); g.lineTo(x1 + X * 1.3, back + S); g.lineTo(x0 + X, back + S); g.fill(); } }
    if (done) { g.strokeStyle = 'rgba(0,40,26,.35)'; g.lineWidth = 3 * S; g.setLineDash([6 * S, 4.5 * S]); g.lineJoin = 'round'; sky(0, 0, S); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = 1.8 * S; sky(); g.stroke(); g.setLineDash([]); }
    paintModel(g, { k, ox, oy, d }, [...things, ...pile], shop, {}); if (!done) cables(g, { k, ox, oy }, m.w.joints);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); const v = g.createRadialGradient(W * 0.35, H * 0.25, H * 0.3, W * 0.5, H * 0.5, W * 0.72); v.addColorStop(0, 'rgba(255,255,230,.05)'); v.addColorStop(1, 'rgba(0,30,24,.30)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
}
