// What the demolition firm adds to the model: the red pencil line, pins, saw cuts, the winch, the wrecking ball.
import { cv, rng, clamp } from './scene_tex.js';
import { thread, pushBox } from './scene_model.js';
import { FONT, TEXT, grad } from './scene_skins.js';
import { weight, isPull, force } from './format.js';

const TAU = Math.PI * 2;
// The pencil line with its paper flag, as one picture. room: world x where the picture may start and end; occ: what stands
// there with the neighbours. x: world x of the line's left end; px, py: that point in the picture.
export function lineStrip(job, k, S, occ, room) {
  const fw = 106 * S, fh = 21 * S, W = fw / k, over = 28 * S / k, L0 = job.box.l, R0 = job.box.r, spaceL = L0 - room[0], spaceR = room[1] - R0, need = W + 0.3, x0 = L0 - Math.min(1.1, spaceL), x1 = R0 + Math.min(1.1, spaceR);
  const left = spaceL >= need && (L0 - occ[0] <= occ[1] - R0 || spaceR < need) || (spaceL < need && spaceR < need && spaceL >= spaceR); // the freer side
  const f0 = left ? Math.max(room[0], x0 - W + over) : Math.min(room[1] - W, x1 - over), a0 = Math.min(x0, f0) - 6 * S / k, a1 = Math.max(x1, f0 + W) + 6 * S / k, c = cv((a1 - a0) * k, 64 * S), g = c.getContext('2d'), r = rng(17), y = 44 * S, a = (x0 - a0) * k, L = (x1 - x0) * k;
  let x = a; g.lineCap = 'round'; const wob = (q) => y + Math.sin(q * 0.011) * 1.1 * S + Math.sin(q * 0.047) * 0.5 * S;
  while (x < a + L) { const l = Math.min((13 + r() * 5) * S, a + L - x), d = (r() - 0.5) * 1.4 * S; for (const [w, col, o] of [[3.8, 'rgba(255,255,255,.5)', 0], [2.6, 'rgba(226,36,24,.98)', 0], [1, 'rgba(120,8,4,.45)', 0.6 * S]]) { g.strokeStyle = col; g.lineWidth = w * S; g.beginPath(); g.moveTo(x, wob(x) + o); g.quadraticCurveTo(x + l / 2, wob(x + l / 2) + d * 0.5 + o, x + l, wob(x + l) + d + o); g.stroke(); } x += l + (8 + r() * 2) * S; }
  const fx = 0, fy = -30 * S; g.save(); g.translate((f0 - a0) * k, y); g.fillStyle = 'rgba(0,30,20,.30)'; g.fillRect(fx + 3 * S, fy + 4 * S, fw, fh); g.rotate(-0.022); g.fillStyle = grad(g, 0, fy, 0, fy + fh, '#ffffff', '#f3eddd'); g.fillRect(fx, fy, fw, fh); g.strokeStyle = 'rgba(70,40,30,.6)'; g.lineWidth = S; g.strokeRect(fx, fy, fw, fh);
  g.fillStyle = '#d2281b'; g.font = `700 ${12.5 * S}px ${TEXT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('DOWN TO HERE', 7 * S, fy + fh * 0.55); g.beginPath(); g.moveTo(fw - 15 * S, fy + 7 * S); g.lineTo(fw - 6 * S, fy + 7 * S); g.lineTo(fw - 10.5 * S, fy + 14 * S); g.fill(); g.restore();
  return { c, x: x0, px: a, py: y };
}

const pins = new Map();
function pinArt(n, delay, S, brass) { // the needle's point is at (PX, PY) in the picture
  const key = `${n}|${delay}|${S.toFixed(3)}|${brass ? 1 : 0}`; let a = pins.get(key); if (a) return a;
  const label = delay > 0 ? `${+delay.toFixed(2)}s` : '', c = cv(84 * S, 52 * S), g = c.getContext('2d'); g.scale(S, S); g.translate(8, 44);
  const w = label ? 46 : 20; g.fillStyle = 'rgba(20,10,10,.30)'; g.beginPath(); g.moveTo(9, -19); g.lineTo(11 + w, -16); g.lineTo(11 + w, 0); g.lineTo(9, -2); g.fill(); g.strokeStyle = 'rgba(20,10,10,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(1, 1); g.lineTo(13, -18); g.stroke();
  g.strokeStyle = '#4a4f58'; g.lineWidth = 2.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 0); g.lineTo(9, -25); g.stroke(); g.strokeStyle = '#f4f7fa'; g.lineWidth = 1; g.beginPath(); g.moveTo(-0.3, -1); g.lineTo(8.4, -25); g.stroke();
  g.save(); g.translate(6.5, -21); g.rotate(0.04); g.fillStyle = grad(g, 0, 0, w, 8, '#fffdf6', '#f1ead8'); g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); if (!label) g.lineTo(w - 4, 8); g.lineTo(w, 16); g.lineTo(-5, 16); g.closePath(); g.fill(); g.strokeStyle = 'rgba(60,36,30,.7)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#2a2228'; g.font = `13px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(String(n), n > 9 ? 0 : 3.5, 8.6); if (label) { g.fillStyle = '#d2281b'; g.font = `700 12px ${TEXT}`; g.fillText(label, 17, 8.8); } g.restore();
  const hx = 9.6, hy = -28; g.fillStyle = 'rgba(40,0,0,.35)'; g.beginPath(); g.arc(hx + 1.2, hy + 1.8, 8, 0, TAU); g.fill(); const q = g.createRadialGradient(hx - 3, hy - 3.4, 0.5, hx, hy, 8.6); (brass ? ['#fff6c8', '#f2c24a', '#c08a1c', '#6b4508'] : ['#ffb9a4', '#f5482f', '#cf1f12', '#7d0b06']).forEach((c, i) => q.addColorStop([0, 0.25, 0.75, 1][i], c)); g.fillStyle = q; g.beginPath(); g.arc(hx, hy, 7.8, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(hx - 2.8, hy - 3.2, 2.2, 1.4, -0.7, 0, TAU); g.fill();
  a = { c, x: 8 * S, y: 44 * S }; if (pins.size > 200) pins.clear(); pins.set(key, a); return a;
}
export function pin(g, x, y, n, delay, S, a, on, brass) {
  const p = pinArt(n, delay || 0, S, brass); g.globalAlpha = a; if (on) { g.strokeStyle = '#fff36b'; g.lineWidth = 3 * S; g.beginPath(); g.arc(x + 9.6 * S, y - 28 * S, 11 * S, 0, TAU); g.stroke(); }
  g.drawImage(p.c, Math.round(x - p.x), Math.round(y - p.y)); g.globalAlpha = 1;
}
export function ring(g, x, y, R, S, a) { g.globalAlpha = a; g.fillStyle = 'rgba(255,70,40,.10)'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); g.setLineDash([7 * S, 5 * S]); g.strokeStyle = 'rgba(40,0,0,.35)'; g.lineWidth = 3 * S; g.stroke(); g.strokeStyle = '#fff4e4'; g.lineWidth = 1.6 * S; g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }

