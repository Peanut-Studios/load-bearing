// The neighbours: small models that stand beside a building and must still be there afterwards.
// Each is glued together from a few pieces and breaks easily. x is the middle, size about 2 to 4 wide.
const T = {
  gnome: { name: 'the garden gnome', w: 0.8, make(k, x) { k.block(x - 0.3, x + 0.3, 0, 0.6, 'cork', { skin: 'gnome-body' }); k.block(x - 0.2, x + 0.2, 0.6, 1.1, 'cork', { skin: 'gnome-head' }); } },
  greenhouse: { name: 'the greenhouse', w: 3, make(k, x) { for (const d of [-1.3, 0, 1.3]) k.col(x + d, 0, 1.5, 0.14, 'balsa'); k.slab(x - 1.37, x + 1.37, 1.5, 0.14, 'balsa', [x]); k.wall(x - 1.23, x - 0.07, 0, 1.5, 'acrylic', { skin: 'glass' }); k.wall(x + 0.07, x + 1.23, 0, 1.5, 'acrylic', { skin: 'glass' }); } },
};
export const THINGS = T;
export function putThing(kit, type, x, tough = 1) {
  const from = kit.pieces.length;
  kit.group = 'thing'; kit.thing = type + '@' + x;
  T[type].make(kit, x);
  const pieces = kit.pieces.slice(from);
  for (const b of pieces) { b.strong = tough; b.tough *= 0.5 * tough; }
  kit.group = 'main'; kit.thing = null;
  return { type, name: T[type].name, x, w: T[type].w, pieces, ok: true };
}
