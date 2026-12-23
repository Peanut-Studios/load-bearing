// The workshop tune: 92 bpm, F major, swung, all our own. Pure: runs in Node.
// Three takes of 16 bars over the same chords: 'bed' (upright bass, brushes made of pencils, tape and a ruler, a few soft chords) loops for ever;
// 'vibes' and 'marimba' are two tunes laid on top. audio.js plays vibes, marimba, then a round with no tune, so ears get a rest.
import { noise, modes, grains, drop, twang, marimba, vibes, bass, rng, loudness } from './audio_synth.js';

export const BPM = 92; const BEAT = 60 / BPM; export const BARS = 16; export const LOOP = BARS * 4 * BEAT;
const SWING = 0.64; const TAIL = 2.4;
// beat 1.5 is the swung "and" of beat 1
const at = (bar, beat) => { const b = Math.floor(beat); const f = beat - b; return (bar * 4 + b + (f === 0.5 ? SWING : f)) * BEAT; };

// F | Dm | Gm | C7 | F | Am D7 | Gm C7 | F | Bb | Bdim | F/C | D7 | Gm | C7 | F D7 | Gm C7
const BASS = [[[0, 41], [2, 36]], [[0, 38], [2, 45], [3.5, 44]], [[0, 43], [2, 38], [3.5, 38]], [[0, 36], [1, 40], [2, 43], [3, 40]], [[0, 41], [2, 48], [3.5, 46]], [[0, 45], [1.5, 40], [2, 38], [3.5, 42]], [[0, 43], [2, 36], [3.5, 40]], [[0, 41], [1.5, 36], [2, 41], [3, 45]], [[0, 46], [2, 41], [3.5, 46]], [[0, 47], [2, 41], [3.5, 47]], [[0, 48], [2, 45], [3.5, 43]], [[0, 42], [1, 45], [2, 38], [3, 42]], [[0, 43], [2, 46]], [[0, 48], [1, 46], [2, 43], [3, 40]], [[0, 41], [2, 38], [3.5, 42]], [[0, 43], [1.5, 38], [2, 36], [3, 40]]];
const COMP = [[[57, 64]], [[60, 65]], [[58, 65]], [[58, 64]], [[57, 64]], [[55, 60], [54, 60]], [[58, 65], [58, 64]], [[57, 62]], [[57, 62]], [[56, 62]], [[60, 65]], [[54, 60]], [[58, 65]], [[58, 64]], [[57, 62], [54, 60]], [[58, 65], [58, 64]]];
// [beat, note, how long, how hard]
const VIBES = [
  [[0.5, 69, 0.4], [1, 72, 0.4], [1.5, 74, 0.8], [2.5, 72, 1]], [[0.5, 69, 0.4], [1, 72, 0.4], [1.5, 69, 0.8], [2.5, 65, 1.2]], [[0.5, 67, 0.4], [1, 70, 0.4], [1.5, 74, 0.8], [2.5, 77, 1]], [[0, 76, 1], [1.5, 74, 0.4], [2, 72, 0.8], [3, 70, 0.8]],
  [[0.5, 69, 0.4], [1, 72, 0.4], [1.5, 74, 0.8], [2.5, 77, 1]], [[0, 76, 1.2], [1.5, 72, 0.5], [2, 66, 0.5], [2.5, 69, 0.8], [3.5, 72, 0.4]], [[0, 70, 1.2], [1.5, 67, 0.4], [2, 64, 0.5], [2.5, 67, 0.5], [3, 70, 0.6]], [[0, 69, 1], [1.5, 65, 1.6]],
  [[1, 74, 0.4], [1.5, 77, 0.8], [2.5, 81, 1.2]], [[0, 80, 1.2], [1.5, 77, 0.6], [2.5, 74, 1]], [[0.5, 72, 0.4], [1, 69, 0.4], [1.5, 72, 0.8], [2.5, 77, 1]], [[0, 76, 1.2], [1.5, 72, 0.6], [2.5, 66, 1.2]],
  [[0.5, 67, 0.4], [1, 70, 0.4], [1.5, 74, 0.8], [2.5, 70, 0.8]], [[0, 69, 0.4], [0.5, 70, 0.8], [1.5, 67, 0.6], [2.5, 64, 1]], [[0, 65, 1.4], [1.5, 72, 0.4], [2, 69, 1]], []];
