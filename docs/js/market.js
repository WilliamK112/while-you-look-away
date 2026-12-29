// The market street: stalls with thick posts and sagging cloth, round baskets you could put your arms
// about, and what is in them. Everything here faces -z, where the buyers stand.
import { v3 } from './shape.js';
import { PALE, PART, RED, TILE, WOOD, blade, lantern, sign } from './parts.js';
import { figure, umbrella } from './people.js';
import { lerp, mulberry32 } from './util.js';

const TAU = Math.PI * 2, CANE = '#c79d5e';

// ---- baskets ----
// A belly of woven cane, darker inside, with a rope of three canes twisted round the rim.
export function basket(B, R, h, { hex = CANE, ears = false, full = 0.72 } = {}) {
  const n = 24, u = Math.round(R * 17); B.use(hex, PART.weave).lathe([[R * 0.62, 0], [R * 0.7, h * 0.05], [R * 0.86, h * 0.32], [R * 0.97, h * 0.7], [R * 0.985, h]], n, { u }).use('#8d6638', PART.weave).lathe([[R * 0.9, h], [R * 0.88, h * 0.7], [R * 0.84, h * full], [0.001, h * full]], n, { u });
  B.use('#a87d43').hoop(R * 0.66, h * 0.03, R * 0.055, n); const N = 26; for (let k = 0; k < 3; k++) { const P = (i) => { const a = (i / N) * TAU, t = i * 1.45 + (k * TAU) / 3, q = R * 0.055; return v3(Math.cos(a) * (R * 0.96 + Math.cos(t) * q), h + Math.sin(t) * q, Math.sin(a) * (R * 0.96 + Math.cos(t) * q)); }; B.use(['#d8b173', '#b98c4e', '#c9a062'][k]); for (let i = 0; i < N; i++) B.tube(P(i), P(i + 1.15), R * 0.052, R * 0.052, 5); }
  if (ears) for (const s of [-1, 1]) B.use('#b98c4e').sweep([v3(s * R * 0.93, h, -R * 0.34), v3(s * R * 1.12, h + R * 0.34, -R * 0.2), v3(s * R * 1.12, h + R * 0.34, R * 0.2), v3(s * R * 0.93, h, R * 0.34)], [R * 0.055, R * 0.06, R * 0.06, R * 0.055], 6, { sub: 3 });
}
// ---- fruit, ripe and round. Each stands at the origin, r is its size ----
const leaf = (B, a, r, k = 1.5, hex = '#5f8f3e') => blade(B, v3(0, r * 0.92, 0), v3(Math.cos(a), 0.35, Math.sin(a)).normalize(), v3(0, 1, 0), r * k, hex), stem = (B, r, y = 0.95, hex = '#6b5030') => B.use(hex).sweep([v3(0, r * (y - 0.12), 0), v3(r * 0.05, r * (y + 0.18), 0), v3(r * 0.16, r * (y + 0.36), 0)], [r * 0.09, r * 0.07, r * 0.08], 5, { sub: 1 });
export const FRUIT = {
  peach: [0.07, (B, r, q) => { B.use('#f4bf94').ball(0, 0, 0, r, { seg: 12 }).use('#e9756a').ball(r * 0.13, r * 0.1, -r * 0.05, r * 0.93, { seg: 12 }).use('#e9756a').at(r * 0.1, r * 0.8, 0, 0, () => B.lathe([[r * 0.46, 0], [r * 0.2, r * 0.22], [0.001, r * 0.36]], 9)); if (q > 0.45) { leaf(B, q * 9, r, 1.7); leaf(B, q * 9 + 2.4, r, 1.4, '#7ba34a'); } }],
  persimmon: [0.075, (B, r, q) => { B.use(q > 0.5 ? '#ee7a1f' : '#f08c2c').ball(0, 0, 0, r, { sy: 0.8, seg: 12 }); for (let i = 0; i < 4; i++) blade(B, v3(0, r * 0.76, 0), v3(Math.cos(i * 1.571 + q), 0.08, Math.sin(i * 1.571 + q)).normalize(), v3(0, 1, 0), r * 0.62, i % 2 ? '#7d8a42' : '#94994c', 0.42); stem(B, r, 0.8); }],
  pear: [0.066, (B, r, q) => { B.use(q > 0.5 ? '#cfc85c' : '#b9bd55').lathe([[0.001, -r * 0.98], [r * 0.5, -r * 0.92], [r * 0.93, -r * 0.5], [r, -r * 0.1], [r * 0.82, r * 0.38], [r * 0.5, r * 0.8], [r * 0.34, r * 1.08], [r * 0.12, r * 1.2], [0.001, r * 1.18]], 12); stem(B, r, 1.25); }],
  pomegranate: [0.076, (B, r, q) => { B.use(q > 0.5 ? '#c23b33' : '#cf5138').ball(0, 0, 0, r, { sy: 0.95, seg: 12 }).use('#dd7a4c').lathe([[r * 0.3, r * 0.82], [r * 0.2, r * 1.05], [r * 0.34, r * 1.34], [r * 0.26, r * 1.3], [r * 0.12, r * 1.05]], 7); }],
  plum: [0.05, (B, r, q) => { B.use(q > 0.5 ? '#5d3a72' : '#743c63').ball(0, 0, 0, r, { sy: 0.94, seg: 10 }); if (q > 0.6) leaf(B, q * 9, r, 1.6); }],
  lotus: [0.07, (B, r, q) => { B.use('#86a35a').lathe([[r * 0.12, -r * 1.25], [r * 0.3, -r * 0.8], [r * 0.85, -r * 0.1], [r * 1.02, r * 0.35], [r * 0.94, r * 0.5]], 12).use('#a9bb72').lathe([[r * 0.96, r * 0.48], [r * 0.4, r * 0.56], [0.001, r * 0.56]], 12).use('#50603a'); for (let i = 0; i < 8; i++) { const a = i * 2.4, k = i ? r * (i < 4 ? 0.36 : 0.68) : 0; B.ball(Math.cos(a) * k, r * 0.55, Math.sin(a) * k, r * 0.115, { seg: 6 }); } }],
};
// As full as it will go: a ring, a smaller ring on top of it, and one that somebody will take first.
export function heap(B, R, h, kind, rng) {
  const [r0, fn] = FRUIT[kind], r = r0 * (R / 0.235) ** 0.35, one = (x, y, z, t = 0.5) => B.at(x, y, z, rng() * TAU, () => fn(B, r * (0.93 + rng() * 0.14), rng()), 1, (rng() - 0.5) * t, (rng() - 0.5) * t), ring = (q, y, off) => { const n = Math.max(3, Math.floor((TAU * q) / (r * 2.02))); for (let i = 0; i < n; i++) { const a = off + (i / n) * TAU; one(Math.cos(a) * q, y + (rng() - 0.5) * r * 0.2, Math.sin(a) * q); } };
  const q = R * 0.92 - r; ring(q, h + r * 0.1, rng() * 6); if (q > r * 2.4) ring(q - r * 1.9, h + r * 0.35, rng() * 6); else one(0, h + r * 0.1, 0); ring(Math.max(r * 1.18, q - r * 1.05), h + r * 1.55, rng() * 6); one(0, h + r * 2.9, 0, 0.9);
}
const fruitBasket = (B, x, y, z, R, h, kind, rng, tilt = 0, ears = false) => B.at(x, y, z, 0, () => { basket(B, R, h, { ears }); heap(B, R, h * 0.86, kind, rng); }, 1, tilt);

