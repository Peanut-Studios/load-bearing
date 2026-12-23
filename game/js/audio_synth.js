// The sound workshop: plain sample math on Float32Arrays. No Web Audio and no DOM, so it also runs in Node.
// Every maker adds into `d` at sample rate `sr`; `t` is the start in seconds, `g` the level, tau the decay time.
const TAU = Math.PI * 2;

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const mtof = (m) => 440 * 2 ** ((m - 69) / 12);

// A thump: a sine that drops from f to f1.
export function drop(d, sr, { t = 0, f, f1, bend = 30, tau = 0.08, g = 1, a = 0.001 }) {
  const s = Math.round(t * sr); const n = Math.min(d.length - s, Math.ceil(tau * 7 * sr)); let ph = 0; let e = g; const k = Math.exp(-1 / (tau * sr)); let b = 1; const kb = Math.exp(-bend / sr); const at = Math.max(1, a * sr);
  for (let i = 0; i < n; i++) { ph += (TAU * (f1 + (f - f1) * b)) / sr; b *= kb; e *= k; d[s + i] += Math.sin(ph) * e * (i < at ? i / at : 1); }
}

// Struck material: damped partials [[hz, level, tau], ...].
export function modes(d, sr, list, { t = 0, g = 1 } = {}) {
  const s = Math.round(t * sr);
  for (const [f, lv, tau] of list) {
    if (f > sr * 0.45) continue;
    const n = Math.min(d.length - s, Math.ceil(tau * 7 * sr)); const r = Math.exp(-1 / (tau * sr)); const w = (TAU * f) / sr; const c = 2 * r * Math.cos(w); const r2 = r * r; let y1 = lv * g * Math.sin(w) * r; let y2 = 0;
    for (let i = 1; i < n; i++) { d[s + i] += y1; const y = c * y1 - r2 * y2; y2 = y1; y1 = y; }
  }
}

// Noise through a swept band filter (state variable). q near 0.7 is broad, 4 is whistling. am {hz, depth, jitter} chops it (teeth, tape, fibres).
export function noise(d, sr, r, { t = 0, len, g = 1, f, f1 = f, q = 0.8, a = 0.001, tau = 0, rel = 0.01, mode = 'band', soft = 1.7, am = null }) {
  const s = Math.round(t * sr); const n = Math.min(d.length - s, Math.floor(len * sr)); let lo = 0; let bd = 0; const damp = 1 / q; const at = Math.max(1, a * sr); const rl = Math.max(1, rel * sr); const k = tau ? Math.exp(-1 / (tau * sr)) : 1; let e = g; let F = 0; let S = 1; let s1 = 0; let s2 = 0; let ph = 0; let amv = 1; let hz = am ? am.hz : 0;
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) { const x = i / n; const c = f * (f1 / f) ** x; F = 2 * Math.sin((Math.PI * Math.min(sr / 6.5, c)) / sr); S = 1 - Math.exp((-TAU * Math.min(sr * 0.4, c * soft)) / sr); }
    const x = r() * 2 - 1; lo += F * bd; const hi = x - lo - damp * bd; bd += F * hi;
    if (am) { ph += hz / sr; if (ph >= 1) { ph -= 1; const u = i / n; hz = (am.hz + ((am.hz1 ?? am.hz) - am.hz) * u) * (1 + (r() - 0.5) * (am.jitter ?? 0.3)); amv = 1 - (am.uneven ?? 0.5) * r(); } }
    s1 += S * ((mode === 'low' ? lo : bd * damp) - s1); s2 += S * (s1 - s2); const v = s2 * 1.5; e *= k; // two gentle poles keep paper papery and not fizzy
    d[s + i] += v * e * (i < at ? i / at : 1) * (n - i < rl ? (n - i) / rl : 1) * (am ? 1 - am.depth + am.depth * amv * (1 - ph) ** 2 * 1.8 : 1);
  }
}

// A scatter of tiny ticks: splinters, crumbs, fibres. f and tau are ranges, curve > 1 crowds them at the start.
export function grains(d, sr, r, { t = 0, len, n, g = 1, f = [800, 3000], tau = [0.001, 0.004], curve = 1.6, fade = 0.8 }) {
  for (let k = 0; k < n; k++) {
    const u = r() ** curve; const hz = f[0] * (f[1] / f[0]) ** r(); const ta = tau[0] * (tau[1] / tau[0]) ** r(); const v = g * (1 - fade * u) * (0.25 + 0.75 * r() ** 2);
    modes(d, sr, [[hz, v, ta], [hz * (1.6 + r() * 0.9), v * 0.5, ta * 0.6]], { t: t + u * len });
  }
}

