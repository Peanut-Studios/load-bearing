// A real browser: clicks through the first sites, a failure, the workshop, a late site with every tool, a replay and a
// reload, with no script errors. Screenshots go to build/screens. Usage: node tests/smoke.mjs [folder]
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { serve } from '../tools/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const plans = JSON.parse(fs.readFileSync(new URL('solutions.json', import.meta.url), 'utf8')), srv = await serve(process.argv[2] || 'game'), url = `http://127.0.0.1:${srv.address().port}/`;
fs.mkdirSync('build/screens', { recursive: true });
const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 720 } }), errors = []; pg.setDefaultTimeout(10000);
pg.on('pageerror', (e) => errors.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); pg.on('requestfailed', (r) => errors.push('failed ' + r.url()));
let n = 0; const check = (name, v) => { console.log(`${v ? 'ok  ' : 'FAIL'} ${name}`); if (!v) { n++; } };
const st = (f, a) => pg.evaluate(f, a), shot = async (name) => { await st(() => __pw.advance(0.02)); await pg.waitForTimeout(350); await pg.screenshot({ path: `build/screens/${name}.png` }); };
const open = async (q) => { await pg.goto(url + q); await pg.waitForSelector('body[data-ready]'); };
const view = () => st(() => document.body.dataset.view), at = (p) => st(([x, y]) => __pw.page(x, y), [p.x, p.y]);
const tool = async (t) => { await pg.click(`[data-tool=${t}]`); };
async function place(p) { // through the mouse, like a person
  const names = { charge: 'charge', cut: 'cut', winch: 'winch', ball: 'ball' }; if (await st((t) => __pw.app.tool !== t, names[p.type])) await tool(names[p.type]);
  const c = await at(p); await pg.mouse.move(c.x, c.y); await pg.mouse.down(); await pg.mouse.up(); const before = await st(() => __pw.app.sel?.delay);
  if (p.type === 'charge' && p.delay && before !== undefined) for (let i = 0; i < p.delay * 4; i++) await pg.click('#pop [data-v="0.25"]');
}
const fall = async () => { await pg.click('[data-act=push]'); for (let i = 0; i < 20 && await st(() => __pw.app.job.state === 'run'); i++) await st(() => __pw.advance(1)); };

