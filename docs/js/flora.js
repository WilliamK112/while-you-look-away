// Everything that grows: trees for each season, reeds, lotus, and the rows of small trees at the
// foot of the mountains. Leaves are clusters painted once with a brush and pressed on many times.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { REED, plumeSheet, reedGeometry } from './reed.js';
import { painter, U } from './paint.js';
import { LAKE, mid, half, bankY, fenceD, onBank, pathD, inWall } from './land.js';
import { hides } from './places.js';
import { canvasTex } from './brush.js';
import { Build, tube, v3, UP } from './shape.js';
import { clamp, lerp, mulberry32, smooth } from './util.js';

const TAU = Math.PI * 2, CELL = 256, COLS = 4;
export const LEAF = { blossom: 0, broad: 1, maple: 2, willow: 3, bamboo: 4, pine: 5, small: 6, snow: 7 };

// ---- the brushwork: one sheet of eight leaf clusters ----
function leafSheet() {
  const { ctx, tex } = canvasTex(CELL * COLS, CELL * 2, { mips: true }), rng = mulberry32(3), r = (a, b) => a + (b - a) * rng();
  const grey = (v, a = 1) => `rgba(${v},${v},${v},${a})`;
  const cell = (i, fn) => { ctx.save(); ctx.beginPath(); ctx.rect((i % COLS) * CELL, Math.floor(i / COLS) * CELL, CELL, CELL); ctx.clip(); ctx.translate((i % COLS) * CELL + CELL / 2, Math.floor(i / COLS) * CELL + CELL / 2); fn(); ctx.restore(); };
  const spot = (R) => { const a = rng() * TAU, d = Math.sqrt(rng()) * R; return [Math.cos(a) * d, Math.sin(a) * d]; };
  const stroke = (x, y, a, len, w, v) => {            // one press of a wet brush: thin, wide, thin
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = grey(v); ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(len * 0.35, -w, len, 0); ctx.quadraticCurveTo(len * 0.35, w, 0, 0); ctx.fill(); ctx.restore();
  };
  cell(LEAF.blossom, () => { for (let i = 0; i < 34; i++) { const [x, y] = spot(100), s = r(9, 17), a0 = rng() * TAU, v = r(205, 255); for (let k = 0; k < 5; k++) { const a = a0 + (k / 5) * TAU; ctx.fillStyle = grey(Math.round(v - (k % 2) * 10)); ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, s * 0.62, s * 0.46, a, 0, TAU); ctx.fill(); } ctx.fillStyle = grey(150); ctx.beginPath(); ctx.arc(x, y, s * 0.2, 0, TAU); ctx.fill(); } });
  cell(LEAF.broad, () => { for (let i = 0; i < 74; i++) { const [x, y] = spot(88); stroke(x, y, rng() * TAU, r(26, 46), r(8, 14), Math.round(r(165, 255))); } });
  cell(LEAF.maple, () => { for (let i = 0; i < 26; i++) { const [x, y] = spot(92), a0 = rng() * TAU, s = r(18, 30), v = Math.round(r(170, 255)); for (let k = -2; k <= 2; k++) stroke(x, y, a0 + k * 0.62, s * (1.25 - Math.abs(k) * 0.24), s * 0.3, v); } });
  cell(LEAF.willow, () => {                           // a fountain of strands from one twig
    const L = (a, b, c, d, t) => a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3;
    for (let k = 0; k < 9; k++) {
      const x1 = lerp(-98, 98, k / 8) + r(-9, 9), y1 = -128 + 250 * r(0.55, 1), P = (t) => [L(0, x1 * 0.5, x1, x1 + r(-1, 1), t), L(-120, -128, -86, y1, t)];
      ctx.strokeStyle = grey(140); ctx.lineWidth = 1.8; ctx.beginPath(); for (let t = 0; t <= 1; t += 0.05) ctx.lineTo(...P(t)); ctx.stroke();
      for (let i = 0; i < 34; i++) { const t = 0.12 + (i / 34) * 0.88, [x, y] = P(t); stroke(x, y, Math.PI / 2 + (i % 2 ? 1 : -1) * r(0.2, 0.62), r(17, 27), 3.6, Math.round(r(175, 255))); }
    }
  });
  cell(LEAF.bamboo, () => { for (let i = 0; i < 17; i++) { const [x, y] = spot(74); for (let k = -1; k <= 1; k++) stroke(x, y, Math.PI / 2 + k * 0.5 + r(-0.18, 0.18), r(44, 74), r(5, 8), Math.round(r(160, 250))); } });
  cell(LEAF.pine, () => { for (let i = 0; i < 15; i++) { const [x, y] = spot(82), n = 17, R = r(30, 44); for (let k = 0; k < n; k++) { const a = -Math.PI * (k / (n - 1)) + r(-0.05, 0.05); ctx.strokeStyle = grey(Math.round(r(140, 245))); ctx.lineWidth = 2.3; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R * 0.8); ctx.stroke(); } } });
  cell(LEAF.small, () => { for (let i = 0; i < 60; i++) { const [x, y] = spot(96); ctx.fillStyle = grey(Math.round(r(170, 255))); ctx.beginPath(); ctx.ellipse(x, y, r(6, 11), r(5, 8), rng() * TAU, 0, TAU); ctx.fill(); } });
  cell(LEAF.snow, () => { for (let i = 0; i < 30; i++) { const [x, y] = spot(80); ctx.fillStyle = grey(Math.round(r(225, 255))); ctx.beginPath(); ctx.ellipse(x, y, r(14, 30), r(6, 11), r(-0.25, 0.25), 0, TAU); ctx.fill(); } });
  tex.anisotropy = 4; tex.needsUpdate = true;
  return tex;
}