export function cutMark(g, v, b, x, y, S, a) {
  const hz = b.hw >= b.hh, T = (hz ? b.hh : b.hw) * v.k + 9 * S, dx = hz ? -b.s : b.c, dy = hz ? -b.c : -b.s; let u = hz ? b.c * (x - b.x) + b.s * (y - b.y) : -b.s * (x - b.x) + b.c * (y - b.y); // on the piece's middle line
  const lim = hz ? b.hw : b.hh; u = clamp(u, -lim, lim); const X = v.ox + (b.x + (hz ? b.c : -b.s) * u) * v.k, Y = v.oy - (b.y + (hz ? b.s : b.c) * u) * v.k; g.globalAlpha = Math.min(1, a); g.lineCap = 'butt';
  for (const [w, c] of [[5, 'rgba(20,10,20,.55)'], [2.6, '#ffffff']]) { g.setLineDash(w === 5 ? [] : [5 * S, 3.4 * S]); g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.moveTo(X - dx * T, Y - dy * T); g.lineTo(X + dx * T, Y + dy * T); g.stroke(); } g.setLineDash([]);
  const q = dy <= 0 ? 1 : -1, cx = X + dx * q * (T + 7 * S), cy = Y + dy * q * (T + 7 * S), R = 9 * S; blade(g, cx, cy, R); if (a > 1) { g.strokeStyle = '#fff36b'; g.lineWidth = 2.6 * S; g.beginPath(); g.arc(cx, cy, R + 4 * S, 0, TAU); g.stroke(); } g.globalAlpha = 1;
}
export function blade(g, x, y, R) { g.save(); g.translate(x, y); g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(R * 0.14, R * 0.2, R, 0, TAU); g.fill(); g.beginPath(); const n = 14; for (let i = 0; i < n; i++) { const a = (i / n) * TAU; g.lineTo(Math.cos(a) * R * 1.12, Math.sin(a) * R * 1.12); g.lineTo(Math.cos(a + 0.36) * R * 0.86, Math.sin(a + 0.36) * R * 0.86); } g.closePath(); g.fillStyle = grad(g, -R, -R, R, R, '#ffffff', '#b9c2cb', '#eef2f5', '#7f8993'); g.fill(); g.strokeStyle = 'rgba(30,36,46,.8)'; g.lineWidth = Math.max(0.8, R * 0.09); g.stroke(); g.fillStyle = '#d2281b'; g.beginPath(); g.arc(0, 0, R * 0.3, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, R * 0.1, 0, TAU); g.fill(); g.restore(); }

