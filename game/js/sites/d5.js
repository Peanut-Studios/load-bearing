// District 5, Suburbs. See docs/BUILDINGS.md for how to write a building.
import { frame, grip } from '../odd.js';

const steps = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

export default [
  {
    // The rooms stand on thin posts over the carports. The sign beside them is heavy and tall enough to lie down on them.
    id: 'motel', name: 'Roadside Motel', client: 'Dale, night manager', note: 'Seven rooms, all vacant. The sign has been the best thing here for years. Let it make an entrance.',
    par: 2, line: 4.2, safe: 2.2, things: [['flamingo', -16.6], ['taxi', 21]],
    build(k) {
      const xs = steps(-11, 9.3, 7);
      const y = frame(k, xs, 0, 1, 2.3, { t: 0.6, mat: 'board', s: 0.45, over: 0.5, wall: (i, j) => (j % 3 === 1 ? null : 'cars:1') });
      frame(k, xs, y, 1, 2.2, { t: 0.45, mat: 'cork', s: 0.4, smat: 'board', over: 0.5, wall: (i, j) => (j % 2 ? 'windows:2x1' : 'door'), slab: () => ({ skin: 'roof' }) });
      k.block(-13.6, -11.8, 0, 2.3, 'cork', { skin: 'brick' }); k.block(-13.6, -11.8, 2.3, 4.95, 'cork', { skin: 'brick' });
      k.col(13, 0, 4.5, 0.9, 'brass', { hard: 1.2 }); k.col(13, 4.5, 9, 0.9, 'brass', { hard: 1.2 });
      k.block(10.6, 15.4, 9, 12, 'board', { skin: 'sign:MOTEL', density: 2.5 });
      k.block(11.4, 14.6, 12, 13, 'card', { skin: 'stripes:red' });
    },
  },
  {
    // The screen hangs from a beam between two masts, and each mast is a pair. The posts under it only hold the fence.
    id: 'drive-in', name: 'Starlite Drive-in', client: 'Ray', note: 'Forty years of films, and now a car wash. The masts hold it all up, or the fence does. I only ever sold popcorn.',
    par: 2, safe: 2.2, things: [['foodtruck', 16.5], ['taxi', 21.5]],
    build(k) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) for (const d of [9.1, 10.7]) grip(12, k.col(s * d, i * 5, i * 5 + 5, 0.7, 'board', { skin: 'lattice', hard: 1.3 }));
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.brace(s * 9.2, i * 5 + 0.3, s * 10.6, i * 5 + 4.7, 0.3, 'board', { k: 10 });
      grip(12, k.slab(-11.1, 11.1, 15, 0.9, 'board', [], { skin: 'lattice', hard: 1.4 }));
      k.slab(-8, 8, 4.4, 0.3, 'balsa', [-4, 0, 4]);
      frame(k, [-7.85, -4, 0, 4, 7.85], 4.7, 2, 4.1, { t: 0.3, mat: 'balsa', s: 0.3, over: 0, wall: () => 'screen' });
      for (const x of [-7, -3, 3, 7]) k.cable(x, 15, x, 13.4);
      for (const x of steps(-7.5, 7.5, 4)) k.col(x, 0, 2.6, 0.25, 'balsa', { skin: 'planks' });
      for (let i = 0; i < 4; i++) k.wall(-7.5 + i * 3.75 + 0.12, -3.75 + i * 3.75 - 0.12, 0, 2.6, 'card', { skin: 'planks' });
    },
  },
  {
    // Six heavy decks on four columns: blow one storey and the block only gets shorter. Every storey has to meet the next with some speed.
    id: 'car-park', name: 'Multi-storey Car Park', client: 'The council', note: 'Level 4 smells and nobody knows why. Please make it all level 0.',
    par: 3, line: 6.6, safe: 3, things: [['bus', -18], ['kiosk', -23.5]],
    build(k) {
      const xs = [-10, -3.4, 3.4, 10], from = k.pieces.length;
      const y = frame(k, xs, 0, 6, 2, { t: 0.9, s: 0.7, over: 0.8, cuts: [], wall: (i, j) => ((i + j) % 2 ? 'cars:3' : null), wmat: 'acrylic', post: () => ({ tough: 0.6 }) });
      k.block(-10.4, -7.4, y, y + 1.8, 'cork', { skin: 'door' }); k.block(5, 10, y, y + 1.6, 'card', { skin: 'sign:PARK' });
      grip(3, k.pieces.slice(from));
    },
  },
  {
    // The rafters push the brick walls apart. A thin rod under the roof holds the walls together.
    id: 'bowling', name: 'Gutterball Lanes', client: 'Marge', note: 'No pillars anywhere, my late husband was very proud of that. He never did explain the rod.',
    par: 1, safe: 2, things: [['planter', -19], ['limousine', 22]],
    build(k) {
      const T = { hard: 4, skin: 'tiles', density: 2.5, k: 5 };
      for (const s of [-1, 1]) for (let i = 0; i < 2; i++) grip(12, k.block(s * 12.6 - 0.6, s * 12.6 + 0.6, i * 2.6, i * 2.6 + 2.6, 'cork', { skin: 'brick', hard: 4 }));
      grip(8, k.slab(-13.2, 13.2, 5.2, 0.35, 'brass', [-7, 0, 7], { hard: 2.4 }));
      const top = k.block(-0.8, 0.8, 9.6, 10.4, 'board', { hard: 4 });
      for (const s of [-1, 1]) {
        const mid = k.block(s * 6.4 - 0.5, s * 6.4 + 0.5, 7.4, 8.2, 'board', { hard: 4 });
        k.brace(s * 12.6, 5.5, s * 6.4, 7.8, 0.7, 'board', { ...T, to: mid, stiff: true });
        k.brace(s * 6.4, 7.8, s * 0.4, 10, 0.7, 'board', { ...T, from: mid, to: top, stiff: true });
        k.brace(s * 6.4, 7.4, s * 3.2, 5.55, 0.25, 'balsa', { from: mid });
      }
      k.block(-0.8, 0.8, 10.4, 13.4, 'balsa', { skin: 'pin' });
      for (const x of [-7.2, -2.4, 2.4, 7.2]) k.wall(x - 2.4, x + 2.4, 0, 2.6, 'card', { skin: 'lanes' });
    },
  },
  {
    // A forest of thin posts that can carry anything straight down and nothing sideways: the slanted sticks do that.
    id: 'coaster', name: 'The Wooden Widowmaker', client: 'Uncle Bruno, owner', note: 'Never lost a customer. Lost several hats. It sways a bit, that is part of the ticket.',
    par: 2, safe: 3, things: [['foodtruck', -21.5], ['band', 21.5]],
    build(k) {
      const top = [2.4, 6.6, 10.8, 13, 10.8, 6.6, 3.6, 5, 7.6, 7.6, 5, 2.4], dx = 3, x0 = -16.5, H = 3, B = 0.26, T = 0.4;
      const n = top.map((h) => Math.max(1, Math.ceil((h - 0.5) / (H + B)))), yAt = (i) => i * (H + B), O = { hard: 2, k: 5 };
      top.forEach((h, i) => { for (let s = 0; s < n[i]; s++) grip(5, k.col(x0 + i * dx, yAt(s), s === n[i] - 1 ? h : yAt(s) + H, T, 'balsa', { hard: 2 })); });
      for (let s = 0; s < 5; s++) for (let i = 0; i + 1 < top.length; i++) {
        const xa = x0 + i * dx, xb = xa + dx, y = yAt(s);
        if (n[i] > s + 1 && n[i + 1] > s + 1) grip(5, k.slab(xa - (n[i - 1] > s + 1 ? 0 : T / 2), xb + (n[i + 2] > s + 1 ? 0 : T / 2), y + H, B, 'balsa', [], { hard: 2 }));
        if (n[i] <= s || n[i + 1] <= s) continue;
        const a = Math.min(y + H, top[i]) - 0.3, b = Math.min(y + H, top[i + 1]) - 0.3;
        if ((i + s) % 2) k.brace(xa, y + 0.3, xb, b, 0.22, 'balsa', O); else k.brace(xa, a, xb, y + 0.3, 0.22, 'balsa', O);
      }
      for (let i = 0; i + 1 < top.length; i++) k.brace(x0 + i * dx, top[i] - 0.05, x0 + (i + 1) * dx, top[i + 1] - 0.05, 0.4, 'balsa', { ...O, skin: 'track', density: 2 });
    },
  },
];
