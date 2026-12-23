// District 1, Back Gardens. See docs/BUILDINGS.md for how to write a building.
export default [
  {
    id: 'shed', name: 'Garden Shed', client: 'Mrs. Okafor', note: 'It leans. It has always leaned. I want it to stop.',
    par: 1, line: 1.1, safe: 1.3, things: [['gnome', -3.6]],
    build(k) {
      k.col(-1.5, 0, 2.2, 0.3); k.col(1.5, 0, 2.2, 0.3);
      k.wall(-1.35, 1.35, 0, 2.2, 'balsa', { skin: 'door' });
      k.slab(-2, 2, 2.2, 0.3, 'balsa', [], { skin: 'roof' });
    },
  },
];
