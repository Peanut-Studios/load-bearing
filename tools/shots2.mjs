// A site late in the game with every tool on the table: node tools/shots2.mjs <site id> [out]
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs'; import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), id = process.argv[2] || 'clock-tower', out = process.argv[3] || 'build/screens';
const plans = JSON.parse(readFileSync('tests/solutions.json', 'utf8')), srv = await serve('game'), br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 720 } }); pg.setDefaultTimeout(8000);
pg.on('pageerror', (e) => console.log('ERROR', e.message, e.stack?.split('\n')[1]));
await pg.goto(`http://127.0.0.1:${srv.address().port}/?manual&fresh`); await pg.waitForSelector('body[data-ready]');
const shot = async (n) => { await pg.evaluate(() => __pw.advance(0.02)); await pg.waitForTimeout(450); await pg.screenshot({ path: `${out}/${id}-${n}.png` }); };
await pg.evaluate(async (id) => { const { SITES } = await import('./js/sites/index.js'), { UPGRADES } = await import('./js/data.js'), g = __pw.app.game, i = SITES.findIndex((s) => s.id === id);
  g.money = 123456; for (const s of SITES.slice(0, i)) g.sites[s.id] = { done: true, best: 90 + s.index % 10, flat: s.index % 2, safe: true, thrift: s.index % 3 === 0 };
  for (const u of UPGRADES) g.up[u.id] = u.at.filter((a) => a <= i).length; __pw.openSite(id); }, id);
await pg.evaluate(() => { __pw.app.tape = true; }); await shot('tape'); await pg.evaluate(() => { __pw.app.tape = false; });
await pg.evaluate((p) => { for (const q of p[0]) __pw.app.job.place(q.type, q); __pw.app.sel = __pw.app.job.plan[0]; const it = __pw.app.sel; __pw.ui.pop(__pw.app, __pw.page(it.x, it.y)); __pw.ui.tray(__pw.app); }, plans[id].best); await shot('plan');
await pg.evaluate(() => { __pw.push(); __pw.advance(2.2); }); await shot('fall'); await pg.evaluate(() => __pw.advance(18)); await pg.waitForTimeout(800); await shot('bill');
await pg.click('[data-act=office]:visible'); await pg.waitForTimeout(1500); await shot('office');
await br.close(); srv.close();
