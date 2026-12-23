// Does one lazy swing (or one lazy charge at the foot) win everywhere? Tries a few blunt single moves on every site.
// Usage: node tools/tool_check.mjs     prints the share of blunt moves that pass, per site and tool
import { Worker, isMainThread, parentPort } from 'node:worker_threads'; import { Job } from '../game/js/job.js'; import { SITES } from '../game/js/sites/index.js'; import { gearAt } from '../game/js/data.js';
function run(i) {
  const s = SITES[i], g = gearAt(i), j0 = new Job(s, g), { l, r, t } = j0.box, out = { i, id: s.id };
  const go = (list) => { let n = 0; for (const q of list) if (Job.play(s, g, [[q]]).passed) n++; return list.length ? `${n}/${list.length}` : '-'; };
  out.ball = go(g.balls ? [-1, 1].flatMap((side) => [0.15, 0.4, 0.7].map((f) => ({ type: 'ball', side, x: side > 0 ? l + 0.6 : r - 0.6, y: t * f }))) : []);
  out.winch = go(g.winches ? [-1, 1].map((side) => { const top = j0.w.bodies.filter((b) => b.group === 'main' && b.im && b.kind !== 'wall' && b.y > t * 0.6).sort((a, b) => a.x * side - b.x * side)[0]; return { type: 'winch', side, x: top.x, y: top.y }; }) : []);
  const foot = j0.w.bodies.filter((b) => b.group === 'main' && b.im && (b.kind === 'col' || b.kind === 'block') && b.y < t * 0.25).sort((a, b) => b.load - a.load).slice(0, 4);
  out.charge = go(foot.map((b) => ({ type: 'charge', x: b.x, y: b.y }))); return out;
}
if (!isMainThread) parentPort.on('message', (i) => parentPort.postMessage(run(i)));
else { const q = SITES.map((_, i) => i), all = []; let left = q.length; for (let k = 0; k < 4; k++) { const w = new Worker(new URL(import.meta.url)), next = () => (q.length ? w.postMessage(q.shift()) : w.terminate()); w.on('message', (o) => { all[o.i] = o; if (!--left) for (const a of all) console.log(`${a.id.padEnd(16)} ball ${a.ball.padEnd(5)} winch ${a.winch.padEnd(5)} heaviest posts at the foot ${a.charge}`); next(); }); next(); } }
