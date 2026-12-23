// The kit the buildings are made with. Put pieces down so that their edges touch, and join() glues every
// touching pair. x runs right, y runs up from the ground, one unit is about a metre and a half.
import { Body, World } from './physics.js';
import { MATERIALS } from './materials.js';

const EPS = 0.03;

export class Kit {
  constructor(world) { this.w = world; this.pieces = []; this.group = 'main'; this.thing = null; this.gap = 0; }
  put(kind, mat, x, y, w, h, o = {}) {
    const b = this.w.add(new Body({ kind, mat, x, y, w, h, group: this.group, ...o }));
    b.thing = this.thing; b.part = this.pieces.length; b.loose = !!o.loose; b.sill = !!o.sill;
    this.pieces.push(b); return b;
  }
  // A post from y0 up to y1.
  col(x, y0, y1, t = 0.4, mat = 'balsa', o) { return this.put('col', mat, x, (y0 + y1) / 2, t, y1 - y0, o); }
  // A floor or beam from x0 to x1 with its underside at y. cuts: x positions where it is made of separate lengths.
  slab(x0, x1, y, t = 0.36, mat = 'board', cuts = [], o) {
    const xs = [x0, ...cuts.filter((c) => c > x0 + 0.05 && c < x1 - 0.05), x1], out = [];
    for (let i = 0; i + 1 < xs.length; i++) out.push(this.put('slab', mat, (xs[i] + xs[i + 1]) / 2, y + t / 2, xs[i + 1] - xs[i], t, o));
    return out;
  }
  // A panel that fills a bay and carries nothing: glued along its bottom edge only, a little short of the ceiling.
  wall(x0, x1, y0, y1, mat = 'card', o) { return this.put('wall', mat, (x0 + x1) / 2, (y0 + y1) / 2 - 0.04, x1 - x0 - 0.12, y1 - y0 - 0.08, { sill: true, ...o }); }
  // A solid block: masonry, a tank, a sign.
  block(x0, x1, y0, y1, mat = 'cork', o) { return this.put('block', mat, (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0, o); }
  disc(x, y, r, mat = 'card', o) { return this.put('disc', mat, x, y, 2 * r, 2 * r, { r, ...o }); }
  // The piece that covers a point (or the nearest one).
  at(x, y, not) {
    let best = null, bd = 1e9;
    for (const b of this.pieces) {
      if (b === not) continue;
      const rx = x - b.x, ry = y - b.y, lx = b.c * rx + b.s * ry, ly = -b.s * rx + b.c * ry;
      const ox = Math.max(0, Math.abs(lx) - b.hw), oy = Math.max(0, Math.abs(ly) - b.hh), d = Math.sqrt(ox * ox + oy * oy);
      if (d < bd - 1e-9) { bd = d; best = b; }
    }
    return !best || (y <= 0.02 && bd > 0.02) ? this.w.ground : best;
  }
  // A slanted stick between two points, hinged to whatever is there. Give from/to to choose the pieces.
  brace(x0, y0, x1, y1, t = 0.22, mat = 'balsa', o = {}) {
    const dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy);
    const A = o.from || this.at(x0, y0), B = o.to || this.at(x1, y1);
    const b = this.put('brace', mat, (x0 + x1) / 2, (y0 + y1) / 2, L, t, { c: dx / L, s: dy / L, loose: true, ...o });
    this.glue(A, b, x0, y0, dx / L, dy / L, t, { pin: !o.stiff, k: o.k }); this.glue(b, B, x1, y1, dx / L, dy / L, t, { pin: !o.stiff, k: o.k });
    return b;
  }
  // A cable between two points: it only pulls. A charge next to either end cuts it.
  cable(x0, y0, x1, y1, o = {}) {
    const a = o.from || this.at(x0, y0), b = o.to || this.at(x1, y1), dx = x1 - x0, dy = y1 - y0, L = Math.sqrt(dx * dx + dy * dy);
    const j = this.w.weld(a, b, x0, y0, { nx: dx / L, ny: dy / L, sC: 1e9, sT: (o.k || 1) * 120, sV: 1e9, sM: 1e9, rope: L });
    j.lbx = b.c * (x1 - b.x) + b.s * (y1 - b.y); j.lby = -b.s * (x1 - b.x) + b.c * (y1 - b.y); j.cable = true;
    return j;
  }
  // Glues a to b at a point. (nx, ny) points from a to b, t is the glued width.
  glue(a, b, x, y, nx, ny, t, o = {}) {
    const ma = MATERIALS[a.im ? a.mat : b.mat], mb = MATERIALS[b.im ? b.mat : a.mat], k = o.k || 1;
    const q = (f) => Math.min(ma[f], mb[f]) * k;
    return this.w.weld(a, b, x, y, { nx, ny, sC: q('push') * t, sT: q('pull') * t, sV: q('shear') * t, sM: q('bend') * t * t * 1.2, pin: o.pin });
  }
  // Glues every pair of upright pieces whose edges touch, and stands the lowest ones on the ground.
  join() {
    const w = this.w, ps = this.pieces.filter((b) => !b.loose && b.im);
    const seen = new Set(w.joints.map((j) => `${j.a.id}:${j.b.id}`));
    for (const b of ps) if (!b.nofoot && b.y - b.hh < EPS && !b.r) this.glue(w.ground, b, b.x, 0, 0, 1, b.hw * 2);
    for (let i = 0; i < ps.length; i++) for (let k = i + 1; k < ps.length; k++) {
      let a = ps[i], b = ps[k];
      if (a.thing !== b.thing || seen.has(`${a.id}:${b.id}`)) continue;
      const ox = Math.min(a.x + a.hw, b.x + b.hw) - Math.max(a.x - a.hw, b.x - b.hw), oy = Math.min(a.y + a.hh, b.y + b.hh) - Math.max(a.y - a.hh, b.y - b.hh);
      if (ox < -EPS || oy < -EPS) continue;
      if (Math.abs(oy) <= EPS && ox > 0.04) { // one stands on the other
        if (a.y > b.y) [a, b] = [b, a];
        if (a.sill) continue; // nothing rests on a panel
        this.glue(a, b, (Math.max(a.x - a.hw, b.x - b.hw) + Math.min(a.x + a.hw, b.x + b.hw)) / 2, (a.y + a.hh + b.y - b.hh) / 2, 0, 1, Math.min(ox, 1.6));
      } else if (Math.abs(ox) <= EPS && oy > 0.04) { // side by side
        if (a.sill || b.sill) continue;
        if (a.x > b.x) [a, b] = [b, a];
        this.glue(a, b, (a.x + a.hw + b.x - b.hw) / 2, (Math.max(a.y - a.hh, b.y - b.hh) + Math.min(a.y + a.hh, b.y + b.hh)) / 2, 1, 0, Math.min(oy, 1.6));
      } else if (ox > EPS && oy > EPS) (this.overlaps || (this.overlaps = [])).push([a.part, b.part, +ox.toFixed(2), +oy.toFixed(2)]);
    }
    for (const b of ps) if (b.sill) { // what a panel hangs its top edge on: the ceiling, or else the posts beside it
      const over = ps.filter((h) => !h.sill && h.thing === b.thing && Math.min(h.x + h.hw, b.x + b.hw) - Math.max(h.x - h.hw, b.x - b.hw) > 0.1 && Math.abs(h.y - h.hh - b.y - b.hh) < 0.25);
      const side = ps.filter((h) => !h.sill && h.thing === b.thing && h.y + h.hh > b.y && h.y - h.hh < b.y && (Math.abs(h.x + h.hw - b.x + b.hw) < 0.25 || Math.abs(h.x - h.hw - b.x - b.hw) < 0.25));
      const lid = over.length ? over : side;
      if (lid.length) b.lid = lid;
    }
    return this;
  }
}
export { World };
