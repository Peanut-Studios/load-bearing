// The Vibe Games version: the same game, with the store's saves, achievements and pause around it.
import { hold, isPaused } from './before.js';
import '../game/js/main.js';

const { app, store, save } = window.__pw, sound = app.sound, P = window.Platform;
app.saveText = () => ({ ok: 'yes, in your Vibe Games account', unknown: 'not yet', blocked: store.off ? 'no, this time you play without saving' : 'not right now, trying again soon' }[store.status]);
// While the overlay is open nothing may wake the sound, neither a key nor the tab coming back.
for (const name of ['resume', 'unlock']) { const f = sound[name].bind(sound); sound[name] = () => { if (!isPaused()) f(); }; }
P?.game?.onPause(() => { hold(true); sound.suspend(); save(); });
P?.game?.onResume(() => { hold(false); if (!document.hidden) sound.resume(); });
P?.game?.onExit(() => save());
