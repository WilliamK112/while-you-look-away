// What a face can be made of, the colours things are built in, and a few pieces that many builders
// use: a tiled roof with turned-up corners, a lantern, a stone lion.
import { v3 } from './shape.js';

const TAU = Math.PI * 2;
export const PART = { plain: 0, roof: 1, window: 2, stone: 3, lamp: 4, cloth: 5, water: 6, train: 7, robe: 8, umbrella: 9, fur: 10, sign: 11, gilt: 12, plank: 13, weave: 14, lattice: 15, slab: 16 };
export const WALL = '#f6f1e4', TILE = '#3a4049', WOOD = '#6b4630', RED = '#c93a28', STONE = '#b9b3a4', PALE = '#d4cebf';

// A pointed leaf, folded a little along its middle, lying the way d says and facing n.
export function blade(B, p, d, n, k, hex, w = 0.3) { const x = v3().crossVectors(d, n).normalize(), m = p.clone().addScaledVector(d, k * 0.45), t = p.clone().addScaledVector(d, k).addScaledVector(n, -k * 0.12), a = m.clone().addScaledVector(x, k * w).addScaledVector(n, k * 0.1), b = m.clone().addScaledVector(x, -k * w).addScaledVector(n, k * 0.1); B.use(hex).tri(p, a, m).tri(a, t, m).tri(p, m, b).tri(m, t, b); }
// A piece of the sheet with all the writing on it (see writeSigns in town.js), x0..x1 and y0..y1 in its pixels, on a rectangle facing z.
export function sign(B, x, y, z, w, h, [x0, y0, x1, y1]) { const n = v3(0, 0, 1), i = B.vert(v3(x - w / 2, y, z), n, x0 / 1024, 1 - y1 / 512); B.vert(v3(x + w / 2, y, z), n, x1 / 1024, 1 - y1 / 512); B.vert(v3(x + w / 2, y + h, z), n, x1 / 1024, 1 - y0 / 512); B.vert(v3(x - w / 2, y + h, z), n, x0 / 1024, 1 - y0 / 512); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return B; }
export function roof(B, r, y, rise, n) {
  B.use(TILE, PART.roof);
  const N = 7, ring = (u, k) => { const a = (k / n) * TAU, rr = r * (1 - u) + 0.04, lift = Math.pow(1 - u, 5) * 0.42; return v3(Math.cos(a) * rr, y + rise * Math.pow(u, 1.55) + lift, Math.sin(a) * rr); };
  for (let k = 0; k < n; k++) for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, M = 4;
    for (let j = 0; j < M; j++) {                     // eaves sag between the corners
      const P = (u, q) => { const p = ring(u, k).lerp(ring(u, k + 1), q); p.y -= Math.pow(1 - u, 5) * 0.42 * Math.sin(Math.PI * q) * 0.95; return p; };
      B.quad(P(u0, (j + 1) / M), P(u0, j / M), P(u1, j / M), P(u1, (j + 1) / M), 0.5, 0.4);
    }
  }
}
// The ridges that run down to each corner, and a small bell under every one of them.
export function ridges(B, r, y, rise, n, bells = true) {
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU, P = (u) => v3(Math.cos(a) * (r * (1 - u) + 0.04), y + rise * Math.pow(u, 1.55) + Math.pow(1 - u, 5) * 0.42 + 0.03, Math.sin(a) * (r * (1 - u) + 0.04));
    B.use(TILE).sweep([v3(Math.cos(a) * (r + 0.16), P(0).y + 0.13, Math.sin(a) * (r + 0.16)), P(0), P(0.22), P(0.55), P(1)], [0.035, 0.06, 0.07, 0.07, 0.07], 5, { sub: 2 });
    if (bells) B.use('#c9a24b').at(Math.cos(a) * r * 0.97, P(0).y - 0.34, Math.sin(a) * r * 0.97, 0, () => B.lathe([[0.075, 0], [0.06, 0.06], [0.045, 0.14], [0.001, 0.17]], 7).tube(v3(0, 0.16, 0), v3(0, 0.32, 0), 0.008, 0.008, 3));
  }
}
// ---- lanterns: ribs of bamboo, paper that bulges between a dark cap and a dark foot, and a tassel ----
export const lantern = (B, x, y, z, k = 1, hex = '#e2432c') => B.at(x, y, z, 0, () => B.use(hex, PART.lamp).lathe([[0.13, -0.27], [0.22, -0.22], [0.29, -0.11], [0.31, 0], [0.29, 0.11], [0.22, 0.22], [0.13, 0.27]], 14).use('#4a2f22').lathe([[0.001, -0.315], [0.13, -0.315], [0.145, -0.285], [0.13, -0.25], [0.001, -0.25]], 12).lathe([[0.001, 0.25], [0.13, 0.25], [0.145, 0.285], [0.12, 0.32], [0.001, 0.32]], 12).tube(v3(0, 0.3, 0), v3(0, 0.47, 0), 0.01, 0.01, 4).use('#d8a63a').tube(v3(0, -0.31, 0), v3(0, -0.4, 0), 0.02, 0.026, 6).use(hex).lathe([[0.012, -0.64], [0.034, -0.62], [0.028, -0.4], [0.001, -0.39]], 7), k);
// ---- a stone lion, sitting, one paw on a ball ----
export function lion(B, k = 1, hex = PALE, part = PART.stone) {
  B.at(0, 0, 0, 0, () => {
    B.use(hex, part).sweep([v3(0, 0.1, 0.2), v3(0, 0.3, 0.13), v3(0, 0.56, -0.02)], [0.2, 0.22, 0.17], 9, { sub: 3 }); for (const s of [-1, 1]) B.sweep([v3(s * 0.12, 0.46, -0.08), v3(s * 0.13, 0.24, -0.19), v3(s * 0.13, s > 0 ? 0.14 : 0.04, -0.23)], [0.075, 0.055, 0.06], 6, { sub: 2 }).ball(s * 0.17, 0.12, 0.17, 0.13, { sy: 0.9, sz: 1.3, seg: 8 });
    B.ball(0.13, 0.08, -0.26, 0.09, { seg: 8 }); B.ball(0, 0.7, -0.1, 0.17, { seg: 10 }).ball(0, 0.65, -0.24, 0.1, { sx: 1.15, sy: 0.75, seg: 8 }).ball(0, 0.7, -0.33, 0.035, { seg: 6 }); for (const s of [-1, 1]) B.ball(s * 0.075, 0.75, -0.24, 0.032, { seg: 6 }).ball(s * 0.13, 0.86, -0.08, 0.045, { sy: 1.2, seg: 6 });
    for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU; B.ball(Math.cos(a) * 0.175, 0.7 + Math.sin(a) * 0.17, -0.02, 0.055, { seg: 6 }); } for (let i = 0; i < 6; i++) { const a = -0.3 + (i / 5) * (Math.PI + 0.6); B.ball(Math.cos(a) * 0.13, 0.62 + Math.sin(a) * 0.13, 0.08, 0.06, { seg: 6 }); }
    B.sweep([v3(0, 0.14, 0.34), v3(0, 0.3, 0.42), v3(0, 0.46, 0.35)], [0.05, 0.065, 0.02], 6, { sub: 2 });
  }, k);
}
