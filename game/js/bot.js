// The playtest bot: plays the business like a sensible player, with a proven plan for every site.
import { UPGRADES } from './data.js';

export class Bot {
  // plans: tests/solutions.json, oddPlans: tests/odd_solutions.json
  // sloppy: only ever plays the plan that just passes.
  constructor(plans, oddPlans = {}, sloppy = false) { this.sloppy = sloppy; this.plans = plans; this.oddPlans = oddPlans; this.tries = {}; }
  // The next thing to do: {type: 'buy', id} or {type: 'job', id, plan: [pushes]}.
  decide(game) {
    const next = game.nextSite(), i = next ? next.index : 40;
    // Buy what the next site wants, cheapest first, then whatever is cheap.
    const want = UPGRADES.filter((u) => u.group !== 'show' && game.canBuy(u.id)).sort((a, b) => game.cost(a.id) - game.cost(b.id));
    const due = want.find((u) => u.at[game.level(u.id)] <= i) || want.find((u) => game.cost(u.id) < game.money * 0.25);
    if (due) return { type: 'buy', id: due.id };
    const show = UPGRADES.find((u) => u.group === 'show' && game.canBuy(u.id) && game.cost(u.id) < game.money * 0.6); if (show) return { type: 'buy', id: show.id }; // a treat
    if (!next) return null;
    // Without the tools a plan was proven with, earn some money on an odd job first.
    const ready = UPGRADES.every((u) => game.level(u.id) >= u.at.filter((a) => a <= i).length || !['charges', 'power', 'fuse', 'saw', 'winch', 'ball'].includes(u.id));
    if (!ready && game.odd.length && (this.tries[next.id] || 0) < 3) { this.tries[next.id] = (this.tries[next.id] || 0) + 1; const n = game.odd[0]; return { type: 'job', id: 'odd-' + n, plan: this.oddPlans[n] || [] }; }
    const p = this.plans[next.id]; this.tries[next.id] = (this.tries[next.id] || 0) + 1;
    const kind = this.tries[next.id] % 2 && !this.sloppy ? 'best' : 'pass'; return { type: 'job', id: next.id, kind, plan: p[kind] };
  }
}