// ---- the stall itself ----
const X = 1.28, Z0 = -0.86, Z1 = 0.78, H0 = 2.0, H1 = 2.42, TOP = 0.84;
function frame(B, cloth) {
  const beam = '#7c5638'; for (const x of [-X, X]) {
    for (const [z, h] of [[Z0, H0], [Z1, H1]]) B.use(PALE, PART.stone).at(x, -0.35, z, 0, () => B.lathe([[0.15, 0], [0.15, 0.37], [0.115, 0.45], [0.001, 0.45]], 12)).use(WOOD, PART.plank).box(x, 0.08, z, 0.105, h - 0.02, 0.105);
    B.use(beam, PART.plank).span(v3(x, H0 + 0.09, Z0), v3(x, H1 + 0.09, Z1), 0.085, -0.055, 0.055, 0.3).span(v3(x, 0.46, Z0), v3(x, 0.46, Z1), 0.06, -0.04, 0.04);
    for (const [z, h] of [[Z0, H0], [Z1, H1]]) B.use(beam).tube(v3(x, h - 0.42, z), v3(x * 0.72, h + 0.01, z), 0.032, 0.032, 7);
  }
  for (const [z, h] of [[Z0, H0], [Z1, H1]]) B.use(beam, PART.plank).span(v3(-X, h, z), v3(X, h, z), 0.09, -0.06, 0.06, 0.2); for (const x of [-0.43, 0.43]) B.use('#b39a5a').tube(v3(x, H0 + 0.08, -1.2), v3(x, H1 + 0.17, 1.02), 0.026, 0.024, 7);
  // the cloth: striped, hanging a little between the poles, scalloped along the front
  const n = 9, W = 1.52, P = (u, v) => { const z = lerp(1.04, -1.27, v); return v3(lerp(-W, W, u), lerp(H1 + 0.21, H0 + 0.09, v) - 0.075 * Math.sin(Math.PI * v) * (0.55 + 0.45 * Math.cos(u * TAU * 3)) + 0.012 * Math.sin(u * 40), z); };
  for (let i = 0; i < n; i++) { const c = i % 2 ? '#f5ecd8' : cloth, U = (a) => lerp(i / n, (i + 1) / n, a); B.use(c, PART.cloth).sheet((a, v) => P(U(a), v), 2, 7, 0.026, 0.4, 1).sheet((a, v) => { const p = P(U(a), 1); return p.add(v3(0, 0.012 - v * (0.13 + 0.13 * Math.sin(Math.PI * a)), -0.012 - 0.035 * v)); }, 6, 2, 0.02, 0.4, 0.3); }
  for (const x of [-X, X]) lantern(B, x * 0.92, 1.5, Z0 - 0.24, 0.58, '#ffab4a');
}
function counter(B, skirt, deep = false) {
  ['#a07a52', '#94704a', '#a8835a', '#9c764e'].slice(0, deep ? 4 : 3).forEach((c, i) => B.use(c, PART.plank).box(0.01 * (i - 1), TOP - 0.075, -0.68 + i * 0.325, 2.42 - 0.03 * (i % 2), 0.075, 0.315)); for (const x of [-1.08, 1.08]) for (const z of [-0.72, 0.02]) B.use(WOOD, PART.plank).box(x, -0.25, z, 0.1, TOP + 0.18, 0.1); B.use('#7c5638', PART.plank).box(0, 0.2, -0.35, 2.2, 0.05, 0.7);
  const F = (u, v) => v3(lerp(-1.19, 1.19, u), lerp(TOP - 0.03, 0.13, v), -0.855 - 0.012 - (0.008 + 0.024 * v) * (1 + Math.sin(u * 44 + Math.sin(u * 9) * 2))); B.use(skirt, PART.cloth).sheet((u, v) => F(u, v * 0.86), 44, 4, 0.016, 3, 1).use('#f3ead6', PART.cloth).sheet((u, v) => F(u, 0.86 + v * 0.14), 44, 1, 0.017, 3, 0.2);
}
// Its sign: one character on a board that swings from the beam, to one side, so that you see who is selling.
const plaque = (B, k, X0) => { const z = Z0 - 0.09, y = H0 - 0.43; for (const x of [-0.13, 0.13]) B.use('#5a3b28').tube(v3(X0 + x, H0, z), v3(X0 + x, y + 0.34, z), 0.008, 0.008, 4); B.use('#7a4a30', PART.plank).box(X0, y, z, 0.37, 0.36, 0.045); const r = [886 + (k % 2) * 68, 8 + Math.floor(k / 2) * 68], R = [r[0], r[1], r[0] + 64, r[1] + 64]; for (const s of [0, 1]) B.at(X0, y + 0.18, z, s ? 0 : Math.PI, () => sign(B.use('#a5342a', PART.gilt), 0, -0.155, 0.026, 0.31, 0.31, R)); };

