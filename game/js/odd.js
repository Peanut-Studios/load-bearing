// Odd jobs: small buildings made from a kind, a seed and a level (0 to 7, the district the player is in).
// First the two tools the big sites of districts 5 to 8 share with them: frame() and grip().
import { gearAt } from './data.js';
import { MATERIALS } from './materials.js';

// Storeys of posts and floors, from y up. xs: where the posts stand, n storeys of height h.
// o: t post thickness, mat, s floor thickness, smat, over (how far floors stick out), cuts (where floors are jointed,
// default over every post), wall(i, j) the skin of the panel in bay j of storey i or null, wmat, post(i, j) options
// for a post or false for none, slab(i) options for a floor. Returns the height of the top.
export function frame(k, xs, y, n, h, o = {}) {
  const { t = 0.5, mat = 'board', s = 0.45, smat = mat, over = 0.3, cuts = xs.slice(1, -1), wall, wmat = 'card', post, slab } = o;
  for (let i = 0; i < n; i++) {
    xs.forEach((x, j) => { const p = post ? post(i, j) : {}; if (p) k.col(x, y, y + h, p.t || t, p.mat || mat, p); });
    if (wall) for (let j = 0; j + 1 < xs.length; j++) { const skin = wall(i, j); if (skin) k.wall(xs[j] + t / 2, xs[j + 1] - t / 2, y, y + h, wmat, { skin }); }
    k.slab(xs[0] - t / 2 - over, xs[xs.length - 1] + t / 2 + over, y + h, s, smat, cuts, slab ? slab(i) : undefined);
    y += h + s;
  }
  return y;
}

// Glue that is stronger from the start, whatever it carries.
export const grip = (f, ...pieces) => { for (const b of pieces.flat(9)) b.grip = f; return pieces.flat(9); };

// ------------------------------------------------------------------ the kinds
// Each takes a random source r(a, b) and a level l and returns { w (half its width), line, build(k) }.
// Pieces are as tough as the level: fit() sets `hard` so that a charge of that level only just wrecks them.
const r1 = (v) => Math.round(v * 10) / 10;
const source = (seed) => { let x = (seed * 7919 + 13) >>> 0; return (a, b) => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return r1(a + (b - a) * (x / 4294967296)); }; };
const levelGear = (l) => gearAt(l * 5 + 2);
const fit = (l, mat, t, share, o) => ({ hard: levelGear(l).power * share * 0.4 / (MATERIALS[mat].blast * t), ...o });
const row = (n, w) => Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * w);
const pickOf = (r, list) => list[Math.min(list.length - 1, Math.floor(r(0, list.length)))];
const SIGNS = ['TAX', 'TEETH', 'ANNEX', 'COPIES', 'INSURED', 'FORMS', 'ADVICE', 'OFFICE']; // the sign fits the client in WORDS
const COLORS = ['red', 'blue', 'yellow', 'green'];

