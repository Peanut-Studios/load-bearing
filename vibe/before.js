// Runs before the game. The store pauses the game when its own overlay opens, so frames can be held back here.
let paused = false; const waiting = [], raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = (f) => { if (!paused) return raf(f); waiting.push(f); return 0; };
export const isPaused = () => paused;
export function hold(on) { paused = on; if (!on) for (const f of waiting.splice(0)) raf(f); }

// A font that will not load must not keep the game from starting.
const load = document.fonts.load.bind(document.fonts); document.fonts.load = (...a) => load(...a).catch(() => []);
