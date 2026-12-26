// District 6, Industry. See docs/BUILDINGS.md for how to write a building.
import { frame, grip } from '../odd.js';

export default [
  {
    // A brick hourglass on a ring of slanted legs. Nothing up there can pull, so losing the legs on one side is enough.
    id: 'cooling-tower', name: 'Cooling Tower No. 4', client: 'Northern Steam', note: 'It makes clouds. We are getting out of clouds. The top just sits there, the legs do the work.',
    par: 2, line: 9.4, safe: 3, things: [['kiosk', -15.5], ['teatrolley', -19]],
    build(k) {
      const half = (y) => { const q = (y - 19) / 10; return 5 * Math.sqrt(1 + q * q); };
      k.slab(-9.7, 9.7, 3, 1.2, 'board', [], { skin: 'shell', strong: 3, hard: 5 });
      grip(8, k.slab(-9.7, 9.7, 0, 0.4, 'cork', [-3.3, 3.3], { skin: 'stone', hard: 12 }));
      for (const x of [-8.4, -5.04, -1.68, 1.68, 5.04, 8.4]) for (const s of [-1, 1]) k.brace(x + s * 0.2, 0.3, x + s * 1.1, 3.1, 0.6, 'board', { strong: 3, k: 5 });
      let y = 4.2;
      for (let r = 0; r < 6; r++) {
        const h = 3.4, w = half(y + h / 2), skin = r === 4 ? 'shell-red' : 'shell';
        for (const s of [-1, 1]) { grip(8, k.block(s * w - 0.7, s * w + 0.7, y, y + h, 'cork', { skin, tough: 4, hard: 6 })); }
        k.wall(-w + 0.7, w - 0.7, y, y + h, 'card', { skin });
        y += h; const v = Math.max(w, half(y + h / 2)) + 0.75;
        grip(8, k.slab(-v, v, y, 0.5, 'cork', [], { skin, tough: 1.5, hard: 14 })); y += 0.5;
      }
    },
  },
  {
    // Each post stands on a hinge and leans on the next roof. The brick office at the end holds up the whole row.
    id: 'sawtooth', name: 'Sawtooth Mill', client: 'Pym and Sons', note: 'We made saws here. Yes, the roof was a joke. The office at the end was built strong because the accounts were in it.',
    par: 1, line: 4.4, safe: 2, things: [['teatrolley', -21.4], ['foodtruck', 24.5]],
    build(k) {
      const n = 5, L = 6, x0 = -16, feet = [];
      for (let i = 0; i < n; i++) { // a post on a hinge
        const shoe = k.block(x0 + i * L - 0.6, x0 + i * L + 0.6, 0, 0.4, 'cork', { skin: 'stone', hard: 3 });
        const p = k.col(x0 + i * L, 0.4, 8.4, 0.6, 'board', { skin: 'paint:white', hard: 3 });
        p.loose = true; k.glue(shoe, p, x0 + i * L, 0.4, 0, 1, 0.6, { pin: true }); feet.push(p);
      }
      const xe = x0 + n * L;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) grip(9, k.block(xe + c * 1.5, xe + 1.5 + c * 1.5, r * 2, r * 2 + 2, 'cork', { skin: c ? 'windows:1x1' : 'brick' }));
      k.slab(xe - 0.3, xe + 3.3, 6, 0.4, 'board', [], { skin: 'roof' });
      k.block(xe + 1.6, xe + 2.8, 6.4, 9.4, 'cork', { skin: 'chimney' }); k.block(xe + 1.6, xe + 2.8, 9.4, 12.4, 'cork', { skin: 'chimney-top' });
      const last = k.at(xe + 0.5, 5);
      for (let i = 0; i < n; i++) {
        k.brace(x0 + i * L, 8.2, x0 + (i + 1) * L, 5, 0.6, 'board', { from: feet[i], to: feet[i + 1] || last, skin: 'tiles', density: 2, hard: 2.2 });
        k.wall(x0 + i * L + 0.6, x0 + (i + 1) * L - 0.6, 0, 4.6, 'card', { skin: i % 2 ? 'windows:3x2' : 'brick' });
      }
      k.brace(x0 - 3.4, 0.4, x0 - 0.1, 5, 0.5, 'board', { from: k.block(x0 - 4, x0 - 2.8, 0, 0.5, 'cork', { skin: 'stone' }), to: feet[0] });
    },
  },
  {
    // The wheels hang out past the front legs. The long slanted leg behind does not push, it pulls: steel too thick for
    // a charge, but one saw cut lets go of it.
    id: 'headframe', name: 'Last Shift Colliery', client: 'Gwen, last one out', note: 'That is proper steel, love. Dynamite only polishes it. The long leg does not hold it up, it holds it back.',
    par: 1, safe: 2, things: [['statue', -24.5], ['band', 21]],
    build(k) {
      const o = { hard: 1.7, skin: 'lattice' }, B = 'brass';
      for (let i = 0; i < 3; i++) {
        const y = i * 5.8, back = k.col(-2, y, y + 5.4, 0.7, B, o);
        if (!i) back.nofoot = true; // it only rests on the ground
        k.col(2, y, y + 5.4, 0.7, B, o); k.slab(-2.35, 2.35, y + 5.4, 0.4, B, [], o);
        k.brace(-1.8, y + 5.2, 1.8, y + 0.3, 0.3, B, { hard: 1.7 });
      }
      k.slab(-2.4, 8.6, 17.4, 0.7, B, [], { ...o, strong: 2 }); k.brace(2, 13, 6.4, 17.5, 0.4, B, o);
      k.disc(4.1, 19.9, 1.8, B, { skin: 'wheel-spokes' }); k.disc(7.7, 19.9, 1.8, B, { skin: 'wheel-spokes' });
      const pad = grip(6, k.block(-12.4, -10.6, 0, 0.6, 'board', { skin: 'stone', hard: 6 }))[0];
      k.brace(-2, 17.6, -11.5, 0.4, 0.7, B, { ...o, k: 4, to: pad });
      for (let i = 0; i < 2; i++) k.block(-21.6 + i * 3.5, -18.1 + i * 3.5, 0, 3.6, 'cork', { skin: 'brick' });
      const roof = k.slab(-22, -14.2, 3.6, 0.5, 'board', [], { skin: 'roof' })[0];
      k.cable(-17, 4, 3, 21.2, { from: roof });
    },
  },
  {
    // A stick balanced on its toe. The dishes pull it east, three anchors in the west hold it back.
    id: 'radio-mast', name: 'Radio Nowhere', client: 'The night DJ', note: 'We have nine listeners, and three of them live next door to the west. Please mind the wires.',
    par: 2, line: 6, safe: 2, things: [['kiosk', -20.5], ['planter', -24]],
    build(k) {
      const H = 5.6, n = 6, foot = k.block(-1.5, 1.5, 0, 1.2, 'board', { hard: 2 }), mast = [];
      for (let i = 0; i < n; i++) mast.push(k.col(0, 1.2 + i * H, 1.2 + (i + 1) * H, 0.8, 'brass', { hard: 2.4, skin: 'lattice' }));
      mast[0].loose = true; k.glue(foot, mast[0], 0, 1.2, 0, 1, 0.8, { pin: true }); k.glue(mast[0], mast[1], 0, 1.2 + H, 0, 1, 0.8);
      k.block(-0.2, 0.2, 1.2 + n * H, 2.6 + n * H, 'brass', { skin: 'lamp' });
      k.block(0.4, 3.2, 30, 33, 'board', { skin: 'dish', density: 3 }); k.block(0.4, 2.4, 20, 22, 'board', { skin: 'dish', density: 3 }); k.block(-1.6, -0.4, 26, 27.2, 'balsa', { skin: 'dish' });
      for (const s of [-1, 1]) for (const [x, ys] of [[8, [10, 16]], [12.5, [16, 24]], [17, [24, 33]]]) {
        const a = k.block(s * x - 0.8, s * x + 0.8, 0, 1.2, 'board');
        for (const y of ys) k.cable(s * x, 1.0, s * 0.3, y, { from: a, to: mast[Math.floor((y - 1.2) / H)], k: 12 });
      }
      k.col(3, 0, 2.2, 0.3); k.col(6, 0, 2.2, 0.3); k.wall(3.15, 5.85, 0, 2.2, 'card', { skin: 'door' }); k.slab(2.6, 6.4, 2.2, 0.3, 'balsa', [], { skin: 'roof' });
    },
  },
  {
    // The hall is too solid to blow up. The chimneys are two bricks wide: take the inner brick and they fall in on it.
    id: 'power-station', name: 'Lots Road Power', client: 'The electric company', note: 'The hall shrugs off anything we throw at it. We have never thrown a chimney at it.',
    par: 2, line: 6.5, safe: 2.4, things: [['statue', 16.5], ['bus', 22]],
    build(k) {
      const xs = [-7.4, -2.5, 2.5, 7.4];
      frame(k, xs, 0, 2, 4.6, { t: 0.9, s: 0.7, over: 0.4, cuts: [-2.5, 2.5], wall: () => 'turbine', slab: (i) => (i ? { skin: 'roof' } : {}) });
      k.block(-3, 3, 10.6, 12, 'card', { skin: 'sign:POWER' });
      for (const s of [-1, 1]) {
        for (const d of [-0.75, 0.75]) k.block(s * 11 + d - 0.75, s * 11 + d + 0.75, 0, 3, 'cork', { skin: 'brick' });
        for (let r = 0; r < 6; r++) grip(4, k.block(s * 11 - 1.4, s * 11 + 1.4, 3 + r * 3.7, 6.7 + r * 3.7, 'cork', { skin: r === 5 ? 'chimney-top' : r ? 'chimney' : 'brick', tough: 1.5 }));
      }
    },
  },
];
