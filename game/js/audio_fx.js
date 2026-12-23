// The recipes for every effect: small real materials close to a microphone. Pure: runs in Node.
// FX[name] = { v variants, sec length, loud (dB, loudest 100 ms), cap highest peak, make(d, sr, r, v) }
import { drop, modes, noise, grains, slip, body, twang, marimba, vibes, kalimba, bass, room, seam, rng, finish, peakOf } from './audio_synth.js';

export const FX = {};
const def = (name, o, make) => { FX[name] = { v: 1, cap: 0.88, ...o, make }; };
const WOOD = [[430, 3, 0.5], [1080, 4, 0.8], [2250, 5, 0.6], [3700, 5, 0.3]]; // a hollow stick
const BOX = [[165, 2, 0.8], [390, 3, 0.7], [880, 3, 0.45]]; // a cardboard box
const vary = (r, x, by) => x * (1 + (r() * 2 - 1) * by);

// ---------- pieces used in several sounds ----------
// The dry crack of a stick: a few fibres give, then it lets go, then loose splinters.
function crack(d, sr, r, { t = 0, g = 1, f = 760, fibres = 9, tail = 0.09 }) {
  grains(d, sr, r, { t, len: 0.005, n: 4, g: g * 0.7, f: [1600, 4800], tau: [0.0006, 0.0018], fade: 0 });
  const k = t + 0.003; modes(d, sr, [[f, 0.9, 0.013], [f * 2.27, 0.8, 0.008], [f * 3.9, 0.6, 0.0045], [f * 6.1, 0.35, 0.0025], [f * 0.42, 0.55, 0.018]], { t: k, g });
  noise(d, sr, r, { t: k, len: 0.03, g: g * 0.9, f: 3200, q: 0.7, tau: 0.004 });
  grains(d, sr, r, { t: k + 0.012, len: tail, n: fibres, g: g * 0.6, f: [1100, 4200], tau: [0.0008, 0.004] });
}
// Paper fibres letting go.
const tear = (d, sr, r, { t = 0, len = 0.14, g = 1, f = 1700, f1 = 3000 }) => { noise(d, sr, r, { t, len, g, f, f1, q: 0.9, a: 0.002, rel: 0.03, am: { hz: 420, hz1: 760, depth: 0.9, jitter: 1.4, uneven: 0.95 } }); grains(d, sr, r, { t, len, n: Math.round(len * 160), g: g * 0.55, f: [1500, 5200], tau: [0.0004, 0.0012], curve: 1, fade: 0.3 }); };
// A sheet that flaps down.
const flap = (d, sr, r, { t, g = 1, f = 210 }) => { noise(d, sr, r, { t, len: 0.07, g: g * 1.3, f: f * 3, f1: f * 1.6, q: 0.8, a: 0.003, tau: 0.016 }); drop(d, sr, { t, f: f * 1.2, f1: f * 0.7, tau: 0.016, g: g * 0.55, bend: 50 }); };
const thud = (d, sr, r, { t = 0, g = 1, f = 150, f1 = 62, tau = 0.06, slap = 1300 }) => { drop(d, sr, { t, f, f1, tau, g, bend: 34 }); drop(d, sr, { t, f: f * 2.1, f1: f1 * 2.4, tau: tau * 0.45, g: g * 0.45, bend: 40 }); noise(d, sr, r, { t, len: 0.05, g: g * 0.9, f: slap, q: 0.7, tau: 0.008, mode: 'low' }); };
const knock = (d, sr, { t = 0, g = 1, f = 620, tau = 0.014 }) => modes(d, sr, [[f, 1, tau], [f * 1.83, 0.5, tau * 0.6], [f * 3.1, 0.3, tau * 0.3], [f * 0.46, 0.5, tau * 1.3]], { t, g });
const coin = (d, sr, r, { t, g = 1, f = 3300 }) => { for (const [at, k] of [[0, 1], [0.045 + r() * 0.02, 0.5], [0.08 + r() * 0.03, 0.28]]) modes(d, sr, [[f, 0.5, 0.05], [f * 1.54, 0.4, 0.04], [f * 2.37, 0.2, 0.02], [900, 0.3, 0.004]], { t: t + at, g: g * k }); };
const bell = (d, sr, { t, f, g = 1, tau = 0.4 }) => modes(d, sr, [[f, 0.6, tau], [f * 2.76, 0.25, tau * 0.4], [f * 5.4, 0.1, tau * 0.12], [f * 1.003, 0.4, tau]], { t, g });
const swish = (d, sr, r, o) => noise(d, sr, r, { q: 0.8, a: 0.004, rel: 0.05, am: { hz: 95, depth: 0.35, jitter: 1 }, ...o });

