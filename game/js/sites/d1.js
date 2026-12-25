// District 1, Back Gardens. See docs/BUILDINGS.md for how to write a building.
export default [
  { // Two posts and a heavy roof. Any post will do; the roof itself is too thick to blow up.
    id: 'shed', name: 'Garden Shed', client: 'Mrs. Okafor', note: 'Two posts and a very heavy roof. The gnome likes it. I do not.',
    par: 1, line: 1.5, safe: 1.3, things: [['gnome', -3.4]],
    build(k) {
      k.col(-1.6, 0, 2.3, 0.32); k.col(1.6, 0, 2.3, 0.32);
      k.wall(-1.44, 0.3, 0, 2.3, 'balsa', { skin: 'planks' }); k.wall(0.3, 1.44, 0, 2.3, 'balsa', { skin: 'door' });
      k.block(-2.2, 2.2, 2.3, 2.95, 'balsa', { skin: 'roof' });
    },
  },
  { // A cantilever: one post on the right, and a tie at the back that keeps the roof from tipping.
    id: 'carport', name: 'Carport', client: 'Dale from number 9', note: 'One post and a bit of wire. My brother in law built it. We no longer speak.',
    par: 1, line: 1.2, safe: 1.6, things: [['birdbath', -5]],
    build(k) {
      k.col(1.1, 0, 2.7, 0.32, 'balsa', { hard: 1.4 }); const pad = k.block(2.7, 3.7, 0, 0.35, 'board', { skin: 'stone', hard: 2 });
      k.slab(-3.9, 3.4, 2.7, 0.34, 'balsa', [], { skin: 'corrugated', density: 1.3, hard: 2.5 });
      const ring = k.block(3.08, 3.32, 2.46, 2.7, 'balsa', { skin: 'iron' });
      k.cable(3.2, 0.35, 3.2, 2.5, { from: pad, to: ring });
    },
  },
  { // The trunk is too thick to blow. The house hangs on the two braces beside it, and they meet at one spot.
    id: 'treehouse', name: 'Treehouse', client: 'Mr. and Mrs. Lindqvist', note: 'The children are 34 and 36 now. House and crown can go. We keep the trunk.',
    par: 1, line: 3, safe: 1.7, things: [['gnome', 4.4]],
    build(k) {
      const trunk = k.col(0, 0, 3, 0.8, 'balsa', { skin: 'bark', hard: 2 });
      k.slab(-2.8, 2.8, 3, 0.3, 'balsa', [0], { skin: 'planks', hard: 2.5 });
      k.brace(-0.4, 1.1, -2.4, 3, 0.26, 'balsa', { from: trunk }); k.brace(0.4, 1.1, 2.4, 3, 0.26, 'balsa', { from: trunk });
      for (const x of [-2.2, -0.3, 0.3, 2.2]) k.col(x, 3.3, 5.2, 0.3);
      k.wall(-2.05, -0.45, 3.3, 5.2, 'balsa', { skin: 'planks' }); k.wall(0.45, 2.05, 3.3, 5.2, 'balsa', { skin: 'windows:1x1' });
      k.slab(-2.7, 2.7, 5.2, 0.4, 'balsa', [0], { skin: 'roof', hard: 2, density: 0.8 });
      k.disc(-1.7, 6.3, 0.7, 'card', { skin: 'leaves', density: 0.1 }); k.disc(0, 6.55, 0.95, 'card', { skin: 'leaves', density: 0.1 }); k.disc(1.7, 6.35, 0.75, 'card', { skin: 'leaves', density: 0.1 });
    },
  },
  { // The roof hangs from the mast by two cables. The glass carries nothing and the benches are benches.
    id: 'bus-shelter', name: 'Bus Shelter', client: 'The council', note: 'We want it gone before anyone finds out there is no bus.',
    par: 1, line: 1.8, safe: 1.4, things: [['phonebox', 5]],
    build(k) {
      k.col(0, 0, 2.92, 0.56, 'balsa', { skin: 'iron', hard: 1.6, density: 0.5 }); const mast = k.col(0, 2.92, 4.6, 0.4, 'balsa', { skin: 'iron' });
      const [a] = k.slab(-3.6, -0.28, 2.6, 0.32, 'balsa', [], { skin: 'corrugated', density: 1.4, hard: 3 }), [b] = k.slab(0.28, 3.6, 2.6, 0.32, 'balsa', [], { skin: 'corrugated', density: 1.4, hard: 3 });
      k.cable(-3, 2.92, 0, 4.4, { from: a, to: mast }); k.cable(3, 2.92, 0, 4.4, { from: b, to: mast });
      for (const s of [-1, 1]) { k.block(s * 1.9 - 1.1, s * 1.9 + 1.1, 0, 0.5, 'balsa', { skin: 'bench' }); for (const x of [1.1, 2.7]) k.wall(s * x - 0.8, s * x + 0.8, 0.5, 2.6, 'acrylic', { skin: 'glass' }); }
      k.block(-0.7, 0.7, 4.6, 5.3, 'card', { skin: 'sign:BUS' });
    },
  },
  { // Slim posts in pairs: one charge between two posts takes both. Two pairs on one side tip the roof.
    id: 'bandstand', name: 'Bandstand', client: 'Parks department', note: 'The brass band practises on Sundays. The neighbours chipped in for this job.',
    par: 2, line: 2.2, safe: 1.6, things: [['icecream', 5.6]],
    build(k) {
      k.block(-3.8, 3.8, 0, 0.5, 'board', { skin: 'stone', hard: 2 });
      for (const x of [-3.1, 0, 3.1]) for (const d of [-0.3, 0.3]) k.col(x + d, 0.5, 3.4, 0.22, 'balsa', { skin: 'paint:white' });
      for (const s of [-1, 1]) k.wall(s * 1.55 - 1.2, s * 1.55 + 1.2, 0.5, 1.2, 'card', { skin: 'lattice' });
      k.slab(-3.8, 3.8, 3.4, 0.3, 'balsa', [], { skin: 'paint:green', hard: 3 });
      k.block(-2.9, 2.9, 3.7, 4.5, 'balsa', { skin: 'dome', hard: 2, density: 0.7 }); k.block(-0.5, 0.5, 4.5, 5.1, 'balsa', { skin: 'dome' }); k.col(0, 5.1, 5.8, 0.14, 'balsa', { skin: 'paint:white' });
    },
  },
];
