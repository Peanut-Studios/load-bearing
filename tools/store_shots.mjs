// Takes the five store page pictures (1920x1080) into itch/screenshots: node tools/store_shots.mjs
// Run it after a change that shows, then replace the pictures on the itch.io page (they do not upload by themselves).
import { createRequire } from 'node:module'; import { readFileSync, mkdirSync } from 'node:fs'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), out = 'itch/screenshots', plans = JSON.parse(readFileSync('tests/solutions.json', 'utf8'));
mkdirSync(out, { recursive: true });
const srv = await serve('game'), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 }); pg.setDefaultTimeout(8000);
pg.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
await pg.goto(`http://127.0.0.1:${srv.address().port}/?manual&fresh`); await pg.waitForSelector('body[data-ready]');
const run = (f, a) => pg.evaluate(f, a);
const shot = async (name) => { await run(() => __pw.advance(0.02)); await pg.waitForTimeout(700); await pg.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 93 }); console.log(name); };
// A firm that has done every site before this one, with the tools and the stamps of a good player.
const firm = (id, money) => run(async ([id, money]) => {
  const { SITES } = await import('./js/sites/index.js'), { UPGRADES } = await import('./js/data.js'), { Game } = await import('./js/logic.js'), g = (__pw.app.game = new Game()), i = SITES.findIndex((s) => s.id === id);
  for (const s of SITES.slice(0, i)) g.sites[s.id] = { done: true, best: 90 + (s.index * 7) % 11, flat: true, safe: s.index % 4 !== 2, thrift: s.index % 3 !== 1 };
  for (const u of UPGRADES) g.up[u.id] = u.at.filter((a) => a <= i).length;
  g.odd = []; g.deal(); g.money = money; g.stats.jobs = i + 9; g.stats.snaps = i * 61; g.seen = { point: 1, fuse: 1, joint: 1 }; for (const u of UPGRADES) g.seen['up-' + u.id] = 1; __pw.openSite(id);
}, [id, money]);
const at = (p) => run(([x, y]) => __pw.page(x, y), [p.x, p.y]);
const plan = async (id) => { for (const p of plans[id].best[0]) { if (await run((t) => __pw.app.tool !== t, p.type)) await pg.click(`[data-tool=${p.type}]`); const c = await at(p); await pg.mouse.click(c.x, c.y); for (let i = 0; i < (p.delay || 0) * 4; i++) await pg.click('#pop [data-v="0.25"]'); } };

await pg.click('[data-act=start]'); await shot('4-first-job');
await firm('car-park', 50200); await plan('car-park'); await shot('2-plan');
await pg.click('[data-act=push]'); await run(() => __pw.advance(1.8)); await shot('1-falling');
await firm('museum', 1.24e6); await pg.click('[data-act=tape]');
const tie = await run(() => { const b = __pw.app.job.w.bodies.filter((q) => q.im && q.group === 'main' && q.pull > q.load).sort((a, c) => c.pull - a.pull)[0]; return { x: b.x, y: b.y }; }), c = await at(tie); await pg.mouse.move(c.x, c.y); await shot('3-load-tape');
await pg.click('[data-act=tape]'); await firm('windmill', 36400); await pg.click('[data-act=office]'); await pg.mouse.move(5, 5); await shot('5-office');
await br.close(); srv.close();
