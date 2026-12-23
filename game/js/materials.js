// What the models are made of. density: weight per unit area; mu: friction; push, pull, shear, bend: joint strength
// per unit of thickness; tough: the knock that splits a piece; blast: charge power that wrecks a piece 0.4 thick.
export const MATERIALS = {
  card: { name: 'Cardboard', density: 0.6, mu: 0.7, push: 160, pull: 70, shear: 70, bend: 60, tough: 600, blast: 4 },
  balsa: { name: 'Balsa', density: 1.0, mu: 0.6, push: 420, pull: 170, shear: 150, bend: 150, tough: 1500, blast: 8 },
  acrylic: { name: 'Acrylic', density: 0.7, mu: 0.4, push: 200, pull: 90, shear: 60, bend: 50, tough: 260, blast: 4 },
  cork: { name: 'Cork brick', density: 1.4, mu: 0.8, push: 500, pull: 60, shear: 110, bend: 90, tough: 1300, blast: 10 },
  board: { name: 'Foam board', density: 1.1, mu: 0.65, push: 560, pull: 190, shear: 190, bend: 190, tough: 2200, blast: 14 },
  brass: { name: 'Brass', density: 2.0, mu: 0.5, push: 900, pull: 700, shear: 500, bend: 520, tough: 9000, blast: 26 },
  lead: { name: 'Lead', density: 5.0, mu: 0.6, push: 2000, pull: 900, shear: 900, bend: 900, tough: 90000, blast: 400 },
};
