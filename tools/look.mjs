// Pictures of the real scene, to judge the drawing by eye.
// Usage: node tools/look.mjs <id,id,...> [t=plan,0.3,1,2,end] [plan=pass|best|none|'[["charge",x,y,delay],...]'] [tape] [hover=x,y] [sel=0]
//        [ghost=charge,x,y,side] [size=1280x720] [insets=l,t,r,b] [sheet=3] [gear=8] [dpr=1] [time] [full]
//        node tools/look.mjs thumbs [id,id,...]
// t: "plan" is before the push, a number is seconds after it, "end" when it lies still. Test buildings: office, tower.
// Writes build/look/<id>-<t>.jpg, or one build/look/<id>-sheet.jpg with sheet=<columns>.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [ids, ...rest] = process.argv.slice(2), o = Object.fromEntries(rest.map((a) => { const i = a.indexOf('='); return i < 0 ? [a, true] : [a.slice(0, i), a.slice(i + 1)]; }));
const [w, h] = (o.size || '1280x720').split('x').map(Number), times = (o.t || 'plan').split(','), saved = JSON.parse(fs.readFileSync('tests/solutions.json', 'utf8'));
const server = await serve('.'), browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: Math.max(w, 1280), height: Math.max(h, 720) }, deviceScaleFactor: +(o.dpr || 1) });
page.on('console', (m) => { if (!/favicon|404/.test(m.text())) console.log('page:', m.text()); }); page.on('pageerror', (e) => { console.log('ERROR', e.stack); process.exitCode = 1; });
await page.goto(`http://127.0.0.1:${server.address().port}/tools/look.html`); await page.waitForSelector('body[data-ready="1"]', { timeout: 20000 }).catch(() => console.log('not ready'));
fs.mkdirSync('build/look', { recursive: true });
if (ids === 'thumbs') {
  const list = o.ids ? o.ids.split(',') : await page.evaluate(() => window.look.SITES.map((s) => s.id)); await page.setViewportSize({ width: 1400, height: 1400 });
  const ms = await page.evaluate((l) => window.thumbs(l, 220, 150, l.map((_, i) => ({ done: i % 4 === 2, locked: i % 2 === 1 }))), list); console.log('ms', ms.join(' ')); await page.locator('#sheet').screenshot({ path: 'build/look/thumbs.jpg', type: 'jpeg', quality: 90 });
} else for (const id of ids.split(',')) {
  const kind = o.plan || 'pass', plan = kind === 'none' ? [] : kind[0] === '[' ? [JSON.parse(kind).map(([type, x, y, v]) => ({ type, x, y, delay: v || 0, side: v || 1 }))] : saved[id]?.[kind] || [];
  const info = await page.evaluate((a) => window.start(a), { id, plan, w, h, gear: o.gear === undefined ? undefined : +o.gear, insets: o.insets ? Object.fromEntries(o.insets.split(',').map((v, i) => [['left', 'top', 'right', 'bottom'][i], +v])) : null });
  if (!info) { console.log('no such site: ' + id); continue; } console.log(id, JSON.stringify(info));
  await page.evaluate(() => window.place(0)); let pushed = false, i = 0; const cols = +(o.sheet || 0);
  for (const t of times) {
    if (t !== 'plan') { if (!pushed) { await page.evaluate(() => window.push()); pushed = true; } await page.evaluate((s) => window.runTo(s), t === 'end' ? 12 : +t); }
    const opt = { tape: !!o.tape }; if (o.hover) { const [x, y] = o.hover.split(',').map(Number); opt.hover = { x, y }; } if (o.sel !== undefined) opt.selected = +o.sel; if (o.ghost) { const [type, x, y, side] = o.ghost.split(','); opt.ghost = { type, x: +x, y: +y, side: +(side || 1) }; opt.tool = type; }
    await page.evaluate((q) => window.paint(q), opt);
    if (o.time) console.log(t, JSON.stringify(await page.evaluate((q) => window.time(60, { tape: q }), !!o.tape)));
    if (cols) await page.evaluate((a) => window.sheet(...a), [i++, cols, Math.ceil(times.length / cols), Math.floor(1680 / cols)]);
    else await page.locator('#c').screenshot({ path: `build/look/${id}-${t}.jpg`, type: 'jpeg', quality: 90 });
  }
  if (cols) { const url = await page.evaluate(() => document.getElementById('sheet').toDataURL('image/jpeg', 0.88)); fs.writeFileSync(`build/look/${id}-sheet.jpg`, Buffer.from(url.split(',')[1], 'base64')); }
}
await browser.close(); server.close();