// ---------- what breaks: per material ----------
const SNAP = {
  balsa(d, sr, r, k) { crack(d, sr, r, { f: vary(r, 760, 0.16) / k, fibres: 8 * k, tail: 0.08 * k }); body(d, sr, WOOD, 0.6); },
  card(d, sr, r, k) { drop(d, sr, { f: 260, f1: 130, tau: 0.012 * k, g: 0.55 }); tear(d, sr, r, { len: vary(r, 0.12, 0.2) * k, g: 1 }); flap(d, sr, r, { t: 0.09 * k, g: 0.55, f: vary(r, 190, 0.15) }); if (k > 1) flap(d, sr, r, { t: 0.2, g: 0.35, f: 160 }); body(d, sr, BOX, 0.75); },
  cork(d, sr, r, k) { drop(d, sr, { f: 230 / k, f1: 118 / k, tau: 0.02 * k, g: 0.9 }); noise(d, sr, r, { len: 0.06, g: 0.9, f: 620, q: 0.8, tau: 0.012 * k, mode: 'low' }); grains(d, sr, r, { t: 0.004, len: 0.17 * k, n: 26 * k, g: 0.75, f: [340, 1500], tau: [0.0015, 0.005], curve: 1.5 }); },
  board(d, sr, r, k) { const f = vary(r, 330, 0.12) / k; modes(d, sr, [[f, 0.9, 0.016 * k], [f * 1.72, 0.7, 0.012], [f * 2.9, 0.5, 0.007]], {}); noise(d, sr, r, { len: 0.05, g: 0.8, f: 2100, f1: 900, q: 0.7, tau: 0.007 }); grains(d, sr, r, { t: 0.004, len: 0.13 * k, n: 34 * k, g: 0.5, f: [1900, 4600], tau: [0.0004, 0.0012], curve: 1.4 }); noise(d, sr, r, { t: 0.012, len: 0.11 * k, g: 0.32, f: 2600, f1: 1500, q: 0.9, tau: 0.045, am: { hz: 300, depth: 0.9, jitter: 1.5 } }); },
  acrylic(d, sr, r, k) { const f = vary(r, 2500, 0.14) / k; modes(d, sr, [[f, 0.7, 0.035], [f * 1.63, 0.5, 0.024], [f * 2.41, 0.28, 0.014], [f * 0.41, 0.8, 0.009]], {}); noise(d, sr, r, { len: 0.03, g: 0.6, f: 4200, q: 0.7, tau: 0.003 }); const n = Math.round(9 * k * k); for (let i = 0; i < n; i++) { const u = r() ** 1.5; const h = 2300 * 2.1 ** r(); modes(d, sr, [[h, 0.45, 0.012 + r() * 0.02], [h * 1.71, 0.2, 0.009]], { t: 0.02 + u * 0.24 * k, g: (1 - u * 0.75) * (0.4 + r() * 0.6) }); } },
  brass(d, sr, r, k) { const f = vary(r, 560, 0.12) / k; for (const [t, g] of [[0, 1], [vary(r, 0.12, 0.2), 0.32], [vary(r, 0.2, 0.1), 0.14]]) modes(d, sr, [[f, 0.55, 0.3 * k], [f * 1.005, 0.3, 0.26 * k], [f * 2.76, 0.5, 0.2 * k], [f * 5.4, 0.26, 0.09], [f * 8.9, 0.1, 0.03], [f * 1.68, 0.25, 0.13], [f * 0.3, 0.6, 0.02]], { t, g }); noise(d, sr, r, { len: 0.02, g: 0.7, f: 3000, q: 0.7, tau: 0.003 }); },
  lead(d, sr, r, k) { thud(d, sr, r, { f: 130 / k, f1: 58, tau: 0.05 * k, slap: 700 }); modes(d, sr, [[245, 0.6, 0.028], [410, 0.4, 0.018], [905, 0.2, 0.008]], {}); },
};
export const MATS = Object.keys(SNAP);
const LEN = { balsa: 0.22, card: 0.32, cork: 0.3, board: 0.26, acrylic: 0.42, brass: 0.95, lead: 0.4 };
const LOUD = { balsa: -15.5, card: -16.5, cork: -16, board: -15.5, acrylic: -18, brass: -17.5, lead: -15 };
for (const m of MATS) {
  const common = m === 'balsa' || m === 'card' || m === 'board' || m === 'cork';
  def(`snap_${m}`, { v: common ? 5 : 3, sec: LEN[m], loud: LOUD[m] }, (d, sr, r) => { SNAP[m](d, sr, r, 1); room(d, sr, 0.18); });
  // A whole piece breaks in two: a little groan inside the crack, a deeper body, more debris.
  def(`split_${m}`, { v: common ? 3 : 2, sec: LEN[m] * 1.5 + 0.1, loud: LOUD[m] + 2 }, (d, sr, r) => {
    SNAP[m](d, sr, r, 1.4);
    if (m === 'balsa' || m === 'board') { const at = d.length; const w = new Float32Array(at); slip(w, sr, r, { len: 0.075, hz: 110, hz1: 260, g: 1.2, env: (u) => 1 - u * 0.5 }); body(w, sr, WOOD, 0.1); for (let i = 0; i < at; i++) d[i] += w[i]; crack(d, sr, r, { t: 0.066 + r() * 0.03, g: 0.7, f: vary(r, m === 'balsa' ? 540 : 390, 0.1), fibres: 12, tail: 0.16 }); }
    drop(d, sr, { f: 190, f1: 98, tau: 0.03, g: m === 'card' ? 0.3 : 0.55 }); room(d, sr, 0.22);
  });
  // A hard knock without a break.
  def(`hit_${m}`, { v: 2, sec: m === 'brass' ? 0.6 : 0.24, loud: LOUD[m] - 0.7 }, (d, sr, r) => {
    if (m === 'brass') modes(d, sr, [[470, 0.6, 0.17], [1297, 0.4, 0.1], [2540, 0.2, 0.04], [160, 0.7, 0.02]], {}); else if (m === 'acrylic') modes(d, sr, [[1500, 0.6, 0.02], [2900, 0.4, 0.014], [400, 0.8, 0.012]], {}); else if (m === 'card') { flap(d, sr, r, { t: 0, f: 330, g: 1.6 }); grains(d, sr, r, { len: 0.03, n: 8, g: 0.6, f: [800, 2400], tau: [0.001, 0.003] }); body(d, sr, BOX, 0.6); } else knock(d, sr, { f: vary(r, { balsa: 640, cork: 260, board: 360, lead: 210 }[m], 0.1), tau: m === 'balsa' ? 0.014 : 0.02 });
    thud(d, sr, r, { g: 0.5, f: 170, f1: 90, tau: 0.028, slap: 900 }); grains(d, sr, r, { t: 0.01, len: 0.1, n: 7, g: 0.2, f: [700, 2600], tau: [0.001, 0.003] }); room(d, sr, 0.2);
  });
}
// Many pieces at once: one thick crunch, so a big frame is one roar and not forty clicks.
for (const m of ['balsa', 'card', 'board']) def(`crunch_${m}`, { v: 3, sec: 0.6, loud: -13 }, (d, sr, r) => {
  for (let i = 0; i < 9; i++) { const u = i ? r() ** 1.4 : 0; const g = 1 - u * 0.65; const t = u * 0.36; if (m === 'card') { tear(d, sr, r, { t, len: 0.08 + r() * 0.08, g: g * 0.8, f: 1300 + r() * 700 }); if (i % 2) flap(d, sr, r, { t: t + 0.03, g: g * 0.7, f: 150 + r() * 80 }); } else crack(d, sr, r, { t, g: g * (0.5 + r() * 0.5), f: (m === 'balsa' ? 520 : 300) * (0.8 + r() * 0.8), fibres: 5, tail: 0.1 }); }
  drop(d, sr, { f: 140, f1: 70, tau: 0.06, g: 0.7 }); body(d, sr, m === 'card' ? BOX : WOOD, 0.6); room(d, sr, 0.25);
});
// A panel folds up: one long tear, folds, and it lies down.
def('crumple', { v: 3, sec: 0.62, loud: -16 }, (d, sr, r) => { tear(d, sr, r, { len: 0.26, g: 0.8, f: 1200, f1: 2300 }); let t = 0; for (let i = 0; i < 4; i++) { flap(d, sr, r, { t, g: 0.9 - i * 0.15, f: 240 - i * 25 }); grains(d, sr, r, { t, len: 0.05, n: 9, g: 0.5, f: [900, 3400], tau: [0.0005, 0.002] }); t += 0.07 + r() * 0.05; } body(d, sr, BOX, 0.7); room(d, sr, 0.2); });
def('snip', { v: 2, sec: 0.12, loud: -20 }, (d, sr, r) => { knock(d, sr, { f: 1250, tau: 0.008 }); grains(d, sr, r, { len: 0.03, n: 6, g: 0.6, f: [2000, 5000], tau: [0.0005, 0.0015] }); });

