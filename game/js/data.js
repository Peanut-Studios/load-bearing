// Every number of the business: fees, upgrades, the salvage crew. The buildings are in sites/.
export const SITES_TOTAL = 40;
export const FEE0 = 40;
export const FEE_GROWTH = 1.36;
export const STAMP_PAY = 0.25;    // of the fee, each, once
export const SCRAP_PAY = 0.15;    // of the fee, spread over every joint that snaps
export const OPEN_AHEAD = 2;      // this many unfinished sites are open past the ones you have done
export const ODD_PAY = 0.6;       // an odd job pays this much of the fee of your newest site
export const YARD_RATE = 0.0003;  // of a finished site's fee, per second, once there is a crew
export const YARD_STAMP = 0.4;    // each stamp adds this much to the site's yard rate
export const OFFLINE_SHARE = 0.25;

export function nice(n) { // rounds to two or three telling digits
  if (n < 100) return Math.round(n / 5) * 5;
  let p = 1; while (n / p >= 100) p *= 10;
  return Math.round(n / p) * p;
}
export const feeAt = (i) => nice(FEE0 * powi(FEE_GROWTH, i));
function powi(a, n) { let r = 1; const k = Math.floor(n); for (let i = 0; i < k; i++) r *= a; const f = n - k; return r * (1 + f * (a - 1)); }

// at: the site (counted from 0) around which each level is meant to be bought; the price follows from it.
export const UPGRADES = [
  { id: 'charges', group: 'tools', name: 'Box of charges', icon: 'charge', text: (l) => `${3 + l} charges a job`, at: [2, 6, 11, 17, 24, 31], cost: 0.9 },
  { id: 'power', group: 'tools', name: 'Bigger bang', icon: 'bang', text: (l) => `Charge power ${powerAt(l)}, reach ${radiusAt(l)}`, at: [1, 3, 5, 8, 10, 13, 15, 18, 21, 24, 27, 30, 33, 36], cost: 0.8 },
  { id: 'tape', group: 'tools', name: 'Load tape', icon: 'tape', text: () => 'Colors every piece by how much it carries or pulls', at: [1], cost: 0.7 },
  { id: 'fuse', group: 'tools', name: 'Timed fuses', icon: 'fuse', text: (l) => (l ? `Delay each charge by up to ${[0, 1, 2, 4][l]} s` : 'All charges go at once'), at: [4, 12, 23], cost: 1 },
  { id: 'saw', group: 'tools', name: 'Razor saw', icon: 'saw', text: (l) => (l ? `${[0, 1, 2, 3, 5][l]} cut${l > 1 ? 's' : ''} a job, through any piece` : 'No saw yet'), at: [7, 14, 22, 32], cost: 1 },
  { id: 'winch', group: 'tools', name: 'Winch', icon: 'winch', text: (l) => (l ? `${[0, 1, 1, 2, 2][l]} cable${l > 2 ? 's' : ''} a job, pull ${[0, 1, 1.5, 2, 2.6][l]}x` : 'No winch yet'), at: [9, 16, 25, 34], cost: 1.1 },
  { id: 'ball', group: 'tools', name: 'Wrecking ball', icon: 'ball', text: (l) => (l ? `${[0, 1, 1, 2, 2][l]} swing${l > 2 ? 's' : ''} a job. Smashes one piece, ${ballAt(l)}x as hard as a charge` : 'No ball yet'), at: [12, 19, 27, 35], cost: 1.3 },
  { id: 'mats', group: 'tools', name: 'Blast mats', icon: 'mat', text: (l) => (l ? `Neighbours survive knocks ${matsAt(l)}x as hard` : 'Neighbours are on their own'), at: [5, 11, 19, 28], cost: 0.9 },
  { id: 'name', group: 'office', name: 'A good name', icon: 'card', text: (l) => `Fees +${l * 10}%`, at: [2, 5, 8, 11, 14, 17, 20, 23, 26, 29, 32, 35], cost: 0.7 },
  { id: 'scrap', group: 'office', name: 'Magnet', icon: 'magnet', text: (l) => `Scrap pays ${1 + l * 0.5}x`, at: [3, 7, 11, 15, 19, 23, 27, 31], cost: 0.5 },
  { id: 'crew', group: 'yard', name: 'Salvage crew', icon: 'crew', text: (l) => (l ? `${l} picking through your rubble` : 'Nobody works the rubble yet'), at: [3, 6, 9, 13, 17, 21, 26, 31], cost: 0.7 },
  { id: 'truck', group: 'yard', name: 'Truck', icon: 'truck', text: (l) => `Salvage sells for ${truckAt(l).toFixed(1)}x`, at: [8, 14, 20, 27, 34], cost: 0.9 },
  { id: 'night', group: 'yard', name: 'Night shift', icon: 'moon', text: (l) => `The crew works ${1 + l} h after you leave`, at: [6, 15, 25], cost: 0.6 },
  // For show: something to want when the tools are bought. They change nothing in a job.
  { id: 'smoke', group: 'show', name: 'Coloured smoke', icon: 'smoke', text: (l) => (l ? 'Every bang in pink, blue and yellow' : 'White, like everyone has'), at: [33], cost: 3 },
  { id: 'pins', group: 'show', name: 'Brass pins', icon: 'brass', text: (l) => (l ? 'Solid brass charges, polished daily' : 'Red plastic, does the job'), at: [35], cost: 4 },
  { id: 'gold', group: 'show', name: 'The golden plunger', icon: 'gold', text: (l) => (l ? 'For the last job, push something nice' : 'The old red one'), at: [37], cost: 4.5 },
];
export const UP = Object.fromEntries(UPGRADES.map((u) => [u.id, u]));
export const COST_RISE = 0.045;      // later tools cost more of a fee, because the yard, the name and the magnet pay more too
export const upCost = (u, level) => (level >= u.at.length ? Infinity : nice(feeAt(u.at[level]) * u.cost * (1 + u.at[level] * COST_RISE)));

export const powerAt = (l) => Math.round(10 * powi(1.19, l));
const ballAt = (l) => [0, 2, 3, 3, 4][l];   // times the charge power, on one piece
const WINCH = [0, 60, 90, 120, 160];
export const radiusAt = (l) => Math.round((1.2 + 0.09 * l) * 10) / 10;
export const truckAt = (l) => 1 + l * 0.2;
export const crewAt = (l) => (l ? 0.7 + l * 0.3 : 0);
export const matsAt = (l) => [1, 1.6, 2.4, 3.6, 5.5][l];

// The toolbox for a set of upgrade levels.
export function gearFor(up) {
  const l = (id) => up[id] || 0;
  return {
    charges: 3 + l('charges'), power: powerAt(l('power')), radius: radiusAt(l('power')), fuse: [0, 1, 2, 4][l('fuse')],
    cuts: [0, 1, 2, 3, 5][l('saw')], winches: [0, 1, 1, 2, 2][l('winch')], winchForce: WINCH[l('winch')],
    balls: [0, 1, 1, 2, 2][l('ball')], ballMass: [0, 14, 20, 26, 34][l('ball')], ballPower: Math.round(powerAt(l('power')) * ballAt(l('ball'))), mats: matsAt(l('mats')),
  };
}
// The toolbox a player is expected to have when they reach site i (levels meant for earlier sites).
export function levelsAt(i) { const up = {}; for (const u of UPGRADES) up[u.id] = u.at.filter((a) => a <= i).length; return up; }
export const gearAt = (i) => gearFor(levelsAt(i));

export const DISTRICTS = ['Back Gardens', 'High Street', 'Harbour', 'Old Town', 'Suburbs', 'Industry', 'Downtown', 'Skyline'];
