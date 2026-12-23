// Finds plans for the sites by trying them out, and writes the good ones to tests/solutions.json:
// pass = the cheapest plan that still works when a hand is a little off, best = flat and the neighbours safe.
// Usage: node tools/solve.mjs <id|d3|all> [tries]     search (three workers), starting from the saved plans
//        node tools/solve.mjs <id|d3|all> check       replay the saved plans
import fs from 'node:fs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { Job, PASS, FLAT } from '../game/js/job.js';
import { SITES, SITE } from '../game/js/sites/index.js';
import { gearAt } from '../game/js/data.js';

const FILE = 'tests/solutions.json';
const load = () => { try { return JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch { return {}; } };
const show = (j) => { const s = j.stamps(); return `down ${(j.down * 100).toFixed(0)}% ${s.flat ? 'FLAT ' : ''}${j.safe ? 'SAFE ' : ''}${s.thrift ? 'THRIFT ' : ''}charges ${j.used.charges} cuts ${j.used.cuts} winch ${j.used.winches} ball ${j.used.balls} ${j.runTime.toFixed(1)}s`; };
const spent = (p) => p.length;
const r2 = (v) => Math.round(v * 100) / 100;

function search(site, tries, saved) {
  let rs = 12345 + site.index * 77; const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; };
  const pick = (a) => a[Math.floor(rnd() * a.length)], gear = gearAt(site.index), first = new Job(site, gear), bag = [];
  for (const b of first.w.bodies) {
    if (!b.im || b.group !== 'main' || b.kind === 'wall') continue;
    const n = Math.max(b.hw, b.hh) > 1.2 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? 0 : (i - 1) * 0.7, L = b.hw >= b.hh, lx = L ? f * b.hw : 0, ly = L ? 0 : f * b.hh, x = b.x + b.c * lx - b.s * ly, y = b.y + b.s * lx + b.c * ly;
      for (let k = (y < first.box.t * 0.35 ? 3 : 1) * (b.kind === 'col' || b.kind === 'block' ? 2 : 1); k > 0; k--) bag.push({ x: r2(x), y: r2(y) });
    }
  }
  const delay = () => (gear.fuse && rnd() < 0.6 ? Math.floor(rnd() * (gear.fuse * 4 + 1)) / 4 : 0), top = Math.min(5, gear.charges);
  const random = () => {
    const n = 1 + Math.floor(rnd() * rnd() * top + rnd() * 0.9), p = [];
    for (let i = 0; i < n; i++) p.push({ type: 'charge', ...pick(bag), delay: delay() });
    if (gear.cuts && rnd() < 0.25) p.push({ type: 'cut', ...pick(bag) });
    if (gear.winches && rnd() < 0.15) p.push({ type: 'winch', ...pick(bag), side: rnd() < 0.5 ? -1 : 1 });
    if (gear.balls && rnd() < 0.08) p.push({ type: 'ball', ...pick(bag), side: rnd() < 0.5 ? -1 : 1 });
    return p;
  };
  const mutate = (plan) => {
    const p = plan.map((q) => ({ ...q })), k = rnd(), ch = p.filter((q) => q.type === 'charge');
    if (k < 0.3 && p.length > 1) p.splice(Math.floor(rnd() * p.length), 1);
    else if (k < 0.45 && ch.length < top) p.push({ type: 'charge', ...pick(bag), delay: delay() });
    else if (k < 0.6 && gear.fuse && ch.length) pick(ch).delay = delay();
    else Object.assign(pick(p), pick(bag));
    return p;
  };
  const value = (r) => Math.min(r.down, 0.97) * 100 + (r.safe ? 20 : 0) + (r.down >= FLAT ? 10 : 0) + (r.down >= PASS ? 30 : 0) - r.spent * 5 - (r.plan.some((q) => q.type === 'winch') ? 4 : 0);
  const run = (plan) => { const j = Job.play(site, gear, [plan]); return { plan, down: j.down, safe: j.safe, spent: j.spent, text: show(j) }; };
  const all = [], pool = []; let rTries = 0, rPass = 0;
  const seeds = saved ? [saved.pass, saved.best, saved.flat, saved.safe].flatMap((p) => p || []).filter((p) => p.some((q) => q.type === 'charge')) : [];
  for (let i = 0; i < tries; i++) {
    const fresh = i >= seeds.length && (i < tries * 0.45 || !pool.length), plan = i < seeds.length ? seeds[i] : fresh ? random() : mutate(pool[Math.floor(rnd() * rnd() * pool.length)].plan);
    const r = run(plan); r.v = value(r);
    if (fresh) { rTries++; if (r.down >= PASS) rPass++; }
    if (r.down >= PASS) all.push(r);
    pool.push(r); pool.sort((p, q) => q.v - p.v); pool.length = Math.min(pool.length, 20);
  }
  // Which of the cheap ones forgive a hand that is a little off?
  const cost = (r) => r.spent * 10 + (r.plan.some((q) => q.type === 'winch' || q.type === 'ball') ? 6 : 0) - (r.safe ? 2 : 0) - r.down * 2;
  all.sort((a, b) => cost(a) - cost(b));
  let pass = null, bestScore = -1;
  for (const r of all.slice(0, 10)) {
    let ok = 0; for (const [dx, dy] of [[0.12, 0], [-0.12, 0.1], [0, -0.15], [0.05, 0.2]]) if (run(r.plan.map((q) => ({ ...q, x: r2(q.x + dx), y: r2(q.y + dy) }))).down >= PASS) ok++;
    r.firm = ok; if (ok > bestScore) { bestScore = ok; pass = r; }
    if (ok >= 3) break;
  }
  // Every stamp needs a plan of its own if no plan above earns it.
  const cheap = (f) => all.filter(f).sort((a, b) => a.spent - b.spent || b.down - a.down)[0];
  const flat = cheap((r) => r.down >= FLAT + 0.01), safe = cheap((r) => r.safe);
  const good = all.slice().sort((a, b) => (b.down >= FLAT ? 50 : 0) + (b.safe ? 50 : 0) - b.spent * 2 + b.down * 10 - ((a.down >= FLAT ? 50 : 0) + (a.safe ? 50 : 0) - a.spent * 2 + a.down * 10));
  return { id: site.id, share: rTries ? rPass / rTries : 0, singles: new Set(all.filter((r) => r.plan.length === 1).map((r) => r.plan[0].x + ',' + r.plan[0].y)).size, pass, best: good[0], flat, safe };
}

