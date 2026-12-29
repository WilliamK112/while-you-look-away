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
    this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, v); this.c.push(c[0], c[1], c[2]); this.w.push(w); if (this.tags) this.tags.push(this.tag || 0); return this.p.length / 3 - 1;
  }
  // Everything added inside fn is placed by this matrix.
  at(x, y, z, ry, fn, scale = 1, rx = 0, rz = 0) { const old = this.m, m = new THREE.Matrix4().compose(v3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), v3(scale, scale, scale)); this.m = old ? old.clone().multiply(m) : m; fn(this); this.m = old; return this; }
  // The same, standing on p and pointing along d instead of up.
  along(p, d, fn, scale = 1) { const old = this.m, m = new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize()), v3(scale, scale, scale)); this.m = old ? old.clone().multiply(m) : m; fn(this); this.m = old; return this; }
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
    // On wood the grain runs along the longer side of every face.
    const Q = (a, b, c, e, p, q) => (this.part % 50 === 13 && q > p * 1.2 ? this.quad(b, c, e, a, q, p) : this.quad(a, b, c, e, p, q));
    Q(P(0, 0, 1), P(1, 0, 1), P(1, 1, 1), P(0, 1, 1), w, h); Q(P(1, 0, 0), P(0, 0, 0), P(0, 1, 0), P(1, 1, 0), w, h);
    Q(P(1, 0, 1), P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), d, h); Q(P(0, 0, 0), P(0, 0, 1), P(0, 1, 1), P(0, 1, 0), d, h);
    Q(P(0, 1, 1), P(1, 1, 1), P(1, 1, 0), P(0, 1, 0), w, d); Q(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), P(0, 0, 1), w, d); return this;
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
  // A smooth round shape drawn through several points and closed at both ends: r is its thickness at
  // each point, droop how far its underside hangs, like a wide sleeve. shut: 1 round ends, 0 flat ones.
  // cuff: [colour of the hem, colour inside], and the end is a sleeve that somebody's hand comes out of.
  sweep(pts, r, sides = 10, { sub = 4, droop = null, shut = 1, wide = 1, cuff = null } = {}) {
    const C = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), n = (pts.length - 1) * sub, rings = [], at = (L, u) => { const k = u * (L.length - 1), i = Math.min(L.length - 2, Math.floor(k)), f = k - i, e = f * f * (3 - 2 * f); return L[i] + (L[i + 1] - L[i]) * e; };
    const x = v3(), y = v3(), T0 = C.getTangent(0); x.crossVectors(T0, Math.abs(T0.y) > 0.95 ? v3(1, 0, 0) : UP).normalize();
    const ring = (p, T, q, lean, u) => { x.addScaledVector(T, -x.dot(T)).normalize(); y.crossVectors(T, x); const row = [], d = droop ? at(droop, u) : 0; for (let k = 0; k <= sides; k++) { const a = (k / sides) * TAU, m = v3().addScaledVector(x, Math.cos(a) * wide).addScaledVector(y, Math.sin(a)), o = m.clone().multiplyScalar(q); if (d && o.y < 0) o.y *= 1 + d; row.push(this.vert(o.add(p), m.normalize().multiplyScalar(Math.sqrt(1 - lean * lean)).addScaledVector(T, lean), k / sides, u)); } rings.push(row); };
    const end = (u, sg) => { const p = C.getPoint(u), T = C.getTangent(u), q = at(r, u), L = shut ? [[0.05, 0.98], [0.5, 0.86], [0.87, 0.5]] : [[1, 0.98]]; if (sg < 0) L.reverse(); for (const [k, o] of L) ring(p.clone().addScaledVector(T, sg * o * q * (shut ? 0.85 : 0)), T, Math.max(0.0005, q * (shut ? Math.sqrt(1 - o * o) : 0.0005)), sg * Math.min(0.99, k), u); };
    end(0, -1); for (let i = 0; i <= n; i++) { const u = i / n, e = 0.5 / n, a = Math.max(0, u - e), b = Math.min(1, u + e), ds = C.getPoint(a).distanceTo(C.getPoint(b)) || 1, k = (at(r, b) - at(r, a)) / ds; ring(C.getPoint(u), C.getTangent(u), at(r, u), -k / Math.sqrt(1 + k * k), u); }
    if (!cuff) end(1, 1); else {
      const p = C.getPoint(1), T = C.getTangent(1), q = at(r, 1), was = this.col, R = (hex, L) => { if (hex) { const c = new THREE.Color(hex); this.col = [c.r, c.g, c.b]; } for (const [o, k, lean] of L) ring(p.clone().addScaledVector(T, o * q), T, q * k, lean, 1); };
      const w = cuff[2] ?? 0.5; R(cuff[0], [[-w, 1.0, -0.9], [-w, 1.09, -0.5], [-0.05, 1.1, 0.1], [0, 1.04, 0.95], [0, 0.9, 0.95]]); R(cuff[1], [[0, 0.88, -0.2], [-0.13, 0.8, 0.5], [-0.17, 0.42, 0.97], [-0.17, 0.001, 0.99]]); this.col = was;
    }
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) { const a = rings[i], b = rings[i + 1]; this.i.push(a[k], a[k + 1], b[k], a[k + 1], b[k + 1], b[k]); }
    return this;
  }
  // A ring as thick as a finger, lying flat round (0, y, 0).
  hoop(R, y, t, sides = 20, flat = 1) { return this.lathe(Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i / 8) * TAU; return [R + Math.cos(a) * t, y + Math.sin(a) * t]; }), sides, { flat }); }
  // A beam from a to b, w thick across, from y0 to y1 above the line. Its ends stay upright, so beams meet on a slope.
  span(a, b, w, y0, y1, over = 0) {
    const d = v3(b.x - a.x, 0, b.z - a.z), L = d.length() || 1; d.divideScalar(L); const n = v3(-d.z, 0, d.x), rise = (b.y - a.y) / L, P = (e, o, y) => v3().copy(e ? b : a).addScaledVector(d, e ? over : -over).addScaledVector(n, (o * w) / 2).setY((e ? b.y : a.y) + (e ? over : -over) * rise + y), h = y1 - y0;
    this.quad(P(0, 1, y0), P(1, 1, y0), P(1, 1, y1), P(0, 1, y1), L, h).quad(P(1, -1, y0), P(0, -1, y0), P(0, -1, y1), P(1, -1, y1), L, h).quad(P(0, 1, y1), P(1, 1, y1), P(1, -1, y1), P(0, -1, y1), L, w);
    return this.quad(P(0, -1, y0), P(1, -1, y0), P(1, 1, y0), P(0, 1, y0), L, w).quad(P(1, 1, y0), P(1, -1, y0), P(1, -1, y1), P(1, 1, y1), w, h).quad(P(0, -1, y0), P(0, 1, y0), P(0, 1, y1), P(0, -1, y1), w, h);
  }
  // Cloth or boards with a front, a back and an edge: at(u, v) gives a point, t the thickness.
  sheet(at, nu, nv, t = 0.02, uw = 1, uh = 1) {
    const N = (u, v) => { const e = 0.01, a = at(Math.min(1, u + e), v), b = at(Math.max(0, u - e), v), c = at(u, Math.min(1, v + e)), d = at(u, Math.max(0, v - e)); return v3().subVectors(a, b).cross(v3().subVectors(c, d)).normalize(); }, G = [[], []];
    for (const s of [0, 1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, n = N(u, v); G[s].push(this.vert(at(u, v).addScaledVector(n, s ? -t : 0), s ? n.negate() : n, u * uw, v * uh)); }
    const k = (i, j) => i * (nv + 1) + j; for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = k(i, j), b = k(i + 1, j), c = k(i + 1, j + 1), d = k(i, j + 1); this.i.push(G[0][a], G[0][b], G[0][c], G[0][a], G[0][c], G[0][d], G[1][a], G[1][c], G[1][b], G[1][a], G[1][d], G[1][c]); }
    const rim = (L) => { for (let i = 0; i < L.length - 1; i++) { const [u0, w0] = L[i], [u1, w1] = L[i + 1], a = at(u0, w0), b = at(u1, w1), na = N(u0, w0), nb = N(u1, w1); this.quad(b, a, a.clone().addScaledVector(na, -t), b.clone().addScaledVector(nb, -t), 0.2, 0.05); } };
    const I = (n) => Array.from({ length: n + 1 }, (_, i) => i / n); rim(I(nu).map((u) => [u, 0])); rim(I(nv).map((v) => [1, v])); rim(I(nu).map((u) => [1 - u, 1])); rim(I(nv).map((v) => [0, 1 - v])); return this;
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (k, a, s) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, s));
    f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); f('sway', this.w, 1); g.setIndex(this.i); return g;
  }
}
export function tube(B, a, b, r0, r1, w0, w1, sides = 6) {
  const d = v3().subVectors(b, a).normalize(), x = v3().crossVectors(d, Math.abs(d.y) > 0.95 ? v3(1, 0, 0) : UP).normalize(), y = v3().crossVectors(d, x), base = B.p.length / 3;
  for (const [p, r, w, v] of [[a, r0, w0, 0], [b, r1, w1, 1]]) for (let k = 0; k <= sides; k++) { const t = (k / sides) * TAU, n = v3().addScaledVector(x, Math.cos(t)).addScaledVector(y, Math.sin(t)); B.vert(v3().copy(p).addScaledVector(n, r), n, k / sides, v, B.col, w); }
  for (let k = 0; k < sides; k++) { const i = base + k, j = i + sides + 1; B.i.push(i, i + 1, j, i + 1, j + 1, j); }
}