// The suspense: wood that is about to go. Slip and stick through the resonances of a stick, with a small tick when it starts.
const CREAKS = [[62, 104, 0.62], [96, 70, 0.7], [128, 215, 0.5], [48, 82, 0.85], [84, 150, 0.42], [170, 120, 0.55]];
def('creak', { v: CREAKS.length, sec: 1.0, loud: -13, cap: 0.9 }, (d, sr, r, v) => {
  const [hz, hz1, len] = CREAKS[v]; const up = hz1 > hz;
  slip(d, sr, r, { len, hz, hz1, g: 1, rough: 0.3, env: (u) => (u < 0.05 ? 0.75 : 0.42 + 0.58 * Math.sin(Math.PI * (up ? u ** 1.4 : u ** 0.7))) * (u > 0.93 ? (1 - u) / 0.07 : 1) });
  const k = vary(r, 1, 0.12); body(d, sr, [[290 * k, 7, 1.3], [640 * k, 11, 1.6], [1130 * k, 13, 1.5], [1870 * k, 12, 1.0], [2900 * k, 10, 0.55]], 0.05);
  if (up) grains(d, sr, r, { t: len, len: 0.05, n: 5, g: 0.4, f: [1200, 3600], tau: [0.0008, 0.003] }); room(d, sr, 0.3);
});

// A charge under cotton wool: deep, short, and a handful of paper after it.
def('blast', { v: 3, sec: 1.15, loud: -7.5, cap: 0.95 }, (d, sr, r) => {
  const k = vary(r, 1, 0.08); drop(d, sr, { f: 210 * k, f1: 52, bend: 20, tau: 0.12, g: 0.75, a: 0.002 }); drop(d, sr, { f: 470 * k, f1: 175 * k, bend: 24, tau: 0.06, g: 0.8 }); modes(d, sr, [[285 * k, 0.45, 0.05], [415 * k, 0.35, 0.035], [640 * k, 0.25, 0.02]], {});
  noise(d, sr, r, { len: 0.4, g: 1.5, f: 900, f1: 240, q: 0.7, a: 0.002, tau: 0.055, mode: 'low' }); noise(d, sr, r, { len: 0.12, g: 0.6, f: 1100, q: 0.7, tau: 0.018 });
  for (let i = 0; i < d.length; i++) d[i] = Math.tanh(d[i] * 1.7);
  grains(d, sr, r, { t: 0.03, len: 0.75, n: 80, g: 0.34, f: [900, 3600], tau: [0.0006, 0.0025], curve: 1.8 }); tear(d, sr, r, { t: 0.05, len: 0.24, g: 0.22, f: 1400, f1: 900 }); flap(d, sr, r, { t: 0.24, g: 0.25, f: 220 }); room(d, sr, 0.25);
});

// Something of the neighbour's: a small pot gives up, a spring says so, one shard keeps bouncing.
def('oops', { v: 3, sec: 0.95, loud: -13.5 }, (d, sr, r, v) => {
  const f = [1150, 880, 1420][v]; modes(d, sr, [[f, 0.7, 0.03], [f * 1.61, 0.5, 0.022], [f * 2.47, 0.35, 0.013], [f * 0.45, 0.6, 0.012]], {}); noise(d, sr, r, { len: 0.04, g: 0.6, f: 2600, q: 0.7, tau: 0.006 });
  for (let i = 0; i < 9; i++) modes(d, sr, [[f * (1.2 + r() * 1.9), 0.35, 0.012 + r() * 0.012]], { t: 0.015 + r() * 0.13, g: 0.4 + r() * 0.6 });
  twang(d, sr, { t: 0.1, len: 0.62, f: [205, 240, 180][v], f1: [120, 150, 270][v], g: 0.62, buzz: 1.6, boing: 0.22, wob: [11, 13, 9][v] });
  let t = 0.34; let gap = 0.13; for (let i = 0; i < 6; i++) { modes(d, sr, [[f * 1.9, 0.3, 0.012], [f * 3.1, 0.15, 0.007]], { t, g: 0.8 * 0.76 ** i }); t += gap; gap *= 0.72; } room(d, sr, 0.2);
});

