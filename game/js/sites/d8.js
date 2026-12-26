// District 8, Skyline. See docs/BUILDINGS.md for how to write a building.
import { frame, grip } from '../odd.js';

export default [
  {
    // Six roofs threaded on one old tree. The trunk is harder than any charge, and only two of the corner posts matter.
    id: 'pagoda', name: 'Hotel Golden Pagoda', client: 'Madam Ito', note: 'Everybody stares at the cedar in the middle. It is eight hundred years old and very stubborn. Nobody looks at the corners.',
    par: 2, safe: 2.6, things: [['planter', 13.5], ['limousine', 19.5]],
    build(k) {
      k.block(-9, 9, 0, 0.9, 'cork', { skin: 'stone', hard: 6 });
      let y = 0.9;
      for (let i = 0; i < 6; i++) {
        const w = 6.4 - i * 0.75, H = 3.4 - i * 0.12, e = w + 2.3 - i * 0.12;
        grip(70, k.col(0, y, y + H, 1.4, 'balsa', { hard: 5, tough: 3 }));
        for (const s of [-1, 1]) {
          grip(34, k.col(s * w, y, y + H, 0.5, 'balsa', { skin: 'paint:red', hard: 7 }));
          k.wall(Math.min(s * 0.7, s * (w - 0.25)), Math.max(s * 0.7, s * (w - 0.25)), y, y + H, 'card', { skin: 'paper' });
        }
        grip(10, k.slab(-e, e, y + H, 0.55, 'balsa', [], { skin: 'eave', density: 1.8, hard: 9 }));
        for (const s of [-1, 1]) k.block(Math.min(s * e, s * (e - 0.7)), Math.max(s * e, s * (e - 0.7)), y + H + 0.55, y + H + 1, 'balsa', { skin: 'eave' });
        y += H + 0.55;
      }
      k.col(0, y, y + 3.4, 0.35, 'brass'); k.disc(0, y + 3.8, 0.4, 'brass');
    },
  },
  {
    // It stands on one foot and gets wider all the way up. Balance is everything it has.
    id: 'upside-down', name: 'The Topsy Building', client: 'Ms. Quill, architect', note: 'The plans arrived upside down, and I was too proud to say so. Thirty years I have been waiting for this.',
    par: 1, safe: 2.4, things: [['telescope', -9], ['taxi', -13]],
    build(k) {
      const n = 8, H = 3, S = 0.6, half = (i) => 2.2 + i * 1.45;
      let y = 0;
      for (let i = 0; i < n; i++) {
        const w = half(i), v = half(i + 1);
        grip(i ? 14 : 40, k.col(-1.4, y, y + H, 0.9, 'board', { hard: i ? 5 : 4.8, tough: 3, skin: 'core' }), k.col(1.4, y, y + H, 0.9, 'board', { hard: i ? 5 : 4.8, tough: 3, skin: 'core' }));
        grip(10, k.slab(-v - 0.3, v + 0.3, y + H, S, 'board', [], { hard: 6, tough: 1.5 }));
        for (const s of [-1, 1]) {
          if (i) k.wall(Math.min(s * 1.9, s * (w - 0.4)), Math.max(s * 1.9, s * (w - 0.4)), y, y + H, 'card', { skin: `curtain:${1 + (i >> 1)}x2` });
        }
        y += H + S;
      }
      y = 0;
      for (let i = 0; i < n; i++) { for (const s of [-1, 1]) if (i) k.brace(s * half(i), y - 0.1, s * half(i + 1), y + H + 0.1, 0.55, 'board', { k: 10, hard: 3, strong: 1.5 }); y += H + S; }
      k.block(-6, 6, y, y + 1.6, 'card', { skin: 'sign:THIS WAY UP' });
    },
  },
  {
    // All the weight is at the top and all the strength is in the waist.
    id: 'needle', name: 'The Needle', client: 'The tourist board', note: 'The restaurant at the top turns once an hour. We would like it to turn a bit further, just the once.',
    par: 2, line: 15.1, safe: 2.6, things: [['telescope', -10.5], ['band', 13]],
    build(k) {
      const O = { hard: 5.5, tough: 3, skin: 'paint:white' };
      grip(20, k.slab(-8.2, 8.2, 0, 0.6, 'board', [], { skin: 'stone', hard: 9 }));
      const waist = grip(20, k.block(-1.8, 1.8, 13, 15, 'board', { hard: 2.2, tough: 4, skin: 'lattice' }))[0];
      const pad = k.at(0, 0.3);
      for (const s of [-1, 1]) { k.brace(s * 7, 0.5, s * 1.4, 13.4, 1, 'board', { ...O, k: 30, stiff: true, from: pad, to: waist }); }
      for (let i = 0; i < 4; i++) k.col(0, 0.6 + i * 3.1, 3.7 + i * 3.1, 0.8, 'acrylic', { skin: 'glass' });
      let y = 15;
      for (let i = 0; i < 4; i++) { for (const s of [-1, 1]) grip(34, k.col(s * (1.2 - i * 0.1), y, y + 3.2, 0.7, 'board', O)); grip(20, k.slab(-1.8, 1.8, y + 3.2, 0.3, 'board', [], { hard: 12 })); y += 3.5; }
      grip(20, k.slab(-5, 5, y, 0.8, 'board', [], { hard: 5, skin: 'paint:white' })); y += 0.8;
      for (const x of [-4.2, 0, 4.2]) grip(14, k.col(x, y, y + 2, 0.5, 'board', { hard: 4 }));
      for (const s of [-1, 1]) k.wall(Math.min(s * 0.3, s * 3.9), Math.max(s * 0.3, s * 3.9), y, y + 2, 'acrylic', { skin: 'pod' });
      grip(6, k.slab(-7, 7, y + 2, 0.9, 'board', [], { hard: 4, skin: 'paint:white', density: 3.4 })); y += 2.9;
      for (const x of [-5, 0, 5]) grip(10, k.col(x, y, y + 1.6, 0.5, 'board', { hard: 4 }));
      for (const s of [-1, 1]) k.wall(Math.min(s * 0.3, s * 4.7), Math.max(s * 0.3, s * 4.7), y, y + 1.6, 'acrylic', { skin: 'pod' });
      k.slab(-5.6, 5.6, y + 1.6, 0.6, 'board', [], { hard: 3, skin: 'roof' }); y += 2.2;
      k.col(0, y, y + 3, 0.7, 'brass'); k.col(0, y + 3, y + 6, 0.35, 'brass', { skin: 'lamp' });
    },
  },
  {
    // Thirty offices stand on four columns, four columns stand on one beam, and the beam stands on two legs.
    id: 'skyscraper', name: 'One Meridian Place', client: 'Meridian Holdings', note: 'They wanted an open lobby, so nothing upstairs reaches the ground. The engineer still wakes up at night.',
    par: 2, safe: 2.4, things: [['bus', 17.5], ['fountain', 24]],
    build(k) {
      const xs = [-8, -2.7, 2.7, 8];
      for (const s of [-1, 1]) grip(20, k.col(s * 6, 0, 5.4, 2, 'board', { hard: 2, skin: 'stone' }));
      const yb = 5.4;
      grip(10, k.slab(-9, 9, yb, 1.7, 'board', [0], { hard: 2.2, skin: 'lattice' }));
      let y = yb + 1.7;
      for (let i = 0; i < 9; i++) {
        for (const x of xs) grip(7, k.col(x, y, y + 2.5, 0.7, 'board', { hard: 5.5, tough: 3 }));
        for (let j = 0; j < 3; j++) if ((i + j) % 2 === 0) k.wall(xs[j] + 0.35, xs[j + 1] - 0.35, y, y + 2.5, 'acrylic', { skin: 'curtain:4x2' });
        grip(7, k.slab(-8.8, 8.8, y + 2.5, 0.5, 'board', [0], { hard: 7, tough: 2 }));
        y += 3;
      }
      k.block(-3, 3, y, y + 2.4, 'card', { skin: 'sign:ONE' }); k.col(0, y + 2.4, y + 5.4, 0.3, 'brass', { skin: 'lamp' });
    },
  },
  {
    // The sign is a beam. Everything above stands on it, everything below hangs from it. It lies loose on two
    // bearings, and the two words meet in the middle.
    id: 'head-office', name: 'Head Office', client: 'You', note: 'Everybody asks if the sign on the front is a joke. It is not. It is holding up the third floor and everything above it.',
    par: 1, line: 14.7, safe: 2.6, things: [['desk', -21], ['statue', -26]],
    build(k) {
      // two brick legs
      for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (const d of [-0.9, 0.9]) grip(14, k.block(s * 10 + d - 0.9, s * 10 + d + 0.9, r * 2.6, r * 2.6 + 2.6, 'cork', { hard: 2.7, tough: 3, skin: r ? 'brick' : 'stone' }));
      for (const s of [-1, 1]) k.block(s * 10 - 0.5, s * 10 + 0.5, 10.4, 10.8, 'brass', { hard: 5, skin: 'stone' }); // bridge bearings, really
      const y0 = 10.8;
      const L = k.block(-11.8, 0, y0, y0 + 3, 'brass', { density: 1, tough: 2, skin: 'sign:LOAD' }), R = k.block(0, 11.8, y0, y0 + 3, 'brass', { density: 1, tough: 2, skin: 'sign:BEARING' });
      k.glue(L, R, 0, y0 + 1.5, 1, 0, 1.6, { k: 14 });
      // what hangs from it
      for (let i = 0; i < 2; i++) {
        const y = 7.4 - i * 3.2;
        for (const s of [-1, 1]) {
          const f = k.slab(Math.min(s * 0.1, s * 8), Math.max(s * 0.1, s * 8), y, 0.45, 'board', [], { hard: 1.6 })[0], up = i ? k.at(s * 4, 7.6) : s < 0 ? L : R;
          for (const x of [1, 7.2]) k.cable(s * x, i ? 7.5 : y0 + 0.2, s * x, y + 0.4, { from: up, to: f, k: 4 });
          k.wall(Math.min(s * 0.3, s * 7.8), Math.max(s * 0.3, s * 7.8), y + 0.45, y + 2.9, 'acrylic', { skin: 'shopfront' });
        }
      }
      // what stands on it
      const xs = [-9.6, -3.4, 3.4, 9.6];
      let y = y0 + 3;
      for (let i = 0; i < 6; i++) {
        const q = i > 3 ? xs.slice(1, 3) : xs, e = i > 3 ? 4.4 : 10.4;
        for (const x of q) grip(6, k.col(x, y, y + 2.6, 0.8, 'board', { hard: 5, tough: 3 }));
        for (let j = 0; j + 1 < q.length; j++) if ((i + j) % 2 || i > 3) k.wall(q[j] + 0.4, q[j + 1] - 0.4, y, y + 2.6, 'card', { skin: 'windows:3x2' });
        grip(6, k.slab(-e, e, y + 2.6, 0.5, 'board', [0], { hard: 7, tough: 2, skin: i === 5 ? 'roof' : null }));
        y += 3.1;
      }
      k.block(-1.6, 1.6, y, y + 1.4, 'card', { skin: 'stripes:yellow' }); k.disc(0, y + 2.4, 1, 'lead', { skin: 'paint:black' });
    },
  },
];