const buns = (B, x, y, z, R, n, open) => B.at(x, y, z, 0, () => {
  for (let i = 0; i < n; i++) B.use('#d6b27a', PART.weave).lathe([[R, i * 0.13], [R, i * 0.13 + 0.12]], 22, { u: 6 }).use('#a87d43').hoop(R + 0.004, i * 0.13 + 0.012, 0.014, 22).hoop(R + 0.004, i * 0.13 + 0.115, 0.014, 22); const y1 = n * 0.13;
  if (open) { B.use('#ead9b0', PART.weave).lathe([[R * 0.96, y1 - 0.035], [0.001, y1 - 0.035]], 22, { u: 6 }); for (let i = 0; i < 7; i++) { const a = (i / 6) * TAU, q = i === 6 ? 0 : R * 0.63; B.use('#fbf6ea').at(Math.cos(a) * q, y1 - 0.03, Math.sin(a) * q, a, () => B.lathe([[0.05, 0], [0.069, 0.02], [0.066, 0.05], [0.04, 0.075], [0.012, 0.085], [0.001, 0.08]], 12).use('#d8402c').ball(0, 0.083, 0, 0.011, { seg: 6 })); } }
  else B.use('#c79d5e', PART.weave).lathe([[R * 1.02, y1], [R * 0.98, y1 + 0.03], [R * 0.72, y1 + 0.085], [R * 0.3, y1 + 0.12], [0.001, y1 + 0.125]], 22, { u: 6 }).use('#8d6638').sweep([v3(-0.05, y1 + 0.115, 0), v3(-0.035, y1 + 0.17, 0), v3(0.035, y1 + 0.17, 0), v3(0.05, y1 + 0.115, 0)], [0.011, 0.012, 0.012, 0.011], 6, { sub: 2 });
});
const JARS = {
  tall: [[0.05, 0], [0.062, 0.02], [0.075, 0.1], [0.105, 0.21], [0.11, 0.27], [0.085, 0.325], [0.034, 0.345], [0.03, 0.375], [0.045, 0.39], [0.036, 0.385], [0.02, 0.36]], jug: [[0.055, 0], [0.1, 0.04], [0.118, 0.1], [0.1, 0.165], [0.045, 0.21], [0.036, 0.28], [0.06, 0.325], [0.05, 0.32], [0.028, 0.27]],
  gourd: [[0.05, 0], [0.09, 0.03], [0.1, 0.08], [0.078, 0.13], [0.043, 0.158], [0.055, 0.2], [0.052, 0.235], [0.028, 0.262], [0.022, 0.3], [0.03, 0.31], [0.016, 0.3]], jar: [[0.07, 0], [0.11, 0.05], [0.125, 0.12], [0.11, 0.19], [0.075, 0.215], [0.08, 0.235], [0.06, 0.23]], bowl: [[0.032, 0], [0.036, 0.018], [0.075, 0.045], [0.096, 0.088], [0.09, 0.088], [0.066, 0.05], [0.001, 0.03]],
};
const pot = (B, x, y, z, kind, hex, band = null, k = 1) => B.at(x, y, z, 0, () => { B.use(hex).lathe(JARS[kind], 18); if (band) { const at = (t) => { const P = JARS[kind]; for (let i = 0; i < P.length - 1; i++) if (P[i + 1][1] >= t && P[i][1] <= t && P[i + 1][1] > P[i][1]) return lerp(P[i][0], P[i + 1][0], (t - P[i][1]) / (P[i + 1][1] - P[i][1])); return P[2][0]; }, h = JARS[kind].reduce((m, p) => Math.max(m, p[1]), 0); B.use(band); for (const t of [0.12, 0.3, 0.62, 0.84]) B.hoop(at(h * t) + 0.0005, h * t, 0.0042, 18); for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU, r = at(h * 0.46) + 0.001; B.ball(Math.cos(a) * r, h * 0.46, Math.sin(a) * r, h * 0.06, { seg: 6 }); } } }, k);
const teapot = (B, x, y, z, hex) => B.at(x, y, z, 0, () => { B.use(hex).lathe([[0.05, 0], [0.085, 0.02], [0.1, 0.065], [0.08, 0.11], [0.045, 0.125], [0.042, 0.135], [0.012, 0.145], [0.016, 0.16], [0.001, 0.17]], 18).sweep([v3(0.085, 0.045, 0), v3(0.135, 0.07, 0), v3(0.155, 0.125, 0)], [0.022, 0.015, 0.01], 7, { sub: 2 }).sweep([v3(-0.08, 0.1, 0), v3(-0.14, 0.12, 0), v3(-0.145, 0.06, 0), v3(-0.088, 0.035, 0)], [0.011, 0.011, 0.011, 0.01], 6, { sub: 2 }); });
const fan = (B, x, y, z, R, hex, ry = 0) => B.at(x, y, z, ry, () => { const N = 18, P = (i, q, o = 0) => { const a = Math.PI * (0.06 + 0.88 * (i / N)); return v3(Math.cos(a) * q, Math.sin(a) * q, (i % 2 ? 0.018 : -0.004) + o); }; for (let i = 0; i < N; i++) { B.use(i < 2 || i > N - 3 ? '#f3ead6' : hex).quad(P(i + 1, R * 0.4), P(i, R * 0.4), P(i, R), P(i + 1, R)); B.use('#7a5238').tube(P(i, 0.02, 0.004), P(i, R * 0.42, 0.004), 0.004, 0.004, 3); } B.use('#d8a63a').ball(0, 0.015, 0.006, 0.014, { seg: 6 }); B.use('#d8301f').tube(v3(0, 0.01, 0), v3(0.01, -0.12, 0.012), 0.004, 0.008, 4); }, 1, 0.16);
// Hawthorn berries on sticks, dipped in sugar, stuck in a pole of straw.
export const sweets = (B, x, z, h = 1.85) => B.at(x, 0, z, 0, () => { B.use('#7c5638').tube(v3(0, -0.3, 0), v3(0, h - 0.4, 0), 0.028, 0.026, 8).use('#d9b765', PART.fur).lathe([[0.03, h - 0.62], [0.115, h - 0.58], [0.125, h - 0.3], [0.115, h - 0.03], [0.05, h + 0.02], [0.001, h + 0.02]], 14).use('#a87d43').hoop(0.12, h - 0.52, 0.01, 14).hoop(0.122, h - 0.1, 0.01, 14); for (let i = 0; i < 15; i++) { const a = i * 2.4, y = h - 0.52 + (i / 15) * 0.46, d = v3(Math.cos(a), 0.62, Math.sin(a)).normalize(), o = v3(Math.cos(a) * 0.09, y, Math.sin(a) * 0.09); B.use('#d8c08a').tube(o, o.clone().addScaledVector(d, 0.36), 0.0045, 0.004, 4).use(i % 5 ? '#c9241c' : '#dd4a2a'); for (let k = 0; k < 5; k++) { const p = o.clone().addScaledVector(d, 0.13 + k * 0.046); B.ball(p.x, p.y, p.z, 0.0255 - k * 0.0012, { seg: 8 }); } } });

