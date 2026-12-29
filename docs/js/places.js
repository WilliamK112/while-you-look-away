// Where the small things are: metres along the river, metres back from the water, which bank
// (-1 left, 1 right), and how much room each one needs. Trees, rocks and carts keep clear of them.
import { RIVER } from './config.js';
import { half, heading, mid, onBank, pathD } from './land.js';
import { clamp } from './util.js';

// The stones with the poem stand by the water, a few steps before each bridge, and before the lake.
const stone = (g, side) => [g - (g > 390 ? 0 : 8.5 + side * (half(g) + 2) * Math.sin(heading(g))), 2.2, side, 1.7], stones = (g, i) => ({ [`stone${i}l`]: stone(g, -1), [`stone${i}r`]: stone(g, 1) });

export const PLACES = {
  // spring
  dandelion: [12, 3.0, -1, 0.7], kite: [24, 12, -1, 1.2], swing: [40, 8.6, 1, 2.4], butterfly: [53, 3.4, 1, 1.0], cat: [80, 4.2, 1, 1.6], nest: [92, 5.4, -1, 1.2],
  // summer
  frog: [116, -1.7, 1, 1.5], dog: [127, pathD(127) - 1.5, -1, 0.9], noodles: [147, pathD(147) + 3.9, -1, 1.4], music: [190, pathD(190) + 1.9, 1, 1.4], lotus: [138, -1.5, -1, 1.5], dragonfly: [178, -1.1, 1, 1.3],
  // autumn
  fireflies: [237, 3.4, -1, 1.3], buffalo: [256, 3.4, -1, 2.1], elders: [287, pathD(287) + 1.7, -1, 1.5], deer: [306, 4.6, 1, 1.8],
  // winter
  fox: [337, 3.4, -1, 1.8], rabbit: [345, 4.4, 1, 1.0], stove: [356, pathD(356) - 2.4, 1, 1.5], plum: [362, 1.6, -1, 0], ducks: [385, -2.8, -1, 2.0],
  // the poem
  ...Object.assign({}, ...[...RIVER.gates, 396].map(stones)),
};
// Would something at (s, d) on this side hide one of them from somebody walking up the river?
export const hides = (s, d, side) => Object.values(PLACES).find(([fs, fd, on, r]) => r > 0 && on === side && Math.abs(s - fs) < 18 && d < fd + 2 && [17, 12, 8, 4, 0].some((u) => { const b = half(fs) + fd, k = clamp(((s - fs + u) * u + (half(s) + d) * b) / (u * u + b * b)); return Math.hypot(s - fs + u - k * u, half(s) + d - k * b) < 2.7; }));
// Who stands where, so that nothing grows or is set down through something else.
export function createRoom(land) {
  const all = [], take = (x, z, r) => { all.push([x, z, r]); }, free = (x, z, r = 0.5) => !all.some(([a, b, q]) => (a - x) ** 2 + (b - z) ** 2 < (q + r) ** 2);
  for (const [s, d, side, r] of Object.values(PLACES)) if (r) { const p = onBank(s, d, side); take(p.x, p.z, r); }
  return Object.assign(land, { take, free, taken: all, sideOf: (x, z) => (x < mid(-z) ? -1 : 1) });
}
