// A few simple solids to build things from, all gathered into one mesh. `part` says what a face is
// made of, so one material can paint a whole house.
import * as THREE from 'three';

const TAU = Math.PI * 2;
export const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const UP = v3(0, 1, 0);

export class Build {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.w = []; this.i = []; this.m = null; this.col = [1, 1, 1]; this.part = 0; this.live = 0; }
  vert(p, n, u, v, c = this.col, w = this.part) {
    if (this.m) { p = p.clone().applyMatrix4(this.m); n = n.clone().transformDirection(this.m); }
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.w.push(w); return this.p.length / 3 - 1;
  }
  // Everything added inside fn is placed by this matrix.
  at(x, y, z, ry, fn, scale = 1, rx = 0, rz = 0) { const old = this.m, m = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), v3(scale, scale, scale)); this.m = old ? old.clone().multiply(m) : m; fn(this); this.m = old; return this; }
  use(hex, part = 0) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; this.part = part + this.live; return this; }
  // What is built inside fn keeps its colour when nobody is looking (see VIVID in finds.js).
  vivid(fn) { this.live = 50; fn(this); this.live = 0; return this; }
  // Corners in order, seen from the front.
  quad(a, b, c, d, uw = 1, uh = 1) { const n = v3().subVectors(b, a).cross(v3().subVectors(d, a)).normalize(), i = this.vert(a, n, 0, 0); this.vert(b, n, uw, 0); this.vert(c, n, uw, uh); this.vert(d, n, 0, uh); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  // The same, but its pattern is measured in metres across x and y, so stone courses stay level.
  wall(a, b, c, d, k = 1) { const n = v3().subVectors(b, a).cross(v3().subVectors(d, a)).normalize(), i = this.p.length / 3; for (const q of [a, b, c, d]) this.vert(q, n, q.x * k + 50, q.y * k + 50); this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this; }
  tri(a, b, c) { const n = v3().subVectors(b, a).cross(v3().subVectors(c, a)).normalize(), i = this.vert(a, n, 0, 0); this.vert(b, n, 1, 0); this.vert(c, n, 0.5, 1); this.i.push(i, i + 1, i + 2); return this; }
  // A box standing on y, centred on x and z.
  box(x, y, z, w, h, d) {
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - d / 2, z + d / 2], P = (i, j, k) => v3(X[i], Y[j], Z[k]);
    this.quad(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), w, h).quad(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), w, h);
    this.quad(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), d, h).quad(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), d, h);
    return this.quad(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), w, d).quad(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), w, d);
  }
  tube(a, b, r0, r1 = r0, sides = 6) { tube(this, a, b, r0, r1, this.part, this.part, sides); return this; }
  // A turned shape: points [radius, height] from the bottom up.
  lathe(pts, sides = 24, { flat = 1, u = 1 } = {}) {
    const base = this.p.length / 3, n = pts.length;
    for (let i = 0; i < n; i++) {
      const [r, y] = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1;
      for (let k = 0; k <= sides; k++) { const t = (k / sides) * TAU, c = Math.cos(t), s = Math.sin(t); this.vert(v3(c * r, y, s * r * flat), v3((c * dy) / l, -dr / l, (s * dy) / l / flat).normalize(), (k / sides) * u, i / (n - 1)); }
    }
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) { const j = base + i * (sides + 1) + k; this.i.push(j, j + sides + 1, j + 1, j + 1, j + sides + 1, j + sides + 2); }
    return this;
  }
  ball(x, y, z, r, { sx = 1, sy = 1, sz = 1, seg = 2 * Math.round(7 * (this.fine || 1)) } = {}) { return this.at(x, y, z, 0, () => { const pts = []; for (let i = 0; i <= seg / 2; i++) { const a = -Math.PI / 2 + (i / (seg / 2)) * Math.PI; pts.push([Math.max(0.0001, Math.cos(a)) * r * sx, Math.sin(a) * r * sy]); } this.lathe(pts, seg, { flat: sz / sx }); }); }
  geo() {
    const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); f('sway', this.w, 1); g.setIndex(this.i); return g;
  }
}
export function tube(B, a, b, r0, r1, w0, w1, sides = 6) {
  const d = v3().subVectors(b, a).normalize(), x = v3().crossVectors(d, Math.abs(d.y) > 0.95 ? v3(1, 0, 0) : UP).normalize(), y = v3().crossVectors(d, x), base = B.p.length / 3;
  for (const [p, r, w, v] of [[a, r0, w0, 0], [b, r1, w1, 1]]) for (let k = 0; k <= sides; k++) { const t = (k / sides) * TAU, n = v3().addScaledVector(x, Math.cos(t)).addScaledVector(y, Math.sin(t)); B.vert(v3().copy(p).addScaledVector(n, r), n, k / sides, v, B.col, w); }
  for (let k = 0; k < sides; k++) { const i = base + k, j = i + sides + 1; B.i.push(i, j, i + 1, i + 1, j, j + 1); }
}