const GOODS = {
  fruit(B, rng, set) {
    set.slice(0, 4).forEach((k, i) => fruitBasket(B, -0.88 + i * 0.587, TOP + 0.05, -0.6, 0.235, 0.17, k, rng, -0.24)); B.use('#94704a', PART.plank).box(0, TOP, -0.11, 2.3, 0.17, 0.4); set.slice(2, 5).reverse().forEach((k, i) => fruitBasket(B, -0.76 + i * 0.76, TOP + 0.175, -0.12, 0.25, 0.18, k, rng, -0.12));
    fruitBasket(B, -0.92, 0.02, -1.32, 0.31, 0.3, set[1], rng, -0.1, true); fruitBasket(B, 0.98, 0.02, -1.3, 0.29, 0.27, set[0], rng, -0.1, true);
  },
  buns(B) { buns(B, -0.78, TOP, -0.42, 0.27, 4, false); buns(B, -0.16, TOP, -0.36, 0.27, 3, false); buns(B, 0.42, TOP, -0.52, 0.27, 1, true); buns(B, 0.94, TOP, -0.36, 0.22, 2, true); B.use('#5a4a40').at(-0.78, 0, 0.55, 0, () => B.lathe([[0.3, 0], [0.34, 0.5], [0.26, 0.62], [0.001, 0.6]], 16)); sweets(B, 1.66, -0.95); },
  pots(B) {
    B.use('#94704a', PART.plank).box(0, TOP, -0.12, 2.3, 0.15, 0.36); const y = TOP + 0.15; pot(B, -0.95, y, -0.12, 'tall', '#a6cbb4'); pot(B, -0.62, y, -0.1, 'jug', '#f6f4ec', '#2f5f9e', 1.05); pot(B, -0.28, y, -0.12, 'tall', '#f6f4ec', '#2f5f9e', 1.12); pot(B, 0.08, y, -0.1, 'gourd', '#b03a30', null, 1.15); pot(B, 0.4, y, -0.12, 'jar', '#f6f4ec', '#2f5f9e'); pot(B, 0.72, y, -0.1, 'jug', '#8fb8a4'); pot(B, 1.0, y, -0.12, 'tall', '#e6d8b0', '#8a4a34', 0.95);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4 - i; k++) pot(B, -0.98 + i * 0.24, TOP + k * 0.035, -0.58, 'bowl', i % 2 ? '#a6cbb4' : '#f6f4ec', i % 2 ? null : '#2f5f9e'); teapot(B, -0.12, TOP, -0.6, '#8f4a34'); for (let i = 0; i < 4; i++) pot(B, 0.13 + 0.12 * (i % 2), TOP, -0.68 + 0.15 * Math.floor(i / 2), 'bowl', '#8f4a34', null, 0.55); teapot(B, 0.6, TOP, -0.58, '#a6cbb4'); pot(B, 0.95, TOP, -0.6, 'jar', '#7aa892', null, 0.9);
    pot(B, -0.95, 0, -1.22, 'jar', '#7a5238', null, 2.5); pot(B, 1.0, 0, -1.2, 'tall', '#f6f4ec', '#2f5f9e', 1.9);
  },
  fans(B) {
    B.use('#94704a', PART.plank).box(0, TOP, -0.1, 2.3, 0.2, 0.3); ['#d9604c', '#5f86a8', '#e2c070', '#7fae8a', '#d98aa0'].forEach((c, i) => fan(B, -0.92 + i * 0.46, TOP + 0.21, -0.12, 0.27, c, Math.PI)); ['#e9b0b8', '#8fb8a4', '#c9b06a', '#7a86b8'].forEach((c, i) => fan(B, -0.75 + i * 0.5, TOP + 0.015, -0.6, 0.24, c, Math.PI));
    for (const [x, c, rz, y] of [[-1.0, '#e2a93f', 0.5, 0.5], [0.96, '#4f9a8f', -0.5, 0.52]]) B.at(x, y, -1.32, 0, () => umbrella(B, c, 0.5, 0.62), 1, -1.05, rz); sweets(B, -1.66, -0.95, 1.75);
  },
  silk(B) {
    const roll = (x, y, z, hex, L = 0.86) => B.use(hex, PART.cloth).tube(v3(x, y, z - L / 2), v3(x, y, z + L / 2), 0.082, 0.082, 14).use('#e9dcc0').tube(v3(x, y, z - L / 2 - 0.025), v3(x, y, z + L / 2 + 0.025), 0.026, 0.026, 8).use(hex).at(x, y, z - L / 2, 0, () => B.lathe([[0.082, 0], [0.026, 0.004]], 14), 1, -Math.PI / 2), C = ['#c8402e', '#e2a93f', '#3f6fa0', '#7fae8a', '#d98aa0', '#6a5a96', '#e9dcc0', '#2f7f86', '#b8475f', '#8a9ab8'];
    [[-1.0, 4, 0], [-0.1, 3, 4], [0.62, 3, 7]].forEach(([x0, n, k]) => { for (let r = 0; r < n - 1; r++) for (let i = 0; i < n - r; i++) roll(x0 + i * 0.172 + r * 0.086, TOP + 0.082 + r * 0.146, -0.36, C[(k + i + r * 3) % 10]); });
    [['#c8402e', -0.98], ['#3f6fa0', -0.5], ['#e2a93f', 0.52], ['#7fae8a', 1.0]].forEach(([c, x], i) => { const W = 0.38; B.use(c, PART.cloth).sheet((u, v) => { const t = v * 1.5, y = H1 - 0.02 - (t < 0.12 ? 0 : t - 0.12) + 0.02 * Math.sin(Math.min(1, t / 0.12) * Math.PI); return v3(x + (u - 0.5) * W * (1 - 0.12 * v), y, lerp(Z1 + 0.06, Z1 - 0.1, Math.min(1, t / 0.12)) - 0.03 * Math.sin(u * 11 + i) * v); }, 12, 10, 0.012, 1, 1); });
  },
  noodles(B) { B.use('#5a4a40').at(-0.95, 0, 0.5, 0, () => B.lathe([[0.28, 0], [0.32, 0.5], [0.25, 0.6], [0.001, 0.58]], 16)); for (let i = 0; i < 5; i++) pot(B, 0.95, TOP + i * 0.036, -0.45, 'bowl', '#f6f4ec', '#2f5f9e', 1.15); for (let i = 0; i < 4; i++) pot(B, 0.7, TOP + i * 0.036, -0.62, 'bowl', '#f6f4ec', '#2f5f9e', 1.15); B.use('#b98c4e').at(-0.95, TOP, -0.5, 0, () => B.lathe([[0.05, 0], [0.055, 0.15], [0.045, 0.15], [0.04, 0.02]], 10)); for (let i = 0; i < 9; i++) B.use(i % 2 ? '#8a3a28' : '#5a3b28').tube(v3(-0.95 + 0.02 * Math.cos(i * 2.4), TOP + 0.03, -0.5 + 0.02 * Math.sin(i * 2.4)), v3(-0.95 + 0.045 * Math.cos(i * 2.4), TOP + 0.3, -0.5 + 0.045 * Math.sin(i * 2.4)), 0.005, 0.0045, 4); },
};
// kind: what is sold. The seller stands behind it, except at the noodle stall, whose cook is in finds.js.
export const STALLS = [
  ['fruit', '#c9483a', '#33527f', ['peach', 'persimmon', 'pear', 'pomegranate', 'plum'], { robe: '#7d8a5e', sash: '#4a3a30', hat: '#c7a765', bun: false }], ['pots', '#3f7f86', '#6a4a3a', null, { robe: '#5f7f9f', sash: '#e7d3b0', arms: 'back' }], ['noodles', '#d79a35', '#7a3a2c', null, null], ['silk', '#5a6fa0', '#8a4a5e', null, { robe: '#a8506a', sash: '#f0e2c4' }],
  ['fans', '#b8586e', '#3f6f66', null, { robe: '#8a7a5a', sash: '#3f5f88', hair: '#e8e4dc', beard: '#e8e4dc' }], ['fruit', '#5f8a4e', '#7a5238', ['persimmon', 'lotus', 'pomegranate', 'peach', 'pear'], { robe: '#c98a4b', sash: '#5a3b28', skin: '#c98f66' }], ['buns', '#c9483a', '#33527f', null, { robe: '#efe9dc', sash: '#3f5f88', scarf: '#e9dcc0', bun: false }],
];
export function stall(B, k) {
  const [kind, cloth, skirt, set, who] = STALLS[k]; frame(B, cloth); counter(B, skirt, kind === 'noodles'); plaque(B, { fruit: 0, pots: 1, noodles: 2, silk: 3, fans: 4, buns: 5 }[kind], k % 2 ? -0.6 : 0.6); GOODS[kind](B, mulberry32(k * 77 + 5), set);
  if (who) B.at(k % 2 ? 0.25 : -0.2, 0, 0.46, 0, () => figure(B, { arms: 'front', ...who }));
}

