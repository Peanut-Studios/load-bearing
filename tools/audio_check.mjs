// Listens to every sound with numbers instead of ears: each one goes through the real mix in Chromium.
// Checks peak, onset, length and balance, how materials differ, a stress case, the rumble, the music, and that play() starts at once.
// Usage: node tools/audio_check.mjs   (exit code 1 when something is wrong)
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { serve } from './serve.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const began = Date.now(); let fail = 0; const bad = (m) => { console.log(`FAIL ${m}`); fail++; };
const server = await serve(fileURLToPath(new URL('..', import.meta.url))); const base = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch(); const page = await browser.newPage(); page.on('pageerror', (e) => bad(`script error: ${e}`));
await page.route('**/audio_check_page', (r) => r.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>audio</title><button id="go">go</button>' }));
await page.goto(`${base}/audio_check_page`);
await page.evaluate(async () => {
  let s = 11; Math.random = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; // the same dice every time
  const { Sound, NAMES, MAX_VOICES } = await import('/game/js/audio.js'); const { MATS } = await import('/game/js/audio_fx.js'); const { loudness } = await import('/game/js/audio_synth.js'); const SR = 44100;
  window.T = { Sound, NAMES, MATS, MAX_VOICES, starts: [] }; const real = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (when = 0, ...a) { window.T.starts.push({ when, now: this.context.currentTime }); return real.call(this, when, ...a); };
  document.getElementById('go').onclick = () => { const S = window.T.live = new Sound(); let last = performance.now(); window.T.stall = 0; const watch = () => { const n = performance.now(); window.T.stall = Math.max(window.T.stall, n - last); last = n; if (S.left) setTimeout(watch, 4); }; const t = performance.now(); S.unlock(); S.play('click'); window.T.first = performance.now() - t; last = performance.now(); watch(); };
  const spectrum = (x) => { // share of energy by band, and the middle of it
    const N = 2048; const c = new Float64Array(N); const e = new Float64Array(N / 2); for (let p = 0; p < x.length; p += N) { const re = new Float64Array(N); const im = c.fill(0); for (let i = 0; i < N && p + i < x.length; i++) re[i] = x[p + i]; for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } } for (let l = 2; l <= N; l <<= 1) for (let k = 0; k < l / 2; k++) { const w = (-2 * Math.PI * k) / l; const co = Math.cos(w); const si = Math.sin(w); for (let i = k; i < N; i += l) { const q = i + l / 2; const a = re[q] * co - im[q] * si; const b = re[q] * si + im[q] * co; re[q] = re[i] - a; im[q] = im[i] - b; re[i] += a; im[i] += b; } } for (let k = 1; k < N / 2; k++) e[k] += re[k] * re[k] + im[k] * im[k]; }
    let a = 0; let b = 0; for (let k = 1; k < N / 2; k++) { a += e[k] * k; b += e[k]; } return ((a / b) * SR) / N;
  };
  // Runs `act(sound)` in an offline context; `frames` {n, fn} calls fn(sound, i) 60 times a second of audio time.
  window.offline = async (sec, act, { frames = null, raw = false, sfx = 1, music = 0 } = {}) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(sec * SR), SR); const S = new Sound(); S.offline = true; S.buf = window.T.live.buf; S.vol = { sfx, music }; S.asked = true; S.attach(ctx);
    if (raw) { S.mix.disconnect(); S.mix.gain.value = 1; S.mix.connect(ctx.destination); } if (act) act(S);
    if (frames) for (let i = 0; i < frames.n; i++) ctx.suspend(i / 60).then(() => { frames.fn(S, i); ctx.resume(); });
    const b = await ctx.startRendering(); return { L: b.getChannelData(0), R: b.getChannelData(1), S };
  };
  window.measure = ({ L, R }) => { const n = L.length; const m = new Float32Array(n); let peak = 0; for (let i = 0; i < n; i++) { m[i] = (L[i] + R[i]) / 2; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); } let on = 0; while (on < n && Math.abs(m[on]) < peak * 0.05) on++; let end = n - 1; while (end > 0 && Math.abs(m[end]) < peak * 0.01) end--; const small = m.slice(); for (let z = 0; z < 2; z++) { let x1 = 0; let y1 = 0; for (let i = 0; i < n; i++) { const x = small[i]; y1 = 0.965 * (y1 + x - x1); x1 = x; small[i] = y1; } } return { peak, on: (on / SR) * 1000, len: end / SR, loud: loudness(m, SR), small: loudness(small, SR), hz: spectrum(m) }; };
  window.many = async (sec, act, times = 3) => { const r = []; for (let i = 0; i < times; i++) r.push(window.measure(await window.offline(sec, act))); const pk = r.map((x) => x.peak); const avg = (k) => r.reduce((a, x) => a + x[k], 0) / r.length; return { lo: Math.min(...pk), peak: Math.max(...pk), on: Math.max(...r.map((x) => x.on)), len: avg('len'), loud: avg('loud'), small: avg('small'), hz: avg('hz') }; };
});

