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
| `game/js/data.js`, `logic.js` (pure) | prices, upgrades, money, crew, saves |
| `game/js/scene.js` (+ `scene_*.js`) | draws a job on the canvas |
| `game/js/audio.js` | all sound, synthesized |
| `game/js/ui.js`, `main.js`, `save.js` | the page, input, the loop, saving |

## Job
`new Job(site, gear)`; `job.w` the World; `job.state` plan, run or still. World units: x right, y up, ground at y = 0.
- `job.box {l, r, t}` the building's outline when new, `job.line` height of the red pencil line, `job.things [{type, name, x, w, ok, pieces}]` neighbours, `job.gear {charges, power, radius, fuse, cuts, winches, balls, ballMass, ...}`, `job.left` tools not used yet, `job.down` 0 to 1, `job.safe`.
- `job.plan`: placed and waiting: `{type: 'charge'|'cut'|'winch'|'ball', x, y, delay, side, body}`. `job.fused`: charges burning down after the push: `{x, y, at}` (goes off when `job.w.time >= at`). `job.balls [{hook, ball}]` while swinging. `job.w.fields` winch pulls: `{body, lx, ly, x, y (the anchor), from, until}`.
- `job.step()` moves one frame. `job.w.drain()` returns the events since the last call.

## Bodies
`x, y, c, s` (centre, cos and sin of the angle), `hw, hh` half size, `r` > 0 for a disc, `mat`, `kind` (col, slab, wall, block, brace, disc, scrap, ball, hook, ground), `group` (main, thing, ball, ground), `skin` (drawing hint, below), `load` (force it carries), `use` (0 to 1 and over: how near its worst joint is to breaking), `crack` 0 to 1, `gen` how often it was split, `cut {of, u, v}` for a broken part: the piece it came from and where its lower left corner was in it, `frozen`.
Joints with `cable: true` are drawn as cables between `a.(lax, lay)` and `b.(lbx, lby)` (piece frames).

## World events (`type` and fields)
`blast {x, y, radius, power}`, `gone {x, y, how, body}` (wrecked by a charge), `split {x, y, mat, size, buckle, body}`, `crumple {x, y, mat, body}` (a panel folds up), `snap {x, y, mat, a, b}` (a joint lets go), `creak {x, y, use}` (a joint is over its limit and about to go), `hit {x, y, f, mat}` (a hard knock), `cut {x, y, mat}`, `oops {x, y, thing}` (a neighbour is damaged).

## Skins
A string, sometimes with a value after a colon. Drawing falls back to the plain material when it does not know one.
`windows:3x2` (columns x rows), `door`, `glass`, `shopfront`, `garage`, `brick`, `stone`, `planks`, `roof`, `tiles`, `stripes:red`, `sign:MOTEL`, `clock`, `billboard`, `tank`, `tarp`, `grid`, `paint:red` (also blue, yellow, white, green, black), `cross`, `flag`, and one per neighbour part (`gnome-body`, ...).

## Runs light (a rule from z)
The page draws only when something changed: while a job runs, while particles fly, on input. Otherwise no frames at all. Pixel ratio capped at 2 and at 2.2 million pixels. No CSS animation that never ends, no backdrop-filter.
