// Wires the rules, the scene, the sound and the page together. Nothing is drawn while nothing changes.
import { Game } from './logic.js';
import { Job, DT } from './job.js';
import { SITES } from './sites/index.js';
import { Scene } from './scene.js';
import { Sound } from './audio.js';
import { SaveStore, encodeSave, decodeSave } from './save.js';
import { money, clock, percent } from './format.js';
import * as ui from './ui.js';
import { dudText, dudAt, tooTough } from './tips.js';

const { $ } = ui, params = new URLSearchParams(location.search), MANUAL = params.has('manual');
const store = new SaveStore({ key: 'load-bearing.save.v1', db: 'load-bearing' });
const app = { view: 'title', game: new Game(), job: null, tool: 'charge', sel: null, hover: null, ghost: null, slow: false, shift: false, tape: false, replay: null, bill: null, opts: { sfx: 0.9, music: 0.5, quality: 'auto' }, sound: new Sound(), scene: null, saveText: () => ({ ok: 'yes', 'backup-only': 'yes', blocked: 'no, the browser blocks it', unknown: 'not yet' }[store.status]) };
Object.defineProperty(app.sound, 'muted', { get: () => !app.opts.sfx && !app.opts.music });
const play = (n, o) => app.sound.play(n, o);

// ------------------------------------------------------------------ saving
const save = () => { const o = app.game.toJSON(); o.opts = app.opts; return store.write(o); };
function takeSave(o) { app.game = Game.fromJSON(o); if (o?.opts) for (const k of Object.keys(app.opts)) if (typeof o.opts[k] === typeof app.opts[k]) app.opts[k] = o.opts[k]; applyOpts(); }
function applyLook() { const g = app.game; document.body.classList.toggle('gold', g.level('gold') > 0); if (app.scene) app.scene.look = { smoke: g.level('smoke') > 0, brass: g.level('pins') > 0 }; } // what is bought for show
function applyOpts() { app.sound.setVolume({ sfx: app.opts.sfx, music: app.opts.music }); if (app.scene) app.scene.quality = app.opts.quality; }

// ------------------------------------------------------------------ views
function setView(v) { app.view = v; $('toasts').textContent = ''; document.body.dataset.view = v; ui.tip(null); if (v !== 'site') ui.pop(app, null); }
function office() {
  ui.closeModal(); app.replay = null; app.sound.rumble(0); app.tab = undefined; setView('office'); ui.office(app); play('page');
  if (app.pending) { play(app.pending, {}); app.pending = null; }
  for (const el of document.querySelectorAll('[data-buy]')) app.game.seen['up-' + el.dataset.buy] = 1;
}
function openSite(id, { quiet = false } = {}) {
  const site = app.game.site(id); if (!site) return;
  app.site = site; app.game.last = id; ui.closeModal(); app.replay = null; app.bill = null; setView('site'); build(site); if (!quiet) play('open'); hint();
}
function build(site) {
  app.job = new Job(site, app.game.gear); app.job.joints0 = app.job.w.joints.length; applyLook(); app.sel = app.hover = app.ghost = null; app.tool = 'charge'; acc = 0; app.sound.rumble(0); clearTimeout(app.later); app.falling = false;
  app.scene.setInsets(insets()); app.scene.setJob(app.job); document.body.dataset.state = 'plan'; app.pushing = false; $('plunger').classList.remove('down');
  ui.sheet(app.game, app.job); ui.tray(app); ui.purse(app.game); ui.fall(app.job, false); ui.pop(app, null); wake();
}
const insets = () => (app.view === 'title' ? { left: 0, top: innerHeight * 0.46, right: 0, bottom: 96 } : innerWidth > 820 && innerHeight > 560 ? { left: 272, top: 62, right: 10, bottom: 112 } : { left: 8, top: 70, right: 8, bottom: 122 });
function rebuild() { ui.closeModal(); $('toasts').textContent = ''; app.replay = null; build(app.site); play('page'); hint(); }

