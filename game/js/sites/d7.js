// District 7, Downtown. See docs/BUILDINGS.md for how to write a building.
import { frame, grip } from '../odd.js';

export default [
  {
    // One long truss holds up the roof and leans on the tower; the sign pulls the tower the other way.
    id: 'picture-palace', name: 'The Roxy', client: 'Mr. Bell, projectionist', note: 'Two thousand seats and not one pillar in the way. All of that ceiling hangs on one truss. Splendid view of it from row F.',
    par: 1, line: 5, safe: 2.6, things: [['limousine', -24], ['kiosk', 22]],
    build(k) {
      const O = { hard: 3 };
      for (let i = 0; i < 5; i++) {
        const y = i * 3.6;
        grip(8, k.col(-12.6, y, y + 3.1, 0.8, 'board', O), k.col(-9.6, y, y + 3.1, 0.8, 'board', O), k.slab(-13, -9.2, y + 3.1, 0.5, 'board', [], O));
        k.wall(-12.2, -10, y, y + 3.1, 'card', { skin: i ? 'windows:1x2' : 'door' });
      }
      grip(8, ...'YXOR'.split('').map((c, i) => k.block(-15.4, -13, 8 + i * 2.3, 10.3 + i * 2.3, 'balsa', { skin: 'sign:' + c, density: 1.6 })));
      k.block(-12.6, -9.6, 18, 19.2, 'card', { skin: 'stripes:red' });
      const yb = 9, D = 2.4, xs = [-9.2, -4.4, 0.4, 5.2, 10, 14.4];
      for (let i = 0; i < 3; i++) grip(8, k.block(13.1, 14.5, i * 3, i * 3 + 3, 'cork', { skin: 'brick', hard: 2 }));
      grip(10, k.slab(-9.2, 14.5, yb, 0.5, 'brass', [2.8], { hard: 3 }), k.slab(-9.2, 14.5, yb + 0.5 + D, 0.6, 'board', [2.8], { skin: 'roof', density: 2, hard: 4 }));
      for (let i = 1; i < 5; i++) grip(16, k.col(xs[i], yb + 0.5, yb + 0.5 + D, 0.4, 'board', { hard: 4 }));
      k.col(14.1, yb + 0.5, yb + 0.5 + D, 0.6, 'board', { hard: 4 });
      for (let i = 0; i < 5; i++) { const a = xs[i] + 0.2, b = xs[i + 1] - 0.2, up = i > 2; k.brace(a, up ? yb + 0.6 : yb + D + 0.4, b, up ? yb + D + 0.4 : yb + 0.6, 0.35, 'board', { k: 12, hard: 3 }); }
      k.wall(-9, 1.9, 0, 5.5, 'card', { skin: 'screen' }); k.wall(2.1, 13, 0, 4, 'card', { skin: 'poster' });
      k.slab(8.4, 13.1, 5.6, 0.5, 'board', [], { skin: 'balcony' });
    },
  },
  {
    // Three thin stacks standing shoulder to shoulder, not one nail between them. Tip the first one and count to three.
    id: 'flats', name: 'Larkspur House', client: 'The housing office', note: 'Three staircases, three builders, and they never spoke. The blocks only look like one building. Mind the pigeon on 6.',
    par: 3, safe: 2.6, things: [['bus', 17], ['planter', 22.5]],
    build(k) {
      for (let q = -1; q <= 1; q++) {
        const c = q * 6.2; let y = 0;
        for (let i = 0; i < 7; i++) {
          grip(6, k.col(c - 2.6, y, y + 2.7, 0.6, 'board', { hard: i ? 4 : 1.4, tough: 3, skin: 'paint:white' }), k.col(c + 2.6, y, y + 2.7, 0.6, 'board', { hard: i ? 4 : 1.4, tough: 3, skin: 'paint:white' }), k.slab(c - 3.05, c + 3.05, y + 2.7, 0.4, 'board', [], { hard: 6, tough: 1.6 }));
          if (i || !q) k.wall(c - 2.3, c + 2.3, y, y + 2.7, 'card', { skin: !i ? 'door' : (i + q) % 2 ? 'windows:3x1' : 'balcony' });
          y += 3.1;
        }
        if (q) k.block(c - 1, c + 1, y, y + 1.5, 'card', { skin: q > 0 ? 'tank' : 'door' });
      }
    },
  },
  {
    // The floors do not stand on anything. They hang from the beam on the roof, one side balancing the other over the core.
    id: 'hanging-offices', name: 'Pendulum House', client: 'The Pendulum Group', note: 'The architect said columns were for cowards. The core is two metres of concrete, so do not even try.',
    par: 2, safe: 2.2, things: [['fountain', -15.5], ['taxi', -20]],
    build(k) {
      const n = 7, H = 3, y0 = 4;
      for (let i = 0; i < 9; i++) grip(18, k.block(-1.5, 1.5, i * 3, i * 3 + 3, 'board', { skin: 'core', hard: 4 }));
      const hat = grip(3, k.slab(-10, 10, 27, 1.4, 'board', [], { hard: 4, skin: 'lattice' }))[0];
      k.block(-3, 3, 28.4, 30, 'card', { skin: 'sign:PENDULUM' });
      for (const s of [-1, 1]) {
        let above = hat, ya = 27;
        for (let i = n - 1; i >= 0; i--) {
          const y = y0 + i * H + 0.4, f = k.slab(Math.min(s * 1.5, s * 9.6), Math.max(s * 1.5, s * 9.6), y, 0.45, 'board', [], { hard: 1.6 })[0];
          f.grip = 6;
          k.cable(s * 9.1, ya, s * 9.1, y + 0.4, { from: above, to: f, k: 3 }); k.cable(s * 5, ya, s * 5, y + 0.4, { from: above, to: f, k: 3 });
          k.wall(Math.min(s * 1.7, s * 9.4), Math.max(s * 1.7, s * 9.4), y + 0.45, y + 3, 'acrylic', { skin: 'curtain:5x2' });
          above = f; ya = y + 0.05;
        }
      }
    },
  },
  {
    // Two towers that lean away from each other. The bridge between them is the only thing they have in common.
    id: 'mercer-court', name: 'Both Halves of Mercer Court', client: 'Mercer and Mercer', note: 'My brother has the left half, I have the right. We stopped talking in 1987. The bridge keeps us together.',
    par: 2, safe: 2.4, things: [['fountain', 0]],
    build(k) {
      const n = 9, H = 2.7, S = 0.45;
      for (const s of [-1, 1]) {
        let y = 0;
        for (let i = 0; i < n; i++) {
          const out = s * (8 + i * 0.9), inn = s * 5;
          const p = grip(14, k.col(inn, y, y + H, 0.9, 'board', { hard: 5, tough: 3 }), k.col(s * 7.2, y, y + H, 1, 'board', { hard: 5, tough: 3 }))[0];
          if (!i) p.nofoot = true; // the inner legs only rest on the ground
          const a = s * 4.5, b = out + s * 0.6; grip(12, k.slab(Math.min(a, b), Math.max(a, b), y + H, S, 'board', [], { hard: 8, tough: 1.6 }));
          if (i % 2 === 0) k.wall(Math.min(s * 5.45, s * 6.7), Math.max(s * 5.45, s * 6.7), y, y + H, 'card', { skin: 'windows:1x2' });
          if (i > 1) { const c = s * 7.7, d = out - s * 0.1; k.block(Math.min(c, d), Math.max(c, d), y, y + H, 'card', { skin: 'curtain:1x2', tough: 2 }); }
          y += H + S;
        }
      }
      const yb = 6 * (H + S) + H;
      grip(8, k.slab(-4.5, 4.5, yb, S, 'brass', [0], { hard: 1.5 })); k.wall(-4.3, 4.3, yb + S, yb + S + H, 'acrylic', { skin: 'glass' }); grip(8, k.slab(-4.5, 4.5, yb + S + H, S, 'brass', [0], { hard: 1.5 }));
    },
  },
  {
    // The whole gallery is a seesaw. A thin steel tail at the back holds it down.
    id: 'museum', name: 'Museum of Modern Overhang', client: 'The board of trustees', note: 'The critics called it a triumph over gravity. We would like gravity to have a second look.',
    par: 1, line: 6, safe: 2.4, things: [['statue', -13.8], ['band', 25]],
    build(k) {
      const B = 'board', xs = [-9, -3, 3, 9, 15, 20.5];
      for (const x of [-1.5, 1.5]) for (let i = 0; i < 2; i++) grip(8, k.col(x, i * 3, i * 3 + 3, 1.6, B, { hard: 3 }));
      grip(5, k.slab(-9.6, 21, 6, 0.8, B, [9], { hard: 4 }), xs.map((x) => k.col(x, 6.8, 10.8, 0.6, B, { hard: 3 })), k.slab(-9.6, 21, 10.8, 0.6, B, [9], { skin: 'roof', hard: 5 }));
      for (let i = 0; i < 5; i++) { k.wall(xs[i] + 0.3, xs[i + 1] - 0.3, 6.8, 10.8, 'card', { skin: i % 2 ? 'gallery' : 'curtain:4x2' }); k.brace(xs[i] + 0.2, i < 2 ? 7 : 10.6, xs[i + 1] - 0.2, i < 2 ? 10.6 : 7, 0.35, B, { k: 8, hard: 3 }); }
      grip(6, k.block(-9.8, -7.8, 0, 1.4, 'cork', { skin: 'stone', hard: 4 })); grip(5, k.col(-8.8, 1.4, 6, 0.4, 'brass', { hard: 4 }));
      k.block(17, 20.6, 11.4, 12.8, 'card', { skin: 'sign:MODERN' }); k.disc(-5, 12.6, 1.2, 'card', { skin: 'paint:red' });
    },
  },
];
