// The business: money, sites, stamps, upgrades, the salvage crew. Pure: no DOM, no clock of its own.
import { UPGRADES, UP, upCost, gearFor, feeAt, nice, STAMP_PAY, SCRAP_PAY, OPEN_AHEAD, ODD_PAY, YARD_RATE, YARD_STAMP, OFFLINE_SHARE, crewAt, truckAt } from './data.js';
import { SITES, SITE } from './sites/index.js';
import { ODD, oddSite } from './odd.js';
import { FLAT } from './job.js';
import { percent, short } from './format.js';

export const STAMPS = ['flat', 'safe', 'thrift'];

export class Game {
  constructor() {
    this.money = 0; this.earned = 0; this.up = {}; this.sites = {}; this.odd = []; this.oddNext = 0; this.oddDone = 0; this.scrapped = {}; // share of each building's scrap already paid
    this.stats = { jobs: 0, pushes: 0, snaps: 0, charges: 0, flat: 0, time: 0, salvage: 0, bestChain: 0 }; this.seen = {}; this.ended = false; this.last = null;
    this.deal();
  }
  level(id) { return this.up[id] || 0; }
  get gear() { return gearFor(this.up); }
  get nameMult() { return 1 + 0.1 * this.level('name'); }
  get scrapMult() { return 1 + 0.5 * this.level('scrap'); }

  // ------------------------------------------------------------ sites
  isDone(id) { return !!this.sites[id]?.done; }
  get doneCount() { let n = 0; for (const s of SITES) if (this.isDone(s.id)) n++; return n; }
  get stampCount() { let n = 0; for (const s of SITES) for (const k of STAMPS) if (this.sites[s.id]?.[k]) n++; return n; }
  isOpen(site) {
    if (this.isDone(site.id)) return true;
    // The head office waits for all the others.
    if (site.index === SITES.length - 1) return this.doneCount >= SITES.length - 1;
    let ahead = 0; for (const s of SITES) { if (s.index >= site.index) break; if (!this.isDone(s.id)) ahead++; }
    return ahead <= OPEN_AHEAD;
  }
  openDistricts() { let n = 0; for (const s of SITES) if (this.isOpen(s)) n = Math.max(n, s.district + 1); return n; }
  nextSite() { return SITES.find((s) => !this.isDone(s.id) && this.isOpen(s)) || null; }
  site(id) { return SITE[id] || (String(id).startsWith('odd-') ? this.oddJob(Number(id.slice(4))) : null); }

  // ------------------------------------------------------------ odd jobs: three on offer, from the player's own district
  oddJob(n) { return ODD[n] ? oddSite(n) : null; }
  deal() {
    const level = Math.min(7, Math.floor(this.doneCount / 5));
    const own = ODD.map((e, n) => ({ e, n })).filter((o) => o.e.level === level).map((o) => o.n);
    let guard = 0;
    while (this.odd.length < 3 && own.length && guard++ < 40) { const n = own[this.oddNext++ % own.length]; if (!this.odd.includes(n)) this.odd.push(n); }
  }
  fee(site) { return nice((site.odd ? feeAt(Math.max(0, Math.min(SITES.length - 1, this.doneCount - 1))) * ODD_PAY : feeAt(site.index)) * this.nameMult); }
  stampPay(site) { return nice(this.fee(site) * STAMP_PAY); }

  // One or more joints snapped: scrap money, at most SCRAP_PAY of the fee for a whole building.
  scrap(job, n) {
    const total = job.joints0 || (job.joints0 = Math.max(4, job.w.joints.length + n)), left = Math.max(0, total - job.snaps);
    job.snaps += n; this.stats.snaps += n; job.chain = job.snaps;
    if (job.snaps > this.stats.bestChain) this.stats.bestChain = job.snaps;
    if (job.replay) return 0;
    // Each building's scrap is paid once: a rebuild only pays for joints past the record.
    const id = job.b.id, had = this.scrapped[id] || 0, now = Math.min(1, (total - left + Math.min(n, left)) / total); if (now <= had) return 0;
    this.scrapped[id] = now; const pay = this.fee(job.b) * SCRAP_PAY * this.scrapMult * (now - had);
    job.scrapPaid = (job.scrapPaid || 0) + pay; this.gain(pay); return pay;
  }
  gain(v) { this.money += v; this.earned += v; }

