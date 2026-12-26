// District 3, Harbour. See docs/BUILDINGS.md for how to write a building.
export default [
  { // Hinged stilts, all leaning out to sea: two chains to the quay are the only thing that keeps the house at home.
    id: 'boathouse', name: 'Boathouse', client: 'Captain Ilse Brandt', note: 'She is moored, like everything I own. Forty years and she never drifted once.',
    par: 1, line: 3, safe: 3, things: [['rowboat', 9.9]],
    build(k) {
      const G = k.w.ground;
      k.block(-9, -7.2, 0, 2.9, 'board', { skin: 'stone', hard: 3 }); k.block(-7.2, -5.4, 0, 2.9, 'board', { skin: 'stone', hard: 3 });
      const [deck] = k.slab(-4.6, 4.6, 3, 0.36, 'balsa', [0], { skin: 'planks', hard: 5 });
      for (const x of [-4.1, -2, 0.4, 2.3, 4.2]) k.brace(x - 0.3, 0, x, 3, 0.36, 'balsa', { hard: 4, from: G });
      const top = k.block(-5.65, -5.4, 2.9, 3.2, 'balsa', { skin: 'iron', strong: 3 }), low = k.block(-5.4, -5.18, 1.9, 2.2, 'balsa', { skin: 'iron', strong: 3 });
      k.cable(-4.4, 3.2, -5.5, 3.1, { from: deck, to: top, k: 4 }); k.cable(-4.4, 3.05, -5.3, 2.05, { from: deck, to: low, k: 4 });
      for (const x of [-4, -1.35, 1.35, 4]) k.col(x, 3.36, 5.6, 0.3, 'balsa', { hard: 5 });
      k.wall(-3.85, -1.5, 3.36, 5.6, 'card', { skin: 'windows:2x1' }); k.wall(-1.2, 1.2, 3.36, 5.6, 'card', { skin: 'garage' }); k.wall(1.5, 3.85, 3.36, 5.6, 'card', { skin: 'windows:2x1' });
      k.slab(-4.7, 4.7, 5.6, 0.3, 'balsa', [0], { skin: 'planks', hard: 5 });
      k.brace(-4.6, 5.9, 0, 7.7, 0.28, 'balsa', { skin: 'tiles', hard: 5 }); k.brace(4.6, 5.9, 0, 7.7, 0.28, 'balsa', { skin: 'tiles', hard: 5 }); k.col(0, 5.9, 7.7, 0.3, 'balsa', { hard: 5 });
    },
  },
  { // Masonry, two blocks wide: take a bite out of one side of the foot and it falls that way, like a tree.
    id: 'lighthouse', name: 'Lighthouse', client: 'Edna Frost, keeper', note: 'The light goes. My cottage stays. I will be watching from the kitchen window.',
    par: 1, line: 4.5, safe: 1.8, things: [['cottage', 4.9]],
    build(k) {
      const n = 12, h = 0.95;
      for (let i = 0; i < n; i++) { const w = 1.7 - i * 0.06, sk = i % 2 ? 'paint:white' : 'paint:red'; if (i > 3) k.block(-w, w, i * h, i * h + h, 'cork', { skin: sk, hard: 1.3 }); else { k.block(-w, 0, i * h, i * h + h, 'cork', { skin: sk }); k.block(0, w, i * h, i * h + h, 'cork', { skin: sk }); } }
      const t = n * h;
      k.slab(-1.6, 1.6, t, 0.3, 'balsa', [], { skin: 'iron', hard: 2 }); k.block(-0.8, 0.8, t + 0.3, t + 1.7, 'acrylic', { skin: 'lamp-room' }); k.block(-1, 1, t + 1.7, t + 2.5, 'balsa', { skin: 'dome' });
    },
  },
  { // Three top heavy silos in a row, two legs each: tip two the same way and they take the third with them.
    id: 'silos', name: 'Grain Silos', client: 'Oskar, Harbour Grain', note: 'Empty except for one very fat pigeon. He has been told. They have always stood too close.',
    par: 2, line: 4.6, safe: 1.8, things: [['stall', 10.6]],
    build(k) {
      for (const x of [-4.4, 0, 4.4]) {
        for (const d of [-1.3, 1.3]) k.col(x + d, 0, 2.6, 0.5, 'balsa');
        k.block(x - 0.7, x + 0.7, 1.7, 2.6, 'card', { skin: 'hopper' });
        k.slab(x - 1.8, x + 1.8, 2.6, 0.4, 'board', [], { hard: 2 });
        for (let i = 0; i < 3; i++) for (const s of [0, 1.6]) k.block(x - 1.6 + s, x + s, 3 + i * 2, 5 + i * 2, 'card', { skin: 'corrugated', density: 0.7, hard: 2 });
        k.block(x - 1.6, x + 1.6, 9, 9.8, 'card', { skin: 'dome' });
      }
      k.slab(-5.4, 5.4, 9.8, 0.3, 'balsa', [-2.2, 2.2], { skin: 'planks' });
      for (const x of [-4.9, 4.9]) k.col(x, 10.1, 11.4, 0.24);
      k.wall(-4.7, 4.7, 10.1, 11.4, 'card', { skin: 'windows:8x1' }); k.slab(-5.4, 5.4, 11.4, 0.26, 'balsa', [-2.2, 2.2], { skin: 'roof' });
    },
  },
  { // Every pile carries nearly all it can. Lose two neighbours and the rest go one after another.
    id: 'pier', name: 'Pier Pavilion', client: 'Miss Beaumont', note: 'I danced here in 1961. The floor creaked then too.',
    par: 2, line: 3.8, safe: 4.5, things: [['ducksign', -11.4], ['icecream', 11.8]],
    build(k) {
      const X = []; for (let x = -9; x <= 9.01; x += 2.25) X.push(x);
      for (const x of X) { k.col(x, 0, 3, 0.42, 'balsa', { skin: 'iron' }); k.block(x - 0.4, x + 0.4, 3, 3.2, 'balsa', { skin: 'iron' }); }
      k.slab(-9.5, 9.5, 3.2, 0.36, 'balsa', X.slice(1, -1), { skin: 'planks' });
      for (const x of [-4.2, -1.4, 1.4, 4.2]) k.col(x, 3.56, 6, 0.34, 'balsa', { skin: 'paint:white' });
      for (const x of [-2.8, 0, 2.8]) k.wall(x - 1.2, x + 1.2, 3.56, 6, 'acrylic', { skin: 'glass' });
      k.slab(-5, 5, 6, 0.5, 'board', [0], { skin: 'stripes:blue' });
      k.block(-4.9, -2.9, 6.5, 7.8, 'balsa', { skin: 'dome' }); k.block(2.9, 4.9, 6.5, 7.8, 'balsa', { skin: 'dome' }); k.block(-2, 2, 6.5, 7.3, 'balsa', { skin: 'sign:PAVILION' }); k.block(-1.6, 1.6, 7.3, 9.2, 'balsa', { skin: 'dome' });
      for (const x of [-7.9, 7.9]) { k.block(x - 0.6, x + 0.6, 3.56, 4.9, 'balsa', { skin: 'stripes:red' }); }
    },
  },
  { // The long arm and the counterweight hang from one mast. Without the weight it goes over the front, without the front cable over the back.
    id: 'crane', name: 'Harbour Crane', client: 'Dockmaster Adeyemi', note: 'That crate has hung there since the containers came. Nobody dares to ask what is in it.',
    par: 1, line: 4.4, safe: 2, things: [['rowboat', 13.1], ['phonebox', -8.6]],
    build(k) {
      const h3 = { hard: 3.2 };
      for (const y of [0, 4]) { for (const x of [-1.4, 1.4]) k.col(x, y, y + 3.7, 0.5, 'balsa', h3); k.slab(-1.8, 1.8, y + 3.7, 0.3, 'balsa', [], { hard: 5 }); k.brace(-1.2, y + 0.2, 1.2, y + 3.5, 0.2, 'balsa', h3); k.brace(1.2, y + 0.2, -1.2, y + 3.5, 0.2, 'balsa', h3); }
      const [back, , front] = k.slab(-6, 11, 8, 0.6, 'balsa', [-1.8, 1.8], { skin: 'lattice', hard: 3, strong: 3 });
      const mast = k.col(0, 8.6, 11.8, 0.5, 'balsa', { skin: 'iron' });
      k.cable(-5.6, 8.6, 0, 11.5, { from: back, to: mast, k: 4 }); k.cable(10.4, 8.6, 0, 11.6, { from: front, to: mast, k: 4 }); k.cable(5.5, 8.6, 0, 11.4, { from: front, to: mast, k: 4 });
      const ring = k.block(-5.05, -4.75, 7.1, 7.4, 'balsa', { skin: 'iron' }); k.block(-6, -3.8, 5.3, 7.1, 'board', { skin: 'weight', density: 1.8 }); k.cable(-4.9, 8, -4.9, 7.35, { from: back, to: ring, k: 4 });
      k.block(-3.1, -1.8, 8.6, 9.8, 'card', { skin: 'windows:1x1' });
      const crate = k.block(8.6, 9.6, 3.6, 4.6, 'balsa', { skin: 'planks' }); k.cable(9.1, 8, 9.1, 4.6, { from: front, to: crate });
    },
  },
];