// ---- how a tree grows ----
function card(B, c, size, kind, normal, tint, sway, rng, { flat = false, tall = 1 } = {}) {
  const x = v3(), y = v3();
  if (tall !== 1) { const a = rng() * TAU; x.set(Math.cos(a), 0, Math.sin(a)); y.set(0, 1, 0); }
  else { const n = v3(rng() - 0.5, flat ? 1.6 : (rng() - 0.5) * 0.9, rng() - 0.5).normalize(); x.crossVectors(n, Math.abs(n.y) > 0.9 ? v3(1, 0, 0) : UP).normalize(); y.crossVectors(x, n).multiplyScalar(-1); const a = flat ? 0 : (rng() - 0.5) * 1.6, ca = Math.cos(a), sa = Math.sin(a), nx = v3().addScaledVector(x, ca).addScaledVector(y, sa); y.multiplyScalar(ca).addScaledVector(x, -sa); x.copy(nx); }
  const h = size * tall, U0 = (kind % COLS) / COLS, V1 = 1 - Math.floor(kind / COLS) / 2, e = 0.006, q = [];
  for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const p = v3().copy(c).addScaledVector(x, (i - 0.5) * size).addScaledVector(y, tall !== 1 ? (j - 1) * h : (j - 0.5) * h);
    q.push(B.vert(p, normal, U0 + (i ? 1 / COLS - e : e), V1 - 0.5 + (j ? 0.5 - e : e), tint, sway * (tall !== 1 ? (j ? 0.4 : 2.2) : 1)));
  }
  B.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
}
// o: h height, r trunk radius, levels, kids, angle, shrink, gnarl, up, leaf, size, per, spread
export function tree(seed, o) {
  const rng = mulberry32(seed), wood = new Build(), leaf = new Build(), ends = [];
  const g = o.gnarl ?? 0.3;
  // where it comes out of the ground it is wider, and five roots hold on to the slope
  function roots(p, d, r, thin) {
    const k = r * 4, P = (t) => p.clone().addScaledVector(d, t), T = [[-2, 1.95], [-0.4, 1.66], [0.45, 1.36], [1.2, 1.17], [2.3, 1.06], [3.6, 1.0]].map(([t, w]) => [t * r, w * (r - thin * Math.max(0, t * r))]); for (let i = 0; i < T.length - 1; i++) tube(wood, P(T[i][0]), P(T[i + 1][0]), T[i][1], T[i + 1][1], 0, 0, 10);
    for (let i = 0; i < 5; i++) { const a = seed * 1.7 + (i / 5) * TAU + 0.5 * Math.sin(seed + i * 2.3), far = r * (2.9 + Math.sin(seed * 3 + i * 5) * 0.8), at = (q, y) => P(Math.max(0, y + 0.1) / Math.max(0.5, d.y)).add(v3(Math.cos(a) * q, Math.min(0, y + 0.1), Math.sin(a) * q)); wood.sweep([at(r * 0.55, 0.5 * k), at(r * 1.3, 0.1), at(far, -0.1), at(far * 1.35, -0.42)], [r * 0.4, r * 0.46, r * 0.3, r * 0.1], 7, { sub: 2 }); }
  }
  function grow(p, d, len, r, level) {
    const parts = level === 0 ? 4 : 3, a = p.clone(), dir = d.clone(); let r0 = r;
    for (let i = 0; i < parts; i++) {
      dir.add(v3(rng() - 0.5, (rng() - 0.5) * 0.6, rng() - 0.5).multiplyScalar(g)).addScaledVector(UP, (o.up ?? 0.12) * (level ? 1 : 0.6)).normalize();
      const b = a.clone().addScaledVector(dir, len / parts), r1 = r * lerp(1, level === 0 ? 0.62 : 0.4, (i + 1) / parts), h = o.h;
      if (level === 0 && i === 0) roots(a, dir, r0, (r0 - r1) / (len / parts));
      tube(wood, a.clone().addScaledVector(dir, -r0 * 0.75), b, r0, r1, Math.pow(clamp(a.y / h), 1.6), Math.pow(clamp(b.y / h), 1.6), level === 0 ? 8 : 5);
      a.copy(b); r0 = r1;
      if (level > 0 && level >= o.levels - 1 && i < parts - 1) ends.push([a.clone(), 0.6]);
    }
    if (level >= o.levels) { ends.push([a.clone(), 1]); return; }
    const kids = o.kids[0] + Math.floor(rng() * (o.kids[1] - o.kids[0] + 1)), a0 = rng() * TAU;
    for (let k = 0; k < kids; k++) {
      const az = a0 + (k / kids) * TAU + (rng() - 0.5) * 0.7, tilt = lerp(o.angle[0], o.angle[1], rng()), x = v3().crossVectors(dir, Math.abs(dir.y) > 0.95 ? v3(1, 0, 0) : UP).normalize(), y = v3().crossVectors(dir, x);
      const nd = dir.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(x, Math.sin(tilt) * Math.cos(az)).addScaledVector(y, Math.sin(tilt) * Math.sin(az)).normalize();
      grow(a, nd, len * (o.shrink ?? 0.68) * (0.8 + rng() * 0.4), r0 * 0.78, level + 1);
    }
  }
  const up = v3((rng() - 0.5) * (o.lean ?? 0.4), 1, (rng() - 0.5) * (o.lean ?? 0.4)).normalize(), foot = v3(0, -0.15, 0);
  grow(foot, up, o.h * (o.trunk ?? 0.42), o.r, 0);
  const c0 = v3(); ends.forEach(([p]) => c0.add(p)); c0.multiplyScalar(1 / Math.max(1, ends.length)); c0.y -= o.h * 0.12;
  for (const [p, k] of ends) for (let i = 0; i < Math.round((o.per ?? 5) * k); i++) {
    const s = o.spread ?? 0.6, q = p.clone().add(v3((rng() - 0.5) * 2 * s, (rng() - 0.5) * (o.flat ? 0.35 : 1.5) * s, (rng() - 0.5) * 2 * s)), n = v3().subVectors(q, c0).normalize(), t = lerp(o.tint?.[0] ?? 0.78, o.tint?.[1] ?? 1.12, rng());
    card(leaf, q, (o.size ?? 1) * lerp(o.tall ? 0.45 : 0.7, 1.25, rng()), o.leaf, n, [t, t * lerp(0.95, 1.03, rng()), t * lerp(0.94, 1.02, rng())], Math.pow(clamp(q.y / o.h), 1.4), rng, { flat: o.flat, tall: o.tall ?? 1 });
  }
  return { wood: wood.geo(), leaf: leaf.p.length ? leaf.geo() : null };
}
function bamboo(seed) {
  const rng = mulberry32(seed), wood = new Build(), leaf = new Build();
  for (let k = 0; k < 9; k++) {
    const a = rng() * TAU, d = Math.sqrt(rng()) * 1.1, h = 4.6 + rng() * 3.4, bend = v3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.5 + rng() * 0.9); let p = v3(Math.cos(a) * d, -0.1, Math.sin(a) * d);
    for (let i = 0; i < 9; i++) { const t = (i + 1) / 9, q = v3(Math.cos(a) * d, h * t, Math.sin(a) * d).addScaledVector(bend, t * t); tube(wood, p, q, 0.042 * (1 - t * 0.55), 0.04 * (1 - t * 0.6), Math.pow(t - 1 / 9, 1.7), Math.pow(t, 1.7), 5); p = q; if (t > 0.35) for (let j = 0; j < 3; j++) { const c = q.clone().add(v3((rng() - 0.5) * 1.1, (rng() - 0.6) * 0.5, (rng() - 0.5) * 1.1)), s = lerp(0.72, 1.1, rng()); card(leaf, c, 0.85 + rng() * 0.45, LEAF.bamboo, v3(c.x, 1.2, c.z).normalize(), [s, s, s * 0.95], Math.pow(t, 1.3) * 1.3, rng); } }
  }
  return { wood: wood.geo(), leaf: leaf.geo() };
}

