// Takes the place of game/js/save.js in the Vibe Games version (vibe/build.mjs swaps it in). The store's sandbox has no
// localStorage and no IndexedDB, so a save goes to Platform.storage, which keeps it in the player's account.
// The same class with the same methods, so main.js does not know the difference.
import { isSave, encodeSave, decodeSave } from '../game/js/save.js';
import { earned } from './achievements.js';

export { isSave, encodeSave, decodeSave };
const KEY = 'save', DAMAGED = 'save-damaged', WAIT = 10000;
const within = (p, ms = WAIT) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('no answer')), ms); })]).finally(() => clearTimeout(t)); };

export class SaveStore {
  constructor() { this.status = 'unknown'; this.lastSaved = 0; this.latest = null; this.onChange = null; this.off = false; this.busy = null; this.next = null; this.got = new Set(); }
  get api() { return globalThis.Platform; }

  // A save that cannot be read must never be written over: until the store has answered once, or the player chose to
  // play without saving, the game waits here.
  async load() {
    if (!this.api) { this.off = true; this.status = 'blocked'; return null; }
    for (;;) {
      try {
        await within(this.api.ready()); const o = (await within(this.api.storage.load(KEY))) ?? null;
        if (o && !isSave(o)) await within(this.api.storage.save(DAMAGED, o));
        this.latest = isSave(o) ? o : null; if (this.latest) { this.status = 'ok'; this.reward(this.latest); } return this.latest;
      } catch { if (!(await askAgain())) { this.off = true; this.status = 'blocked'; return null; } }
    }
  }

  // One write at a time; while one is on its way only the newest save waits. Resolves when this save, or a newer one, is stored.
  write(obj) {
    const save = JSON.parse(JSON.stringify({ ...obj, savedAt: Date.now(), sv: 1 })); this.latest = save; this.reward(save);
    if (this.off) return Promise.resolve(this.status);
    this.next = save; this.busy ||= this.drain().finally(() => { this.busy = null; }); return this.busy;
  }
  async drain() {
    while (this.next) {
      const save = this.next; this.next = null; let ok = true;
      try { await within(this.api.storage.save(KEY, save)); this.lastSaved = Date.now(); } catch { ok = false; }
      this.status = ok ? 'ok' : 'blocked'; try { this.onChange?.(this.status, ok); } catch { /* ignore */ }
    }
    return this.status;
  }
  async clear() { this.latest = null; this.next = null; if (this.off) return; await this.busy; await within(this.api.storage.remove(KEY)).catch(() => null); }

  // Achievements come out of the save itself. One that did not get through is tried again with the next save.
  reward(save) {
    if (!this.api) return;
    for (const id of earned(save)) if (!this.got.has(id)) { this.got.add(id); Promise.resolve().then(() => this.api.achievements.unlock(id)).catch(() => this.got.delete(id)); }
  }
}

function askAgain() {
  return new Promise((done) => {
    const box = document.createElement('div'); box.id = 'noSave';
    box.innerHTML = '<div class="card"><h2>No answer about your save</h2><p>Vibe Games did not say how far you got. Your progress is safe there. Try again in a moment.</p><div class="acts"><button class="btn red" data-again="1">Try again</button><button class="btn" data-again="">Play without saving</button></div></div>';
    box.addEventListener('click', (ev) => { const b = ev.target.closest('[data-again]'); if (b) { box.remove(); done(!!b.dataset.again); } }); document.body.append(box);
  });
}