// Stick and slip: a train of tiny releases whose rate wanders from hz to hz1. Run it through body() to make wood groan.
export function slip(d, sr, r, { t = 0, len, hz, hz1, g = 1, rough = 0.35, env = (u) => Math.sin(Math.PI * Math.min(1, u * 0.9 + 0.1)) }) {
  let at = 0; let drift = 0;
  while (at < len) {
    const u = at / len; drift = drift * 0.9 + (r() - 0.5) * rough; const rate = hz * (hz1 / hz) ** u * (1 + drift); const s = Math.round((t + at) * sr); const v = g * env(u) * (0.55 + 0.45 * r()) * (r() < 0.06 ? 0.2 : 1); const n = Math.floor(sr * 0.0012);
    for (let i = 0; i < n && s + i < d.length; i++) d[s + i] += v * (1 - i / n) * (i < 3 ? 1 : -0.35 + 0.3 * (r() - 0.5));
    at += 1 / Math.max(12, rate);
  }
}

// The hollow behind the sound: parallel resonances [[hz, q, level], ...] over a whole buffer, mixed with the dry signal.
export function body(d, sr, list, dry = 0.4, from = 0, to = d.length) {
  const st = list.map(([f, q, g]) => { const w = (TAU * f) / sr; const al = Math.sin(w) / (2 * q); const a0 = 1 + al; return { b: (al / a0) * g, a1: (-2 * Math.cos(w)) / a0, a2: (1 - al) / a0, x1: 0, x2: 0, y1: 0, y2: 0 }; });
  for (let i = from; i < to; i++) { const x = d[i]; let y = x * dry; for (const o of st) { const v = o.b * (x - o.x2) - o.a1 * o.y1 - o.a2 * o.y2; o.x2 = o.x1; o.x1 = x; o.y2 = o.y1; o.y1 = v; y += v; } d[i] = y; }
}

// A ruler flicked over the edge of a table: the free end gets shorter, the note climbs. boing > 0 makes it a spring.
export function twang(d, sr, { t = 0, len, f, f1 = f, g = 1, buzz = 3, boing = 0, wob = 9 }) {
  const s = Math.round(t * sr); const n = Math.min(d.length - s, Math.floor(len * sr)); let ph = 0; let lp = 0;
  for (let i = 0; i < n; i++) { const u = i / n; const x = i / sr; const hz = (f + (f1 - f) * u * u) * (1 + boing * Math.sin(TAU * wob * x) * (1 - u)); ph += (TAU * hz) / sr; const y = Math.sin(ph) + 0.35 * Math.sin(2.02 * ph) ; const v = Math.tanh(buzz * (y + 0.35)) - 0.55; lp += 0.35 * (v - lp); d[s + i] += (lp * 0.5 + y * 0.35) * g * Math.exp(-3.4 * u) * Math.min(1, i / 30) * Math.min(1, (n - i) / 200); }
}

// ---------- instruments (midi note m) ----------
export function marimba(d, sr, { t, m, g = 1 }) { const f = mtof(m); const k = Math.min(1.5, Math.sqrt(262 / f)); modes(d, sr, [[f, 0.8, 0.2 * k], [f * 3.93, 0.22, 0.045 * k], [f * 9.4, 0.07, 0.014], [230, 0.16, 0.008], [1250, 0.1, 0.003]], { t, g }); }
export function vibes(d, sr, { t, m, g = 1, len = 1 }) {
  const f = mtof(m); const s = Math.round(t * sr); const tau = Math.min(1.1, 0.35 + len * 0.55); const n = Math.min(d.length - s, Math.ceil(tau * 4.6 * sr)); const top = f * 4 < sr * 0.45 ? 1 : 0;
  const r1 = Math.exp(-1 / (tau * sr)); const w1 = (TAU * f) / sr; const r2 = Math.exp(-1 / (tau * 0.3 * sr)); const c1 = 2 * r1 * Math.cos(w1); const c2 = 2 * r2 * Math.cos(w1 * 4); const q1 = r1 * r1; const q2 = r2 * r2; let a1 = 0.62 * Math.sin(w1); let a2 = 0; let b1 = 0.13 * top * Math.sin(w1 * 4); let b2 = 0; const tw = (TAU * 4.4) / sr; const e = n - 400;
  let a = g; for (let i = 0; i < n; i++) { if ((i & 15) === 0) a = g * (0.82 + 0.18 * Math.cos(tw * i)); d[s + i] += (a1 + b1) * a * (i < 60 ? i / 60 : i > e ? (n - i) / 400 : 1); const y = c1 * a1 - q1 * a2; a2 = a1; a1 = y; const z = c2 * b1 - q2 * b2; b2 = b1; b1 = z; }
  modes(d, sr, [[f * 10.2, 0.03, 0.03], [520, 0.05, 0.006]], { t, g });
}
export function kalimba(d, sr, { t, m, g = 1 }) { const f = mtof(m); modes(d, sr, [[f, 0.7, 0.32], [f * 2.01, 0.1, 0.2], [f * 5.4, 0.18, 0.05], [f * 9.1, 0.05, 0.015], [310, 0.25, 0.007], [2400, 0.18, 0.002]], { t, g }); }
export function bass(d, sr, r, { t, m, g = 1, len = 1 }) {
  const f = mtof(m); const s = Math.round(t * sr); const n = Math.min(d.length - s, Math.floor((len + 0.12) * sr)); const rel = 0.09 * sr; const A = [1, 0.75, 0.45, 0.26, 0.13, 0.07]; const T = [0.9, 0.6, 0.36, 0.22, 0.15, 0.1]; const E = A.map((x) => x * g * 0.5); const K = T.map((x) => Math.exp(-1 / (x * sr))); let ph = 0;
  for (let i = 0; i < n; i++) { const hz = f * (1 + 0.012 * Math.exp(-i / (0.03 * sr))); ph += (TAU * hz) / sr; let y = 0; for (let k = 0; k < 6; k++) { y += Math.sin(ph * (k + 1) * (1 + k * 0.0006)) * E[k]; E[k] *= K[k]; } d[s + i] += y * Math.min(1, i / (0.005 * sr)) * Math.min(1, (n - i) / rel); }
  grains(d, sr, r, { t, len: 0.012, n: 4, g: g * 0.16, f: [500, 1500], tau: [0.002, 0.005], fade: 0 });
}

