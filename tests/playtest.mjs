// The rules without a page: physics that repeats itself, honest pay, saves that survive, and a bot that finishes the firm.
// The falls of the bot come from build/outcomes.json, so run tests/plans.mjs first.
import fs from 'node:fs';
import { Job, PASS, FLAT, need } from '../game/js/job.js';
import { Game, STAMPS } from '../game/js/logic.js';
import { SITES, SITE } from '../game/js/sites/index.js';
import { ODD, oddSite } from '../game/js/odd.js';
import { UPGRADES, DISTRICTS, gearAt, gearFor, powerAt } from '../game/js/data.js';
import { encodeSave, decodeSave } from '../game/js/save.js';
import { short, money, weight, force, isPull } from '../game/js/format.js';
import { pieceTip, tooTough, dudAt, dudText } from '../game/js/tips.js';
import { playGame } from './economy.mjs';

let ok = 0, bad = 0; const check = (name, v) => { if (v) ok++; else { bad++; console.log('FAIL ' + name); } };
const plans = JSON.parse(fs.readFileSync(new URL('solutions.json', import.meta.url), 'utf8'));

// ---- the content
check('40 sites in 8 districts of 5', SITES.length === 40 && DISTRICTS.length === 8 && DISTRICTS.every((_, d) => SITES.filter((s) => s.district === d).length === 5));
check('site ids are unique', new Set(SITES.map((s) => s.id)).size === 40);
check('every site has words, a client, a par and a neighbour', SITES.every((s) => s.name && s.note && s.client && s.par >= 1 && s.things?.length));
check('64 odd jobs, 8 a district', ODD.length === 64 && [0, 1, 2, 3, 4, 5, 6, 7].every((l) => ODD.filter((o) => o.level === l).length === 8));
check('no game text has a dash in a sentence', [...SITES, ...ODD].every((s) => !/[\u2014\u2013]/.test(s.note + s.name + s.client)));

// ---- every building stands by itself, and par is within the toolbox
for (const s of [...SITES, ...ODD.map((_, n) => oddSite(n))]) {
  const j = new Job(s, gearAt(s.index)); j.w.wakeAll(); for (let i = 0; i < 60; i++) j.w.step();
  const ev = j.w.drain(); check(`${s.id} stands on its own`, !ev.some((e) => e.type === 'snap' || e.type === 'split') && j.high() > j.high0 * 0.98);
  check(`${s.id} par fits the toolbox`, s.par <= gearAt(s.index).charges);
}

// ---- physics: the same plan gives the same fall, and slow drawing changes nothing
for (const id of ['windmill', 'crane']) {
  const a = Job.play(SITE[id], gearAt(SITE[id].index), plans[id].pass), b = Job.play(SITE[id], gearAt(SITE[id].index), plans[id].pass);
  check(`${id} falls the same twice`, a.down === b.down && a.runTime === b.runTime && a.w.bodies.length === b.w.bodies.length && a.w.bodies.every((q, i) => q.x === b.w.bodies[i].x));
  const c = Job.play(SITE[id], gearAt(SITE[id].index), a.history); check(`${id} replays from its history`, c.down === a.down);
}
{ // charges, stock and undo
  const j = new Job(SITES[0], {}), post = j.w.bodies.find((b) => b.kind === 'col'), it = j.place('charge', { x: post.x, y: post.y });
  check('a charge sits on the post', it && it.body === post && j.left.charges === 2);
  check('no saw, no cut', j.place('cut', { x: post.x, y: post.y }) === null);
  check('taking it back returns it', j.remove(it) && j.left.charges === 3 && !j.push());
  check('a post needs less than a charge has', need(post) < j.gear.power);
}
{ // a dud plan does nothing, and you can push again with what is left
  const j = new Job(SITES[1], {}), slab = j.w.bodies.filter((b) => b.kind === 'slab').sort((a, b) => b.y - a.y)[0]; j.place('charge', { x: slab.x, y: slab.y, body: slab }); j.push(); j.run();
  check('after a push it can be pushed again', j.state === 'still' && j.canPlan() && j.left.charges === 2 && !j.stamps().thrift === !(j.passed && j.spent <= SITES[1].par));
}

