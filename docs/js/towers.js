// While you look down, a city goes up. It stands in the mist behind the old town, where there were fields:
// nobody saw it being built. Whoever never looks down keeps the fields.
import * as THREE from 'three';
import { bankY, fenceD, onBank } from './land.js';
import { painter } from './paint.js';
import { LINES, say } from './text.js';
import { clamp, lerp, mulberry32, smooth } from './util.js';

const TAU = Math.PI * 2;

// ---- drawing a building: storeys of flat faces, in metres. win: 1 has windows, 0 has none ----
function sketch(fn) {
  const p = [], n = [], u = [], c = [], ix = [], col = [1, 1, 1], a = new THREE.Vector3(), b = new THREE.Vector3(), o = new THREE.Vector3(); let win = 1;
  const face = (q) => { const i = p.length / 3; a.fromArray(q[1]).sub(o.fromArray(q[0])); b.fromArray(q[3]).sub(o); a.cross(b).normalize(); for (const v of q) { p.push(...v); n.push(a.x, a.y, a.z); u.push(win, 0); c.push(...col); } ix.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const D = {
    use(hex, w = 1) { const k = new THREE.Color(hex); col[0] = k.r; col[1] = k.g; col[2] = k.b; win = w; return D; },
    // between two outlines, one above the other, with the same number of corners
    skin(lo, hi, lid = true) { const m = lo.length; for (let i = 0; i < m; i++) { const j = (i + 1) % m; face([lo[i], lo[j], hi[j], hi[i]]); } if (lid) { const s = p.length / 3; for (const v of hi) { p.push(...v); n.push(0, 1, 0); u.push(0, 0); c.push(...col); } for (let i = 1; i < m - 1; i++) ix.push(s, s + i, s + i + 1); } return D; },
    ring: (x, y, z, w, d, t = 0) => [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, k]) => { const X = (i * w) / 2, Z = (k * d) / 2; return [x + X * Math.cos(t) + Z * Math.sin(t), y, z - X * Math.sin(t) + Z * Math.cos(t)]; }),
    box(x, y, z, w, h, d, w1 = w, d1 = d) { return D.skin(D.ring(x, y, z, w, d), D.ring(x, y + h, z, w1, d1)); },
    pipe(y0, y1, r0, r1, x = 0, z = 0, k = 12, x1 = x, z1 = z) { const R = (y, r, X, Z) => Array.from({ length: k }, (_, i) => { const q = -(i / k) * TAU; return [X + Math.cos(q) * r, y, Z + Math.sin(q) * r]; }); return D.skin(R(y0, r0, x, z), R(y1, r1, x1, z1)); },
    ball(y, r, k = 18) { const m = 10; for (let j = 0; j < m; j++) { const q0 = -Math.PI / 2 + (j / m) * Math.PI, q1 = -Math.PI / 2 + ((j + 1) / m) * Math.PI; D.pipe(y + Math.sin(q0) * r, y + Math.sin(q1) * r, Math.max(0.01, Math.cos(q0) * r), Math.max(0.01, Math.cos(q1) * r), 0, 0, k); } return D; },
    // a thin beam from here to there
    beam(A, B, t) { const d = a.fromArray(B).sub(b.fromArray(A)).clone(), s = Math.abs(d.y) > Math.abs(d.x) + Math.abs(d.z) ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), e = s.clone().cross(d).normalize().multiplyScalar(t / 2), f = d.clone().cross(e).normalize().multiplyScalar(t / 2), at = (q, i, k) => [q[0] + e.x * i + f.x * k, q[1] + e.y * i + f.y * k, q[2] + e.z * i + f.z * k]; const lo = [at(A, 1, 1), at(A, -1, 1), at(A, -1, -1), at(A, 1, -1)], hi = [at(B, 1, 1), at(B, -1, 1), at(B, -1, -1), at(B, 1, -1)]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([lo[j], lo[i], hi[i], hi[j]]); } return D; },
  };
  fn(D); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); return g;
}
const WALL = '#d9d5cb', GLASS = '#a9c0c9', DARK = '#8b9aa2', KINDS = [
  // flats: the same window thirty times over
  { h: 88, r: 14, geo: () => sketch((D) => { D.use(WALL); for (const x of [-8.2, 0, 8.2]) D.box(x, 0, 0, 7, 84 + (x === 0 ? 4 : 0), 13); D.use(DARK, 0); for (const x of [-4.1, 4.1]) D.box(x, 0, 0, 1.6, 83, 10); D.use(WALL, 0).box(0, 88, 0, 5, 4.5, 6).box(-8.2, 84, 0, 7.6, 0.8, 13.6).box(8.2, 84, 0, 7.6, 0.8, 13.6).box(0, 88, 0, 7.6, 0.7, 13.6); }) },
  // offices, stepped like a pagoda without knowing it
  { h: 112, r: 15, geo: () => sketch((D) => { D.use(GLASS).box(0, 0, 0, 27, 52, 27).box(0, 52, 0, 21, 26, 21).box(0, 78, 0, 14.5, 17, 14.5).box(0, 95, 0, 8.5, 8, 8.5, 5, 5); D.use(DARK, 0); for (const [y, w] of [[52, 27], [78, 21], [95, 14.5]]) D.box(0, y - 0.6, 0, w + 0.9, 1.1, w + 0.9); D.pipe(103, 113, 1.1, 0.7).pipe(113, 128, 0.45, 0.08); }) },
  // one that turns as it climbs
  { h: 128, r: 16, geo: () => sketch((D) => { D.use(GLASS); const m = 24, R = (k) => { const r = lerp(15.5, 8.5, Math.pow(k, 1.15)), t = k * 2.0; return Array.from({ length: m }, (_, i) => { const q = -(i / m) * TAU, e = r * (1 + 0.1 * Math.cos(3 * q)) * (Math.abs(Math.sin(q / 2)) < 0.1 ? 0.88 : 1); return [Math.cos(q + t) * e, k * 124, Math.sin(q + t) * e]; }); }; for (let i = 0; i < 26; i++) D.skin(R(i / 26), R((i + 1) / 26), i === 25); D.use(DARK, 0).pipe(124, 132, 5.5, 1.4, 0, 0, 14); }) },
  // one with a gate for the wind near the top
  { h: 118, r: 15, geo: () => sketch((D) => { D.use(GLASS).skin(D.ring(0, 0, 0, 25, 25), D.ring(0, 92, 0, 25, 9.5)); D.box(-9.8, 92, 0, 5.4, 18, 9.5, 5.4, 6.4).box(9.8, 92, 0, 5.4, 18, 9.5, 5.4, 6.4).box(0, 110, 0, 25, 7, 6.4, 25, 5); }) },
  // the tower that talks to every phone at once
  { h: 150, r: 12, one: true, geo: () => sketch((D) => { D.use('#cfcabf', 0); for (let i = 0; i < 3; i++) { const q = (i / 3) * TAU; D.pipe(0, 34, 1.7, 1.5, Math.cos(q) * 13, Math.sin(q) * 13, 10, Math.cos(q) * 4.2, Math.sin(q) * 4.2).pipe(0, 96, 1.5, 1.4, Math.cos(q + 1) * 4.2, Math.sin(q + 1) * 4.2, 10); } D.use('#b8707e').ball(36, 9.6).ball(92, 7.2, 16); D.use('#cfcabf', 0).pipe(98, 112, 1.9, 1.3); D.use('#b8707e', 0).ball(114, 3, 12); D.use('#cfcabf', 0).pipe(116, 134, 1.0, 0.6).pipe(134, 156, 0.4, 0.06); }) },
  // and a crane, because it is never finished
  { h: 74, r: 6, crane: true, geo: () => sketch((D) => { D.use('#d49a2c', 0); const t = 0.42, H = 62, w = 1.3; for (const [i, k] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) D.beam([i * w, 0, k * w], [i * w, H, k * w], t); for (let y = 0, i = 0; y < H - 1; y += 4.4, i++) { const s = i % 2 ? 1 : -1; D.beam([-w * s, y, w], [w * s, y + 4.4, w], 0.26).beam([-w * s, y, -w], [w * s, y + 4.4, -w], 0.26).beam([w, y, -w * s], [w, y + 4.4, w * s], 0.26).beam([-w, y, -w * s], [-w, y + 4.4, w * s], 0.26); }
    D.beam([-13, H, 0.9], [36, H, 0.9], t).beam([-13, H, -0.9], [36, H, -0.9], t).beam([0, H + 2, 0], [35, H + 1.6, 0], t); for (let x = 1; x < 35; x += 3.4) D.beam([x, H, 0.9], [x + 1.7, H + 1.9, 0], 0.22).beam([x + 1.7, H + 1.9, 0], [x + 3.4, H, -0.9], 0.22); D.beam([0, H, 0], [0, H + 11, 0], 0.7).beam([0, H + 11, 0], [23, H + 1.8, 0], 0.16).beam([0, H + 11, 0], [-12, H + 0.4, 0], 0.16).beam([25, H, 0], [25, H - 24, 0], 0.13); D.use('#8f887c', 0).box(-11, H - 3, 0, 3.4, 3.2, 2.6); D.use('#efe7d6', 0).box(1.9, H - 2.6, 1.9, 2, 2.5, 2); }) },
];