const KINDS = {
  garage(r, l) {
    const bays = 1 + (l > 1) + (l > 4), W = r(3.6, 4.6), t = r1(0.3 + l * 0.05), mat = l < 3 ? 'cork' : 'board', xs = row(bays + 1, W), up = l > 3 ? 1 : 0, O = fit(l, mat, t, 0.8);
    return { w: bays * W / 2 + 1, build(k) {
      const y = frame(k, xs, 0, 1, r(2.3, 2.7), { t, mat, s: 0.4 + l * 0.03, smat: 'board', over: 0.5, wall: () => 'garage', post: () => O, slab: () => fit(l, 'board', 0.4, 1.1, up ? {} : { skin: 'roof' }) });
      let y2 = y;
      if (up) y2 = frame(k, xs, y, 1, 2.1, { t, mat, s: 0.4, over: 0.3, wall: () => 'windows:2x1', post: () => O, slab: () => fit(l, 'board', 0.4, 1.1, { skin: 'roof' }) });
      const a = pickOf(r, xs.slice(0, -1)) + 0.6; k.block(a, a + 1.4, y2, y2 + 0.9, 'card', { skin: 'tank' });
    } };
  },
  huts(r, l) {
    const n = 3 + Math.min(3, l >> 1), h = r1(1.9 + l * 0.15), t = r1(0.24 + l * 0.03), gap = r(0.2, 0.5), W = 1.9 + gap, xs = row(n, W);
    return { w: n * W / 2 + 0.4, line: r1(Math.max(2.7, h + 0.7)), build(k) {
      xs.forEach((x, i) => {
        for (const s of [-0.7, 0.7]) grip(l > 5 ? 3 : 1 + l, k.col(x + s, 0, h, t, 'balsa', fit(l, 'balsa', t, 0.8)));
        k.slab(x - 0.95, x + 0.95, h, 0.25, 'balsa', [], fit(l, 'balsa', 0.25, 1.1, { skin: 'planks' }));
        const y = h + 0.25, H = r(1.7, 2.3); k.block(x - 0.8, x + 0.8, y, y + H, 'balsa', fit(l, 'balsa', 1.6, 1.3, { skin: 'hut:' + COLORS[i % 4] }));
        k.slab(x - 0.95, x + 0.95, y + H, 0.2, 'balsa', [], { skin: 'roof' });
      });
    } };
  },
  scaffold(r, l) {
    const m = 2 + (l > 3), n = 3 + (l + 1 >> 1), W = r(2.4, 3.2), t = r1(0.2 + l * 0.03), xs = row(m, W), H = r(1.7, 2.1), flip = r(0, 1) > 0.5 ? 1 : 0;
    return { w: (m - 1) * W / 2 + 0.6, build(k) {
      let y = 0;
      for (let i = 0; i < n; i++) {
        for (const x of xs) grip(2 + l, k.col(x, y, y + H, t, 'balsa', fit(l, 'balsa', t, 0.7, { skin: 'paint:yellow' })));
        grip(2 + l, k.slab(xs[0] - 0.5, xs[m - 1] + 0.5, y + H, 0.22, 'balsa', [], fit(l, 'balsa', 0.22, 1.1, { skin: 'scaffold' })));
        for (let j = 0; j + 1 < m; j++) { const a = xs[j], b = xs[j + 1]; if ((i + j + flip) % 2) k.brace(a, y + 0.2, b, y + H - 0.2, 0.16, 'balsa', { k: 1 + l }); else k.brace(a, y + H - 0.2, b, y + 0.2, 0.16, 'balsa', { k: 1 + l }); }
        if (r(0, 1) > 0.6) k.block(xs[0] + 0.5, xs[0] + 1.5, y + H + 0.22, y + H + 0.9, 'cork', { skin: 'brick' }); // a stack of bricks somebody forgot
        y += H + 0.22;
      }
    } };
  },
  house(r, l) {
    const bays = 2 + (l > 2), n = 2 + (l > 1) + (l > 5), W = r(2.8, 3.6), t = r1(0.35 + l * 0.05), mat = l < 2 ? 'balsa' : l < 4 ? 'cork' : 'board', xs = row(bays + 1, W), left = r(0, 1) > 0.5;
    return { w: bays * W / 2 + 0.8, build(k) {
      let y = 0; const G = 1 + l;
      for (let i = 0; i < n; i++) {
        const top = i === n - 1, q = top ? (left ? xs.slice(0, bays) : xs.slice(1)) : xs, from = k.pieces.length, H = 2.3;
        y = frame(k, q, y, 1, H, { t, mat, s: 0.4, smat: l < 2 ? 'balsa' : 'board', over: 0.3, wall: (_, j) => (r(0, 1) > 0.45 ? pickOf(r, ['brick', 'windows:2x1', 'planks']) : null), post: () => fit(l, mat, t, 0.8), slab: () => fit(l, l < 2 ? 'balsa' : 'board', 0.4, 1.1) });
        grip(G, k.pieces.slice(from).filter((b) => b.kind !== 'wall'));
      }
      const x = left ? xs[bays] : xs[0]; k.block(x - 0.5, x + 0.5, y - 2.7, y - 1.7, 'cork', { skin: 'brick' }); // where the bricklayer stopped
    } };
  },
  containers(r, l) {
    const n = 2 + (l > 0) + (l > 2) + (l > 5), h = r1(1.8 + l * 0.2), t = r1(0.35 + l * 0.05), C = 4.4, mat = l < 3 ? 'balsa' : 'board', off = Array.from({ length: n }, () => r(-0.7, 0.7)), two = l > 3;
    const xs = two ? [-4.2, -0.6, 0.6, 4.2] : [-1.8, 1.8];
    return { w: two ? 5.4 : 3, line: r1(Math.max(3.6, h + 1.2)), build(k) {
      for (const x of xs) grip(1 + l, k.col(x, 0, h, t, mat, fit(l, mat, t, 0.8, { skin: 'lattice' })));
      grip(1 + l, k.slab(xs[0] - 0.5, xs[xs.length - 1] + 0.5, h, 0.4, mat, [], fit(l, mat, 0.4, 1.1, { skin: 'grid' })));
      for (const s of two ? [-1, 1] : [0]) {
        let y = h + 0.4;
        for (let i = 0; i < n - (s > 0 ? 1 : 0); i++) { const x = s * 2.45 + (two ? off[i] * 0.2 * (i ? 1 : 0) : off[i]); grip(1 + l * 0.5, k.block(x - C / 2, x + C / 2, y, y + 1.7, 'card', fit(l, 'card', 1.7, 1.2, { skin: 'container:' + COLORS[(i * 2 + l + (s > 0 ? 1 : 0)) % 4] }))); y += 1.7; }
      }
      if (!two) k.brace(xs[0], 0.2, xs[1], h - 0.2, 0.2, mat, { k: 1 + l });
    } };
  },
  footbridge(r, l) {
    const L = r1(3.6 + l * 0.45), H = r(3, 3.6) + l * 0.2, t = r1(0.35 + l * 0.06), mat = l < 3 ? 'balsa' : 'board', D = 1.5, n = l > 3 ? 6 : 4, xs = row(n + 1, 2 * L / n), T = l < 3 ? 0.2 : 0.3;
    return { w: L + 2.6, line: r1(H * 0.6), build(k) {
      for (const s of [-1, 1]) { grip(1 + l, k.col(s * (L - 0.4), 0, H, t, mat, fit(l, mat, t, 0.8)), k.col(s * (L + 0.8), 0, H, t, mat, fit(l, mat, t, 0.8))); k.brace(s * (L - 0.4), H * 0.45, s * (L + 0.8), H * 0.75, 0.2, mat, { k: 1 + l }); }
      grip(1 + l * 0.5, k.slab(-L - 1.1, L + 1.1, H, 0.4, mat, [0], fit(l, mat, 0.4, 0.9, { skin: 'planks' })));
      for (const x of xs) k.col(x, H + 0.4, H + 0.4 + D, T, mat, fit(l, mat, T, 0.8));
      k.slab(-L - T / 2, L + T / 2, H + 0.4 + D, 0.3, mat, [0], fit(l, mat, 0.3, 0.9, { skin: 'paint:green' }));
      for (let i = 0; i < n; i++) { const up = i < n / 2; k.brace(xs[i] + 0.1, H + 0.4 + (up ? 0.1 : D - 0.1), xs[i + 1] - 0.1, H + 0.4 + (up ? D - 0.1 : 0.1), T * 0.8, mat, { k: 1 + l * 0.5 }); }
      for (const s of [-1, 1]) k.brace(s * (L + 2.6), 0, s * (L + 1), H + 0.2, 0.3, mat, { skin: 'planks' });
    } };
  },
  barn(r, l) {
    const bays = 2 + (l > 3) * 2, W = r(2.8, 3.6), H = r1(2.6 + l * 0.15), t = r1(0.35 + l * 0.05), mat = 'balsa', xs = row(bays + 1, W), E = xs[bays], rise = r1(E * 0.55), silo = l > 1;
    return { w: E + (silo ? 3.2 : 0.8), build(k) {
      const G = 1 + l;
      for (const x of xs) grip(G, k.col(x, 0, H, t, mat, fit(l, mat, t, 0.8)));
      grip(G, k.slab(-E - t / 2, E + t / 2, H, 0.35, mat, bays > 2 ? [0] : [], fit(l, mat, 0.35, 0.9)));
      const king = grip(G, k.col(0, H + 0.35, H + 0.35 + rise, t, mat, fit(l, mat, t, 0.8)))[0], y = H + 0.35 + rise;
      for (const s of [-1, 1]) {
        k.brace(s * (E + 0.5), H + 0.2, s * 0.1, y - 0.1, 0.4, mat, fit(l, mat, 0.4, 0.9, { from: k.at(s * E, H + 0.2), to: king, skin: 'roof', density: 1.8, k: G }));
        if (bays > 2) k.col(s * W, H + 0.35, H + 0.35 + rise * 0.42, 0.3, mat);
      }
      for (let j = 0; j < bays; j++) k.wall(xs[j] + t / 2, xs[j + 1] - t / 2, 0, H, 'card', { skin: j === (bays >> 1) ? 'door' : 'planks' });
      k.block(-1.6, -0.5, H + 0.35, H + 1.2, 'card', { skin: 'hay' });
      if (silo) { const x = E + 1.8; for (let i = 0; i < 2 + (l > 4); i++) grip(G, k.block(x - 1, x + 1, i * 2.4, i * 2.4 + 2.4, 'cork', fit(l, 'cork', 2, i ? 1.3 : 0.8, { skin: 'tank' }))); }
    } };
  },
  office(r, l) {
    const bays = 2 + (l > 3), n = Math.min(5, 2 + (l + 1 >> 1)), W = r(2.8, 3.8), t = r1(0.4 + l * 0.05), mat = l < 2 ? 'cork' : 'board', xs = row(bays + 1, W), G = Math.min(4, 1 + l);
    return { w: bays * W / 2 + 0.8, build(k) {
      const y = frame(k, xs, 0, n, 2.3, { t, mat, s: 0.45, smat: 'board', over: 0.3, cuts: bays > 2 ? [0] : [], wall: (i, j) => (i === 0 ? (j ? 'shopfront' : 'door') : (i + j) % 2 ? 'windows:2x1' : null), post: (i) => fit(l, mat, t, i ? 1.1 : 0.8), slab: () => fit(l, 'board', 0.45, 1.2) });
      grip(G, k.pieces.filter((b) => b.kind !== 'wall'));
      const x = pickOf(r, xs.slice(0, -1)); pickOf(r, SIGNS); k.block(x, x + 2, y, y + 1, 'card', { skin: 'sign:' + SIGNS[l] }); // (the draw keeps the old buildings as they were)
    } };
  },
};
export const ODD_KINDS = Object.keys(KINDS);

