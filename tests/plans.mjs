// Plays every proven plan (40 sites twice, 64 odd jobs) with the toolbox a player has by then, on all cores.
// Checks that each one works, and writes what happened to build/outcomes.json for tests/economy.mjs.
import fs from 'node:fs'; import os from 'node:os';
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import { Job } from '../game/js/job.js';
import { SITES, SITE } from '../game/js/sites/index.js';
import { ODD, oddSite } from '../game/js/odd.js';
import { gearAt } from '../game/js/data.js';

const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
function play({ id, k, plan }) {
  const site = k === 'odd' ? oddSite(Number(id)) : SITE[id], t0 = Date.now(), job = new Job(site, gearAt(site.index)), joints = job.w.joints.length; let snaps = 0, worst = 0;
  for (const push of plan) { for (const p of push) job.place(p.type, p); job.push(); while (job.state === 'run') { const a = performance.now(); job.step(); worst = Math.max(worst, performance.now() - a); for (const e of job.w.drain()) if (e.type === 'snap' && e.b.group === 'main') snaps++; } }
  const s = job.stamps(); return { id, k, name: site.name, par: site.par, down: job.down, passed: job.passed, ...s, spent: job.spent, cuts: job.used.cuts, joints, snaps, time: job.runTime, ms: Date.now() - t0, worst };
}
if (!isMainThread) parentPort.on('message', (m) => parentPort.postMessage(play(m)));
else {
  const plans = read('solutions.json'), odd = read('odd_solutions.json'), todo = [], out = {}, bad = [];
  for (const s of SITES) for (const k of ['pass', 'best', 'flat', 'safe']) { const plan = plans[s.id]?.[k]; if (plan) todo.push({ id: s.id, k, plan }); else if (k === 'pass' || k === 'best') bad.push(`${s.id}: no plan`); }
  ODD.forEach((e, n) => { if (odd[n]) todo.push({ id: String(n), k: 'odd', plan: odd[n] }); else bad.push(`odd ${n}: no plan`); });
  const all = todo.length; let left = all, flat = 0, safe = 0, thrift = 0, perfect = 0, longest = 0;
  await new Promise((done) => {
    for (let i = 0; i < Math.min(os.cpus().length, 4); i++) {
      const w = new Worker(new URL(import.meta.url)), next = () => { const t = todo.shift(); if (t) w.postMessage(t); else w.terminate(); };
      w.on('message', (r) => {
        out[r.k + ':' + r.id] = r; longest = Math.max(longest, r.time);
        // The cheap plan must earn THRIFTY, the good one must at least pass.
        if (!r.passed || ((r.k === 'pass' || r.k === 'odd') && !r.thrift)) bad.push(`${r.k} ${r.id} ${r.name}: ${(r.down * 100).toFixed(0)}% down, spent ${r.spent} of ${r.par}`);
        if (!--left) done(); next();
      });
      w.on('error', (e) => { bad.push(String(e)); done(); }); next();
    }
  });
  for (const s of SITES) { const a = out['pass:' + s.id], b = out['best:' + s.id]; if (!a || !b) continue; const every = ['pass', 'best', 'flat', 'safe'].map((k) => out[k + ':' + s.id]).filter(Boolean), f = every.some((r) => r.flat), q = every.some((r) => r.safe && r.passed); flat += f; safe += q; thrift += a.thrift; perfect += (a.flat && a.safe && a.thrift) || (b.flat && b.safe && b.thrift); if (!f) bad.push(`${s.id}: no plan makes it flat`); if (!q) bad.push(`${s.id}: no plan spares the neighbour`); }
  fs.mkdirSync('build', { recursive: true }); fs.writeFileSync('build/outcomes.json', JSON.stringify(out));
  console.log(`${all} plans played. Of 40 sites: flat ${flat}, neighbour spared ${safe}, thrifty ${thrift}, all three in one go ${perfect}. Longest fall ${longest.toFixed(1)} s, slowest single step ${Math.max(...Object.values(out).map((r) => r.worst)).toFixed(0)} ms.`);
  if (bad.length) { console.log('BAD\n  ' + bad.join('\n  ')); process.exit(1); }
}