export function createTowers(G) {
  const { land, walk, captions, scene } = G, me = walk.me, rng = mulberry32(2024), T = { count: 0, list: [], near: 0 }, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = painter({
    pop: 2, popF: 46, popB: 24, vhead: 'attribute float aGrow; varying vec3 vL; varying float vG;', fhead: 'varying vec3 vL; varying float vG;',
    world: 'vec3 sc = vec3(length(M[0].xyz), M[1].y, length(M[2].xyz)); vL = position * sc + vec3(500.0, 0.0, 500.0); vG = aGrow; w.y -= (1.0 - aGrow) * sc.y * TOP;',
    frag: `if (vG < 0.004) discard; vec3 n0 = abs(N); float dist = length(vW - uEye), side = abs(dFdx(vL.x)) + abs(dFdy(vL.x)) > abs(dFdx(vL.z)) + abs(dFdy(vL.z)) ? vL.x : vL.z; vec2 q = vec2(side / 2.5, vL.y / 3.3), id = floor(q), f = fract(q), fw = fwidth(q);
    float seen = smoothstep(0.9, 0.3, max(fw.x, fw.y)) * step(0.5, vUv.x) * step(n0.y, 0.5), h = fract(sin(dot(id, vec2(27.1, 61.7)) + floor(vC.r * 90.0)) * 43758.5), win = smoothstep(0.14, 0.24, f.x) * smoothstep(0.9, 0.8, f.x) * smoothstep(0.2, 0.3, f.y) * smoothstep(0.88, 0.78, f.y) * seen;
    float on = step(0.74 - 0.3 * uNight, h + 0.05 * sin(uTime * 0.35 + h * 60.0)); col = mix(vC, vec3(0.27, 0.43, 0.55), win * 0.82); glow = mix(vec3(1.0, 0.7, 0.34), vec3(0.62, 0.86, 1.0), step(0.93, h)) * win * on * (0.42 + 0.3 * uNight);
    float mist = smoothstep(40.0, 7.0, vW.y + (tx.g - 0.5) * 26.0 + 5.0 * sin(vW.x * 0.03 + uTime * 0.07)); air = clamp(max(air * 0.8, mist * 0.985) + 0.1 * (1.0 - uNight), 0.0, 0.99);
    dens = clamp(0.3 + 0.24 * win + 0.12 * (N.x * 0.6 + 0.4) + 0.3 * step(vUv.x, 0.5) * 0.4, 0.0, 1.0); line = 0.16 * smoothstep(0.1, 0.03, f.y) * seen; own = max(wet(vW), win * on * 0.62); lit = 0.8;`,
  });
  // where they will stand: row behind row, past the last garden fence, the far ones taller; never in a mountain
  const spots = KINDS.map(() => ({ '-1': [], 1: [] })), free = (x, z, r) => !land.peaks.some(([a, b, R]) => Math.hypot(a - x, b - z) < R * 0.5 + r * 0.3) && !T.list.some((t) => Math.hypot(t.x - x, t.z - z) < (t.r + r) * 0.86 + 1.5); let talk = false;
  for (const side of [-1, 1]) for (let s = 92; s < 432; s += 2.6) for (let row = 0; row < 5; row++) {
    if (rng() < (row === 0 ? 0.62 : 0.2)) continue; const a = rng(); let k = a < 0.5 ? 0 : a < 0.74 ? 1 : a < 0.84 ? 2 : a < 0.9 ? 3 : 5; if (!talk && s > 168 && row === 2 && side < 0) k = 4;
    const K = KINDS[k], S = ([0.3, 0.4, 0.52, 0.64, 0.76][row] + [0.1, 0.14, 0.2, 0.26, 0.32][row] * rng()) * (k === 4 ? 1.25 : k === 5 ? 1.15 : 1) * (s > 226 ? 1.2 : 1), r = K.r * S, s1 = s + rng() * 3, d = fenceD(Math.min(s1, 420), side) + [28, 54, 86, 122, 162][row] + rng() * [14, 20, 24, 28, 30][row] + r, p = onBank(s1, d, side); if (!free(p.x, p.z, r)) continue; if (k === 4) talk = true;
    const t = { k, x: p.x, y: Math.min(bankY(s1, d, side), 2) - 3, z: p.z, s: s1, r, S, side, a: (rng() - 0.5) * 0.5 + (rng() < 0.3 ? 0.7 : 0), g: 0, to: 0, v: 0.2 + 0.16 * rng(), h: K.h * S }; spots[k][side].push(t); T.list.push(t);
  }
  const sets = []; KINDS.forEach((K, k) => { const geo = K.geo(), m0 = mat.clone(); m0.uniforms = mat.uniforms; m0.defines = { ...mat.defines, TOP: (K.h * 1.06).toFixed(1) }; for (const side of [-1, 1]) {
    const L = spots[k][side]; if (!L.length) continue; const g = geo.clone(), grow = new THREE.InstancedBufferAttribute(new Float32Array(L.length), 1); g.setAttribute('aGrow', grow); const m = new THREE.InstancedMesh(g, m0, L.length); L.forEach((t, i) => { m.setMatrixAt(i, M.compose(v(t.x, t.y, t.z), Q.setFromAxisAngle(UP, t.a), v(t.S, t.S, t.S))); t.set = (x) => { grow.array[i] = x; grow.needsUpdate = true; }; t.mesh = m; });
    m.frustumCulled = false; m.name = 'city'; m.visible = false; (side > 0 ? land.near : land.far).add(m); sets.push(m);
  } });
  T.reset = () => { for (const t of T.list) { t.g = t.to = 0; t.set(0); } for (const m of sets) m.visible = false; Object.assign(T, { count: 0, n: 0, wait: 0, near: 0, told: 0, up: false, spoke: false, eye: null }); };
  let due = 0, look = 0; const c = v(0, 0, 0);
  // The one you are looking at, if any.
  T.at = () => T.eye; T.reset();
  T.update = (dt) => {
    const up = G.phone.state === 'up'; if (up) { due += dt * 14; while (due > 1) { due--; const L = T.list.filter((t) => !t.to && t.s > me.s - 14 && t.s < me.s + 150); if (!L.length) break; const t = L[Math.floor(Math.pow(Math.random(), 1.4) * L.length)]; t.to = 1; t.mesh.visible = true; T.count++; } }
    if (T.up && !up) { T.n++; T.wait = 5.4; } T.up = up; if (!T.count) return; let near = 0;
    for (const t of T.list) { if (t.to > t.g) { t.g = Math.min(1, t.g + dt * t.v * (up ? 1.5 : 1)); t.set(smooth(t.g)); } if (t.g > 0.3) near = Math.max(near, 1 - Math.abs(t.s - me.s) / 90); } T.near = near;
    if (T.wait > 0 && T.count > 5 && (T.wait -= dt) <= 0) { if (captions.busy) T.wait = 0.5; else if (T.n < 3) captions.center(say(T.n === 1 ? LINES.city : LINES.city2), 5, { key: 'city' }); }
    const C = G.companion; if (!T.spoke && T.n && T.wait <= 0 && near > 0.4 && C.state === 'with' && !C.gone && C.dwell > 1.1 && C.dist < 9 && !captions.busy) { T.spoke = true; captions.near(() => C.over, say(LINES.fields, G.vars), 4.2, { kind: 'talk', key: 'person', up: 3 }); G.sound.call(C.chest); }
    if ((look -= dt) < 0) { look = 0.4; let best = 9; T.eye = null; for (const t of T.list) if (t.g > 0.6 && Math.abs(t.s - me.s) < 170) { const a = G.gazeAngle(c.set(t.x, t.h * 0.6, t.z)); if (a < best) { best = a; T.eye = [t.x, t.h * 0.6, t.z]; } } }
  };
  void clamp; void scene; return T;
}
