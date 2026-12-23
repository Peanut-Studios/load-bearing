// The list of buffers to render, and one job. Used by the worker, by the page when there is no worker, and by the check tool.
import { FX, ORDER, renderFx } from './audio_fx.js';
import { PARTS, renderMusic } from './audio_music.js';

export const FX_RATE = 44100;
// First variants first: after a few hundred milliseconds every effect has at least one.
export const FX_JOBS = [...ORDER.map((n) => [n, 0]), ...ORDER.flatMap((n) => Array.from({ length: FX[n].v - 1 }, (_, i) => [n, i + 1]))];
export const MUSIC_JOBS = Object.keys(PARTS).map((n) => [n, 0]);

export function* renderJob(name, v) {
  if (PARTS[name]) return { name, v, sr: PARTS[name].sr, chs: yield* renderMusic(name) };
  const chs = [yield* renderFx(name, v, FX_RATE)]; if (FX[name].stereo) chs.push(yield* renderFx(name, v + 1, FX_RATE)); return { name, v, sr: FX_RATE, chs };
}
export const finishJob = (it) => { let s; do s = it.next(); while (!s.done); return s.value; };