function hint() {
  const g = app.game, j = app.job; if (app.view !== 'site' || app.replay) { ui.note(''); return; }
  if (!g.doneCount && j.b.index === 0 && !j.b.odd) {
    ui.note(j.state === 'run' ? '' : j.plan.length ? 'Now push the <b>plunger</b>. Or press Space.' : 'The roof stands on two posts. <b>Click a post</b> to stick a charge on it.');
  } else if (g.doneCount === 1 && j.state === 'plan' && !j.plan.length && !g.seen.point) { ui.note('Point at a piece to see what it <b>carries</b>. Find the one that holds up the rest.'); g.seen.point = 1; }
  else if (j.state === 'plan' && !g.seen.joint && g.doneCount > 1 && app.tough) { ui.note('Too tough for a charge? <b>Go for its ends.</b> A red star marks a joint that will break, red stripes a piece that will be wrecked.'); g.seen.joint = 1; }
  else if (g.level('fuse') && !g.seen.fuse && j.plan.length) { ui.note('Click a charge to set its <b>fuse</b>. What goes first decides which way it falls.'); g.seen.fuse = 1; }
  else if (j.state !== 'plan' || j.plan.length) ui.note('');
}

// ------------------------------------------------------------------ planning
const near = (it, px, py) => { const p = app.scene.toPage(it.x, it.y), a = (p.x - px) ** 2 + (p.y - py) ** 2, b = it.type === 'charge' ? (p.x + 9 - px) ** 2 + (p.y - 24 - py) ** 2 : 1e9; return Math.min(a, b); };
const reach = () => Math.max(0.35, 10 * app.scene.S / app.scene.k);
const itemAt = (px, py) => { let best = null, d = 330; for (const it of app.job.plan) { const q = near(it, px, py); if (q < d) { d = q; best = it; } } return best; };
const defaultSide = (type, x) => { const m = (app.job.box.l + app.job.box.r) / 2; return type === 'ball' ? (x < m ? 1 : -1) : x < m ? -1 : 1; };
const planning = () => app.view === 'site' && app.job && app.job.canPlan() && !app.replay && !app.pushing && !ui.modalOpen();
function point(px, py) {
  if (!planning()) { app.hover = app.ghost = null; ui.tip(null); return; }
  const w = app.scene.toWorld(px, py), b = app.job.pick(w.x, w.y, reach()), over = itemAt(px, py), was = app.hover, left = app.job.left[ui.TOOLS.find((t) => t.id === app.tool).stock];
  app.hover = over ? null : b; app.ghost = null;
  if (!over && left && ((b && b.kind !== 'wall') || (app.tool === 'ball' && w.y > 0.5))) { const s = b && app.tool !== 'ball' ? app.job.where({ body: b, ...app.job.spot(b, w.x, w.y) }) : w; app.ghost = { type: app.tool, x: s.x, y: s.y, side: defaultSide(app.tool, s.x) }; }
  if (b && b !== was) play('hover');
  const text = !over && (b || (app.tool === 'ball' && app.ghost)) ? ui.pieceTip(app.job, b, app.tool, app.ghost) : null; ui.tip(text, px, py);
  if (b && !over && app.tool === 'charge' && !app.game.seen.joint && !app.tough && tooTough(app.job, b)) { app.tough = true; hint(); } document.body.style.cursor = over || app.ghost ? 'pointer' : ''; wake();
}
function select(it) { app.sel = it; ui.pop(app, it ? app.scene.toPage(it.x, it.y) : null); wake(); }
function placeAt(px, py) {
  if (!planning()) return null;
  const over = itemAt(px, py); if (over) { play('click'); select(over); return over; }
  const w = app.scene.toWorld(px, py), side = defaultSide(app.tool, w.x), body = app.tool === 'ball' ? null : app.job.pick(w.x, w.y, reach());
  if (app.tool !== 'ball' && !body) { select(null); return null; }
  if (body && body.kind === 'wall') { play('denied'); ui.toast('That panel holds nothing up. Go for a post or a beam.'); return null; }
  const stock = ui.TOOLS.find((t) => t.id === app.tool).stock;
  if (!app.job.left[stock]) { play('denied'); ui.toast(app.tool === 'charge' ? 'No charges left. Click one to take it back.' : 'None left for this job.'); return null; }
  const it = app.job.place(app.tool, { x: w.x, y: w.y, side, body }); if (!it) return null;
  play({ charge: 'place', cut: 'cutmark', winch: 'hook', ball: 'ballready' }[app.tool]); app.ghost = null;
  select(it.type === 'winch' || it.type === 'ball' || (it.type === 'charge' && app.job.gear.fuse) ? it : null); planned(); ui.tip(null); hint();
  if (it.type === 'charge') { const t = dudAt(app.job, it); if (t) ui.toast(t, 5000); } return it;
}
function remove(it) { if (it && app.job.remove(it)) { play('remove'); select(null); planned(); hint(); } }
function planned() { ui.tray(app); ui.sheet(app.game, app.job); }
function setDelay(it, d) { const was = it.delay; app.job.setDelay(it, it.delay + d); if (it.delay !== was) play('delay', { v: it.delay / app.job.gear.fuse }); else play('denied'); select(it); }