// ---------- the page ----------
def('hover', { v: 2, sec: 0.06, loud: -31, cap: 0.4 }, (d, sr, r) => { modes(d, sr, [[1900, 0.7, 0.004], [3300, 0.4, 0.002], [720, 0.5, 0.005]], {}); grains(d, sr, r, { len: 0.008, n: 3, g: 0.3, f: [2200, 4200], tau: [0.0004, 0.001] }); });
def('click', { v: 2, sec: 0.1, loud: -20 }, (d, sr) => { knock(d, sr, { f: 940, tau: 0.009 }); drop(d, sr, { f: 260, f1: 170, tau: 0.012, g: 0.6 }); knock(d, sr, { t: 0.026, f: 1500, tau: 0.004, g: 0.25 }); room(d, sr, 0.15); });
def('open', { sec: 0.3, loud: -20.5 }, (d, sr, r) => { knock(d, sr, { f: 700, tau: 0.006, g: 0.4 }); swish(d, sr, r, { len: 0.15, g: 0.9, f: 900, f1: 2700 }); knock(d, sr, { t: 0.13, f: 820, tau: 0.01, g: 0.8 }); flap(d, sr, r, { t: 0.13, g: 0.4, f: 230 }); room(d, sr, 0.15); });
def('close', { sec: 0.28, loud: -21 }, (d, sr, r) => { knock(d, sr, { f: 620, tau: 0.006, g: 0.4 }); swish(d, sr, r, { len: 0.13, g: 0.9, f: 2500, f1: 800 }); knock(d, sr, { t: 0.11, f: 500, tau: 0.012, g: 0.9 }); flap(d, sr, r, { t: 0.11, g: 0.5, f: 180 }); room(d, sr, 0.15); });
def('page', { v: 2, sec: 0.42, loud: -21 }, (d, sr, r) => { swish(d, sr, r, { len: 0.27, g: 1, f: 1300, f1: 3000, am: { hz: 60, hz1: 120, depth: 0.55, jitter: 1.2 } }); grains(d, sr, r, { len: 0.24, n: 16, g: 0.35, f: [1400, 4200], tau: [0.0005, 0.0018], curve: 1, fade: 0.2 }); flap(d, sr, r, { t: 0.25, g: 0.9, f: 210 }); room(d, sr, 0.12); });
def('denied', { sec: 0.34, loud: -18.5 }, (d, sr, r) => { for (const [t, f, g] of [[0, 300, 1], [0.12, 226, 1]]) { modes(d, sr, [[f, 1, 0.03], [f * 1.52, 0.5, 0.02], [f * 2.9, 0.35, 0.008]], { t, g }); drop(d, sr, { t, f: f * 0.8, f1: f * 0.5, tau: 0.03, g: g * 0.6 }); noise(d, sr, r, { t, len: 0.02, g: g * 0.5, f: 1500, tau: 0.004 }); } room(d, sr, 0.15); });
// A pin into cork: the point goes in with a squeak of cork, the head stops with a tick.
def('place', { v: 3, sec: 0.2, loud: -16.5 }, (d, sr, r) => { drop(d, sr, { f: vary(r, 330, 0.06), f1: 150, tau: 0.024, g: 1, bend: 60 }); noise(d, sr, r, { len: 0.03, g: 0.7, f: 900, f1: 500, q: 1.2, tau: 0.009 }); grains(d, sr, r, { len: 0.03, n: 8, g: 0.45, f: [700, 2100], tau: [0.001, 0.003] }); modes(d, sr, [[2650, 0.35, 0.011], [4100, 0.2, 0.007], [980, 0.6, 0.006]], { t: 0.022 }); room(d, sr, 0.15); });
def('remove', { v: 2, sec: 0.2, loud: -18.5 }, (d, sr, r) => { drop(d, sr, { f: 260, f1: 640, bend: 45, tau: 0.018, g: 0.9 }); grains(d, sr, r, { len: 0.03, n: 8, g: 0.4, f: [800, 2200], tau: [0.001, 0.003] }); modes(d, sr, [[2300, 0.3, 0.012], [3700, 0.15, 0.008]], { t: 0.035 }); knock(d, sr, { t: 0.09, f: 1300, tau: 0.006, g: 0.35 }); room(d, sr, 0.15); });
// The knife scores a line twice.
def('cutmark', { v: 2, sec: 0.3, loud: -20 }, (d, sr, r) => { for (const [t, l, f] of [[0, 0.09, 2600], [0.125, 0.11, 3100]]) { noise(d, sr, r, { t, len: l, g: 1, f, f1: f * 1.35, q: 1.6, a: 0.003, rel: 0.02, am: { hz: 240, depth: 0.7, jitter: 1 } }); noise(d, sr, r, { t, len: l, g: 0.5, f: 700, q: 1.5, a: 0.003, rel: 0.02 }); } knock(d, sr, { t: 0.24, f: 1500, tau: 0.005, g: 0.5 }); room(d, sr, 0.12); });
def('hook', { sec: 0.62, loud: -17.5 }, (d, sr, r) => { modes(d, sr, [[1240, 0.5, 0.05], [2090, 0.4, 0.035], [3410, 0.2, 0.02], [420, 0.6, 0.012]], {}); for (let i = 0; i < 9; i++) { const t = 0.1 + i * 0.038 - i * i * 0.0012; knock(d, sr, { t, f: 1500 + i * 45, tau: 0.004, g: 0.45 }); modes(d, sr, [[3000 + i * 60, 0.12, 0.006]], { t }); } modes(d, sr, [[880, 0.5, 0.05], [1510, 0.3, 0.03], [240, 0.7, 0.025]], { t: 0.42 }); noise(d, sr, r, { t: 0.09, len: 0.32, g: 0.14, f: 2300, q: 1.2, rel: 0.05 }); room(d, sr, 0.18); });
def('ballready', { sec: 0.95, loud: -15 }, (d, sr, r) => { for (const [t, f, g] of [[0, 1700, 0.9], [0.075, 2080, 0.6], [0.14, 1560, 0.75], [0.22, 1890, 0.5]]) modes(d, sr, [[f, 0.4, 0.035], [f * 1.57, 0.3, 0.02], [f * 0.5, 0.3, 0.012]], { t, g }); thud(d, sr, r, { t: 0.31, f: 160, f1: 55, tau: 0.09, g: 1.1, slap: 800 }); modes(d, sr, [[310, 0.4, 0.09], [523, 0.25, 0.06], [842, 0.12, 0.04]], { t: 0.31 }); slip(d, sr, r, { t: 0.42, len: 0.3, hz: 46, hz1: 34, g: 0.12 }); room(d, sr, 0.2); });
def('delay', { v: 2, sec: 0.1, loud: -21 }, (d, sr) => { modes(d, sr, [[1050, 0.8, 0.009], [2140, 0.6, 0.006], [3600, 0.3, 0.003], [520, 0.5, 0.012]], {}); modes(d, sr, [[1400, 0.25, 0.005], [2900, 0.18, 0.003]], { t: 0.03 }); });
// Load tape: pulled off the roll, bitten off.
def('tape', { v: 2, sec: 0.5, loud: -18 }, (d, sr, r) => { noise(d, sr, r, { len: 0.36, g: 1, f: 1500, f1: 2700, q: 0.9, a: 0.003, rel: 0.01, am: { hz: 110, hz1: 260, depth: 0.85, jitter: 0.5 } }); noise(d, sr, r, { len: 0.36, g: 0.5, f: 420, f1: 700, q: 2, a: 0.003, rel: 0.01, am: { hz: 110, hz1: 260, depth: 0.8, jitter: 0.5 } }); crack(d, sr, r, { t: 0.365, g: 0.5, f: 1100, fibres: 5, tail: 0.04 }); room(d, sr, 0.12); });
// The T-handle: seven teeth going down, faster and faster, then the clunk at PLUNGE seconds.
export const PLUNGE = 0.21;
def('plunger', { sec: 0.62, loud: -11.5, cap: 0.9 }, (d, sr, r) => { for (let i = 0; i < 7; i++) { const t = PLUNGE * (1 - (1 - i / 7.4) ** 1.5); knock(d, sr, { t, f: 880 + i * 55, tau: 0.006, g: 0.42 + i * 0.03 }); modes(d, sr, [[2500 + i * 90, 0.16, 0.009]], { t }); } noise(d, sr, r, { len: PLUNGE, g: 0.2, f: 500, f1: 900, q: 1.5, a: 0.004 }); thud(d, sr, r, { t: PLUNGE, f: 175, f1: 66, tau: 0.075, g: 1.35, slap: 1500 }); knock(d, sr, { t: PLUNGE, f: 430, tau: 0.032, g: 1.25 }); modes(d, sr, [[1330, 0.25, 0.05], [2210, 0.14, 0.03]], { t: PLUNGE + 0.004 }); knock(d, sr, { t: PLUNGE + 0.085, f: 720, tau: 0.01, g: 0.25 }); room(d, sr, 0.22); });
// Loops: [from, to] in seconds repeats until the page's o.sec is over.
def('fuse', { sec: 2.2, loud: -21, loop: [0.4, 2.15] }, (d, sr, r) => { modes(d, sr, [[1500, 0.5, 0.004]], {}); noise(d, sr, r, { len: 0.3, g: 0.9, f: 1500, f1: 3600, q: 0.7, a: 0.004, tau: 0.09 }); noise(d, sr, r, { len: 2.2, g: 0.42, f: 3700, q: 0.8, a: 0.02, am: { hz: 70, depth: 0.4, jitter: 1.6, uneven: 0.8 } }); noise(d, sr, r, { len: 2.2, g: 0.16, f: 1300, q: 1, a: 0.02 }); grains(d, sr, r, { len: 2.18, n: 190, g: 0.6, f: [1800, 5600], tau: [0.0004, 0.0014], curve: 1, fade: 0 }); seam(d, Math.round(0.4 * sr), Math.round(2.15 * sr), Math.round(0.1 * sr)); });
def('winch', { sec: 1.62, loud: -18, loop: [0.6, 1.6] }, (d, sr, r) => {
  let p = 0; const n = d.length; for (let i = 0; i < n; i++) { const x = i / sr; const f = 90 - 45 * Math.exp(-x * 14); p += f / sr; const w = (p % 1) * 2 - 1; const w2 = ((p * 2.0) % 1) * 2 - 1; d[i] += (w * 0.5 + w2 * 0.3 + Math.sin(p * 6.2832 * 8) * 0.14) * Math.min(1, 0.35 + x * 8) * (0.85 + 0.15 * Math.sin(6.2832 * 6 * x)); }
  noise(d, sr, r, { len: 1.62, g: 0.25, f: 1600, q: 1, a: 0.03, am: { hz: 90, depth: 0.5 } }); body(d, sr, [[210, 2, 0.8], [540, 3, 0.9], [1250, 4, 0.5]], 0.16);
  knock(d, sr, { f: 800, tau: 0.01, g: 0.6 }); for (let i = 0; i * (1 / 14) < 1.6; i++) knock(d, sr, { t: 0.02 + i / 14, f: 1250 + (i % 2) * 160, tau: 0.004, g: 0.3 }); seam(d, Math.round(0.6 * sr), Math.round(1.6 * sr), Math.round(0.05 * sr));
});
def('swing', { sec: 1.15, loud: -14.5 }, (d, sr, r) => { knock(d, sr, { f: 420, tau: 0.02, g: 0.5 }); slip(d, sr, r, { len: 0.3, hz: 52, hz1: 78, g: 0.22 }); noise(d, sr, r, { len: 0.55, g: 1.1, f: 170, f1: 760, q: 1.5, a: 0.34, rel: 0.02 }); noise(d, sr, r, { t: 0.53, len: 0.55, g: 1.1, f: 760, f1: 180, q: 1.5, a: 0.02, rel: 0.42 }); drop(d, sr, { t: 0.25, f: 70, f1: 105, bend: 5, tau: 0.2, g: 0.35, a: 0.15 }); room(d, sr, 0.15); });
def('saw', { v: 2, sec: 1.05, loud: -16.5 }, (d, sr, r) => { let t = 0; for (let i = 0; i < 5; i++) { const l = 0.15 - i * 0.006; const up = i % 2; for (const [f, g, q] of [[up ? 2300 : 1750, 0.8, 1.1], [up ? 780 : 600, 0.55, 2.4]]) noise(d, sr, r, { t, len: l, g: g * (i ? 1 : 0.9), f, f1: f * (up ? 1.3 : 0.8), q, a: i ? 0.02 : 0.004, rel: 0.04, am: { hz: up ? 175 : 140, hz1: up ? 140 : 180, depth: 0.85, jitter: 0.25, uneven: 0.4 } }); t += l + 0.022; } crack(d, sr, r, { t: 0.83, g: 0.6, f: 700, fibres: 5, tail: 0.05 }); knock(d, sr, { t: 0.92, f: 520, tau: 0.016, g: 0.5 }); room(d, sr, 0.18); });
def('stamp', { v: 2, sec: 0.6, loud: -9.5, cap: 0.93 }, (d, sr, r) => { thud(d, sr, r, { f: 205, f1: 66, tau: 0.065, g: 1, slap: 1900 }); knock(d, sr, { f: 365, tau: 0.034, g: 1.25 }); knock(d, sr, { t: 0.004, f: 900, tau: 0.008, g: 0.4 }); noise(d, sr, r, { len: 0.09, g: 0.7, f: 420, q: 0.8, tau: 0.02, mode: 'low' }); noise(d, sr, r, { t: 0.17, len: 0.05, g: 0.16, f: 1700, f1: 2900, q: 1.4, a: 0.01, rel: 0.02 }); knock(d, sr, { t: 0.225, f: 1100, tau: 0.006, g: 0.12 }); room(d, sr, 0.3); });

