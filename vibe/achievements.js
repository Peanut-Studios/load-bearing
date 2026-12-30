// The achievements on Vibe Games. Pure: each one is read from a save (Game.toJSON()), so an old save gets what it has earned.
// Never rename or remove an id once it is published: players have them.
const sites = (s) => Object.values(s.sites || {}).filter((q) => q.done);
const stamps = (s) => sites(s).reduce((n, q) => n + !!q.flat + !!q.safe + !!q.thrift, 0);
const up = (s, id) => s.up?.[id] || 0;

export const ACHIEVEMENTS = [
  { id: 'first_site', name: 'Open for business', description: 'Get paid for your first site.', test: (s) => sites(s).length >= 1 },
  { id: 'all_three', name: 'By the book', description: 'Hold all three stamps on one site.', test: (s) => sites(s).some((q) => q.flat && q.safe && q.thrift) },
  { id: 'crew', name: 'On the payroll', description: 'Hire a salvage crew.', test: (s) => up(s, 'crew') >= 1 },
  { id: 'odd_jobs', name: 'Small stuff', description: 'Finish 5 odd jobs.', test: (s) => (s.oddDone || 0) >= 5 },
  { id: 'big_chain', name: 'One thing led to another', description: 'Snap 40 joints on one building.', test: (s) => (s.stats?.bestChain || 0) >= 40 },
  { id: 'neighbours', name: 'Still on speaking terms', description: 'Earn the Good neighbour stamp on 10 sites.', test: (s) => sites(s).filter((q) => q.safe).length >= 10 },
  { id: 'toolbox', name: 'Full toolbox', description: 'Own the razor saw, the winch and the wrecking ball.', test: (s) => ['saw', 'winch', 'ball'].every((id) => up(s, id) >= 1) },
  { id: 'halfway', name: 'Halfway down', description: 'Flatten 20 sites.', test: (s) => sites(s).length >= 20 },
  { id: 'million', name: 'Rubble pays', description: 'Earn a million dollars in total.', test: (s) => (s.earned || 0) >= 1e6 },
  { id: 'joints', name: 'A thousand snaps', description: 'Snap 1,000 joints.', test: (s) => (s.stats?.snaps || 0) >= 1000 },
  { id: 'stamps_60', name: 'Stamp collector', description: 'Collect 60 stamps.', test: (s) => stamps(s) >= 60 },
  { id: 'golden_plunger', name: 'Something nice to push', description: 'Buy the golden plunger.', test: (s) => up(s, 'gold') >= 1 },
  { id: 'head_office', name: 'The last job', description: 'Bring down your own head office.', test: (s) => !!s.ended },
  { id: 'stamps_120', name: 'Every last stamp', description: 'Collect all 120 stamps.', test: (s) => stamps(s) >= 120 },
];
export const earned = (save) => ACHIEVEMENTS.filter((a) => a.test(save || {})).map((a) => a.id);
