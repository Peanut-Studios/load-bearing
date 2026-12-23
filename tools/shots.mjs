// Screens of the page to look at: node tools/shots.mjs [out folder]
import { createRequire } from 'node:module'; import { createServer } from 'node:http'; import { readFile } from 'node:fs/promises'; import { extname, join } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright'), out = process.argv[2] || 'build/screens';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.png': 'image/png', '.json': 'application/json' };
const srv = createServer(async (q, r) => { try { const p = decodeURIComponent(q.url.split('?')[0]); const b = await readFile(join('game', p === '/' ? 'index.html' : p)); r.setHeader('content-type', T[extname(p)] || 'text/html'); r.end(b); } catch { r.statusCode = 404; r.end(); } }).listen(0);
const br = await chromium.launch(), pg = await br.newPage({ viewport: { width: 1280, height: 720 } });
pg.setDefaultTimeout(6000);
pg.on('pageerror', (e) => console.log('ERROR', e.message, e.stack?.split('\n')[1])); pg.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
await pg.goto(`http://localhost:${srv.address().port}/?manual&fresh`); await pg.waitForSelector('body[data-ready]', { timeout: 20000 });
const shot = async (n) => { await pg.evaluate(() => __pw.advance(0.02)); await pg.screenshot({ path: `${out}/${n}.png` }); };
await shot('title'); await pg.click('[data-act=start]'); await shot('shed');
const at = async (x, y) => pg.evaluate(([x, y]) => __pw.page(x, y), [x, y]);
let p = await pg.evaluate(() => { const j = __pw.app.job, b = j.w.bodies.find((b) => b.kind === 'col'); return __pw.page(b.x, b.y); }); console.log(p); await pg.mouse.move(p.x, p.y); await shot('shed-hover'); await pg.mouse.click(p.x, p.y); await shot('shed-charge');
await pg.click('[data-act=push]'); await pg.evaluate(() => __pw.advance(0.5)); await shot('shed-fall'); await pg.evaluate(() => __pw.advance(12)); await shot('shed-bill');
await pg.evaluate(() => { const g = __pw.app.game, S = __pw.app.game; g.money = 54321; for (const id of ['shed']) ; }); await pg.click('#modalCard [data-act=office]'); await pg.waitForTimeout(1500); await shot('office');
await pg.click('#office [data-act=settings]'); await shot('settings');
await br.close(); srv.close();