// ---------- money and people ----------
// The till: key, bell, and coins into a wooden drawer.
def('cash', { v: 2, sec: 0.75, loud: -17 }, (d, sr, r) => { knock(d, sr, { f: 760, tau: 0.01, g: 0.8 }); bell(d, sr, { t: 0.03, f: 2093, g: 0.55, tau: 0.16 }); for (let i = 0; i < 4; i++) coin(d, sr, r, { t: 0.09 + i * 0.05 + r() * 0.02, g: 0.4, f: 2700 + r() * 1400 }); room(d, sr, 0.18); });
def('cash_big', { sec: 1.5, loud: -14.5 }, (d, sr, r) => { knock(d, sr, { f: 640, tau: 0.014, g: 1 }); thud(d, sr, r, { t: 0.03, f: 150, f1: 80, tau: 0.04, g: 0.7 }); bell(d, sr, { t: 0.05, f: 2093, g: 0.6, tau: 0.35 }); bell(d, sr, { t: 0.13, f: 2637, g: 0.6, tau: 0.4 }); for (let i = 0; i < 16; i++) coin(d, sr, r, { t: 0.14 + (i / 16) ** 1.1 * 0.75 + r() * 0.03, g: 0.42 * (1 - i / 26), f: 2500 + r() * 1700 }); knock(d, sr, { t: 1.02, f: 420, tau: 0.02, g: 0.6 }); room(d, sr, 0.2); });
def('buy', { sec: 0.7, loud: -15.5 }, (d, sr, r) => { knock(d, sr, { f: 560, tau: 0.014, g: 0.9 }); noise(d, sr, r, { t: 0.01, len: 0.09, g: 0.4, f: 700, f1: 1200, q: 1.3, a: 0.004, rel: 0.03 }); kalimba(d, sr, { t: 0.05, m: 72, g: 0.7 }); kalimba(d, sr, { t: 0.13, m: 77, g: 0.8 }); knock(d, sr, { t: 0.13, f: 900, tau: 0.008, g: 0.3 }); coin(d, sr, r, { t: 0.16, g: 0.2 }); room(d, sr, 0.2); });
// Somebody whistles for work and two hammers answer.
def('hire', { sec: 0.95, loud: -15.5 }, (d, sr, r) => { let p = 0; const n = Math.floor(0.42 * sr); for (let i = 0; i < n; i++) { const x = i / sr; const f = x < 0.16 ? 1150 + 750 * (x / 0.16) ** 1.5 : x < 0.2 ? 1350 : 1350 + 500 * Math.sin(Math.min(1, (x - 0.2) / 0.22) * Math.PI) ** 0.8; p += (6.2832 * f) / sr; const e = x < 0.17 ? Math.min(1, x / 0.004) * Math.min(1, (0.17 - x) / 0.015) : x < 0.2 ? 0 : Math.min(1, (x - 0.2) / 0.012) * Math.min(1, (0.42 - x) / 0.06); d[i] += Math.sin(p) * e * 0.42; } noise(d, sr, r, { len: 0.42, g: 0.07, f: 2000, q: 1.5, rel: 0.05 }); for (const [t, f] of [[0.5, 640], [0.65, 760]]) { knock(d, sr, { t, f, tau: 0.018, g: 0.95 }); thud(d, sr, r, { t, f: 200, f1: 110, tau: 0.03, g: 0.5 }); } room(d, sr, 0.25); });
def('unlock', { sec: 1.1, loud: -15.5 }, (d, sr, r) => { knock(d, sr, { f: 900, tau: 0.007, g: 0.35 }); noise(d, sr, r, { len: 0.13, g: 0.6, f: 1700, f1: 3000, q: 1.2, a: 0.003, am: { hz: 260, depth: 0.7 } }); flap(d, sr, r, { t: 0.14, g: 0.8, f: 200 }); [65, 69, 72, 77].forEach((m, i) => { kalimba(d, sr, { t: 0.16 + i * 0.085, m, g: 0.55 + i * 0.07 }); marimba(d, sr, { t: 0.16 + i * 0.085, m: m - 12, g: 0.35 }); }); room(d, sr, 0.25); });
// Plucked notes for combos: three octaves are pitched from these.
export const PLUCK = [65, 77, 89]; // F4, F5, F6
def('chain', { v: 3, sec: 1.1, loud: -14.5 }, (d, sr, r, v) => { kalimba(d, sr, { t: 0, m: PLUCK[v] }); kalimba(d, sr, { t: 0.055, m: PLUCK[v] + 12, g: 0.3 }); knock(d, sr, { f: 500, tau: 0.008, g: 0.3 }); room(d, sr, 0.22); });

