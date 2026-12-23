// District 4, Old Town. See docs/BUILDINGS.md for how to write a building.
export default [
  { // Too tall for the street. One bite low on one side fells it whole; a second bite higher up, on the other side and a moment earlier, folds it.
    id: 'chimney', name: 'Factory Chimney', client: 'Vikram Shah, Lofts at the Mill', note: 'We sold the flats as chimney view. Then we sold them again as sky view.',
    par: 2, line: 6, safe: 1.8, things: [['pub', -14], ['showflat', 14]],
    build(k) {
      const n = 17, h = 1.2;
      for (let i = 0; i < n; i++) {
        const w = 1.7 - i * 0.045, y = i * h, sk = { skin: 'brick' };
        if (i < 3 || i === 8 || i === 9) { k.block(-w, 0, y, y + h, 'cork', sk); k.block(0, w, y, y + h, 'cork', sk); } else k.block(-w, w, y, y + h, 'cork', { skin: 'brick', hard: 1.4 });
      }
      k.block(-1.25, 1.25, n * h, n * h + 0.6, 'cork', { skin: 'stone', hard: 2 });
    },
  },
  { // The steeple is the hammer: bite its foot on the nave side and it comes down along the whole church.
    id: 'church', name: 'St. Oswin\'s', client: 'Reverend Clarke', note: 'The congregation is down to me and a bat. The bat has found somewhere warmer.',
    par: 2, line: 4.5, safe: 5, things: [['bikes', -8.8], ['statue', 14.8]],
    build(k) {
      // steeple
      for (let i = 0; i < 8; i++) {
        const y = i * 1.2;
        if (i < 3) { k.block(-5.6, -4.1, y, y + 1.2, 'cork', { skin: 'stone' }); k.block(-4.1, -2.6, y, y + 1.2, 'cork', { skin: 'stone' }); }
        else k.block(-5.6, -2.6, y, y + 1.2, 'cork', { skin: i === 7 ? 'louvre' : 'stone', hard: 1.4 });
      }
      k.slab(-5.9, -2.3, 9.6, 0.3, 'board', [], { skin: 'stone', hard: 2 });
      k.block(-5.1, -3.1, 9.9, 11.4, 'balsa', { skin: 'clock' }); k.block(-4.9, -3.3, 11.4, 14.4, 'balsa', { skin: 'spire' }); k.block(-4.25, -3.95, 14.4, 15.4, 'brass', { skin: 'cross' });
      // nave
      for (const x of [0.2, 3, 5.8, 8.6]) k.col(x, 0, 4.6, 0.6, 'cork', { skin: 'stone' });
      for (const x of [-1.2, 1.6, 4.4, 7.2]) k.wall(x - 1.1, x + 1.1, 0, 4.6, 'cork', { skin: x === 7.2 ? 'rose' : 'arch', density: 0.35 });
      k.slab(-2.45, 9, 4.6, 0.4, 'balsa', [1.6, 5.8], { skin: 'stone', hard: 2 });
      for (const x of [-2.2, 0.2, 3, 5.8, 8.6]) k.col(x, 5, 7, 0.36, 'balsa', { hard: 2 }); for (const x of [-1, 1.6, 4.4, 7.2]) k.wall(x - 0.95, x + 0.95, 5, 7, 'acrylic', { skin: 'glass' });
      k.slab(-2.45, 9, 7, 0.4, 'balsa', [1.6, 5.8], { skin: 'tiles', hard: 2 });
      k.block(9, 10, 0, 1.4, 'cork', { skin: 'stone' });
    },
  },
  { // A post mill: the whole house turns on one post, and the post does not even touch the ground. Four slanted bars carry it.
    id: 'windmill', name: 'Windmill', client: 'The Van Dyke sisters', note: 'It turns to face the wind. One of us turns it back. Take it away before we stop speaking.',
    par: 2, line: 4.2, safe: 5, things: [['birdbath', -8]],
    build(k) {
      const post = k.col(0, 1.5, 5, 0.9, 'balsa', { skin: 'bark', hard: 4 }); k.col(0, 1.2, 1.5, 0.4, 'balsa', { skin: 'bark', hard: 5 });
      for (const s of [-1, 1]) { k.block(s * 3 - 0.5, s * 3 + 0.5, 0, 0.8, 'cork', { skin: 'brick', hard: 4 }); }
      k.slab(-3.6, 3.6, 0.8, 0.4, 'balsa', [], { skin: 'planks', hard: 5 });
      for (const s of [-1, 1]) { k.brace(s * 2.9, 1.2, s * 0.45, 3.6, 0.34, 'balsa', { to: post, hard: 3.6 }); k.brace(s * 1.9, 1.2, s * 0.45, 2.7, 0.3, 'balsa', { to: post, hard: 3.6 }); }
      k.slab(-2.4, 2.4, 5, 0.5, 'balsa', [], { skin: 'planks', hard: 5 });
      for (let i = 0; i < 3; i++) { const w = 2.2 - i * 0.15; k.block(-w, 0, 5.5 + i * 1.7, 7.2 + i * 1.7, 'card', { skin: 'planks', hard: 5 }); k.block(0, w, 5.5 + i * 1.7, 7.2 + i * 1.7, 'card', { skin: i ? 'windows:1x1' : 'door', hard: 5 }); }
      const cap = k.block(-2, 2, 10.6, 11.8, 'balsa', { skin: 'roof', hard: 3 });
      for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) k.brace(dx * 0.2, 11 + dy * 0.2, dx * 3.6, 11 + dy * 3.6, 0.5, 'card', { skin: 'sail', from: cap, stiff: true });
    },
  },
  { // Each arch pushes its neighbours outwards. Take a pier away and the push runs along the whole line.
    id: 'viaduct', name: 'Stone Viaduct', client: 'Network Heritage', note: 'The last train was in 1964. It is still officially on its way.',
    par: 2, line: 5.4, safe: 1.8, things: [['phonebox', -16], ['ducksign', 16]],
    build(k) {
      const S = 6, H = 7.2, C = 1.8;
      for (let i = 0; i <= 4; i++) {
        const x = (i - 2) * S, w = i === 0 || i === 4 ? 1 : 0.42;
        for (let c = 0; c < 4; c++) { k.block(x - w, x, c * C, c * C + C, 'cork', { skin: 'stone', strong: w === 1 ? 2 : 1 }); k.block(x, x + w, c * C, c * C + C, 'cork', { skin: 'stone', strong: w === 1 ? 2 : 1 }); }
        k.block(x - 0.9, x + 0.9, H, H + 0.6, 'cork', { skin: 'stone', hard: 2 });
      }
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * S;
        const key = k.block(x - 0.5, x + 0.5, H + 2.1, H + 3, 'cork', { skin: 'stone', hard: 1.8 });
        for (const s of [-1, 1]) k.brace(x + s * 2.4, H + 0.6, x + s * 0.4, H + 2.4, 0.6, 'cork', { skin: 'stone', to: key });
      }
      for (let i = 0; i <= 4; i++) { const x = (i - 2) * S; k.block(x - 0.5, x + 0.5, H + 0.6, H + 3, 'cork', { skin: 'stone', hard: 2 }); }
      k.slab(-13, 13, H + 3, 0.6, 'board', [-6, 0, 6], { skin: 'stone', hard: 2 });
      k.slab(-13, 13, H + 3.6, 0.3, 'balsa', [-6, 0, 6], { skin: 'lattice', hard: 3, strong: 4 });
    },
  },
  { // Neighbours touching distance on both sides: it has to drop straight down. The heavy clock room hangs on the core behind the brick.
    id: 'clock-tower', name: 'Clock Tower', client: 'Mayor Pell', note: 'It has been ten past four since the war. My statue stays. So does the lunch place.',
    par: 2, line: 5.5, safe: 3, things: [['statue', -11], ['pub', 11]],
    build(k) {
      const F = 5, H = 3;
      for (let f = 0; f < F; f++) {
        const y = f * (H + 0.4);
        for (const x of [-2.6, 2.6]) k.col(x, y, y + H, 0.6, 'cork', { skin: 'brick', hard: f ? 3 : 1 });
        for (const x of [-0.7, 0.7]) k.col(x, y, y + H, 0.6, 'board', { skin: 'stone', hard: f ? 2 : 1 });
        k.wall(-2.3, -1, y, y + H, 'cork', { skin: f ? 'windows:1x2' : 'arch', density: 0.4 }); k.wall(1, 2.3, y, y + H, 'cork', { skin: f ? 'windows:1x2' : 'arch', density: 0.4 });
        k.wall(-0.4, 0.4, y, y + H, 'cork', { skin: f ? 'windows:1x2' : 'door', density: 0.4 });
        k.slab(-3, 3, y + H, 0.4, 'balsa', [], { skin: 'stone', hard: 6 });
      }
      const t = F * (H + 0.4);
      k.block(-2.6, 0, t, t + 3, 'cork', { skin: 'stone' }); k.block(0, 2.6, t, t + 3, 'cork', { skin: 'clock' });
      k.slab(-3, 3, t + 3, 0.4, 'board', [], { skin: 'stone', hard: 2 });
      k.block(-1.8, 1.8, t + 3.4, t + 4.8, 'balsa', { skin: 'dome' }); k.col(0, t + 4.8, t + 6.4, 0.24, 'balsa', { skin: 'spire' });
    },
  },
];