const SWAY = 'attribute float sway; uniform float uWind;';
const WIND = `
  #ifdef USE_INSTANCING
  vec3 ro = vec3(instanceMatrix[3].xyz);
  #else
  vec3 ro = modelMatrix[3].xyz;
  #endif`;
const windWorld = 'float wt = uTime * 1.1 + ro.x * 0.31 + ro.z * 0.23; w.x += sway * uWind * (sin(wt) * 0.10 + sin(wt * 2.7 + p.y) * 0.035); w.z += sway * uWind * (cos(wt * 0.8) * 0.07 + sin(wt * 3.1 + p.x * 2.0) * 0.03);';

export function createFlora(land) {
  const wind = { value: 1 }, sheet = leafSheet(), uni = { uWind: wind, uLeafs: { value: sheet } };
  const bark = (colour) => painter({
    vhead: SWAY, vert: WIND, world: windWorld, uniforms: { ...uni, uBark: { value: new THREE.Color(colour) } }, fhead: 'uniform vec3 uBark;',
    frag: `float g = ageAt(vW.z); vec4 b = nz(vec2(vUv.x * 2.0, vW.y * 0.35)); col = uBark * (0.75 + 0.6 * b.a); col = mix(col, vec3(0.93, 0.96, 1.0), smoothstep(2.4, 2.9, g) * smoothstep(0.35, 0.75, N.y + (b.r - 0.5) * 0.5)); line = smoothstep(0.55, 0.9, 1.0 - abs(dot(N, V))) * 0.75; line = max(line, smoothstep(0.62, 0.8, b.a) * 0.4);`,
  });
  // tint: a fixed colour, or null for the colour of the season where the tree stands
  const foliage = (tint, dens = -1) => painter({
    side: THREE.DoubleSide, alphaToCoverage: true, vhead: SWAY, vert: WIND, world: windWorld, uniforms: { ...uni, uTint: { value: new THREE.Color(tint || '#fff') } }, fhead: 'uniform sampler2D uLeafs; uniform vec3 uTint;',
    frag: `vec4 t = texture(uLeafs, vUv); float cov = clamp((t.a - 0.42) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0); if (cov < 0.05) discard;
    N = normalize(vN); col = vC * t.rgb * ${tint ? 'uTint' : 'pal(uLeaf, ageAt(vW.z))'}; lit = 0.62; ${dens >= 0 ? `dens = ${dens.toFixed(2)} * (1.35 - lum(t.rgb));` : ''}`,
    end: 'gl_FragColor.a = cov;',
  });
  const root = new THREE.Group(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = v3(), K = v3(), c = new THREE.Color(), rng = mulberry32(2024);
  const add = (geo, mat, list, name) => {              // list: [x, y, z, turn, scale, tint?]
    if (!geo || !list.length) return;
    // In stretches along the river, so what is behind you or far ahead isn't drawn.
    const bins = new Map();
    for (const it of list) { const k = `${Math.floor(-it[2] / 70)}:${it[0] - mid(-it[2]) > 0 ? 1 : -1}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(it); }
    for (const [k, items] of bins) {
      const m = new THREE.InstancedMesh(geo, mat, items.length); m.name = name;
      items.forEach(([x, y, z, a, s, t], i) => { m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromAxisAngle(UP, a), Array.isArray(s) ? K.set(...s) : K.setScalar(s))); const f = t ?? lerp(0.9, 1.08, rng()); m.setColorAt(i, typeof f === 'number' ? c.setRGB(f, f, f) : c.set(f)); });
      m.computeBoundingSphere(); m.boundingSphere.radius += 9; (k.endsWith(':1') ? land.near : land.far).add(m); land.bins.push([m, +k.split(':')[0] * 70, +k.split(':')[0] * 70 + 70]);
    }
  };
  // Nothing is planted on the footpath, in a wall, or on the steps of a bridge.
  const room = (s, d, side, big = 0.7) => {
    const f = hides(s, d, side); if (f) d = f[1] + 3.4 + 2.5 * Math.abs(Math.sin(s));
    // The way to the pagoda stays open, and so does the view of its bell.
    if (big > 0.5 && side > 0 && Math.abs(s - 270) < 13 && d > 1) s = 270 + (s < 270 ? -1 : 1) * (13 + 4 * Math.abs(Math.sin(s * 7)));
    const near = d - pathD(s), off = big > 1 ? 2.2 : 1.25; if (Math.abs(near) < off) d = pathD(s) + (near < 0 && pathD(s) > off + 2.1 ? -off - 0.05 : off + 0.35);
    for (const [g, r, far] of big > 0.5 ? [[105, 7.6, 15], [325, 8.4, 19]] : [[105, 4.2, 14], [325, 4.6, 18]]) if (Math.abs(s - g) < r && d < far) s = g + (s < g ? -r : r);
    const p = onBank(s, d, side, v3());
    for (let i = 0; i < 3; i++) for (const w of land.walls) { const q = inWall(w, p.x, p.z, 0.9); if (q) onBank(-q[1], Math.abs(q[0] - mid(-q[1])) - half(-q[1]), side, p); }
    // Taken already? Then a little further along.
    for (let k = 1; k < 24 && (!land.free(p.x, p.z, big) || Math.abs(d - pathD(s)) < off || land.walls.some((w) => inWall(w, p.x, p.z, 0.9))); k++) { s += (k % 2 ? 1 : -1) * k * 0.9; if (k % 4 === 0) d = Math.min(d + 1.1, Math.max(d, fenceD(s, side) - 1.6)); onBank(s, d, side, p); }
    return p;
  };
  const row = (n, s0, s1, d0, d1, sc0, sc1, big = 0.7) => Array.from({ length: n }, (_, i) => { const side = rng() < 0.5 ? -1 : 1, s = s0 + ((i + rng() * 0.8) / n) * (s1 - s0), d = d0 + (d1 - d0) * Math.pow(rng(), 1.3), p = d < fenceD(s, side) - 1.4 ? room(s, d, side, big) : room(Math.min(s, 402), Math.min(d, 9), side, big); return [p.x, p.y, p.z, rng() * TAU, lerp(sc0, sc1, rng())]; });
  // A crown needs room as well: clear of roofs and flags, out of the way of a door, and not grown into the next tree.
  // It turns first, then it moves a little; and where there is no room at all, no tree.
  const crowns = [], gapTo = ([x, z, w, d, a], X, Z) => { const c = Math.cos(a), n = Math.sin(a), p = (X - x) * c - (Z - z) * n, q = (X - x) * n + (Z - z) * c; return Math.hypot(Math.max(Math.abs(p) - w, 0), Math.max(Math.abs(q) - d, 0)); };
  const crownOf = (g) => { const p = g.attributes.position, n = p.count; let x = 0, z = 0; for (let i = 0; i < n; i++) { x += p.getX(i) / n; z += p.getZ(i) / n; } return [x, z, Array.from({ length: n }, (_, i) => Math.hypot(p.getX(i) - x, p.getZ(i) - z)).sort((a, b) => a - b)[Math.floor(n * 0.88)]]; };
  const settle = (it, [cx, cz, cr], name) => {
    const [x0, , z0, a0, k, fixed] = it, R = cr * k, s0 = -z0, side = x0 > mid(s0) ? 1 : -1, d0 = Math.abs(x0 - mid(s0)) - half(s0), out = d0 > fenceD(s0, side) - 0.5, p = v3();
    for (let i = 0; i < 8 + 18 * 6; i++) {
      const ring = i < 8 ? 0 : 1 + Math.floor((i - 8) / 18), dir = Math.floor((i - 8) / 3) * TAU / 6 + ring * 0.5, a = a0 + (ring ? (i % 3) * TAU / 3 : i * TAU / 8), s = ring ? s0 + Math.cos(dir) * ring * 2.1 : s0, d = ring ? d0 + Math.sin(dir) * ring * 1.3 : d0; onBank(s, d, side, p);
      if (ring && (out ? d < fenceD(s, side) + 1.5 : d < 0.7 || d > fenceD(s, side) - 1.4 || Math.abs(d - pathD(s)) < 1.3 || s > 414 || hides(s, d, side))) continue;
      if (ring && (!land.free(p.x, p.z, 0.5 * k) || land.walls.some((w) => inWall(w, p.x, p.z, 0.9)))) continue;
      const c = Math.cos(a), n = Math.sin(a), X = p.x + (cx * c + cz * n) * k, Z = p.z + (cz * c - cx * n) * k;
      if (!fixed && (land.roofs.some((r) => gapTo(r, X, Z) < R * 0.9) || crowns.some(([x, z, r, of]) => Math.hypot(x - X, z - Z) < (R + r) * (of === name ? 0.56 : 0.8)) || (out && land.peaks.some(([x, z, r]) => Math.hypot(x - p.x, z - p.z) < r * 0.92)))) continue;
      crowns.push([X, Z, R, name]); return [p.x, p.y, p.z, a, k];
    }
    rng(); rng(); return null;
  };
  const plant = (shapes, wood, leaf, list, name) => { const C = shapes.map((t) => crownOf(t.leaf)); list = list.map((it, i) => { const q = settle(it, C[i % shapes.length], name); return q && [q, i % shapes.length]; }).filter(Boolean); const per = shapes.map(() => []); for (const [it, i] of list) per[i].push(it); list = list.map((q) => q[0]); for (const it of list) land.take(it[0], it[2], (name === 'bamboo' ? 1.1 : 0.5) * it[4]), land.solids.push([it[0], it[2], (name === 'bamboo' ? 0.9 : 0.34) * it[4]]); shapes.forEach((t, i) => { add(t.wood, wood, per[i], name); add(t.leaf, leaf, per[i], name); }); };

  const dark = bark('#4a3a36'), grey = bark('#6b6259'), green = bark('#6f9a5b');
  const blossom = [5, 12].map((s) => tree(s, { h: 5.4, r: 0.2, levels: 3, kids: [2, 3], angle: [0.45, 1.0], gnarl: 0.55, up: 0.1, leaf: LEAF.blossom, size: 1.25, per: 6, spread: 0.7, lean: 0.8 }));
  const willow = [8, 21].map((s) => tree(s, { h: 7, r: 0.26, levels: 2, kids: [4, 5], angle: [0.5, 1.0], shrink: 0.62, gnarl: 0.4, up: 0.22, leaf: LEAF.willow, size: 2.1, per: 3, spread: 0.7, tall: 1.9 }));
  const broad = [15, 33].map((s) => tree(s, { h: 7.5, r: 0.28, levels: 3, kids: [3, 3], angle: [0.4, 0.95], gnarl: 0.4, leaf: LEAF.broad, size: 1.8, per: 6, spread: 0.95 }));
  const maple = [41, 52].map((s) => tree(s, { h: 6.4, r: 0.21, levels: 3, kids: [3, 3], angle: [0.45, 1.0], gnarl: 0.45, leaf: LEAF.maple, size: 1.4, per: 6, spread: 0.8, tint: [0.7, 1.2] }));
  const pine = [61, 74].map((s) => tree(s, { h: 8.5, r: 0.25, trunk: 0.62, levels: 2, kids: [4, 5], angle: [1.0, 1.5], shrink: 0.45, gnarl: 0.42, up: 0.02, leaf: LEAF.pine, size: 1.5, per: 8, spread: 0.75, flat: true, lean: 0.7 }));
  const bare = [83, 91].map((s) => tree(s, { h: 6, r: 0.2, levels: 4, kids: [2, 3], angle: [0.4, 0.9], shrink: 0.7, gnarl: 0.6, leaf: LEAF.snow, size: 0.5, per: 0.7, spread: 0.12, lean: 0.7 }));
  const plum = [101, 113].map((s) => tree(s, { h: 4.6, r: 0.18, levels: 4, kids: [2, 3], angle: [0.45, 1.0], shrink: 0.7, gnarl: 0.7, leaf: LEAF.blossom, size: 0.42, per: 1.6, spread: 0.18, lean: 1.0 }));
  const cane = [3, 9].map(bamboo);

  plant(blossom, dark, foliage(null), row(26, -40, 98, 1.2, 15, 0.8, 1.35), 'blossom');
  plant(willow, grey, foliage('#9cc46a'), [...row(13, -30, 100, 0.8, 5, 0.85, 1.25), ...row(5, 112, 200, 0.8, 4, 0.9, 1.2)], 'willow');
  plant(broad, grey, foliage(null), row(16, 108, 208, 3, 20, 0.8, 1.35), 'broad');
  plant(cane, green, foliage('#6fae5e'), [...row(13, 112, 212, 1.5, 9, 0.8, 1.2, 1.3), ...row(5, 30, 96, 5, 12, 0.8, 1.1, 1.3)], 'bamboo');
  plant(maple, dark, foliage(null), row(28, 218, 322, 1.2, 16, 0.8, 1.35), 'maple');
  plant(broad, dark, foliage('#f2b632'), row(9, 222, 320, 3, 13, 0.7, 1.05), 'ginkgo');
  plant(pine, dark, foliage('#2f6a57'), [...row(6, 40, 104, 8, 20, 0.7, 1.1), ...row(8, 222, 322, 6, 20, 0.8, 1.2)], 'pine');
  plant(pine, dark, foliage('#5d7fa6'), row(12, 328, 410, 3, 18, 0.8, 1.25), 'pine');
  plant(bare, dark, foliage('#f4f8ff'), row(12, 326, 412, 1.5, 12, 0.8, 1.3), 'bare');
  // Bamboo behind the fence, so that you look into green and not at the foot of a hill.
  const behind = (n, s0, s1) => Array.from({ length: n }, (_, i) => { const side = i % 2 ? 1 : -1, s = s0 + ((i + rng() * 0.9) / n) * (s1 - s0), p = onBank(s, fenceD(s, side) + 1.9 + rng() * 2.6, side, v3()); return [p.x, p.y, p.z, rng() * TAU, 0.8 + rng() * 0.5]; });
  plant(cane, green, foliage('#6fae5e'), behind(34, -24, 212), 'bamboo'); plant(cane, green, foliage('#a9b25a'), behind(12, 218, 322), 'bamboo');
  const q = onBank(362, 1.6, -1, v3()); plant(plum, dark, foliage('#e23c55'), [...row(12, 326, 414, 1.0, 9, 0.8, 1.3), [q.x, q.y, q.z, 0.6, 1.25, true]], 'plum');

  // Rows of small trees far back, one touch of the brush each.
  const dab = new THREE.BufferGeometry(); { const B = new Build(), r2 = mulberry32(9); for (let i = 0; i < 17; i++) { const a = r2() * TAU, d = Math.sqrt(r2()) * 0.95, y = 1.25 + r2() * 1.35 * (1 - d * 0.45), t = 0.72 + 0.2 * (y - 1.2) + r2() * 0.16, c = v3(Math.cos(a) * d, y, Math.sin(a) * d); card(B, c, 0.95 + r2() * 0.45, LEAF.broad, v3(c.x, (y - 1.5) * 0.9, c.z).normalize(), [t, t, t * 0.94], 0.4, r2); } dab.copy(B.geo()); }
  const wood = new Build(); tube(wood, v3(0, -0.4, 0), v3(0.07, 0.95, 0.03), 0.085, 0.06, 0, 0.2, 5); for (const [x, y, z] of [[0.45, 1.9, 0.1], [-0.38, 1.8, 0.28], [0.0, 2.1, -0.4]]) tube(wood, v3(0.06, 0.85, 0.03), v3(x, y, z), 0.05, 0.02, 0.15, 0.35, 4);
  const rowFar = Array.from({ length: 620 }, () => { const side = rng() < 0.5 ? -1 : 1, s = -80 + rng() * 500, d = fenceD(s, side) + 1.7 + Math.pow(rng(), 1.7) * 30, p = room(s, Math.max(s > 400 ? 14 : 0, d), side, 0.3); return [p.x, p.y, p.z, rng() * TAU, 0.8 + rng() * 1.5]; });
  const farLeaf = painter({
    side: THREE.DoubleSide, alphaToCoverage: true, vhead: SWAY, vert: WIND + '\n  vK = fract(sin(dot(floor(ro.xz * 3.0), vec2(12.9898, 78.233))) * 43758.5453);', world: windWorld, uniforms: uni, fhead: 'uniform sampler2D uLeafs;',
    frag: `vec4 t = texture(uLeafs, vUv); float cov = clamp((t.a - 0.42) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0); if (cov < 0.05) discard; N = normalize(vN); float g = ageAt(vW.z); vec3 sp = mix(mix(vec3(0.53, 0.74, 0.42), vec3(0.72, 0.84, 0.46), fract(vK * 7.0)), vec3(0.98, 0.7, 0.76), step(0.6, vK)); col = vC * t.rgb * mix(sp, mix(pal(uLeaf, g), pal(uHi, g), 0.22), smoothstep(0.15, 0.85, g)); lit = 0.75;`, end: 'gl_FragColor.a = cov;',
  });
  add(dab, farLeaf, rowFar, 'fartrees'); add(wood.geo(), dark, rowFar, 'fartrees');

  // Reeds and long grass at the water's edge.
  const tuft = (() => {
    const B = new Build(), r2 = mulberry32(6);
    for (let k = 0; k < 11; k++) {
      const a = r2() * TAU, d = r2() * 0.22, h = 0.5 + r2() * 0.75, out = v3(Math.cos(a), 0, Math.sin(a)), side = v3(-Math.sin(a), 0, Math.cos(a)), w = 0.014 + r2() * 0.012, t = 0.75 + r2() * 0.4, base = B.p.length / 3;
      for (let i = 0; i <= 4; i++) { const u = i / 4, p = out.clone().multiplyScalar(d + u * u * h * 0.42).setY(h * u * (1 - u * 0.12)); for (const e of [-1, 1]) B.vert(p.clone().addScaledVector(side, e * w * (1 - u * 0.92)), v3(out.x * 0.4, 0.9, out.z * 0.4).normalize(), u, e, [t * (0.7 + 0.4 * u), t * (0.7 + 0.4 * u), t * 0.8], u * u * 1.4); }
      for (let i = 0; i < 4; i++) { const j = base + i * 2; B.i.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
    }
    return B.geo();
  })();
  const plume = mergeGeometries([[21, 0.3, 0, 0.66], [22, 2.5, 0.16, 0.54], [23, 4.4, -0.14, 0.6]].map(([k, a, x, q]) => reedGeometry(k, { segs: 4, leaves: 5, cuts: 4 }).rotateY(a).scale(q, q, q).translate(x, 0, x * 0.7)));
  const blade = painter({ side: THREE.DoubleSide, vhead: SWAY, vert: WIND, world: windWorld, uniforms: uni, frag: 'col = vC * mix(pal(uGrass, ageAt(vW.z)), pal(uMid, ageAt(vW.z)), 0.3); lit = 0.7;' });
  const reedM = painter({ side: THREE.DoubleSide, vhead: SWAY, vert: WIND, world: windWorld, uniforms: uni, frag: 'float g = ageAt(vW.z); col = mix(vec3(0.62, 0.42, 0.24), vec3(0.86, 0.9, 0.97), smoothstep(2.3, 2.9, g)); lit = 0.7;' });
  const silkM = painter({ side: THREE.DoubleSide, alphaToCoverage: true, vhead: SWAY, vert: WIND + '\n  vK = step(0.97, color.r);', world: windWorld, uniforms: { ...uni, uSilk: { value: plumeSheet() } }, fhead: 'uniform sampler2D uSilk;', frag: REED, end: 'gl_FragColor.a = cov;' });
  // No reeds through a boat, a landing stage, a wall or a flight of steps.
  const clash = (x, z) => !land.free(x, z, -0.25) || land.walls.some((w) => inWall(w, x, z, 0.2));
  const shore = (n, d0, d1, s0 = -40, s1 = 440) => Array.from({ length: n }, () => { const side = rng() < 0.5 ? -1 : 1, clump = rng(), s = s0 + rng() * (s1 - s0), d = d0 + (d1 - d0) * clump * clump, p = onBank(s, d, side, v3()), sc = 0.7 + rng() * 0.8; return clash(p.x, p.z) ? null : [p.x, Math.max(-0.12, p.y - 0.02), p.z, rng() * TAU, sc]; }).filter(Boolean);
  add(tuft, blade, shore(2600, -0.7, 9), 'grass'); add(plume, silkM, shore(420, -0.8, 1.4), 'reeds');
  // Along the lake's edge, where the fence leaves off; what stands beyond is the marsh (see marsh.js).
  const ring = [];
  for (let i = 0; i < 150; i++) { const side = i % 2 ? 1 : -1, s = 411 + rng() * 18, d = fenceD(s, side) + rng() * 2.4, p = onBank(s, d, side, v3()); ring.push([p.x, Math.max(-0.25, p.y - 0.05), p.z, rng() * TAU, 1.3 + rng() * 0.7]); }
  add(tuft, reedM, ring, 'reeds'); add(plume, silkM, ring.filter((_, i) => i % 2), 'reeds');

  // Lotus: a summer's worth, thick along both edges, a few beside your feet. The leaf is a shallow dish
  // with a wavy rim; those that lie on the water have a notch, those that stand have a stem that reaches it.
  const dish = (notch, rows, wave) => { const B = new Build(), n = 24, a0 = notch ? 0.16 : 0, full = TAU - a0 * 2, H = rows.map(([r, y]) => (a) => v3(Math.cos(a) * r * (1 + wave * 0.35 * Math.sin(a * 5 + 1)), y + wave * r * r * (0.62 * Math.sin(a * 3 + 1) + 0.38 * Math.sin(a * 7)), Math.sin(a) * r * (1 + wave * 0.35 * Math.sin(a * 5 + 1)))), c = B.vert(v3(0, rows[0][1] - 0.012, 0), UP, 0, 0, [1.12, 1.12, 0.96], 0.3); rows.forEach(([r], k) => { for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * full, p = H[k](a), q = H[k](a + 0.05), o = k ? H[k - 1](a) : v3(0, rows[0][1] - 0.012, 0), N = v3().subVectors(q, p).cross(v3().subVectors(o, p)); if (N.y < 0) N.negate(); B.vert(p, N.normalize(), r, i / n, [1, 1, 1], 0.3); } }); for (let i = 1; i <= n; i++) B.i.push(c, c + i + 1, c + i); for (let k = 1; k < rows.length; k++) for (let i = 1; i <= n; i++) { const a = c + (k - 1) * (n + 1) + i, b = a + n + 1; B.i.push(a, a + 1, b, a + 1, b + 1, b); } return B.geo(); };
  const pad = dish(true, [[0.4, 0.012], [0.93, 0.016], [1, 0.05]], 0.012), leafUp = dish(false, [[0.3, 0.05], [0.68, 0.13], [0.9, 0.13], [1, 0.05]], 0.1);
  const stem = (() => { const B = new Build(); tube(B, v3(0, -1, 0), v3(0, 0, 0), 0.02, 0.016, 0, 0.3, 6); return B.geo(); })();
  // a bud, still closed, and the pod that is left when the petals have fallen
  const bud = new Build().use('#f2a7b8').lathe([[0.02, 0], [0.06, 0.03], [0.085, 0.09], [0.07, 0.17], [0.03, 0.24], [0.002, 0.27]], 9).geo(), podG = new Build().use('#8fae55').lathe([[0.012, -0.02], [0.03, 0.02], [0.1, 0.1], [0.105, 0.115], [0.09, 0.122], [0.001, 0.12]], 11).use('#4d5a30'); for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 0.058 : 0; podG.ball(Math.cos(a) * r, 0.124, Math.sin(a) * r, 0.014, { seg: 4 }); }
  const bloom = (() => {
    const B = new Build();
    for (const [n, tilt, len, t] of [[8, 1.12, 0.3, 0.92], [8, 0.72, 0.29, 1], [5, 0.3, 0.25, 1.05]]) for (let k = 0; k < n; k++) {
      const a = (k / n) * TAU + tilt, out = v3(Math.cos(a), 0, Math.sin(a)), side = v3(-Math.sin(a), 0, Math.cos(a)), base = B.p.length / 3;
      for (let i = 0; i <= 4; i++) { const u = i / 4, wd = 0.095 * Math.sin(Math.PI * Math.min(0.97, u * 0.86 + 0.1)), r = Math.sin(tilt) * len * u, y = Math.cos(tilt) * len * u + 0.05 * u * u; for (const e of [-1, 0, 1]) B.vert(out.clone().multiplyScalar(r - Math.abs(e) * 0.0 + (e ? -0.02 * u : 0)).addScaledVector(side, e * wd).setY(y + (e ? 0.018 : 0)), v3(out.x * 0.5, 0.8, out.z * 0.5).normalize(), u, e, [t, t * lerp(1, 0.66, u), t * lerp(1, 0.78, u)], 0.4); }
      for (let i = 0; i < 4; i++) for (const e of [0, 1]) { const j = base + i * 3 + e; B.i.push(j, j + 1, j + 3, j + 1, j + 4, j + 3); }
    }
    return B.geo();
  })();
  const padM = painter({ side: THREE.DoubleSide, vhead: SWAY, vert: WIND, world: windWorld, uniforms: uni, frag: `float ve = abs(fract(vUv.y * 13.0) - 0.5), fork = abs(fract(vUv.y * 26.0) - 0.5); vec4 b = nz(vec2(vUv.y * 2.6, vUv.x * 0.5) + vC.r); col = vC * mix(vec3(0.17, 0.44, 0.29), vec3(0.42, 0.68, 0.37), vUv.x * 0.7 + b.g * 0.45 - 0.1); col = mix(col, vec3(0.66, 0.78, 0.46), smoothstep(0.16, 0.05, vUv.x) * 0.8);
    float vein = smoothstep(0.05 / (0.25 + vUv.x), 0.0, ve) * smoothstep(0.06, 0.2, vUv.x); col = mix(col, vec3(0.62, 0.79, 0.5), vein * 0.5); line = max(vein * 0.28, smoothstep(0.06, 0.0, fork) * 0.22 * smoothstep(0.6, 0.75, vUv.x)); if (!gl_FrontFacing) col = mix(col, vec3(0.6, 0.69, 0.5), 0.45); col = mix(col, vec3(0.62, 0.5, 0.25), smoothstep(0.9, 1.0, vUv.x + (b.a - 0.5) * 0.12) * 0.35); line = max(line, smoothstep(0.955, 0.99, vUv.x) * 0.55);` });
  const bloomM = painter({ side: THREE.DoubleSide, vhead: SWAY, vert: WIND, world: windWorld, uniforms: uni, frag: 'col = mix(vec3(1.0, 0.93, 0.9), vec3(0.93, 0.32, 0.47), smoothstep(0.3, 1.0, vUv.x)) * vC; line = smoothstep(0.86, 1.0, abs(vUv.y)) * 0.35; lit = 0.6;' });
  const pads = [], raised = [], blooms = [], buds = [], pods = [], stems = [], under = (x, y, z, k = 1) => stems.push([x, y, z, 0, [k, y + 0.45, k]]);
  for (let i = 0; i < 560; i++) {
    const side = rng() < 0.5 ? -1 : 1, s = 106 + rng() * 100, thick = smooth((s - 106) / 14) * smooth((206 - s) / 14); if (rng() > thick) continue;
    const off = 3.6 + Math.pow(rng(), 0.75) * (half(s) - 3.9), z = -s, sc = 0.3 + rng() * 0.42, up = rng() < 0.5, x = mid(s) + side * Math.min(off, half(s) - 0.2 - sc * 1.15);      // the whole leaf on the water, none on the bank if (!land.free(x, z, sc + 0.15)) continue;
    // No leaf through another: those on the water keep apart, those above stand higher than the ones beside them.
    if (!up) { if (pads.some((q) => Math.hypot(q[0] - x, q[2] - z) < (q[4] + sc) * 0.86)) continue; pads.push([x, 0.012 + rng() * 0.012, z, rng() * TAU, sc]); }
    else { const h = 0.2 + rng() * 0.42; if (raised.some((q) => Math.hypot(q[0] - x, q[2] - z) < (q[4] + sc) * 0.8 && Math.abs(q[1] - h) < 0.2)) continue; raised.push([x, h, z, rng() * TAU, sc]); under(x, h + 0.045 * sc, z); }
    const k = rng(); if (k < 0.34) { const dx = (rng() - 0.5) * 1.1, bz = z + (rng() - 0.5) * 1.1, bx = mid(-bz) + side * Math.min(side * (x + dx - mid(-bz)), half(-bz) - 0.4), h = 0.42 + rng() * 0.42; if (!land.free(bx, bz, 0.3)) continue; (k < 0.18 ? blooms : k < 0.27 ? buds : pods).push([bx, h, bz, rng() * TAU, k < 0.18 ? 0.85 + rng() * 0.45 : 0.9 + rng() * 0.4, lerp(0.95, 1.05, rng())]); under(bx, h + 0.02, bz, 0.8); }
  }
  const podM = painter({ vhead: SWAY, vert: WIND, world: windWorld, uniforms: uni, frag: 'line = smoothstep(0.7, 0.95, 1.0 - abs(dot(N, V))) * 0.5;' });
  add(pad, padM, pads, 'lotus'); add(leafUp, padM, raised, 'lotus'); add(bloom, bloomM, blooms, 'bloom'); add(bud, podM, buds, 'bloom'); add(podG.geo(), podM, pods, 'bloom'); add(stem, green, stems, 'stems');
  return { root, wind, sheet, tree, LEAF, foliage, bark, tufts: tuft };
}
