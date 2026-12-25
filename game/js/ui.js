// The page around the model: job sheet, tool tray, office, bills. It draws what it is told and holds no rules.
import { UPGRADES, DISTRICTS } from './data.js';
import { SITES } from './sites/index.js';
import { STAMPS, STAMP_NAME } from './logic.js';
import { PASS, FLAT } from './job.js';
import { pieceTip } from './tips.js';
import { ICON } from './icons.js';
import { money, clock, percent as pc } from './format.js';
import { drawThumb } from './scene.js';

export const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export { pieceTip };
export const TOOLS = [
  { id: 'charge', stock: 'charges', name: 'Charge', icon: 'charge' }, { id: 'cut', stock: 'cuts', name: 'Saw', icon: 'saw', up: 'saw' },
  { id: 'winch', stock: 'winches', name: 'Winch', icon: 'winch', up: 'winch' }, { id: 'ball', stock: 'balls', name: 'Wrecking ball', icon: 'ball', up: 'ball' },
];

// ------------------------------------------------------------------ the site
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const names = (job) => cap([...new Set(job.things.map((t) => t.name))].join(' and '));
export const thingLost = (t) => `${cap(t.name)}: ${t.why || 'hit'}`;
function stampText(job) {
  const tools = job.gear.cuts || job.gear.winches || job.gear.balls, n = job.b.par;
  return { flat: `${pc(FLAT)}% down`, safe: `${names(job)} must survive. Rubble may touch.`, thrift: n > 1 ? `One push, ${n} ${tools ? 'tools' : 'charges'} at most` : `One push, one ${tools ? 'tool' : 'charge'}` };
}
// Stamps that this attempt can no longer get, or would not get with what is placed now.
const lost = (job) => ({ safe: !job.safe, thrift: job.pushes + (job.plan.length ? 1 : 0) > 1 || job.spent + job.plan.length > job.b.par });
export function sheet(game, job) {
  const s = job.b, was = s.odd ? {} : game.sites[s.id] || {}, tx = stampText(job), done = !s.odd && was.done, no = lost(job);
  $('sheet').innerHTML = `<div class="no"><span>${s.odd ? 'Odd job' : `Site ${s.index + 1} of ${SITES.length}`}</span><span>${done ? 'Fee paid' : 'Fee ' + money(game.fee(s))}</span></div><h2>${esc(s.name)}</h2><p>${esc(s.note)}</p><p class="who">${esc(s.client)}</p>
    <ul><li><i>${ICON.flat}</i><span><b>Bring ${pc(PASS)}% down</b> below the red line.${done ? '' : ` You are paid by the percent, the full fee from ${pc(FLAT)}%.`}</span><span></span></li>${STAMPS.map((k) => `<li class="${was[k] ? 'got' : no[k] ? 'lost' : ''}"><i>${ICON[k]}</i><span><b>${STAMP_NAME[k]}</b><br>${esc(tx[k])}</span><span>${was[k] ? '' : '+' + money(game.stampPay(s))}</span></li>`).join('')}</ul>`;
}
export function tray(app) {
  const { game, job, tool } = app;
  $('tools').innerHTML = TOOLS.filter((t) => !t.up || game.level(t.up)).map((t, i) => `<button class="tool ${tool === t.id ? 'on' : ''} ${job.left[t.stock] ? '' : 'none'}" data-tool="${t.id}"><kbd>${i + 1}</kbd><span class="n">${job.left[t.stock]}</span><span class="ic">${ICON[t.icon]}</span>${t.name}</button>`).join('');
  const b = (act, icon, label, on) => `<button class="sq ${on ? 'on' : ''}" data-act="${act}" data-tip="${label}" aria-label="${label}">${ICON[icon]}</button>`;
  $('side').innerHTML = b('slow', 'slow', 'Slow motion (hold Shift)', app.slow) + (game.level('tape') ? b('tape', 'tape', 'Load tape (T): red pieces carry the most', app.tape) : '') + b('rebuild', 'redo', 'Rebuild and start over (R)') + b('office', 'office', 'Back to the office') + b('settings', app.sound.muted ? 'mute' : 'sound', 'Sound and settings');
  plunger(app);
}
export function plunger(app) {
  const { job } = app, p = $('plunger'), pay = job.state === 'still' && job.passed && !job.plan.length && !app.replay;
  p.classList.toggle('pay', pay); p.querySelector('em').textContent = pay ? 'GET PAID' : 'PUSH'; p.disabled = !pay && (!job.canPlan() || !job.plan.length || !!app.replay);
}
export function purse(game) { $('money').textContent = money(game.money); const r = game.yardRate(); $('rate').textContent = r ? `+${money(r)}/s salvage` : ''; }
const joints = (n) => `${n} joint${n === 1 ? '' : 's'} snapped`;
let shownPct = -1, shownChain = -1;
export function fall(job, on) {
  $('fall').hidden = !on; if (!on) { shownPct = shownChain = -1; return; }
  const v = pc(job.down); if (v !== shownPct) { shownPct = v; $('pct').textContent = v; $('bar').style.transform = `scaleX(${v / 100})`; $('bar').classList.toggle('ok', job.passed); }
  if (job.snaps !== shownChain) { shownChain = job.snaps; $('chain').textContent = job.snaps ? joints(job.snaps) : ''; }
}
export function pop(app, at) {
  const it = app.sel, p = $('pop'); if (!it || !at) { p.hidden = true; return; }
  const f = app.job.gear.fuse;
  p.innerHTML = (it.type === 'charge' && f ? `<label>Fuse</label><button class="btn" data-act="delay" data-v="-0.25" aria-label="Shorter">−</button><b>${it.delay} s</b><button class="btn" data-act="delay" data-v="0.25" aria-label="Longer">+</button>` : '')
    + (it.type === 'winch' || it.type === 'ball' ? `<button class="btn" data-act="flip">Other side</button>` : '') + `<button class="btn" data-act="remove">Remove</button>`;
  p.hidden = false; const w = p.offsetWidth / 2 + 8; p.style.left = `${Math.max(w, Math.min(innerWidth - w, at.x))}px`; p.style.top = `${innerWidth > 820 ? innerHeight - 180 : Math.min(innerHeight - 190, at.y + 22)}px`;
}
export function note(html) { $('note').hidden = !html; if (html) $('note').innerHTML = html; }