  // The job is over and the client pays. Returns the bill.
  finish(job) {
    const site = job.b, st = job.stamps(), was = this.sites[site.id] || {}, bill = { site, down: job.down, passed: job.passed, lines: [], total: 0, scrap: job.scrapPaid || 0, stamps: {}, fresh: {}, first: false };
    this.stats.jobs++; this.stats.pushes += job.pushes; this.stats.charges += job.used.charges;
    if (!job.passed || job.replay) return bill;
    const add = (name, v) => { bill.lines.push([name, v]); bill.total += v; };
    if (site.odd || !was.done) { bill.first = !site.odd; const fee = this.fee(site), pct = percent(job.down); add(job.down >= FLAT ? 'Fee' : `Fee, ${pct}% of $${short(fee)}`, job.down >= FLAT ? fee : Math.round(fee * pct / 100)); }
    for (const k of STAMPS) if (st[k]) { bill.stamps[k] = true; if (site.odd || !was[k]) { bill.fresh[k] = true; add(STAMP_NAME[k], this.stampPay(site)); } }
    if (st.flat) this.stats.flat++;
    const before = this.doneCount, shut = this.openDistricts();
    if (site.odd) { this.oddDone++; delete this.scrapped[site.id]; this.odd = this.odd.filter((n) => 'odd-' + n !== site.id); this.deal(); } else {
      this.sites[site.id] = { done: true, best: Math.max(was.best || 0, percent(job.down)), ...Object.fromEntries(STAMPS.map((k) => [k, !!(was[k] || st[k])])) };
      if (bill.first && this.doneCount % 5 === 0) { this.odd = []; this.deal(); }
      if (bill.first && this.doneCount === SITES.length) { bill.ending = !this.ended; this.ended = true; }
    }
    bill.opened = before !== this.doneCount;
    if (this.openDistricts() > shut) bill.district = shut; // the number of the street that has just opened
    bill.perfect = STAMPS.every((k) => st[k]) && Object.keys(bill.fresh).length > 0;
    this.gain(bill.total); return bill;
  }

  // ------------------------------------------------------------ upgrades
  cost(id) { return upCost(UP[id], this.level(id)); }
  isMax(id) { return this.level(id) >= UP[id].at.length; }
  // Shown once you are near the point where it helps, so the workshop starts small.
  isShown(id) { return this.level(id) > 0 || UP[id].at[0] <= this.doneCount + 2; }
  canBuy(id) { return !this.isMax(id) && this.isShown(id) && this.money >= this.cost(id); }
  buy(id) { if (!this.canBuy(id)) return false; this.money -= this.cost(id); this.up[id] = this.level(id) + 1; return true; }
  affordable() { return UPGRADES.filter((u) => this.canBuy(u.id)).length; }

  // ------------------------------------------------------------ the yard
  yardOf(site) { const s = this.sites[site.id]; if (!s?.done) return 0; let n = 0; for (const k of STAMPS) if (s[k]) n++; return feeAt(site.index) * YARD_RATE * (1 + YARD_STAMP * n); }
  yardRate() { const m = crewAt(this.level('crew')) * truckAt(this.level('truck')); if (!m) return 0; let r = 0; for (const s of SITES) r += this.yardOf(s); return r * m; }
  // What the yard would earn with one more level of an upgrade.
  yardWith(id) { const had = this.up[id]; this.up[id] = this.level(id) + 1; const v = this.yardRate(); if (had === undefined) delete this.up[id]; else this.up[id] = had; return v; }
  tick(dt) { const v = this.yardRate() * dt; this.gain(v); this.stats.salvage += v; this.stats.time += dt; return v; }
  offlineHours() { return 1 + this.level('night'); }
  away(sec) { if (!(sec > 60)) return 0; const v = this.yardRate() * OFFLINE_SHARE * Math.min(sec, this.offlineHours() * 3600); this.gain(v); this.stats.salvage += v; return v; }

  // ------------------------------------------------------------ saving
  toJSON() { return { game: 'load-bearing', v: 1, money: this.money, earned: this.earned, up: this.up, sites: this.sites, odd: this.odd, oddNext: this.oddNext, oddDone: this.oddDone, stats: this.stats, seen: this.seen, ended: this.ended, last: this.last, scrapped: this.scrapped }; }
  static fromJSON(o) {
    const g = new Game(); if (!o || typeof o !== 'object') return g;
    const num = (v, d = 0) => (Number.isFinite(v) && v >= 0 ? v : d);
    g.money = num(o.money); g.earned = Math.max(g.money, num(o.earned));
    for (const u of UPGRADES) { const l = Math.min(u.at.length, Math.floor(num(o.up?.[u.id]))); if (l) g.up[u.id] = l; }
    for (const s of SITES) { const q = o.sites?.[s.id]; if (q?.done) g.sites[s.id] = { done: true, best: num(q.best, 70), flat: !!q.flat, safe: !!q.safe, thrift: !!q.thrift }; }
    g.odd = Array.isArray(o.odd) ? o.odd.filter((n) => ODD[n]).slice(0, 3) : []; g.oddNext = num(o.oddNext); g.oddDone = num(o.oddDone);
    for (const k of Object.keys(g.stats)) g.stats[k] = num(o.stats?.[k]);
    for (const [k, v] of Object.entries(o.scrapped || {})) if (g.site(k)) g.scrapped[k] = Math.min(1, num(v));
    g.seen = o.seen && typeof o.seen === 'object' ? { ...o.seen } : {}; g.ended = !!o.ended; g.last = typeof o.last === 'string' ? o.last : null;
    g.deal(); return g;
  }
}
export const STAMP_NAME = { flat: 'Flat', safe: 'Good neighbour', thrift: 'Thrifty' };
