// Things made by hand: the gate you walk through into a village, a swing, a swallow kite, washing on a bamboo pole, straw.
import { v3 } from './shape.js';
import { PART, RED, STONE, PALE, TILE, WOOD, blade, lantern, lion, sign } from './parts.js';
import { pottedPlant } from './market.js';
import { clamp, lerp } from './util.js';

const TAU = Math.PI * 2, GOLD = '#d8a63a', BLUE = '#2b6470', GREEN = '#2f7f6a', DARK = '#6a2a20';

// ---- a paifang: four posts, three roofs ----
export const GATE_POSTS = [-3.4, -1.5, 1.5, 3.4], GATE_LIONS = [2.12, 1.3];
// A roof with tiles, rafters and round tile ends over a stretch of wall from x0 to x1. up0, up1: how far its two ends turn up.
function cap(B, x0, x1, y, d, rise, up0, up1) {
  const o0 = up0 ? 0.62 : 0.04, o1 = up1 ? 0.62 : 0.04, L = x1 - x0 + o0 + o1, M = Math.round(L / 0.36), N = 4, lift = (u) => up0 * Math.pow(1 - u, 7) + up1 * Math.pow(u, 7);
  const P = (u, v, s) => v3(lerp(lerp(x0 - o0, x1 + o1, u), lerp(x0 - o0 * 0.42, x1 + o1 * 0.42, u), v), y + rise * Math.pow(v, 1.5) + lift(u) * Math.pow(1 - v, 1.6), s * d * (1 - v));
  B.use(TILE, PART.roof); for (const s of [-1, 1]) for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = P(i / M, j / N, s), b = P((i + 1) / M, j / N, s), c = P((i + 1) / M, (j + 1) / N, s), e = P(i / M, (j + 1) / N, s); if (s > 0) B.quad(a, b, c, e, 2 / 3.4, 0.4); else B.quad(b, a, e, c, 2 / 3.4, 0.4); }
  B.use('#8a4a34'); for (const u of [0, 1]) for (let j = 0; j < N; j++) B.quad(P(u, j / N, u ? 1 : -1), P(u, j / N, u ? -1 : 1), P(u, (j + 1) / N, u ? -1 : 1), P(u, (j + 1) / N, u ? 1 : -1));
  for (const s of [-1, 1]) { for (let i = 0; i < M; i++) { const a = P(i / M, 0, s), b = P((i + 1) / M, 0, s), q = (p) => v3(p.x, y + 0.03, s * 0.1); a.y -= 0.02; b.y -= 0.02; if (s > 0) B.quad(b, a, q(a), q(b)); else B.quad(a, b, q(b), q(a)); } const n = Math.round(L / 0.2); for (let i = 0; i <= n; i++) { const p = P(i / n, 0, s); B.use('#5a626d').ball(p.x, p.y - 0.01, p.z, 0.046, { seg: 6 }); if (i < n) { const r = P((i + 0.5) / n, 0, s); B.use('#8a4a34').tube(v3(r.x, y - 0.03, s * 0.16), v3(r.x, r.y - 0.07, r.z * 0.96), 0.028, 0.024, 5); } } }
  // the ridge, and a fish at each open end that keeps fire away
  const top = y + rise, a = x0 - o0 * 0.42, b = x1 + o1 * 0.42; B.use('#4a525c').span(v3(a, top, 0), v3(b, top, 0), 0.13, -0.05, 0.13).use(TILE).tube(v3(a, top + 0.14, 0), v3(b, top + 0.14, 0), 0.075, 0.075, 8);
  for (const [x, up, s] of [[a, up0, 1], [b, up1, -1]]) if (up) B.use('#4a525c').sweep([v3(x + s * 0.2, top + 0.1, 0), v3(x, top + 0.24, 0), v3(x - s * 0.03, top + 0.46, 0), v3(x + s * 0.13, top + 0.6, 0), v3(x + s * 0.26, top + 0.52, 0)], [0.09, 0.12, 0.09, 0.055, 0.02], 8, { sub: 3, wide: 0.7 }).use(GOLD).ball(x - s * 0.02, top + 0.27, 0.07, 0.025, { seg: 6 }).ball(x - s * 0.02, top + 0.27, -0.07, 0.025, { seg: 6 });
}
// The bracket that carries a roof: three steps out, three steps up.
const bracket = (B, x, y, k) => { B.use(k % 2 ? GREEN : '#2b5a86').box(x, y, 0, 0.16, 0.09, 0.2).box(x, y + 0.09, 0, 0.3, 0.065, 0.13).box(x, y + 0.09, 0, 0.12, 0.065, 0.48).box(x, y + 0.2, 0, 0.4, 0.065, 0.13).box(x, y + 0.2, 0, 0.12, 0.065, 0.82); B.use(GOLD); for (const e of [-1, 1]) B.box(x + e * 0.13, y + 0.155, 0, 0.07, 0.05, 0.14).box(x, y + 0.155, e * 0.2, 0.13, 0.05, 0.07).box(x, y + 0.265, e * 0.36, 0.13, 0.045, 0.07); };
// A beam with a painted middle and gold along its edges.
const beam = (B, x0, x1, y, h, d, hex) => { const x = (x0 + x1) / 2, w = x1 - x0; B.use(hex).box(x, y, 0, w, h, d); for (const s of [-1, 1]) { const z = (s * d) / 2; B.use(GOLD).box(x, y + 0.015, z, w - 0.3, 0.022, 0.02).box(x, y + h - 0.037, z, w - 0.3, 0.022, 0.02).box(x, y + h / 2 - 0.075, z, w * 0.36, 0.15, 0.022).use(BLUE).box(x, y + h / 2 - 0.06, z, w * 0.36 - 0.05, 0.12, 0.034); for (const e of [-0.32, -0.1, 0.1, 0.32]) B.use(Math.abs(e) > 0.2 ? '#d9e4d8' : '#e6b04a').ball(x + e * w, y + h / 2, z, 0.042, { sx: 1.8, sz: 0.55, seg: 8 }); } };
export function gateway(B) {
  for (const x of GATE_POSTS) {
    const h = Math.abs(x) < 2 ? 5.28 : 3.62; B.use(STONE, PART.stone).box(x, -0.6, 0, 0.74, 0.74, 0.74).use(PALE, PART.stone).box(x, 0.14, 0, 0.64, 0.1, 0.64).use('#c4beaf', PART.stone).at(x, 0, 0, TAU / 16, () => B.lathe([[0.25, 0.24], [0.235, 0.34], [0.225, h]], 8));
    for (const s of [-1, 1]) {                        // drums of stone that keep the post from swaying
      B.use(STONE, PART.stone).box(x, -0.6, s * 0.68, 0.42, 0.78, 0.62).use(PALE, PART.stone).box(x, 0.18, s * 0.66, 0.36, 0.07, 0.54).at(x, 0.55, s * 0.62, 0, () => B.lathe([[0.001, -0.15], [0.2, -0.15], [0.22, -0.13], [0.27, -0.13], [0.315, -0.09], [0.32, 0], [0.315, 0.09], [0.27, 0.13], [0.22, 0.13], [0.2, 0.15], [0.001, 0.15]], 24), 1, 0, Math.PI / 2);
      for (const e of [-1, 1]) { B.ball(x + e * 0.15, 0.55, s * 0.62, 0.07, { sx: 0.6, seg: 8 }); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; B.ball(x + e * 0.128, 0.55 + Math.sin(a) * 0.245, s * 0.62 + Math.cos(a) * 0.245, 0.02, { seg: 6 }); } }
      B.use(STONE, PART.stone).sweep([v3(x, 0.62, s * 0.36), v3(x, 0.95, s * 0.33), v3(x, 1.3, s * 0.24)], [0.13, 0.1, 0.05], 8, { sub: 3 });
    }
  }
  // the middle bay is higher; under each beam a pair of carved braces
  for (const [x0, x1, y] of [[-1.5, 1.5, 3.72], [-3.4, -1.5, 2.86], [1.5, 3.4, 2.86]]) {
    const a = x0 + 0.2, b = x1 - 0.2, w = b - a, m = (a + b) / 2, mid = !m; beam(B, a, b, y, 0.27, 0.27, '#a5301f'); beam(B, a, b, y + 0.52, 0.24, 0.24, '#a5301f');
    B.use(DARK, PART.lattice).quad(v3(a, y + 0.27, 0.03), v3(b, y + 0.27, 0.03), v3(b, y + 0.52, 0.03), v3(a, y + 0.52, 0.03), w * 1.6, 0.5).quad(v3(b, y + 0.27, -0.03), v3(a, y + 0.27, -0.03), v3(a, y + 0.52, -0.03), v3(b, y + 0.52, -0.03), w * 1.6, 0.5);
    for (const s of [-1, 1]) B.use(GREEN).sweep([v3(m + s * (w / 2), y - 0.34, 0), v3(m + s * (w / 2 - 0.1), y - 0.13, 0), v3(m + s * (w / 2 - 0.42), y - 0.02, 0)], [0.03, 0.065, 0.02], 8, { sub: 3, wide: 0.8 }).use(GOLD).ball(m + s * (w / 2 - 0.09), y - 0.12, 0, 0.05, { seg: 8 });
    const t = mid ? 5.28 : y + 0.76, n = mid ? 6 : 4; if (mid) beam(B, a, b, 5.04, 0.24, 0.24, '#a5301f'); for (let i = 0; i < n; i++) bracket(B, lerp(a + 0.16, b - 0.16, i / (n - 1)), t, i); cap(B, x0 + (mid ? -0.2 : x0 < 0 ? -0.2 : 0.24), x1 + (mid ? 0.2 : x0 < 0 ? -0.24 : 0.2), t + 0.31, mid ? 1.0 : 0.86, mid ? 0.72 : 0.6, mid || x0 < 0 ? 0.4 : 0, mid || x0 > 0 ? 0.4 : 0);
  }
  B.use('#3a2620').box(0, 4.49, 0, 2.2, 0.54, 0.16); for (const r of [0, Math.PI]) B.at(0, 0, 0, r, () => { B.use(GOLD).box(0, 4.515, 0.08, 2.12, 0.49, 0.02); sign(B.use('#1f3a56', PART.gilt), 0, 4.54, 0.093, 2.04, 0.44, [480, 382, 880, 478]); });
  B.use('#c5301f').at(0, 6.4, 0, 0, () => B.lathe([[0.1, 0], [0.15, 0.05], [0.08, 0.11], [0.15, 0.2], [0.16, 0.27], [0.07, 0.36], [0.09, 0.43], [0.02, 0.52], [0.001, 0.66]], 14).use(GOLD).hoop(0.075, 0.115, 0.018, 14));
  lantern(B, -2.45, 2.36, 0, 0.88); lantern(B, 2.45, 2.36, 0, 0.88);
  for (const s of [-1, 1]) { const [x, z] = GATE_LIONS; B.use(STONE, PART.stone).box(s * x, -0.7, z, 0.66, 1.0, 0.86).use(PALE, PART.stone).box(s * x, 0.3, z, 0.74, 0.08, 0.94).box(s * x, -0.04, z, 0.72, 0.06, 0.92); B.at(s * x, 0.38, z, Math.PI, () => { B.at(0, 0, 0, 0, () => lion(B, 1.05), 1); }); }
}

