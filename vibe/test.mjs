// Plays the packed game the way the store runs it: in a sandboxed frame without storage or network, against a stand-in SDK.
// node vibe/build.mjs && node vibe/test.mjs     Pictures go to build/vibe-screens. The parts run side by side.
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { Game } from '../game/js/logic.js'; import { UPGRADES } from '../game/js/data.js'; import { SITES } from '../game/js/sites/index.js'; import { ACHIEVEMENTS, earned } from './achievements.js';
const { chromium } = createRequire(import.meta.url)('playwright'), root = path.resolve('build/vibe'), read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const plans = read('tests/solutions.json'), odd = read('tests/odd_solutions.json'), manifest = read('build/vibe/manifest.json'); fs.mkdirSync('build/vibe-screens', { recursive: true });
let bad = 0; const check = (name, v, more = '') => { console.log(`${v ? 'ok  ' : 'FAIL'} ${name}${more ? ` (${more})` : ''}`); if (!v) bad++; };

// ---------------------------------------------------------------- the package
const files = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(root, path.join(f.parentPath, f.name))), html = fs.readFileSync('build/vibe/index.html', 'utf8');
check('the manifest has what the store asks for', manifest.name && /^\d+\.\d+\.\d+$/.test(manifest.version) && manifest.sdk === '1' && files.includes(manifest.entry));
check('achievement ids, names and texts fit', manifest.achievements.length >= 5 && new Set(manifest.achievements.map((a) => a.id)).size === manifest.achievements.length && manifest.achievements.every((a) => /^[a-z0-9_]{1,40}$/.test(a.id) && a.name.length <= 60 && a.description.length <= 140));
check('only classic scripts, the SDK first', !/type="module"/.test(html) && html.indexOf('/sdk/v1/platform-sdk.js') < html.indexOf('game.js') && html.includes('/sdk/v1/platform-sdk.js'));
check('nothing points outside the package', !/https?:\/\/(?!www\.w3\.org)/.test(html + files.filter((f) => /\.(js|css)$/.test(f)).map((f) => fs.readFileSync(path.join(root, f), 'utf8')).join('')));