// ---------- results (all in F, the key of the music) ----------
const jig = (d, sr, list, g = 1) => { for (const [t, m, k = 1] of list) { marimba(d, sr, { t, m, g: g * k }); vibes(d, sr, { t, m, g: g * k * 0.3, len: 0.4 }); } };
def('passed', { sec: 1.5, loud: -14 }, (d, sr, r) => { knock(d, sr, { f: 600, tau: 0.012, g: 0.5 }); jig(d, sr, [[0, 65], [0.13, 69], [0.26, 72], [0.46, 74, 0.8], [0.56, 77, 1.1]], 0.75); bass(d, sr, r, { t: 0, m: 41, len: 0.4, g: 0.6 }); bass(d, sr, r, { t: 0.56, m: 41, len: 0.7, g: 0.7 }); knock(d, sr, { t: 0.74, f: 780, tau: 0.01, g: 0.5 }); room(d, sr, 0.25); });
// The ruler sighs three times, and one last bit falls off.
def('failed', { sec: 1.75, loud: -15 }, (d, sr, r) => { for (const [t, f, l] of [[0, 349.2, 0.24], [0.27, 329.6, 0.24], [0.54, 311.1, 0.62]]) { twang(d, sr, { t, len: l, f, f1: t > 0.5 ? 236 : f * 0.97, g: 0.6, buzz: 2.2, boing: t > 0.5 ? 0.05 : 0, wob: 7 }); marimba(d, sr, { t, m: t === 0 ? 53 : t < 0.5 ? 52 : 51, g: 0.5 }); } let t = 1.2; let gap = 0.12; for (let i = 0; i < 6; i++) { knock(d, sr, { t, f: 980, tau: 0.007, g: 0.5 * 0.75 ** i }); t += gap; gap *= 0.72; } grains(d, sr, r, { t: 1.2, len: 0.1, n: 5, g: 0.1 }); room(d, sr, 0.22); });
def('perfect', { sec: 2.6, loud: -11.5, cap: 0.92 }, function* (d, sr, r) {
  for (const [t, g] of [[0, 0.8], [0.17, 0.9], [0.34, 1.2]]) { thud(d, sr, r, { t, f: 180, f1: 64, tau: 0.06, g, slap: 1600 }); knock(d, sr, { t, f: 360, tau: 0.02, g: g * 0.6 }); } yield;
  jig(d, sr, [[0.34, 65], [0.34, 69, 0.8], [0.44, 72], [0.54, 77], [0.64, 81], [0.74, 84, 1.1]], 0.65); yield; for (let i = 0; i < 9; i++) { kalimba(d, sr, { t: 0.95 + i * 0.045, m: [77, 79, 81, 84, 86, 89, 91, 93, 96][i], g: 0.32 }); if (i % 3 === 0) yield; } vibes(d, sr, { t: 1.38, m: 89, g: 0.5, len: 1.2 }); vibes(d, sr, { t: 1.38, m: 81, g: 0.4, len: 1.2 }); yield; bass(d, sr, r, { t: 0.34, m: 41, len: 0.9, g: 0.7 }); bass(d, sr, r, { t: 1.38, m: 29, len: 1, g: 0.7 }); bell(d, sr, { t: 1.38, f: 2793, g: 0.14, tau: 0.4 }); yield; room(d, sr, 0.28);
});
// A new sheet is unrolled over the table and taped down.
def('district', { sec: 3.0, loud: -13 }, function* (d, sr, r) {
  knock(d, sr, { f: 520, tau: 0.012, g: 0.5 }); noise(d, sr, r, { len: 0.62, g: 0.9, f: 900, f1: 2400, q: 0.8, a: 0.004, rel: 0.12, am: { hz: 38, hz1: 85, depth: 0.55, jitter: 0.8 } }); flap(d, sr, r, { t: 0.62, g: 1.1, f: 190 }); thud(d, sr, r, { t: 0.62, f: 150, f1: 70, tau: 0.05, g: 0.8 }); yield;
  jig(d, sr, [[0.68, 60, 0.7], [0.82, 65, 0.8], [0.96, 69, 0.9], [1.1, 72], [1.3, 70, 0.8], [1.43, 74, 0.9], [1.6, 77, 1.1]], 0.75); yield; for (const m of [65, 69, 72]) vibes(d, sr, { t: 1.6, m, g: 0.26, len: 1.3 }); yield; bass(d, sr, r, { t: 0.68, m: 41, len: 0.55, g: 0.7 }); bass(d, sr, r, { t: 1.3, m: 36, len: 0.28, g: 0.6 }); bass(d, sr, r, { t: 1.6, m: 41, len: 1.1, g: 0.8 }); yield; room(d, sr, 0.28);
});
// The last building is down: a full cadence, one big stamp, and it rains paper.
def('ending', { sec: 7.6, loud: -11.5, cap: 0.92 }, function* (d, sr, r) {
  const q = 0.36; const lead = [[0, 65], [0.5, 69], [1, 72], [2, 74, 0.9], [2.5, 72, 0.8], [3, 77, 1.1], [4, 82], [4.5, 81, 0.9], [5, 79, 0.9], [6, 77], [6.5, 74, 0.9], [7, 76], [8, 77, 1.2]];
  for (const [b, m, k = 1] of lead) { jig(d, sr, [[b * q, m, k]], 0.6); yield; }
  const chords = [[0, [53, 57, 60, 64]], [2, [50, 57, 60, 65]], [4, [46, 58, 62, 65]], [6, [48, 58, 64, 67]], [8, [53, 60, 65, 69, 72]], [10, [53, 65, 69, 74, 79]]]; for (const [b, ms] of chords) { for (const m of ms.slice(1)) vibes(d, sr, { t: b * q, m, g: 0.17, len: b < 8 ? 0.8 : 2 }); bass(d, sr, r, { t: b * q, m: ms[0] - 12, len: b < 8 ? 0.6 : 0.68, g: 0.6 }); yield; }
  const end = 8 * q; thud(d, sr, r, { t: end, f: 180, f1: 58, tau: 0.09, g: 1.3, slap: 1500 }); knock(d, sr, { t: end, f: 350, tau: 0.024, g: 0.8 }); yield; for (let i = 0; i < 10; i++) { kalimba(d, sr, { t: end + 0.1 + i * 0.06, m: [77, 81, 84, 86, 89, 93, 96, 98, 101, 105][i], g: 0.22 }); if (i % 3 === 0) yield; }
  grains(d, sr, r, { t: end, len: 3.6, n: 150, g: 0.16, f: [1100, 3800], tau: [0.0006, 0.003], curve: 1.3 }); yield; for (let i = 0; i < 8; i++) flap(d, sr, r, { t: end + 0.5 + i * 0.36 + r() * 0.12, g: 0.13, f: 200 + r() * 120 }); room(d, sr, 0.3);
});

