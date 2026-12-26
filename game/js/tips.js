// Honest words about a piece and a tool: what one charge here really does, what the ball really meets, and why a bang
// did nothing. Pure: it asks the job, which asks the physics (World.effect), so words and falls can never disagree.
import { need, jointAt } from './job.js';
import { MATERIALS } from './materials.js';
import { weight, isPull, force } from './format.js';

const KIND = { col: 'post', slab: 'beam', wall: 'panel', block: 'block', brace: 'brace', disc: 'wheel', scrap: 'scrap' };
const nameOf = (b) => `${MATERIALS[b.mat].name} ${KIND[b.kind] || 'piece'}`;
const good = (t) => `<span class="ok">${t}</span>`, bad = (t) => `<span class="bad">${t}</span>`;
const count = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const tooTough = (job, b) => b.kind !== 'wall' && need(b) > job.gear.power;

// 'left', 'right', 'top' or 'bottom' end of a piece, or 'middle'
function endOf(b, q) {
  const dx = q.x - b.x, dy = q.y - b.y, w = Math.abs(b.c) * b.hw + Math.abs(b.s) * b.hh, h = Math.abs(b.s) * b.hw + Math.abs(b.c) * b.hh;
  if (b.r || (Math.abs(dx) < w * 0.3 && Math.abs(dy) < h * 0.3)) return 'middle';
  return w > h ? (Math.abs(dx) > w * 0.3 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'bottom' : 'top') : Math.abs(dy) > h * 0.3 ? (dy < 0 ? 'bottom' : 'top') : dx < 0 ? 'left' : 'right';
}
const place = (b, q) => { const e = endOf(b, q); return e === 'middle' ? 'in its middle' : `at its ${e}${e === 'left' || e === 'right' ? ' end' : ''}`; };
const solid = (set, b) => [...set].filter((q) => q !== b && q.kind !== 'wall' && q.kind !== 'scrap').length;
const touches = (set, b) => [...set].some((j) => j.a === b || j.b === b);

// Where to put a charge on a piece that is too tough for one.
function advice(job, b, at) {
  const w = job.weakJoint(b, at.x, at.y); if (!w) return null;
  const where = place(b, jointAt(w.joint)); return w.charges === 1 ? `One charge breaks the joint ${where}.` : `Two charges together break the joint ${where}.`;
}
function chargeText(job, b, at) {
  const p = at || job.where({ body: b, ...job.spot(b, b.x, b.y) }), one = job.effect([p]), others = solid(one.kill, b), have = job.gear.power;
  if (one.kill.has(b)) return good(`One charge here wrecks it${others ? ` and ${count(others, 'more piece')}` : ''}`);
  const out = [bad(`Too tough to wreck: takes ${Math.ceil(need(b))}, a charge has ${have}`)], own = touches(one.snap, b);
  if (own) out.push(good('But the joint here breaks'));
  if (others) out.push(good(`${own ? 'And' : 'But'} ${count(others, 'piece')} beside it ${others === 1 ? 'goes' : 'go'}`));
  if (!own && !others) {
    const all = job.plan.some((q) => q.type === 'charge') && job.preview({ ...p, type: 'charge', delay: 0 });
    if (all && touches(all.snap, b) && !touches(job.preview().snap, b)) out.push(good('With your other charge, the joint here breaks'));
    else { const t = advice(job, b, p); out.push(t ? good(t) : 'Its joints hold too. More charges on it do not add up.'); }
  }
  return out.join('<br>');
}
function ballText(job, b, at) {
  if (!at) return ''; const m = job.aim(at); if (!m) return bad('The ball swings past everything');
  if (m.thing) return bad(`The ball hits ${m.thing.name} first`);
  const what = m.body === b ? 'this' : `the marked ${nameOf(m.body).toLowerCase()}`;
  return m.breaks ? good(`The ball hits ${what} first and smashes it`) : bad(`The ball hits ${what} first and bounces off: takes ${Math.ceil(need(m.body))}, the ball has ${job.gear.ballPower}`);
}
export function pieceTip(job, b, tool, at) {
  if (!b) return ballText(job, null, at);
  const what = `<b>${nameOf(b)}</b>`; if (b.kind === 'wall') return `${what}<br>Holds nothing up.${tool === 'ball' && at ? `<br>${ballText(job, b, at)}` : ''}`;
  const load = force(b) <= 1 ? 'Carries nothing right now' : isPull(b) ? `Pulled by ${weight(b.pull)}: it holds something down or back` : `Carries ${weight(b.load)}`;
  let use = '';
  if (tool === 'ball') use = ballText(job, b, at);
  else if (tool === 'cut') use = b.r ? bad('The saw cannot cut a wheel') : `${good('One cut goes right through it')}<br>${isPull(b) ? 'It lets go at once.' : 'The halves still rest on each other.'}`;
  else if (tool === 'winch') use = `The cable pulls it to the ${at && at.side < 0 ? 'left' : 'right'}. It tips what is already loose.`;
  else use = chargeText(job, b, at);
  return `${what}<br>${load}<br>${use}`;
}
// A word of warning when a charge has just been placed where it breaks nothing.
export function dudAt(job, it) {
  const one = job.effect([it]), all = job.preview(); if (one.kill.size || one.snap.size || touches(all.snap, it.body) || all.kill.has(it.body)) return '';
  return `That charge will probably break nothing. ${advice(job, it.body, it) || (job.gear.cuts || job.gear.balls ? 'Try another piece, or another tool.' : 'Try another piece.')}`;
}
// Why the last push did so little.
export function dudText(job) {
  const l = job.duds; if (!l.length) return ''; const b = l[0].body, n = l.length === 1 ? 'One charge' : `${l.length} charges`;
  return `${n} broke nothing: the ${nameOf(b).toLowerCase()} takes ${Math.ceil(need(b))}, a charge has ${job.gear.power}. ${advice(job, b, b) || ''}`.trim();
}
