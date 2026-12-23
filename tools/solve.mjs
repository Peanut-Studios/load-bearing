// Finds plans for a site by trying them out, best first, and writes the good ones to tests/solutions.json.
// Usage: node tools/solve.mjs <id|index|all|d3> [tries] [gearIndex]
//   node tools/solve.mjs shed 200       searches 200 plans with the toolbox a player has at that site
//   node tools/solve.mjs all check      replays every saved plan and prints what it gives
import fs from 'node:fs';
import { Job, PASS } from '../game/js/job.js';
import { SITES, SITE } from '../game/js/sites/index.js';
import { gearAt } from '../game/js/data.js';

const FILE = 'tests/solutions.json';
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
const [what = 'all', triesArg = '150', gearArg] = process.argv.slice(2);
const list = what === 'all' ? SITES : /^d\d$/.test(what) ? SITES.filter((s) => s.district === Number(what[1]) - 1) : [SITE[what] || SITES[Number(what)]];
const show = (j) => { const s = j.stamps(); return `down ${(j.down * 100).toFixed(0)}% ${s.flat ? 'FLAT ' : ''}${j.safe ? 'SAFE ' : ''}${s.thrift ? 'THRIFT ' : ''}charges ${j.used.charges} cuts ${j.used.cuts} winch ${j.used.winches} ball ${j.used.balls} time ${j.runTime.toFixed(1)}s`; };
let rs = 12345; const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };
const pick = (a) => a[Math.floor(rnd() * a.length)];
const r2 = (v) => Math.round(v * 100) / 100;

// Points worth a charge: along every post, block and beam of the lower half, more often where the load is.
function spots(site, gear) {
  const j = new Job(site, gear), out = [];
  for (const b of j.w.bodies) {
    if (!b.im || b.group !== 'main' || b.kind === 'wall') continue;
    const n = Math.max(b.hw, b.hh) > 1.2 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : (i - 1) * 0.7, L = b.hw >= b.hh, lx = L ? f * b.hw : 0, ly = L ? 0 : f * b.hh;
      const x = b.x + b.c * lx - b.s * ly, y = b.y + b.s * lx + b.c * ly;
      out.push({ x: r2(x), y: r2(y), w: (y < j.box.t * 0.35 ? 3 : 1) * (b.kind === 'col' || b.kind === 'block' ? 2 : 1) });
    }
  }
  const bag = []; for (const p of out) for (let i = 0; i < p.w; i++) bag.push(p);
  return { bag, box: j.box };
}
const value = (j) => Math.min(j.down, 0.97) * 100 + (j.safe ? 18 : 0) + (j.down >= PASS ? 30 : 0) - j.used.charges * 4 - (j.used.cuts + j.used.winches) * 3 - j.used.balls * 6;

function randomPlan(sp, gear) {
  const n = 1 + Math.floor(rnd() * gear.charges), p = [];
  for (let i = 0; i < n; i++) { const s = pick(sp.bag); p.push({ type: 'charge', x: s.x, y: s.y, delay: gear.fuse ? Math.floor(rnd() * (gear.fuse * 4 + 1)) / 4 : 0 }); }
  if (gear.cuts && rnd() < 0.3) { const s = pick(sp.bag); p.push({ type: 'cut', x: s.x, y: s.y }); }
  if (gear.winches && rnd() < 0.3) { const s = pick(sp.bag); p.push({ type: 'winch', x: s.x, y: s.y, side: rnd() < 0.5 ? -1 : 1 }); }
  return p;
}
function mutate(plan, sp, gear) {
  const p = plan.map((q) => ({ ...q })), k = rnd();
  const ch = p.filter((q) => q.type === 'charge');
  if (k < 0.25 && ch.length > 1) p.splice(p.indexOf(pick(ch)), 1);
  else if (k < 0.45 && ch.length < gear.charges) { const s = pick(sp.bag); p.push({ type: 'charge', x: s.x, y: s.y, delay: 0 }); }
  else if (k < 0.65 && gear.fuse && ch.length) pick(ch).delay = Math.floor(rnd() * (gear.fuse * 4 + 1)) / 4;
  else { const q = pick(p), s = pick(sp.bag); q.x = s.x; q.y = s.y; }
  return p;
}

for (const site of list) {
  if (!site) { console.log('no such site'); process.exit(1); }
  const gear = gearAt(gearArg === undefined ? site.index : Number(gearArg)), all = load();
  if (triesArg === 'check') { const s = all[site.id]; for (const k of ['pass', 'best']) if (s?.[k]) console.log(site.id, k, show(Job.play(site, gear, s[k]))); else console.log(site.id, k, 'NO PLAN'); continue; }
  const t0 = Date.now(), sp = spots(site, gear), pool = [];
  let ms = 0;
  for (let i = 0; i < Number(triesArg); i++) {
    const plan = i < Number(triesArg) * 0.4 || !pool.length ? randomPlan(sp, gear) : mutate(pool[Math.floor(rnd() * rnd() * pool.length)].plan, sp, gear);
    const a = performance.now(), j = Job.play(site, gear, [plan]); ms = Math.max(ms, performance.now() - a);
    pool.push({ plan, v: value(j), j: { down: j.down, safe: j.safe, stamps: j.stamps(), charges: j.used.charges }, text: show(j) });
    pool.sort((p, q) => q.v - p.v); pool.length = Math.min(pool.length, 24);
  }
  const passes = pool.filter((p) => p.j.down >= PASS), best = pool[0];
  console.log(`${site.id}: ${passes.length} of the best ${pool.length} pass, ${((Date.now() - t0) / 1000).toFixed(0)} s, slowest ${ms.toFixed(0)} ms`);
  for (const p of pool.slice(0, 4)) console.log('  ', p.text, JSON.stringify(p.plan.map((q) => [q.type, q.x, q.y, q.delay || q.side || 0])));
  if (passes.length) {
    const thrift = passes.slice().sort((a, b) => a.j.charges - b.j.charges || b.v - a.v)[0];
    const now = load(); now[site.id] = { pass: [thrift.plan], best: [best.plan] }; // read again: other runs write here too
    fs.writeFileSync(FILE, JSON.stringify(now, null, 1));
  }
}