// ---------------------------------------------------------------- the store
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.ttf': 'font/ttf', '.json': 'application/json', '.txt': 'text/plain' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self'; worker-src 'self' blob:";
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://x'), p = u.pathname;
  if (p === '/store') { r.setHeader('content-type', 'text/html'); r.end(`<body style="margin:0"><iframe allow="autoplay" sandbox="allow-scripts allow-pointer-lock" src="/index.html${u.search}" style="position:fixed;inset:0;width:100%;height:100%;border:0"></iframe>`); return; }
  const f = p === '/sdk/v1/platform-sdk.js' ? 'vibe/sdk_stub.js' : path.join(root, p); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  if (!/fonts/.test(p) || !srv.noFonts) r.setHeader('access-control-allow-origin', '*'); r.setHeader('content-type', TYPES[path.extname(f)] || 'application/octet-stream'); r.setHeader('content-security-policy', CSP); r.end(fs.readFileSync(f));
});
await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${srv.address().port}/store`, br = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

// One player's account. mode: 'ok', 'silent' (the store is broken) or 'none' (no SDK at all).
async function player({ query = '?manual', size = { width: 1280, height: 720 }, touch = false, account = { data: {}, got: [], log: [] }, mode = 'ok' } = {}) {
  const ctx = await br.newContext({ viewport: size, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), pg = await ctx.newPage(), errors = []; pg.setDefaultTimeout(8000); const me = { pg, ctx, account, errors, mode };
  pg.on('pageerror', (e) => errors.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error' && !/Clipboard API/.test(m.text())) errors.push(m.text()); }); pg.on('request', (q) => { if (!q.url().startsWith(url.slice(0, -6)) && !/^(data|blob):/.test(q.url())) errors.push('outside: ' + q.url()); });
  if (mode === 'none') await ctx.route('**/platform-sdk.js', (r) => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await pg.exposeFunction('storeSide', (m) => {
    account.log.push(m.type); if (me.mode === 'silent') return { error: 'save_failed' }; const okKey = /^[A-Za-z0-9_.-]{1,64}$/.test(m.key || '');
    if (m.type === 'save') { if (!okKey) return { error: 'invalid_key' }; const s = JSON.stringify(m.value); if (s === undefined) return { error: 'invalid_value' }; if (s.length > 256 * 1024) return { error: 'too_large' }; account.data[m.key] = s; account.biggest = Math.max(account.biggest || 0, s.length); return { value: { revision: 1, savedAt: Date.now() } }; }
    if (m.type === 'load') return { value: account.data[m.key] ? JSON.parse(account.data[m.key]) : null }; if (m.type === 'remove') { delete account.data[m.key]; return { value: true }; }
    if (m.type === 'unlock') { if (!manifest.achievements.some((a) => a.id === m.key)) return { error: 'unlock_failed' }; const fresh = !account.got.includes(m.key); if (fresh) account.got.push(m.key); return { value: { id: m.key, newlyUnlocked: fresh } }; }
    if (m.type === 'ready') return { value: { gameId: 'x', gameTitle: manifest.name, version: manifest.version, mode: 'full', locale: 'en', sdk: '1' } }; if (m.type === 'exited') { account.exited = true; return null; } return { value: true };
  });
  await pg.addInitScript(() => { if (window === top) addEventListener('message', async (ev) => { const a = await window.storeSide(ev.data); if (a) ev.source.postMessage({ id: ev.data.id, ...a }, '*'); }); });
  me.open = async (ready = true) => { await pg.goto(url + query); me.f = pg.frames().find((f) => f.url().includes('index.html')); if (ready) await me.f.waitForSelector('body[data-ready]'); return me; };
  me.st = (fn, a) => me.f.evaluate(fn, a); me.click = (s) => me.f.click(s); me.fire = (fire) => pg.evaluate((fire) => document.querySelector('iframe').contentWindow.postMessage({ fire }, '*'), fire);
  me.shot = async (name) => { if (/manual/.test(query)) await me.st(() => window.__pw?.advance(0.02)); await pg.waitForTimeout(900); await pg.screenshot({ path: `build/vibe-screens/${name}.png` }); };
  me.fall = async () => { await me.click('[data-act=push]'); for (let i = 0; i < 40 && await me.st(() => __pw.app.job.state === 'run'); i++) await me.st(() => __pw.advance(1)); };
  // Through the mouse, like a person. A spot that a click cannot reach (under another pin or a card) is set by the rules and counted.
  me.place = async (p) => {
    if (await me.st((t) => __pw.app.tool !== t, p.type)) await me.click(`[data-tool=${p.type}]`); const n = await me.st(() => __pw.app.job.plan.length), c = await me.st(([x, y]) => __pw.page(x, y), [p.x, p.y]); await pg.mouse.click(c.x, c.y); me.hands = (me.hands || 0) + 1;
    if (await me.st(() => __pw.app.job.plan.length) === n) { me.byRule = (me.byRule || 0) + 1; await me.st((p) => { __pw.app.job.place(p.type, p); __pw.ui.tray(__pw.app); }, p); return; }
    const want = await me.st((p) => { const it = __pw.app.job.plan.at(-1), fuse = __pw.app.job.gear.fuse; return { more: it.type === 'charge' && fuse ? Math.round((Math.min(p.delay || 0, fuse) - it.delay) * 4) : 0, flip: (it.type === 'winch' || it.type === 'ball') && p.side && it.side !== p.side }; }, p);
    for (let i = 0; i < want.more; i++) await me.click('#pop [data-v="0.25"]'); if (want.flip) await me.click('#pop [data-act=flip]');
  };
  return me;
}

// ---------------------------------------------------------------- the whole firm, by hand
async function career() {
  const a = await player(); await a.open(); await a.shot('1-title');
  check('the frame really has no storage of its own', await a.st(() => { try { localStorage.setItem('a', 1); return false; } catch { return true; } }));
  check('the fonts of the package are used', await a.st(() => [...document.fonts].filter((f) => f.status === 'loaded').length >= 3));
  // Every site in order with its proven plan, five odd jobs, and the tools a player has by then, all bought by clicking.
  // The test is about the package, not the pay: when the money for a tool is short, it is lent (counted below).
  let jobs = 0, again = 0, lent = 0; const failed = [], office = async () => { if (await a.st(() => __pw.app.view) !== 'office') await a.click(await a.st(() => __pw.ui.modalOpen()) ? '#modalCard [data-act=office]' : '#side [data-act=office]'); };
  const attempt = async (id, plan) => {
    if (await a.st((id) => __pw.app.view !== 'site' || __pw.app.site?.id !== id || __pw.app.job.pushes > 0 || __pw.app.job.plan.length > 0 || __pw.ui.modalOpen(), id)) await a.st((id) => __pw.openSite(id), id);
    for (const push of plan) { for (const p of push) await a.place(p); await a.fall(); if (await a.st(() => __pw.ui.modalOpen())) break; }
    if (!await a.st(() => __pw.ui.modalOpen()) && await a.st(() => __pw.app.job.passed)) await a.click('[data-act=push]'); // GET PAID
    jobs++; return a.st(() => !!__pw.app.bill);
  };
  await a.click('[data-act=start]');
  for (const site of SITES) {
    for (const u of UPGRADES) if (u.group === 'tools' || u.id === 'crew' || u.id === 'gold') while (await a.st((id) => __pw.app.game.level(id), u.id) < u.at.filter((x) => x <= site.index).length) { await office(); if (await a.st((id) => { const g = __pw.app.game; if (g.canBuy(id)) return false; g.money = Math.max(g.money, g.cost(id)); __pw.ui.shop(__pw.app); return true; }, u.id)) lent++; await a.click(`[data-buy=${u.id}]`); }
    if (!await attempt(site.id, plans[site.id].best)) { again++; if (!await attempt(site.id, plans[site.id].pass)) failed.push(site.id); }
    if (site.index === 11) await a.shot('2-later'); if (site.index < 5) { const id = await a.st(() => __pw.app.game.odd[0]); await attempt('odd-' + id, odd[id]); }
  }
  const ended = await a.st(() => __pw.app.game.ended);
  await a.shot('3-the-end'); await a.st(() => __pw.save()); const s = JSON.parse(a.account.data.save || 'null');
  check('the whole firm can be played to its end', ended && s?.ended && SITES.every((q) => s.sites[q.id]?.done), `${jobs} jobs, ${again} needed a second plan, ${a.hands} things placed by mouse, ${a.byRule || 0} of them set by the rules, money lent ${lent} times${failed.length ? ', not down: ' + failed : ''}`);
  check('the save stays far under 256 KB', a.account.biggest < 64 * 1024, `${(a.account.biggest / 1024).toFixed(1)} KB`);
  await a.pg.waitForTimeout(300); const should = earned(s); check('every achievement that was earned is unlocked, and no other', should.length >= 9 && [...a.account.got].sort().join() === [...should].sort().join(), `${should.length} of ${ACHIEVEMENTS.length}: ${should.join(', ')}`);
  check('no script errors in the whole firm', !a.errors.length, a.errors.slice(0, 3).join(' | ')); await a.ctx.close();
  const b = await player({ account: a.account }); await b.open(); check('the firm is still there the next time', await b.st(() => __pw.app.game.doneCount) === 40 && await b.st(() => __pw.app.game.money) > 0);
  await b.click('[data-act=start]'); await b.click('#office [data-act=settings]'); check('the settings say where the save is', /Game saved: (yes, in your Vibe Games account|not yet)/.test(await b.st(() => document.querySelector('#modalCard').textContent)));
  const code = await b.st(async () => { document.querySelector('[data-act=export]').click(); await new Promise((r) => setTimeout(r, 400)); return document.querySelector('#code').value; }); check('the save code works without a clipboard', /^LB[01]\./.test(code)); await b.shot('4-settings');
  await b.click('[data-act=wipe]'); await b.click('[data-act=wipe]'); await b.pg.waitForTimeout(400); check('starting over clears the account', !Object.keys(JSON.parse(b.account.data.save).sites).length);
  await b.click('[data-act=start]'); await b.st(() => { __pw.ui.settings(__pw.app); }); await b.f.fill('#code', code); await b.click('[data-act=import]'); await b.pg.waitForTimeout(400); check('and the code brings it back', Object.keys(JSON.parse(b.account.data.save).sites).length === 40);
  check('no script errors after coming back', !b.errors.length, b.errors.slice(0, 3).join(' | ')); await b.ctx.close();
}

// ---------------------------------------------------------------- the real clock: sound, pause, leaving
async function live() {
  const a = await player({ query: '' }); await a.open(); await a.click('[data-act=start]'); for (const p of plans.shed.best[0]) await a.place(p);
  await a.click('[data-act=push]'); await a.pg.waitForTimeout(500); const run = await a.st(() => __pw.app.job.state); await a.fire('pause'); await a.pg.waitForTimeout(150);
  const t0 = await a.st(() => __pw.app.job.w.time); await a.pg.waitForTimeout(700); const t1 = await a.st(() => __pw.app.job.w.time); check('the store overlay stops the fall in the air', run === 'run' && t0 === t1);
  check('and the sound', await a.st(() => __pw.app.sound.ctx.state) === 'suspended'); await a.pg.keyboard.press('t'); await a.pg.waitForTimeout(100); check('a key does not wake it', await a.st(() => __pw.app.sound.ctx.state) === 'suspended');
  await a.fire('resume'); await a.f.waitForFunction(() => __pw.app.game.isDone('shed'), null, { timeout: 25000 }); check('closing it lets the fall go on', true);
  await a.pg.waitForTimeout(300); check('the sound is back', await a.st(() => __pw.app.sound.ctx.state) === 'running');
  await a.f.waitForFunction(() => __pw.app.sound.stats().left === 0, null, { timeout: 60000 }); const s = await a.st(() => ({ ...__pw.app.sound.stats(), tune: !!__pw.app.sound.tune })); check('every sound is made and the music plays', s.buffers > 60 && s.tune, `${s.buffers} buffers in ${(s.renderMs / 1000).toFixed(1)} s`);
  delete a.account.data.save; await a.fire('exit'); await a.pg.waitForTimeout(400); check('leaving saves first', !!a.account.data.save && a.account.exited);
  const frames = await a.st(() => new Promise((r) => { const raf = window.requestAnimationFrame; let c = 0; window.requestAnimationFrame = (f) => raf((t) => { c++; f(t); }); setTimeout(() => { window.requestAnimationFrame = raf; r(c); }, 1000); })); check('nothing is drawn while nothing moves', frames < 3, `${frames} frames`);
  check('no script errors on the real clock', !a.errors.length, a.errors.slice(0, 3).join(' | ')); await a.ctx.close();
}

// ---------------------------------------------------------------- when things go wrong
async function trouble() {
  const g = new Game(); g.sites.shed = { done: true, best: 99, flat: true, safe: true, thrift: true }; g.money = 777; const old = JSON.stringify({ ...g.toJSON(), savedAt: Date.now() - 1000 }), account = { data: { save: old }, got: [], log: [] };
  const a = await player({ account, mode: 'silent' }); await a.open(false); await a.f.waitForSelector('#noSave'); await a.shot('5-no-answer'); check('no answer about the save: the game waits and touches nothing', account.data.save === old && !account.log.includes('save'));
  a.mode = 'ok'; await a.click('[data-again="1"]'); await a.f.waitForSelector('body[data-ready]'); check('trying again finds the save', await a.st(() => __pw.app.game.money) === 777); await a.pg.waitForTimeout(200); check('an old save gets the achievements it earned', account.got.includes('first_site') && account.got.includes('all_three'));
  a.mode = 'silent'; await a.st(() => __pw.save()); check('a save that fails is told', await a.st(() => __pw.app.saveText()) === 'not right now, trying again soon'); a.mode = 'ok'; await a.st(() => __pw.save()); check('and the next one goes through', await a.st(() => __pw.app.saveText()) === 'yes, in your Vibe Games account'); await a.ctx.close();
  const b = await player({ account: { data: { save: old }, got: [], log: [] }, mode: 'silent' }); await b.open(false); await b.f.waitForSelector('#noSave'); await b.click('[data-again=""]'); await b.f.waitForSelector('body[data-ready]'); b.mode = 'ok'; await b.st(() => __pw.save()); check('playing without saving never writes over the old save', b.account.data.save === old); await b.ctx.close();
  const c = await player({ mode: 'none' }); await c.open(); check('without the SDK the game still starts', await c.st(() => __pw.app.view) === 'title' && !c.errors.length, c.errors[0]); await c.ctx.close();
  srv.noFonts = true; const d = await player(); await d.open(); check('without its fonts the game still starts', await d.st(() => __pw.app.view) === 'title'); srv.noFonts = false; await d.ctx.close();
}

// ---------------------------------------------------------------- phones
async function phones() {
  for (const [name, size] of [['landscape', { width: 844, height: 390 }], ['portrait', { width: 390, height: 844 }]]) {
    const a = await player({ size, touch: true }); await a.open(); await a.f.tap('[data-act=start]'); await a.shot(`6-${name}`);
    for (const p of plans.shed.best[0]) { const c = await a.st(([x, y]) => __pw.page(x, y), [p.x, p.y]); await a.pg.touchscreen.tap(c.x, c.y); }
    const n = await a.st(() => __pw.app.job.plan.length); await a.f.tap('[data-act=push]'); for (let i = 0; i < 20 && await a.st(() => __pw.app.job.state === 'run'); i++) await a.st(() => __pw.advance(1)); await a.shot(`7-${name}-bill`);
    check(`phone, ${name}: the first job works by touch`, n === plans.shed.best[0].length && await a.st(() => __pw.app.game.isDone('shed')) && !a.errors.length, a.errors[0]); await a.f.tap('#modalCard [data-act=office]'); await a.shot(`8-${name}-office`); await a.ctx.close();
  }
}
const part = (name, f) => f().catch((e) => check(`${name} ran to its end`, false, e.message.split('\n').slice(0, 4).join(' / ')));
const only = process.argv[2], parts = { career, live, trouble, phones }; await Promise.all(Object.entries(parts).filter(([k]) => !only || k === only).map(([k, f]) => part(k, f)));
await br.close(); srv.close(); console.log(bad ? `${bad} FAILED` : 'vibe test passed'); process.exit(bad ? 1 : 0);
