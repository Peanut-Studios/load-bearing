// The neighbours: small models that stand beside a building and must still be there afterwards.
// Each is glued together from a few pieces and breaks easily. x is the middle, size about 2 to 4 wide.
const T = {
  gnome: { name: 'the garden gnome', w: 0.8, make(k, x) { k.block(x - 0.3, x + 0.3, 0, 0.6, 'cork', { skin: 'gnome-body' }); k.block(x - 0.2, x + 0.2, 0.6, 1.1, 'cork', { skin: 'gnome-head' }); } },
  greenhouse: { name: 'the greenhouse', w: 3, make(k, x) { for (const d of [-1.3, 0, 1.3]) k.col(x + d, 0, 1.5, 0.14, 'balsa'); k.slab(x - 1.37, x + 1.37, 1.5, 0.14, 'balsa', [x]); k.wall(x - 1.23, x - 0.07, 0, 1.5, 'acrylic', { skin: 'glass' }); k.wall(x + 0.07, x + 1.23, 0, 1.5, 'acrylic', { skin: 'glass' }); } },
  birdbath: { name: 'the bird bath', w: 1.3, make(k, x) { k.block(x - 0.35, x + 0.35, 0, 0.2, 'cork', { skin: 'birdbath-foot' }); k.col(x, 0.2, 0.95, 0.24, 'cork', { skin: 'birdbath-stem' }); k.block(x - 0.6, x + 0.6, 0.95, 1.2, 'cork', { skin: 'birdbath-bowl' }); } },
  phonebox: { name: 'the phone box', w: 1.1, make(k, x) { k.block(x - 0.55, x + 0.55, 0, 0.2, 'board', { skin: 'paint:red' }); k.block(x - 0.45, x + 0.45, 0.2, 1.9, 'balsa', { skin: 'phonebox-body' }); k.block(x - 0.55, x + 0.55, 1.9, 2.25, 'balsa', { skin: 'phonebox-top' }); } },
  hotdog: { name: 'the hot dog stand', w: 2.4, make(k, x) { k.disc(x - 0.6, 0.25, 0.25, 'balsa', { skin: 'wheel' }); k.disc(x + 0.6, 0.25, 0.25, 'balsa', { skin: 'wheel' }); k.block(x - 0.95, x + 0.95, 0.5, 1.25, 'balsa', { skin: 'hotdog-cart' }); k.col(x + 0.6, 1.25, 2.1, 0.14, 'balsa'); k.slab(x - 0.6, x + 1.2, 2.1, 0.3, 'card', [], { skin: 'hotdog-awning' }); } },
  icecream: { name: 'the ice cream cart', w: 2, make(k, x) { k.disc(x - 0.5, 0.25, 0.25, 'balsa', { skin: 'wheel' }); k.disc(x + 0.5, 0.25, 0.25, 'balsa', { skin: 'wheel' }); k.block(x - 0.8, x + 0.8, 0.5, 1.2, 'balsa', { skin: 'icecream-cart' }); k.block(x - 0.25, x + 0.25, 1.2, 2, 'card', { skin: 'icecream-cone' }); } },
  statue: { name: 'the statue of the founder', w: 1.8, make(k, x) { k.block(x - 0.9, x + 0.9, 0, 0.35, 'board', { skin: 'stone' }); k.block(x - 0.6, x + 0.6, 0.35, 1.4, 'board', { skin: 'statue-plinth' }); k.block(x - 0.35, x + 0.35, 1.4, 2.6, 'cork', { skin: 'statue-body' }); k.block(x - 0.2, x + 0.2, 2.6, 3, 'cork', { skin: 'statue-head' }); } },
  van: { name: 'the parked van', w: 3.6, make(k, x) { k.disc(x - 1, 0.32, 0.32, 'balsa', { skin: 'wheel' }); k.disc(x + 1.05, 0.32, 0.32, 'balsa', { skin: 'wheel' }); k.block(x - 1.8, x + 0.7, 0.64, 2.2, 'card', { skin: 'van-body' }); k.block(x + 0.7, x + 1.8, 0.64, 1.7, 'card', { skin: 'van-cab' }); } },
  stall: { name: 'the market stall', w: 3, make(k, x) { k.col(x - 1.2, 0, 1.9, 0.16, 'balsa'); k.col(x + 1.2, 0, 1.9, 0.16, 'balsa'); k.block(x - 1.12, x + 1.12, 0.6, 0.95, 'balsa', { skin: 'stall-crates' }); k.slab(x - 1.5, x + 1.5, 1.9, 0.3, 'card', [], { skin: 'stall-awning' }); } },
  rowboat: { name: 'the rowing boat', w: 3, make(k, x) { k.block(x - 1, x - 0.8, 0, 0.3, 'balsa'); k.block(x + 0.8, x + 1, 0, 0.3, 'balsa'); k.block(x - 1.5, x + 1.5, 0.3, 0.95, 'balsa', { skin: 'rowboat-hull' }); k.block(x - 0.3, x + 0.3, 0.95, 1.1, 'balsa', { skin: 'rowboat-seat' }); } },
  ducksign: { name: 'the duck pond sign', w: 1.4, make(k, x) { k.col(x, 0, 1.1, 0.16, 'balsa'); k.block(x - 0.7, x + 0.7, 1.1, 1.9, 'balsa', { skin: 'ducksign-board' }); k.block(x - 0.25, x + 0.25, 1.9, 2.3, 'card', { skin: 'ducksign-duck' }); } },
  cottage: { name: 'the keeper\'s cottage', w: 4, make(k, x) { k.block(x - 1.7, x + 1.7, 0, 1.6, 'cork', { skin: 'cottage-front' }); k.block(x - 2, x + 2, 1.6, 2.3, 'balsa', { skin: 'cottage-roof' }); k.block(x + 0.9, x + 1.4, 2.3, 2.9, 'cork', { skin: 'brick' }); } },
  showflat: { name: 'the show flat', w: 4, make(k, x) { k.block(x - 2, x + 2, 0, 1.7, 'board', { skin: 'showflat-ground' }); k.block(x - 1.6, x + 1.6, 1.7, 3.1, 'board', { skin: 'showflat-top' }); } },
  pub: { name: 'the pub', w: 4.4, make(k, x) { k.block(x - 2, x + 2, 0, 1.9, 'cork', { skin: 'pub-front' }); k.block(x - 2.2, x + 2.2, 1.9, 2.8, 'balsa', { skin: 'pub-roof' }); } },
  bikes: { name: 'the vicar\'s bicycle', w: 1.8, make(k, x) { k.disc(x - 0.55, 0.35, 0.35, 'balsa', { skin: 'bike-wheel' }); k.disc(x + 0.55, 0.35, 0.35, 'balsa', { skin: 'bike-wheel' }); k.block(x - 0.45, x + 0.45, 0.7, 0.95, 'balsa', { skin: 'bike-frame' }); } },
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
import { THINGS2 } from './things2.js';
Object.assign(THINGS, THINGS2);