// ---- straw, layer on layer round a pole ----
export function haystack(B, tools) {
  const layer = (y0, r0, y1, r1, hex, q) => B.use(hex, PART.fur).sheet((u, v) => { const a = -u * TAU, w = 1 - v, r = lerp(r0, r1, Math.pow(v, 0.85)) * (1 + w * (0.03 * Math.sin(a * 9 + q) + 0.022 * Math.sin(a * 17 + q * 3)) + 0.02 * Math.sin(a * 3 + q)); return v3(Math.cos(a) * r, lerp(y0 + 0.035 * Math.sin(a * 13 + q * 2), y1, v), Math.sin(a) * r); }, 34, 4, 0.05, 14, 1.4);
  layer(-0.25, 1.0, 0.78, 0.94, '#cf9f42', 1); layer(0.5, 1.09, 1.18, 0.8, '#dcb050', 2.6); layer(0.98, 0.97, 1.6, 0.5, '#e3bb5e', 4.1); layer(1.4, 0.7, 2.06, 0.03, '#d9a94a', 5.7);
  B.use('#8a6234').hoop(0.53, 1.58, 0.026, 26).hoop(0.545, 1.53, 0.022, 26); B.use(WOOD).tube(v3(0, 1.9, 0), v3(0.02, 2.42, 0), 0.036, 0.03, 8).use('#e3bb5e', PART.fur).lathe([[0.13, 2.08], [0.07, 2.2], [0.045, 2.27], [0.1, 2.36], [0.001, 2.37]], 12).use('#c5301f').hoop(0.052, 2.265, 0.014, 12);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU + 0.3 * Math.sin(i * 5), r = 0.98 + 0.05 * Math.sin(i * 3); blade(B, v3(Math.cos(a) * r, 0.03 + 0.03 * Math.sin(i * 7), Math.sin(a) * r), v3(Math.cos(a + 0.5 * Math.sin(i * 2)), 0.02, Math.sin(a + 0.5 * Math.sin(i * 2))).normalize(), v3(0, 1, 0), 0.34 + 0.14 * Math.sin(i * 4), i % 3 ? '#e3bb5e' : '#cf9f42', 0.07); }
  if (!tools) return;                                // somebody is coming back for this fork, and for the hat
  B.use('#8a6a4a').tube(v3(1.3, -0.1, 0.5), v3(0.7, 1.72, 0.42), 0.024, 0.02, 8); for (const s of [-1, 0, 1]) B.sweep([v3(0.7, 1.7, 0.42), v3(0.65 , 1.86, 0.42 + s * 0.1), v3(0.56, 2.08, 0.42 + s * 0.11)], [0.018, 0.016, 0.006], 6, { sub: 2 });
  B.use('#e8d49a', PART.weave).at(1.07, 0.98, 0.52, 0, () => B.lathe([[0.3, 0], [0.29, 0.02], [0.13, 0.1], [0.1, 0.19], [0.03, 0.22], [0.001, 0.222]], 20), 1, 0.12, -1.18).use('#a5301f').at(1.07, 0.98, 0.52, 0, () => B.hoop(0.118, 0.115, 0.012, 18), 1, 0.12, -1.18);
}

