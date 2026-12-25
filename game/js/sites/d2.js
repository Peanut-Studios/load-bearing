// District 2, High Street. See docs/BUILDINGS.md for how to write a building.
export default [
  { // The whole upper house stands on the beam over the shop window: a brick pier at one end, two iron posts at the other.
    id: 'corner-shop', name: 'Corner Shop', client: 'Mr. Demir', note: 'Forty years of holding up my own ceiling with tins. You try it.',
    par: 2, line: 3.4, safe: 3, things: [['hotdog', 7]],
    build(k) {
      for (let i = 0; i < 4; i++) for (const x of [-3.6, -2.8]) k.block(x - 0.4, x + 0.4, i * 0.675, i * 0.675 + 0.675, 'cork', { skin: 'brick' });
      k.col(0.7, 0, 2.7, 0.4, 'balsa', { skin: 'iron', hard: 1.5 }); k.col(3.7, 0, 2.7, 0.4, 'balsa', { skin: 'iron', hard: 1.5 });
      k.wall(-2.4, 0.5, 0, 2.7, 'acrylic', { skin: 'shopfront' }); k.wall(0.9, 2.5, 0, 2.7, 'acrylic', { skin: 'shopfront' }); k.wall(2.5, 3.5, 0, 2.7, 'balsa', { skin: 'door' });
      k.slab(-4, 4, 2.7, 0.5, 'board', [], { skin: 'sign:DEMIR & SONS', hard: 3 });
      for (let f = 0; f < 2; f++) {
        const y = 3.2 + f * 2.7;
        for (const x of [-3.7, -1.25, 1.25, 3.7]) k.col(x, y, y + 2.4, 0.4, 'cork', { skin: 'brick', hard: 2 });
        for (const x of [-2.475, 0, 2.475]) k.wall(x - 1, x + 1, y, y + 2.4, 'cork', { skin: 'windows:2x2', density: 0.35 });
        k.slab(-4, 4, y + 2.4, 0.3, 'balsa', [-1.25, 1.25], { skin: 'planks', hard: 3 });
      }
      k.block(-4.2, 4.2, 8.6, 8.95, 'balsa', { skin: 'roof', hard: 2 }); k.block(-3.4, -2.6, 8.95, 10, 'cork', { skin: 'chimney-pot' });
    },
  },
  { // Hinged legs, a little off plumb: only the two raking braces keep them up.
    id: 'billboard', name: 'Billboard', client: 'Bright & Early Advertising', note: 'A flight, some soap and a pie. In eleven years nobody has called, not even about the pie.',
    par: 3, line: 2.6, safe: 3, things: [['birdbath', 9.2]],
    build(k) {
      k.slab(-5, 5, 3.2, 0.34, 'balsa', [0], { skin: 'planks', hard: 3 });
      for (const x of [-4.8, -1.6, 1.6, 4.8]) k.col(x, 3.54, 6.6, 0.26, 'balsa');
      for (const x of [-3.2, 0, 3.2]) k.wall(x - 1.5, x + 1.5, 3.54, 6.6, 'card', { skin: 'billboard' });
      k.slab(-5, 5, 6.6, 0.3, 'balsa', [0], { skin: 'planks', hard: 3 });
      for (const x of [-4.4, -1.5, 1.5, 4.4]) k.brace(x - 0.2, 0, x, 3.2, 0.4, 'balsa', { hard: 2.2 });
      for (const x of [-3.9, 0.9]) k.brace(x, 0, x + 2.8, 3.2, 0.18, 'brass', { skin: 'iron', from: k.w.ground });
    },
  },
  { // Two houses with hinged outer walls that lean on the wall between them.
    id: 'semi', name: 'The Semi', client: 'Pam (left) and Steve (right)', note: 'We share one wall and no opinions. Please take both halves.',
    par: 1, line: 3.2, safe: 3, things: [['gnome', -7.4], ['van', 9]],
    build(k) {
      const H = 2.5, T = 0.3;
      for (let f = 0; f < 2; f++) {
        const y = f * (H + T);
        for (const s of [-1, 1]) {
          k.block(Math.min(0, s * 0.6), Math.max(0, s * 0.6), y, y + H, 'cork', { skin: 'brick' });
          k.slab(Math.min(0, s * 6), Math.max(0, s * 6), y + H, T, 'balsa', [], { skin: 'planks', hard: 3 });
          k.wall(Math.min(s * 0.6, s * 3), Math.max(s * 0.6, s * 3), y, y + H, 'cork', { skin: f ? 'windows:2x2' : 'door', density: 0.35 });
          k.wall(Math.min(s * 3, s * 5.5), Math.max(s * 3, s * 5.5), y, y + H, 'cork', { skin: 'windows:2x2', density: 0.35 });
        }
      }
      for (let f = 0; f < 2; f++) for (const s of [-1, 1]) k.brace(s * 5.9, f * (H + T), s * 5.7, f * (H + T) + H, 0.4, 'balsa', { skin: 'brick', hard: 2.2 });
      const top = 2 * (H + T);
      for (const s of [-1, 1]) { k.block(Math.min(0, s * 0.6), Math.max(0, s * 0.6), top, top + 2.2, 'cork', { skin: 'brick' }); k.brace(s * 5.9, top, s * 0.6, top + 2.1, 0.3, 'balsa', { skin: 'tiles' }); }
      k.block(-0.6, 0.6, top + 2.2, top + 3, 'cork', { skin: 'chimney-pot' });
    },
  },
  { // A heavy tank on four braced legs. Break both stages of one side and it walks off that way.
    id: 'water-tower', name: 'Water Tower', client: 'Thistledown Water Board', note: 'It is empty. We checked twice, because last time we only checked once.',
    par: 2, safe: 3, things: [['van', -8.4]],
    build(k) {
      const X = [-2.4, -0.8, 0.8, 2.4];
      for (const x of X) { k.col(x, 0, 3.4, 0.4); k.col(x, 3.7, 7, 0.4); }
      k.slab(-2.8, 2.8, 3.4, 0.3, 'balsa', [], { hard: 2 });
      k.slab(-3.1, 3.1, 7, 0.4, 'balsa', [], { skin: 'planks', hard: 2 });
      for (const y of [0.2, 3.9]) for (const x of [-2.4, 0.8]) { k.brace(x, y, x + 1.6, y + 3, 0.16); k.brace(x + 1.6, y, x, y + 3, 0.16); }
      for (const s of [-1, 1]) for (const f of [0, 1]) k.block(Math.min(0, s * 2.6), Math.max(0, s * 2.6), 7.4 + f * 1.6, 9 + f * 1.6, 'balsa', { skin: 'tank', density: 1.2 });
      k.block(-2.8, 2.8, 10.6, 11.5, 'card', { skin: 'spire' });
    },
  },
  { // The price sign is the counterweight: it hangs on one end so that the long end does not tip.
    id: 'petrol', name: 'Petrol Station', client: 'Gus, Gus Gas', note: 'Two posts and a very big roof. The sign is heavier than it looks, like the prices.',
    par: 1, line: 2.7, safe: 1.4, things: [['van', 13]],
    build(k) {
      k.col(-1.8, 0, 4, 0.54, 'board', { strong: 2, hard: 1.3 }); k.col(0.6, 0, 4, 0.54, 'board', { strong: 2, hard: 1.3 });
      k.slab(-5, 10, 4, 0.5, 'balsa', [], { skin: 'stripes:red', hard: 3 });
      k.block(1, 6, 4.5, 5.5, 'card', { skin: 'sign:GUS GAS' });
      for (const x of [-4.6, -3.4]) k.col(x, 3.3, 4, 0.24, 'balsa', { skin: 'iron', strong: 2.5 });
      k.block(-5, -3, 1.9, 3.3, 'board', { skin: 'sign:1.89', density: 3.7 });
      for (const x of [2.6, 4.4]) k.block(x - 0.3, x + 0.3, 0, 1.1, 'card', { skin: 'pump' });
    },
  },
];