// ------------------------------------------------------------------ the plunger
function push() {
  const j = app.job; if (!planning()) return;
  if (!j.plan.length) { if (j.state === 'still' && j.passed) getPaid(); else { play('denied'); ui.toast('Place a charge first.'); } return; }
  select(null); app.hover = app.ghost = null; ui.tip(null); ui.note(''); $('toasts').textContent = ''; app.pushing = true; $('plunger').classList.add('down'); play('plunger');
  if (MANUAL) go(); else app.later = setTimeout(go, 200); // the handle hits the box
}
function go() {
  const j = app.job; app.pushing = false; const plan = j.plan.slice(); if (!j.push()) return;
  for (const p of plan) { if (p.type === 'cut') play('saw'); if (p.type === 'winch') play('winch', { sec: 3 }); if (p.type === 'ball') play('swing'); if (p.type === 'charge' && p.delay) play('fuse', { sec: p.delay }); }
  acc = 0; last = 0; app.falling = true; app.milestone = 0; document.body.dataset.state = 'run'; ui.tray(app); ui.fall(j, true); wake();
}
function settled() {
  const j = app.job; app.falling = false; app.sound.rumble(0); document.body.dataset.state = 'still'; $('plunger').classList.remove('down');
  if (app.replay) { const r = app.replay; if (r.i < r.history.length) { replayPush(); return; } app.replay = null; if (app.bill) ui.bill(app, app.bill); else fail(); ui.tray(app); return; }
  const tools = j.left.charges + j.left.balls + j.left.winches + j.left.cuts, dud = dudText(j); planned();
  if (j.passed && (j.stamps().flat || !tools)) later(getPaid, 450);
  else if (j.passed) { play('passed'); ui.toast(`${percent(j.down)}% down. That passes: get paid, or place more to make it flat.`, 5000); }
  else if (tools) { play('failed'); ui.toast(`${percent(j.down)}% down. ${dud || 'Something still holds.'} You can place what is left and push again.`, dud ? 8000 : 5000); } else later(fail, 450);
}
const later = (f, ms) => { clearTimeout(app.later); if (MANUAL) f(); else app.later = setTimeout(f, ms); };
function getPaid() {
  const g = app.game, b = (app.bill = g.finish(app.job)); ui.fall(app.job, false); ui.bill(app, b); ui.purse(g); ui.sheet(g, app.job); save();
  play(b.ending ? 'ending' : b.perfect ? 'perfect' : 'passed'); STAMP_TIMES(b); if (b.total) play('cash', { big: b.total > 0 }); app.pending = b.district && b.district < 8 ? 'district' : null;
}
const STAMP_TIMES = (b) => ['flat', 'safe', 'thrift'].forEach((k, i) => { if (b.stamps[k] && !MANUAL) setTimeout(() => play('stamp'), 400 + i * 200); });
function fail() {
  const j = app.job, g = app.game; app.bill = null; g.stats.jobs++; if (!j.replay) save(); play('failed'); ui.fall(j, false);
  const dud = dudText(j); ui.failed(app, (dud ? dud + ' ' : '') + (j.down < 0.05 ? 'It hardly noticed. Point at the pieces and see which one carries the most.' : j.down < 0.4 ? 'Part of it came down and the rest found another way to stand. What does the rest lean on?' : 'So close. Take out one more support, or let one side go a little earlier.'));
}
function startReplay() {
  const history = app.job.history; ui.closeModal(); const bill = app.bill; build(app.site); app.job.replay = true; app.bill = bill; app.replay = { history, i: 0 }; ui.tray(app); ui.note(''); replayPush();
}
function replayPush() { const r = app.replay; for (const p of r.history[r.i]) app.job.place(p.type, p); r.i++; scene().draw(opts()); go(); }

