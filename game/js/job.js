// One job: a building, a plan and what happens after the plunger. Pure and deterministic.
// states: 'plan' (place things, nothing moves), 'run' (falling), 'still' (settled, tools left), 'done'.
import { World, Body, DT, need, jointAt } from './physics.js';
import { Kit } from './build.js';
import { putThing } from './things.js';

export const PASS = 0.7;      // this much must come down
export const FLAT = 0.9;      // and this much earns the FLAT stamp

// What the toolbox holds when nothing is bought. logic.js works out the real one.
export const BASE_GEAR = { charges: 3, power: 10, radius: 1.3, fuse: 0, cuts: 0, balls: 0, ballMass: 14, ballPower: 20, winches: 0, winchForce: 60, mats: 1 };

export class Job {
  constructor(building, gear = {}) {
    this.b = building; this.gear = { ...BASE_GEAR, ...gear };
    this.reset();
  }
  reset() {
    const def = this.b, w = this.world = new World(def.seed || 7), k = this.kit = new Kit(w);
    this.w = w;
    def.build(k);
    this.things = (def.things || []).map(([type, x]) => putThing(k, type, x, this.gear.mats));
    k.join();
    w.settle(90, def.safe || 1.8);
    this.state = 'plan';
    this.left = { charges: this.gear.charges, cuts: this.gear.cuts, balls: this.gear.balls, winches: this.gear.winches };
    this.plan = [];           // what is placed and not used yet
    this.fused = [];          // charges waiting for their moment
    this.used = { charges: 0, cuts: 0, balls: 0, winches: 0 }; this.pushes = 0; this.snaps = 0; this.chain = 0; this.ball = null; this.history = []; this.duds = [];
    let l = 1e9, r = -1e9, t = 0;
    for (const b of w.bodies) if (b.im && b.group === 'main') { b.aabb(); l = Math.min(l, b.l); r = Math.max(r, b.rt); t = Math.max(t, b.t); }
    this.box = { l, r, t };
    this.line = def.line || Math.max(1.2, t * 0.3);
    this.high0 = this.high();
    for (const th of this.things) for (const b of th.pieces) { b.sx = b.x; b.sy = b.y; }
    this.downNow = 0;
  }
  // Weight of the building that is above the pencil line.
  high() {
    let m = 0, fast = 0;
    for (const b of this.w.bodies) {
      if (b.group !== 'main' || b.kind === 'ball' || b === this.w.ground) continue;
      b.aabb();
      const f = (b.t - this.line) / (b.t - b.b);
      if (f > 0) { m += b.m * (f > 1 ? 1 : f); const v = b.vx * b.vx + b.vy * b.vy + b.w * b.w; if (v > fast) fast = v; }
    }
    this.aloft = fast; // how fast the fastest piece above the line still moves
    return m;
  }
  get down() { return this.downNow; }
  get safe() { return this.things.every((t) => t.ok); }