// ---- pay
{
  const g = new Game(); check('a new firm has nothing', g.money === 0 && g.gear.charges === 3 && g.nextSite().index === 0 && g.odd.length === 3);
  const play = (id, plan) => { const s = g.site(id), j = new Job(s, g.gear); j.joints0 = j.w.joints.length; for (const p of plan) j.place(p.type, p); j.push(); while (j.state === 'run') { j.step(); for (const e of j.w.drain()) if (e.type === 'snap' && e.b.group === 'main') g.scrap(j, 1); } return [j, g.finish(j)]; };
  const [, b] = play('shed', plans.shed.best[0]); check('the shed pays its fee, its stamps and scrap', b.passed && b.perfect && b.lines.length === 4 && b.scrap > 0 && Math.abs(g.money - b.total - b.scrap) < 1e-6);
  const m = g.money, [, again] = play('shed', plans.shed.best[0]); check('a site pays once', again.total === 0 && g.money === m);
  check('one done site opens one more', g.isOpen(SITES[3]) && !g.isOpen(SITES[4]) && !g.isOpen(SITES[39]));
  const o = g.odd[0], odd = JSON.parse(fs.readFileSync(new URL('odd_solutions.json', import.meta.url), 'utf8')), [, ob] = play('odd-' + o, odd[o][0]); check('an odd job pays and is replaced', ob.passed && ob.total > 0 && g.odd.length === 3 && !g.odd.includes(o));
  const j = new Job(SITES[1], g.gear); const f = g.finish(j); check('a job that stands pays nothing', !f.passed && f.total === 0 && !g.isDone('carport'));
}

// ---- upgrades and gear
check('every upgrade costs more each time', UPGRADES.every((u) => { const g = new Game(); let last = 0; for (let l = 0; l < u.at.length; l++) { const c = g.cost(u.id); if (!(c > last)) return false; last = c; g.up[u.id] = l + 1; } return g.isMax(u.id) && g.cost(u.id) === Infinity; }));
check('every level says what it does', UPGRADES.every((u) => { for (let l = 0; l <= u.at.length; l++) if (!u.text(l) || /undefined|NaN/.test(u.text(l))) return false; return true; }));
check('the toolbox grows', powerAt(14) > powerAt(0) * 5 && gearFor({ charges: 6 }).charges === 9 && gearFor({ fuse: 1 }).fuse === 1);

// ---- the yard
{
  const g = new Game(); g.sites.shed = { done: true, best: 100, flat: true, safe: true, thrift: true }; check('no crew, no salvage', g.yardRate() === 0 && g.away(9999) === 0);
  g.up.crew = 1; const r = g.yardRate(); check('a crew earns', r > 0 && Math.abs(g.tick(10) - r * 10) < 1e-9);
  check('the crew stops after its hours', g.away(1e9) === g.away(g.offlineHours() * 3600) && g.away(30) === 0); g.up.night = 1; check('the night shift works longer', g.offlineHours() === 2);
}

// ---- saves
{
  const g = new Game(); g.money = 1234.5; g.earned = 2000; g.up = { power: 3, fuse: 1 }; g.sites.shed = { done: true, best: 97, flat: true, safe: false, thrift: true }; g.stats.jobs = 7; g.scrapped.carport = 0.4;
  const h = Game.fromJSON(JSON.parse(JSON.stringify(g))); check('a save loads as it was', JSON.stringify(h) === JSON.stringify(g));
  const code = await encodeSave(g.toJSON()), back = await decodeSave(code); check('a save code goes round', back && JSON.stringify(Game.fromJSON(back)) === JSON.stringify(g));
  check('a broken code is refused', (await decodeSave('LB1.nonsense')) === null && (await decodeSave('')) === null);
  const w = Game.fromJSON({ game: 'load-bearing', money: 'x', up: { power: 99, nope: 3 }, sites: { shed: { done: 1 }, gone: { done: 1 } }, odd: [3, 999, 'a'], stats: null }); check('a damaged save is repaired', w.money === 0 && w.level('power') === UPGRADES.find((u) => u.id === 'power').at.length && w.isDone('shed') && w.odd.length === 3 && w.odd.every((n) => ODD[n]));
}
check('numbers read well', money(0) === '$0' && short(3000) === '3K' && short(12300) === '12.3K' && short(1.5e6) === '1.5M' && weight(100) === '1.2 t' && short(999.9) === '999');