// ---- washing: a bamboo pole goes in at one sleeve and out at the other ----
export function laundry(B) {
  const Y = 1.98, bamboo = (a, b, r) => { B.use('#a9a05a').tube(a, b, r, r * 0.9, 9); const n = Math.round(a.distanceTo(b) / 0.42), y = v3().subVectors(b, a).normalize(); for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); B.use('#c9c07a').tube(p.clone().addScaledVector(y, -0.012), p.clone().addScaledVector(y, 0.012), r * 1.22, r * 1.22, 9); } };
  for (const x of [-1.85, 1.85]) { for (const s of [-1, 1]) bamboo(v3(x, -0.3, s * 0.52), v3(x, 2.24, -s * 0.1), 0.028); bamboo(v3(x * 1.2, -0.3, 0), v3(x, 2.0, 0), 0.024); B.use('#b59a68').at(x, 1.93, 0, 0, () => { for (let i = 0; i < 3; i++) B.hoop(0.052, i * 0.03, 0.013, 10); }); } bamboo(v3(-2.3, Y, 0), v3(2.3, Y, 0), 0.026);
  const wind = (x, d) => 0.13 * Math.sin(x * 2.1 + d * 2.6) * d + 0.05 * Math.sin(x * 9 + d * 4) * d;
  const robe = (x, k, hex, trim, long = 1.15) => {
    const cloth = (x0, x1, top, drop, c, nu, nv) => B.use(c, PART.robe).sheet((u, v) => { const X = lerp(x0(v), x1(v), u), d = top(u) + drop(u) * v; return v3(X, Y + 0.035 - d, wind(X, d)); }, nu, nv, 0.028, 0.5, 1);
    const w = (v) => lerp(0.24, 0.35, v) * k, L = long * k; cloth((v) => x - w(v), (v) => x + w(v), () => 0, () => L, hex, 8, 7); cloth(() => x - w(1), () => x + w(1), () => L, () => 0.07 * k, trim, 8, 1);
    for (const s of [-1, 1]) { const a = 0.23 * k, b = 0.74 * k, S = (q) => (s < 0 ? 1 - q : q); cloth(() => x + (s < 0 ? -b : a), () => x + (s < 0 ? -a : b), () => 0, (u) => lerp(0.3, 0.5, S(u)) * k, hex, 5, 3); cloth(() => x + (s < 0 ? -b - 0.07 * k : b), () => x + (s < 0 ? -b : b + 0.07 * k), () => 0, () => 0.51 * k, trim, 1, 3); }
    for (const z of [-1, 1]) { const at = (dx, d) => v3(x + dx * k, Y + 0.02 - d * k, wind(x + dx * k, d * k) + z * 0.03); B.use(trim).sweep([at(-0.1, 0), at(-0.01, 0.2), at(0.12, 0.46)], [0.026, 0.028, 0.024], 6, { sub: 3, wide: 1.2 }).sweep([at(0.1, 0), at(0.03, 0.16), at(-0.03, 0.26)], [0.026, 0.028, 0.02], 6, { sub: 3, wide: 1.2 }); }
  };
  robe(-1.0, 0.98, '#4f7fa6', '#f3ead4'); robe(0.36, 0.62, '#e2703a', '#2f5f86', 1.0); 
  const strip = (x, w, L, hex, trim) => { const f = (d0, d1, c, n) => B.use(c, PART.cloth).sheet((u, v) => { const X = x + (u - 0.5) * w, d = lerp(d0, d1, v); return v3(X, Y + 0.035 - d, wind(X, d)); }, 5, n, 0.024, 0, 0); f(0, L, hex, 7); f(L, L + 0.08, trim, 1); f(L + 0.08, L + 0.16, hex, 1); }; strip(1.24, 0.44, 1.05, '#c9483a', '#f2c14e'); strip(1.62, 0.24, 0.7, '#f1e8d4', '#5f86a8');
  B.use('#b88a4c', PART.weave).at(0.9, 0.0, 0.62, 0, () => { B.lathe([[0.2, -0.12], [0.24, 0], [0.31, 0.2], [0.33, 0.27], [0.3, 0.27], [0.26, 0.14], [0.001, 0.12]], 22, { u: 3 }).hoop(0.32, 0.27, 0.022, 24); B.use('#f1e8d4').ball(-0.08, 0.22, 0.02, 0.15, { sy: 0.7 }).use('#6f9a86').ball(0.12, 0.22, -0.04, 0.13, { sy: 0.7 }).use('#d98a7a').ball(0.02, 0.24, 0.13, 0.1, { sy: 0.7 }); });
}

