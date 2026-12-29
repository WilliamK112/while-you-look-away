// Things of wood that live in the water: the black-awning boat, and the great wheel that lifts the river.
import { Build, v3, UP } from './shape.js';
import { PART, WOOD, lantern } from './parts.js';
import { clamp, lerp } from './util.js';

const TAU = Math.PI * 2, L = 5.6;
// The hull: u runs from the bow (0) to the stern (1), t from the keel (0) round to the rim (1).
const E = (u) => Math.abs(2 * u - 1), sheer = (u) => 0.42 + (0.34 + 0.1 * u) * Math.pow(E(u), 2.5), keel = (u) => -0.18 + 0.44 * Math.pow(E(u), 2.8), beam = (u) => 0.72 * (1 - 0.52 * Math.pow(E(u), 2.3));
const TURN = 0.3, wideAt = (t) => (t < TURN ? 0.76 * (t / TURN) : lerp(0.76, 1, Math.pow((t - TURN) / (1 - TURN), 0.75))), highAt = (t) => (t < TURN ? 0.05 * (t / TURN) : lerp(0.05, 1, Math.pow((t - TURN) / (1 - TURN), 1.12)));
const skin = (u, t, s, out = 0) => v3((u - 0.5) * L, lerp(keel(u), sheer(u), highAt(t)) - (t < TURN ? out : out * 0.25), s * (beam(u) * wideAt(t) + (t > 0.02 ? out : 0)));
const insideAt = (x, y) => { const u = x / L + 0.5; let w = 0; for (let t = 0; t <= 1.001; t += 0.05) if (lerp(keel(u), sheer(u), highAt(t)) <= y) w = beam(u) * wideAt(t); return Math.max(0.05, w - 0.05); };