const MARIMBA = [
  [[0, 65], [1.5, 60], [2, 64], [3, 65]], [[0.5, 69], [1, 65], [2.5, 62]], [[0, 62], [1.5, 58], [2, 65], [3, 67]], [[0.5, 70], [1, 67], [2, 64], [2.5, 60]],
  [[0, 65], [1.5, 60], [2, 64], [3, 65]], [[0, 67], [1.5, 64], [2.5, 66], [3, 69]], [[0, 70], [0.5, 69], [1, 67], [2.5, 64]], [[0, 65], [2.5, 77], [3, 72], [3.5, 69]],
  [[0, 70], [1.5, 65], [2.5, 74]], [[0, 71], [1.5, 68], [2.5, 74]], [[0, 72], [0.5, 69], [1.5, 65], [3, 69]], [[0, 66], [1.5, 69], [2, 72], [3, 74]],
  [[0, 74], [1.5, 70], [2.5, 67]], [[0, 64], [0.5, 67], [1, 70], [2.5, 72]], [[0, 69], [1.5, 65], [2.5, 66], [3, 69]], [[0, 67], [1.5, 64], [2, 60]]];

function* wet(d, sr, amt, loop) { // a small wooden room; for a loop it is warmed up with the end of the buffer first
  const n = d.length; const pre = loop ? Math.min(n, Math.floor(1.6 * sr)) : 0; const cs = [0.0297, 0.0371, 0.0411, 0.0437].map((s) => ({ b: new Float32Array(Math.floor(s * sr)), i: 0, lp: 0 })); const out = new Float32Array(n);
  const [p, q, r, s] = cs; const run = (from, to, keep) => { for (let i = from; i < to; i++) { const x = d[i]; let y = 0; for (const c of [p, q, r, s]) { const v = c.b[c.i]; c.lp += 0.45 * (v - c.lp); c.b[c.i] = x + c.lp * 0.72; if (++c.i === c.b.length) c.i = 0; y += v; } if (keep) out[i] = y; } };
  run(n - pre, n, false); yield; for (let i = 0; i < n; i += 40000) { run(i, Math.min(n, i + 40000), true); yield; } for (let i = 0; i < n; i++) d[i] += out[i] * amt * 0.25; yield;
}