// ---------- the bed of a collapse: two loops, a low tumble and a dry crackle on top (stereo: rendered twice with other dice) ----------
def('bed_low', { v: 1, stereo: true, sec: 3.6, loud: -14, loop: [0.4, 3.5], cap: 0.8 }, function* (d, sr, r) { noise(d, sr, r, { len: 3.6, g: 1.6, f: 210, q: 0.7, mode: 'low' }); yield; noise(d, sr, r, { len: 3.6, g: 0.8, f: 480, q: 0.9, am: { hz: 17, depth: 0.7, jitter: 1.2 } }); yield; for (let i = 0; i < 46; i++) { drop(d, sr, { t: r() * 3.5, f: 130 + r() * 90, f1: 60 + r() * 30, tau: 0.02 + r() * 0.035, g: 0.25 + r() * 0.45 }); if (i % 12 === 0) yield; } seam(d, Math.round(0.4 * sr), Math.round(3.5 * sr), Math.round(0.25 * sr)); });
def('bed_crackle', { v: 1, stereo: true, sec: 3.6, loud: -14, loop: [0.4, 3.5], cap: 0.85 }, function* (d, sr, r) { for (let i = 0; i < 6; i++) { grains(d, sr, r, { len: 3.55, n: 120, g: 0.7, f: [520, 3600], tau: [0.0008, 0.006], curve: 1, fade: 0 }); yield; } for (let i = 0; i < 34; i++) { knock(d, sr, { t: r() * 3.5, f: 380 + r() * 800, tau: 0.006 + r() * 0.012, g: 0.3 + r() * 0.5 }); if (i % 10 === 0) yield; } noise(d, sr, r, { len: 3.6, g: 0.12, f: 1500, q: 0.7, am: { hz: 130, depth: 0.9, jitter: 1.8 } }); seam(d, Math.round(0.4 * sr), Math.round(3.5 * sr), Math.round(0.25 * sr)); });