// ---- a low garden wall that keeps the warmth of the sun: its top is at 0.67 ----
export function lowWall(B) {
  B.use(STONE, PART.stone).box(0, -0.5, 0, 2.6, 0.74, 0.5).use('#b3ada0', PART.stone).box(0, 0.24, 0, 2.5, 0.3, 0.4);
  for (const i of [-1, 0, 1]) B.use(PALE).box(i * 0.83, 0.54, 0, 0.822, 0.095, 0.57).box(i * 0.83, 0.635, 0, 0.785, 0.035, 0.53);
  for (const s of [-1, 1]) B.use(STONE, PART.stone).box(s * 1.41, -0.5, 0, 0.36, 1.22, 0.5).use(PALE).box(s * 1.41, 0.72, 0, 0.44, 0.07, 0.58).box(s * 1.41, 0.79, 0, 0.36, 0.04, 0.48);
  B.at(1.41, 0.83, 0, 0, () => B.lathe([[0.001, 0], [0.13, 0.0], [0.12, 0.035], [0.075, 0.06], [0.11, 0.1], [0.15, 0.17], [0.145, 0.25], [0.09, 0.32], [0.035, 0.345], [0.03, 0.375], [0.001, 0.4]], 18)); B.at(-1.41, 0.83, 0, 0.6, () => pottedPlant(B, 0, 0.95));
  for (let i = 0; i < 26; i++) { const a = i * 2.4, x = -1.5 + ((i * 0.618) % 1) * 3, z = i % 2 ? 0.27 : -0.27; blade(B, v3(x, -0.04, z), v3(Math.cos(a) * 0.35, 1, Math.sin(a) * 0.35 + Math.sign(z) * 0.25).normalize(), v3(0, 0, Math.sign(z)), 0.17 + 0.1 * Math.sin(i * 3), i % 3 ? '#6f9a4e' : '#557f45', 0.09); }
}

