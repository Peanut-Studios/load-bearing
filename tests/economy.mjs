// A bot runs the whole business. The falls come from build/outcomes.json (tests/plans.mjs plays them for real);
// thinking takes a while, like it does for a person. Usage: node tests/economy.mjs [seconds of thinking per job] prints the timeline.
import fs from 'node:fs';
import { Game } from '../game/js/logic.js';
import { Bot } from '../game/js/bot.js';

export function playGame({ think = 35, log = false, miss = 0.3, sloppy = false } = {}) {
  const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8'));
  const out = JSON.parse(fs.readFileSync('build/outcomes.json', 'utf8')); let g = new Game(); const bot = new Bot(read('solutions.json'), read('odd_solutions.json'), sloppy), marks = []; let t = 0, jobs = 0, odd = 0, fails = 0, idle = 0, guard = 0;
  const pass = (sec) => { idle += g.tick(sec); t += sec; };
  while (guard++ < 900) {
    const a = bot.decide(g); if (!a) break;
    if (a.type === 'buy') { g.buy(a.id); pass(1.5); continue; }
    const site = g.site(a.id), job = { b: site, snaps: 0, joints0: 0 }; jobs++;
    // Some of the time a person needs a second look.
    if (!site.odd && (jobs * 7919) % 100 < miss * 100) pass(think * 0.8 + 8);
    pass(think);
    const o = out[site.odd ? 'odd:' + site.id.slice(4) : a.kind + ':' + site.id]; job.joints0 = o.joints; g.scrap(job, o.snaps); pass(o.time); Object.assign(job, { down: o.down, passed: o.passed, pushes: a.plan.length, used: { charges: o.spent }, stamps: () => ({ flat: o.flat, safe: o.safe, thrift: o.thrift }) });
    if (site.odd) odd++;
    const b = g.finish(job); if (!b.passed) fails++; pass(6);
    if (log) console.log(`${(t / 60).toFixed(1).padStart(5)} min  ${site.name.padEnd(20)} ${b.passed ? (job.down * 100).toFixed(0) + '%' : 'FAIL'}  ${Object.keys(b.stamps).join(' ').padEnd(18)} +${Math.round(b.total + b.scrap)}  money ${Math.round(g.money)}  yard ${g.yardRate().toFixed(1)}/s`);
    if (b.first) marks.push(t / 60); if (b.ending) break;
    if (jobs % 10 === 0) g = Game.fromJSON(JSON.parse(JSON.stringify(g))); // saving loses nothing
  }
  return { g, minutes: t / 60, marks, jobs, odd, fails, idleShare: idle / g.earned };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const r = playGame({ think: Number(process.argv[2] || 35), log: true, sloppy: process.argv[3] === 'sloppy' });
  console.log(`${r.g.ended ? 'finished' : 'NOT finished'} in ${r.minutes.toFixed(0)} min, ${r.jobs} jobs (${r.odd} odd, ${r.fails} failed), ${r.g.stampCount} stamps, salvage ${(r.idleShare * 100).toFixed(0)}% of all income, left ${Math.round(r.g.money)}`);
  console.log('levels', JSON.stringify(r.g.up));
}
