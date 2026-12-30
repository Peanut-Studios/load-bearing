# Architecture

Plain ES modules, no build step. Change this file together with the code. Files marked (pure) run in Node: no DOM, no Math.random, no Date.

| file | what |
| --- | --- |
| `game/js/physics.js` (pure) | `World`: boxes, discs, glued joints that carry load and break, contacts. Fixed step `DT` = 1/60 s. Deterministic. |
| `game/js/materials.js` (pure) | `MATERIALS`: card, balsa, acrylic, cork, board, brass, lead |
| `game/js/build.js` (pure) | `Kit`: what buildings are written with |
| `game/js/things.js`, `things2.js` (pure) | the neighbours |
| `game/js/sites/d1.js` to `d8.js` (pure) | the 40 buildings, five a file. How to write one: `docs/BUILDINGS.md` |
| `game/js/odd.js` (pure) | odd jobs: `ODD` a list of proven `{kind, seed, par, ...}` and `oddSite(n)` that returns a site object |
| `game/js/job.js` (pure) | `Job`: one building, a plan, the plunger, the score |
| `game/js/data.js`, `logic.js`, `format.js` (pure) | prices, upgrades, money, crew, saves, numbers for people |
| `game/js/tips.js` (pure) | the words about a piece under the mouse, a charge that will break nothing, and why a push did nothing |
| `game/js/bot.js` (pure) | the playtest bot: what to buy and which job to do next |
| `game/js/scene.js` (+ `scene_*.js`) | draws a job on the canvas, and `drawThumb` for the office |
| `game/js/audio.js` (+ `audio_*.js`) | all sound, synthesized: `play(name)`, `handle(events)` every step of a fall, `rumble(level)` |
| `game/js/ui.js` (+ `icons.js`) | the cards around the model: job sheet, tool tray, office, bill, settings |
| `game/js/main.js`, `save.js` | input, the loop, `window.__pw`, saving |

## Job
`new Job(site, gear)`; `job.w` the World; `job.state` plan, run or still. World units: x right, y up, ground at y = 0.
- `job.box {l, r, t}` the building's outline when new, `job.line` height of the red pencil line, `job.things [{type, name, x, w, ok, pieces}]` neighbours, `job.gear {charges, power, radius, fuse, cuts, winches, balls, ballMass, ...}`, `job.left` tools not used yet, `job.down` 0 to 1, `job.safe`.
- `job.plan`: placed and waiting: `{type: 'charge'|'cut'|'winch'|'ball', x, y, delay, side, body}`. `job.fused`: charges burning down after the push: `{x, y, at}` (goes off when `job.w.time >= at`). `job.balls [{hook, ball}]` while swinging. `job.w.fields` winch pulls: `{body, lx, ly, x, y (the anchor), from, until}`.
- What a plan will do, asked before the push: `job.preview(extra)` gives `{kill, snap, crack}` (pieces wrecked, joints broken, joints weakened at the moment of the bang; the scene draws them), `job.weakJoint(body, x, y)` the joint of a tough piece that one or two charges break, `job.aim({x, y, side})` the piece a ball really meets. They run the same sums as the blast and the swing, and the playtest compares them. `job.duds` after a push: charges that broke nothing. `thing.why` how a neighbour was lost.
- `job.step()` moves one frame. `job.w.drain()` returns the events since the last call.

## A job from plan to pay (`main.js`)
place tools, `job.push()`, `job.step()` 60 times a second, `Game.scrap(job, n)` for each snapped joint, then `Game.finish(job)` returns the bill `{lines, total, scrap, stamps, fresh, first, district, ending, perfect}`. THRIFTY: one push and `job.spent` (all tools) at most `site.par`. A rebuild pays scrap only past the record (`game.scrapped`). "Watch again" replays `job.history` with `job.replay = true`, which pays nothing.
The wrecking ball is a ghost: it passes panels, `job.knock` lets it smash the first post or beam it meets (up to `gear.ballPower`), then it is spent. The picture blends the last two steps (`blended`), so 75 and 144 Hz screens are smooth.

## Bodies
`x, y, c, s` (centre, cos and sin of the angle), `hw, hh` half size, `r` > 0 for a disc, `mat`, `kind` (col, slab, wall, block, brace, disc, scrap, ball, hook, ground), `group` (main, thing, ball, ground), `skin` (drawing hint, below), `load` (force it carries), `pull` (tension: it holds something down or back; `force()` and `weight()` in `format.js` turn both into the number on the tape and in the tooltip), `soot` (scorch marks of charges it survived), `use` (0 to 1 and over: how near its worst joint is to breaking), `crack` 0 to 1, `gen` how often it was split, `cut {of, u, v}` for a broken part: the piece it came from and where its lower left corner was in it, `frozen`.
Joints with `cable: true` are drawn as cables between `a.(lax, lay)` and `b.(lbx, lby)` (piece frames).

## World events (`type` and fields)
`blast {x, y, radius, power}`, `gone {x, y, how, body}` (wrecked by a charge), `split {x, y, mat, size, buckle, body}`, `crumple {x, y, mat, body}` (a panel folds up), `snap {x, y, mat, a, b}` (a joint lets go), `creak {x, y, use}` (a joint is over its limit and about to go), `hit {x, y, f, mat}` (a hard knock), `cut {x, y, mat}`, `oops {x, y, thing}` (a neighbour is damaged).

## Skins
A string, sometimes with a value after a colon. Drawing falls back to the plain material when it does not know one.
`windows:3x2` (columns x rows), `door`, `glass`, `shopfront`, `garage`, `brick`, `stone`, `planks`, `roof`, `tiles`, `stripes:red`, `sign:MOTEL`, `clock`, `billboard`, `tank`, `tarp`, `grid`, `paint:red` (also blue, yellow, white, green, black), `cross`, `flag`, and one per neighbour part (`gnome-body`, ...).

## Runs light (a rule from z)
The page draws only when something changed: while a job runs, while particles fly, on input. Otherwise no frames at all. Pixel ratio capped at 2 and at 2.2 million pixels. No CSS animation that never ends, no backdrop-filter.

## The Vibe Games version (`vibe/`)
A second package of the same game for vibe-games.com. `game/` does not know about it, and itch.io never gets it. `npm run vibe` builds `build/load-bearing-vibe-<version>.zip` and plays it; CI does not run it.
- `build.mjs` bundles everything into one classic script (their rule), swaps `save.js` for `vibe/save.js` and the sound worker for a classic one. It stops if the line it replaces in `audio.js` or `index.html` has changed.
- `save.js` keeps the save in the player's account (`Platform.storage`). If the store does not answer at the start, the game waits instead of writing over a save it could not read.
- `achievements.js` (pure) reads the 14 achievements out of a save. Published ids never change.
- `before.js`, `entry.js`: pause (their overlay), saving when leaving, fonts that fail.
- `test.mjs` plays the package in a sandboxed frame without storage or network, against `sdk_stub.js`. `art.mjs` draws the store pictures, `page.md` holds the store text.
- An update: raise `version` in `vibe/manifest.json`, `npm run vibe`, then upload the zip at vibe-games.com/publish by hand with patch notes. A person there reviews every version.