  // ------------------------------------------------------------ planning
  canPlan() { return this.state === 'plan' || this.state === 'still'; }
  // The piece under a point, for the mouse. Pieces beside the pointer count too, up to `reach`.
  pick(x, y, reach = 0.35) {
    let best = null, bd = reach;
    for (const b of this.w.bodies) {
      if (b === this.w.ground || b.group !== 'main' || b.kind === 'ball' || b.hook) continue;
      const rx = x - b.x, ry = y - b.y, lx = b.c * rx + b.s * ry, ly = -b.s * rx + b.c * ry;
      const ox = Math.max(0, Math.abs(lx) - b.hw), oy = Math.max(0, Math.abs(ly) - b.hh);
      let d = Math.sqrt(ox * ox + oy * oy);
      if (b.kind === 'wall') d += 0.12; // posts and beams win over the panels between them
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }
  spot(b, x, y) { // the point on the piece nearest to (x, y), in its own frame
    const rx = x - b.x, ry = y - b.y, lx = b.c * rx + b.s * ry, ly = -b.s * rx + b.c * ry;
    return { lx: Math.max(-b.hw, Math.min(b.hw, lx)), ly: Math.max(-b.hh, Math.min(b.hh, ly)) };
  }
  // type: 'charge' {x, y, delay}, 'cut' {x, y}, 'winch' {x, y, side: -1 or 1}, 'ball' {x, y, side}. Returns the item or null.
  place(type, o) {
    if (!this.canPlan()) return null;
    const stock = { charge: 'charges', cut: 'cuts', winch: 'winches', ball: 'balls' }[type];
    if (!stock || this.left[stock] <= 0) return null;
    const it = { type, x: o.x, y: o.y, delay: Math.max(0, Math.min(this.gear.fuse, o.delay || 0)), side: o.side || 1 };
    if (type !== 'ball') {
      const b = o.body || this.pick(o.x, o.y);
      if (!b) return null;
      Object.assign(it, { body: b, part: b.part }, this.spot(b, o.x, o.y));
      this.where(it);
    }
    this.left[stock]--; it.stock = stock; this.plan.push(it); return it;
  }
  where(it) {
    const b = it.body;
    if (b) { it.x = b.x + b.c * it.lx - b.s * it.ly; it.y = b.y + b.s * it.lx + b.c * it.ly; }
    return it;
  }
  remove(it) { const i = this.plan.indexOf(it); if (i < 0 || !this.canPlan()) return false; this.plan.splice(i, 1); this.left[it.stock]++; return true; }
  setDelay(it, d) { it.delay = Math.max(0, Math.min(this.gear.fuse, Math.round(d * 4) / 4)); }

  // ------------------------------------------------------------ what the plan will do at once, before anything falls
  // The pieces and joints that go when the placed charges (and one more, `extra`) go off. Fused charges count by themselves.
  preview(extra) {
    const at = new Map(), kill = new Set(), snap = new Set(), crack = new Set();
    for (const p of extra ? [...this.plan, extra] : this.plan) if (p.type === 'charge') { const d = p.delay || 0; if (!at.has(d)) at.set(d, []); at.get(d).push(p); }
    for (const list of at.values()) { const e = this.effect(list); for (const b of e.kill) kill.add(b); for (const j of e.snap) snap.add(j); for (const j of e.crack) crack.add(j); }
    for (const l of [snap, crack]) for (const j of l) if (kill.has(j.a) || kill.has(j.b) || (l === crack && snap.has(j))) l.delete(j);
    return { kill, snap, crack };
  }
  effect(list, power = this.gear.power) { return this.w.effect(list, this.gear.radius, power); }
  // Advice for a piece too tough to wreck: the nearest joint of it that one charge breaks, or else that two break.
  weakJoint(b, x, y) {
    for (const n of [1, 2]) {
      let best = null, bd = 1e9;
      for (const j of b.joints) {
        const q = jointAt(j), s = this.where({ body: b, ...this.spot(b, q.x, q.y) }), d = (s.x - x) * (s.x - x) + (s.y - y) * (s.y - y);
        if (d < bd && this.effect(n === 1 ? [s] : [s, s], this.gear.power * (n === 1 ? 1 : 0.9)).snap.has(j)) { bd = d; best = { x: s.x, y: s.y, charges: n, joint: j }; }
      }
      if (best) return best;
    }
    return null;
  }
  // The first thing a wrecking ball meets, found by really swinging one past the building as it stands.
  aim(p) {
    const path = this.swingPath(p.side), r = this.ballSize().r, skip = new Set();
    for (const [dx, dy] of path) {
      const x = p.x + dx, y = p.y + dy, { hit, out } = this.meets(x, y, r, skip);
      for (const b of out) skip.add(b);
      if (hit) return { body: hit, x, y, through: skip.size, breaks: need(hit) <= this.gear.ballPower, thing: hit.group === 'thing' ? this.things.find((t) => t.pieces.includes(hit)) : null };
    }
    return null;
  }
  swingPath(side) {
    const paths = this.paths || (this.paths = {});
    if (!paths[side]) {
      const w = new World(1), q = this.hang(w, { x: 0, y: 0, side }), list = paths[side] = [];
      while (w.time <= 5) { w.step(); list.push([q.ball.x, q.ball.y]); }
    }
    return paths[side];
  }

  // ------------------------------------------------------------ the plunger
  push() {
    if (!this.canPlan() || !this.plan.length) return false;
    const w = this.w, t0 = w.time;
    w.wakeAll(); w.quiet = 0;
    this.pushes++; this.duds = [];
    this.history.push(this.plan.map((p) => ({ type: p.type, x: p.x, y: p.y, delay: p.delay, side: p.side })));
    for (const p of this.plan) this.used[p.stock]++;
    for (const p of this.plan) if (p.type === 'winch') {
      const s = p.side, ex = s > 0 ? this.box.r : this.box.l;
      w.fields.push({ body: p.body, lx: p.lx, ly: p.ly, x: ex + s * (5 + this.box.t * 0.5), y: 0.4, force: this.gear.winchForce, from: t0, until: t0 + 5 });
    }
    for (const p of this.plan) if (p.type === 'cut' && !p.body.dead) { this.where(p); w.cut(p.body, p.x, p.y); }
    for (const p of this.plan) if (p.type === 'ball') this.swing(p);
    // A cut may have replaced the piece a charge sits on: find it again.
    for (const p of this.plan) if (p.type === 'charge') { if (p.body.dead) this.rehome(p); this.fused.push({ ...p, at: t0 + p.delay }); }
    this.plan = []; this.state = 'run'; this.runTime = 0; this.idle = 0;
    return true;
  }
  rehome(p) {
    while (p.body && p.body.dead && p.body.parts) {
      const [a, b] = p.body.parts, da = Math.abs(p.x - a.x) + Math.abs(p.y - a.y), db = Math.abs(p.x - b.x) + Math.abs(p.y - b.y);
      p.body = da < db ? a : b;
    }
    if (p.body && !p.body.dead) Object.assign(p, this.spot(p.body, p.x, p.y)); else p.body = null;
  }
  ballSize() { const m = this.gear.ballMass; return { m, r: 0.5 + 0.02 * m, R: Math.max(7, this.box.t * 0.7) }; }
  hang(w, p) { // a ball on its chain, pulled back
    const { m, r, R } = this.ballSize();
    const hook = w.add(new Body({ kind: 'hook', mat: 'brass', x: p.x, y: p.y + R, w: 0.2, h: 0.2, fixed: true, group: 'ball' })); hook.hook = true;
    const ball = w.add(new Body({ kind: 'ball', mat: 'lead', x: p.x - p.side * R * 0.94, y: p.y + R - R * 0.34, w: 2 * r, h: 2 * r, r, density: m / (r * r), group: 'ball' })); ball.ghost = true;
    const j = w.weld(hook, ball, hook.x, hook.y, { nx: 0, ny: -1, sC: 1e12, sT: 1e12, sV: 1e12, sM: 1e12, rope: R });
    j.lbx = 0; j.lby = 0; j.cable = true;
    return { hook, ball };
  }
  swing(p) { this.balls = this.balls || []; this.balls.push({ ...this.hang(this.w, p), off: this.w.time + 5, spent: false }); }
  // The ball goes through panels and trimmings and stops at the first post or beam it meets, or at a neighbour. One swing, one piece.
  meets(x, y, r, skip) {
    const w = this.w, out = []; let hit = null, near = 1e9;
    for (const b of w.bodies) {
      if (b === w.ground || b.hook || b.kind === 'ball' || b.dead || (skip && skip.has(b))) continue;
      const rx = x - b.x, ry = y - b.y, lx = b.c * rx + b.s * ry, ly = -b.s * rx + b.c * ry, ox = Math.max(0, Math.abs(lx) - b.hw), oy = Math.max(0, Math.abs(ly) - b.hh), d = Math.sqrt(ox * ox + oy * oy);
      if (d > r) continue;
      if (b.kind === 'wall' || (b.group === 'main' && need(b) < this.gear.power * 0.5)) out.push(b); else if (d < near && b.kind !== 'scrap') { near = d; hit = b; }
    }
    return { hit, out };
  }
  knock(q) {
    const w = this.w, o = q.ball, { hit, out } = this.meets(o.x, o.y, o.r);
    for (const b of out) w.kill(b, 'ball');
    if (hit) {
      q.spent = true; q.hit = hit; w.emit('hit', { x: o.x, y: o.y, f: 60, mat: hit.mat }); w.wakeNear(hit, o.x, o.y, o.r + 1); w.quiet = 0;
      if (need(hit) <= this.gear.ballPower) w.kill(hit, 'ball'); else hit.crack = Math.min(1, hit.crack + 0.5);
      o.vx *= 0.25; o.vy *= 0.25;
    }
    if (out.length || hit) w.reap();
  }
  step() {
    if (this.state !== 'run') return;
    const w = this.w;
    for (let i = 0; i < this.fused.length; i++) {
      const p = this.fused[i];
      if (p.body && p.body.dead) this.rehome(p);
      const lost = !p.body; // its piece was blown away: it goes off at once
      if (p.body) this.where(p);
      if (w.time >= p.at - 1e-9 || lost) { this.fused.splice(i--, 1); const e = w.blast(p.x, p.y, this.gear.radius, this.gear.power); if (!e.killed && !e.snapped) this.duds.push({ body: p.body, joints: p.body ? p.body.joints.slice() : [] }); }
    }
    w.step(); this.runTime += DT;
    if (this.balls) for (const q of this.balls) if (!q.spent) this.knock(q);
    if (this.balls) { for (const q of this.balls) if (w.time > q.off) { w.kill(q.ball, 'gone'); w.kill(q.hook, 'gone'); q.done = true; w.reap(); } this.balls = this.balls.filter((q) => !q.done); }
    for (const t of this.things) if (t.ok) {
      for (const b of t.pieces) {
        const far = (b.x - b.sx) * (b.x - b.sx) + (b.y - b.sy) * (b.y - b.sy) > 0.16;
        if (b.dead || far || b.c < 0.94) { t.ok = false; t.why = b.dead ? 'broken' : b.c < 0.94 ? 'knocked over' : 'pushed away'; w.emit('oops', { x: t.x, y: 1, thing: t }); break; }
      }
    }
    if (this.high0 > 0) this.downNow = Math.max(0, 1 - this.high() / this.high0);
    const busy = this.fused.length || (this.balls && this.balls.length) || w.fields.some((f) => f.until > w.time);
    // Over when all is still, or when nothing above the line has moved for a while (bricks may roll on for ever).
    this.idle = busy || w.strained || this.aloft > 0.1 ? 0 : this.idle + 1;
    if (!busy && ((w.quiet > 40 && this.runTime > 1) || this.idle > 75 || this.runTime > 16)) this.stop();
  }
  stop() {
    // A charge that broke nothing at once may still have shaken a joint loose. What is left here really did nothing.
    this.duds = this.duds.filter((d) => d.body && !d.body.dead && d.joints.every((j) => !j.dead));
    this.w.fields = [];
    for (const b of this.w.bodies) { b.vx = 0; b.vy = 0; b.w = 0; }
    this.state = 'still';
  }
  // Runs to the end without a picture.
  run(max = 2400) { for (let i = 0; i < max && this.state === 'run'; i++) this.step(); return this; }
  get spent() { return this.used.charges + this.used.cuts + this.used.winches + this.used.balls; } // what THRIFTY counts
  get resting() { return this.state === 'run' && (this.w.quiet > 6 || this.idle > 20); } // only waiting for the last crumbs
  get passed() { return this.downNow >= PASS; }
  stamps() {
    return { flat: this.downNow >= FLAT, safe: this.passed && this.safe, thrift: this.passed && this.pushes === 1 && this.spent <= (this.b.par || 2) };
  }
  // Plays a whole saved plan (an array of pushes) from the start.
  static play(building, gear, history) {
    const j = new Job(building, gear);
    for (const push of history) { for (const p of push) j.place(p.type, p); j.push(); j.run(); }
    return j;
  }
}
export { need, DT, jointAt };
