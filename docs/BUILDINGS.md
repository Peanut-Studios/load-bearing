# Writing a building

A site is an object in `game/js/sites/dN.js`:
`{ id, name, client, note, par, line, safe, things, build(k) }`
- `note`: one or two short sentences from the client. Dry, funny, specific. Plain words.
- `par`: charges for the THRIFTY stamp (what your solver plan needs). `line`: height of the pencil line; default 30% of the height. `safe`: how much stronger than its own load every joint is made (default 1.8). 1.2 is a house of cards, 3 shrugs off a lost post. Give single pieces `{strong: 2}` for tougher glue, `{hard: 2}` to need a bigger charge.
- `things`: neighbours, `[['gnome', x], ...]`, at least one per site, close enough that a careless fall hits them (outside the building's own outline; leave a gap of 0.5 or more).

## The kit (x right, y up, ground at 0; a storey is about 2.3 to 3 high, posts 0.3 to 0.5 thick for small buildings)
- `k.col(x, y0, y1, t, mat, o)` a post, `k.slab(x0, x1, y, t, mat, cuts, o)` a floor or beam with its underside at y, made of separate lengths at the x positions in `cuts`, `k.block(x0, x1, y0, y1, mat, o)` masonry, tanks, signs, `k.disc(x, y, r, mat, o)`.
- `k.wall(x0, x1, y0, y1, mat, o)` a panel in a bay. Carries nothing, hangs behind the frame, folds up when its ceiling comes down. Good for looks and weight, and for hiding what is really holding the place up.
- `k.brace(x0, y0, x1, y1, t, mat, o)` a slanted stick hinged at both ends to the pieces nearest those points (`stiff: true` for rigid ends; `from`, `to` to name the pieces). `k.cable(x0, y0, x1, y1, o)` pulls only; needs pieces to hang on; a charge near an end cuts it.
- Upright pieces whose edges touch are glued automatically (posts under slabs, blocks on blocks, slab lengths end to end). Pieces must touch exactly and not overlap: `tools/film.mjs` prints overlaps and pieces that are not glued to anything.
- `o`: `{skin, strong, hard, density}`. Skins are listed in ARCHITECTURE.md. Use them generously: they make the building recognizable.
- Masonry you want to topple: build it two blocks wide, so a charge can take out one side of the foot.
- Materials: card and acrylic (weak panels), balsa (posts, needs 8 power at 0.4 thick), cork (brick, 10), board (concrete, 14), brass (steel, 26). A piece twice as thick needs twice the power. `gearAt(i)` in data.js is the toolbox players have at site i: at site 0 power 10, reach 1.2; around 57 and 2.1 at site 30.
- Keep tall buildings chunky: at most about 40 units high and 50 wide, at most about 170 pieces, thicker pieces instead of more floors (columns 0.7 to 1.2 thick in the skyline).

## What makes a good site
1. It is recognizable at a glance as the thing it is named after.
2. It has one idea about how it stands: a cantilever, two halves leaning on each other, a truss, guy wires, a hidden core, a transfer beam, hanging floors. Blasting at random leaves most of it up; seeing the idea brings it all down with few charges.
3. It falls beautifully: a hinge, a topple, a pancake. Aim for 2 to 6 seconds of falling.
4. It can be solved with `gearAt(site.index)`: at least one plan passes at `par`, and FLAT and GOOD NEIGHBOUR can both be had (perhaps not in the same plan early on). Not everything may work: if most random plans of the solver pass, it is too weak (raise `safe`, add redundancy); if none pass in 400 tries, too strong.

## Tools
- `node tools/solve.mjs <id> 200` tries plans with that site's toolbox, prints the best and saves them to `tests/solutions.json`. `node tools/solve.mjs all check` replays the saved ones.
- `node tools/film.mjs <id>` writes `build/film/<id>.jpg`: the building, the plan (red dots) and the fall frame by frame. `node tools/film.mjs <id> none` shows it large and standing. Look at it every time.
