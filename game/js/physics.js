// Rigid boxes, welded joints that carry load and break, contacts with friction.
// A small "soft step" solver (after Box2D v3): 8 substeps a frame, warm started.
// Pure and deterministic: only + - * / and sqrt, no trig, no Math.random, so the
// same building and the same plan fall the same way in every browser and in Node.
import { MATERIALS } from './materials.js';

export const DT = 1 / 60;
export const SUB = 8;
const H = DT / SUB;
const INV_H = 1 / H;
export const GRAVITY = 14;
const SLOP = 0.01;
const PUSHOUT = 4;
const MARGIN = 0.06;
const TAU = 6.283185307179586;

function soft(hertz, zeta) {
  const om = TAU * hertz;
  const a1 = 2 * zeta + H * om;
  const a2 = H * om * a1;
  const a3 = 1 / (1 + a2);
  return { bias: om / a1, mass: a2 * a3, imp: a3 };
}
const CS = soft(40, 10);
const JS = soft(110, 4);

const REST = 40;
const MAX_BODIES = 460;                // pieces stop splitting past this, so the biggest jobs stay light

export class Body {
  constructor(o) {
    this.id = 0;                        // set by World.add
    this.kind = o.kind || 'wall';      // col, slab, wall, brace, cable, ball, ground, prop
    this.mat = o.mat || 'balsa';
    this.x = o.x; this.y = o.y;
    this.hw = o.w / 2; this.hh = o.h / 2;
    this.r = o.r || 0;                 // > 0: a disc
    this.c = o.c ?? 1; this.s = o.s ?? 0;
    this.vx = o.vx || 0; this.vy = o.vy || 0; this.w = o.av || 0;
    const m = MATERIALS[this.mat];
    const area = this.r ? 3.1416 * this.r * this.r : o.w * o.h;
    this.m = o.fixed ? 0 : Math.max(0.05, area * (o.density ?? m.density));
    this.im = this.m ? 1 / this.m : 0;
    const I = this.r ? this.m * this.r * this.r / 2 : this.m * (o.w * o.w + o.h * o.h) / 12;
    this.ii = this.m ? 1 / Math.max(I, this.m * 0.02) : 0;
    this.dx = 0; this.dy = 0; this.da = 0; // motion since the frame started
    this.group = o.group || 'main';     // main, neighbour name, debris
    this.skin = o.skin || null;         // drawing hint
    this.tough = (o.tough ?? 1) * m.tough;
    this.strong = o.strong ?? 1;        // joint strength multiplier
    this.grip = o.grip ?? 1;            // glue that is stronger from the start, whatever it carries
    this.hard = o.hard ?? 1;            // how much more charge it takes
    this.crack = 0;                     // 0 to 1, damage
    this.gen = o.gen || 0;              // how many times it was split
    this.dead = false;
    this.joints = [];
    this.load = 0;                      // weight carried, for the load view (nothing in the rules reads it)
    this.pull = 0;                      // the same for pieces that are pulled: ties, hold-downs
    this.soot = null;                   // where charges went off without wrecking it, for the picture
    this.use = 0;                       // worst joint use, 0 to 1 and more
    this.hit = 0;                       // biggest contact impulse this frame
    this.x0 = o.x0 ?? o.x; this.y0 = o.y0 ?? o.y;
    this.rest = 0;                      // frames spent still; at REST it is frozen until something moves it
    this.frozen = false;
    this.m0 = this.im; this.i0 = this.ii;
    this.aabb();
  }
  aabb() {
    const ex = this.r || Math.abs(this.c) * this.hw + Math.abs(this.s) * this.hh;
    const ey = this.r || Math.abs(this.s) * this.hw + Math.abs(this.c) * this.hh;
    this.l = this.x - ex; this.rt = this.x + ex; this.b = this.y - ey; this.t = this.y + ey;
  }
}

class Joint {
  constructor(a, b, ax, ay, o) {
    this.a = a; this.b = b;
    this.lax = a.c * (ax - a.x) + a.s * (ay - a.y); this.lay = -a.s * (ax - a.x) + a.c * (ay - a.y);
    this.lbx = b.c * (ax - b.x) + b.s * (ay - b.y); this.lby = -b.s * (ax - b.x) + b.c * (ay - b.y);
    // relative rotation at rest: qb = qa * q0
    this.rc = a.c * b.c + a.s * b.s; this.rs = a.c * b.s - a.s * b.c;
    // axis from a to b, in a's frame
    this.nx = a.c * o.nx + a.s * o.ny; this.ny = -a.s * o.nx + a.c * o.ny;
    this.sT = o.sT; this.sC = o.sC; this.sV = o.sV; this.sM = o.sM; // strengths
    this.pin = !!o.pin;
    this.rope = o.rope || 0;            // > 0: only pulls, at this length (anchors at the body centres)
    this.jx = 0; this.jy = 0; this.jm = 0;
    this.fx = 0; this.fy = 0; this.fm = 0; // averages over the frame
    this.dmg = 0; this.use = 0; this.dead = false;
  }
}

class Contact {
  constructor(a, b) {
    this.a = a; this.b = b; this.n = 0; this.nx = 0; this.ny = 0; this.mu = 0.6;
    this.p = [mp(), mp()];
    this.stamp = 0;
  }
}
const mp = () => ({ rax: 0, ray: 0, rbx: 0, rby: 0, sep: 0, base: 0, ni: 0, ti: 0, max: 0, nm: 0, tm: 0, id: -1 });