// ---- somebody plays an erhu by the road ----
export function musicSeat(B) {                        // a round of stone, a mat, a cushion, and what people have left
  B.use(STONE, PART.stone).lathe([[1.0, -0.7], [0.98, -0.05]], 28).use(PALE).lathe([[0.98, -0.06], [1.04, -0.045], [1.045, 0.0], [1.0, 0.022], [0.001, 0.024]], 36).use('#d9c08a', PART.weave).lathe([[0.86, 0.024], [0.865, 0.042], [0.84, 0.047], [0.001, 0.048]], 36, { u: 6 }).use('#b5382a').hoop(0.855, 0.04, 0.017, 36);
  B.use('#a5342a', PART.cloth).lathe([[0.3, 0.045], [0.4, 0.06], [0.425, 0.1], [0.39, 0.14], [0.26, 0.152]], 28).use(GOLD).hoop(0.424, 0.1, 0.009, 30);
  B.at(0.5, 0.048, -0.5, 0, () => { B.use('#dfe9ea').lathe([[0.05, 0], [0.055, 0.012], [0.085, 0.03], [0.115, 0.072], [0.118, 0.078], [0.108, 0.076], [0.075, 0.032], [0.001, 0.026]], 22).use('#3a6a94').hoop(0.108, 0.06, 0.0045, 22); for (const [x, z, y, a] of [[0, 0, 0.034, 0.2], [0.035, 0.02, 0.042, -0.3], [-0.03, 0.028, 0.044, 0.35], [0.008, -0.035, 0.046, -0.2]]) B.use('#c99a3a').at(x, y, z, a, () => B.hoop(0.017, 0, 0.0055, 12), 1, a); });
  B.use('#cf8f3c').at(-0.58, 0.05, -0.32, 0, () => B.lathe([[0.001, 0], [0.06, 0.004], [0.098, 0.05], [0.09, 0.105], [0.045, 0.15], [0.055, 0.185], [0.05, 0.215], [0.018, 0.24], [0.012, 0.275], [0.001, 0.28]], 20).use('#c5301f').hoop(0.047, 0.152, 0.008, 16).use('#7a4a28').lathe([[0.013, 0.262], [0.02, 0.272], [0.018, 0.3], [0.001, 0.303]], 10));
}
export function erhu(B) {                              // rests on the left knee, its face to the listeners
  const W = '#5b2418', x = -0.125; B.use(W).at(x, 0.5, -0.27, 0, () => B.lathe([[0.001, -0.075], [0.052, -0.075], [0.063, -0.06], [0.055, 0], [0.063, 0.062], [0.066, 0.07]], 6).use('#cdb98c').lathe([[0.06, 0.071], [0.001, 0.0715]], 18).use('#7a6a4a'), 1, -Math.PI / 2); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.012 + 0.036 * Math.sqrt(i / 14); B.ball(x + Math.cos(a) * r, 0.5 + Math.sin(a) * r, -0.3425, 0.0058, { sz: 0.3, seg: 5 }); }
  B.use(W).sweep([v3(x, 0.42, -0.262), v3(x, 0.9, -0.255), v3(x, 1.24, -0.252), v3(x, 1.335, -0.262), v3(x, 1.35, -0.31), v3(x, 1.315, -0.33)], [0.0115, 0.0115, 0.012, 0.014, 0.0135, 0.007], 9, { sub: 4 }); for (const y of [1.13, 1.215]) B.use(W).sweep([v3(x, y, -0.282), v3(x, y + 0.004, -0.17), v3(x, y + 0.006, -0.12)], [0.0065, 0.009, 0.017], 9, { sub: 3 }).use('#f1e6cc').ball(x, y + 0.006, -0.108, 0.0115, { seg: 8 });
  B.use('#f1e6cc'); for (const e of [-1, 1]) B.sweep([v3(x + e * 0.005, 1.17, -0.268), v3(x + e * 0.005, 0.98, -0.281), v3(x + e * 0.006, 0.505, -0.354)], [0.0015, 0.0015, 0.0015], 5, { sub: 2 }); B.use('#c5301f').sweep([v3(x, 0.98, -0.25), v3(x - 0.013, 0.98, -0.267), v3(x, 0.98, -0.286), v3(x + 0.013, 0.98, -0.267), v3(x, 0.98, -0.25)], [0.0035, 0.0035, 0.0035, 0.0035, 0.0035], 5, { sub: 3 }).use('#8a5a34').box(x, 0.5, -0.349, 0.026, 0.01, 0.012);
}
export const BOW_AT = v3(0.142, 0.925, 0);             // the shoulder that the bow arm turns about
export function bowArm(B, sleeve, robe) {
  const at = (x, y, z) => v3(x, y, z).sub(BOW_AT); sleeve(B, at(0.142, 0.925, 0), at(0.33, 0.7, -0.1), at(0.31, 0.585, -0.335), { robe, trim: '#f4eee0', skin: '#e6c29e' });
  B.use('#a8803c').sweep([at(0.4, 0.55, -0.35), at(0.27, 0.566, -0.352), at(-0.1, 0.606, -0.356), at(-0.4, 0.578, -0.36), at(-0.45, 0.545, -0.36)], [0.0075, 0.008, 0.007, 0.006, 0.005], 8, { sub: 5 }).use('#fbf6ea').sweep([at(0.38, 0.549, -0.35), at(0.0, 0.546, -0.355), at(-0.445, 0.545, -0.36)], [0.0032, 0.0032, 0.0032], 6, { sub: 2, wide: 2.2 });
}