// ---------- live: the click, the rendering, the start of every sound ----------
await page.click('#go'); await page.waitForFunction(() => window.T.live.left === 0, null, { timeout: 25000 }).catch(() => bad('the buffers were not ready in 25 s'));
const live = await page.evaluate(async () => {
  const { live: S, NAMES, starts } = window.T; const rows = []; for (const n of NAMES) { starts.length = 0; const t = performance.now(); S.play(n, { sec: 0.2 }); rows.push({ n, ms: performance.now() - t, made: starts.length, late: Math.max(0, ...starts.map((s) => (s.when ? s.when - s.now : 0))) }); }
  starts.length = 0; const t = performance.now(); S.handle(Array.from({ length: 40 }, (_, i) => ({ type: ['snap', 'split', 'hit', 'creak'][i % 4], x: i, y: 0, mat: 'balsa', use: 1.1, f: 900, size: 3 })), { scale: 0.5 }); return { rows, first: window.T.first, stall: window.T.stall, stats: S.stats(), state: S.ctx.state, tune: !!S.tune, frame: starts.length, frameMs: performance.now() - t };
});
if (live.state !== 'running') bad(`the context is ${live.state} after a click`); if (!live.tune) bad('the music did not start');
for (const r of live.rows) { if (!r.made) bad(`${r.n} made no sound`); if (r.late > 0) bad(`${r.n} starts ${(r.late * 1000).toFixed(1)} ms late`); if (r.ms > 8) bad(`${r.n} took ${r.ms.toFixed(1)} ms to start`); }

// ---------- each sound alone ----------
const f = (x, n = 1, w = 7) => x.toFixed(n).padStart(w); const T = {}; const UI = ['click', 'open', 'close', 'place', 'remove', 'cutmark', 'hook', 'delay', 'tape', 'denied', 'page', 'buy', 'cash'];
console.log('sound              peak   onset ms  length s  loud dB  small dB  centre Hz   (loud: loudest 100 ms as ears weigh it; small: the same on laptop speakers)');
const row = (name, r, max) => { T[name] = r; console.log(`${name.padEnd(16)} ${f(r.peak, 2)} ${f(r.on, 1, 9)} ${f(r.len, 2, 9)} ${f(r.loud, 1, 9)} ${f(r.small, 1, 9)} ${f(r.hz, 0, 9)}`); if (r.lo < 0.2 || r.peak > 0.98) bad(`${name} peak ${r.lo.toFixed(2)} to ${r.peak.toFixed(2)}`); if (r.on > 10) bad(`${name} is heard after ${r.on.toFixed(1)} ms`); if (r.len < 0.004 || r.len > max) bad(`${name} lasts ${r.len.toFixed(2)} s`); };
const MAX = { hover: 0.1, click: 0.2, delay: 0.2, place: 0.3, remove: 0.3, denied: 0.4, open: 0.4, close: 0.4, page: 0.5, ending: 7.7, district: 3.1, perfect: 2.7, passed: 1.6, failed: 1.8, cash_big: 1.6 };
for (const [name, o] of [...(await page.evaluate(() => window.T.NAMES)).map((n) => [n, { sec: 1 }]), ['cash_big', { big: true }]]) row(name, await page.evaluate(([n, a, sec]) => window.many(sec, (S) => S.play(n, a), sec > 3 ? 1 : 3), [name === 'cash_big' ? 'cash' : name, o, (MAX[name] || 1.3) + 0.3]), MAX[name] || 1.3);
for (const [label, name, o, max] of [['chain n 6', 'chain', { n: 6 }, 1.3], ['chain n 40', 'chain', { n: 40 }, 1.3], ['delay v 1', 'delay', { v: 1 }, 0.2], ['fuse 3 s', 'fuse', { sec: 3 }, 3.05], ['winch 4 s', 'winch', { sec: 4 }, 4.05]]) { row(label, await page.evaluate(([n, a, sec]) => window.many(sec, (S) => S.play(n, a), 1), [name, o, max + 0.4]), max); if (o.sec && Math.abs(T[label].len - o.sec) > 0.2) bad(`${label} lasts ${T[label].len.toFixed(2)} s`); }
const mats = await page.evaluate(() => window.T.MATS); const ev = (e, sec = 1.4) => page.evaluate(([x, s]) => window.many(s, (S) => S.handle([x], { scale: 0.3 }), 5), [e, sec]);
for (const type of ['snap', 'split', 'hit']) for (const mat of mats) row(`${type} ${mat}`, await ev({ type, mat, x: 0, y: 0, f: 1500, size: 3 }, type === 'split' ? 1.9 : 1.4), 1.8);
for (const type of ['crumple', 'creak', 'blast', 'oops', 'cut']) row(`event ${type}`, await ev({ type, mat: 'card', x: 0, y: 0, use: 1.05, power: 20, radius: 1.5 }), 1.4);

