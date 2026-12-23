// More neighbours, for the suburbs and everything after them. Same shape as THINGS in things.js.
// x is the middle, w the width. Skins are described in docs/SKINS-B.md.
const wheel = (k, x, r = 0.4) => k.disc(x, r, r, 'balsa', { skin: 'wheel' });

export const THINGS2 = {
  taxi: { name: 'the taxi', w: 3.8, make(k, x) {
    wheel(k, x - 1.1); wheel(k, x + 1.1);
    k.block(x - 1.9, x + 1.9, 0.8, 1.5, 'balsa', { skin: 'taxi-body' });
    k.block(x - 1, x + 0.9, 1.5, 2.15, 'balsa', { skin: 'taxi-cabin' });
    k.block(x - 0.35, x + 0.35, 2.15, 2.4, 'card', { skin: 'taxi-sign' });
  } },
  flamingo: { name: 'the plastic flamingo', w: 1.2, make(k, x) {
    k.col(x, 0, 1.1, 0.16, 'balsa', { skin: 'flamingo-leg' });
    k.block(x - 0.6, x + 0.4, 1.1, 1.65, 'balsa', { skin: 'flamingo-body' });
    k.block(x + 0.1, x + 0.4, 1.65, 2.4, 'balsa', { skin: 'flamingo-neck' });
  } },
  foodtruck: { name: 'the food truck', w: 4.6, make(k, x) {
    wheel(k, x - 1.5, 0.45); wheel(k, x + 1.5, 0.45);
    k.block(x - 2.2, x + 1.2, 0.9, 3, 'balsa', { skin: 'foodtruck-box' });
    k.block(x + 1.2, x + 2.3, 0.9, 2.3, 'balsa', { skin: 'foodtruck-cab' });
    k.block(x - 1.4, x + 0.4, 3, 3.6, 'card', { skin: 'foodtruck-sausage' });
  } },
  bus: { name: 'the number 9 bus', w: 7, make(k, x) {
    wheel(k, x - 2.3, 0.5); wheel(k, x + 2.3, 0.5);
    k.block(x - 3.5, x, 1, 3.2, 'balsa', { skin: 'bus-back' });
    k.block(x, x + 3.5, 1, 3.2, 'balsa', { skin: 'bus-front' });
  } },
  fountain: { name: 'the fountain', w: 4, make(k, x) {
    k.block(x - 2, x + 2, 0, 0.7, 'cork', { skin: 'fountain-basin' });
    k.col(x, 0.7, 1.9, 0.5, 'cork', { skin: 'stone' });
    k.slab(x - 1, x + 1, 1.9, 0.3, 'cork', [], { skin: 'fountain-bowl' });
    k.block(x - 0.2, x + 0.2, 2.2, 3, 'cork', { skin: 'fountain-fish' });
  } },
  limousine: { name: 'the limousine', w: 6.4, make(k, x) {
    wheel(k, x - 2.2); wheel(k, x + 2.2);
    k.block(x - 3.2, x + 3.2, 0.8, 1.5, 'balsa', { skin: 'limo-body' });
    k.block(x - 2.2, x + 1.6, 1.5, 2.1, 'balsa', { skin: 'limo-cabin' });
  } },
  statue: { name: 'the statue of the founder', w: 1.8, make(k, x) {
    k.block(x - 0.9, x + 0.9, 0, 1.3, 'cork', { skin: 'statue-plinth' });
    k.block(x - 0.45, x + 0.45, 1.3, 2.9, 'cork', { skin: 'statue-body' });
    k.block(x - 0.25, x + 0.25, 2.9, 3.4, 'cork', { skin: 'statue-head' });
  } },
  planter: { name: 'the tree in the tub', w: 2.4, make(k, x) {
    k.block(x - 0.7, x + 0.7, 0, 0.8, 'balsa', { skin: 'planter-tub' });
    k.col(x, 0.8, 1.8, 0.28, 'balsa', { skin: 'planter-trunk' });
    k.disc(x, 2.9, 1.1, 'card', { skin: 'planter-crown' });
  } },
  kiosk: { name: 'the newspaper kiosk', w: 2.8, make(k, x) {
    k.block(x - 1.1, x + 1.1, 0, 2.2, 'balsa', { skin: 'kiosk-front' });
    k.slab(x - 1.4, x + 1.4, 2.2, 0.25, 'balsa', [], { skin: 'stripes:green' });
    k.block(x - 0.7, x + 0.7, 2.45, 3, 'card', { skin: 'sign:NEWS' });
  } },
  telescope: { name: 'the coin telescope', w: 1.6, make(k, x) {
    k.block(x - 0.5, x + 0.5, 0, 0.25, 'cork', { skin: 'stone' });
    k.col(x, 0.25, 1.5, 0.24, 'brass', { skin: 'paint:black' });
    k.block(x - 0.8, x + 0.8, 1.5, 2, 'balsa', { skin: 'telescope-tube' });
  } },
  band: { name: 'the brass band', w: 5, make(k, x) {
    for (const d of [-2.2, 0, 2.2]) k.col(x + d, 0, 0.6, 0.3);
    k.slab(x - 2.5, x + 2.5, 0.6, 0.25, 'balsa', [], { skin: 'planks' });
    k.block(x - 1.9, x - 1, 0.85, 2.3, 'card', { skin: 'band-tuba' });
    k.block(x + 0.6, x + 2, 0.85, 2.1, 'card', { skin: 'band-drum' });
  } },
  teatrolley: { name: 'the tea trolley', w: 2, make(k, x) {
    k.col(x - 0.8, 0, 0.9, 0.14, 'balsa'); k.col(x + 0.8, 0, 0.9, 0.14, 'balsa');
    k.slab(x - 1, x + 1, 0.9, 0.16, 'balsa');
    k.block(x - 0.7, x - 0.05, 1.06, 1.9, 'balsa', { skin: 'urn' });
    k.block(x + 0.2, x + 0.8, 1.06, 1.4, 'card', { skin: 'cups' });
  } },
  desk: { name: 'your own desk', w: 3, make(k, x) {
    k.col(x - 1.3, 0, 1.1, 0.2); k.block(x + 0.6, x + 1.4, 0, 1.1, 'balsa', { skin: 'desk-drawers' });
    k.slab(x - 1.5, x + 1.5, 1.1, 0.18, 'balsa', [], { skin: 'planks' });
    k.block(x - 0.3, x + 0.9, 1.28, 2.1, 'card', { skin: 'desk-screen' });
    k.block(x - 1.1, x - 0.7, 1.28, 1.7, 'card', { skin: 'desk-mug' });
  } },
};