// ------------------------------------------------------------------ the office
const thumbs = new Map(), queue = []; let drawing = false;
function thumb(site, state) {
  const key = site.id + ':' + state; let c = thumbs.get(key);
  if (!c) { c = document.createElement('canvas'); c.width = 330; c.height = site.odd ? 330 : 280; thumbs.set(key, c); queue.push(() => drawThumb(c, site, { done: state === 'done', locked: state === 'locked' })); if (!drawing) { drawing = true; setTimeout(nextThumb, 0); } }
  return c;
}
function nextThumb() { const f = queue.shift(); if (!f) { drawing = false; return; } f(); setTimeout(nextThumb, 0); }
export const thumbsReady = () => !drawing;
const marks = (s) => `<span class="st">${STAMPS.map((k) => `<i class="${s?.[k] ? 'y' : ''}" data-tip="${STAMP_NAME[k]}">${ICON[k]}</i>`).join('')}</span>`;

const fee = (game, s) => `<i data-fee="${s.id}">${money(game.fee(s))}</i>`;
export function fees(game) { for (const el of document.querySelectorAll('[data-fee]')) el.textContent = money(game.fee(game.site(el.dataset.fee))); }

export function office(app) {
  const { game } = app, next = game.nextSite(); if (app.tab === undefined) app.tab = next ? next.district : 7;
  const open = (d) => SITES.some((s) => s.district === d && game.isOpen(s));
  $('office').innerHTML = `<div class="ohead"><h1>Load Bearing</h1><div class="cash"><span id="cash"></span><small id="crate"></small></div><button class="sq" data-act="settings" data-tip="Sound and settings" aria-label="Sound and settings">${ICON[app.sound.muted ? 'mute' : 'sound']}</button></div>
    <div class="cols"><div class="card board"><div class="tabs">${DISTRICTS.map((n, d) => { const list = SITES.filter((s) => s.district === d); return `<button class="tab ${app.tab === d ? 'on' : ''}" data-tab="${d}" ${open(d) ? '' : 'disabled'}>${n}<small>${open(d) ? `${list.filter((s) => game.isDone(s.id)).length} of 5` : 'Closed'}</small></button>`; }).join('')}</div>
    <div class="sites">${SITES.filter((s) => s.district === app.tab).map((s) => { const o = game.isOpen(s), q = game.sites[s.id]; return `<button class="site ${s === next ? 'next' : ''}" data-site="${s.id}" ${o ? '' : 'disabled'}><b>${o ? esc(s.name) : s.index === 39 ? 'The last job' : 'Not yet'}</b><span class="pay">${q?.done ? `${q.best}%` : o ? fee(game, s) : ''}${o ? marks(q) : ''}</span></button>`; }).join('')}</div>
    <h3>Odd jobs <small>Each one pays once, then a new one comes in.</small></h3>
    <div class="odds">${game.odd.map((n) => { const s = game.oddJob(n); return `<button class="site" data-site="${s.id}"><span><b>${esc(s.name)}</b><p>${esc(s.note)}</p><span class="pay">${fee(game, s)}</span></span></button>`; }).join('')}</div><p class="tally">${game.stampCount} of 120 stamps, ${Math.round(game.stats.snaps)} joints snapped in ${game.stats.jobs} job${game.stats.jobs === 1 ? '' : 's'}</p></div>
    <div class="card shop" id="shop"></div></div>`;
  for (const el of document.querySelectorAll('#office .site')) { const s = game.site(el.dataset.site); el.prepend(thumb(s, s.odd ? 'new' : game.isDone(s.id) ? 'done' : game.isOpen(s) ? 'new' : 'locked')); }
  shop(app);
}
const GROUPS = [['tools', 'Toolbox'], ['yard', 'Salvage yard', 'Earns while you plan, or sleep'], ['office', 'Business'], ['show', 'For show', 'Changes nothing but the view']];
const PLAIN = ['charges', 'power', 'name', 'scrap', 'truck', 'night', 'mats', 'smoke', 'pins', 'gold']; // say what you have before the first level
function upgrade(game, u) {
  const l = game.level(u.id), more = u.id === 'crew' || u.id === 'truck' ? game.yardWith(u.id) - game.yardRate() : 0;
  const now = l || PLAIN.includes(u.id) ? `${u.text(l)}<br>` : '', next = `${l || u.id !== 'tape' ? 'Next: ' : ''}${u.text(l + 1)}${more > 0 ? ` (+${money(more)}/s)` : ''}`;
  return `<div class="up ${!l && !game.seen['up-' + u.id] ? 'new' : ''}"><span class="ic">${ICON[u.icon]}</span><span><b>${u.name}</b><span class="lv">${l ? `level ${l}` : ''}</span><p>${now}<em>${next}</em></p></span><button class="btn yellow" data-buy="${u.id}">${money(game.cost(u.id))}</button></div>`;
}
export function shop(app) {
  const { game } = app, el = $('shop'); if (!el) return; const top = el.scrollTop;
  el.innerHTML = GROUPS.map(([g, title, sub]) => {
    const list = UPGRADES.filter((u) => u.group === g && game.isShown(u.id)), full = list.filter((u) => game.isMax(u.id)); if (!list.length) return '';
    return `<h3>${title} ${sub ? `<small>${sub}</small>` : ''}</h3>${list.filter((u) => !game.isMax(u.id)).map((u) => upgrade(game, u)).join('')}${full.length ? `<p class="full">Complete: ${full.map((u) => `<b data-tip="${esc(u.text(game.level(u.id)))}">${u.name}</b>`).join(', ')}</p>` : ''}`;
  }).join('') + '<div class="more" hidden>More below</div>';
  el.scrollTop = top; el.onscroll = () => more(el); more(el); cash(app);
}
const more = (el) => { el.querySelector('.more').hidden = el.scrollHeight - el.clientHeight - el.scrollTop < 30; };
export function cash(app) { // the parts of the office that follow the money, changed in place so no click is lost
  const { game } = app; if (!$('cash')) return; $('cash').textContent = money(game.money); const r = game.yardRate(); $('crate').textContent = r ? `+${money(r)}/s salvage` : '';
  for (const b of document.querySelectorAll('[data-buy]')) { const no = !game.canBuy(b.dataset.buy); if (b.disabled !== no) b.disabled = no; }
}

