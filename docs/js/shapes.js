// Shapes three.js doesn't come with: turned stone plinths, a mitred picture-frame moulding,
// tapering limbs (tree, branches, the worry's ink) and clouds of single leaves.
import * as THREE from 'three';
import { canvasTex } from './aging.js';
import { clamp, smooth } from './util.js';

const _t = new THREE.Vector3(), _b = new THREE.Vector3(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3();

// ---- stone ----
let stone = null;
export function stoneMaterial() {
  if (stone) return stone;
  const { ctx, tex } = canvasTex(256, 256);
  ctx.fillStyle = '#d6d0d2'; ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 18; i++) {       // soft bedding lines, periodic so the texture tiles
    const y = Math.random() * 256, a = 2 + Math.random() * 5, ph = Math.random() * 6.28;
    ctx.strokeStyle = Math.random() < 0.6 ? `rgba(96,86,98,${0.02 + Math.random() * 0.045})` : `rgba(255,250,244,${0.03 + Math.random() * 0.06})`;
    ctx.lineWidth = 1 + Math.random() * 5;
    ctx.beginPath();
    for (let x = -4; x <= 260; x += 8) ctx.lineTo(x, y + Math.sin((x / 256) * Math.PI * 2 + ph) * a);
    ctx.stroke();
  }
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = Math.random() < 0.55 ? `rgba(70,62,72,${Math.random() * 0.22})` : `rgba(255,252,246,${Math.random() * 0.2})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random(), 1 + Math.random());
  }
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  stone = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.93, metalness: 0 });
  return stone;
}

// A slim plinth whose top surface is at `top`: low foot, tapering shaft, flared head. Dark at the
// floor and pale at the top, as if it rises out of the dark. Built per height, so the mouldings
// keep their proportions; k scales the width.
const plinths = new Map();
export function plinthGeometry(top, k = 1) {
  const id = `${top.toFixed(3)}:${k}`;
  if (plinths.has(id)) return plinths.get(id);
  const P = [[0.001, 0], [0.13, 0], [0.134, 0.004], [0.134, 0.016], [0.127, 0.024], [0.104, 0.036], [0.089, 0.062], [0.082, 0.11],
    [0.074, top * 0.55], [0.073, top - 0.17], [0.078, top - 0.11], [0.095, top - 0.068], [0.132, top - 0.038], [0.16, top - 0.03],
    [0.168, top - 0.027], [0.17, top - 0.022], [0.17, top - 0.005], [0.168, top - 0.001], [0.164, top], [0.001, top]];
  const geo = new THREE.LatheGeometry(P.map(([x, y]) => new THREE.Vector2(x * k, y)), 48);
  const pos = geo.attributes.position, uv = geo.attributes.uv, col = new Float32Array(pos.count * 3);
  const lo = new THREE.Color('#2e2937'), hi = new THREE.Color('#a79fa6'), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const h = pos.getY(i) / top;
    c.copy(lo).lerp(hi, Math.pow(smooth(clamp(h * 1.04)), 1.25));
    col.set([c.r, c.g, c.b], i * 3);
    if (h > 0.9995) uv.setXY(i, pos.getX(i) * 3, pos.getZ(i) * 3); else uv.setXY(i, uv.getX(i) * 2, pos.getY(i) * 2.2);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  plinths.set(id, geo);
  return geo;
}

// ---- a picture frame: one moulding profile, mitred around a w x h rectangle ----
// profile: [distance in from the outer edge, height toward the viewer], from outside to inside.
export function frameGeometry(w, h, profile) {
  const pos = [], uv = [], idx = [];
  const corners = [[-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2], [-w / 2, -h / 2]];
  for (let s = 0; s < 4; s++) {
    const a = corners[s], b = corners[(s + 1) % 4], base = pos.length / 3, along = s % 2 ? h : w;
    let across = 0;
    profile.forEach(([d, z], j) => {
      if (j) across += Math.hypot(d - profile[j - 1][0], z - profile[j - 1][1]);
      for (const [c, end] of [[a, 0], [b, 1]]) {
        pos.push(c[0] - Math.sign(c[0]) * d, c[1] - Math.sign(c[1]) * d, z);
        uv.push(s * 0.37 + (end ? along - d : d) * 2.4, s * 0.21 + across * 9);
      }
      if (j) { const q = base + j * 2; idx.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); }
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ---- a tube that follows a curve with any radius along it ----
// u runs around (0.5 faces +z, toward the viewer), v runs along.
export function limb(curve, segs, radial, radius) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs, r = radius(t);
    curve.getPointAt(t, _p); curve.getTangentAt(t, _t);
    _b.set(0, 0, 1);
    if (Math.abs(_t.z) > 0.9) _b.set(0, 1, 0);
    _b.addScaledVector(_t, -_b.dot(_t)).normalize();
    _n.crossVectors(_t, _b);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial - 0.5) * Math.PI * 2;
      _d.copy(_b).multiplyScalar(Math.cos(a)).addScaledVector(_n, Math.sin(a)).multiplyScalar(r).add(_p);
      pos.push(_d.x, _d.y, _d.z); uv.push(j / radial, t);
      if (i < segs && j < radial) { const q = i * (radial + 1) + j, up = q + radial + 1; idx.push(q, q + 1, up + 1, q, up + 1, up); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}
export const curveThrough = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));

// ---- leaves ----
// One leaf, four triangles, slightly folded along the middle; base at the origin, tip at +y.
export function leafGeometry(len, wid) {
  const L = (x, y, z) => [x * wid, y * len, z * wid];
  const base = L(0, 0, 0), tip = L(0, 1, 0);
  const side = (s) => [base, L(s * 0.85, 0.3, 0.28), L(s * 0.8, 0.62, 0.26), tip];
  const R = side(1), Q = side(-1), v = [...R, ...Q].flat(), n = [];
  for (let i = 0; i < 8; i++) n.push(i < 4 ? -0.3 : 0.3, 0, 0.954);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  geo.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6]);
  return geo;
}

// Hundreds of leaves in one draw call. `at(i)` returns { pos, out, size, color }: where the leaf
// sits, which way it faces, its scale and its colour.
export function leafCloud(geo, mat, count, rng, at) {
  const im = new THREE.InstancedMesh(geo, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), s = new THREE.Vector3(), z = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < count; i++) {
    const { pos, out, size, color } = at(i);
    q.setFromUnitVectors(z, out).multiply(spin.setFromAxisAngle(z, rng() * Math.PI * 2));
    im.setMatrixAt(i, m.compose(pos, q, s.setScalar(size)));
    im.setColorAt(i, color);
  }
  im.raycast = () => {};
  im.frustumCulled = false;
  return im;
}
