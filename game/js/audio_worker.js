// Renders the sound buffers off the main thread, so the page never stalls. In: [[name, variant], ...]. Out: one {name, v, sr, chs} each, then {done}.
import { renderJob, finishJob } from './audio_jobs.js';

self.onmessage = (e) => { for (const [name, v] of e.data) { const o = finishJob(renderJob(name, v)); self.postMessage(o, o.chs.map((c) => c.buffer)); } self.postMessage({ done: true }); };