export function sampan({ canopy = true, man = false, lamp = true, oar = true } = {}) {
  const B = new Build(), n = 16, T = [0, TURN, 0.53, 0.77, 1], tone = ['#4a372b', '#5d4535', '#523c2e', '#664b39'];
  // Planks lapped one over the next, each with its own thickness, and the same again on the inside.
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n, put = (q, w, h, v = 0) => { if (s < 0) q.reverse(); const j = B.p.length / 3; B.quad(...q, w, h); for (let e = 0; e < 4; e++) { B.u[(j + e) * 2] += i * w; B.u[(j + e) * 2 + 1] += v; } };
    B.use(tone[k], PART.plank); const lap = k ? 0.022 : 0; put([skin(u0, T[k], s, lap), skin(u1, T[k], s, lap), skin(u1, T[k + 1], s), skin(u0, T[k + 1], s)], L / n, 1, k); if (k) put([skin(u0, T[k], s), skin(u1, T[k], s), skin(u1, T[k], s, lap), skin(u0, T[k], s, lap)], L / n, 0.1, k);
    B.use('#80624a', PART.plank); put([skin(u1, T[k], s, -0.05), skin(u0, T[k], s, -0.05), skin(u0, T[k + 1], s, -0.05), skin(u1, T[k + 1], s, -0.05)], L / n, 1, k);
  }
  // Both ends closed by thick boards, and a heavy beam laid across each.
  for (const e of [0, 1]) for (let k = 0; k < 4; k++) for (const o of [0, 1]) {
    const x = (e ? 1 : -1) * (o ? -0.06 : 0.012), P = (t, s) => skin(e, t, s).add(v3(x, 0, 0)), q = [P(T[k], -1), P(T[k], 1), P(T[k + 1], 1), P(T[k + 1], -1)]; if (e !== o) q.reverse(); B.use(o ? '#80624a' : tone[(k + 1) % 4], PART.plank).quad(...q, 1.1, 1);
  }
  B.use('#38281f', PART.plank); for (const e of [0, 1]) B.box((e ? 1 : -1) * (L / 2 - 0.02), sheer(e) - 0.05, 0, 0.2, 0.13, beam(e) * 2 + 0.24);
  for (const s of [-1, 1]) { const N = 14; for (let i = 0; i < N; i++) { const a = skin(i / N, 1, s), b = skin((i + 1) / N, 1, s); B.span(a, b, 0.1, -0.035, 0.05, 0.004); } B.sweep(Array.from({ length: 9 }, (_, i) => skin(0.02 + i * 0.12, 0.8, s, 0.02)), Array(9).fill(0.024), 5, { sub: 1 }); }
  // The floor, board by board; a raised deck at either end; seats across.
  const floor = 0.16; for (let i = 0; i < 20; i++) { const x = -1.76 + i * 0.185; B.use(i % 3 ? '#96755a' : '#8a6a4f', PART.plank).box(x, floor - 0.035, 0, 0.17, 0.035, insideAt(x, floor) * 2); }
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const x = e * (1.86 + i * 0.185), u = x / L + 0.5; B.use(i % 2 ? '#96755a' : '#a08062', PART.plank).box(x, sheer(u) - 0.12, 0, 0.17, 0.035, Math.max(0.2, (beam(u) - 0.05) * 2)); }
  for (const x of canopy ? [-1.3] : man ? [1.0] : [-0.75, 0.85]) B.use('#77593f', PART.plank).box(x, 0.36, 0, 0.26, 0.05, insideAt(x, 0.38) * 2);
  if (canopy) {                                       // three hoods of black bamboo matting, one tucked under the next
    for (const [x0, x1, R] of [[-0.86, 0.14, 0.75], [0.02, 0.86, 0.79], [0.72, 1.5, 0.75]]) {
      const P = (a, x, r = R) => v3(x, 0.4 + Math.sin(a) * r * 1.08, Math.cos(a) * r); B.use('#3b403d', PART.weave).sheet((u, v) => P(Math.PI * u, lerp(x1, x0, v)), 16, 2, 0.03, 5, 2);
      for (const x of [x0 + 0.02, x1 - 0.02, (x0 + x1) / 2]) B.use('#8f7a4c').sweep(Array.from({ length: 9 }, (_, i) => P((Math.PI * i) / 8, x, R + 0.012)), Array(9).fill(0.02), 5, { sub: 2 });
    }
    B.use('#b7472f', PART.cloth).box(0.3, floor, 0, 1.3, 0.03, 0.8).use('#3f6f86', PART.cloth).ball(1.05, floor + 0.12, 0.05, 0.16, { sx: 0.8, sy: 0.6, sz: 1.5, seg: 10 });
  }
  if (lamp) { B.use('#7a5a3c').sweep([v3(-1.95, 0.45, 0), v3(-1.98, 1.3, 0), v3(-2.14, 1.86, 0), v3(-2.45, 1.98, 0)], [0.035, 0.032, 0.026, 0.016], 6, { sub: 3 }); lantern(B, -2.45, 1.62, 0, 0.68, '#ff9a3c'); }
  if (oar) {                                          // the long oar over the stern
    B.use('#7a5a3c').tube(v3(2.42, 0.7, 0.16), v3(2.42, 1.02, 0.16), 0.035, 0.03, 6).sweep([v3(1.35, 1.5, 0.2), v3(2.45, 1.02, 0.12), v3(3.75, 0.36, 0.0)], [0.024, 0.036, 0.036], 7, { sub: 3 }).along(v3(3.7, 0.38, 0), v3(1.1, -0.62, -0.05), () => B.box(0, 0, 0, 0.05, 1.05, 0.17));
    B.use('#a8894f').sweep([v3(-2.35, 0.62, -0.42), v3(0, 0.52, -0.71), v3(2.2, 0.66, -0.47)], [0.02, 0.022, 0.016], 6, { sub: 3 });
  }
  // An eye on either bow, so that the boat can see where it is going; a jar, and a coil of rope.
  for (const s of [-1, 1]) { const p = skin(0.085, 0.72, s, 0.03), d = v3().subVectors(skin(0.05, 0.72, s), skin(0.12, 0.72, s)).cross(UP).multiplyScalar(-s).normalize(); if (d.z * s < 0) d.negate(); B.along(p, d, () => B.use('#f3ecd8').lathe([[0.1, 0], [0.098, 0.014], [0.001, 0.02]], 14).use('#1f1a1c').lathe([[0.048, 0.016], [0.044, 0.027], [0.001, 0.03]], 12).use('#c5301f').hoop(0.108, 0.005, 0.011, 14)); }
  B.use('#6f4a35').at(-1.72, floor, 0.22, 0, () => B.lathe([[0.001, 0], [0.08, 0], [0.13, 0.1], [0.12, 0.2], [0.07, 0.25], [0.085, 0.28], [0.06, 0.28], [0.05, 0.22]], 12)); B.use('#b59a68'); for (let i = 0; i < 3; i++) B.at(2.05, sheer(0.87) - 0.075 + i * 0.03, -0.12, 0, () => B.hoop(0.13 - i * 0.012, 0, 0.018, 14));
  if (man) {                                          // a straw cape and hat, fishing alone in the snow
    B.use('#77593f', PART.plank).box(-1.1, floor, 0, 0.34, 0.12, 0.6).use('#8d7a55', PART.fur).at(-1.1, 0.22, 0, 0, () => B.lathe([[0.001, 0.02], [0.33, 0], [0.37, 0.05], [0.33, 0.3], [0.25, 0.33], [0.29, 0.38], [0.22, 0.62], [0.17, 0.64], [0.19, 0.68], [0.1, 0.84], [0.001, 0.86]], 18)).use('#b7995f', PART.weave).at(-1.1, 0.98, 0, 0, () => B.lathe([[0.4, -0.005], [0.43, 0.0], [0.42, 0.02], [0.24, 0.13], [0.05, 0.27], [0.001, 0.285]], 20, { u: 4 })).use('#e9cba9').ball(-1.16, 0.96, 0, 0.1);
    B.use('#8d7a55', PART.fur).sweep([v3(-1.14, 0.78, 0.16), v3(-1.28, 0.6, 0.2), v3(-1.42, 0.64, 0.1)], [0.08, 0.075, 0.06], 8, { sub: 3 }).sweep([v3(-1.14, 0.78, -0.16), v3(-1.27, 0.58, -0.12), v3(-1.38, 0.62, 0.06)], [0.08, 0.075, 0.06], 8, { sub: 3 }).use('#4d3a2a').sweep([v3(-1.2, 0.56, 0.08), v3(-2.4, 1.18, 0.3), v3(-3.5, 1.62, 0.5)], [0.018, 0.012, 0.005], 5, { sub: 3 }).use('#dfe6ee').tube(v3(-3.5, 1.62, 0.5), v3(-3.72, -0.2, 0.55), 0.003, 0.003, 3);
  }
  return B.geo();
}

