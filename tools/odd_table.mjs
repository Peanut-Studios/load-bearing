// Finds good odd jobs: tries seeds for every level and kind until one stands still, can be solved with the toolbox of
// that level and does not fall over by itself. Prints the table for game/js/odd.js.
// Usage: node tools/odd_table.mjs [level|all] [tries]     add "write" to put the table in odd.js and the plans in tests/
//        node tools/odd_table.mjs check                   replays every plan in tests/odd_solutions.json
import fs from 'node:fs';
import { Job } from '../game/js/job.js';
import { gearAt } from '../game/js/data.js';
import * as M from '../game/js/odd.js';

const PLANS = 'tests/odd_solutions.json', FILE = 'game/js/odd.js', KEEP = 'build/odd_found.json';
const read = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return {}; } };
const [what = 'all', triesArg = '60', flag] = process.argv.slice(2);
const cl = (p) => p.map((q) => ({ type: q.type, x: q.x, y: q.y, delay: q.delay || 0, ...(q.type === 'winch' ? { side: q.side } : {}) }));

if (what === 'check') {
  const plans = read(PLANS); let bad = 0;
  M.ODD.forEach((e, n) => { const s = M.oddSite(n), j = Job.play(s, gearAt(s.index), plans[n] || []), ok = j.passed && j.stamps().thrift; if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'BAD '} ${n} ${e.kind} level ${e.level} par ${e.par} down ${(j.down * 100).toFixed(0)}% ${j.safe ? 'SAFE' : ''} charges ${j.used.charges} pieces ${j.kit.pieces.length} ${j.runTime.toFixed(1)}s`); });
  console.log(bad ? bad + ' BAD' : `all ${M.ODD.length} pass`); process.exit(bad ? 1 : 0);
}

function search(e, tries) {
  const site = M.oddFrom({ ...e, par: 1 }, 0), gear = gearAt(site.index), j0 = new Job(site, gear);
  if (j0.kit.overlaps) return { why: 'overlap' };
  // Left alone it must stand.
  j0.w.wakeAll(); for (let i = 0; i < 120; i++) j0.w.step(); // two seconds
  if (j0.w.events.some((v) => v.type === 'snap' || v.type === 'split') || j0.w.bodies.some((b) => b.im && Math.abs(b.x - b.x0) + Math.abs(b.y - b.y0) > 0.05)) return { why: 'does not stand' };
  let rs = 99 + e.seed * 31; const rnd = () => { rs = (rs * 1103515245 + 12345) % 2147483648; return rs / 2147483648; }, pick = (a) => a[Math.floor(rnd() * a.length)], r2 = (v) => Math.round(v * 100) / 100;
  const job = new Job(site, gear), bag = [];
  for (const b of job.w.bodies) if (b.im && b.group === 'main' && b.kind !== 'wall') for (let i = b.y < job.box.t * 0.35 ? 3 : 1; i > 0; i--) bag.push({ x: r2(b.x), y: r2(b.y) });
  const delay = () => (gear.fuse ? Math.floor(rnd() * (gear.fuse * 4 + 1)) / 4 : 0);
  let best = null, pass = 0, safe = 0, flat = 0, n0 = 0;
  for (let t = 0; t < tries; t++) {
    let plan;
    if (t < tries * 0.5 || !best) { plan = []; for (let i = 1 + Math.floor(rnd() * gear.charges); i > 0; i--) plan.push({ type: 'charge', ...pick(bag), delay: delay() }); if (gear.cuts && rnd() < 0.2) plan.push({ type: 'cut', ...pick(bag) });  } else {
      plan = best.plan.map((q) => ({ ...q })); const k = rnd();
      if (k < 0.5 && plan.length > 1) plan.splice(Math.floor(rnd() * plan.length), 1); else if (k < 0.7) pick(plan).delay = delay(); else Object.assign(pick(plan), pick(bag));
    }
    const j = Job.play(site, gear, [plan]);
    if (t < tries * 0.5) { n0++; if (j.passed) pass++; }
    if (!j.passed) continue;
    if (j.safe) safe++; if (j.stamps().flat) flat++;
    const v = (j.used.charges ? 0 : -8) - j.spent * 9 + j.down * 10 + (j.safe ? 2 : 0);
    if (!best || v > best.v) best = { v, plan, charges: j.used.charges, down: j.down };
  }
  if (!best) return { why: 'no plan' };
  const share = pass / n0;
  if (share > 0.75 || share < 0.03) return { why: `random plans pass ${(share * 100).toFixed(0)}%` };
  if (!flat) return { why: 'never flat' };
  return { best, share, safe, flat, pieces: job.kit.pieces.length };
}

const found = read(KEEP), levels = what === 'all' ? [0, 1, 2, 3, 4, 5, 6, 7] : [Number(what)];
fs.mkdirSync('build', { recursive: true });
if (triesArg !== '0') for (const level of levels) for (const kind of M.ODD_KINDS) {
  const key = level + ':' + kind; if (found[key] && flag !== 'again') continue;
  for (let seed = level * 100 + 1; seed < level * 100 + 50; seed++) {
    const res = search({ kind, seed, level }, Number(triesArg));
    if (!res.best) { console.error(key, seed, res.why); continue; }
    console.error(key, seed, `ok: ${res.pieces} pieces, random ${(res.share * 100).toFixed(0)}%, charges ${res.best.charges}, down ${(res.best.down * 100).toFixed(0)}%, safe ${res.safe}, flat ${res.flat}`);
    const now = read(KEEP); now[key] = { seed, par: res.best.plan.length, plan: cl(res.best.plan) }; fs.writeFileSync(KEEP, JSON.stringify(now)); found[key] = now[key]; break;
  }
}
// The table: eight kinds a level, with the words from WORDS in odd.js.
const all = read(KEEP), lines = [], plans = {}; let n = 0, missing = 0;
for (let level = 0; level < 8; level++) for (const kind of M.ODD_KINDS) {
  const f = all[level + ':' + kind]; if (!f) { missing++; continue; }
  const [name, client, note] = M.WORDS[kind][level];
  lines.push(`  { kind: '${kind}', seed: ${f.seed}, level: ${level}, par: ${f.plan.length}, name: ${JSON.stringify(name)}, client: ${JSON.stringify(client)}, note: ${JSON.stringify(note)} },`); plans[n++] = [f.plan];
}
if (missing) console.log(missing + ' still missing');
if (process.argv.includes('write') && !missing) {
  const s = fs.readFileSync(FILE, 'utf8'), a = s.indexOf('export const ODD = ['), b = s.indexOf('\n];', a);
  fs.writeFileSync(FILE, s.slice(0, a) + 'export const ODD = [\n' + lines.join('\n') + s.slice(b)); fs.writeFileSync(PLANS, JSON.stringify(plans, null, 1)); console.log('written');
} else console.log(lines.join('\n'));