export function winch(g, x, y, wx, wy, side, S, k, a, turn = 0) {
  g.globalAlpha = a; const u = S * 1.15; thread(g, [x, y, wx, wy - 9 * u], Math.min(k, 34 * S), '#fff3c4'); g.save(); g.translate(wx, wy + 0.4 * k * 0.2); g.scale(side * u, u);
  g.fillStyle = 'rgba(0,20,10,.3)'; g.beginPath(); g.ellipse(4, 8, 27, 5, 0, 0, TAU); g.fill(); g.fillStyle = '#7e5a2c'; g.fillRect(-22, 1, 44, 7); g.fillStyle = '#e0b678'; g.fillRect(-22, 1, 44, 3); g.fillStyle = '#b98c1f'; g.beginPath(); g.moveTo(-17, 1); g.lineTo(-7, -17); g.lineTo(9, -17); g.lineTo(17, 1); g.fill(); g.fillStyle = '#f2ca4c'; g.beginPath(); g.moveTo(-15, 1); g.lineTo(-6, -15); g.lineTo(7, -15); g.lineTo(14, 1); g.fill();
  g.fillStyle = '#6a4a22'; g.beginPath(); g.arc(0, -8, 10.5, 0, TAU); g.fill(); g.fillStyle = grad(g, -9, -16, 9, 2, '#fff3c4', '#d8bd7c'); g.beginPath(); g.arc(0, -8, 9, 0, TAU); g.fill(); g.strokeStyle = 'rgba(110,76,30,.6)'; g.lineWidth = 1; for (const R of [7, 5, 3.4]) { g.beginPath(); g.arc(0, -8, R, 0, TAU); g.stroke(); } g.rotate(0); g.translate(0, -8); g.rotate(turn * 9); g.fillStyle = '#3a3a42'; g.fillRect(-1.6, -1.6, 15, 3.2); g.fillStyle = '#d2281b'; g.beginPath(); g.arc(13.5, 0, 3.2, 0, TAU); g.fill(); g.restore(); g.globalAlpha = 1;
}