// ---- what the page promises before a push is what happens (AI testers, 2026-12-25)
{
  let shots = 0, wrong = 0, balls = 0, missed = 0;
  for (const s of SITES.filter((q) => q.index % 4 === 1)) {
    const gear = gearAt(s.index), posts = new Job(s, gear).w.bodies.map((b, i) => [b, i]).filter(([b]) => b.im && b.group === 'main' && b.kind !== 'wall').map(([, i]) => i);
    for (let n = 0; n < posts.length; n += Math.ceil(posts.length / 5)) {
      const j = new Job(s, gear), b = j.w.bodies[posts[n]], at = n % 2 ? { x: b.x - b.hw, y: b.y - b.hh } : { x: b.x, y: b.y }; j.place('charge', { ...at, body: b });
      const { kill, snap } = j.preview(), alive = j.w.bodies.slice(), glued = j.w.joints.slice(); j.push(); const c = j.fused[0]; j.fused = []; j.w.blast(c.x, c.y, j.gear.radius, j.gear.power); shots++;
      if (alive.some((q) => !!q.dead !== kill.has(q)) || glued.some((q) => !q.a.dead && !q.b.dead && !!q.dead !== snap.has(q))) wrong++;
    }
    if (gear.balls) for (const f of [0.2, 0.8]) {
      const j = new Job(s, gear), p = { x: j.box.l + (j.box.r - j.box.l) * f, y: j.box.t * 0.3, side: 1 }, m = j.aim(p); j.place('ball', p); j.push(); const q = j.balls[0]; for (let i = 0; i < 300 && !q.spent; i++) j.step(); balls++; if ((m ? m.body : undefined) !== q.hit) missed++;
    }
  }
  check(`the red marks show what a charge breaks (${shots} charges, ${wrong} wrong)`, shots > 30 && !wrong); check(`the crosshair shows what the ball hits (${balls} swings, ${missed} wrong)`, balls > 6 && !missed);
}
{ // words about pieces
  const tip = (id, find, tool, at) => { const j = new Job(SITE[id], gearAt(SITE[id].index)), b = j.w.bodies.filter((q) => q.group === 'main' && q.im && q.kind !== 'wall').find((q) => find(q, j)); return b ? pieceTip(j, b, tool, at) : ''; };
  const all = SITES.flatMap((s) => { const j = new Job(s, gearAt(s.index)); return j.w.bodies.filter((q) => q.group === 'main' && q.im && q.kind !== 'wall').map((b) => ({ s, j, b })); });
  check('hardly any piece claims to carry nothing', all.filter(({ b }) => force(b) <= 1).length < 5);
  check('billboard braces are shown as pulled', /Pulled by/.test(tip('billboard', (q) => q.kind === 'brace' && isPull(q), 'charge')));
  const hard = all.find(({ j, b }) => { const e = j.effect([{ x: b.x, y: b.y }]); return tooTough(j, b) && !e.kill.size && !e.snap.size && j.weakJoint(b, b.x, b.y)?.charges === 1; }); check('a tough piece says where its joint breaks', !!hard && /One charge breaks the joint/.test(pieceTip(hard.j, hard.b, 'charge')) );
  const saw = pieceTip(hard.j, hard.b, 'cut'); check('the saw talks about the saw', /cut/.test(saw) && !/charge|tough/i.test(saw));
  { const { j, b } = hard, q = j.where({ body: b, ...j.spot(b, b.x, b.y) }); { void q; const it = j.place('charge', { x: b.x, y: b.y, body: b }); check('a charge that will break nothing gets a warning', /break nothing/.test(dudAt(j, it))); } }
  check('a piece is only called too tough when it is', all.every(({ j, b }) => /Too tough/.test(pieceTip(j, b, 'charge')) === need(b) > j.gear.power));
  const j = new Job(SITES[1], {}), b = j.w.bodies.find((q) => q.kind === 'col'); for (const q of j.w.bodies) q.hard = 9; j.place('charge', { x: b.x, y: b.y, body: b }); j.push(); j.run(); check('a push that did nothing says why', /broke nothing: the .* takes \d+, a charge has \d+/.test(dudText(j)) && b.soot?.length > 0);
}
{ // a save from the version that was public before this one
  const old = { game: 'load-bearing', v: 1, money: 5120.5, earned: 90000, up: { power: 5, charges: 2, tape: 1, fuse: 1, saw: 1, crew: 2 }, sites: Object.fromEntries(SITES.slice(0, 11).map((s) => [s.id, { done: true, best: 93, flat: true, safe: true, thrift: false }])), odd: [16, 17, 18], oddNext: 3, oddDone: 2, stats: { jobs: 20, pushes: 24, snaps: 900, charges: 60, flat: 9, time: 1500, salvage: 800, bestChain: 80 }, seen: { point: 1, fuse: 1 }, ended: false, last: 'windmill', scrapped: { shed: 1 }, opts: { sfx: 0.9, music: 0.5, quality: 'auto' } };
  const g = Game.fromJSON(old); check('a save from the last public version loads whole', g.money === 5120.5 && g.doneCount === 11 && g.stampCount === 22 && g.level('power') === 5 && g.odd.join() === '16,17,18' && g.level('gold') === 0 && g.yardRate() > 0);
}
{ // the fee is paid by the percent, and the bill says so
  const g = new Game(), s = SITES[0], fee = g.fee(s), fake = (down) => ({ b: s, down, passed: true, pushes: 1, used: { charges: 1 }, stamps: () => ({ flat: down >= FLAT, safe: false, thrift: false }) });
  const b = g.finish(fake(0.8249)); check('82% down pays 82% of the fee', b.lines[0][0] === `Fee, 82% of $${fee}` && b.total === Math.round(fee * 0.82) && g.sites[s.id].best === 82);
}
{ // a new street is announced when it opens, not five jobs later
  const g = new Game(), seen = []; for (const s of SITES) { const b = g.finish({ b: s, down: 1, passed: true, pushes: 1, used: { charges: 1 }, stamps: () => ({ flat: true, safe: true, thrift: true }) }); if (b.district) { check(`${DISTRICTS[b.district]} is open when the bill says so`, g.isOpen(SITES[b.district * 5])); seen.push(b.district); } }
  check('every street is announced once', seen.join() === '1,2,3,4,5,6,7');
}