export class World {
  constructor(seed = 1) {
    this.bodies = []; this.joints = []; this.contacts = new Map(); this.list = [];
    this.ids = 0; this.waking = [];
    this.time = 0; this.frame = 0; this.events = []; this.seed = seed >>> 0 || 1;
    this.breakable = true; this.damp = 0;
    this.noHit = new Set();
    this.fields = []; // steady pulls: {body, fx, fy, until}
    this.quiet = 0;
    this.ground = this.add(new Body({ kind: 'ground', mat: 'board', x: 0, y: -5, w: 4000, h: 10, fixed: true, group: 'ground' }));
  }
  rand() { // xorshift
    let x = this.seed; x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; this.seed = x; return x / 4294967296;
  }
  add(b) { b.id = ++this.ids; if (!b.root) b.root = b.id; this.bodies.push(b); return b; }
  weld(a, b, x, y, o) {
    const j = new Joint(a, b, x, y, o); this.joints.push(j); a.joints.push(j); b.joints.push(j); return j;
  }
  emit(type, o) { this.events.push({ type, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }

  // ---------------------------------------------------------------- contacts
  collide() {
    for (const b of this.waking) if (!b.dead) this.wake(b);
    this.waking.length = 0;
    const bs = this.bodies;
    for (const b of bs) b.aabb();
    // sweep along x; the ground is tested apart
    const g = this.ground;
    const s = this.sorted || (this.sorted = []);
    s.length = 0;
    for (const b of bs) if (b !== g && !b.dead && !b.hook) s.push(b);
    s.sort((p, q) => p.l - q.l || p.id - q.id);
    const st = ++this.frame;
    const list = this.list; list.length = 0;
    for (let i = 0; i < s.length; i++) {
      const a = s[i];
      if (a.im && a.b < MARGIN) this.pair(g, a, st, list);
      const lim = a.rt + MARGIN;
      for (let k = i + 1; k < s.length; k++) {
        const b = s[k];
        if (b.l > lim) break;
        if (b.b > a.t + MARGIN || b.t < a.b - MARGIN) continue;
        if (!a.im && !b.im) continue;
        if ((a.kind === 'wall' || b.kind === 'wall') && !panelHits(a, b)) continue;
        if (a.frozen !== b.frozen) this.nudge(a.frozen ? a : b, a.frozen ? b : a);
        if (a.id < b.id) this.pair(a, b, st, list); else this.pair(b, a, st, list);
      }
    }
    if (st % 30 === 0) for (const [k, c] of this.contacts) if (c.stamp < st) this.contacts.delete(k);
  }
  // A frozen piece wakes when something that moves reaches it: at the start of the next frame, because this frame's
  // contacts are already worked out for a piece that cannot move.
  nudge(f, m) { if (m.vx * m.vx + m.vy * m.vy + m.w * m.w * 0.2 > 0.5) this.waking.push(f); }
  wake(b) { if (b.frozen) { b.frozen = false; b.im = b.m0; b.ii = b.i0; } b.rest = 0; }
  wakeAll() { for (const b of this.bodies) this.wake(b); this.quiet = 0; }
  linked(a, b) {
    const s = a.joints.length < b.joints.length ? a : b, o = s === a ? b : a;
    for (const j of s.joints) if (j.a === o || j.b === o) return true;
    return false;
  }
  pair(a, b, st, list) {
    if (!a.im && !b.im) return;
    if (this.linked(a, b)) return;
    if (a.ghost || b.ghost) return;
    if (this.noHit.size && this.noHit.has(pairKey(a, b))) return;
    const key = a.id * 65536 + b.id;
    let c = this.contacts.get(key);
    if (!c) { c = new Contact(a, b); this.contacts.set(key, c); }
    const fresh = c.stamp !== st - 1;
    if (fresh) { c.p[0].id = c.p[1].id = -1; c.p[0].ni = c.p[1].ni = c.p[0].ti = c.p[1].ti = 0; }
    manifold(c);
    if (!c.n) { c.stamp = 0; return; }
    // Panels that already overlap when they come free stay overlapped: they slide past each other like sheets of card.
    if (fresh && a.kind === 'wall' && b.kind === 'wall' && Math.min(c.p[0].sep, c.n > 1 ? c.p[1].sep : 0) < -0.12) { this.noHit.add(pairKey(a, b)); return; }
    c.stamp = st;
    c.mu = Math.sqrt(MATERIALS[a.mat].mu * MATERIALS[b.mat].mu);
    const nx = c.nx, ny = c.ny, tx = -ny, ty = nx;
    for (let i = 0; i < c.n; i++) {
      const p = c.p[i];
      const rnA = p.rax * ny - p.ray * nx, rnB = p.rbx * ny - p.rby * nx;
      const kn = a.im + b.im + a.ii * rnA * rnA + b.ii * rnB * rnB;
      p.nm = kn > 0 ? 1 / kn : 0;
      const rtA = p.rax * ty - p.ray * tx, rtB = p.rbx * ty - p.rby * tx;
      const kt = a.im + b.im + a.ii * rtA * rtA + b.ii * rtB * rtB;
      p.tm = kt > 0 ? 1 / kt : 0;
      p.base = p.sep - ((p.rbx - p.rax) * nx + (p.rby - p.ray) * ny);
      p.max = 0;
    }
    list.push(c);
  }

  // ---------------------------------------------------------------- one frame
  step() {
    this.collide();
    const bs = this.bodies, js = this.joints, cs = this.list;
    const g = -GRAVITY * H, damp = 1 / (1 + H * (0.05 + this.damp)), adamp = 1 / (1 + H * (0.25 + this.damp));
    for (const j of js) { j.fx = 0; j.fy = 0; j.fm = 0; }
    for (const f of this.fields) if (f.from <= this.time && f.until > this.time) this.pull(f);
    for (const b of bs) { b.dx = 0; b.dy = 0; b.da = 0; b.hit = 0; }
    for (let k = 0; k < SUB; k++) {
      for (const b of bs) {
        if (!b.im) continue;
        b.vx *= damp; b.vy = b.vy * damp + g; b.w *= adamp;
      }
      for (let i = 0; i < js.length; i++) warmJoint(js[i]);
      for (let i = 0; i < cs.length; i++) warmContact(cs[i]);
      for (let i = 0; i < js.length; i++) solveJoint(js[i], true);
      for (let i = 0; i < cs.length; i++) solveContact(cs[i], true);
      for (const b of bs) {
        if (!b.im) continue;
        const dx = b.vx * H, dy = b.vy * H, da = b.w * H;
        b.x += dx; b.y += dy; b.dx += dx; b.dy += dy; b.da += da;
        const c = b.c - b.s * da, s = b.s + b.c * da, inv = 1 / Math.sqrt(c * c + s * s);
        b.c = c * inv; b.s = s * inv;
      }
      for (let i = 0; i < js.length; i++) solveJoint(js[i], false);
      for (let i = 0; i < cs.length; i++) solveContact(cs[i], false);
      for (let i = 0; i < js.length; i++) { const j = js[i]; j.fx += j.jx; j.fy += j.jy; j.fm += j.jm; }
    }
    for (const j of js) if (j.pin) { // a little friction in every hinge
      const a = j.a, b = j.b, d = (b.w - a.w) * 0.04 / (a.ii + b.ii || 1);
      a.w += d * a.ii; b.w -= d * b.ii;
      if (a === this.ground && b.y < b.hh + 0.04 && Math.abs(b.s) < 0.3) this.snap(j); // a stick hinged to the ground has fallen flat
    }
    this.time += DT;
    this.stress();
    if (this.breakable) { this.impacts(); this.panels(); }
    this.reap();
    let e = 0;
    for (const b of this.bodies) {
      if (!b.im) continue;
      const v = b.vx * b.vx + b.vy * b.vy + b.w * b.w * 0.3;
      if (v > e) e = v;
      if (v < 0.06 && !b.joints.length && b.kind !== 'ball') { if (++b.rest > REST && this.breakable) { b.frozen = true; b.im = 0; b.ii = 0; b.vx = 0; b.vy = 0; b.w = 0; } } else b.rest = 0;
    }
    this.fastest = Math.sqrt(e);
    this.quiet = this.fastest < 0.35 && !this.strained ? this.quiet + 1 : 0;
  }

  // A winch: a cable from a piece to a point beside the site, wound in with a steady force.
  pull(f) {
    let b = f.body;
    while (b.dead && b.parts) { b = b.parts[f.ly * (b.parts[1].y - b.parts[0].y) + f.lx > 0 ? 1 : 0]; f.lx = 0; f.ly = 0; }
    f.body = b;
    if (b.dead) { f.until = 0; return; }
    this.wake(b);
    const rx = b.c * f.lx - b.s * f.ly, ry = b.s * f.lx + b.c * f.ly;
    const dx = f.x - b.x - rx, dy = f.y - b.y - ry, d = Math.sqrt(dx * dx + dy * dy);
    if (d < 1.5 || (!b.joints.length && b.vx * b.vx + b.vy * b.vy > 100)) { f.until = 0; return; } // wound in, or torn off and flying
    const J = f.force * Math.min(1, (this.time - f.from) * 3) * DT, ux = dx / d, uy = dy / d;
    b.vx += ux * J * b.im; b.vy += uy * J * b.im; b.w += (rx * uy - ry * ux) * J * b.ii;
  }

  // Reads the force in every joint and breaks the ones that carry too much.
  stress() {
    const k = 1 / DT; // summed impulses over the frame -> mean force
    this.strained = false;
    for (const b of this.bodies) { b.load = 0; b.pull = 0; b.use = 0; }
    for (const j of this.joints) {
      if (j.dead) continue;
      const a = j.a, b = j.b;
      const nx = a.c * j.nx - a.s * j.ny, ny = a.s * j.nx + a.c * j.ny;
      const fx = j.fx * k, fy = j.fy * k, M = Math.abs(j.fm * k);
      const N = fx * nx + fy * ny, V = Math.abs(-fx * ny + fy * nx); // N < 0: pulled apart; N > 0: pushed together
      const comp = N > 0 ? N / j.sC : 0;
      const bend = (N < 0 ? -N / j.sT : 0) + V / j.sV + (j.pin ? 0 : M / j.sM);
      const use = comp + bend;
      j.use = j.use * 0.7 + use * 0.3; // a jolt that lasts one frame is not a load
      if (use > a.use) a.use = use;
      if (use > b.use) b.use = use;
      const down = N > V ? N : V; // a beam glued by its end hands its weight on sideways
      if (down > a.load) a.load = down;
      if (down > b.load) b.load = down;
      if (-N > a.pull) a.pull = -N;
      if (-N > b.pull) b.pull = -N;
      if (!this.breakable) continue;
      if (j.use > 1) {
        this.strained = true;
        const was = j.dmg;
        j.dmg += Math.min(0.3, (j.use - 1) * 0.25 + 0.004);
        if (was === 0) this.emit('creak', { x: a.x + a.c * j.lax - a.s * j.lay, y: a.y + a.s * j.lax + a.c * j.lay, use });
        if (j.dmg >= 1) {
          // A post that is squeezed too hard snaps in the middle; anything else tears off.
          const col = a.kind === 'col' ? a : b.kind === 'col' ? b : null;
          if (col && comp > bend * 1.5 && this.split(col, true)) continue;
          this.snap(j);
        }
      } else if (j.dmg > 0) j.dmg = Math.max(0, j.dmg - 0.01);
    }
    for (const c of this.list) { // what only lies on something weighs on it too, also when it is frozen
      const a = c.a, b = c.b, up = Math.abs(c.ny);
      let f = 0;
      for (let i = 0; i < c.n; i++) f += c.p[i].ni * INV_H;
      if (a.frozen || b.frozen) f = Math.max(f, (a.frozen ? a : b).m * GRAVITY * up);
      if (f > a.load) a.load = f;
      if (f > b.load) b.load = f;
    }
  }
  snap(j, quiet) {
    if (j.dead) return;
    j.dead = true;
    const a = j.a;
    if (!quiet) this.emit('snap', { x: a.x + a.c * j.lax - a.s * j.lay, y: a.y + a.s * j.lax + a.c * j.lay, mat: j.b.im ? j.b.mat : a.mat, a, b: j.b });
  }
  impacts() {
    for (const c of this.list) {
      let f = 0;
      for (let i = 0; i < c.n; i++) f += c.p[i].max;
      f *= INV_H;
      if (f > c.a.hit) c.a.hit = f;
      if (f > c.b.hit) c.b.hit = f;
    }
    const n = this.bodies.length;
    for (let i = 0; i < n; i++) {
      const b = this.bodies[i];
      if (!b.im || b.dead || b.kind === 'ball') continue;
      const lim = b.tough * Math.min(b.hw, b.hh) * 2;
      if (b.hit > lim * 0.6) b.crack = Math.min(1, b.crack + 0.12 * (b.hit / lim - 0.6));
      if (b.hit > lim && b.crack > 0.2) { this.emit('hit', { x: b.x, y: b.y, f: b.hit, mat: b.mat }); if (b.kind === 'wall') this.crumple(b); else this.split(b, false); }
    }
  }
  // A panel folds up as soon as the ceiling over it comes down or goes away.
  panels() {
    const n = this.bodies.length;
    for (let i = 0; i < n; i++) {
      const b = this.bodies[i];
      if (b.kind !== 'wall' || b.dead) continue;
      if (!b.joints.length) { this.crumple(b); continue; } // torn off its floor
      if (!b.lid) continue;
      let gone = 0;
      for (const h of b.lid) if (h.dead || (h.y - h.y0) - (b.y - b.y0) < -0.25 || Math.abs(h.c) < 0.93) gone++;
      if (gone * 2 >= b.lid.length) this.crumple(b);
    }
  }
  // It turns into a few folded scraps of the same total weight.
  crumple(b) {
    for (const j of b.joints) this.snap(j, true);
    const n = this.bodies.length > MAX_BODIES ? 1 : Math.max(2, Math.min(4, Math.round(b.hw * b.hh * 4 / 1.8))), wide = b.hw * 2 / Math.min(2, n), parts = [];
    for (let i = 0; i < n; i++) {
      const w = Math.min(2.2, wide * (0.6 + this.rand() * 0.35)), h = 0.24 + this.rand() * 0.14, t = (this.rand() - 0.5) * 0.9, q = 1 / Math.sqrt(1 + t * t);
      const lx = n === 1 ? 0 : (i % 2 ? 0.5 : -0.5) * b.hw, ly = b.hh * (-0.6 + 1.2 * (i + 0.5) / n), ox = b.c * lx - b.s * ly, oy = b.s * lx + b.c * ly;
      const p = new Body({ kind: 'scrap', mat: b.mat, x: b.x + ox, y: b.y + oy, w, h, c: q, s: t * q, vx: b.vx - b.w * oy + (this.rand() - 0.5) * 1.5, vy: b.vy + b.w * ox, av: (this.rand() - 0.5) * 2, group: b.group, skin: b.skin, gen: 2, density: b.m / n / (w * h), x0: b.x0 + ox, y0: b.y0 + oy });
      p.part = b.part; p.thing = b.thing; parts.push(p); this.add(p);
    }
    b.joints = []; b.dead = true; b.parts = parts;
    this.emit('crumple', { x: b.x, y: b.y, mat: b.mat, body: b });
  }
  // Breaks a piece in two across its long side. Returns false when it is too small.
  split(b, buckle, at) {
    const horiz = b.hw >= b.hh;
    const L = horiz ? b.hw : b.hh, T = horiz ? b.hh : b.hw;
    if (b.dead || b.r || b.frozen) return false;
    if (at === undefined && (b.gen >= 2 || L < 0.6 || L < T * 0.8 || this.bodies.length > MAX_BODIES)) return false;
    const f = at ?? 0.42 + this.rand() * 0.16;
    const l1 = 2 * L * f, l2 = 2 * L - l1;
    const parts = [];
    for (let i = 0; i < 2; i++) {
      const len = i ? l2 : l1, off = i ? -L + l1 + l2 / 2 : -L + l1 / 2;
      const lx = horiz ? off : 0, ly = horiz ? 0 : off;
      const ox = b.c * lx - b.s * ly, oy = b.s * lx + b.c * ly;
      const p = new Body({
        kind: b.kind, mat: b.mat, x: b.x + ox, y: b.y + oy, w: horiz ? len - 0.02 : 2 * b.hw, h: horiz ? 2 * b.hh : len - 0.02,
        c: b.c, s: b.s, vx: b.vx - b.w * oy, vy: b.vy + b.w * ox, av: b.w, group: b.group, skin: b.skin, gen: b.gen + (at === undefined ? 1 : 0), strong: b.strong, hard: b.hard,
        x0: b.x0 + ox, y0: b.y0 + oy,
      });
      p.cut = { of: b.cut ? b.cut.of : b, u: (b.cut ? b.cut.u : 0) + (horiz ? off + L - len / 2 : 0), v: (b.cut ? b.cut.v : 0) + (horiz ? 0 : off + L - len / 2), end: i };
      p.crack = b.crack * 0.5; p.part = b.part; p.thing = b.thing; p.root = b.root; p.lid = b.lid;
      parts.push(p); this.add(p);
    }
    if (buckle) { // the halves fold out to one side
      const k = this.rand() < 0.5 ? -1 : 1, v = 1.6;
      const px = horiz ? -b.s : b.c, py = horiz ? b.c : b.s;
      for (let i = 0; i < 2; i++) { parts[i].vx += px * k * v; parts[i].vy += py * k * v; parts[i].w += (i ? 1 : -1) * k * v * (horiz ? 1 : -1) / L; }
    }
    for (const j of b.joints) {
      if (j.dead) continue;
      const A = j.a === b;
      const lx = A ? j.lax : j.lbx, ly = A ? j.lay : j.lby;
      const u = horiz ? lx : ly;
      const i = u < -L + l1 ? 0 : 1, p = parts[i];
      const off = i ? -L + l1 + l2 / 2 : -L + l1 / 2;
      if (A) { j.a = p; if (horiz) j.lax -= off; else j.lay -= off; } else { j.b = p; if (horiz) j.lbx -= off; else j.lby -= off; }
      p.joints.push(j);
      j.dmg = Math.max(j.dmg, 0);
    }
    b.joints = []; b.dead = true; b.parts = parts;
    this.emit('split', { x: b.x, y: b.y, mat: b.mat, size: L * 2, buckle: !!buckle, body: b });
    return true;
  }
  // A saw cut through a piece at a point: the two halves only touch from now on.
  cut(b, x, y) {
    const rx = x - b.x, ry = y - b.y, horiz = b.hw >= b.hh, L = horiz ? b.hw : b.hh;
    const u = horiz ? b.c * rx + b.s * ry : -b.s * rx + b.c * ry;
    const at = Math.max(0.12, Math.min(0.88, (u + L) / (2 * L)));
    this.emit('cut', { x, y, mat: b.mat });
    const ok = this.split(b, false, at); this.reap(); return ok;
  }
  kill(b, how) {
    if (b.dead || b === this.ground) return;
    for (const j of b.joints) j.dead = true;
    b.dead = true;
    this.emit('gone', { x: b.x, y: b.y, how, body: b });
  }
  reap() {
    let any = false;
    for (const j of this.joints) if (j.dead || j.a.dead || j.b.dead) { j.dead = true; any = true; }
    if (any) {
      this.joints = this.joints.filter((j) => !j.dead);
      for (const b of this.bodies) if (b.joints.length) b.joints = b.joints.filter((j) => !j.dead);
    }
    if (this.bodies.some((b) => b.dead)) this.bodies = this.bodies.filter((b) => !b.dead);
  }

  // Lets the building find its balance before the job starts, so nothing jumps at the plunger.
  settle(frames = 90, safe = 1.8) {
    this.breakable = false; this.damp = 6;
    // Pieces drawn through each other (a brace in front of a panel) never collide.
    this.collide();
    for (const c of this.list) if (c.a !== this.ground && c.p[0].sep < -0.02) this.noHit.add(pairKey(c.a, c.b));
    for (let i = 0; i < frames; i++) this.step();
    // Every joint is at least `safe` times stronger than the load it was built for: first push, pull, shear and bend
    // one by one, then their sum, because that is what breaks it.
    const k = 1 / DT;
    for (const j of this.joints) {
      const a = j.a, nx = a.c * j.nx - a.s * j.ny, ny = a.s * j.nx + a.c * j.ny, fx = j.fx * k, fy = j.fy * k;
      const N = fx * nx + fy * ny, V = Math.abs(-fx * ny + fy * nx), Mo = Math.abs(j.fm * k), q = safe * (j.a.im ? Math.min(j.a.strong, j.b.strong) : j.b.strong);
      const g = Math.max(j.a.grip, j.b.grip);
      j.sC = Math.max(j.sC * g, N * q); j.sT = Math.max(j.sT * g, -N * q * 1.6); j.sV = Math.max(j.sV * g, V * q * 1.6); j.sM = Math.max(j.sM * g, Mo * q * 1.6);
      const use = ((N > 0 ? N / j.sC : -N / j.sT) + V / j.sV + (j.pin ? 0 : Mo / j.sM)) * safe;
      if (use > 1) { j.sC *= use; j.sT *= use; j.sV *= use; j.sM *= use; }
      j.use = 0; j.dmg = 0;
    }
    for (const b of this.bodies) { b.vx = 0; b.vy = 0; b.w = 0; b.x0 = b.x; b.y0 = b.y; b.crack = 0; }
    this.breakable = true; this.damp = 0; this.time = 0; this.quiet = 0;
    this.events = [];
  }

  wakeNear(b, x, y, r) { const dx = b.x - x, dy = b.y - y; if (b.frozen && dx * dx + dy * dy < (r + 2) * (r + 2)) this.wake(b); }

  // What charges that go off together would do to things as they stand now, without doing it: the pieces they wreck
  // and the joints they break or crack. Pieces take each charge by itself, but the damage in a joint adds up. Same sums
  // as blast(). A cracked joint may still give a moment later, from the shove.
  effect(charges, radius, power) {
    const kill = new Set(), dmg = new Map(), snap = new Set();
    for (const { x, y } of charges) {
      for (const b of this.bodies) {
        if (b === this.ground || b.hook || b.dead || kill.has(b) || b.kind === 'ball') continue;
        const q = 1 - reachTo(b, x, y) / radius;
        if (q >= 0 && power * q * q >= need(b)) kill.add(b);
      }
      for (const j of this.joints) {
        if (j.dead || snap.has(j) || kill.has(j.a) || kill.has(j.b)) continue;
        const q = 1 - jointTo(j, x, y) / radius;
        if (q < 0) continue;
        const d = (dmg.get(j) ?? j.dmg) + power * q * q / need(j.b.im ? j.b : j.a) * 0.7;
        dmg.set(j, d); if (d >= 1) snap.add(j);
      }
    }
    for (const j of snap) if (kill.has(j.a) || kill.has(j.b)) snap.delete(j);
    const crack = new Set(); for (const [j, d] of dmg) if (d >= 0.35 && !snap.has(j) && !kill.has(j.a) && !kill.has(j.b)) crack.add(j);
    return { kill, snap, crack };
  }
  // A charge: wrecks what it can, cracks joints and pushes everything near it. Returns how many pieces and joints went.
  blast(x, y, radius, power) {
    this.emit('blast', { x, y, radius, power });
    let killed = 0, snapped = 0;
    for (const b of this.bodies) {
      if (b === this.ground || b.hook || b.dead) continue;
      this.wakeNear(b, x, y, radius);
      const d = reachTo(b, x, y), px = NEAR.x, py = NEAR.y;
      if (d > radius) continue;
      const q = 1 - d / radius, dmg = power * q * q;
      if (b.kind !== 'ball' && dmg >= need(b)) { this.kill(b, 'blast'); killed++; continue; }
      if (q > 0.5 && b.im && b.kind !== 'ball') (b.soot || (b.soot = [])).push({ x: b.c * (px - b.x) + b.s * (py - b.y), y: -b.s * (px - b.x) + b.c * (py - b.y), r: radius * 0.5 * q });
      b.crack = Math.min(1, b.crack + 0.4 * dmg / need(b));
      let ux = b.x - x, uy = b.y - y; const n = Math.sqrt(ux * ux + uy * uy) || 1; ux /= n; uy /= n;
      const J = Math.min(power * q * 1.2, b.m * 6) * (b.joints.length ? 0.25 : 1);
      b.vx += ux * J * b.im; b.vy += uy * J * b.im;
      b.w += ((px - b.x) * uy - (py - b.y) * ux) * J * b.ii * 0.3;
    }
    for (const j of this.joints) {
      if (j.dead || j.a.dead || j.b.dead) continue;
      const d = jointTo(j, x, y);
      if (d > radius) continue;
      const q = 1 - d / radius, m = j.b.im ? j.b : j.a;
      j.dmg += power * q * q / need(m) * 0.7;
      if (j.dmg >= 1) { this.snap(j); snapped++; }
    }
    this.reap();
    this.quiet = 0;
    return { killed, snapped };
  }
}

// Panels hang behind the frame: they never prop it up. They land on the ground, on loose panels and on the neighbours.
const panelHits = (a, b) => a.kind === 'ball' || b.kind === 'ball' || a.group !== b.group || (a.kind === b.kind && !a.joints.length && !b.joints.length);
const pairKey = (a, b) => (a.root < b.root ? a.root * 65536 + b.root : b.root * 65536 + a.root);

// How far a point is from a piece (0 inside it). NEAR is the nearest point of the piece.
const NEAR = { x: 0, y: 0 };
function reachTo(b, x, y) {
  const rx = x - b.x, ry = y - b.y;
  let lx = b.c * rx + b.s * ry, ly = -b.s * rx + b.c * ry;
  lx = lx < -b.hw ? -b.hw : lx > b.hw ? b.hw : lx; ly = ly < -b.hh ? -b.hh : ly > b.hh ? b.hh : ly;
  const px = NEAR.x = b.x + b.c * lx - b.s * ly, py = NEAR.y = b.y + b.s * lx + b.c * ly;
  return Math.sqrt((px - x) * (px - x) + (py - y) * (py - y));
}
export const jointAt = (j) => { const a = j.a; return { x: a.x + a.c * j.lax - a.s * j.lay, y: a.y + a.s * j.lax + a.c * j.lay }; };
// How far a point is from a joint; a cable can be cut at both ends.
function jointTo(j, x, y) {
  const { x: jx, y: jy } = jointAt(j);
  let d = Math.sqrt((jx - x) * (jx - x) + (jy - y) * (jy - y));
  if (j.cable) { const b = j.b, kx = b.x + b.c * j.lbx - b.s * j.lby, ky = b.y + b.s * j.lbx + b.c * j.lby; d = Math.min(d, Math.sqrt((kx - x) * (kx - x) + (ky - y) * (ky - y))); }
  return d;
}

// Charge power it takes to wreck a piece outright.
export function need(b) {
  if (b.kind === 'wall') return MATERIALS[b.mat].blast * 0.7; // panels are thin
  const t = b.r ? b.r * 2 : Math.min(b.hw, b.hh) * 2;
  return MATERIALS[b.mat].blast * (t < 0.25 ? 0.6 : t / 0.4) * b.hard;
}

// ------------------------------------------------------------------ solver parts
function apply(a, b, px, py, rax, ray, rbx, rby) {
  a.vx -= a.im * px; a.vy -= a.im * py; a.w -= a.ii * (rax * py - ray * px);
  b.vx += b.im * px; b.vy += b.im * py; b.w += b.ii * (rbx * py - rby * px);
}
function warmContact(c) {
  const a = c.a, b = c.b, nx = c.nx, ny = c.ny, tx = -ny, ty = nx;
  for (let i = 0; i < c.n; i++) {
    const p = c.p[i];
    apply(a, b, p.ni * nx + p.ti * tx, p.ni * ny + p.ti * ty, p.rax, p.ray, p.rbx, p.rby);
  }
}
function solveContact(c, useBias) {
  const a = c.a, b = c.b, nx = c.nx, ny = c.ny, tx = -ny, ty = nx, mu = c.mu;
  const ddx = b.dx - a.dx, ddy = b.dy - a.dy;
  for (let i = 0; i < c.n; i++) {
    const p = c.p[i];
    const ex = ddx + (p.rbx - b.da * p.rby) - (p.rax - a.da * p.ray), ey = ddy + (p.rby + b.da * p.rbx) - (p.ray + a.da * p.rax);
    const s = ex * nx + ey * ny + p.base;
    let bias = 0, ms = 1, is = 0;
    if (s > 0) bias = s * INV_H;
    else if (useBias) { bias = CS.bias * (s + SLOP); if (bias > 0) bias = 0; if (bias < -PUSHOUT) bias = -PUSHOUT; ms = CS.mass; is = CS.imp; }
    const dvx = b.vx - b.w * p.rby - a.vx + a.w * p.ray, dvy = b.vy + b.w * p.rbx - a.vy - a.w * p.rax;
    const vn = dvx * nx + dvy * ny;
    let J = -p.nm * ms * (vn + bias) - is * p.ni;
    const n0 = p.ni; p.ni = n0 + J > 0 ? n0 + J : 0; J = p.ni - n0;
    if (p.ni > p.max) p.max = p.ni;
    apply(a, b, J * nx, J * ny, p.rax, p.ray, p.rbx, p.rby);
  }
  for (let i = 0; i < c.n; i++) {
    const p = c.p[i];
    const dvx = b.vx - b.w * p.rby - a.vx + a.w * p.ray, dvy = b.vy + b.w * p.rbx - a.vy - a.w * p.rax;
    let J = -p.tm * (dvx * tx + dvy * ty);
    const lim = mu * p.ni, t0 = p.ti;
    let t = t0 + J; t = t < -lim ? -lim : t > lim ? lim : t; p.ti = t; J = t - t0;
    apply(a, b, J * tx, J * ty, p.rax, p.ray, p.rbx, p.rby);
  }
}
function warmJoint(j) {
  const a = j.a, b = j.b;
  const rax = a.c * j.lax - a.s * j.lay, ray = a.s * j.lax + a.c * j.lay, rbx = b.c * j.lbx - b.s * j.lby, rby = b.s * j.lbx + b.c * j.lby;
  apply(a, b, j.jx, j.jy, rax, ray, rbx, rby);
  a.w -= a.ii * j.jm; b.w += b.ii * j.jm;
}
function solveJoint(j, useBias) {
  const a = j.a, b = j.b;
  const rax = a.c * j.lax - a.s * j.lay, ray = a.s * j.lax + a.c * j.lay, rbx = b.c * j.lbx - b.s * j.lby, rby = b.s * j.lbx + b.c * j.lby;
  const ex = b.x + rbx - a.x - rax, ey = b.y + rby - a.y - ray;
  const ms = useBias ? JS.mass : 1, is = useBias ? JS.imp : 0, br = useBias ? JS.bias : 0;
  if (j.rope) { // pulls only
    const L = Math.sqrt(ex * ex + ey * ey) || 1, nx = ex / L, ny = ey / L, C = L - j.rope;
    const cA = rax * ny - ray * nx, cB = rbx * ny - rby * nx, k = a.im + b.im + a.ii * cA * cA + b.ii * cB * cB;
    const v = (b.vx - b.w * rby - a.vx + a.w * ray) * nx + (b.vy + b.w * rbx - a.vy - a.w * rax) * ny;
    const old = j.jx * nx + j.jy * ny;
    let J = -(v + (C < 0 ? C * INV_H : br * C)) / k * (C < 0 ? 1 : ms) - (C < 0 ? 0 : is) * old;
    const now = Math.min(0, old + J); J = now - old;
    j.jx = nx * now; j.jy = ny * now;
    apply(a, b, J * nx, J * ny, rax, ray, rbx, rby);
    return;
  }
  if (!j.pin) {
    // small-angle error between qb and qa*q0
    const qc = a.c * j.rc - a.s * j.rs, qs = a.s * j.rc + a.c * j.rs;
    const C = qc * b.s - qs * b.c;
    const k = a.ii + b.ii;
    if (k > 0) {
      const J = -(b.w - a.w + br * C) / k * ms - is * j.jm;
      j.jm += J; a.w -= a.ii * J; b.w += b.ii * J;
    }
  }
  const vx = b.vx - b.w * rby - a.vx + a.w * ray + br * ex, vy = b.vy + b.w * rbx - a.vy - a.w * rax + br * ey;
  const k11 = a.im + b.im + a.ii * ray * ray + b.ii * rby * rby, k12 = -a.ii * rax * ray - b.ii * rbx * rby, k22 = a.im + b.im + a.ii * rax * rax + b.ii * rbx * rbx;
  const det = 1 / (k11 * k22 - k12 * k12);
  const Jx = -(k22 * vx - k12 * vy) * det * ms - is * j.jx, Jy = -(k11 * vy - k12 * vx) * det * ms - is * j.jy;
  j.jx += Jx; j.jy += Jy;
  apply(a, b, Jx, Jy, rax, ray, rbx, rby);
}

// ------------------------------------------------------------------ box against box (and disc)
const VA = new Float64Array(8), VB = new Float64Array(8);
function verts(b, out) {
  const cx = b.c * b.hw, sx = b.s * b.hw, cy = b.c * b.hh, sy = b.s * b.hh;
  out[0] = b.x - cx + sy; out[1] = b.y - sx - cy; out[2] = b.x + cx + sy; out[3] = b.y + sx - cy;
  out[4] = b.x + cx - sy; out[5] = b.y + sx + cy; out[6] = b.x - cx - sy; out[7] = b.y - sx + cy;
}
const NX = [0, 1, 0, -1], NY = [-1, 0, 1, 0];
let bestE = 0;
function maxSep(a, b, vb) { // deepest axis of a against the corners of b
  let best = -1e9; bestE = 0;
  for (let e = 0; e < 4; e++) {
    const nx = a.c * NX[e] - a.s * NY[e], ny = a.s * NX[e] + a.c * NY[e], ext = e & 1 ? a.hw : a.hh;
    let mn = 1e9;
    for (let i = 0; i < 8; i += 2) { const d = (vb[i] - a.x) * nx + (vb[i + 1] - a.y) * ny - ext; if (d < mn) mn = d; }
    if (mn > best) { best = mn; bestE = e; }
  }
  return best;
}
function put(c, k, x, y, sep, id) {
  const p = c.p[k], a = c.a, b = c.b;
  let q = p;
  if (p.id !== id) { const o = c.p[1 - k]; if (k === 0 && o.id === id) { c.p[0] = o; c.p[1] = p; q = o; } else { p.ni = 0; p.ti = 0; } }
  q.id = id; q.rax = x - a.x; q.ray = y - a.y; q.rbx = x - b.x; q.rby = y - b.y; q.sep = sep;
}
function manifold(c) {
  const a = c.a, b = c.b; c.n = 0;
  if (b.r || a.r) { disc(c); return; }
  verts(a, VA); verts(b, VB);
  const sa = maxSep(a, b, VB), ea = bestE;
  if (sa > MARGIN) return;
  const sb = maxSep(b, a, VA), eb = bestE;
  if (sb > MARGIN) return;
  const flip = sb > sa + 0.002;
  const R = flip ? b : a, vr = flip ? VB : VA, vi = flip ? VA : VB, e = flip ? eb : ea, I = flip ? a : b;
  const nx = R.c * NX[e] - R.s * NY[e], ny = R.s * NX[e] + R.c * NY[e];
  // incident edge: most opposed normal
  let ie = 0, md = 1e9;
  for (let i = 0; i < 4; i++) { const d = (I.c * NX[i] - I.s * NY[i]) * nx + (I.s * NX[i] + I.c * NY[i]) * ny; if (d < md) { md = d; ie = i; } }
  // edge e of a box goes from corner e to corner e+1 (bottom: 0-1, right: 1-2, top: 2-3, left: 3-0)
  const r0 = e * 2, r1 = ((e + 1) & 3) * 2, i0 = ie * 2, i1 = ((ie + 1) & 3) * 2;
  let x1 = vi[i0], y1 = vi[i0 + 1], x2 = vi[i1], y2 = vi[i1 + 1];
  const tx = vr[r1] - vr[r0], ty = vr[r1 + 1] - vr[r0 + 1], tl = Math.sqrt(tx * tx + ty * ty), ux = tx / tl, uy = ty / tl;
  let d1 = (x1 - vr[r0]) * ux + (y1 - vr[r0 + 1]) * uy, d2 = (x2 - vr[r0]) * ux + (y2 - vr[r0 + 1]) * uy;
  if ((d1 < 0 && d2 < 0) || (d1 > tl && d2 > tl)) return;
  const X1 = x1, Y1 = y1, X2 = x2, Y2 = y2, D = d2 - d1;
  const clip = (d) => (D ? (d < 0 ? -d1 / D : d > tl ? (tl - d1) / D : -1) : -1);
  const t1 = clip(d1), t2 = clip(d2);
  if (t1 >= 0) { x1 = X1 + (X2 - X1) * t1; y1 = Y1 + (Y2 - Y1) * t1; }
  if (t2 >= 0) { x2 = X1 + (X2 - X1) * t2; y2 = Y1 + (Y2 - Y1) * t2; }
  c.nx = flip ? -nx : nx; c.ny = flip ? -ny : ny;
  const s1 = (x1 - vr[r0]) * nx + (y1 - vr[r0 + 1]) * ny, s2 = (x2 - vr[r0]) * nx + (y2 - vr[r0 + 1]) * ny;
  const base = (flip ? 64 : 0) + e * 8 + ie * 2;
  let k = 0;
  if (s1 < MARGIN) { put(c, k++, x1 - nx * s1 / 2, y1 - ny * s1 / 2, s1, base); }
  if (s2 < MARGIN) { put(c, k++, x2 - nx * s2 / 2, y2 - ny * s2 / 2, s2, base + 1); }
  c.n = k;
}
function disc(c) {
  const a = c.a, b = c.b;
  if (a.r && b.r) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || 1, s = d - a.r - b.r;
    if (s > MARGIN) return;
    c.nx = dx / d; c.ny = dy / d; put(c, 0, a.x + c.nx * (a.r + s / 2), a.y + c.ny * (a.r + s / 2), s, 1); c.n = 1; return;
  }
  const o = a.r ? a : b, q = a.r ? b : a; // o the disc, q the box
  const rx = o.x - q.x, ry = o.y - q.y, lx = q.c * rx + q.s * ry, ly = -q.s * rx + q.c * ry;
  const px = lx < -q.hw ? -q.hw : lx > q.hw ? q.hw : lx, py = ly < -q.hh ? -q.hh : ly > q.hh ? q.hh : ly;
  let nx = lx - px, ny = ly - py, d = Math.sqrt(nx * nx + ny * ny), s;
  if (d > 1e-6) { nx /= d; ny /= d; s = d - o.r; } else if (q.hw - Math.abs(lx) < q.hh - Math.abs(ly)) { nx = lx < 0 ? -1 : 1; ny = 0; s = -(q.hw - Math.abs(lx)) - o.r; } else { nx = 0; ny = ly < 0 ? -1 : 1; s = -(q.hh - Math.abs(ly)) - o.r; }
  if (s > MARGIN) return;
  const wx = q.c * nx - q.s * ny, wy = q.s * nx + q.c * ny; // from box to disc
  const cx = q.x + q.c * px - q.s * py, cy = q.y + q.s * px + q.c * py;
  c.nx = o === b ? wx : -wx; c.ny = o === b ? wy : -wy;
  put(c, 0, cx, cy, s, 1); c.n = 1;
}
