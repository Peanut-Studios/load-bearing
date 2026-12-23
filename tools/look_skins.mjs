// A sheet of every skin a site or a neighbour uses, at its real size. Usage: node tools/look_skins.mjs [scale] [part]
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { serve } from './serve.mjs';
import { SITES } from '../game/js/sites/index.js';
import { THINGS } from '../game/js/things.js';
import { Kit, World } from '../game/js/build.js';
const seen = new Map(), add = (k) => { for (const b of k.pieces) if (b.skin) { const n = b.skin, a = b.hw * b.hh; if (!seen.has(n) || seen.get(n)[5] < a) seen.set(n, [n, b.hw * 2, b.hh * 2, b.mat, b.r, a, b.kind]); } };
for (const t of Object.values(THINGS)) { const k = new Kit(new World(1)); t.make(k, 0); add(k); }
for (const s of SITES) { const k = new Kit(new World(1)); s.build(k); add(k); }
const { chromium } = createRequire(import.meta.url)('playwright'), server = await serve('.'), br = await chromium.launch(), page = await br.newPage({ viewport: { width: 1640, height: 1000 } }); page.on('pageerror', (e) => console.log('ERROR', e.stack));
await page.goto(`http://127.0.0.1:${server.address().port}/tools/look.html`); await page.waitForFunction(() => window.skins && document.body.dataset.ready);
const names = await page.evaluate(() => window.skinNames()), extra = process.argv[4] === 'all' ? names.filter((n) => ![...seen.keys()].some((s) => s.split(':')[0] === n)) : [];
const list = [...[...seen.values()].map(([n, w, h, m, r, , kind]) => [n, w, h, m, r, kind]), ...extra.map((n) => [n, /wheel|crown|leaves/.test(n) ? 2 : 3, /wheel|crown|leaves/.test(n) ? 2 : 2, 'balsa', /wheel|crown|leaves/.test(n) ? 1 : 0, 'block'])];
console.log(list.length, 'skins; not drawn:', list.map((l) => l[0]).filter((n) => !names.includes(n.split(':')[0])).join(' ') || 'none');
const part = +(process.argv[3] || 0), PER = 54; fs.mkdirSync('build/look', { recursive: true });
await page.evaluate(([l, k]) => window.skins(l, k), [list.slice(part * PER, part * PER + PER), +(process.argv[2] || 0)]); await page.locator('#sheet').screenshot({ path: `build/look/skins${part}.jpg`, type: 'jpeg', quality: 90 }); await br.close(); server.close();
