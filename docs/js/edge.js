// How far you can go to either side. Not a line in the air, but the kind of fence people really put
// up: bamboo lattice with morning glories in spring, woven branches in summer, a white garden wall
// where the town is, split rails with chrysanthemums in autumn, the same rails under snow in winter.
// Reeds stand round the lake (see flora.js), and a fish weir lies across the river where it all begins.
import * as THREE from 'three';
import { fenceD, groundAt, half, heading, mid, onBank } from './land.js';
import { Build, v3 } from './shape.js';
import { built } from './town.js';
import { PART, STONE, TILE, WALL } from './parts.js';
import { lerp, mulberry32, smooth } from './util.js';

const L = 2.6, TAU = Math.PI * 2, START = -21, END = 414, CITY = [126, 214];

// A bent stick: rings through the points, without ends.
function stick(B, pts, r, sides = 5) {
  const rows = pts.map((p, i) => { const d = v3().subVectors(pts[Math.min(pts.length - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(), x = v3(-d.z, 0, d.x).normalize(), y = v3().crossVectors(x, d), row = []; for (let k = 0; k <= sides; k++) { const a = (k / sides) * TAU, n = v3().addScaledVector(x, Math.cos(a)).addScaledVector(y, Math.sin(a)); row.push(B.vert(p.clone().addScaledVector(n, Array.isArray(r) ? r[i] : r), n, k / sides, i)); } return row; });
  for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < sides; k++) { const a = rows[i], b = rows[i + 1]; B.i.push(a[k], b[k], a[k + 1], a[k + 1], b[k], b[k + 1]); } return B;
}
const cane = (B, x, z, y0, y1, r, hex) => { const pts = [[r, y0]], n = Math.max(1, Math.round((y1 - y0) / 0.36)); for (let i = 1; i < n; i++) { const y = lerp(y0, y1, i / n); pts.push([r * 0.97, y - 0.014], [r * 1.16, y], [r * 0.97, y + 0.014]); } pts.push([r * 0.95, y1], [0.001, y1 + 0.005]); return B.use(hex).at(x, 0, z, 0, () => B.lathe(pts, 7)); };
const leaf = (B, p, a, k, hex) => { const d = v3(Math.cos(a), 0.25, Math.sin(a) * 0.6).normalize().multiplyScalar(k), q = v3(-d.y, d.x, 0.3 * k).normalize().multiplyScalar(k * 0.42), m = p.clone().addScaledVector(d, 0.5); B.use(hex).tri(p, m.clone().sub(q), m.clone().add(q)).tri(m.clone().add(q), m.clone().sub(q), p.clone().add(d)); };

// A pointed leaf, folded a little along its middle, hanging the way d says. n: which way it faces.
const blade = (B, p, d, n, k, hex) => { const x = v3().crossVectors(d, n).normalize(), m = p.clone().addScaledVector(d, k * 0.45), t = p.clone().addScaledVector(d, k).addScaledVector(n, -k * 0.12), a = m.clone().addScaledVector(x, k * 0.3).addScaledVector(n, k * 0.1), b = m.clone().addScaledVector(x, -k * 0.3).addScaledVector(n, k * 0.1); B.use(hex); for (const [q, r, s] of [[p, a, m], [a, t, m], [p, m, b], [m, t, b]]) B.tri(q, r, s).tri(q, s, r); };
// A trumpet vine that has come over the wall: long shoots, leaves in pairs, orange flowers at the ends.
function trumpet(B, seed, H, z) {
  const r = mulberry32(seed), N = v3(0, 0, 1), green = ['#4f8a4a', '#6aa254', '#3f7a48', '#5c9650'];
  for (let k = 0; k < 13; k++) {
    const knot = [0.5, 1.15, 2.1][k % 3], x0 = Math.max(0.06, Math.min(L - 0.06, knot + (r() + r() - 1) * 0.55)), len = [0.22, 0.95, 0.5, 1.35, 0.3, 0.7, 0.4, 1.1, 0.25, 0.6, 0.85, 0.35, 0.5][k] * (0.85 + 0.3 * r()), w = (r() - 0.5) * 0.5, m = 6 + Math.round(len * 5), P = Array.from({ length: m }, (_, i) => { const u = i / (m - 1), o = Math.min(1, u * 4); return v3(x0 + w * u + 0.05 * Math.sin(u * 7 + k), H + 0.3 - 0.06 * Math.sin(o * 3) - Math.max(0, u - 0.12) * len * 1.14, 0.02 + (z + 0.27) * Math.sin(o * Math.PI * 0.5) - 0.2 * smooth((u - 0.2) * 2)); });
    stick(B.use('#6a5a3c'), P, P.map((_, i) => 0.013 - 0.008 * (i / m)), 4);
    P.forEach((p, i) => { if (!i) return; for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const q = i < m - 1 ? p.clone().lerp(P[i + 1], j * 0.5) : p; blade(B, q.clone().add(v3(0, 0, 0.01)), v3(s * (0.75 + 0.3 * r()), -0.55 - 0.5 * r(), 0.25 + 0.2 * r()).normalize(), N, 0.12 + 0.055 * r(), green[Math.floor(r() * 4)]); } });
    if (len > 0.6) { const e = P[m - 1]; for (let j = 0; j < 4; j++) { const a = j * 1.7 + k, o = e.clone().add(v3(Math.cos(a) * 0.055, 0.05 - j * 0.035, 0.05 + 0.03 * Math.sin(a))); B.at(o.x, o.y, o.z, 0, () => B.along(v3(), v3(Math.cos(a) * 0.7, -0.35, 0.75), () => B.use('#e8a24a').lathe([[0.008, -0.075], [0.016, -0.03], [0.024, 0.0]], 8).use('#e8622a').lathe([[0.024, 0.0], [0.046, 0.022], [0.062, 0.026], [0.03, 0.012], [0.008, -0.03]], 8))); } }
  }
}
function bamboo(B, seed) {
  const r = mulberry32(seed), tone = ['#c9b56a', '#b9a65c', '#d3c07a', '#a9a35a']; cane(B, 0, 0, -0.6, 1.16, 0.046, '#a8944c');
  for (const [y, z] of [[0.32, 0.034], [0.84, -0.034]]) stick(B.use('#b39e55'), [v3(-0.06, y, z), v3(L / 2, y + (r() - 0.5) * 0.03, z), v3(L + 0.06, y, z)], 0.024, 6);
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const x = (i + 0.2 + r() * 0.1) * (L / 8), a = 0.31, y = 1.02 + r() * 0.08; B.use(tone[Math.floor(r() * 4)]).tube(v3(x - s * a, -0.12, s * 0.012), v3(x + s * a, y, s * 0.012), 0.0145, 0.0125, 5); }
  B.use('#6b5134'); for (const y of [0.32, 0.84]) B.at(0, y, 0, 0, () => B.hoop(0.052, -0.018, 0.012, 7).hoop(0.052, 0.012, 0.012, 7));
}
// Morning glories climb it.
function glories(B, seed, flowers) {
  const r = mulberry32(seed); for (let k = 0; k < 2; k++) { const x0 = 0.35 + k * 1.2 + r() * 0.3, pts = Array.from({ length: 9 }, (_, i) => v3(x0 + 0.22 * Math.sin(i * 0.95 + k) + i * 0.05 * (k ? -1 : 1), i * 0.135 - 0.02, 0.05 * (i % 2 ? 1 : -1))); stick(B.use('#5c8a48'), pts, 0.009, 4); pts.forEach((p, i) => { if (!i) return; for (let j = 0; j < 3; j++) leaf(B, p.clone().add(v3((r() - 0.5) * 0.18, (r() - 0.5) * 0.1, 0.05 * (r() < 0.5 ? -1 : 1))), r() * TAU, 0.1 + r() * 0.05, ['#5f9a4e', '#78ad58', '#4f8a4a'][j]); }); }
  for (let i = 0; i < 8; i++) { const s = i % 2 ? 1 : -1, x = 0.3 + r() * 2.0, y = 0.35 + r() * 0.75; B.at(x, y, 0.05 * s, 0, () => B.along(v3(), v3(0.2 * (r() - 0.5), 0.25, s), () => { const c = flowers[i % flowers.length]; B.use('#ffffff').lathe([[0.008, 0], [0.014, 0.035], [0.03, 0.05]], 8).use(c).lathe([[0.03, 0.05], [0.062, 0.066], [0.066, 0.064]], 8); })); }
}
function wattle(B, seed) {
  const r = mulberry32(seed), n = 5, w = L / n; for (let i = 0; i < n; i++) B.use(i ? '#7a5a3c' : '#5f452e').tube(v3(i * w, -0.6, 0), v3(i * w + (r() - 0.5) * 0.05, (i ? 1.0 : 1.18) + r() * 0.09, 0), i ? 0.03 : 0.052, i ? 0.022 : 0.045, 7);
  for (let j = 0; j < 10; j++) { const y = 0.03 + j * 0.094, pts = []; for (let i = 0; i <= n * 2; i++) pts.push(v3((i * w) / 2, y + (r() - 0.5) * 0.016, i % 2 ? 0 : ((i / 2 + j) % 2 ? 1 : -1) * (i === 0 || i === n * 2 ? 0.066 : 0.046))); stick(B.use(['#a07c50', '#8c6a44', '#b08c5c', '#94734a'][Math.floor(r() * 4)]), pts, 0.042 - 0.008 * r(), 5); }
}
// The garden wall of a water town: whitewash over stone, a small tiled roof, and a window to look through.
function garden(B, kind, turn = false) {
  const H = 2.05, t = 0.13, box = (x0, x1, y0, y1) => B.box((x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, t * 2); B.use(STONE, PART.stone).box(L / 2, -0.7, 0, L + 0.02, 1.05, 0.36);
  if (kind === 1) { const c = L / 2, R = 0.46, y = 1.18, n = 24, P = (k, z) => v3(c + Math.cos((k / n) * TAU) * R, y + Math.sin((k / n) * TAU) * R, z), E = (k, z) => { const a = Math.cos((k / n) * TAU), b = Math.sin((k / n) * TAU), m = Math.max(Math.abs(a), Math.abs(b)); return v3(c + (a / m) * 0.7, y + (b / m) * 0.7, z); }; B.use(WALL); box(0, c - 0.7, 0.3, H); box(c + 0.7, L, 0.3, H); box(c - 0.7, c + 0.7, 0.3, y - 0.7); box(c - 0.7, c + 0.7, y + 0.7, H); for (let k = 0; k < n; k++) B.quad(P(k + 1, t), P(k, t), E(k, t), E(k + 1, t)).quad(P(k, -t), P(k + 1, -t), E(k + 1, -t), E(k, -t)).quad(P(k, t), P(k + 1, t), P(k + 1, -t), P(k, -t)); B.use('#8d8a82'); for (const z of [t, -t]) B.at(c, y, z, 0, () => B.hoop(R + 0.03, 0, 0.035, 20), 1, Math.PI / 2);
    B.use('#6a5a50'); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI, d = v3(Math.cos(a) * R, Math.sin(a) * R, 0), o = v3(c, y, 0); B.tube(o.clone().sub(d), o.clone().add(d), 0.017, 0.017, 4); } B.at(c, y, 0, 0, () => B.hoop(R * 0.52, 0, 0.02, 16), 1, Math.PI / 2); }
  else { B.use(WALL); box(0, L, 0.3, H); if (kind === 2) { const o = v3(L / 2, 1.2, 0); for (const z of [t + 0.012, -t - 0.012]) { const Q = [[0.62, 0], [0.31, 0.36], [-0.31, 0.36], [-0.62, 0], [-0.31, -0.36], [0.31, -0.36]].map(([x, y]) => o.clone().add(v3(x, y, z))); B.use('#5b4a42', PART.lattice); const n = v3(0, 0, Math.sign(z)), i = B.vert(o.clone().setZ(z), n, 1.5, 1); Q.forEach((q) => B.vert(q, n, 1.5 + (q.x - o.x) * 2.4, 1 + (q.y - o.y) * 2.4)); for (let k = 0; k < 6; k++) B.i.push(i, i + 1 + (z > 0 ? k : (k + 1) % 6), i + 1 + (z > 0 ? (k + 1) % 6 : k)); B.use('#8d8a82'); Q.forEach((q, k) => B.tube(q, Q[(k + 1) % 6], 0.035, 0.035, 5)); } } }
  B.use('#cfc7b6').box(L / 2, H - 0.05, 0, L, 0.07, 0.4); for (const s of [-1, 1]) { const a = v3(0, H + 0.02, s * 0.36), b = v3(L, H + 0.02, s * 0.36), c = v3(L, H + 0.27, 0), d = v3(0, H + 0.27, 0); B.use(TILE, PART.roof); s > 0 ? B.quad(a, b, c, d, L * 1.2, 0.4) : B.quad(b, a, d, c, L * 1.2, 0.4); for (let i = 0; i < 9; i++) B.use('#4a5058').ball((i + 0.5) * (L / 9), H + 0.025, s * 0.365, 0.05, { sz: 0.5, seg: 6 }); }
  B.use(TILE).box(L / 2, H + 0.24, 0, L + 0.02, 0.1, 0.13); if (!kind) B.at(turn ? L : 0, 0, 0, turn ? Math.PI : 0, () => trumpet(B, 4, H, t));
}
function rails(B, seed, { flowers = null, snow = false } = {}) {
  const r = mulberry32(seed), top = 1.14, Y = [0.24, 0.56, 0.88]; B.use('#6f553d', PART.plank).lathe([[0.085, -0.6], [0.078, 0.2], [0.082, 0.7], [0.07, top], [0.001, top + 0.035]], 8, { u: 3 });
  Y.forEach((y, i) => { const a = (r() - 0.5) * 0.06, b = (r() - 0.5) * 0.06, z = i % 2 ? 0.055 : -0.055; B.use(['#94754f', '#856745', '#a08058'][i], PART.plank).span(v3(0, y + a, z), v3(L, y + b, z), 0.062, 0, 0.1, 0.14);
    if (snow) { const pts = Array.from({ length: 9 }, (_, k) => v3((k / 8) * L, y + lerp(a, b, k / 8) + 0.105, z)); B.use('#f7faff'); stick(B, pts, pts.map((_, k) => 0.036 + 0.02 * Math.sin(k * 2.1 + i * 2) + 0.008), 6); } });
  if (snow) B.use('#f7faff').ball(0, top + 0.035, 0, 0.1, { sy: 0.62, seg: 8 });
  if (flowers) for (let k = 0; k < 3; k++) { const x = 0.4 + k * 0.85 + (r() - 0.5) * 0.2, z = 0.24 * (k % 2 ? -1 : 1); for (let i = 0; i < 15; i++) { const a = i * 2.4, q = Math.sqrt(i / 15) * 0.24; leaf(B, v3(x + Math.cos(a) * q * 0.7, 0.08 + 0.22 * r(), z + Math.sin(a) * q * 0.6), a, 0.15, ['#5a7a44', '#6c8c4c', '#4c6c42'][i % 3]); } for (let i = 0; i < 8; i++) { const a = i * 2.4 + k, q = Math.sqrt((i + 0.4) / 8) * 0.24, h = 0.34 + 0.16 * r() - q * 0.3, c = flowers[(i + k) % flowers.length]; B.use('#5a7a44').tube(v3(x + Math.cos(a) * q * 0.4, 0, z), v3(x + Math.cos(a) * q, h, z + Math.sin(a) * q * 0.7), 0.007, 0.006, 3).use(c).ball(x + Math.cos(a) * q, h, z + Math.sin(a) * q * 0.7, 0.052, { sy: 0.55, seg: 8 }).use('#c98a1e').ball(x + Math.cos(a) * q, h + 0.022, z + Math.sin(a) * q * 0.7, 0.02, { sy: 0.6, seg: 5 }); } }
}

