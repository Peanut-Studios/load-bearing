// The 40 sites in playing order.
import d1 from './d1.js';
import d2 from './d2.js';
import d3 from './d3.js';
import d4 from './d4.js';
import d5 from './d5.js';
import d6 from './d6.js';
import d7 from './d7.js';
import d8 from './d8.js';

export const SITES = [d1, d2, d3, d4, d5, d6, d7, d8].flatMap((list, d) => list.map((s, k) => ({ ...s, district: d, index: d * 5 + k })));
export const SITE = Object.fromEntries(SITES.map((s) => [s.id, s]));