const THING = ['gnome', 'flamingo', 'planter', 'taxi', 'kiosk', 'foodtruck', 'fountain', 'limousine', 'statue', 'telescope', 'band', 'teatrolley'];
const WIDE = { gnome: 0.8, flamingo: 1.2, planter: 2.4, taxi: 3.8, kiosk: 2.8, foodtruck: 4.6, fountain: 4, limousine: 6.4, statue: 1.8, telescope: 1.6, band: 5, teatrolley: 2 };
// The site object for an entry of the table.
export function oddFrom(e, n) {
  const make = () => KINDS[e.kind](source(e.seed), e.level), first = make(), r = source(e.seed + 500), type = pickOf(r, THING), side = r(0, 1) > 0.5 ? 1 : -1;
  return {
    id: 'odd-' + n, odd: true, index: e.level * 5 + 2, district: e.level, name: e.name, client: e.client, note: e.note, par: e.par, line: first.line, safe: 1.7 + e.level * 0.15,
    things: [[type, side * r1(first.w + WIDE[type] / 2 + r(1, 2.2) + e.level * 0.25)]],
    build(k) { make().build(k); },
  };
}

// Name, client and note for every kind, one for each level. tools/odd_table.mjs puts them in the table below.
export const WORDS = {
  garage: [
    ["Dad's Garage", "Mum", "Eleven bicycles, no car. He is at the shops until four."],
    ["Lock-up 14", "The landlord", "The tenant left in a hurry. He also left the smell."],
    ["Bus Depot Shed", "Depot manager", "It holds two buses. We have four. You see the problem."],
    ["The Pit Stop", "Kev", "I fixed cars here for years. Some of them even left."],
    ["Taxi Office", "Night dispatcher", "Upstairs the office, downstairs the cabs, everywhere the fumes."],
    ["Fire Station 3", "Chief Abara", "Please be careful with the pole. We are taking the pole."],
    ["Garage Deluxe", "A man with six cars", "He is buying a seventh, so it all has to come down."],
    ["The Mayor's Garage", "Nobody you know", "You were never here. Neither was the third car."],
  ],
  huts: [
    ["Three Beach Huts", "The Pratt sisters", "One each. We all wanted the blue one, so take all three."],
    ["Bathing Huts", "Lifeguard Tim", "They are full of sand. Everything is full of sand."],
    ["Fishing Huts", "Old Marlow", "Never caught a thing. The green one came closest."],
    ["Changing Cabins", "Pool attendant", "The doors stopped closing in July. July was busy."],
    ["Holiday Cabins", "Happy Days Ltd.", "Two stars. One was for the view, and the view has moved."],
    ["Ski Huts", "The ski school", "No snow for five winters. We teach pottery now."],
    ["Market Stalls", "Stall holders' union", "We voted on it. Then we argued about the vote."],
    ["Observation Huts", "The bird club", "The birds were watching us. It got uncomfortable."],
  ],
  scaffold: [
    ["Forgotten Scaffold", "A neighbour", "The house was finished in spring. Nobody came back for this."],
    ["Painter's Tower", "Luigi", "I painted the wrong wall from it. Best forget the whole thing."],
    ["Camera Tower", "The film crew", "The film was cut. Now cut the tower."],
    ["Diving Platform", "The swimming club", "There was meant to be a pool under it."],
    ["Scaffold to Nowhere", "The council", "Section one of a scheme that has no section two."],
    ["Concert Tower", "A sound engineer", "The band asked for louder, and higher. Then they broke up."],
    ["Test Frame B", "Dr. Lund", "It passed every test except the one about being needed."],
    ["The Tall Scaffold", "Site foreman", "We built a scaffold to build the scaffold. Do not ask."],
  ],
  house: [
    ["Half a House", "The other half", "We split up before the roof went on."],
    ["Weekend Project", "Gary", "I watched four videos. There were five videos."],
    ["Plot 7", "The builder", "The money ran out halfway across the top floor."],
    ["Show Home", "Sunny Homes", "It showed people exactly the wrong things."],
    ["The Extension", "Mr. and Mrs. Boon", "The extension got an extension. The house left."],
    ["Dream House", "A dreamer", "I woke up."],
    ["Villa Almost", "The bank", "It belongs to us now. We did not want it either."],
    ["The Unfinished One", "An heir", "Grandfather said he would finish it or die. Well."],
  ],
  containers: [
    ["Two Boxes on Stilts", "A site manager", "The office is upstairs. The stairs were in the other box."],
    ["Pop-up Shop", "Bea", "It popped up. I would like it to pop down."],
    ["Lost Cargo", "Harbour master", "Nobody has claimed them, and one of them hums."],
    ["Container Cafe", "Two brothers", "Flat white, flat roof, flat sales. Now flat cafe."],
    ["Student Housing", "The university", "It was temporary in 1998."],
    ["Dockside Stack", "Port authority", "Please do not open the red one. Dropping it is fine."],
    ["The Box Hotel", "A start-up", "We disrupted sleeping. Mostly for the guests."],
    ["High Stack", "A crane driver", "I bet I could stack one more. I won, technically."],
  ],
  footbridge: [
    ["Duck Pond Bridge", "The park keeper", "They drained the pond. The ducks still use the bridge."],
    ["Garden Bridge", "Lady Farrow", "It crosses nothing. It was romantic for a year."],
    ["Lovers' Bridge", "The locksmith", "Nine hundred padlocks. It weighs more than it carries."],
    ["Station Footbridge", "The railway", "The platform moved. The bridge was not told."],
    ["Ring Road Bridge", "Traffic office", "People preferred the road, which says a lot."],
    ["Campus Bridge", "The dean", "It joined two departments that had been happier apart."],
    ["The Millennium Bridge, Sort Of", "The council", "It opened nine years late and it wobbles on Tuesdays."],
    ["Skyway", "The airport", "It leads to Gate 40. There are 39 gates."],
  ],
  barn: [
    ["Small Barn", "Farmer Pike", "The cow is out. The owl is out. The hay said it would rather stay."],
    ["Goat Shed", "Farmer Pike's sister", "The goats have eaten most of the posts for you."],
    ["Barn and Silo", "Farmer Pike again", "The barn leans on the silo. Or the silo on the barn."],
    ["Dance Barn", "The square dance club", "The floor could not take one more polka."],
    ["The Long Barn", "A cattle dealer", "It is a long barn. I do not know what else to tell you."],
    ["Cider Barn", "Apple Annie", "Do it quickly, please. The fumes have a kick."],
    ["Wedding Barn", "A wedding planner", "Rustic, they said. Then it rained on ninety guests."],
    ["The Great Barn", "Farmer Pike, retired", "My father built it, and his father said it would not last. Prove him right."],
  ],
  office: [
    ["Corner Office", "An accountant", "It is all deductible. I checked twice."],
    ["Second Opinion", "Two dentists", "He says it should come out. I agree."],
    ["The Annex", "Head of annexes", "It was built for the paperwork about building it."],
    ["Copy Centre", "Copy Centre", "Toner in every wall. Wear something dark."],
    ["Insurance House", "Claims department", "We are covered for everything except this. Go ahead."],
    ["Ministry of Forms", "Form 27b", "Please demolish in triplicate."],
    ["Consulting House", "Three consultants", "We looked into it for a year. Our advice is dynamite."],
    ["The Old Head Office", "The new head office", "Everybody moved across the street. Do it while they watch."],
  ],
};