// The parts at their own rates: the tunes have nothing above 8 kHz.
export const PARTS = { bed: { sr: 32000, ch: 2, loud: -19.5 }, vibes: { sr: 22050, ch: 1, loud: -22 }, marimba: { sr: 22050, ch: 1, loud: -22 } };
export function* renderMusic(part) {
  const { sr, loud } = PARTS[part]; const n = Math.floor(LOOP * sr); const r = rng(92); const len = n + Math.floor(TAIL * sr); const hum = () => (r() - 0.5) * 0.012;
  if (part !== 'bed') {
    const d = new Float32Array(len); const tune = part === 'vibes' ? VIBES : MARIMBA;
    for (let b = 0; b < BARS; b++) { for (const [beat, m, l = 0.6] of tune[b]) { const t = Math.max(0, at(b, beat) + hum()); const g = (beat % 1 ? 0.85 : 1) * (0.85 + r() * 0.2); if (part === 'vibes') vibes(d, sr, { t, m, g, len: l }); else { marimba(d, sr, { t, m, g }); marimba(d, sr, { t: t + 0.008, m: m + 12, g: g * 0.22 }); } } yield; }
    yield* wet(d, sr, 0.3, false); yield* level([d], sr, loud); const f = Math.floor(0.3 * sr); for (let i = 0; i < f; i++) d[len - 1 - i] *= i / f; return [d];
  }
  const mid = new Float32Array(len); const L = new Float32Array(len); const R = new Float32Array(len);
  for (let b = 0; b < BARS; b++) {
    const line = BASS[b]; for (const [i, [beat, m]] of line.entries()) { const next = i + 1 < line.length ? line[i + 1][0] : 4; const t = Math.max(0, at(b, beat) + hum() * 0.5); bass(mid, sr, r, { t, m, len: Math.min(1.25, (at(b, next) - at(b, beat)) * 0.92), g: (beat % 1 ? 0.6 : beat === 0 ? 1 : 0.85) * (0.92 + r() * 0.12) }); yield; }
    COMP[b].forEach((ms, i) => { const beats = COMP[b].length === 2 ? [i ? 2.5 : 0.5] : b % 2 ? [1.5] : [1.5, 3]; for (const beat of beats) for (const m of ms) vibes(b % 2 ? L : R, sr, { t: at(b, beat) + r() * 0.012, m, g: 0.21, len: 0.25 }); }); yield;
    // the ride: a pencil on paper, "ding, ding-a, ding, ding-a"
    for (const [beat, g] of [[0, 0.5], [1, 0.8], [1.5, 0.45], [2, 0.5], [3, 0.8], [3.5, 0.45]]) { const t = Math.max(0, at(b, beat) + hum() * 0.4); const o = { t, len: 0.075, g: g * 0.8 * (0.8 + r() * 0.4), f: 2700 + r() * 500, f1: 3500, q: 1.1, a: 0.004, tau: 0.024, am: { hz: 320, depth: 0.7, jitter: 1 } }; noise(L, sr, r, o); noise(R, sr, r, { ...o, g: o.g * 0.35 }); }
    // the brush on two and four, stirred across the page
    for (const beat of [1, 3]) for (const [ch, k] of [[L, 0.8], [R, 1]]) { noise(ch, sr, r, { t: at(b, beat) - 0.02, len: 0.24, g: 1.0 * k, f: 1500, f1: 2300, q: 0.7, a: 0.018, tau: 0.075 }); noise(ch, sr, r, { t: at(b, beat) + 0.24, len: 0.3, g: 0.32 * k, f: 1900, f1: 1300, q: 0.8, a: 0.12, rel: 0.12 }); } yield;
    // a thumb on a cardboard box, one and three
    for (const beat of [0, 2]) { drop(mid, sr, { t: at(b, beat), f: 120, f1: 62, tau: 0.045, g: beat ? 0.22 : 0.3 }); noise(mid, sr, r, { t: at(b, beat), len: 0.03, g: 0.12, f: 420, q: 0.8, tau: 0.008 }); }
    if (b % 4 === 3) for (const [beat, f] of [[2.5, 820], [3, 1020], [3.5, 760]]) modes(R, sr, [[f, 0.24, 0.016], [f * 1.9, 0.1, 0.008]], { t: at(b, beat) }); // a knock on a block of balsa
    if (b === 1 || b === 9) for (const beat of [3.5, 3.75]) grains(L, sr, r, { t: at(b, beat), len: 0.02, n: 4, g: 0.22, f: [2200, 4600], tau: [0.002, 0.006], fade: 0 }); // scissors
    if (b === 7) { noise(R, sr, r, { t: at(b, 3), len: 0.3, g: 0.42, f: 1300, f1: 2500, q: 1, a: 0.01, rel: 0.02, am: { hz: 120, hz1: 230, depth: 0.85, jitter: 0.4 } }); } // tape off the roll
    if (b === 7 || b === 15) twang(b === 7 ? L : R, sr, { t: at(b, b === 7 ? 1 : 2.5), len: 0.6, f: b === 7 ? 87.3 : 130.8, f1: 174.6, g: 0.2, buzz: 2 }); yield; // the ruler
  }
  const a = new Float32Array(n); const z = new Float32Array(n); for (let from = 0; from < len; from += 200000) { for (let i = from, e = Math.min(len, from + 200000); i < e; i++) { const k = i < n ? i : i - n; a[k] += mid[i] + L[i] + R[i] * 0.25; z[k] += mid[i] + R[i] + L[i] * 0.25; } yield; } yield* wet(a, sr, 0.1, true); yield* wet(z, sr, 0.11, true); yield* level([a, z], sr, loud); return [a, z];
}
// Loudness is taken from the second quarter of the tune: it hardly changes, and a quarter is quick to measure.
function* level(chs, sr, loud) { const n = chs[0].length; const g = 10 ** ((loud - loudness(chs[0].subarray(n >> 2, n >> 1), sr)) / 20); yield; for (const d of chs) { for (let i = 0; i < n; i++) d[i] *= g; yield; } }