// ---- the whole business
const runs = [{ think: 20 }, { think: 35 }, { think: 60 }, { think: 35, sloppy: true }].map((o) => ({ ...o, ...playGame(o) }));
for (const r of runs) { console.log(`${r.sloppy ? 'sloppy bot' : 'bot'}, ${r.think} s of thinking: ${r.g.ended ? 'finished' : 'NOT finished'} in ${r.minutes.toFixed(0)} min, ${r.jobs} jobs (${r.odd} odd), ${r.g.stampCount} stamps, salvage ${(r.idleShare * 100).toFixed(0)}% of income, longest wait for a new site ${Math.max(...r.marks.map((m, i) => m - (r.marks[i - 1] || 0))).toFixed(1)} min`); check(`the bot finishes (${r.think} s)`, r.g.ended && r.fails === 0); check(`no wall (${r.think} s)`, r.marks.every((m, i) => m - (r.marks[i - 1] || 0) < 3 + r.think / 5)); check(`the crew never out-earns the work (${r.think} s)`, r.idleShare < 0.5 && r.idleShare > 0.02); }
check('the firm takes about an hour', runs[1].minutes > 35 && runs[1].minutes < 100);
check('constants', PASS === 0.7 && FLAT === 0.9 && STAMPS.length === 3);
console.log(`${ok} checks passed, ${bad} failed`); if (bad) process.exit(1);