// ---- a bench for two, a blanket over four knees, one orange ----
export function bench(B) {
  const W = '#8a5a3c'; for (const z of [-0.17, 0, 0.17]) B.use(W, PART.plank).box(0, 0.41, z, 2.06, 0.055, 0.158); for (const s of [-1, 1]) { for (const z of [-1, 1]) B.use('#6b4630').tube(v3(s * 0.86, -0.25, z * 0.27), v3(s * 0.76, 0.41, z * 0.17), 0.04, 0.034, 9); B.tube(v3(s * 0.82, 0.14, -0.215), v3(s * 0.82, 0.14, 0.215), 0.022, 0.022, 8).box(s * 0.76, 0.37, 0, 0.07, 0.045, 0.44); } B.tube(v3(-0.82, 0.14, 0), v3(0.82, 0.14, 0), 0.022, 0.022, 8);
}
export function blanket(B) {
  const P = (u, v) => { const x = (u - 0.5) * 1.3, knees = Math.max(Math.exp(-(((Math.abs(x) - 0.34) / 0.17) ** 2)), 0), t = v * 1.02, lap = clamp(t / 0.36), fall = clamp((t - 0.36) / 0.66); return v3(x * (1 + 0.03 * fall), lerp(0.93, 0.775 + 0.055 * knees, lap) - 0.56 * fall - 0.05 * Math.pow(lap, 6) * (1 - fall), lerp(0.1, 0.4, lap) + 0.07 * knees * lap + 0.03 * fall + 0.028 * Math.sin(x * 14) * fall); };
  B.use('#c8402a', PART.cloth).sheet(P, 26, 14, 0.024, 2, 2).use('#f2c14e'); for (const v of [0.84, 0.89]) B.sweep(Array.from({ length: 27 }, (_, i) => P(i / 26, v).add(v3(0, 0, 0.004))), Array(27).fill(0.0085), 5, { sub: 1 }); for (let i = 0; i <= 26; i++) { const p = P(i / 26, 1); B.use(i % 2 ? '#f2c14e' : '#c8402a').tube(p.clone().add(v3(0, 0.01, -0.012)), p.clone().add(v3(0, -0.06, -0.008)), 0.008, 0.005, 5); }
}
export function orange(B, x, y, z, r) { B.use('#f07f1a').ball(x, y, z, r, { sy: 0.92, seg: 18 }).use('#c95f12').ball(x, y + r * 0.9, z, r * 0.16, { sy: 0.4, seg: 8 }).use('#5a4a2a').tube(v3(x, y + r * 0.86, z), v3(x + r * 0.08, y + r * 1.16, z), r * 0.07, r * 0.06, 6); blade(B, v3(x, y + r * 0.95, z), v3(0.8, 0.45, 0.4).normalize(), v3(0, 1, 0), r * 0.95, '#4f8a3a', 0.28); }