// ------------------------------------------------------------------ the loop
let raf = 0, last = 0, acc = 0, dirty = false;
const scene = () => app.scene;
const opts = () => ({ tape: app.tape && app.job && app.job.state !== 'run', hover: app.hover, selected: app.sel, tool: app.tool, ghost: app.ghost });
function wake() { dirty = true; if (!raf && !MANUAL) raf = requestAnimationFrame(frame); }
function stepOnce() {
  const j = app.job; for (const b of j.w.bodies) { b.px = b.x; b.py = b.y; b.pc = b.c; b.ps = b.s; }
  j.step(); const ev = j.w.drain(), sc = scene(), slow = app.slow || app.shift; let n = 0;
  sc.handle(ev); for (const e of ev) if (e.type === 'snap' && e.b.group === 'main') n++;
  if (n) { app.game.scrap(j, n); const m = [10, 25, 50, 100, 150, 200].filter((v) => j.snaps >= v).length; if (m > app.milestone) { app.milestone = m; play('chain', { n: m }); } }
  app.sound.handle(ev, { scale: Math.min(1, j.box.t / 38), slow });
  let mv = 0, all = 0; for (const b of j.w.bodies) if (b.m && b.group === 'main') { all += b.m; if (b.im) mv += b.m * Math.min(1, Math.abs(b.vy) / 7); }
  app.sound.rumble(all ? Math.min(1, 1.5 * mv / all) : 0);
  for (const e of ev) if (e.type === 'oops') { if (!app.replay) ui.toast(`${ui.thingLost(e.thing)}. No Good neighbour this time.`); ui.sheet(app.game, j); }
}
// The rules run at 60 steps a second whatever the screen does; the picture blends the last two steps.
function blended(a, f) {
  const bs = app.job.w.bodies; for (const b of bs) { b.tx = b.x; b.ty = b.y; b.tc = b.c; b.ts = b.s; if (b.px !== undefined && b.im) { b.x = b.px + (b.x - b.px) * a; b.y = b.py + (b.y - b.py) * a; const c = b.pc + (b.c - b.pc) * a, s = b.ps + (b.s - b.ps) * a, q = 1 / (Math.sqrt(c * c + s * s) || 1); b.c = c * q; b.s = s * q; } }
  f(); for (const b of bs) { b.x = b.tx; b.y = b.ty; b.c = b.tc; b.s = b.ts; }
}
function advance(dt, draw = true) {
  const j = app.job; if (!j) return; const speed = (app.slow || app.shift) && !j.resting ? 0.25 : 1, sc = scene(); // no slow motion for the last crumbs
  if (j.state === 'run') {
    acc += dt * speed; let n = 0; while (acc >= DT && j.state === 'run' && (n++ < 5 || MANUAL)) { acc -= DT; stepOnce(); } if (acc > DT) acc = 0;
    ui.fall(j, true); if (app.view === 'site') ui.purse(app.game);
  }
  sc.update(dt * speed); if (draw) { if (j.state === 'run') blended(Math.min(1, acc / DT), () => sc.draw(opts())); else sc.draw(opts()); }
  if (app.falling && j.state !== 'run') settled();
}
function frame(t) {
  raf = 0; const dt = last ? Math.min(0.1, (t - last) / 1000) : DT; last = t; dirty = false;
  if (app.view !== 'office') advance(dt);
  if (app.view !== 'office' && (dirty || app.job?.state === 'run' || scene().busy)) raf = requestAnimationFrame(frame); else last = 0;
}

