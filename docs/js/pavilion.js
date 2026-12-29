// A pavilion on the water with a table laid for two, and the stone lanterns along the path: places to stop for a moment.
import { v3 } from './shape.js';
import { PART, RED, STONE, PALE, roof, ridges, sign, lantern } from './parts.js';
import { lerp } from './util.js';

const TAU = Math.PI * 2, GOLD = '#d8a63a', hex = (k, r, y = 0) => v3(Math.cos((k / 6) * TAU) * r, y, Math.sin((k / 6) * TAU) * r);
// Six walls between two heights, and a floor from one ring to the next.
const skirt = (B, r0, y0, r1, y1) => { for (let k = 0; k < 6; k++) B.quad(hex(k + 1, r0, y0), hex(k, r0, y0), hex(k, r1, y1), hex(k + 1, r1, y1), r0, Math.hypot(y1 - y0, r1 - r0)); return B; };

export const POST = 1.8, EDGE = 2.76, OPEN = [2, 5], RISE = 0.2, TREAD = 0.31, APO = Math.cos(Math.PI / 6);
export function waterPavilion(B, h = 2.9) {
  const side = (k, r, fn) => { const a = ((k + 0.5) / 6) * TAU; B.at(Math.cos(a) * r * APO, 0, Math.sin(a) * r * APO, Math.PI / 2 - a, fn); }, ring = (r, y0, y1, w) => { for (let k = 0; k < 6; k++) B.span(hex(k, r), hex(k + 1, r), w, y0, y1); };
  // the stone it stands on, a pale kerb round it, a paved floor
  skirt(B.use(STONE, PART.stone), 2.66, -1.3, 2.62, -0.04); skirt(B.use(PALE, PART.stone), 2.6, -0.04, EDGE, -0.03); skirt(B, EDGE, -0.03, EDGE, 0.1); skirt(B, EDGE, 0.1, 2.72, 0.12);
  B.use(PALE, PART.slab); for (const [a, b] of [[2.72, 1.9], [1.9, 1.0], [1.0, 0.02]]) skirt(B, a, 0.12, b, 0.12);
  // steps down to the bank, and steps that go on into the river
  for (const k of OPEN) side(k, EDGE, () => { for (let i = 0; i < 3; i++) { const top = 0.12 - RISE * (i + 1); B.use(STONE, PART.stone).box(0, -1.3, TREAD * (i + 0.5), 1.62, top + 1.26, TREAD).use(PALE, PART.stone).box(0, top - 0.05, TREAD * (i + 0.5) + 0.015, 1.68, 0.05, TREAD + 0.03); } for (const s of [-1, 1]) B.use(PALE, PART.stone).span(v3(s * 0.93, 0.12, -0.02), v3(s * 0.93, -0.55, 1.02), 0.2, -0.5, 0.05); });
  // posts on stone drums, a painted beam, a fringe of lattice below it
  for (let k = 0; k < 6; k++) { const p = hex(k, POST); B.use('#d9d2c2', PART.stone).at(p.x, 0.12, p.z, 0, () => B.lathe([[0.15, 0], [0.2, 0.02], [0.216, 0.09], [0.196, 0.17], [0.13, 0.205], [0.08, 0.205]], 16)); B.use(RED).tube(v3(p.x, 0.3, p.z), v3(p.x, h, p.z), 0.088, 0.08, 14).use(GOLD).at(p.x, h - 0.47, p.z, 0, () => B.hoop(0.083, 0, 0.012, 14)); }
  B.use(RED); ring(POST, h - 0.18, h, 0.15); B.use('#2b6470'); ring(POST, h - 0.4, h - 0.18, 0.11); B.use(GOLD); ring(POST, h - 0.2, h - 0.18, 0.122); ring(POST, h - 0.415, h - 0.395, 0.122); B.use('#8a2f22'); ring(POST, h - 0.735, h - 0.7, 0.05);
  for (let k = 0; k < 6; k++) side(k, POST, () => {
    B.use('#6a2a20', PART.lattice).quad(v3(-0.85, h - 0.71, 0), v3(0.85, h - 0.71, 0), v3(0.85, h - 0.41, 0), v3(-0.85, h - 0.41, 0), 3, 0.6);
    for (const s of [-1, 1]) B.use('#2f7f6a').sweep([v3(s * 0.83, h - 1.06, 0), v3(s * 0.74, h - 0.86, 0), v3(s * 0.52, h - 0.745, 0)], [0.018, 0.04, 0.014], 8, { sub: 3, wide: 0.7 }).use(GOLD).ball(s * 0.755, h - 0.845, 0, 0.034, { seg: 8 });
    for (const x of [-0.52, 0, 0.52]) for (const z of [-0.058, 0.058]) B.use(x ? '#d9e4d8' : '#e6b04a').ball(x, h - 0.29, z, 0.062, { sx: 1.7, sy: 0.75, sz: 0.2, seg: 10 }).use('#c8402a').ball(x, h - 0.29, z * 1.12, 0.026, { sz: 0.4, seg: 8 });
  });
  // benches with a back to lean on, all the way round, except where you come and go
  for (let k = 0; k < 6; k++) if (!OPEN.includes(k)) side(k, POST, () => {
    B.use('#96583a', PART.plank).box(0, 0.54, -0.02, 1.62, 0.055, 0.36).use('#6a2a20', PART.lattice).quad(v3(-0.8, 0.12, 0.08), v3(0.8, 0.12, 0.08), v3(0.8, 0.54, 0.08), v3(-0.8, 0.54, 0.08), 3, 0.8); B.use('#7a3324').box(0, 0.49, 0.08, 1.62, 0.05, 0.05).box(0, 0.12, 0.08, 1.62, 0.04, 0.05);
    for (let j = 0; j <= 12; j++) { const x = lerp(-0.76, 0.76, j / 12); B.use(RED).sweep([v3(x, 0.6, 0.13), v3(x, 0.8, 0.2), v3(x * 1.02, 0.94, 0.31), v3(x * 1.02, 1.04, 0.33)], j % 12 ? [0.012, 0.012, 0.012, 0.012] : [0.022, 0.022, 0.022, 0.022], 6, { sub: 2 }); }
    B.use(RED).tube(v3(-0.86, 1.05, 0.33), v3(0.86, 1.05, 0.33), 0.03, 0.03, 10).tube(v3(-0.84, 0.72, 0.165), v3(0.84, 0.72, 0.165), 0.016, 0.016, 8).box(0, 0.585, 0.13, 1.62, 0.04, 0.05); for (const s of [-1, 1]) B.use(GOLD).ball(s * 0.88, 1.05, 0.33, 0.038, { seg: 10 });
  });
  // the name of the place, over the way in and over the way out, and a couplet on the posts
  for (const k of OPEN) side(k, POST, () => { B.use('#3a2620').box(0, h - 0.6, 0.12, 1.12, 0.46, 0.05).use(GOLD).box(0, h - 0.575, 0.125, 1.06, 0.41, 0.05); sign(B.use('#1f3a56', PART.gilt), 0, h - 0.555, 0.153, 1.0, 0.37, [337, 338, 481, 391]); for (const s of [-1, 1]) { B.use('#3a2620').box(s * 0.9, 0.82, 0.1, 0.2, 1.3, 0.03); sign(B.use('#2a1c18', PART.gilt), s * 0.9, 0.85, 0.118, 0.17, 1.24, s > 0 ? [385, 2, 431, 334] : [433, 2, 479, 334]); } });
  // under the eaves: rafters, a wooden ceiling, and two roofs with a gourd on top
  const eave = (k, q, r, y) => { const p = hex(k, r + 0.04, y + 0.42).lerp(hex(k + 1, r + 0.04, y + 0.42), q); p.y -= 0.4 * Math.sin(Math.PI * q); return p; }, R = [2.98, 1.93], Y = [h, h + 0.95], UPS = [1.25, 1.15];
  B.use('#8a5a3c', PART.plank).lathe([[0.1, h + 0.78], [2.1, h + 0.08]], 6, { u: 6 }); B.use('#7a3a28'); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU, r = k % 2 ? POST * APO : POST; B.tube(v3(Math.cos(a) * r, h - 0.04, Math.sin(a) * r), v3(Math.cos(a) * 0.06, h + 0.72, Math.sin(a) * 0.06), 0.042, 0.032, 7); } B.use(GOLD).ball(0, h + 0.64, 0, 0.09, { sy: 1.3, seg: 12 });
  B.use('#8a4a34'); for (let k = 0; k < 6; k++) for (let j = 0; j <= 9; j++) { const q = (j + 0.5) / 10, o = eave(k, q, R[0] * 0.97, Y[0]); o.y -= 0.07; B.tube(hex(k, 1.78, h + 0.03).lerp(hex(k + 1, 1.78, h + 0.03), q), o, 0.03, 0.026, 6); }
  for (const t of [0, 1]) { roof(B, R[t], Y[t], UPS[t], 6); ridges(B, R[t], Y[t], UPS[t], 6, !t); B.use('#5a626d'); for (let k = 0; k < 6; k++) for (let j = 0; j < 14 - t * 5; j++) { const p = eave(k, (j + 0.5) / (14 - t * 5), R[t], Y[t]); B.ball(p.x, p.y - 0.01, p.z, 0.043, { seg: 8 }); } }
  B.use('#a5452f').lathe([[1.0, Y[1] - 0.1], [1.0, Y[1] + 0.14]], 6); B.use('#c5301f').at(0, Y[1] + 1.06, 0, 0, () => B.lathe([[0.2, 0], [0.24, 0.06], [0.13, 0.13], [0.1, 0.18], [0.21, 0.3], [0.22, 0.4], [0.11, 0.52], [0.08, 0.57], [0.13, 0.65], [0.12, 0.73], [0.04, 0.82], [0.012, 1.0], [0.001, 1.02]], 18).use(GOLD).hoop(0.1, 0.16, 0.024, 16).hoop(0.085, 0.55, 0.02, 16));
  for (const k of OPEN) for (const s of [0, 1]) { const p = hex(k + s, 2.26); lantern(B, p.x, h - 0.28, p.z, 0.56); }
  return B;
}
// How high the floor is under (x, z), measured from the middle of the pavilion in its own directions; null where there is none.
export function pavilionFloor(x, z) {
  if (Math.hypot(x, z) < 2.42) return 0.12; for (const k of OPEN) { const a = ((k + 0.5) / 6) * TAU, u = x * Math.cos(a) + z * Math.sin(a) - EDGE * APO, w = -x * Math.sin(a) + z * Math.cos(a); if (Math.abs(w) < 0.92 && u > -0.4 && u < TREAD * 3) return u < 0 ? 0.12 : 0.12 - RISE * (Math.floor(u / TREAD) + 1); }
  return Math.hypot(x, z) < 2.55 ? 0.12 : null;
}
// Two cups, a red pot, something sweet, one twig of blossom.
export function teaTable(B) {
  B.use('#7d4d32').lathe([[0.3, 0], [0.315, 0.035], [0.22, 0.075], [0.11, 0.14], [0.085, 0.27], [0.135, 0.4], [0.105, 0.49], [0.2, 0.555], [0.34, 0.58]], 26).lathe([[0.02, 0.58], [0.44, 0.582], [0.52, 0.598], [0.555, 0.625], [0.548, 0.65], [0.52, 0.662], [0.001, 0.663]], 40).use('#5e3826').hoop(0.4, 0.572, 0.02, 30).hoop(0.13, 0.4, 0.014, 20);
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (Math.PI / 2), P = (r, y) => v3(Math.cos(a) * r, y, Math.sin(a) * r); B.use('#7d4d32').sweep([P(0.12, 0.2), P(0.24, 0.12), P(0.36, 0.05), P(0.41, 0.03)], [0.03, 0.036, 0.034, 0.02], 8, { sub: 3 }); }
  for (const s of [-1, 1]) {
    B.at(s * 0.95, 0, 0, 0, () => { B.use(s > 0 ? '#7ea89a' : '#8fb0b6').lathe([[0.17, 0], [0.2, 0.015], [0.212, 0.05], [0.252, 0.15], [0.262, 0.215], [0.25, 0.29], [0.21, 0.385], [0.196, 0.41], [0.001, 0.415]], 26); B.use('#eef0e4').hoop(0.214, 0.066, 0.009, 24).hoop(0.216, 0.368, 0.009, 24); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; for (const [r, y] of [[0.204, 0.035], [0.206, 0.393]]) B.ball(Math.cos(a) * r, y, Math.sin(a) * r, 0.012, { seg: 6 }); } B.use('#b23a2a', PART.cloth).lathe([[0.17, 0.41], [0.212, 0.425], [0.216, 0.45], [0.17, 0.478], [0.001, 0.486]], 24); });
    B.at(s * 0.24, 0.663, 0.05, 0, () => B.use('#f3f1e6').lathe([[0.034, 0], [0.07, 0.01], [0.084, 0.02], [0.08, 0.024], [0.03, 0.014], [0.001, 0.014]], 22).lathe([[0.024, 0.014], [0.046, 0.032], [0.057, 0.08], [0.053, 0.08], [0.042, 0.036], [0.001, 0.03]], 20).use('#3f6f9a').hoop(0.0565, 0.076, 0.003, 20).hoop(0.081, 0.022, 0.003, 22).use('#b67a34').lathe([[0.05, 0.066], [0.001, 0.0665]], 18));
  }
  B.vivid(() => B.use('#c23a26').at(0, 0.663, -0.13, 0, () => B.lathe([[0.062, 0], [0.076, 0.01], [0.128, 0.04], [0.156, 0.09], [0.144, 0.142], [0.09, 0.18], [0.074, 0.186]], 28).lathe([[0.084, 0.182], [0.08, 0.194], [0.036, 0.212], [0.013, 0.222], [0.013, 0.23], [0.024, 0.242], [0.018, 0.258], [0.001, 0.264]], 20).sweep([v3(0.13, 0.07, 0), v3(0.19, 0.095, 0), v3(0.222, 0.15, 0), v3(0.252, 0.182, 0)], [0.034, 0.024, 0.017, 0.014], 10, { sub: 3 }).sweep([v3(-0.115, 0.152, 0), v3(-0.2, 0.168, 0), v3(-0.222, 0.1, 0), v3(-0.142, 0.052, 0)], [0.012, 0.015, 0.014, 0.012], 8, { sub: 4 })).use(GOLD).at(0, 0.663, -0.13, 0, () => B.hoop(0.083, 0.185, 0.005, 24)));
  B.at(-0.33, 0.663, -0.17, 0, () => { B.use('#dfe8e2').lathe([[0.05, 0], [0.1, 0.014], [0.118, 0.03], [0.112, 0.033], [0.05, 0.02], [0.001, 0.02]], 22); for (const [x, z, c] of [[-0.04, 0.03, '#e9a9ae'], [0.045, 0.025, '#b9cf8e'], [0.0, -0.045, '#efd9a2']]) { B.use(c).ball(x, 0.04, z, 0.036, { sy: 0.62, seg: 12 }); B.use('#c5301f').ball(x, 0.062, z, 0.006, { seg: 6 }); } });
  B.at(0.33, 0.663, -0.19, 0, () => { B.use('#5f8f86').lathe([[0.03, 0], [0.046, 0.02], [0.056, 0.06], [0.046, 0.1], [0.018, 0.135], [0.016, 0.17], [0.026, 0.182], [0.02, 0.18]], 18).use('#5b4032').sweep([v3(0, 0.14, 0), v3(0.02, 0.27, 0.01), v3(0.075, 0.36, 0.0), v3(0.1, 0.45, -0.03)], [0.006, 0.007, 0.005, 0.003], 6, { sub: 3 }).sweep([v3(0.022, 0.28, 0.01), v3(-0.03, 0.35, 0.02), v3(-0.045, 0.41, 0.02)], [0.005, 0.004, 0.003], 5, { sub: 2 }); for (const [x, y, z, r] of [[0.075, 0.37, 0.0, 0.022], [0.1, 0.45, -0.03, 0.017], [0.045, 0.31, 0.02, 0.02], [-0.03, 0.355, 0.03, 0.022], [-0.047, 0.41, 0.02, 0.016], [0.11, 0.4, -0.02, 0.014]]) { B.use('#f0a3b4'); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; B.ball(x + Math.cos(a) * r * 0.75, y + Math.sin(a) * r * 0.75, z, r * 0.6, { sz: 0.5, seg: 6 }); } B.use('#e8c04a').ball(x, y, z + r * 0.25, r * 0.3, { seg: 6 }); } });
  return B;
}
// A stone lantern: lotus petals at the foot, six panes, a roof with turned-up corners.
export function stoneLamp(B) {
  B.use(STONE, PART.stone); skirt(B, 0.33, -0.4, 0.33, 0.04); skirt(B, 0.35, 0.04, 0.35, 0.1); skirt(B, 0.35, 0.1, 0.02, 0.1); B.use(PALE, PART.stone); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; B.ball(Math.cos(a) * 0.235, 0.14, Math.sin(a) * 0.235, 0.075, { sy: 0.85, seg: 8 }); }
  B.use(STONE, PART.stone).lathe([[0.2, 0.12], [0.18, 0.2], [0.125, 0.25], [0.105, 0.33], [0.1, 0.52], [0.13, 0.555], [0.13, 0.6], [0.1, 0.635], [0.1, 0.84], [0.13, 0.89], [0.22, 0.95], [0.26, 0.975]], 14); skirt(B.use(PALE, PART.stone), 0.26, 0.97, 0.3, 1.0); skirt(B, 0.3, 1.0, 0.3, 1.06); skirt(B, 0.3, 1.06, 0.02, 1.06);
  B.use('#ffc46a', PART.lamp).lathe([[0.165, 1.06], [0.165, 1.4]], 6); B.use('#8d8778', PART.stone); for (let k = 0; k < 6; k++) { const p = hex(k, 0.19); B.tube(v3(p.x, 1.05, p.z), v3(p.x, 1.42, p.z), 0.026, 0.026, 6); for (const y of [0, 0.15, 0.3]) B.span(hex(k, 0.176, 1.06), hex(k + 1, 0.176, 1.06), y === 0.15 ? 0.012 : 0.026, y, y + (y === 0.15 ? 0.014 : 0.035)); const a = hex(k, 0.176).lerp(hex(k + 1, 0.176), 0.5); B.tube(v3(a.x, 1.08, a.z), v3(a.x, 1.38, a.z), 0.007, 0.007, 4); }
  const N = 4, M = 4, top = (u, k, q, dy = 0) => { const P = (j) => { const a = (j / 6) * TAU, r = 0.46 * (1 - u) + 0.05; return v3(Math.cos(a) * r, 1.41 + 0.25 * Math.pow(u, 1.5) + Math.pow(1 - u, 4) * 0.11 + dy, Math.sin(a) * r); }, p = P(k).lerp(P(k + 1), q); p.y -= Math.pow(1 - u, 4) * 0.105 * Math.sin(Math.PI * q); return p; };
  B.use(STONE, PART.stone); for (let k = 0; k < 6; k++) for (let j = 0; j < M; j++) { const q0 = j / M, q1 = (j + 1) / M; for (let i = 0; i < N; i++) B.quad(top(i / N, k, q1), top(i / N, k, q0), top((i + 1) / N, k, q0), top((i + 1) / N, k, q1), 0.12, 0.12); B.quad(top(0, k, q1, -0.055), top(0, k, q0, -0.055), top(0, k, q0), top(0, k, q1), 0.12, 0.055); B.quad(top(0, k, q0, -0.055), top(0, k, q1, -0.055), top(0.6, k, q1, -0.12), top(0.6, k, q0, -0.12), 0.12, 0.2); }
  for (let k = 0; k < 6; k++) B.use(PALE, PART.stone).sweep([top(0, k, 0, 0.012), top(0.35, k, 0, 0.012), top(0.95, k, 0, 0.012)], [0.02, 0.022, 0.022], 6, { sub: 2 }); B.use(STONE, PART.stone).lathe([[0.09, 1.63], [0.1, 1.67], [0.05, 1.7], [0.08, 1.74], [0.092, 1.79], [0.07, 1.85], [0.02, 1.89], [0.001, 1.93]], 14);
}