// ---- the water wheel: the river pushes it, it fills its bamboo cups, and pours them out at the top ----
export const WHEEL = { r: 2.5, high: 2.02 };
export function wheelGeo() {
  const B = new Build(), n = 16, R = WHEEL.r, ring = (x, r, w, d, hex) => B.use(hex, PART.plank).at(x, 0, 0, 0, () => B.lathe([[r - d, -w], [r + d, -w], [r + d + 0.012, 0], [r + d, w], [r - d, w], [r - d - 0.012, 0], [r - d, -w]], 40, { u: 12 }), 1, 0, Math.PI / 2);
  for (const x of [-0.5, 0.5]) { ring(x, R - 0.1, 0.05, 0.07, '#6b4a34'); ring(x, 1.45, 0.045, 0.055, '#61422e'); }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, P = (x, r, b = a) => v3(x, Math.sin(b) * r, Math.cos(b) * r);
    for (const x of [-0.5, 0.5]) B.use(i % 2 ? '#7a573d' : '#6b4a34').sweep([P(x * 0.8, 0.16), P(x, 1.45), P(x, R)], [0.05, 0.042, 0.036], 6, { sub: 1 });
    B.use('#5a3c2a').tube(P(-0.6, R - 0.1), P(0.6, R - 0.1), 0.032, 0.032, 6).tube(P(-0.56, 1.45), P(0.56, 1.45), 0.026, 0.026, 5);
    // a paddle, a board as thick as your hand, and a cup of bamboo tied beside it at a slant
    B.at(0, 0, 0, 0, () => B.use(i % 3 ? '#8e6c4d' : '#80603f', PART.plank).box(0, R - 0.46, 0, 0.92, 0.6, 0.05).use('#5a3c2a').box(-0.3, R - 0.42, 0.035, 0.07, 0.5, 0.04).box(0.3, R - 0.42, 0.035, 0.07, 0.5, 0.04), 1, Math.PI / 2 - a);
    const b = a + TAU / n / 2, c0 = P(-0.42, R + 0.02, b - 0.06), c1 = P(0.42, R + 0.1, b + 0.05), d = c1.clone().sub(c0), len = d.length(); B.along(c0, d, () => { B.use('#c1ab60').lathe([[0.001, 0], [0.066, 0], [0.07, 0.03], [0.07, len], [0.058, len], [0.056, 0.05], [0.001, 0.05]], 9); for (const y of [0.3, 0.62]) B.use('#9f8a49').hoop(0.071, len * y, 0.011, 9); });
  }
  B.use('#5a3c2a', PART.plank).at(0, 0, 0, 0, () => B.lathe([[0.001, -0.62], [0.2, -0.62], [0.23, -0.55], [0.23, 0.55], [0.2, 0.62], [0.001, 0.62]], 14, { u: 3 }), 1, 0, Math.PI / 2).use('#33302f'); for (const x of [-0.5, -0.12, 0.12, 0.5]) B.at(x, 0, 0, 0, () => B.lathe([[0.235, -0.035], [0.245, -0.03], [0.245, 0.03], [0.235, 0.035]], 14), 1, 0, Math.PI / 2);
  B.use('#4a3426').tube(v3(-1.2, 0, 0), v3(1.2, 0, 0), 0.085, 0.085, 9); return B.geo();
}
// What holds the wheel, and the trough that takes the water ashore (+x). drop: how far down the ground is there.
export function wheelFrame(drop = -0.6) {
  const B = new Build(), y0 = 2.0, x1 = 4.5, y1 = 1.42;
  for (const x of [-0.98, 0.98]) {
    for (const s of [-1, 1]) B.use('#5d4231').sweep([v3(x, -2.2, s * 1.35), v3(x, -0.6, s * 0.52), v3(x, 0.42, -s * 0.12)], [0.12, 0.11, 0.09], 8, { sub: 2 });
    B.use('#6b4a34').tube(v3(x, -1.1, -1.05), v3(x, -1.1, 1.05), 0.065, 0.065, 6).use('#4a3426', PART.plank).box(x, -0.2, 0, 0.22, 0.24, 0.5);
  }
  for (const s of [-1, 1]) B.use('#5d4231').sweep([v3(0.98, -0.3, s * 0.7), v3(1.02, 1.0, s * 0.62), v3(1.0, y0 - 0.04, s * 0.55)], [0.07, 0.065, 0.06], 7, { sub: 2 }); B.tube(v3(1.0, y0 - 0.1, -0.75), v3(1.0, y0 - 0.1, 0.75), 0.05, 0.05, 6);
  // the box that catches the water, and the long trough on its trestles
  const board = (a, b, w, lo, hi) => B.use('#8a6a4c', PART.plank).span(a, b, w, lo, hi); B.use('#8a6a4c', PART.plank).box(0.98, y0, 0, 0.62, 0.05, 1.5).box(0.98, y0, -0.76, 0.66, 0.24, 0.05).box(0.98, y0, 0.76, 0.66, 0.24, 0.05).box(1.28, y0, -0.48, 0.05, 0.24, 0.55).box(1.28, y0, 0.48, 0.05, 0.24, 0.55).box(0.68, y0, 0, 0.05, 0.13, 1.5);
  const a = v3(1.2, y0 - 0.02, 0), b = v3(x1, y1, 0); board(a, b, 0.42, 0, 0.045); for (const z of [-0.2, 0.2]) board(v3(a.x, a.y, z), v3(b.x, b.y, z), 0.045, 0, 0.22);
  for (const x of [2.35, 3.9]) { const y = lerp(y0, y1, (x - 1.2) / (x1 - 1.2)) - 0.04; for (const s of [-1, 1]) B.use('#5d4231').tube(v3(x, x < 3 ? -1.6 : drop - 0.4, s * 0.5), v3(x, y + 0.3, s * 0.24), 0.05, 0.042, 6); B.tube(v3(x, y, -0.36), v3(x, y, 0.36), 0.038, 0.038, 6); }
  // a stone basin where it lands
  B.use('#aaa598', PART.stone).at(x1 + 0.34, drop - 0.1, 0, 0, () => B.lathe([[0.001, 0], [0.62, 0], [0.7, 0.2], [0.72, 0.58], [0.6, 0.6], [0.56, 0.36], [0.001, 0.34]], 16, { u: 4 }));
  return B.geo();
}
// The water in it: on the trough, falling at the end, lying in the basin, and spilling from the wheel's cups.
export function wheelWater(drop = -0.6) {
  const B = new Build(), y0 = 2.0, x1 = 4.5, y1 = 1.42, N = 7; B.use('#ffffff'); const strip = (P, Q, len) => { for (let i = 0; i < N; i++) { const a = P(i / N), b = Q(i / N), c = Q((i + 1) / N), d = P((i + 1) / N), n = v3().subVectors(b, a).cross(v3().subVectors(d, a)).normalize(), j = B.vert(a, n, 0, (i / N) * len); B.vert(b, n, 1, (i / N) * len); B.vert(c, n, 1, ((i + 1) / N) * len); B.vert(d, n, 0, ((i + 1) / N) * len); B.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } };
  strip((u) => v3(lerp(0.75, x1, u), lerp(y0 + 0.13, y1 + 0.13, u), 0.16), (u) => v3(lerp(0.75, x1, u), lerp(y0 + 0.13, y1 + 0.13, u), -0.16), 4);
  const fall = (x, y, h, w, out) => { for (const z of [w, -w]) strip((u) => v3(x + out * Math.sqrt(u), y - h * u, z * 0.2 - 0.0), (u) => v3(x + out * Math.sqrt(u) + 0.02, y - h * u, z), h * 1.6); strip((u) => v3(x + out * Math.sqrt(u), y - h * u, w), (u) => v3(x + out * Math.sqrt(u), y - h * u, -w), h * 1.6); };
  fall(x1, y1 + 0.12, y1 + 0.12 - (drop + 0.32), 0.15, 0.32); for (const z of [-0.42, 0, 0.4]) fall(0.52, 2.46, 0.36, 0.05, 0.36);
  B.at(x1 + 0.34, drop + 0.3, 0, 0, () => B.lathe([[0.6, 0], [0.001, 0.005]], 16)); return B.geo();
}
