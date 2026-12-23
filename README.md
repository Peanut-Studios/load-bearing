# Load Bearing

You run a demolition firm. You get a building, a few charges and one plunger: find the post that holds everything up, take it away, and get paid for how flat it falls. 40 buildings from a garden shed to your own head office, 64 odd jobs, a workshop full of tools and a salvage crew that earns while you think. `GAME.md` is the design, `docs/ARCHITECTURE.md` the contract between modules, `docs/BUILDINGS.md` how to make a building.

Plain JavaScript modules, HTML and CSS: no engine, no build step, no image or audio files (only two fonts). The rigid-body physics is our own (`physics.js`), so the same plan always gives the same fall.

## Commands
```bash
npm run dev                       # serve game/ on http://127.0.0.1:8080/ (?fresh starts without the save, ?manual stops the clock for tests)
node tests/plans.mjs              # plays the proven plans of all sites and odd jobs on all cores, writes build/outcomes.json
node tests/playtest.mjs           # rules, saves, determinism and the bot's whole business (needs build/outcomes.json)
node tests/economy.mjs 35         # the bot's timeline with 35 s of thinking per job
node tests/smoke.mjs              # the bot plays in Chromium by clicking; screenshots to build/screens
tools/verify.sh                   # everything above + the sound check and the web build in build/web
node tools/solve.mjs <site> 110   # looks for new plans after a change to the physics or a building
node tools/odd_table.mjs all 40   # looks for good odd jobs (delete build/odd_found.json to start over)
node tools/film.mjs <site>        # a film strip of a fall
node tools/shots2.mjs <site>      # that site with a late toolbox: load tape, plan, fall, bill, office
node tools/cover.mjs              # itch.io cover to itch/cover.png
node tools/audio_check.mjs        # renders every sound and checks loudness and timing
```
Playwright: `npm ci && npx playwright install chromium` (CI does this).

## Layout
- `game/`: the web build. `js/physics.js` + `build.js` + `materials.js` the engine and the kit, `sites/` the 40 buildings, `odd.js` the odd jobs, `things*.js` the neighbours, `job.js` one job, `logic.js` + `data.js` the business, `scene*.js` the drawing, `audio*.js` the sound, `ui.js` + `main.js` the page, `save.js` the save.
- `tests/`: the checks and the proven plans (`solutions.json`, `odd_solutions.json`).
- `itch/`: `cover.png`, `embed.json` (1280x720) and `page.json` (store text), applied to the itch.io page by the studio PC.

## Shipping
Push a `claude/*` branch. A green build merges itself into `main`, and `main` ships to itch.io.