// ---- the swing: its frame, and the part that moves ----
export function swingFrame(B) {
  for (const x of [-1.5, 1.5]) {
    for (const z of [-0.85, 0.85]) B.use(RED).tube(v3(x, -0.3, z * 1.06), v3(x * 0.97, 3.5, 0), 0.075, 0.06, 14).use(PALE, PART.stone).at(x, 0, z * 1.0, 0, () => B.lathe([[0.17, -0.45], [0.185, 0.02], [0.17, 0.09], [0.12, 0.13], [0.06, 0.135]], 14));
    B.use('#8a2f22').tube(v3(x * 0.99, 1.2, -0.62), v3(x * 0.99, 1.2, 0.62), 0.036, 0.036, 10); for (const z of [-0.62, 0.62]) B.use(GOLD).ball(x * 0.99, 1.2, z, 0.05, { seg: 8 });
    B.use('#dcc794').at(x * 0.97, 3.26, 0, 0, () => { for (let i = 0; i < 6; i++) B.hoop(0.13 - i * 0.006, i * 0.036, 0.02, 14); });
    for (const [hex, a, w] of [['#f2c14e', 0.16, 1.25], ['#3f7f86', -0.14, 1.0]]) B.use(hex).sheet((u, v) => v3(x * 1.3 + Math.sign(x) * (0.1 * Math.sin(v * 5 + a * 9) * v + 0.16 * v) + (u - 0.5) * 0.075, 3.62 - v * w, a * v * 2 + 0.05 * Math.sin(v * 8)), 1, 12, 0.012);
  }
  B.use(RED).sweep([v3(-2.12, 3.8, 0), v3(-1.86, 3.56, 0), v3(-0.9, 3.5, 0), v3(0.9, 3.5, 0), v3(1.86, 3.56, 0), v3(2.12, 3.8, 0)], [0.045, 0.075, 0.08, 0.08, 0.075, 0.045], 14, { sub: 4 }); for (const s of [-1, 1]) { B.use(GOLD).ball(s * 2.13, 3.82, 0, 0.065, { seg: 10 }); for (const x of [0.32, 1.1]) B.at(s * x, 3.5, 0, 0, () => B.hoop(0.088, 0, 0.016, 14), 1, 0, Math.PI / 2); }
}
export function swingSeat(B) {
  for (const x of [-0.32, 0.32]) { B.use('#c9a86a').tube(v3(x, 0.05, 0), v3(x, -2.72, 0), 0.02, 0.02, 8); for (const [y, r] of [[-0.5, 0.034], [-1.05, 0.04], [-1.6, 0.034], [-2.1, 0.038]]) for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; B.use('#f0a3b4').ball(x + Math.cos(a) * r, y + 0.03 * Math.sin(a * 2), Math.sin(a) * r, r * 0.8, { seg: 6 }); if (!i) B.use('#7fae5a').ball(x + 0.045, y - 0.05, 0.02, 0.035, { sy: 0.4, sx: 1.6, seg: 6 }); } B.use('#8a2f22').at(x, -2.74, 0, 0, () => B.hoop(0.034, 0, 0.014, 10)); }
  B.use('#96583a', PART.plank).box(0, -2.78, 0, 0.86, 0.055, 0.32); for (const s of [-1, 1]) B.use(GOLD).box(s * 0.43, -2.785, 0, 0.03, 0.065, 0.33); B.use('#b23a2a').box(0, -2.727, 0, 0.5, 0.03, 0.27);
}

// ---- the girl with the kite: its line runs through her lifted hand, down to a reel in the other ----
export const LINE_AT = v3(0.2, 1.52, -0.375);
export function kiteGirl(B, figure) {
  figure(B, { robe: '#e2703a', sash: '#f2c14e', bun: false, arms: 'reel' });
  for (const s of [-1, 1]) B.use('#2a272c').ball(s * 0.085, 1.625, 0.02, 0.046).use('#d8301f').ball(s * 0.085, 1.592, 0.012, 0.03);
  B.at(-0.07, 1.13, -0.34, 0, () => { B.use('#8a5a38').tube(v3(-0.115, 0, 0), v3(0.115, 0, 0), 0.012, 0.012, 7).use('#f4e6c0').tube(v3(-0.056, 0, 0), v3(0.056, 0, 0), 0.048, 0.048, 14).use('#a5452f'); for (const x of [-0.07, 0.056]) B.tube(v3(x, 0, 0), v3(x + 0.014, 0, 0), 0.078, 0.078, 16); });
  B.use('#4a4348').tube(v3(-0.05, 1.17, -0.36), LINE_AT, 0.006, 0.006, 4);
}
// The line itself. It hangs a little, and is as thin as a hair from wherever you see it.
export const kiteLine = (B) => { B.use('#4a4348'); for (let i = 0; i < 16; i++) B.tube(v3(0, 0, i / 16), v3(0, 0, (i + 1) / 16), 1, 1, 4); };
export function stretch(line) {
  const P = line.geometry.attributes.position, S = Array.from({ length: P.count }, (_, i) => [P.getZ(i), P.getX(i), P.getY(i)]), d = v3(), n = v3(), m = v3(), p = v3(); line.frustumCulled = false;
  return (a, b, eye, zoom = 1) => { d.subVectors(b, a); n.set(d.z, 0, -d.x).normalize(); m.crossVectors(d, n).normalize(); S.forEach(([u, x, y], i) => { p.copy(a).addScaledVector(d, u); p.y -= 2.2 * u * (1 - u); const r = Math.max(0.0022, 0.00165 * zoom * p.distanceTo(eye)); p.addScaledVector(n, x * r).addScaledVector(m, y * r); P.setXYZ(i, p.x, p.y, p.z); }); P.needsUpdate = true; };
}

