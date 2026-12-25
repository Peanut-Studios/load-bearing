// Draws a job: the model on its cutting mat, the plan, the fall. Nothing here changes the job.
// Everything static is painted once to offscreen canvases (scene_back.js, scene_model.js); a frame is one background
// picture, one soft shadow, the pieces, the marks and the paper smoke.
import { cv, clamp, strHash } from './scene_tex.js';
import { Shop, paintModel, cables, pushBox, depthOf, DEPTH_Y } from './scene_model.js';
import { makeBack, plateSize } from './scene_back.js';
import { Fx, prepareBang } from './scene_fx.js';
import { lineStrip, pin, ring, cutMark, winch, leadBall, chain, craneHook, arcGhost, loadTag, doom } from './scene_marks.js';
import { jointAt } from './physics.js';
import { force, isPull } from './format.js';
export { drawThumb } from './scene_thumb.js';

const ZOOM_MIN = 0.8;

export class Scene {
  constructor(canvas) {
    this.canvas = canvas; this.g = canvas.getContext('2d', { alpha: false });
    this.ins = { left: 0, top: 0, right: 0, bottom: 0 }; this.fx = new Fx(); this.shops = new Map(); this.zoom = 1; this.goal = 1; this.job = null; this.vy = new Float32Array(8192); this.nums = new WeakMap(); this.quality = 'auto'; this.slow = false; this.late = 0; this.seen = [];
    this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth || 1280, h = this.canvas.clientHeight || 720, S = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(2.2e6 / (w * h)));
    const W = Math.round(w * S), H = Math.round(h * S); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.S = S; this.W = W; this.H = H; if (this.job) this.fit();
  }
  setInsets(o) { this.ins = { ...this.ins, ...o }; if (this.job) this.fit(); }
  setJob(job, { instant = false } = {}) {
    void instant; this.job = job; this.fx.clear(); this.zoom = this.goal = 1; this.mid = this.midGoal = 0; this.vy.fill(0); this.seen = [];
    this.mass = 0; this.top = 1; for (const b of job.w.bodies) if (b.group === 'main' && b.m) { this.mass += b.m; if (b.kind !== 'wall' && force(b) > this.top) this.top = force(b); }
    this.fit();
  }
  fit() { // the camera, the fronts and the table for this job at this size
    const { job, S, W, H, ins } = this, f = { l: ins.left * S, t: ins.top * S, r: W - ins.right * S, b: H - ins.bottom * S };
    let l = job.box.l, r = job.box.r; for (const t of job.things) { l = Math.min(l, t.x - t.w / 2); r = Math.max(r, t.x + t.w / 2); }
    const t = Math.max(job.box.t, 2.6), d = depthOf(job.box.t); this.d = d;
    const wide = Math.max(120, f.r - f.l - 96 * S), room = (k) => f.b - 15 * S - plateSize(k, S, d).thick - plateSize(k, S, d).front;
    let k = Math.min(92 * S, wide / (r - l + 1.6 + d)); for (let i = 0; i < 4; i++) k = Math.min(k, (room(k) - f.t - 40 * S) / (t + d * DEPTH_Y)); k = Math.max(3, Math.round(k * 50) / 50);
    this.k = k; this.oy = Math.round(room(k)); this.cx = Math.round((f.l + f.r) / 2 + 8 * S); this.ox = Math.round(this.cx - ((l + r + d * 0.6) / 2) * k); this.free = f; this.occ = [l, r];
    const site = job.b, style = site.district ?? 1, mx = Math.ceil(Math.max(this.cx, W - this.cx) * (1 / ZOOM_MIN - 1) + 14 * S), my = Math.ceil(Math.max(this.oy, H - this.oy) * (1 / ZOOM_MIN - 1) + 14 * S);
    const key = [site.id, W, H, k, this.ox, this.oy, f.l, f.t, f.r].join('|');
    if (key !== this.backKey) { this.backKey = key; this.back = makeBack({ W, H, mx, my, k, S, d, ox: this.ox, oy: this.oy, free: f, occ: this.occ, t: job.box.t, seed: strHash(site.id || 'x'), style }); this.mx = mx; this.my = my; }
    if (!this.shop || this.shopFor !== site.id) { this.shop = new Shop(); this.shopFor = site.id; }
    this.shop.prepare(job.kit.pieces, k, d);
    prepareBang(job.gear.radius * k);
    this.strip = lineStrip(job, k, S, this.occ, [(f.l + 34 * S - this.ox) / k, (f.r - 20 * S - this.ox) / k]);
  }
  // ------------------------------------------------------------ camera
  view(shake = true) {
    const z = this.zoom, k = this.k * z, x = shake ? Math.round(this.fx.sx * this.S) : 0, y = shake ? Math.round(this.fx.sy * this.S) : 0;
    return { k, z, sx: x, sy: y, d: this.d, ox: this.cx + (this.ox - this.cx - (this.mid || 0) * this.k) * z + x, oy: this.oy + y };
  }
  toWorld(px, py) { const v = this.view(false); return { x: (px * this.S - v.ox) / v.k, y: (v.oy - py * this.S) / v.k }; }
  toPage(x, y) { const v = this.view(false); return { x: (v.ox + x * v.k) / this.S, y: (v.oy - y * v.k) / this.S }; }
  get busy() { return this.fx.busy || Math.abs(this.zoom - this.goal) > 0.0015; }

  handle(events) { this.fx.tint = !!(this.look && this.look.smoke); if (events && events.length) this.fx.handle(events, this.k * this.zoom); }
  update(dt) {
    const job = this.job; if (!job || !dt) return;
    const run = job.state === 'run';
    if (run) this.landings();
    if (run) { // step back when several pieces, not one flying plank, leave the picture
      const x0 = (this.free.l - this.ox) / this.k + 0.3, x1 = (this.free.r - this.ox) / this.k - 0.3; let l = x0, r = x1, n = 0; for (const b of job.w.bodies) if (b.group === 'main' && b.kind !== 'ground' && (b.l < x0 || b.rt > x1)) { n++; if (b.l < l) l = b.l; if (b.rt > r) r = b.rt; }
      if (n > 3) { const c = (this.cx - this.ox) / this.k, q = clamp(Math.min((this.cx - this.free.l) / this.k / Math.max(0.1, c - l + 0.5), (this.free.r - this.cx) / this.k / Math.max(0.1, r - c + 0.5)), ZOOM_MIN, 1); if (q < this.goal - 0.02) this.goal = q; }
    }
    if (this.zoom !== this.goal) { this.zoom += (this.goal - this.zoom) * Math.min(1, dt * 2.6); if (Math.abs(this.zoom - this.goal) < 0.0015) this.zoom = this.goal; }
    for (const p of job.fused) { const q = this.pinHead(p); this.fx.spark(q.x, q.y, this.k * this.zoom); }
    this.fx.update(dt);
  }
  landings() { // how much weight stopped falling this frame, and where
    let m = 0, x = 0, l = 1e9, r = -1e9; const v = this.vy;
    for (const b of this.job.w.bodies) { if (b.kind === 'ground' || b.id >= v.length) continue; const was = v[b.id]; v[b.id] = b.vy; if (was < -2.5 && b.vy > was * 0.45 && b.b < 1.2) { const p = b.m * Math.min(3, -was / 5); m += p; x += p * b.x; l = Math.min(l, b.l); r = Math.max(r, b.rt); } }
    const f = m / Math.max(1, this.mass); if (f > 0.008) this.fx.land(x / m, clamp(f * 7, 0, 1), this.k * this.zoom, Math.min(r - l, 8));
  }
  pinHead(p) { const v = this.k * this.zoom; return { x: p.x + (9 * this.S) / v, y: p.y + (24 * this.S) / v }; }

  // ------------------------------------------------------------ one picture
  // Slow computers (no graphics card) get plainer rubble while it falls: 'auto' watches the frame rate, 'full' and 'light' force it.
  pace() { const t = performance.now(), d = t - (this.last || 0), run = this.job && this.job.state === 'run'; this.last = t; if (d < 120 && run) { this.ema = (this.ema || 16) * 0.9 + d * 0.1; if (this.ema > 25) { if (++this.late > 14) this.slow = true; } else this.late = 0; } this.light = run && (this.quality === 'light' || (this.quality === 'auto' && this.slow)); this.fx.light = this.light; }
  draw(o = {}) {
    const { g, job, S, W, H } = this, v = this.view(), { k, z, ox, oy } = v; g.setTransform(1, 0, 0, 1, 0, 0);
    this.pace(); if (!job) { g.fillStyle = '#1f9a63'; g.fillRect(0, 0, W, H); return; }
    const bx = ox - (this.ox + this.mx) * z, by = oy - (this.oy + this.my) * z; if (z === 1) g.drawImage(this.back, bx, by); else if (z === this.goal) { // the camera has come to rest further out: keep that picture
      if (this.farZ !== z || this.farOf !== this.back) { this.farZ = z; this.farOf = this.back; const m = 14 * S; this.far = cv(W + 2 * m, H + 2 * m); const f = this.far.getContext('2d'); f.imageSmoothingQuality = 'high'; f.drawImage(this.back, bx - v.sx + m, by - v.sy + m, this.back.width * z, this.back.height * z); this.farM = m; }
      g.drawImage(this.far, v.sx - this.farM, v.sy - this.farM);
    } else g.drawImage(this.back, bx, by, this.back.width * z, this.back.height * z);
    const w = job.w; this.shadow(v);
    paintModel(g, v, w.bodies, this.shop, { tape: o.tape, top: this.top, light: this.light });
    cables(g, v, w.joints);
    this.scorch(v);
    this.lineMark(v);
    if (o.hover && !o.hover.dead) { const p = [], b = o.hover; g.lineJoin = 'round'; g.beginPath(); if (b.r) g.arc(ox + b.x * k, oy - b.y * k, b.r * k + 2 * S, 0, 7); else { pushBox(p, b, ox, oy, k, 2 * S); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.lineTo(p[4], p[5]); g.lineTo(p[6], p[7]); g.closePath(); } g.strokeStyle = 'rgba(20,10,30,.55)'; g.lineWidth = 5.5 * S; g.stroke(); g.strokeStyle = '#fff36b'; g.lineWidth = 2.8 * S; g.stroke(); }
    if (o.tape) { const all = w.bodies.filter((b) => b.group === 'main' && b.kind !== 'wall' && force(b) > 1).sort((a, b) => force(b) - force(a)), tie = all.find(isPull), list = all.slice(0, 3); if (tie && !list.includes(tie) && force(tie) > this.top * 0.03) list.push(tie); const at = job.plan.map((q) => [ox + q.x * k + 14 * S, oy - q.y * k - 16 * S]); for (const b of list) { const x = ox + b.x * k; let y = oy - b.y * k, n = 0; while (n++ < 6 && at.some((q) => Math.abs(q[0] - x) < 52 * S && Math.abs(q[1] - y) < 21 * S)) y += 22 * S; at.push([x, y]); loadTag(g, x, y, b, S); } }
    this.planMarks(v, o);
    if (job.balls) for (const q of job.balls) this.ball(v, q);
    this.fx.draw(g, v, S);
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  scorch(v) { // soot where a charge went off and the piece held
    const { g } = this, { k, ox, oy } = v;
    for (const b of this.job.w.bodies) if (b.soot && !b.dead) {
      g.save(); g.setTransform(b.c, -b.s, b.s, b.c, ox + b.x * k, oy - b.y * k); g.beginPath(); if (b.r) g.arc(0, 0, b.r * k, 0, 7); else g.rect(-b.hw * k, -b.hh * k, 2 * b.hw * k, 2 * b.hh * k); g.clip();
      for (const q of b.soot) { const x = q.x * k, y = -q.y * k, R = q.r * k, f = g.createRadialGradient(x, y, R * 0.1, x, y, R); f.addColorStop(0, 'rgba(18,12,12,.82)'); f.addColorStop(0.45, 'rgba(24,16,14,.55)'); f.addColorStop(1, 'rgba(30,20,16,0)'); g.fillStyle = f; g.fillRect(x - R, y - R, 2 * R, 2 * R); }
      g.restore();
    }
  }
  shadow(v) { // cast on the mat behind and gathered under the pieces: a few thin layers, each a little larger, make a soft edge
    const { g, S } = this, k = v.k, off = Math.min(46 * S, (0.45 + 0.045 * this.job.box.t) * k), pl = plateSize(this.k, S, this.d), oy = v.oy, back = oy - pl.back * v.z, main = [], floor = [];
    for (const b of this.job.w.bodies) {
      if (b.kind === 'ground' || b.hook) continue; const e = b.r || Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hh, h = b.r || Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hh;
      if (b.kind !== 'scrap') main.push(b);
      if (b.y - h < 0.3) floor.push(v.ox + (b.x - e) * k, v.ox + (b.x + e) * k);
    }
    g.save(); g.beginPath(); g.rect(0, 0, this.W, back); g.clip(); const n = this.job.state === 'run' ? (this.light || main.length > 170 ? 1 : 2) : main.length > 200 ? 2 : 4, p = [];
    for (let i = 0; i < n; i++) { p.length = 0; const grow = ((n - 1 - i) * 2.2 - 1.5) * S, x = v.ox + off + i * 0.8 * S, y = oy + off * 0.35; for (const b of main) if (b.r) { const R = b.r * k * 0.88 + grow; p.push(x + b.x * k - R, y - b.y * k - R, x + b.x * k + R, y - b.y * k - R, x + b.x * k + R, y - b.y * k + R, x + b.x * k - R, y - b.y * k + R); } else pushBox(p, b, x, y, k, grow); g.fillStyle = `rgba(0,34,28,${[0, 0.34, 0.2, 0, 0.11][n]})`; quads(g, p); }
    g.restore(); // on the plate it runs back and to the right
    for (let i = 0; i < 3; i++) { p.length = 0; const w = (3 - i) * 1.8 * S; for (let j = 0; j < floor.length; j += 2) { const a = floor[j] - w, b = floor[j + 1]; p.push(a, oy + w, b + w * 1.5, oy + w, b + off * 0.9 + w * 2, back + 3 * S - w * 0.4, a + off * 0.4, back + 3 * S - w * 0.4); } g.fillStyle = 'rgba(28,18,16,.20)'; quads(g, p); }
  }
  lineMark(v) { const s = this.strip, g = this.g, x = v.ox + s.x * v.k, y = v.oy - this.job.line * v.k; if (v.z === 1) g.drawImage(s.c, Math.round(x - s.px), Math.round(y - s.py)); else g.drawImage(s.c, x - s.px * v.z, y - s.py * v.z, s.c.width * v.z, s.c.height * v.z); }
  number(p, i) { let n = this.nums.get(p); if (!n) { const m = this.seen.find((q) => q.lx === p.lx && q.ly === p.ly && q.part === p.part && q.delay === p.delay); n = m ? m.n : i + 1; } return n; }
  planMarks(v, o) {
    const { g, job, S } = this, { k, ox, oy } = v, X = (x) => ox + x * k, Y = (y) => oy - y * k, R = job.gear.radius * k, plan = job.plan;
    const spool = (it, a = 1) => { const s = it.side || 1, ex = (s > 0 ? job.box.r : job.box.l) + s * (5 + job.box.t * 0.5), wx = clamp(X(ex), this.free.l + 34 * S, this.free.r - 34 * S); winch(g, X(it.x), Y(it.y), wx, Y(0.4), s, S, k, a, it.pull); };
    for (const it of plan) if (it.type === 'winch') spool(it);
    for (const f of job.w.fields) if (f.until > job.w.time && !f.body.dead) { const b = f.body; spool({ x: b.x + b.c * f.lx - b.s * f.ly, y: b.y + b.s * f.lx + b.c * f.ly, side: f.x > (job.box.l + job.box.r) / 2 ? 1 : -1, pull: job.w.time }); }
    for (const it of plan) { if (it.type === 'cut') cutMark(g, v, it.body, it.x, it.y, S, it === o.selected ? 2 : 1); if (it.type === 'ball') arcGhost(g, v, it, job, S, it === o.selected ? 1 : 0.85); }
    if (o.selected && plan.includes(o.selected) && o.selected.type === 'charge') ring(g, X(o.selected.x), Y(o.selected.y), R, S, 1);
    const brass = this.look && this.look.brass;
    if (job.canPlan()) { const one = o.ghost && o.ghost.type === 'charge' ? { ...o.ghost, delay: 0 } : null; if (one || plan.some((q) => q.type === 'charge')) doom(g, v, job.preview(one), S, jointAt); }
    let i = 0; if (plan.length) this.seen = []; const pins = []; for (const it of plan) if (it.type === 'charge') { const n = ++i; this.nums.set(it, n); this.seen.push({ lx: it.lx, ly: it.ly, part: it.part, delay: it.delay, n }); pins.push([it, n]); }
    job.fused.forEach((it, j) => { const n = this.number(it, j); this.nums.set(it, n); pins.push([it, n]); });
    for (const [it, n] of pins) { if (it === o.selected) continue; pin(g, X(it.x), Y(it.y), n, it.delay, S, 1, false, brass); }
    for (const [it, n] of pins) if (it === o.selected) pin(g, X(it.x), Y(it.y), n, it.delay, S, 1, true, brass);
    const h = o.ghost; if (h) { if (h.type === 'charge') { ring(g, X(h.x), Y(h.y), R, S, 0.9); pin(g, X(h.x), Y(h.y), i + 1, 0, S, 0.62, false, brass); } else if (h.type === 'winch') spool(h, 0.62); else if (h.type === 'ball') arcGhost(g, v, h, job, S, 0.7); else if (h.type === 'cut') { const b = o.hover || job.pick(h.x, h.y); if (b) cutMark(g, v, b, h.x, h.y, S, 0.75); } }
  }
  ball(v, q) { const { g, S } = this, k = v.k, X = (x) => v.ox + x * k, Y = (y) => v.oy - y * k, b = q.ball, h = q.hook; g.strokeStyle = '#26262c'; g.lineWidth = 2.4 * S; g.beginPath(); g.moveTo(X(h.x) - 2 * S, -5); g.lineTo(X(h.x) - 2 * S, Y(h.y)); g.moveTo(X(h.x) + 2 * S, -5); g.lineTo(X(h.x) + 2 * S, Y(h.y)); g.stroke(); chain(g, X(h.x), Y(h.y), X(b.x), Y(b.y), k, S); leadBall(g, X(b.x), Y(b.y), b.r * k, this.job.gear.ballMass, Math.atan2(b.x - h.x, h.y - b.y)); craneHook(g, X(h.x), Y(h.y), S); }
}
const quads = (g, a) => { g.beginPath(); for (let i = 0; i < a.length; i += 8) { g.moveTo(a[i], a[i + 1]); g.lineTo(a[i + 2], a[i + 3]); g.lineTo(a[i + 4], a[i + 5]); g.lineTo(a[i + 6], a[i + 7]); g.closePath(); } g.fill(); };
