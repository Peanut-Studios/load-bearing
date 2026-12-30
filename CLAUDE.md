# Game repo rules

This repo is one small game made from the studio web template (`MiBingy/web-game-template`). Read `GAME.md` first: it is the design and the scope.

## Scope
- Claude's free pick of z's "3 new games that would be a hit" (2026-12-22, "one of them you have total free control over"). One core verb: blow the right piece. Jobs of 30 to 90 seconds inside a real incremental (40 sites, workshop, salvage crew, an ending). `GAME.md` is the scope.
- Cut features before cutting polish. If it is not in `GAME.md`, it is out of scope.
- `docs/ARCHITECTURE.md` is the contract between modules, `docs/BUILDINGS.md` the guide for buildings. Change them together with the code.

## Stack and layout
- Plain JavaScript ES modules, HTML and CSS. No bundler, no framework, no build step: `game/` is the web build.
- Rules are pure and run in Node (no DOM, no `Math.random`, no trigonometry in the physics): `physics.js`, `build.js`, `materials.js`, `things*.js`, `sites/`, `odd.js`, `job.js`, `data.js`, `logic.js`, `bot.js`. The same plan must always give the same fall.
- Drawing lives in `scene*.js`, sound in `audio*.js`, the page in `index.html`, `ui.js` and `main.js`.
- `window.__pw` exposes the game for the browser smoke test. Keep it working.
- Never break old saves: `Game.fromJSON` repairs missing fields, so add new state with a default there.

## No spam, no luck (z rejected games that felt like "spam clicking hoping to get something")
- Charges are limited, nothing runs on a clock while planning, every piece shows what it carries, failing is free and nothing is random.
- Every site must have a proven plan for each stamp in `tests/solutions.json`. Every tool acts in one spot: a charge, a cut and a ball each take out one piece, the winch only tips the balance. The first ball and winch won nearly every late site with one lazy move, which killed the puzzle: `node tools/tool_check.mjs` prints how often blunt moves win, and most sites must say 0.

## Runs light (z's PC fans went loud on two games)
- Nothing is drawn or calculated while nothing moves; the loop stops. Debris freezes. Canvas 2D only.
- The physics runs in fixed 1/60 s steps and the picture blends the last two, so falls are smooth on 75 and 144 Hz screens. Never cap frames by the clock.

## Look (this game: an architect's scale models on a bright green cutting mat, 2D, NOT pixel art)
- Balsa, corrugated cardboard, foam board, cork, brass and acrylic, drawn in code with a side face and a soft shadow. Charges are red map pins with a paper flag, smoke is cotton wool, people are white paper figures.
- Interface: white paper cards, Saira Stencil One for headings and numbers, Saira Semi Condensed for text, yellow for money, red for the plunger. Panels must not cover the building.
- itch.io's own buttons cover the top right corner of the embed and its fullscreen icon the bottom right 45 px: nothing to click there.
- All sound is synthesized (`audio*.js`), at the moment of the action.
- After a change that shows: `node tools/store_shots.mjs` retakes `itch/screenshots/`. They do not upload by themselves: replace them on the live page from the studio PC.
- Colors: the `:root` variables in `style.css`, materials in `materials.js` and `scene_skins*.js`.
- Every asset not made in this repo gets a line in `CREDITS.md` with its source and license. No asset without a known license.

## Balance
- After a change to the physics, a tool's strength or a building: `node tests/plans.mjs` shows which plans broke, `node tools/solve.mjs <site> 110` finds new ones, `node tools/odd_table.mjs` does the odd jobs. Then `node tests/economy.mjs 35` prints the bot's timeline.

## Done means
- `tools/verify.sh` passes: syntax check, the playtest (rules and bot runs), the web build (under 10 MB) and the browser smoke test, where the bot plays a whole run by clicking the real interface with no script errors.
- Look at the screenshots in `build/screens/` before calling a visual change done.
- The playtest bot (`game/js/bot.js`) still plays the real mechanic. When the mechanic changes, update the bot and keep (or add) checks. Never delete a check to get green.
- `itch/cover.png` (630x500) is up to date: run `node tools/cover.mjs` after art changes. The studio PC uploads it to itch.io by itself within 15 minutes of the change reaching `main`, so never ask the person to upload it.
- `itch/embed.json` holds the itch.io embed size (default 1280x720). Keep it matching the game's layout; the studio PC applies it to the itch.io page automatically.
- `itch/page.json` is the itch.io store page: `tagline`, `genre` (action, adventure, puzzle, platformer, shooter, simulation, strategy, survival, rpg, other, ...), up to 10 `tags` (itch.io tag slugs people search, such as `roguelite` or `pixel-art`; not the genre or platform) and `description` (blank lines split paragraphs, `## ` starts a heading, `- ` lines make a list). Write it from `GAME.md`. The studio PC applies it automatically.
- `itch/devlog/YYYY-MM-DD-short-name.md` tells players about an update. Add one in the same change whenever the game is public on itch.io and a player would notice what is new or fixed. Leave it out for internal, docs or store page work and before the game is public. The studio PC publishes it as an itch.io devlog by itself once that build is live, so never post by hand. The file starts with a `---` line, `title: ...`, `type: general` (`major` only for real new content, never for fixes) and another `---` line, then the text (same markup as the `page.json` description, plus `**bold**`). Keep it short and in plain words for players: what changed and what they had complained about. Only claim what this update contains and you have checked, and name known problems that are still open. One file per update; a posted file is never posted again.
- Work on a `claude/*` branch and push it. A green build of the branch ships it: `automerge.yml` merges its PR, or opens one itself (or merges the branch straight into main) when none is open, and `main` auto-ships to itch.io. Open a PR when your session can; it is fine if it cannot. Never ask the person to click or merge. To keep a branch from shipping, open it as a draft PR or label its PR `hold`.

## Vibe Games (second store)
- `vibe/` packs the same game for vibe-games.com (see `docs/ARCHITECTURE.md`). Uploads there are by hand and only z has the account. After a change players notice, build a new version with `npm run vibe` and hand z the zip.

## Git
- Small commits with plain messages. PR description: what changed, how it was verified (paste the playtest output).