// The order of rendering: what can be heard first comes first.
const FIRST = ['click', 'hover', 'open', 'close', 'page', 'place', 'remove', 'denied', 'delay', 'plunger', 'blast', 'snap_balsa', 'snap_card', 'snap_board', 'creak', 'bed_crackle', 'bed_low', 'split_balsa', 'crumple', 'snap_cork', 'crunch_balsa', 'cash', 'stamp', 'passed', 'failed', 'chain'];
export const ORDER = [...FIRST, ...Object.keys(FX).filter((k) => !FIRST.includes(k))];

// Renders one variant. A generator: it stops for breath now and then, so the page can render without a stall when there is no worker.
export function* renderFx(name, v, sr) {
  const o = FX[name]; const d = new Float32Array(Math.round(o.sec * sr)); let seed = v * 977 + 7; for (let i = 0; i < name.length; i++) seed = (seed * 31 + name.charCodeAt(i)) >>> 0;
  const it = o.make(d, sr, rng(seed), v); if (it && it.next) yield* it; yield; finish(d, sr, o); if (o.loop) return d;
  let e = d.length; const quiet = peakOf(d) * 0.0008; while (e > 1 && Math.abs(d[e - 1]) < quiet) e--; return d.slice(0, Math.min(d.length, e + 64));
}
