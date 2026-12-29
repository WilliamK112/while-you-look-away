// The country the river runs through: its bends, its banks, and the mountains that stand in the mist.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RIVER } from './config.js';
import { painter } from './paint.js';
import { clamp, lerp, mulberry32, smooth } from './util.js';

const TAU = Math.PI * 2;
const bend = (s) => 16 * Math.sin(s * 0.0145 + 0.4) + 6 * Math.sin(s * 0.037 + 2);
const B0 = bend(0);
// The middle of the river, how wide it is on each side, and which way it runs (radians, clockwise).
export const mid = (s) => bend(s) - B0;
export const half = (s) => 11 + 2.5 * Math.sin(s * 0.043 + 1) + 110 * smooth((s - 392) / 90);
export const heading = (s) => Math.atan((mid(s + 0.5) - mid(s - 0.5)));

// How far back from the water the footpath runs.
// At the two bridges you can climb, it goes round the foot of the steps.
const round = (s, g) => Math.exp(-Math.pow((s - g) / 10, 2));
export const pathD = (s) => lerp(lerp(6.4 + 1.8 * Math.sin(s * 0.071) + 0.9 * Math.sin(s * 0.19 + 2), 13, round(s, 105)), 16.6, round(s, 325));
// How far back from the water you can go: a fence runs there, bending round behind the houses. Past
// the last bridge it comes down to the shore, and out on the lake the reeds stand in a wide half circle.
export const LAKE = { s: 428, r: 46 };
const FROM = -30, YARD = { '-1': [], 1: [] };
{ for (const side of [-1, 1]) for (let s = FROM; s <= LAKE.s + 2; s++) YARD[side].push(lerp(23.2 + 1.3 * Math.sin(s * 0.083 + side * 2) + 0.7 * Math.sin(s * 0.21 + side), LAKE.r - half(LAKE.s), smooth((s - 392) / (LAKE.s - 392)))); }
export const fenceD = (s, side) => { const L = YARD[side], k = clamp(s - FROM, 0, L.length - 1.001), i = Math.floor(k); return lerp(L[i], L[i + 1], k - i); };
// Something stands here that is part of the walk: the fence goes behind it. r: how much room it takes.
export function yard(x, z, r) { const s0 = -z, o = x - mid(s0), side = o < 0 ? -1 : 1, d = Math.abs(o) - half(s0) + r, L = YARD[side]; for (let i = Math.max(0, Math.floor(s0 - r * 3 - FROM)); i < Math.min(L.length, s0 + r * 3 - FROM); i++) { const u = Math.abs(i + FROM - s0) / (r * 3), w = u < 0.36 ? 1 : 1 - smooth((u - 0.36) / 0.64); if (d > L[i]) L[i] = lerp(L[i], d, w); } }
// Keeps somebody on this side of it.
export function inside(x, z, gap = 0.42) {
  const s = -z; if (s > LAKE.s) { const cx = mid(LAKE.s), dx = x - cx, dz = -z - LAKE.s, r = Math.hypot(dx, dz), R = LAKE.r - gap; return r > R ? [cx + (dx / r) * R, -(LAKE.s + (dz / r) * R)] : [x, z]; }
  const o = x - mid(s), side = o < 0 ? -1 : 1, lim = half(s) + fenceD(s, side) - gap - 0.15; return Math.abs(o) > lim ? [mid(s) + side * lim, z] : [x, z];
}
// Which way leads on from here (radians, clockwise from straight ahead): along the river, or along the footpath if you are
// on it; and where the river ends, out over the lake to the reeds.
export function way(x, s) {
  const o = x - mid(s), side = o < 0 ? -1 : 1, d = Math.abs(o) - half(s), lake = smooth((s - 388) / 14), on = (1 - smooth((Math.abs(d - pathD(s)) - 1.2) / 1.8)) * (1 - lake), wide = (q) => half(q) + pathD(q);
  const h = Math.atan(mid(s + 0.5) - mid(s - 0.5) + on * side * (wide(s + 0.5) - wide(s - 0.5))); return lake > 0 ? lerp(h, Math.atan((mid(LAKE.s) + 7 + 0.35 * o - x) / 52), lake) : h;
}
// A wall: [x, z, half its width, half its depth, turn, height]. Where you end up if you walk into it.
export function inWall([cx, cz, hw, hd, ry], x, z, gap = 0.42) {
  const c = Math.cos(ry), n = Math.sin(ry), dx = x - cx, dz = z - cz; let u = dx * c - dz * n, w = dx * n + dz * c; const a = hw + gap - Math.abs(u), b = hd + gap - Math.abs(w);
  if (a <= 0 || b <= 0) return null; if (a < b) u += Math.sign(u || 1) * a; else w += Math.sign(w || 1) * b;
  return [cx + u * c + w * n, cz - u * n + w * c];
}

