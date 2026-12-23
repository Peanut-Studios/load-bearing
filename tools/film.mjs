// A contact sheet of one fall, to judge a building by eye.
// Usage: node tools/film.mjs <id> [pass|best|none|'[["charge",x,y,delay],["cut",x,y],["winch",x,y,side],["ball",x,y,side]]'] [gearIndex]
// Writes build/film/<id>.jpg: the standing building with the plan (red dots), then 14 frames of the fall and the end.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Job } from '../game/js/job.js';
import { SITE } from '../game/js/sites/index.js';
import { gearAt } from '../game/js/data.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const [id, planArg = 'pass', gearArg] = process.argv.slice(2), site = SITE[id];
if (!site) { console.log('no such site: ' + id); process.exit(1); }
const saved = (() => { try { return JSON.parse(fs.readFileSync('tests/solutions.json', 'utf8'))[id]; } catch { return null; } })();
const plan = planArg === 'none' ? [] : planArg[0] === '[' ? [JSON.parse(planArg).map(([type, x, y, v]) => ({ type, x, y, delay: v || 0, side: v || 1 }))] : saved?.[planArg] || [];
const j = new Job(site, gearAt(gearArg === undefined ? site.index : Number(gearArg)));
const snap = (t, m = []) => ({ t, m, j: j.w.joints.filter((q) => q.cable).map((q) => { const p = (b, x, y) => [b.x + b.c * x - b.s * y, b.y + b.s * x + b.c * y]; return [...p(q.a, q.lax, q.lay), ...p(q.b, q.lbx, q.lby)]; }), b: j.w.bodies.filter((b) => b.kind !== 'ground').sort((a, b) => (a.kind === 'wall' ? 0 : 1) - (b.kind === 'wall' ? 0 : 1)).map((b) => [b.x, b.y, b.c, b.s, b.hw, b.hh, b.mat, b.kind === 'wall' ? 1 : 0, b.r, b.group === 'thing' ? 1 : 0]) });
const worst = j.w.joints.reduce((a, q) => (q.use > a.use ? q : a), { use: 0 });
console.log(`${id}: ${j.w.bodies.length - 1} pieces, ${j.w.joints.length} joints, ${(j.box.r - j.box.l).toFixed(1)} wide, ${j.box.t.toFixed(1)} high, line ${j.line.toFixed(1)}; pieces drawn through each other: ${JSON.stringify(j.kit.overlaps || [])}`);
const loose = j.w.bodies.filter((b) => b.im && !b.joints.length); if (loose.length) console.log('NOT GLUED:', loose.map((b) => `${b.kind}(${b.x.toFixed(1)},${b.y.toFixed(1)})`).join(' '));
void worst;
const snaps = [snap('standing', plan.flatMap((p) => p.map((q) => [q.x, q.y])))];
const all = []; for (const push of plan) { for (const p of push) if (!j.place(p.type, p)) console.log('could not place', JSON.stringify(p)); j.push(); while (j.state === 'run') { j.step(); if (Math.round(j.w.time * 60) % 6 === 0) all.push(snap(j.w.time.toFixed(1) + ' s')); } }
const want = 14, end = Math.min(all.length, 50); for (let i = 0; i < want && all.length; i++) snaps.push(all[Math.min(all.length - 1, Math.round((i + 0.5) * end / want))]);
if (all.length) { snaps.push(snap('end')); const s = j.stamps(); console.log(`down ${(j.down * 100).toFixed(0)}%  ${s.flat ? 'FLAT ' : ''}${j.safe ? 'SAFE ' : 'neighbour hit '}${s.thrift ? 'THRIFT' : ''}  ${j.runTime.toFixed(1)} s, ${j.w.bodies.length} pieces at the end`); }
let l = j.box.l, r = j.box.r; for (const t of j.things) { l = Math.min(l, t.x - t.w / 2); r = Math.max(r, t.x + t.w / 2); }
const cols = plan.length ? 4 : 1, W = 1600 / cols, H = plan.length ? 250 : 1000, k = Math.min((W - 20) / (r - l + 3), (H - 40) / (j.box.t + 1.5));
fs.mkdirSync('build/film', { recursive: true });
const br = await chromium.launch(), page = await br.newPage({ viewport: { width: 1600, height: 1000 } });
await page.goto(pathToFileURL('tools/film.html').href);
await page.evaluate((a) => window.drawFilm(...a), [snaps, cols, W, H, k, j.line, (l + r) / 2]);
await page.screenshot({ path: `build/film/${id}.jpg`, type: 'jpeg', quality: 82 });
await br.close(); console.log(`build/film/${id}.jpg`);
