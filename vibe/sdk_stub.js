// Stands in for the store's own SDK in vibe/test.mjs. Same calls and limits as its creator guide (2026-12-29). Never goes into the zip.
(() => {
  let n = 0; const wait = new Map(), on = { pause: [], resume: [], exit: [] };
  const ask = (type, body = {}) => new Promise((yes, no) => { const id = ++n; wait.set(id, { yes, no }); parent.postMessage({ id, type, ...body }, '*'); });
  addEventListener('message', async (ev) => {
    const m = ev.data; if (m.id) { const w = wait.get(m.id); wait.delete(m.id); if (m.error) w?.no(Object.assign(new Error(m.error), { code: m.error })); else w?.yes(m.value); }
    if (m.fire) { for (const f of on[m.fire]) await f(); if (m.fire === 'exit') parent.postMessage({ type: 'exited' }, '*'); }
  });
  window.Platform = {
    ready: () => ask('ready'), user: { getCurrentUser: () => ask('user') },
    storage: { save: (key, value) => ask('save', { key, value }), load: (key) => ask('load', { key }), list: () => ask('list'), remove: (key) => ask('remove', { key }) },
    achievements: { unlock: (key) => ask('unlock', { key }), list: () => ask('achievements') },
    game: { onPause: (f) => on.pause.push(f), onResume: (f) => on.resume.push(f), onExit: (f) => on.exit.push(f), exit: () => ask('quit'), reportPlaytime: () => ask('time') },
  };
})();