// ------------------------------------------------------------------ the crew works by the clock on the wall
let clockAt = Date.now();
function work() {
  const now = Date.now(), el = (now - clockAt) / 1000; clockAt = now; if (el <= 0) return;
  if (el > 90) app.game.away(el); else app.game.tick(el);
  if (document.hidden) return; if (app.view === 'office') ui.cash(app); else if (app.view === 'site') ui.purse(app.game);
}
setInterval(work, 1000); setInterval(save, 15000);
document.addEventListener('visibilitychange', () => { work(); if (document.hidden) { save(); app.sound.suspend(); } else { app.sound.resume(); last = 0; wake(); } });
addEventListener('pagehide', save);

// ------------------------------------------------------------------ input
const ACTS = {
  push, office, rebuild, replay: startReplay, settings: () => { ui.settings(app); play('open'); }, close: () => { ui.closeModal(); save(); play('close'); if (app.view === 'site') ui.tray(app); else if (app.view === 'office') ui.office(app); },
  slow: () => { app.slow = !app.slow; play('click'); ui.tray(app); }, tape: () => { app.tape = !app.tape; play('tape'); ui.tray(app); wake(); },
  remove: () => remove(app.sel), flip: () => { app.sel.side *= -1; play('click'); wake(); }, delay: (t) => setDelay(app.sel, Number(t.dataset.v)),
  start: () => { play('click'); if (app.game.doneCount || app.game.oddDone) office(); else openSite('shed'); },
  export: async () => { const c = await encodeSave(app.game.toJSON()); $('code').value = c; try { await navigator.clipboard.writeText(c); ui.toast('Save copied.'); } catch { $('code').select(); ui.toast('Copy the text in the box.'); } },
  import: async () => { const o = await decodeSave($('code').value); if (!o) { play('denied'); ui.toast('That is not a save code.'); return; } takeSave(o); await save(); office(); ui.toast('Save loaded.'); },
  wipe: async (t) => { if (!t.dataset.sure) { t.dataset.sure = 1; t.textContent = 'Really? Click again'; play('denied'); return; } app.game = new Game(); await store.clear(); await save(); ui.closeModal(); title(); },
};
document.addEventListener('click', (ev) => {
  const t = ev.target.closest('[data-act],[data-tool],[data-site],[data-tab],[data-buy],[data-opt]'); app.sound.unlock(); if (!t || t.disabled) return; const d = t.dataset;
  if (d.act) ACTS[d.act]?.(t);
  else if (d.tool) { app.tool = d.tool; select(null); play('click'); ui.tray(app); wake(); }
  else if (d.site) openSite(d.site);
  else if (d.tab) { app.tab = Number(d.tab); play('page'); ui.office(app); }
  else if (d.buy) { if (app.game.buy(d.buy)) { play(d.buy === 'crew' ? 'hire' : app.game.level(d.buy) === 1 ? 'unlock' : 'buy'); ui.shop(app); ui.fees(app.game); applyLook(); save(); } else play('denied'); }
  else if (d.opt) { app.opts[d.opt] = d.v; applyOpts(); play('click'); ui.settings(app); }
});
document.addEventListener('input', (ev) => { const v = ev.target.dataset?.vol; if (v) { app.opts[v] = Number(ev.target.value); applyOpts(); if (v === 'sfx') play('click'); } });
const canvas = $('scene');
canvas.addEventListener('pointermove', (ev) => point(ev.clientX, ev.clientY));
canvas.addEventListener('pointerleave', () => { app.hover = app.ghost = null; ui.tip(null); wake(); });
canvas.addEventListener('pointerdown', (ev) => { app.sound.unlock(); if (ev.button === 2) remove(app.job && planning() ? itemAt(ev.clientX, ev.clientY) : null); else if (ev.button === 0) placeAt(ev.clientX, ev.clientY); });
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
canvas.addEventListener('wheel', (ev) => { if (planning() && app.sel?.type === 'charge' && app.job.gear.fuse) setDelay(app.sel, ev.deltaY < 0 ? 0.25 : -0.25); }, { passive: true });
document.addEventListener('mousemove', (ev) => { if (ev.target === canvas) return; const el = ev.target.closest?.('[data-tip]'); ui.tip(el ? el.dataset.tip : null, ev.clientX, ev.clientY); });
addEventListener('keydown', (ev) => {
  if (ev.key === 'Shift') { app.shift = true; return; } if (ev.target.tagName === 'TEXTAREA' || ev.repeat) return; app.sound.unlock();
  if (ev.key === 'Escape') { if (ui.modalOpen() && document.querySelector('#modalCard [data-act=close]')) ACTS.close(); else if (app.sel) select(null); return; }
  if (app.view === 'title' && (ev.code === 'Space' || ev.key === 'Enter')) { ev.preventDefault(); ACTS.start(); return; }
  if (app.view !== 'site' || ui.modalOpen()) return; const n = Number(ev.key), list = [...document.querySelectorAll('[data-tool]')];
  if (n >= 1 && n <= list.length) list[n - 1].click(); else if (ev.code === 'Space') { ev.preventDefault(); push(); } else if (ev.key === 'r' || ev.key === 'R') { if (!app.replay && !app.pushing) rebuild(); } else if ((ev.key === 't' || ev.key === 'T') && app.game.level('tape')) ACTS.tape(); else if (ev.key === 'Delete' || ev.key === 'Backspace') remove(app.sel);
});
addEventListener('keyup', (ev) => { if (ev.key === 'Shift') app.shift = false; }); addEventListener('blur', () => { app.shift = false; });
addEventListener('resize', () => { if (!app.scene) return; app.scene.resize(); if (app.job) app.scene.setInsets(insets()); ui.pop(app, app.sel ? app.scene.toPage(app.sel.x, app.sel.y) : null); wake(); });