if (!isMainThread) parentPort.on('message', ({ id, tries, saved }) => parentPort.postMessage(search(SITE[id], tries, saved)));
else {
  const [what = 'all', arg = '120'] = process.argv.slice(2);
  const list = what === 'all' ? SITES : /^d\d$/.test(what) ? SITES.filter((s) => s.district === Number(what[1]) - 1) : [SITE[what]];
  if (!list[0]) { console.log('no such site'); process.exit(1); }
  if (arg === 'check') {
    let bad = 0;
    for (const s of list) for (const k of ['pass', 'best']) { const p = load()[s.id]?.[k], j = p && Job.play(s, gearAt(s.index), p), ok = j && j.passed && (k === 'best' || j.stamps().thrift); if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${s.id} ${k} ${j ? show(j) : 'no plan'}`); }
    process.exit(bad ? 1 : 0);
  }
  const queue = list.slice(), todo = queue.length; let done = 0;
  for (let i = 0; i < Math.min(3, todo); i++) {
    const w = new Worker(new URL(import.meta.url), { workerData: 1 });
    const next = () => { const s = queue.shift(); if (s) w.postMessage({ id: s.id, tries: Number(arg), saved: load()[s.id] }); else w.terminate(); };
    w.on('message', (r) => {
      done++;
      console.log(`${r.id}: ${(r.share * 100).toFixed(0)}% of random plans pass, ${r.singles} single charges do; site par ${SITE[r.id].par}`);
      for (const k of ['pass', 'best', 'flat', 'safe']) if (r[k]) console.log(`   ${k} spent ${r[k].spent}${r[k].firm !== undefined ? ` firm ${r[k].firm}/4` : ''} ${r[k].text} ${JSON.stringify(r[k].plan.map((q) => [q.type, q.x, q.y, q.type === 'charge' ? q.delay : q.side || 0]))}`);
      if (r.pass) { const now = load(); const has = (k) => [r.pass, r.best].some((q) => (k === 'flat' ? q.down >= FLAT : q.safe)); now[r.id] = { pass: [r.pass.plan], best: [r.best.plan], ...(r.flat && !has('flat') ? { flat: [r.flat.plan] } : {}), ...(r.safe && !has('safe') ? { safe: [r.safe.plan] } : {}) }; fs.writeFileSync(FILE, JSON.stringify(now, null, 1)); } else console.log('   NO PLAN');
      next();
    });
    w.on('error', (e) => { console.log('error', e); process.exitCode = 1; });
    next();
  }
}