// The odd jobs, eight a level, each proven solvable (tests/odd_solutions.json). Written by tools/odd_table.mjs.
export const ODD = [
  { kind: 'garage', seed: 2, level: 0, par: 2, name: "Dad's Garage", client: "Mum", note: "Eleven bicycles, no car. He is at the shops until four." },
  { kind: 'huts', seed: 1, level: 0, par: 2, name: "Three Beach Huts", client: "The Pratt sisters", note: "One each. We all wanted the blue one, so take all three." },
  { kind: 'scaffold', seed: 2, level: 0, par: 1, name: "Forgotten Scaffold", client: "A neighbour", note: "The house was finished in spring. Nobody came back for this." },
  { kind: 'house', seed: 2, level: 0, par: 1, name: "Half a House", client: "The other half", note: "We split up before the roof went on." },
  { kind: 'containers', seed: 9, level: 0, par: 3, name: "Two Boxes on Stilts", client: "A site manager", note: "The office is upstairs. The stairs were in the other box." },
  { kind: 'footbridge', seed: 2, level: 0, par: 1, name: "Duck Pond Bridge", client: "The park keeper", note: "They drained the pond. The ducks still use the bridge." },
  { kind: 'barn', seed: 1, level: 0, par: 2, name: "Small Barn", client: "Farmer Pike", note: "The cow is out. The owl is out. The hay said it would rather stay." },
  { kind: 'office', seed: 1, level: 0, par: 1, name: "Corner Office", client: "An accountant", note: "It is all deductible. I checked twice." },
  { kind: 'garage', seed: 102, level: 1, par: 1, name: "Lock-up 14", client: "The landlord", note: "The tenant left in a hurry. He also left the smell." },
  { kind: 'huts', seed: 101, level: 1, par: 2, name: "Bathing Huts", client: "Lifeguard Tim", note: "They are full of sand. Everything is full of sand." },
  { kind: 'scaffold', seed: 104, level: 1, par: 1, name: "Painter's Tower", client: "Luigi", note: "I painted the wrong wall from it. Best forget the whole thing." },
  { kind: 'house', seed: 102, level: 1, par: 1, name: "Weekend Project", client: "Gary", note: "I watched four videos. There were five videos." },
  { kind: 'containers', seed: 102, level: 1, par: 1, name: "Pop-up Shop", client: "Bea", note: "It popped up. I would like it to pop down." },
  { kind: 'footbridge', seed: 101, level: 1, par: 1, name: "Garden Bridge", client: "Lady Farrow", note: "It crosses nothing. It was romantic for a year." },
  { kind: 'barn', seed: 101, level: 1, par: 2, name: "Goat Shed", client: "Farmer Pike's sister", note: "The goats have eaten most of the posts for you." },
  { kind: 'office', seed: 101, level: 1, par: 2, name: "Second Opinion", client: "Two dentists", note: "He says it should come out. I agree." },
  { kind: 'garage', seed: 201, level: 2, par: 1, name: "Bus Depot Shed", client: "Depot manager", note: "It holds two buses. We have four. You see the problem." },
  { kind: 'huts', seed: 201, level: 2, par: 3, name: "Fishing Huts", client: "Old Marlow", note: "Never caught a thing. The green one came closest." },
  { kind: 'scaffold', seed: 201, level: 2, par: 1, name: "Camera Tower", client: "The film crew", note: "The film was cut. Now cut the tower." },
  { kind: 'house', seed: 201, level: 2, par: 1, name: "Plot 7", client: "The builder", note: "The money ran out halfway across the top floor." },
  { kind: 'containers', seed: 201, level: 2, par: 1, name: "Lost Cargo", client: "Harbour master", note: "Nobody has claimed them, and one of them hums." },
  { kind: 'footbridge', seed: 201, level: 2, par: 4, name: "Lovers' Bridge", client: "The locksmith", note: "Nine hundred padlocks. It weighs more than it carries." },
  { kind: 'barn', seed: 209, level: 2, par: 2, name: "Barn and Silo", client: "Farmer Pike again", note: "The barn leans on the silo. Or the silo on the barn." },
  { kind: 'office', seed: 201, level: 2, par: 3, name: "The Annex", client: "Head of annexes", note: "It was built for the paperwork about building it." },
  { kind: 'garage', seed: 303, level: 3, par: 2, name: "The Pit Stop", client: "Kev", note: "I fixed cars here for years. Some of them even left." },
  { kind: 'huts', seed: 301, level: 3, par: 3, name: "Changing Cabins", client: "Pool attendant", note: "The doors stopped closing in July. July was busy." },
  { kind: 'scaffold', seed: 304, level: 3, par: 1, name: "Diving Platform", client: "The swimming club", note: "There was meant to be a pool under it." },
  { kind: 'house', seed: 301, level: 3, par: 1, name: "Show Home", client: "Sunny Homes", note: "It showed people exactly the wrong things." },
  { kind: 'containers', seed: 301, level: 3, par: 1, name: "Container Cafe", client: "Two brothers", note: "Flat white, flat roof, flat sales. Now flat cafe." },
  { kind: 'footbridge', seed: 301, level: 3, par: 2, name: "Station Footbridge", client: "The railway", note: "The platform moved. The bridge was not told." },
  { kind: 'barn', seed: 301, level: 3, par: 2, name: "Dance Barn", client: "The square dance club", note: "The floor could not take one more polka." },
  { kind: 'office', seed: 301, level: 3, par: 2, name: "Copy Centre", client: "Copy Centre", note: "Toner in every wall. Wear something dark." },
  { kind: 'garage', seed: 404, level: 4, par: 1, name: "Taxi Office", client: "Night dispatcher", note: "Upstairs the office, downstairs the cabs, everywhere the fumes." },
  { kind: 'huts', seed: 401, level: 4, par: 3, name: "Holiday Cabins", client: "Happy Days Ltd.", note: "Two stars. One was for the view, and the view has moved." },
  { kind: 'scaffold', seed: 401, level: 4, par: 3, name: "Scaffold to Nowhere", client: "The council", note: "Section one of a scheme that has no section two." },
  { kind: 'house', seed: 402, level: 4, par: 3, name: "The Extension", client: "Mr. and Mrs. Boon", note: "The extension got an extension. The house left." },
  { kind: 'containers', seed: 401, level: 4, par: 3, name: "Student Housing", client: "The university", note: "It was temporary in 1998." },
  { kind: 'footbridge', seed: 401, level: 4, par: 2, name: "Ring Road Bridge", client: "Traffic office", note: "People preferred the road, which says a lot." },
  { kind: 'barn', seed: 401, level: 4, par: 3, name: "The Long Barn", client: "A cattle dealer", note: "It is a long barn. I do not know what else to tell you." },
  { kind: 'office', seed: 401, level: 4, par: 2, name: "Insurance House", client: "Claims department", note: "We are covered for everything except this. Go ahead." },
  { kind: 'garage', seed: 501, level: 5, par: 2, name: "Fire Station 3", client: "Chief Abara", note: "Please be careful with the pole. We are taking the pole." },
  { kind: 'huts', seed: 503, level: 5, par: 4, name: "Ski Huts", client: "The ski school", note: "No snow for five winters. We teach pottery now." },
  { kind: 'scaffold', seed: 501, level: 5, par: 2, name: "Concert Tower", client: "A sound engineer", note: "The band asked for louder, and higher. Then they broke up." },
  { kind: 'house', seed: 509, level: 5, par: 3, name: "Dream House", client: "A dreamer", note: "I woke up." },
  { kind: 'containers', seed: 501, level: 5, par: 3, name: "Dockside Stack", client: "Port authority", note: "Please do not open the red one. Dropping it is fine." },
  { kind: 'footbridge', seed: 501, level: 5, par: 3, name: "Campus Bridge", client: "The dean", note: "It joined two departments that had been happier apart." },
  { kind: 'barn', seed: 508, level: 5, par: 4, name: "Cider Barn", client: "Apple Annie", note: "Do it quickly, please. The fumes have a kick." },
  { kind: 'office', seed: 502, level: 5, par: 3, name: "Ministry of Forms", client: "Form 27b", note: "Please demolish in triplicate." },
  { kind: 'garage', seed: 603, level: 6, par: 2, name: "Garage Deluxe", client: "A man with six cars", note: "He is buying a seventh, so it all has to come down." },
  { kind: 'huts', seed: 601, level: 6, par: 6, name: "Market Stalls", client: "Stall holders' union", note: "We voted on it. Then we argued about the vote." },
  { kind: 'scaffold', seed: 601, level: 6, par: 2, name: "Test Frame B", client: "Dr. Lund", note: "It passed every test except the one about being needed." },
  { kind: 'house', seed: 604, level: 6, par: 7, name: "Villa Almost", client: "The bank", note: "It belongs to us now. We did not want it either." },
  { kind: 'containers', seed: 601, level: 6, par: 5, name: "The Box Hotel", client: "A start-up", note: "We disrupted sleeping. Mostly for the guests." },
  { kind: 'footbridge', seed: 601, level: 6, par: 2, name: "The Millennium Bridge, Sort Of", client: "The council", note: "It opened nine years late and it wobbles on Tuesdays." },
  { kind: 'barn', seed: 602, level: 6, par: 5, name: "Wedding Barn", client: "A wedding planner", note: "Rustic, they said. Then it rained on ninety guests." },
  { kind: 'office', seed: 601, level: 6, par: 2, name: "Consulting House", client: "Three consultants", note: "We looked into it for a year. Our advice is dynamite." },
  { kind: 'garage', seed: 701, level: 7, par: 2, name: "The Mayor's Garage", client: "Nobody you know", note: "You were never here. Neither was the third car." },
  { kind: 'huts', seed: 702, level: 7, par: 6, name: "Observation Huts", client: "The bird club", note: "The birds were watching us. It got uncomfortable." },
  { kind: 'scaffold', seed: 701, level: 7, par: 3, name: "The Tall Scaffold", client: "Site foreman", note: "We built a scaffold to build the scaffold. Do not ask." },
  { kind: 'house', seed: 701, level: 7, par: 5, name: "The Unfinished One", client: "An heir", note: "Grandfather said he would finish it or die. Well." },
  { kind: 'containers', seed: 702, level: 7, par: 3, name: "High Stack", client: "A crane driver", note: "I bet I could stack one more. I won, technically." },
  { kind: 'footbridge', seed: 701, level: 7, par: 2, name: "Skyway", client: "The airport", note: "It leads to Gate 40. There are 39 gates." },
  { kind: 'barn', seed: 704, level: 7, par: 5, name: "The Great Barn", client: "Farmer Pike, retired", note: "My father built it, and his father said it would not last. Prove him right." },
  { kind: 'office', seed: 701, level: 7, par: 2, name: "The Old Head Office", client: "The new head office", note: "Everybody moved across the street. Do it while they watch." },
];
export const oddSite = (n) => oddFrom(ODD[n], n);