export function createEdge(land) {
  const shape = (fn, ...a) => { const B = new Build(); fn(B, ...a); return B.geo(); }, mat = built(), rng = mulberry32(909);
  const KIND = [
    [shape(bamboo, 1), shape((B) => { bamboo(B, 2); glories(B, 5, ['#7a5fc0', '#d56a9a', '#5f86d6']); }), shape((B) => { bamboo(B, 3); glories(B, 8, ['#e58ab0', '#ffffff', '#8a6fd0']); })],
    [shape(wattle, 4), shape((B) => { wattle(B, 5); glories(B, 11, ['#5f86d6', '#7a5fc0']); })],
    [shape(garden, 0), shape(garden, 1), shape(garden, 2), shape(garden, 0, true)],
    [shape((B) => rails(B, 7)), shape((B) => rails(B, 8, { flowers: ['#f2b632', '#f7cf4a', '#ffffff'] })), shape((B) => rails(B, 9, { flowers: ['#f2b632', '#c9628e', '#f7cf4a'] }))],
    [shape((B) => rails(B, 10, { snow: true })), shape((B) => rails(B, 12, { snow: true }))],
  ];
  const lots = new Map(), X = v3(), Y = v3(0, 1, 0), Z = v3(), M = new THREE.Matrix4();
  // One bay of fence from a to b.
  const bay = (a, b, kind, pick, side, s) => { const k = `${kind}:${pick}:${side}:${Math.floor(s / 80)}`; X.subVectors(b, a).divideScalar(L); Z.set(-X.z, 0, X.x).normalize(); if (side < 0) Z.multiplyScalar(1); M.makeBasis(X, Y, Z).setPosition(a.x, a.y - 0.03, a.z); if (!lots.has(k)) lots.set(k, []); lots.get(k).push(M.clone()); };
  for (const side of [-1, 1]) {
    const at = (s) => onBank(s, fenceD(s, side), side, v3()); let s = START, a = at(s), n = 0;
    while (s < END) {
      let s1 = s + L; for (let i = 0; i < 5; i++) { const q = at(s1); s1 += (L - Math.hypot(q.x - a.x, q.z - a.z)) * 0.9; } const b = at(s1), kind = s < 104 ? 0 : s > CITY[0] && s < CITY[1] ? 2 : s < 216 ? 1 : s < 326 ? 3 : 4, K = KIND[kind];
      if (b.y > 0.1) { bay(a, b, kind, kind === 2 ? [side > 0 ? 3 : 0, 1, side > 0 ? 3 : 0, 2][n % 4] : Math.floor(rng() * K.length * 0.999), side, s); land.take(a.x, a.z, 0.75); land.take((a.x + b.x) / 2, (a.z + b.z) / 2, 0.75); } s = s1; a = b; n++;
    }
    // and across, from the first post down to the water
    let p = at(START), d = fenceD(START, side); while (d > 0.4) { const q = onBank(START, Math.max(0.1, d - L), side, v3()); bay(p, q, 0, Math.floor(rng() * 2.99), side, START); p = q; d -= L; }
  }
  for (const [k, list] of lots) { const [kind, pick, side, bin] = k.split(':').map(Number), m = new THREE.InstancedMesh(KIND[kind][pick], mat, list.length); list.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.name = 'fence'; (side > 0 ? land.near : land.far).add(m); land.bins.push([m, bin * 80, bin * 80 + 80]); }
  // The weir: stakes driven into the bed, matting between them, and a gap where the water goes on.
  const B = new Build(), W = half(START) + 0.5, r = mulberry32(12); for (const s of [-1, 1]) { for (let x = 0.9; x < W; x += 0.52) B.use(r() < 0.5 ? '#8a7348' : '#9c8450').tube(v3(s * x, -1.2, 0), v3(s * x + (r() - 0.5) * 0.06, 0.62 + r() * 0.24, 0), 0.036, 0.03, 6); B.use('#b9a266', PART.weave).sheet((u, v) => v3(s * lerp(0.9, W, u), lerp(-0.6, 0.5, v), 0.045 * Math.sin(u * W * 6.04) + 0.03), 30, 1, 0.02, W / 1.2, 0.8); for (const z of [-0.06, 0.09]) stick(B.use('#a8944c'), [v3(s * 0.8, 0.5, z), v3(s * W * 0.5, 0.53, z), v3(s * (W + 0.2), 0.5, z)], 0.026, 6); }
  const weir = new THREE.Mesh(B.geo(), mat); weir.position.set(mid(START), 0, -START); weir.rotation.y = -heading(START); weir.name = 'weir'; land.far.add(weir); land.bins.push([weir, START - 2, START + 2]);
}
