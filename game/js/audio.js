// All sound. Every effect is rendered into buffers ahead of time (audio_worker.js, recipes in audio_fx.js, tune in audio_music.js)
// and only played back here with start(0), so a sound begins at the moment of the action.
//   effects, rumble -> sfx  \
//   music -> duck -> music  -> soft clipper (no lookahead, never over 0.97) -> speakers
import { FX, MATS, PLUCK } from './audio_fx.js';
import { FX_JOBS, MUSIC_JOBS, renderJob, finishJob } from './audio_jobs.js';
import { LOOP } from './audio_music.js';

export const NAMES = ['hover', 'click', 'open', 'close', 'place', 'remove', 'cutmark', 'hook', 'ballready', 'delay', 'tape', 'denied', 'plunger', 'fuse', 'winch', 'swing', 'saw', 'chain', 'cash', 'stamp', 'passed', 'failed', 'perfect', 'buy', 'hire', 'unlock', 'page', 'district', 'ending'];
export const MAX_VOICES = 24; // breaking pieces at once
const MUSIC_LEVEL = 0.255; const CEIL = 0.97; const KNEE = 0.72; const DRIVE = 4;
const TUNED = new Set(['chain', 'passed', 'failed', 'perfect', 'buy', 'unlock', 'district', 'ending']); // in the key of the music: never shifted by chance
const DUCKS = { passed: 1.4, failed: 1.7, perfect: 2.3, district: 2.6, ending: 6.5, unlock: 0.9 }; // the music steps back this long
const GAP = { hover: 0.045, delay: 0.025, click: 0.03 };
const clamp = (x, a = 0, b = 1) => (x > a ? (x < b ? x : b) : a); // NaN becomes a
const CURVE = (() => { const n = 8193; const c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = ((i / (n - 1)) * 2 - 1) * DRIVE; const a = Math.abs(x); c[i] = Math.sign(x) * (a <= KNEE ? a : KNEE + (CEIL - KNEE) * Math.tanh((a - KNEE) / (CEIL - KNEE))); } return c; })();
const NONE = { stop() {} };

export class Sound {
  constructor() { this.ctx = null; this.vol = { sfx: 1, music: 0.7 }; this.buf = {}; this.voices = []; this.last = {}; this.pick = {}; this.slow = false; this.scale = 0.3; this.held = false; this.left = 0; this.born = 0; this.noise = -9; this.minX = Infinity; this.maxX = -Infinity; }

  // Call it inside a click. The first call makes the context and starts rendering; later calls wake a context the browser put to sleep.
  unlock() {
    this.held = false; if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext; if (!AC) return;
    try { this.attach(new AC({ latencyHint: 'interactive' })); } catch { this.ctx = null; return; }
    this.born = performance.now(); if (this.ctx.state !== 'running') this.ctx.resume(); this.need('click'); this.render(FX_JOBS); if (this.vol.music > 0) this.wantMusic();
  }
  attach(ctx) {
    this.ctx = ctx; const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    const clip = ctx.createWaveShaper(); clip.curve = CURVE; clip.connect(ctx.destination); this.mix = gain(1 / DRIVE, clip); // the shaper only knows -1 to 1, so the mix goes in smaller
    this.sfx = gain(this.vol.sfx ** 1.5, this.mix); this.music = gain(this.vol.music ** 1.5 * MUSIC_LEVEL, this.mix); this.duck = gain(1, this.music);
  }
  setVolume({ sfx, music } = {}) {
    if (sfx !== undefined) this.vol.sfx = clamp(sfx); if (music !== undefined) this.vol.music = clamp(music); if (!this.ctx) return; const t = this.ctx.currentTime;
    this.sfx.gain.setTargetAtTime(this.vol.sfx ** 1.5, t, 0.015); this.music.gain.setTargetAtTime(this.vol.music ** 1.5 * MUSIC_LEVEL, t, 0.03);
    if (this.vol.music > 0) this.wantMusic(); else this.stopMusic();
  }
  suspend() { this.held = true; if (this.ctx) this.ctx.suspend(); }
  resume() { this.held = false; if (this.ctx) this.ctx.resume(); }