// ---------- balance ----------
const mean = (l, k = 'loud') => l.reduce((a, n) => a + T[n][k], 0) / l.length; const ui = mean(UI); const blast = T['event blast'].loud; const snaps = mean(mats.map((m) => `snap ${m}`)); const fxAvg = mean([...UI, 'stamp', 'plunger', 'passed', 'event blast', 'event creak', 'event oops', ...mats.map((m) => `snap ${m}`)]);
if (blast - ui < 8 || blast - ui > 14) bad(`the interface is ${(blast - ui).toFixed(1)} dB under a blast (about 10 wanted)`); if (T['event creak'].loud < snaps - 3 || T['event creak'].small < -20) bad('creaks are too quiet'); if (T['event blast'].small < snaps) bad('a blast is weak on small speakers');
const hz = (m) => T[`snap ${m}`].hz; if (!(hz('acrylic') > hz('card') && hz('card') > hz('cork') && hz('balsa') > hz('board') * 0.9 && hz('board') > hz('cork') && hz('cork') > hz('lead'))) bad('materials do not sound different enough'); if (T['snap brass'].len < 2 * T['snap balsa'].len) bad('brass does not ring');

// ---------- a big collapse, the rumble, the music ----------
const big = await page.evaluate(async () => {
  const kinds = ['snap', 'split', 'hit', 'creak', 'snap', 'crumple', 'snap', 'split']; const { MATS, MAX_VOICES } = window.T; const out = {};
  const frames = (each) => ({ n: 60, fn: (S, i) => { S.handle(Array.from({ length: 40 }, (_, k) => ({ type: k === 0 && i % 6 === 0 ? 'blast' : k === 1 && i % 20 === 0 ? 'oops' : kinds[k % 8], x: (k * 7) % 40, y: 3, mat: MATS[(k + i) % 7], use: 1.2, f: 2500, size: 4, power: 40, radius: 2 })), { scale: 0.6 }); S.rumble(1); if (each) each(S); } });
  let voices = 0; const m = await window.offline(2, null, { frames: frames((S) => { voices = Math.max(voices, S.voices.length); }) }); out.mix = window.measure(m); out.voices = voices; out.max = MAX_VOICES; const raw = await window.offline(2, null, { frames: frames(), raw: true }); let over = 0; let pre = 0; for (const x of raw.L.subarray(0, 44100)) { const a = Math.abs(x); if (a > 0.97) over++; if (a > pre) pre = a; } out.over = over / 44100; out.pre = pre;
  const take = () => window.offline(1.6, null, { frames: { n: 90, fn: (S, i) => S.rumble(i < 48 ? 0.8 : 0) } }); const ones = []; for (let i = 0; i < 6; i++) ones.push(await take()); const rms = (a, b) => { let e = 0; let n = 0; for (const o of ones) for (const v of o.L.subarray(a * 44100, b * 44100)) { e += v * v; n++; } return 10 * Math.log10(e / n + 1e-12); }; // debris is uneven: six takes
  out.rum = { full: rms(0.3, 0.8), rise: rms(0.03, 0.08), gone: rms(1.1, 1.2), loud: window.measure({ L: ones[0].L.slice(0, 35000), R: ones[0].R.slice(0, 35000) }).loud };
  const tune = (o) => window.offline(8, (S) => { S.startMusic(); }, { music: 1, ...o }); const a = await tune(); const b = await tune({ frames: { n: 300, fn: (S, i) => { if (i > 120) S.rumble(0.7); } }, sfx: 0.0001 }); const part = (x, p, q) => window.measure({ L: x.L.slice(p * 44100, q * 44100), R: x.R.slice(p * 44100, q * 44100) }); out.music = part(a, 1.5, 8); out.duck = part(a, 3, 5).loud - part(b, 3, 5).loud;
  const bed = window.T.live.buf.bed[0].getChannelData(0); let step = 0; for (let i = 1; i < 40000; i++) step = Math.max(step, Math.abs(bed[i] - bed[i - 1])); out.seam = Math.abs(bed[0] - bed[bed.length - 1]) / step; return out;
});
if (big.mix.peak > 0.98) bad(`the stress case clips (${big.mix.peak.toFixed(2)})`); if (big.over > 0.03) bad(`${(big.over * 100).toFixed(1)}% of the stress case is squashed`); if (big.voices > big.max) bad(`${big.voices} voices at once`); if (big.mix.loud < snaps + 2) bad('a big collapse is not louder than one snap');
if (big.rum.full - big.rum.gone < 26) bad('the rumble does not fade in 0.3 s'); if (big.rum.full - big.rum.rise > 6) bad('the rumble rises too slowly'); if (big.seam > 1) bad('the music loop clicks');
const under = fxAvg - big.music.loud; if (under < 11 || under > 17) bad(`the music is ${under.toFixed(1)} dB under the effects (about 14 wanted)`); if (big.duck < 3) bad('the music does not duck');
console.log(`\nbalance: blast ${blast.toFixed(1)} dB, snaps ${snaps.toFixed(1)}, creak ${T['event creak'].loud.toFixed(1)}, interface ${ui.toFixed(1)}, music ${big.music.loud.toFixed(1)} (${under.toFixed(1)} under the effects, ducks ${big.duck.toFixed(1)} dB in a collapse)`);
console.log(`stress (40 events a frame, 60 frames): peak ${big.mix.peak.toFixed(2)}, before the soft clipper ${big.pre.toFixed(2)}, squashed ${(big.over * 100).toFixed(2)}% of the time, loud ${big.mix.loud.toFixed(1)} dB, centre ${big.mix.hz.toFixed(0)} Hz, ${big.voices} voices`);
console.log(`rumble: ${big.rum.loud.toFixed(1)} dB, ${(big.rum.full - big.rum.rise).toFixed(1)} dB from full after 50 ms, ${(big.rum.full - big.rum.gone).toFixed(0)} dB down 0.3 s after it stops`);
console.log(`live: first click ${live.first.toFixed(0)} ms, all ${live.stats.buffers} buffers after ${(live.stats.renderMs / 1000).toFixed(1)} s, ${(live.stats.bytes / 1e6).toFixed(1)} MB, longest page stall ${live.stall.toFixed(0)} ms, slowest play() ${Math.max(...live.rows.map((r) => r.ms)).toFixed(1)} ms, 40 events start ${live.frame} sounds in ${live.frameMs.toFixed(1)} ms`);
await browser.close(); server.close(); console.log(`${fail ? `AUDIO CHECK FAIL (${fail})` : 'AUDIO CHECK PASS'} in ${((Date.now() - began) / 1000).toFixed(0)} s`); process.exit(fail ? 1 : 0);