// ---- in front of a door ----
export function pottedPlant(B, k = 0, sc = 1) {
  const r = mulberry32(k * 31 + 7); B.at(0, 0, 0, 0, () => {
    B.use(['#8f4a34', '#7aa892', '#6a5a50', '#3f6f8a'][k % 4]).lathe([[0.13, 0], [0.15, 0.02], [0.19, 0.2], [0.215, 0.3], [0.235, 0.31], [0.235, 0.345], [0.2, 0.345], [0.195, 0.3]], 16).use('#5a4632').lathe([[0.2, 0.31], [0.001, 0.32]], 14);
    if (k % 3 === 0) for (let i = 0; i < 26; i++) { const a = i * 2.4, l = 0.32 + r() * 0.3, d = v3(Math.cos(a), 0, Math.sin(a)), o = v3(d.x * 0.05, 0.31, d.z * 0.05), m = o.clone().addScaledVector(d, l * 0.28).add(v3(0, l * 0.75, 0)), e = o.clone().addScaledVector(d, l * 0.75).add(v3(0, l * (0.85 - 0.3 * r()), 0)), q = v3(-d.z, 0, d.x).multiplyScalar(0.012); B.use(['#4f8a4a', '#6aa254', '#3f7a48'][i % 3]).quad(o.clone().sub(q), o.clone().add(q), m.clone().add(q), m.clone().sub(q)).tri(m.clone().sub(q), m.clone().add(q), e); }   // orchids
    else { const c = ['#e58ab0', '#f2b632', '#d8402c', '#ffffff'][(k * 5) % 4]; for (let i = 0; i < 9; i++) { const a = i * 2.4, q = 0.05 + 0.15 * Math.sqrt(i / 9), h = 0.62 - q * 0.9 + 0.06 * r(), p = v3(Math.cos(a) * q, h, Math.sin(a) * q); B.use('#5a6a3c').tube(v3(Math.cos(a) * 0.03, 0.31, Math.sin(a) * 0.03), p, 0.008, 0.006, 4); for (let j = 0; j < 5; j++) { const b = j * 1.257 + i, y = lerp(0.36, h - 0.03, (j + r()) / 5); blade(B, v3(p.x * (y / h), y, p.z * (y / h)), v3(Math.cos(b), 0.3, Math.sin(b)).normalize(), v3(0, 1, 0), 0.13, ['#4f8a4a', '#6aa254', '#3f7a48'][(i + j) % 3], 0.4); } if (i % 2 === 0) { B.use(c).ball(p.x, p.y + 0.02, p.z, 0.05, { sy: 0.7, seg: 8 }).use('#f3d060').ball(p.x, p.y + 0.052, p.z, 0.016, { seg: 5 }); } } }
  }, sc);
}
// Two leaves of thick boards with bosses and rings, a high sill, a brow of tiles.
export function door(B, x, z, w = 1.25, h = 2.05) {
  B.use('#5a3b28', PART.plank).box(x - w / 2 - 0.07, -0.1, z, 0.14, h + 0.2, 0.2).box(x + w / 2 + 0.07, -0.1, z, 0.14, h + 0.2, 0.2).box(x, h, z, w + 0.42, 0.17, 0.24).box(x, -0.12, z + 0.02, w, 0.2, 0.18);
  for (const s of [-1, 1]) { const c = x + (s * w) / 4, W = w / 2 - 0.015; B.use('#8a3a2a', PART.plank).box(c, 0.06, z - 0.01, W, h - 0.06, 0.08).use('#74301f').box(c, 0.16, z + 0.035, W - 0.16, 0.5, 0.02).box(c, 0.8, z + 0.035, W - 0.16, h - 1.0, 0.02); B.use('#d8a63a').at(x + s * 0.11, 1.02, z + 0.055, 0, () => B.lathe([[0.045, 0], [0.04, 0.014], [0.015, 0.03], [0.001, 0.032]], 12), 1, Math.PI / 2).at(x + s * 0.11, 0.955, z + 0.085, 0, () => B.hoop(0.045, 0, 0.0075, 14), 1, Math.PI / 2 - 0.2); }
  for (const s of [-0.3, 0.3]) B.use('#c93a28').at(x + s * w, h + 0.085, z + 0.12, 0, () => B.lathe([[0.05, 0], [0.055, 0.05], [0.03, 0.07], [0.001, 0.07]], 6), 1, Math.PI / 2);
  B.use(PALE, PART.slab).box(x, -0.42, z + 0.42, w + 0.7, 0.3, 0.62).box(x, -0.42, z + 0.8, w + 1.0, 0.16, 0.5);
  const y = h + 0.34, W = w + 1.0, a = v3(x - W / 2, y, z + 0.72), b = v3(x + W / 2, y, z + 0.72), c = v3(x + W / 2, y + 0.42, z - 0.06), d = v3(x - W / 2, y + 0.42, z - 0.06); B.use(TILE, PART.roof).quad(a, b, c, d, W, 0.6).use('#5a3b28').quad(b.clone().setY(y - 0.05), a.clone().setY(y - 0.05), d.clone().setY(y + 0.34), c.clone().setY(y + 0.34)); eaves(B, a, b, Math.round(W / 0.2)); for (const s of [-1, 1]) B.use('#5a3b28', PART.plank).span(v3(x + s * (W / 2 - 0.18), y - 0.02, z + 0.66), v3(x + s * (W / 2 - 0.18), y - 0.02, z), 0.08, -0.05, 0.04).use('#5a3b28').tube(v3(x + s * (W / 2 - 0.18), y - 0.06, z + 0.56), v3(x + s * (W / 2 - 0.18), y - 0.46, z + 0.02), 0.03, 0.035, 7);
}
// Round tile ends along an eave.
export function eaves(B, a, b, n, r = 0.052) { for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, (i + 0.5) / n), f = v3(-(b.z - a.z), 0, b.x - a.x).normalize(); B.use('#4a5058').tube(p.clone().addScaledVector(f, -0.3).add(v3(0, 0.18, 0)), p.clone().addScaledVector(f, 0.03), r, r, 7).use('#5b626b').ball(p.x + f.x * 0.03, p.y, p.z + f.z * 0.03, r * 0.95, { seg: 6 }); } }
// A lattice window in a frame, under its own brow.
export function lattice(B, x, y, z, w, h, brow = true) {
  B.use('#6b4630', PART.lattice).quad(v3(x - w / 2, y, z + 0.03), v3(x + w / 2, y, z + 0.03), v3(x + w / 2, y + h, z + 0.03), v3(x - w / 2, y + h, z + 0.03), Math.max(1, Math.round(w * 2.2)) / 1, Math.max(1, Math.round(h * 2.2)) / 1).use('#5a3b28').box(x - w / 2 - 0.035, y - 0.05, z + 0.03, 0.07, h + 0.1, 0.09).box(x + w / 2 + 0.035, y - 0.05, z + 0.03, 0.07, h + 0.1, 0.09).box(x, y + h, z + 0.03, w + 0.16, 0.07, 0.1).box(x, y - 0.07, z + 0.05, w + 0.24, 0.07, 0.15);
  if (brow) B.use(TILE, PART.roof).quad(v3(x - w / 2 - 0.2, y + h + 0.16, z + 0.34), v3(x + w / 2 + 0.2, y + h + 0.16, z + 0.34), v3(x + w / 2 + 0.12, y + h + 0.34, z), v3(x - w / 2 - 0.12, y + h + 0.34, z), w + 0.4, 0.3).use('#4a5058').box(x, y + h + 0.13, z + 0.3, w + 0.42, 0.045, 0.06);
}