  // ---------- buffers ----------
  take({ name, v, sr, chs }) { const b = new AudioBuffer({ length: chs[0].length, numberOfChannels: chs.length, sampleRate: sr }); chs.forEach((c, i) => b.copyToChannel(c, i)); (this.buf[name] ||= [])[v] ||= b; }
  has(name, v) { return !!(this.buf[name] && this.buf[name][v]); }
  need(name) { if (!this.has(name, 0)) this.take(finishJob(renderJob(name, 0))); } // asked for before its turn: a few milliseconds, once
  render(jobs) {
    this.left += jobs.length; const start = performance.now(); const got = (o) => { this.take(o); this.left--; this.renderMs = performance.now() - start; if (o.name === 'bed' || o.name === 'vibes' || o.name === 'marimba') this.startMusic(); };
    let w = null; let heard = 0; const slices = () => { if (!w) return; w.terminate(); w = null; this.slices(jobs.slice(heard), got); };
    try {
      w = new Worker(new URL('./audio_worker.js', import.meta.url), { type: 'module' }); const patience = setTimeout(() => { if (!heard) slices(); }, 6000);
      w.onmessage = (e) => { if (!w) return; if (e.data.done) { w.terminate(); w = null; return; } heard++; clearTimeout(patience); got(e.data); }; w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); clearTimeout(patience); slices(); }; w.postMessage(jobs);
    } catch { w = null; this.slices(jobs, got); }
  }
  slices(jobs, got) { // no worker: a few milliseconds of work, then the page gets its turn
    const list = jobs.slice(); let it = null; const run = () => { const end = performance.now() + 5; while (performance.now() < end) { if (!it) { const j = list.shift(); if (!j) return; it = renderJob(...j); } const s = it.next(); if (s.done) { got(s.value); it = null; } } setTimeout(run, 6); }; run();
  }

  // ---------- playing ----------
  can() { return !!this.ctx && !this.held && this.vol.sfx > 0 && (this.ctx.state === 'running' || !!this.offline || performance.now() - this.born < 1500); }
  variant(name) { // never the same take twice in a row
    const n = FX[name].v; let v = Math.floor(Math.random() * n); if (n > 1 && v === this.pick[name]) v = (v + 1) % n; if (!this.has(name, v)) { this.need(name); v = 0; } this.pick[name] = v; return this.buf[name][v];
  }
  start(name, { g = 1, rate = 1, pan = 0, late = 0 } = {}) {
    const c = this.ctx; const s = c.createBufferSource(); s.buffer = this.variant(name); s.playbackRate.value = rate; const e = c.createGain(); e.gain.value = g; s.connect(e);
    if (Math.abs(pan) > 0.04) { const p = c.createStereoPanner(); p.pan.value = pan; e.connect(p); p.connect(this.sfx); } else e.connect(this.sfx);
    s.start(late ? c.currentTime + late : 0); return { s, e, end: c.currentTime + late + s.buffer.duration / rate };
  }

  // The interface and the tools. o.g changes the level, o.rate the pitch. fuse and winch last o.sec and return something with stop().
  play(name, o = {}) {
    if (!this.can() || !NAMES.includes(name)) return NONE; const t = this.ctx.currentTime; if (t - (this.last[name] ?? -9) < (GAP[name] ?? 0.02) && t > 0) return NONE; this.last[name] = t;
    let g = o.g ?? 1; let rate = (o.rate ?? 1) * (TUNED.has(name) ? 1 : 0.97 + Math.random() * 0.06); let key = name;
    if (name === 'cash' && o.big) key = 'cash_big';
    if (name === 'delay') rate = 0.84 * 2 ** (clamp(o.v ?? 0.3) * 1.1);
    if (name === 'chain') return this.chain(o.n ?? 1, g);
    if (DUCKS[name]) this.step(0.28, DUCKS[name]);
    if (FX[key].loop) return this.hold(key, Math.max(0.12, o.sec ?? 1.4), g, rate);
    const v = this.start(key, { g, rate }); return { stop: () => this.hush(v) };
  }
  chain(n, g) { // climbs the pentatonic scale of the tune for three octaves, then circles at the top
    let i = Math.max(0, Math.round(n) - 1); if (i > 14) i = 10 + (i % 5); const st = 12 * Math.floor(i / 5) + [0, 2, 4, 7, 9][i % 5]; const v = st < 7 ? 0 : st < 19 ? 1 : 2; this.need('chain'); const b = this.has('chain', v) ? v : 0;
    const s = this.ctx.createBufferSource(); s.buffer = this.buf.chain[b]; s.playbackRate.value = 2 ** ((65 + st - PLUCK[b]) / 12); const e = this.ctx.createGain(); e.gain.value = g * (1 - 0.012 * i); s.connect(e); e.connect(this.sfx); s.start(0); return { stop: () => this.hush({ s, e }) };
  }
  hold(name, sec, g, rate) {
    const c = this.ctx; const t = c.currentTime; const s = c.createBufferSource(); s.buffer = this.variant(name); [s.loopStart, s.loopEnd] = FX[name].loop; s.loop = true; s.playbackRate.value = rate; const e = c.createGain(); e.gain.value = g; s.connect(e); e.connect(this.sfx); s.start(0);
    const end = (at, x) => { e.gain.setValueAtTime(g, at); e.gain.linearRampToValueAtTime(0, at + x); if (name === 'winch') { s.playbackRate.setValueAtTime(rate, at); s.playbackRate.linearRampToValueAtTime(rate * 0.45, at + x); } s.stop(at + x + 0.02); }; const x = Math.min(sec * 0.4, name === 'winch' ? 0.18 : 0.07); end(t + sec - x, x);
    return { stop: () => { const now = c.currentTime; if (now > t + sec - x) return; e.gain.cancelScheduledValues(now); s.playbackRate.cancelScheduledValues(now); end(now, 0.05); } };
  }
  hush({ s, e }) { const t = this.ctx.currentTime; e.gain.setTargetAtTime(0, t, 0.006); try { s.stop(t + 0.04); } catch { /* over already */ } }

  // ---------- a collapse ----------
  // One breaking piece. Louder things push out quieter ones when all voices are busy; the more is going on, the less each one weighs.
  piece(name, pri, g, rate, x, late) {
    const t = this.ctx.currentTime; if (this.voices.length >= MAX_VOICES) { let k = 0; for (let i = 1; i < this.voices.length; i++) if (this.voices[i].pri < this.voices[k].pri) k = i; const v = this.voices[k]; if (v.pri > pri || (v.pri === pri && t - v.t < 0.12)) return; this.hush(v); this.voices.splice(k, 1); }
    const span = Math.max(4, (this.maxX - this.minX) / 2); const pan = x === undefined ? 0 : clamp((x - (this.minX + this.maxX) / 2) / span, -1, 1) * 0.4; const busy = pri > 7 ? 1 : 1 / Math.sqrt(1 + this.voices.length / 3.5);
    const v = this.start(name, { g: g * busy, rate: rate * (this.slow ? 0.56 : 1), pan, late }); v.pri = pri; v.t = t; this.voices.push(v);
  }
  handle(events, { scale = this.scale, slow = false } = {}) {
    this.scale = clamp(scale); this.slow = !!slow; if (!events || !events.length || !this.can()) return; const t = this.ctx.currentTime; this.voices = this.voices.filter((v) => v.end > t);
    const by = {}; if (t - this.noise > 3) { this.minX = Infinity; this.maxX = -Infinity; } for (const e of events) { (by[e.type] ||= []).push(e); if (Number.isFinite(e.x)) { this.minX = Math.min(this.minX, e.x); this.maxX = Math.max(this.maxX, e.x); } }
    const low = 1.14 - 0.42 * this.scale; const rnd = Math.random; const mat = (m) => (MATS.includes(m) ? m : 'balsa'); let first = t - this.noise > 0.05;
    // The first sound of a quiet moment starts at once; in the thick of it they are strewn over the frame, or 60 frames a second would hum.
    const go = (name, pri, g, rate, x) => { this.piece(name, pri, g, rate * low * (0.9 + rnd() * 0.2), x, first || pri > 6 ? 0 : rnd() * 0.015); first = false; this.noise = t; };
    const some = (type, n, gap, fn) => { const l = by[type]; if (!l || t - (this.last[type] ?? -9) < gap) return; this.last[type] = t; const more = 1 + 0.12 * Math.log2(Math.max(1, l.length / n)); for (let i = 0; i < Math.min(n, l.length); i++) { const k = i + Math.floor(rnd() * (l.length - i)); [l[i], l[k]] = [l[k], l[i]]; fn(l[i], more, i); } };
    some('blast', 2, 0.02, (e, more, i) => go('blast', 9, (i || this.voices.some((v) => v.pri === 9 && t - v.t < 0.35) ? 0.62 : 1) * clamp(0.75 + (e.power || 10) / 120, 0.8, 1), clamp(1.12 - (e.power || 10) / 260, 0.88, 1.1), e.x));
    some('oops', 1, 0.15, (e) => go('oops', 8, 0.95, 1 / low, e.x));
    const heavy = events.length >= 9; if (heavy && t - (this.last.crunch ?? -9) > (this.slow ? 0.2 : 0.11)) { this.last.crunch = t; const e = events[Math.floor(rnd() * events.length)]; const m = mat(e.mat); go(`crunch_${m === 'cork' || m === 'lead' || m === 'brass' ? 'board' : m === 'acrylic' ? 'card' : m}`, 6, clamp(0.55 + events.length / 80, 0.6, 1), 1, e.x); }
    some('split', 2, 0.02, (e, more) => go(`split_${mat(e.mat)}`, 5, 0.85 * more, clamp(1.2 - (e.size || 3) * 0.045, 0.75, 1.15), e.x));
    some('snap', heavy ? 2 : 3, 0.012, (e, more, i) => go(`snap_${mat(e.mat)}`, 4, (i ? 0.6 : 0.85) * more, 1, e.x));
    some('crumple', 1, 0.05, (e) => go('crumple', 4, 0.8, 1, e.x));
    some('hit', 1, 0.03, (e) => go(`hit_${mat(e.mat)}`, 3, clamp(0.45 + 0.2 * Math.log10(Math.max(1, (e.f || 300) / 100)), 0.45, 1), 1, e.x));
    if (by.gone) { by.gone = by.gone.filter((e) => e.how !== 'gone'); if (by.gone.length) some('gone', 1, 0.04, (e) => go(`snap_${mat(e.body && e.body.mat)}`, 3, 0.7, 0.92, e.x)); }
    some('cut', 1, 0.03, (e) => go('snip', 3, 1, 1, e.x));
    // A groan is for the quiet before: in the middle of the roar it would only be a drone.
    some('creak', 1, this.slow ? 0.22 : 0.13, (e) => { if (this.voices.length > 9 || this.voices.filter((v) => v.creak).length > 2) return; const n = this.voices.length; go('creak', 7, clamp(0.7 + 0.3 * ((e.use || 1) - 0.9), 0.85, 1.1), 1.02, e.x); if (this.voices.length > n) this.voices[n].creak = true; });
  }

  // The bed under a collapse. Safe to call every frame; if the calls stop, it dies away by itself.
  rumble(level) {
    const l = clamp(level); if (!this.can()) return; const c = this.ctx; const t = c.currentTime;
    if (!this.bed) { if (!l || !this.has('bed_low', 0) || !this.has('bed_crackle', 0)) return; this.bed = ['bed_low', 'bed_crackle'].map((name) => { const s = c.createBufferSource(); s.buffer = this.buf[name][0]; s.loop = true; [s.loopStart, s.loopEnd] = FX[name].loop; const e = c.createGain(); e.gain.value = 0; s.connect(e); e.connect(this.sfx); s.start(0, 0.4 + Math.random() * 2.5); return { s, e }; }); this.bedL = 0; }
    const [lo, hi] = this.bed; const rate = (1.12 - 0.4 * this.scale) * (this.slow ? 0.6 : 1); const x = l > this.bedL ? 0.012 : 0.07; this.bedL = l;
    for (const [q, g] of [[lo, 0.75 * l], [hi, 0.95 * l ** 1.3]]) { const a = q.e.gain; a.cancelScheduledValues(t); a.setTargetAtTime(g, t, x); if (l) a.setTargetAtTime(0, t + 0.5, 0.07); q.s.playbackRate.setTargetAtTime(rate, t, 0.03); }
    if (l > 0.3) this.step(0.55, 0.4); clearTimeout(this.bedTimer); if (!this.offline) this.bedTimer = setTimeout(() => { if (this.bed) for (const q of this.bed) q.s.stop(); this.bed = null; }, l ? 1500 : 600);
  }

  // ---------- music ----------
  step(to, sec) { const a = this.duck.gain; const t = this.ctx.currentTime; if (this.duckTo < to && t < this.duckEnd) return; this.duckTo = to; this.duckEnd = t + sec; a.cancelScheduledValues(t); a.setTargetAtTime(to, t, 0.06); a.setTargetAtTime(1, t + sec, 0.5); } // the music steps back for a while
  wantMusic() { if (this.asked) { this.startMusic(); return; } this.asked = true; this.render(MUSIC_JOBS); }
  startMusic() {
    if (this.tune || !this.ctx || this.vol.music <= 0 || !this.has('bed', 0) || !this.has('vibes', 0) || !this.has('marimba', 0)) return;
    const c = this.ctx; const out = c.createGain(); out.connect(this.duck); const t0 = c.currentTime + 0.03; out.gain.setValueAtTime(0, t0); out.gain.linearRampToValueAtTime(1, t0 + 1.2); const bed = c.createBufferSource(); bed.buffer = this.buf.bed[0]; bed.loop = true; bed.connect(out); bed.start(t0); const len = bed.buffer.duration || LOOP; const me = this.tune = { out, live: [bed] };
    // Three rounds: vibraphone, marimba, then only bass and brushes. The next three are lined up while the quiet round plays.
    const lay = (from) => { if (this.tune !== me) return; me.live.length = 1; [['vibes', 0, 0.22], ['marimba', 1, -0.2]].forEach(([name, k, pan]) => { const s = c.createBufferSource(); s.buffer = this.buf[name][0]; const p = c.createStereoPanner(); p.pan.value = pan; s.connect(p); p.connect(out); s.start(from + k * len); me.live.push(s); if (k) s.onended = () => lay(from + 3 * len); }); }; lay(t0);
  }
  stopMusic() { const m = this.tune; if (!m) return; this.tune = null; const t = this.ctx.currentTime; for (const s of m.live) { s.onended = null; s.stop(t + 0.2); } setTimeout(() => m.out.disconnect(), 400); }

  stats() { const all = Object.values(this.buf).flat().filter(Boolean); return { buffers: all.length, bytes: all.reduce((a, b) => a + b.length * b.numberOfChannels * 4, 0), renderMs: this.renderMs || 0, left: this.left }; }
}