// Value noise on a lattice, for the shape of the ground.
const lat = (() => { const r = mulberry32(5); return new Float32Array(4096).map(() => r()); })();
const h2 = (i, j) => lat[((i * 73 + j * 151) % 4096 + 4096) % 4096];
export function noise2(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), g = smooth(y - j);
  return lerp(lerp(h2(i, j), h2(i + 1, j), f), lerp(h2(i, j + 1), h2(i + 1, j + 1), f), g);
}
export const fbm2 = (x, y) => noise2(x, y) * 0.55 + noise2(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + noise2(x * 4.3 + 1, y * 4.3 + 9) * 0.16;

// Height of the bank, d metres back from the water's edge.
export function bankY(s, d, side) {
  if (d <= 0) return Math.max(-0.9, d * 0.3);
  const n = fbm2(s * 0.035 + side * 40, d * 0.05 + side * 9);
  return 0.55 * smooth(d / 3.5) + 1.7 * smooth((d - 3) / 26) + (n - 0.42) * 3.2 * clamp(d / 14) + 5 * smooth((d - 40) / 70) * n;
}
export function groundAt(x, z) { const s = -z, o = x - mid(s), side = o < 0 ? -1 : 1; return bankY(s, Math.abs(o) - half(s), side); }
// A place on the bank: side -1 left, 1 right; d metres back from the water.
export function onBank(s, d, side, out = new THREE.Vector3()) { return out.set(mid(s) + side * (half(s) + d), bankY(s, d, side), -s); }

function bankMesh(side) {
  const D = [-4, -1.6, -0.5, 0, 0.4, 0.9, 1.6, 2.6, 4, 6, 8.5, 12, 16, 21, 27, 34, 43, 54, 68, 86, 110, 140], step = 2.5, rows = Math.round((RIVER.to - RIVER.from) / step) + 1;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i < rows; i++) {
    const s = RIVER.from + i * step;
    for (const d of D) { const j = d > 0 ? d + (noise2(s * 0.31, d * 0.4 + side * 5) - 0.5) * Math.min(1.4, d * 0.5) : d; pos.push(mid(s) + side * (half(s) + j), bankY(s, j, side), -s); uv.push(s, j); }
  }
  const n = D.length;
  for (let i = 0; i < rows - 1; i++) for (let k = 0; k < n - 1; k++) {
    const a = i * n + k, b = a + 1, c = a + n, d = c + 1;
    if (side > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

// One limestone massif, like the ones along the Li River: a main summit and its shoulders, steep,
// split by crevices, scored by rain.
function peakGeometry(seed) {
  const rng = mulberry32(seed), S = 84, R = 34, pos = [], uv = [], idx = [], o = rng() * 90;
  const tops = [[0, 0, 1, 0.62 + rng() * 0.12]], N = 2 + Math.floor(rng() * 3), a0 = rng() * TAU;
  for (let i = 0; i < N; i++) { const a = a0 + (i / N) * TAU + rng() * 0.9, d = 0.42 + rng() * 0.3; tops.push([Math.cos(a) * d, Math.sin(a) * d, 0.36 + rng() * 0.42, 0.34 + rng() * 0.2]); }
  const pow = 1.5 + rng() * 0.7;
  // Height over the plan, one summit at a time; crevices run down between them.
  const height = (x, z) => {
    let h = -9;
    for (const [cx, cz, k, r] of tops) {
      const dx = x - cx, dz = z - cz, a = Math.atan2(dz, dx), n = noise2(Math.cos(a) * 1.9 + o + k * 9, Math.sin(a) * 1.9 + o), m = Math.abs(noise2(Math.cos(a) * 4.6 + o, Math.sin(a) * 4.6 + k * 7 + 30) * 2 - 1);
      const d = Math.hypot(dx, dz) / (r * (0.72 + 0.42 * n + 0.2 * m));
      // Past its foot each one goes on sloping, under the ground, so the rock meets the grass in a clean line.
      h = Math.max(h, d < 1 ? k * Math.pow(1 - Math.pow(d, pow), 0.92) * (1 + 0.08 * (n - 0.5)) : Math.max(-0.35, k * pow * (1 - d) * 0.8));
    }
    return h * (0.93 + 0.14 * noise2(x * 5 + o, z * 5 + o)) + 0.02 * noise2(x * 13 + o, z * 13);
  };
  for (let i = 0; i <= R; i++) {
    const q = Math.pow(i / R, 0.8);
    for (let j = 0; j <= S; j++) { const a = (j / S) * TAU, x = Math.cos(a) * q, z = Math.sin(a) * q; pos.push(x, height(x, z) - 0.03 * (i === R), z); uv.push(j / S, q); }
  }
  const n = S + 1;
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) { const a = i * n + j; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const M = g.attributes.normal;            // close the seam where the outline meets itself
  for (let i = 0; i <= R; i++) { const a = i * n, b = a + S, x = M.getX(a) + M.getX(b), y = M.getY(a) + M.getY(b), z = M.getZ(a) + M.getZ(b), l = Math.hypot(x, y, z) || 1; M.setXYZ(a, x / l, y / l, z / l); M.setXYZ(b, x / l, y / l, z / l); }
  return g;
}

export function createLand() {
  const root = new THREE.Group(), near = new THREE.Group(), far = new THREE.Group();   // near: the right bank, hidden when the scroll is painted from that side
  root.add(near, far);

  const ground = painter({
    pop: 0,
    frag: `
    float g = ageAt(vW.z), d = vUv.y; vec4 q = nz(vW.xz * 0.19), r = nz(vW.xz * 0.031);
    vec3 grass = pal(uGrass, g), sand = mix(pal(uLow, g), vec3(1.0, 0.97, 0.9), 0.15);
    col = mix(sand, grass, smoothstep(0.5, 3.4, d + (q.r - 0.5) * 3.0));
    col = mix(col, mix(grass, pal(uMid, g), 0.55), smoothstep(0.42, 0.75, r.r) * smoothstep(4.0, 12.0, d));
    col *= 0.86 + 0.26 * q.g;
    col = mix(col, uInk, 0.35 * smoothstep(0.35, 0.0, abs(d - 0.05)));        // the wet line at the water
    // a footpath along each bank, and terraced fields when the harvest comes
    float pc = mix(mix(6.4 + 1.8 * sin(vUv.x * 0.071) + 0.9 * sin(vUv.x * 0.19 + 2.0), 13.0, exp(-pow((vUv.x - 105.0) / 10.0, 2.0))), 16.6, exp(-pow((vUv.x - 325.0) / 10.0, 2.0))), pd = abs(d - pc) + (q.g - 0.5) * 0.7, path = smoothstep(1.15, 0.75, pd);
    col = mix(col, mix(vec3(0.86, 0.79, 0.66), vec3(0.62, 0.7, 0.88), uNight) * (0.86 + 0.3 * q.a), path * 0.85);
    float ter = smoothstep(1.55, 1.95, g) * smoothstep(2.6, 2.2, g) * smoothstep(9.0, 13.0, d), tl = abs(fract(vW.y * 2.3 + r.g * 0.6) - 0.5);
    col = mix(col, mix(vec3(0.93, 0.72, 0.27), vec3(0.72, 0.62, 0.28), step(0.5, fract(vW.y * 1.15 + r.g * 0.3))), ter * 0.8);
    // short strokes of the brush, thicker where the grass is long
    vec4 b = nz(vec2(vW.x * 0.9 + vW.y, vW.z * 0.9) * 0.55);
    float dist = length(vW - uEye);
    line = smoothstep(0.66, 0.86, b.b) * 0.5 * smoothstep(1.0, 5.0, d) * smoothstep(60.0, 12.0, dist) * (1.0 - path);
    line = max(line, max(ter * smoothstep(0.4, 0.48, tl) * 0.6, smoothstep(0.2, 0.0, abs(pd - 1.1)) * 0.35 * smoothstep(50.0, 15.0, dist)));
    line = max(line, smoothstep(0.22, 0.0, abs(d - 0.12 - (q.r - 0.5) * 0.5)) * 0.55);`,
  });
  for (const side of [-1, 1]) { const m = new THREE.Mesh(bankMesh(side), ground); m.name = 'bank'; (side > 0 ? near : far).add(m); m.frustumCulled = false; }

  const rock = painter({
    pop: 2, popF: 40, popB: 46,
    vhead: 'varying float vT;', fhead: 'varying float vT;', vert: 'vT = position.y;',
    frag: `
    float g = ageAt(vW.z), h = vT; float ph = floor(vC.r * 97.0) * 0.37;
    vec2 sd = vec2(dot(vW.xz, normalize(vec2(-N.z, N.x) + 1e-4)), vW.y);          // along the slope, and up it
    vec4 s1 = nz(vec2(vUv.x * 7.0 + ph, vUv.y * 0.55 + ph)), s2 = nz(vW.xz * 0.016 + vW.y * vec2(0.011, 0.007) + ph), s3 = nz(vec2(sd.x * 0.05 + ph, sd.y * 0.012));
    float hh = h + (s2.r - 0.5) * 0.3;
    vec3 top = pal(uHi, g), md = pal(uMid, g), lo = pal(uLow, g);
    col = mix(lo, md, smoothstep(0.0, 0.3, hh)); col = mix(col, top, smoothstep(0.3, 0.72, hh));
    float cr = s1.a * 0.55 + s3.a * 0.45;                                        // rain-scored rock
    col *= 0.7 + 0.58 * cr;
    col = mix(col, md * 1.15, smoothstep(0.55, 0.75, s2.g) * 0.55 * (1.0 - uNight));
    float rim = 1.0 - abs(dot(N, V));
    line = smoothstep(0.78, 0.99, rim + (cr - 0.5) * 0.35) * 0.9;
    line = max(line, smoothstep(0.6, 0.8, cr) * 0.5 * smoothstep(0.05, 0.4, h));
    line = max(line, smoothstep(0.7, 0.8, s2.b) * 0.5 * smoothstep(0.62, 0.72, s2.g));   // dots of moss
    // scree and grass at the foot
    float gy = smoothstep(9.0, 2.2, vW.y + (s2.r - 0.5) * 9.0 + (cr - 0.5) * 4.0); col = mix(col, pal(uGrass, g) * (0.82 + 0.3 * tx.g), gy * 0.92); line *= 1.0 - 0.75 * gy;
    lit = 0.9;`,
  });
  const shapes = Array.from({ length: 6 }, (_, i) => peakGeometry(31 + i * 17)), spots = { '-1': shapes.map(() => []), 1: shapes.map(() => []) }, rng = mulberry32(77);
  const put = (side, s, d, r, h) => { if (side > 0 && Math.abs(s - 272) < r + 12) d = Math.max(d, 44 + r); return spots[side][Math.floor(rng() * shapes.length)].push([mid(s) + side * (half(Math.min(s, 392)) + d), -1.5 - r * 0.04, -s, r, h, rng() * TAU, rng()]); };
  for (const side of [-1, 1]) {
    for (let s = -150; s < 760; s += 12 + rng() * 9) {
      const city = s > 128 && s < 226, lake = s > 408;
      if (!city && !lake && rng() < 0.72) { const r = 13 + rng() * 12; put(side, s, 32 + r * 0.8 + rng() * 16, r, r * (0.95 + rng() * 0.85)); }
      if (!city && (!lake || s < 470) && rng() < 0.85) { const r = 26 + rng() * 22; put(side, s, 80 + r * 0.7 + rng() * 40, r, r * (1.05 + rng() * 1.0)); }
      if (rng() < 0.6) { const r = 44 + rng() * 36; put(side, s, (lake ? 230 : 160) + rng() * 110, r, r * (1.15 + rng() * 1.0)); }
    }
  }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  for (const side of [-1, 1]) shapes.forEach((geo, i) => {
    const list = spots[side][i], m = new THREE.InstancedMesh(geo, rock, list.length);
    list.forEach(([x, y, z, r, h, a, v], k) => { m.setMatrixAt(k, M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, a), K.set(r, h, r))); m.setColorAt(k, c.setRGB(v, 1, 1)); });
    m.frustumCulled = false; m.name = 'peaks'; (side > 0 ? near : far).add(m);
  });
  // Bunches of things, each with its stretch of river, so nothing is drawn that can't be seen.
  const bins = [];
  function show(from, to) { for (const [m, a, b] of bins) m.visible = b > from && a < to; }
  // Things you can't walk through: [x, z, radius].
  const solids = [], walls = [];
  const peaks = [-1, 1].flatMap((side) => spots[side].flat()).map(([x, , z, r]) => [x, z, r]);
  return { root, near, far, bins, show, solids, walls, inside, fenceD, peaks };
}

export { mergeGeometries };