// ------------------------------------------------------------------ start
function title() {
  setView('title'); const g = app.game, s = SITES[(g.doneCount * 7 + 5) % SITES.length], old = g.doneCount || g.oddDone; app.site = s; app.job = new Job(s, g.gear); applyLook(); app.scene.setInsets(insets()); app.scene.setJob(app.job);
  $('title').innerHTML = `<h1><span>Load</span><span>Bearin<u>g</u></span></h1><div class="foot"><button class="btn red big" data-act="start">${old ? 'Back to work' : 'Start the firm'}</button><p>${old ? `${g.doneCount} of 40 sites flattened` : 'Find what holds it up. Take that away.'}</p></div>`; wake();
}
await Promise.all(['400 40px "Saira Stencil One"', '500 16px "Saira Semi Condensed"', '600 16px "Saira Semi Condensed"', '700 16px "Saira Semi Condensed"'].map((f) => document.fonts.load(f)));
app.scene = new Scene(canvas);
const old = params.has('fresh') ? null : await store.load(); if (old) takeSave(old); else applyOpts();
title();
if (old?.savedAt) { const sec = (Date.now() - old.savedAt) / 1000, v = app.game.away(sec); if (v >= 1) ui.toast(`Your crew made ${money(v)} in ${clock(Math.min(sec, app.game.offlineHours() * 3600))}.`, 6000); }
clockAt = Date.now();
window.__pw = { app, ui, store, save, openSite, office, push, point, advance: (sec) => { for (let t = 0; t < sec - 1e-6; t += DT) advance(DT, false); scene().draw(opts()); }, page: (x, y) => scene().toPage(x, y) };
document.body.dataset.ready = '1';