await open('?manual&fresh'); check('title screen', await view() === 'title'); await shot('1-title');
await pg.click('[data-act=start]'); check('a new firm starts at the shed', await st(() => __pw.app.site.id) === 'shed'); await shot('2-shed');
check('the bottom right corner is free for the fullscreen icon of itch.io', await st(() => !document.elementFromPoint(innerWidth - 24, innerHeight - 24)?.closest('button')) && await st(() => document.querySelector('#plunger').getBoundingClientRect().right <= innerWidth - 50));
{ // a panel is refused, a charge can be taken back
  const w = await st(() => { const b = __pw.app.job.w.bodies.find((q) => q.kind === 'wall'); return __pw.page(b.x, b.y); }); await pg.mouse.click(w.x, w.y); check('a panel takes no charge', await st(() => __pw.app.job.plan.length) === 0);
  await place(plans.shed.best[0][0]); check('a click places a charge', await st(() => __pw.app.job.plan.length) === 1); const c = await at(plans.shed.best[0][0]); await pg.mouse.click(c.x, c.y, { button: 'right' }); check('a right click takes it back', await st(() => __pw.app.job.plan.length) === 0);
}
for (const id of ['shed', 'carport', 'treehouse']) {
  if (await st(() => __pw.app.site.id) !== id) await pg.click(`[data-site=${id}]:visible`);
  for (const p of plans[id].pass[0]) await place(p); await fall();
  if (await st(() => !__pw.ui.modalOpen())) await pg.click('[data-act=push]'); // GET PAID
  check(`${id} is flattened and paid`, await st((i) => __pw.app.game.isDone(i), id)); if (id === 'shed') await shot('3-bill');
}
await pg.click('#modalCard [data-act=replay]'); check('watch again runs the same fall', await st(() => !!__pw.app.replay)); const m0 = await st(() => __pw.app.game.money); for (let i = 0; i < 20 && await st(() => __pw.app.job.state === 'run'); i++) await st(() => __pw.advance(1)); check('a replay pays nothing', await st(() => __pw.app.game.money) === m0 && await st(() => __pw.ui.modalOpen()));
await pg.click('#modalCard [data-act=office]'); check('the office opens', await view() === 'office'); const buy = await st(() => document.querySelectorAll('[data-buy]:not(:disabled)').length); check('there is something to buy', buy > 0);
const lv = await st(() => Object.keys(__pw.app.game.up).length); await pg.click('[data-buy]:not(:disabled)'); check('a click buys it', await st(() => Object.values(__pw.app.game.up).reduce((a, b) => a + b, 0)) > lv); await pg.waitForFunction(() => __pw.app.view === 'office'); await pg.waitForTimeout(900); await shot('4-office');
const saved = await st(async () => { await __pw.save(); return __pw.app.game.money; });
await open('?manual'); check('the save comes back', Math.abs(await st(() => __pw.app.game.money) - saved) < 1 && await st(() => __pw.app.game.doneCount) === 3);
await pg.click('[data-act=start]'); check('and leads to the office', await view() === 'office'); await pg.click('.odds [data-site]'); check('an odd job opens', await st(() => !!__pw.app.site.odd));
{ // a failure: a single push on something that does not matter, until the tools are gone
  await st(() => { const j = __pw.app.job, b = j.w.bodies.filter((q) => q.kind !== 'wall' && q.im && q.group === 'main').sort((a, c) => a.load - c.load)[0]; for (let i = j.left.charges; i > 0; i--) j.place('charge', { x: b.x, y: b.y, body: b }); __pw.ui.tray(__pw.app); }); await fall(); check('a job ends with a card', await st(() => __pw.ui.modalOpen()) || await st(() => __pw.app.job.passed)); await shot('5-after');
}
// A late site with the whole toolbox.
await st(async (id) => { const { SITES } = await import('./js/sites/index.js'), { UPGRADES } = await import('./js/data.js'), g = __pw.app.game, i = SITES.findIndex((s) => s.id === id); g.money = 5e4; for (const s of SITES.slice(0, i)) g.sites[s.id] = { done: true, best: 95, flat: true, safe: true, thrift: false }; for (const u of UPGRADES) g.up[u.id] = u.at.filter((a) => a <= i).length; __pw.openSite(id); }, 'car-park');
await pg.click('[data-act=tape]'); await shot('6-load-tape'); await pg.click('[data-act=tape]'); for (const p of plans['car-park'].best[0]) await place(p); check('all the tools go on by hand', await st(() => __pw.app.job.plan.length) === plans['car-park'].best[0].length); await shot('7-plan');
await pg.click('[data-act=push]'); await st(() => __pw.advance(1.8)); await shot('8-fall'); for (let i = 0; i < 20 && await st(() => __pw.app.job.state === 'run'); i++) await st(() => __pw.advance(1)); if (await st(() => !__pw.ui.modalOpen())) await pg.click('[data-act=push]'); check('the car park comes down', await st(() => __pw.app.game.isDone('car-park')));
await pg.keyboard.press('Escape'); await pg.click('#modalCard [data-act=office]'); await pg.click('#office [data-act=settings]'); await shot('9-settings'); check('the settings show the save', /Game saved: yes/.test(await pg.textContent('#modalCard'))); await pg.click('#modalCard [data-act=close]');
// The real clock: the loop runs during a fall and stops after it.
await open(''); await pg.click('[data-act=start]'); await pg.click('[data-site]:visible'); await pg.waitForTimeout(1500);
const frames = await st(() => new Promise((r) => { const raf = window.requestAnimationFrame; let c = 0; window.requestAnimationFrame = (f) => raf((t) => { c++; f(t); }); setTimeout(() => { window.requestAnimationFrame = raf; r(c); }, 1000); })); check(`nothing is drawn while nothing moves (${frames} frames in a second)`, frames < 3);
check('no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''), errors.length === 0);
await br.close(); srv.close(); console.log(n ? `${n} FAILED` : 'smoke test passed'); process.exit(n ? 1 : 0);
