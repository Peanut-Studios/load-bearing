// Money and numbers for people.
const UNITS = ['', 'K', 'M', 'B', 'T'];
export function short(n) {
  if (n < 1000) return n < 10 && n % 1 > 0.05 ? n.toFixed(1) : String(Math.floor(n + 1e-6));
  let i = 0; while (n >= 1000 && i < UNITS.length - 1) { n /= 1000; i++; }
  return (n < 10 ? (Math.floor(n * 100) / 100).toFixed(2) : n < 100 ? (Math.floor(n * 10) / 10).toFixed(1) : String(Math.floor(n))).replace(/\.0+$|(\.\d)0$/, '$1') + UNITS[i];
}
export const percent = (f) => Math.floor(f * 100 + 1e-6); // the same rounding everywhere
export const money = (n) => '$' + short(n);
export function weight(load) { const kg = load * 12; return kg < 995 ? `${Math.round(kg / 5) * 5} kg` : `${(kg / 1000).toFixed(kg < 9950 ? 1 : 0)} t`; }
// What a piece does for the others, in one line: the same number the load tape shows.
export const isPull = (b) => b.pull > b.load;
export const force = (b) => Math.max(b.load, b.pull);
export function clock(sec) { const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h} h ${m} min` : `${m} min`; }