// ------------------------------------------------------------------ cards
export function modal(html, cls = 'dim') { $('modalCard').innerHTML = html; $('modalCard').scrollTop = 0; $('modal').className = 'on ' + cls; document.body.dataset.card = cls; $('toasts').textContent = ''; }
export function closeModal() { $('modal').className = ''; document.body.dataset.card = ''; }
export const modalOpen = () => $('modal').classList.contains('on');
export function bill(app, b) {
  const { game, job } = app, s = b.site, next = game.nextSite(), n = game.affordable(), had = s.odd ? {} : game.sites[s.id] || {}, tx = { ...stampText(job), ...(job.safe ? {} : { safe: job.things.filter((t) => !t.ok).map(thingLost).join(', ') }) };
  const head = b.perfect ? 'Perfect' : b.down >= 0.97 ? 'Flat as a mat' : b.down >= FLAT ? 'Flat enough' : 'Job done';
  modal(`<h2>${b.ending ? 'The end' : head}</h2><p class="sub">${b.ending ? `You blew up your own head office. The client is thrilled, and also homeless. ${game.stats.jobs} jobs, ${Math.round(game.stats.snaps)} joints and ${game.stampCount} of 120 stamps in ${clock(game.stats.time)}. The missing stamps and the odd jobs stay open.` : `${esc(s.name)}, ${pc(b.down)}% down${job.snaps ? ', ' + joints(job.snaps) : ''}`}</p>
    <div class="bill">${b.lines.map(([k, v]) => `<div><span>${k}</span><span>${money(v)}</span></div>`).join('')}<div><span>Scrap</span><span>${money(b.scrap)}</span></div><div class="sum"><span>Total</span><span>${money(b.total + b.scrap)}</span></div></div>
    <div class="stamps">${STAMPS.map((k, i) => `<div class="stamp ${b.stamps[k] ? 'y' : ''}" style="animation-delay:${0.25 + i * 0.2}s"><i>${ICON[k]}</i><b>${STAMP_NAME[k]}</b>${b.stamps[k] ? '' : had[k] ? 'Got it earlier' : esc(tx[k])}</div>`).join('')}</div>
    ${b.district && b.district < 8 ? `<p class="sub"><b>${DISTRICTS[b.district]}</b> is open for business.</p>` : ''}
    <div class="acts"><button class="btn ${n ? 'yellow' : ''}" data-act="office">Office${n ? ` <small>${n} thing${n > 1 ? 's' : ''} to buy</small>` : ''}</button>${next && !b.ending ? `<button class="btn red" data-site="${next.id}">Next: ${esc(next.name)}</button>` : ''}<button class="btn" data-act="replay">Watch again</button>${s.odd ? '' : '<button class="btn" data-act="rebuild">Do it over</button>'}</div>`, 'right');
}
export function failed(app, hint) {
  const { job } = app;
  modal(`<h2>Still standing</h2><p class="sub">${pc(job.down)}% is down and the client wants ${pc(PASS)}%.</p><p>${hint}</p><div class="acts"><button class="btn red" data-act="rebuild">Rebuild, try again</button><button class="btn" data-act="replay">Watch again</button><button class="btn" data-act="office">Office</button></div>`, 'right');
}
export function settings(app) {
  const o = app.opts, seg = (k, list) => `<div class="seg">${list.map(([v, n]) => `<button data-opt="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`, st = app.game.stats;
  modal(`<h2>Settings</h2><div class="set"><label>Effects<input type="range" min="0" max="1" step="0.05" value="${o.sfx}" data-vol="sfx"></label><label>Music<input type="range" min="0" max="1" step="0.05" value="${o.music}" data-vol="music"></label><label>Smoke and rubble${seg('quality', [['auto', 'Auto'], ['full', 'Full'], ['light', 'Light']])}</label>
    <p class="keys">1 to 4 tools, Space plunger, Shift slow motion, T load tape, R rebuild, right click removes.<br>${st.jobs} jobs, ${st.snaps} joints snapped, ${clock(st.time)} at work. Game saved: ${app.saveText()}.</p>
    <textarea id="code" placeholder="Paste a save code here, or press Copy save" spellcheck="false"></textarea></div>
    <div class="acts"><button class="btn" data-act="export">Copy save</button><button class="btn" data-act="import">Load save</button><button class="btn" data-act="wipe">Start over</button><button class="btn red" data-act="close">Done</button></div>`);
}

let tipAt = null;
export function tip(html, x, y) {
  const t = $('tip'); if (!html) { if (tipAt !== null) { t.classList.remove('on'); tipAt = null; } return; }
  if (tipAt !== html) { t.innerHTML = html; tipAt = html; t.classList.add('on'); }
  t.style.left = `${Math.max(6, Math.min(innerWidth - t.offsetWidth - 8, x + 18))}px`; t.style.top = `${Math.max(6, y + 20 + t.offsetHeight > innerHeight ? y - t.offsetHeight - 14 : y + 18)}px`;
}
export function toast(text, ms = 3200) {
  const box = $('toasts'); for (const t of [...box.children]) if (t.textContent === text) t.remove(); while (box.children.length > 1) box.firstChild.remove();
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; box.append(t); setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 320);
}