export function chain(g, x0, y0, x1, y1, k, S) { const w = clamp(k * 0.12, 3 * S, 8 * S), go = () => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }; g.lineCap = 'butt'; g.strokeStyle = '#23242a'; g.lineWidth = w * 0.42; go(); for (const [q, c, o] of [[1.25, '#1f2026', 0], [0.85, '#8d939e', 0], [0.34, '#2f3138', 0]]) { g.setLineDash([w * (q === 0.34 ? 0.9 : 1.6), w * (q === 0.34 ? 2.3 : 1.6)]); g.lineDashOffset = q === 0.34 ? -w * 0.35 : o; g.strokeStyle = c; g.lineWidth = w * q; go(); } g.setLineDash([]); g.lineDashOffset = 0; }
export function leadBall(g, x, y, R, mass = 14, lean = 0, a = 1) {
  g.save(); g.globalAlpha *= a; g.translate(x, y); g.fillStyle = '#17181c'; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.save(); g.clip(); g.rotate(-lean); g.fillStyle = '#f3c227'; g.fillRect(-R, -R * 0.36, 2 * R, R * 0.72); g.fillStyle = '#1b1c21'; for (let i = -3; i < 4; i++) { g.beginPath(); const w = R * 0.34; g.moveTo(i * w * 2, R * 0.36); g.lineTo(i * w * 2 + w, R * 0.36); g.lineTo(i * w * 2 + w * 1.9, -R * 0.36); g.lineTo(i * w * 2 + w * 0.9, -R * 0.36); g.fill(); } g.fillStyle = '#fbf7ee'; g.beginPath(); g.arc(0, 0, R * 0.42, 0, TAU); g.fill(); g.fillStyle = '#1b1c21'; g.font = `${R * 0.5}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`${Math.round(mass / 14)}T`, 0, R * 0.03); g.restore();
  let q = g.createRadialGradient(-R * 0.35, -R * 0.42, R * 0.1, 0, 0, R * 1.04); q.addColorStop(0, 'rgba(255,255,255,.50)'); q.addColorStop(0.25, 'rgba(255,255,255,.10)'); q.addColorStop(0.62, 'rgba(0,0,0,.18)'); q.addColorStop(1, 'rgba(0,0,0,.78)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(-R * 0.42, -R * 0.5, R * 0.17, R * 0.09, -0.7, 0, TAU); g.fill(); g.strokeStyle = 'rgba(160,255,205,.35)'; g.lineWidth = Math.max(1, R * 0.05); g.beginPath(); g.arc(0, 0, R * 0.93, 0.4, 1.7); g.stroke(); void q; g.restore();
}
export function craneHook(g, x, y, S) { g.save(); g.translate(x, y); g.scale(S, S); g.fillStyle = 'rgba(0,30,20,.3)'; g.beginPath(); g.roundRect(-8, -24, 22, 26, 4); g.fill(); g.fillStyle = grad(g, -10, 0, 10, 0, '#ffe06a', '#f0bd26', '#a97a08'); g.beginPath(); g.roundRect(-11, -28, 22, 26, 4); g.fill(); g.strokeStyle = 'rgba(60,40,0,.7)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#26262c'; g.beginPath(); g.arc(0, -16, 6, 0, TAU); g.fill(); g.fillStyle = '#aab0ba'; g.beginPath(); g.arc(0, -16, 3.2, 0, TAU); g.fill(); g.strokeStyle = '#26262c'; g.lineWidth = 5; g.beginPath(); g.arc(0, 6, 7, -1.7, 2.7); g.stroke(); g.strokeStyle = '#99a0ab'; g.lineWidth = 2.4; g.stroke(); g.restore(); }
// where the ball starts, how it swings, and what it really meets first (Job.aim)
export function arcGhost(g, v, it, job, S, a) {
  const met = job.aim(it), X = met ? v.ox + met.x * v.k : 0, Y = met ? v.oy - met.y * v.k : 0;
  const s = it.side || 1, m = job.gear.ballMass, r = (0.5 + 0.02 * m) * v.k, R = Math.max(7, job.box.t * 0.7) * v.k, x = v.ox + it.x * v.k, y = v.oy - it.y * v.k, bx = x - s * R * 0.94, by = y - R + R * 0.34; g.globalAlpha = a; const a0 = Math.atan2(R * 0.34, -s * 0.94 * R), a1 = Math.PI / 2; g.lineCap = 'round';
  for (const [w, c] of [[4, 'rgba(20,10,20,.4)'], [2, '#ffffff']]) { g.setLineDash([2 * S, 8 * S]); g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); g.arc(x, y - R, R, a0, a1, s > 0); g.stroke(); } g.setLineDash([]);
  g.globalAlpha = a * 0.5; g.strokeStyle = '#26262c'; g.lineWidth = 2 * S; g.beginPath(); g.moveTo(x, -4); g.lineTo(x, y - R); g.stroke(); chain(g, x, y - R, bx, by, v.k, S); g.globalAlpha = a; leadBall(g, bx, by, r, m, 0, 1); craneHook(g, x, y - R, S);
  if (met) { // the piece it hits, and the ball where it hits it
    const col = met.thing ? '#ff5a48' : met.breaks ? '#ffe14a' : '#ffffff', q = [], b = met.body; g.lineJoin = 'round'; g.beginPath(); if (b.r) g.arc(v.ox + b.x * v.k, v.oy - b.y * v.k, b.r * v.k + 2 * S, 0, TAU); else { pushBox(q, b, v.ox, v.oy, v.k, 2 * S); g.moveTo(q[0], q[1]); g.lineTo(q[2], q[3]); g.lineTo(q[4], q[5]); g.lineTo(q[6], q[7]); g.closePath(); }
    g.strokeStyle = 'rgba(20,10,30,.55)'; g.lineWidth = 6 * S; g.stroke(); g.strokeStyle = col; g.lineWidth = 3 * S; g.stroke();
    const c = () => { g.beginPath(); g.arc(X, Y, r, 0, TAU); g.moveTo(X - 6 * S, Y); g.lineTo(X + 6 * S, Y); g.moveTo(X, Y - 6 * S); g.lineTo(X, Y + 6 * S); g.stroke(); }; g.strokeStyle = 'rgba(40,0,0,.5)'; g.lineWidth = 4 * S; c(); g.strokeStyle = col; g.lineWidth = 2 * S; c();
  }
  g.globalAlpha = 1;
}
export function loadTag(g, x, y, b, S) { // the same weight as in the tooltip. Down: it carries. Two ways: it is pulled.
  const t = weight(force(b)), tie = isPull(b); g.font = `700 ${12 * S}px ${TEXT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = g.measureText(t).width + 24 * S, h = 18 * S;
  g.fillStyle = 'rgba(20,10,20,.35)'; g.fillRect(x - w / 2 + 2 * S, y - h / 2 + 3 * S, w, h); g.fillStyle = '#fffdf6'; g.fillRect(x - w / 2, y - h / 2, w, h); g.strokeStyle = 'rgba(60,30,30,.6)'; g.lineWidth = S; g.strokeRect(x - w / 2, y - h / 2, w, h);
  const a = x - w / 2 + 9 * S, head = (q) => { g.moveTo(a - 5 * S, y + q); g.lineTo(a, y + q * 6); g.lineTo(a + 5 * S, y + q); }; g.fillStyle = tie ? '#7a2fb8' : '#d2281b'; g.beginPath(); if (tie) { head(1.2 * S); head(-1.2 * S); } else { head(S); g.rect(a - 2 * S, y - 6 * S, 4 * S, 8 * S); } g.fill();
  g.fillStyle = '#2a2228'; g.fillText(t, x - w / 2 + 18 * S, y + S * 0.5);
}
// What goes the moment the charges go off: hatched pieces are wrecked, red stars are joints that break, a yellow crack
// is a joint that is only weakened.
export function doom(g, v, { kill, snap, crack }, S, at) {
  const { k, ox, oy } = v; g.save(); g.lineJoin = 'round';
  for (const b of kill) {
    if (b.kind === 'wall' || b.kind === 'scrap') continue; const p = []; g.save(); g.beginPath();
    if (b.r) g.arc(ox + b.x * k, oy - b.y * k, b.r * k, 0, TAU); else { pushBox(p, b, ox, oy, k); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.closePath(); }
    g.strokeStyle = 'rgba(255,244,228,.9)'; g.lineWidth = 4.4 * S; g.stroke(); g.strokeStyle = '#d2281b'; g.lineWidth = 2.2 * S; g.stroke(); g.clip(); g.fillStyle = 'rgba(226,61,46,.22)'; g.fill();
    const e = Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hh, h = Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hh, x0 = ox + (b.x - e) * k, y0 = oy - (b.y + h) * k, W = 2 * e * k, H = 2 * h * k, d = 9 * S; g.beginPath(); for (let q = -H; q < W; q += d) { g.moveTo(x0 + q, y0 + H); g.lineTo(x0 + q + H, y0); } g.strokeStyle = 'rgba(210,40,27,.75)'; g.lineWidth = 2 * S; g.stroke(); g.restore();
  }
  for (const j of crack) { const q = at(j), x = ox + q.x * k, y = oy - q.y * k, z = () => { g.beginPath(); g.moveTo(x - 7 * S, y - 4 * S); g.lineTo(x - 2 * S, y + 2 * S); g.lineTo(x + 1.5 * S, y - 3 * S); g.lineTo(x + 7 * S, y + 4 * S); g.stroke(); }; g.strokeStyle = 'rgba(30,14,10,.85)'; g.lineWidth = 5.4 * S; z(); g.strokeStyle = '#ffd84a'; g.lineWidth = 2.6 * S; z(); }
  for (const j of snap) { const q = at(j), x = ox + q.x * k, y = oy - q.y * k; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + 0.2, l = (i % 2 ? 4.6 : 9.4) * S; g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } g.closePath(); g.strokeStyle = '#fff8e8'; g.lineWidth = 3.4 * S; g.stroke(); g.fillStyle = '#d2281b'; g.fill(); }
  g.restore();
}