// ---- a swallow made of paper and bamboo ----
export function swallowKite(B) {
  const red = '#d8402c', ink = '#2b2b38', gold = '#f2c14e', pale = '#f8eed8', teal = '#2f7f86', skin = (hex, at, nu, nv, up = 0) => B.use(hex).sheet((u, v) => { const p = at(u, v); p.z += up; return p; }, nu, nv, 0.03 + up * 2);
  for (const s of [-1, 1]) {
    const wing = (u, v, k = 1) => { const top = 0.37 + 0.11 * Math.sin(u * 2.7), bot = 0.02 + 0.2 * u * u, end = Math.sqrt(Math.max(0.0004, 1 - Math.pow(u, 7))), h = ((top - bot) / 2) * end * k; return v3(s * (0.1 + 0.78 * u), (top + bot) / 2 + lerp(h, -h, s > 0 ? v : 1 - v), -0.2 * u * u); };
    skin(red, (u, v) => wing(u, v), 14, 3); skin(ink, (u, v) => wing(0.74 + 0.25 * u, v, 0.94), 6, 3, 0.006); skin(gold, (u, v) => wing(0.7 + 0.045 * u, v, 0.97), 1, 3, 0.008); skin(pale, (u, v) => wing(0.3 + 0.32 * u, 0.5 + (v - 0.5) * 0.62 * Math.sin(Math.PI * (0.12 + u * 0.76))), 8, 3, 0.007); skin(teal, (u, v) => wing(0.36 + 0.2 * u, 0.5 + (v - 0.5) * 0.36 * Math.sin(Math.PI * (0.12 + u * 0.76))), 6, 2, 0.011);
    for (const u of [0.46, 0.84, 0.92]) { const p = wing(u, 0.5); B.use(gold).ball(p.x, p.y, p.z - 0.015, u < 0.5 ? 0.035 : 0.045, { sz: 0.75, seg: 8 }); }
    const tail = (u, v) => { const x = lerp(0.05, 0.5, Math.pow(v, 0.9)), y = lerp(-0.3, -1.04, v), w = lerp(0.075, 0.13, v) * (v > 0.98 ? 0.75 : 1); return v3(s * (x + (s > 0 ? u - 0.5 : 0.5 - u) * 2 * w * 0.85), y + (s > 0 ? u - 0.5 : 0.5 - u) * w * 0.9, -0.12 * v); };
    skin(ink, tail, 2, 9); skin(red, (u, v) => tail(0.14 + u * 0.72, 0.1 + v * 0.5), 2, 5, 0.006); skin(gold, (u, v) => tail(u, 0.64 + v * 0.05), 2, 1, 0.008); skin(pale, (u, v) => tail(0.2 + 0.6 * u, 0.74 + v * 0.16), 2, 2, 0.006);
    B.use(s > 0 ? gold : teal).sheet((u, v) => v3(s * (0.5 + 0.1 * v) + 0.13 * Math.sin(v * 8 + s) * v + (u - 0.5) * 0.075, -1.02 - 2.5 * v, -0.12 + 0.2 * Math.sin(v * 6 + s)), 1, 22, 0.012);
  }
  skin(ink, (u, v) => { const y = lerp(0.44, -0.42, v), w = 0.19 * Math.sqrt(Math.max(0.05, 1 - Math.pow(Math.abs(v - 0.36) / 0.66, 2.6))); return v3((u - 0.5) * 2 * w, y, 0.012); }, 4, 9, 0.006); skin(pale, (u, v) => { const y = lerp(0.3, -0.32, v), w = 0.13 * Math.sin(Math.PI * (0.1 + v * 0.8)); return v3((u - 0.5) * 2 * w, y, 0.012); }, 4, 8, 0.014);
  for (const [y, r, c] of [[0.16, 0.05, red], [0.02, 0.06, red], [-0.13, 0.045, red]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3; B.use(c).ball(Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, -0.003, r * 0.46, { sz: 1.5, seg: 6 }); } B.use(gold).ball(0, y, -0.003, r * 0.3, { sz: 2.6, seg: 6 }); }
  skin(ink, (u, v) => v3(Math.cos(u * TAU) * 0.2 * v, 0.56 + Math.sin(u * TAU) * 0.175 * v, 0.012), 20, 2, 0.008); for (const s of [-1, 1]) { B.use('#ffffff').ball(s * 0.085, 0.6, -0.003, 0.066, { sz: 0.55, seg: 12 }).use(gold).ball(s * 0.085, 0.6, -0.003, 0.043, { sz: 1.0, seg: 10 }).use('#15151c').ball(s * 0.085, 0.6, -0.003, 0.026, { sz: 1.95, seg: 8 }); } B.use(gold).ball(0, 0.505, -0.003, 0.045, { sy: 0.62, sz: 1.0, seg: 8 }).use(red).ball(0, 0.69, -0.003, 0.03, { sz: 1.4, seg: 6 });
}