// ---------- finishing ----------
// A few early reflections off the bench and the wall, baked in: a close microphone in a small room, at no cost while playing.
export function room(d, sr, amt = 0.2) {
  const taps = [[0.0071, 0.9], [0.0127, -0.7], [0.0193, 0.6], [0.0289, 0.45], [0.0411, -0.35], [0.0563, 0.25]].map(([s, g]) => [Math.round(s * sr), g * amt]); const dry = d.slice(); let lp = 0;
  for (let i = taps[0][0]; i < d.length; i++) { let y = 0; for (const [k, g] of taps) if (i >= k) y += dry[i - k] * g; lp += 0.4 * (y - lp); d[i] += lp; }
}

function shelf(sr) { // the two filters of the LUFS measure (how loud ears find it)
  const f = Math.tan((Math.PI * 1681.97) / sr); const V = 10 ** (4 / 20); const Vb = V ** 0.4996; const Q = 0.7072; const a0 = 1 + f / Q + f * f; const h = Math.tan((Math.PI * 38.14) / sr); const q2 = 0.5003; const c0 = 1 + h / q2 + h * h;
  return [[(V + (Vb * f) / Q + f * f) / a0, (2 * (f * f - V)) / a0, (V - (Vb * f) / Q + f * f) / a0, (2 * (f * f - 1)) / a0, (1 - f / Q + f * f) / a0], [1, -2, 1, (2 * (h * h - 1)) / c0, (1 - h / q2 + h * h) / c0]];
}
// The loudest 100 ms, in dB, as ears weigh it.
export function loudness(d, sr) {
  const [p, q] = shelf(sr); let a1 = 0; let a2 = 0; let b1 = 0; let b2 = 0; const hop = Math.floor(sr * 0.025); let acc = 0; const e = [];
  for (let i = 0; i < d.length; i++) { const x = d[i]; const y = p[0] * x + a1; a1 = p[1] * x - p[3] * y + a2; a2 = p[2] * x - p[4] * y; const z = y + b1; b1 = -2 * y - q[3] * z + b2; b2 = y - q[4] * z; acc += z * z; if ((i + 1) % hop === 0) { e.push(acc); acc = 0; } }
  e.push(acc); let best = 1e-12; for (let i = 0; i < e.length; i++) best = Math.max(best, e[i] + (e[i + 1] || 0) + (e[i + 2] || 0) + (e[i + 3] || 0)); return 10 * Math.log10(best / (hop * 4));
}
export function peakOf(d) { let p = 0; for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > p) p = a; } return p; }

// Sets the loudness (dB) and rounds off what would go over the cap; a short fade at the end.
export function finish(d, sr, { loud = -16, cap = 0.9, hp = 30 }) {
  let x1 = 0; let y1 = 0; const k = 1 - (TAU * hp) / sr; for (let i = 0; i < d.length; i++) { const x = d[i]; y1 = k * (y1 + x - x1); x1 = x; d[i] = y1; }
  const g = 10 ** ((loud - loudness(d, sr)) / 20); const knee = cap * 0.6; const span = cap - knee;
  for (let i = 0; i < d.length; i++) { const x = d[i] * g; const a = Math.abs(x); d[i] = a <= knee ? x : Math.sign(x) * (knee + span * Math.tanh((a - knee) / span)); }
  const f = Math.min(d.length, Math.floor(sr * 0.012)); for (let i = 0; i < f; i++) d[d.length - 1 - i] *= i / f;
}
// Makes [from, to) loop without a click: the end is faded into what comes just before `from`.
export function seam(d, from, to, x) { for (let i = 0; i < x; i++) { const u = i / x; const a = Math.cos((u * Math.PI) / 2); const b = Math.sin((u * Math.PI) / 2); d[to - x + i] = d[to - x + i] * a + d[from - x + i] * b; } }
