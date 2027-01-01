// Birds, fish and small wings.
import * as THREE from 'three';
import { painter, U } from './paint.js';
import { Build, v3, UP } from './shape.js';
import { MIX } from './air.js';
import { mid, half, onBank, heading } from './land.js';
import { mulberry32, lerp, clamp, smooth, rad } from './util.js';

const TAU = Math.PI * 2, angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// ---- how a wing beats ----
// An arm and a hand. The arm swings; the hand follows a little late, folds on the way up and spreads
// on the way down; the back edge gives way to the air; and every few beats the bird just glides.
// `sway` is how far out along the wing a point lies, 0 at the body, 1 at the tip.
export const WING = `
void flap(inout vec3 p, inout vec3 n, float u, float ph, float beat, float glide, float span){
  if (u < 0.001) { p.y -= 0.035 * span * beat * sin(ph) * glide; return; }
  float k = beat * mix(0.12, 1.0, glide), A = k * (0.1 + 0.66 * sin(ph)) + 0.1 * (1.0 - glide), B = k * (0.42 * sin(ph - 1.15) - 0.62 * max(0.0, cos(ph))) - 0.1 * (1.0 - glide);
  float s = sign(p.x), r = abs(p.x), w = 0.44 * span, a = min(r, w), b = max(r - w, 0.0), t = smoothstep(w - 0.1 * span, w + 0.12 * span, r), z = p.z;
  p.x = s * (cos(A) * a + cos(A + B) * b); p.y += sin(A) * a + sin(A + B) * b - z * u * 0.75 * k * cos(ph); p.z += u * u * span * 0.16 * k * max(0.0, cos(ph));
  float g = A + B * t; n = normalize(vec3(-s * sin(g) * n.y + cos(g) * n.x, cos(g) * n.y, n.z - 0.5 * u * k * cos(ph)));
}`;
const FLAP = (span) => ({ vhead: 'attribute float sway; attribute vec2 aPh; uniform float uBeat;' + WING, vert: `float gl = smoothstep(-0.35, 0.25, sin(uTime * 0.62 + aPh.x * 3.0)); flap(p, n, sway, uTime * aPh.y + aPh.x, uBeat, gl, ${span.toFixed(2)});` });
// Feathers laid side by side: long ones that open like fingers towards the tip, shorter ones near the
// body, and rows of small ones over their roots.
function feathers(B, { span, chord, n = 15, hand, inner, cover, sweepBack = 0.22 }) {
  const lead = (u) => v3(0.03 + u * span, 0.02 + 0.03 * Math.sin(u * Math.PI), -chord * 0.42 - 0.17 * span * Math.sin(u * 2.5) + u * u * sweepBack * span), W = (p) => clamp((Math.abs(p.x) - 0.03) / span);
  for (const s of [-1, 1]) {
    const V = (p, nn, c) => B.vert(v3(p.x * s, p.y, p.z), nn, 0, 0, c, W(p)), C = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; }, up = v3(0, 1, 0), face = (a, b, c) => (s > 0 ? B.i.push(a, c, b) : B.i.push(a, b, c));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.35) / n, tip = clamp((u - 0.52) / 0.48), fan = 1.28 * tip * tip * (3 - 2 * tip), root = lead(u * 0.97).add(v3(0, -0.004 - 0.003 * (i % 2), 0.02)), L = chord * lerp(1.0, 1.5, Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62)) * (u > 0.93 ? 0.82 : 1), d = v3(Math.sin(fan), 0, Math.cos(fan)), q = v3(d.z, 0, -d.x), wd = (span / n) * lerp(0.82, 0.56, tip), c = C(u > 0.5 ? hand : inner), dark = c.map((e) => e * 0.86), P = (t, e) => root.clone().addScaledVector(d, L * t).addScaledVector(q, e * wd).add(v3(0, -0.06 * t * t * chord, 0));
      const a = V(P(0, -0.7), up, dark), b = V(P(0, 0.7), up, dark), c0 = V(P(0.55, -1), up, c), c1 = V(P(0.55, 1), up, c), e0 = V(P(0.88, -0.7), up, c), e1 = V(P(0.88, 0.7), up, c), z = V(P(1, 0), up, dark); face(a, c0, b); face(b, c0, c1); face(c0, e0, c1); face(c1, e0, e1); face(e0, z, e1);
    }
    const M = 9; for (let k = 0; k < 2; k++) for (let i = 0; i < M; i++) { const c = C(cover), E = (u, t) => lead(u).add(v3(0, 0.012 + 0.018 * (1 - k) * (1 - t), t * chord * (0.55 - k * 0.22) * (1 - 0.35 * u))), u0 = i / M, u1 = (i + 1) / M, a = V(E(u0, 0), up, c), b = V(E(u1, 0), up, c), e = V(E(u0, 1 + 0.12 * (i % 2)), up, c), g = V(E(u1, 1 + 0.12 * ((i + 1) % 2)), up, c); face(a, e, b); face(b, e, g); }
  }
}
// A bird facing -z.
function bird({ body = '#fff', wing = body, tip = wing, inner = wing, cover = wing, span = 1, chord = 0.3, long = 0.5, neck = 0, neckCol = body, legs = 0, beak = '#d9a441', tail = 0.2, tailCol = body, crown = null, n = 15 }) {
  const B = new Build(), hz = -long * 0.5 - neck, y1 = neck ? 0.055 : 0.03; B.use(body).sweep([v3(0, -0.01, long * 0.5), v3(0, -0.012, long * 0.18), v3(0, 0, -long * 0.16), v3(0, 0.02, -long * 0.46)], [long * 0.035, long * 0.125, long * 0.15, long * (neck ? 0.055 : 0.1)], 9, { sub: 3 });
  if (neck) B.use(neckCol).sweep([v3(0, 0.015, -long * 0.4), v3(0, 0.05, -long * 0.5 - neck * 0.45), v3(0, y1, hz)], [long * 0.075, 0.024, 0.026], 7, { sub: 3 });
  B.use(neck ? neckCol : body).ball(0, y1, hz - 0.01, long * 0.075 + 0.012, { sz: 1.25, seg: 8 }).use(beak).tube(v3(0, y1 - 0.004, hz - 0.03 - long * 0.05), v3(0, y1 - 0.018, hz - 0.11 - long * 0.16), long * 0.022 + 0.005, 0.002, 5); if (crown) B.use(crown).ball(0, y1 + long * 0.045, hz - 0.012, long * 0.055, { sy: 0.6, seg: 8 }); if (neck) B.use('#ffffff').ball(0, y1 + 0.012, hz + 0.035, long * 0.06 + 0.012, { sy: 0.8, seg: 6 });
  for (let i = -2; i <= 2; i++) { const a = i * 0.16, d = v3(Math.sin(a), 0, Math.cos(a)), q = v3(d.z, 0, -d.x), o = v3(0, -0.005 - Math.abs(i) * 0.004, long * 0.38), w = long * 0.045, P = (t, e) => o.clone().addScaledVector(d, t).addScaledVector(q, e * w), T = tail + long * 0.12; B.use(tailCol).quad(P(0, -0.6), P(T * 0.8, -1), P(T * 0.8, 1), P(0, 0.6)).tri(P(T * 0.8, -1), P(T, 0), P(T * 0.8, 1)); }
  if (legs) for (const s of [-1, 1]) B.use('#2e2d33').sweep([v3(s * 0.022, -0.045, long * 0.24), v3(s * 0.02, -0.035, long * 0.5 + legs * 0.45), v3(s * 0.014, -0.05, long * 0.5 + legs)], [0.011, 0.008, 0.006], 5, { sub: 2 });
  B.part = 0; feathers(B, { span, chord, n, hand: tip, inner, cover }); return B.geo();
}
// A crow sitting on its post, facing -z: layered feathers with a little blue in the black, a heavy bill, a wet eye.
export function sittingCrow() {
  const body = new Build(), head = new Build(), jaw = new Build(), INK = ['#1d1b23', '#24212d', '#1c2230', '#262334']; let B = body;
  B.use('#1b1920').sweep([v3(0, 0.125, 0.2), v3(0, 0.165, 0.11), v3(0, 0.215, 0.0), v3(0, 0.285, -0.095), v3(0, 0.35, -0.135)], [0.03, 0.072, 0.102, 0.092, 0.06], 14, { sub: 4 });
  // one feather: root, tip, half its width; bent over the body, with a pale shaft
  const plume = (a, b, w, n, hex) => { const d = v3().subVectors(b, a), q = v3().crossVectors(d, n).normalize().multiplyScalar(w), P = (t, e, o = 0) => a.clone().addScaledVector(d, t).addScaledVector(q, e).addScaledVector(n, o); B.use(hex).quad(P(0, -0.55), P(0, 0.55), P(0.6, 1, -0.004), P(0.6, -1, -0.004)).quad(P(0.6, -1, -0.004), P(0.6, 1, -0.004), P(0.9, 0.62, -0.006), P(0.9, -0.62, -0.006)).tri(P(0.9, -0.62, -0.006), P(0.9, 0.62, -0.006), P(1, 0, -0.008)).use('#3a3846').quad(P(0.02, -0.05, 0.0025), P(0.02, 0.05, 0.0025), P(0.93, 0.03, -0.002), P(0.93, -0.03, -0.002)); };
  for (let i = -3; i <= 3; i++) plume(v3(i * 0.01, 0.15, 0.13), v3(i * 0.03, 0.0 - Math.abs(i) * 0.004, 0.475 - Math.abs(i) * 0.018), 0.024, v3(0, 0.93, 0.36), INK[(i + 3) % 4]);
  for (const s of [-1, 1]) {
    // the folded wing: long flight feathers first, then three rows of shorter ones laid over their roots
    const W = (u, v) => v3(s * (0.088 + 0.03 * Math.sin(Math.min(1, u * 1.25) * Math.PI) - 0.052 * u * u - 0.018 * v * (1 - v) * 0 + 0.012 * Math.sin(v * Math.PI)), lerp(0.315, 0.13, u) - v * lerp(0.13, 0.045, u), lerp(-0.1, 0.3, u)), N = (u, v) => v3(s * 0.94, 0.3 - v * 0.55, -0.1 + 0.2 * u).normalize();
    for (let i = 0; i < 7; i++) { const v = i / 6, a = W(0.34, 0.15 + v * 0.8), b = v3(s * (0.036 + 0.02 * v), 0.105 - v * 0.03, 0.43 - v * 0.22); plume(a, b, 0.021, N(0.6, v), INK[i % 4]); }
    for (let r = 0; r < 4; r++) for (let i = 0; i < 7 - r; i++) { const v = (i + 0.35 + (r % 2) * 0.3) / (7 - r), u0 = 0.36 - r * 0.115, a = W(u0, v).addScaledVector(N(u0, v), 0.004 + r * 0.0035), b = W(Math.min(1, u0 + 0.36 - r * 0.05), Math.min(1.05, v * 1.04)).addScaledVector(N(u0 + 0.3, v), 0.003 + r * 0.003); plume(a, b, 0.021 - r * 0.0012, N(u0, v), INK[(i + r) % 4]); }
    // leg: feathered thigh, scaled shin, four toes that hold on
    B.use('#1b1920').sweep([v3(s * 0.045, 0.17, 0.01), v3(s * 0.05, 0.115, 0.012), v3(s * 0.045, 0.07, 0.012)], [0.042, 0.03, 0.013], 8, { sub: 2 }).use('#35333b').tube(v3(s * 0.045, 0.08, 0.012), v3(s * 0.045, 0.012, 0.0), 0.0105, 0.0095, 7); for (const [a, l] of [[0, 0.062], [0.5, 0.054], [-0.5, 0.054], [Math.PI, 0.046]]) { const dx = Math.sin(a), dz = -Math.cos(a), o = v3(s * 0.045, 0.012, 0); B.sweep([o, v3(o.x + dx * l * 0.55, 0.02, dz * l * 0.55), v3(o.x + dx * l, 0.004, dz * l)], [0.0095, 0.0085, 0.006], 6, { sub: 2 }).use('#17161a').sweep([v3(o.x + dx * l, 0.004, dz * l), v3(o.x + dx * l * 1.28, -0.012, dz * l * 1.28)], [0.0055, 0.001], 5, { sub: 2 }).use('#35333b'); }
  }
  // breast and throat: small feathers that lie along the body, like tiles
  for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { const u = r / 5, a = ((i + (r % 2) * 0.5) / 8 - 0.5) * 2.6, R = lerp(0.062, 0.1, u) + 0.0015, c = v3(0, lerp(0.335, 0.215, u), lerp(-0.128, -0.005, u)), n = v3(Math.sin(a), 0, 0).addScaledVector(v3(0, -0.74, -0.67), Math.cos(a)).normalize(), o = c.clone().addScaledVector(n, R); plume(o, o.clone().add(v3(0, -0.026, 0.036)).addScaledVector(n, 0.003), 0.013, n, INK[(i + r) % 4]); }
  B = head;                                          // turns about the neck, 0.35 up and 0.13 forward of the feet
  B.use('#1b1920').sweep([v3(0, -0.02, 0.012), v3(0, 0.035, -0.012), v3(0, 0.07, -0.035)], [0.062, 0.058, 0.056], 12, { sub: 3 }).ball(0, 0.074, -0.04, 0.0625, { sz: 1.14, sy: 0.96, seg: 16 }); for (const s of [-1, 1]) B.use('#5a5662').ball(s * 0.05, 0.086, -0.07, 0.0135, { sx: 0.55, seg: 10 }).use('#08070a').ball(s * 0.0535, 0.086, -0.0715, 0.0108, { sx: 0.6, seg: 10 }).use('#f6f0e0').ball(s * 0.0585, 0.0905, -0.075, 0.0032, { seg: 6 });
  B.use('#2c2a31').sweep([v3(0, 0.075, -0.092), v3(0, 0.077, -0.135), v3(0, 0.068, -0.18), v3(0, 0.045, -0.212)], [0.029, 0.023, 0.0145, 0.002], 10, { sub: 3, wide: 0.72 }); for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.2; plume(v3(Math.sin(a) * 0.02, 0.09 - Math.abs(a) * 0.008, -0.088), v3(Math.sin(a) * 0.018, 0.093 - Math.abs(a) * 0.012, -0.142), 0.0055, v3(Math.sin(a), Math.cos(a), 0), INK[i % 4]); }
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 1.9; plume(v3(Math.sin(a) * 0.04, 0.045, -0.055 - Math.cos(a) * 0.03), v3(Math.sin(a) * 0.05, -0.045, -0.045 - Math.cos(a) * 0.035), 0.009, v3(Math.sin(a), 0, -Math.cos(a)), INK[i % 4]); }
  B = jaw; B.use('#24222a').sweep([v3(0, -0.002, 0), v3(0, -0.004, -0.045), v3(0, -0.006, -0.098)], [0.018, 0.0125, 0.0015], 9, { sub: 3, wide: 0.72 });     // hinged at the corner of the bill
  return [body.geo(), head.geo(), jaw.geo()];
}
// Folded paper: sharp creases on the body, but wings that bend a little, as thin paper does.
export function paperCrane(size = 1, colour = '#e9b23c', fine = 6) {
  const B = new Build().use(colour), p = (x, y, z) => v3(x * size, y * size, z * size);
  const top = p(0, 0.17, 0), f = p(0, 0, -0.2), b = p(0, 0, 0.2), l = p(-0.085, 0.0, 0), r = p(0.085, 0.0, 0), d = p(0, -0.11, 0);
  B.tri(f, r, top).tri(r, b, top).tri(b, l, top).tri(l, f, top).tri(r, f, d).tri(b, r, d).tri(l, b, d).tri(f, l, d);
  // neck and tail: narrow folds, each with a ridge along it; the head bent forward
  for (const [a, e, w] of [[p(0, 0.0, -0.1), p(0, 0.37, -0.37), 0.045], [p(0, 0.0, 0.1), p(0, 0.38, 0.45), 0.045]]) { const dir = v3().subVectors(e, a), q = v3(0, -dir.z, dir.y).normalize().multiplyScalar(0.05 * size); for (const s of [-1, 1]) { const m = p(s * w * 0.55, 0, 0), g = a.clone().add(m), h = [a.clone().add(q), g, e], i = [a.clone().sub(q), g, e]; if (s < 0) h.reverse(); else i.reverse(); B.tri(...h).tri(...i); } }
  B.tri(p(0, 0.37, -0.37), p(0.018, 0.325, -0.345), p(0, 0.27, -0.5)).tri(p(-0.018, 0.325, -0.345), p(0, 0.37, -0.37), p(0, 0.27, -0.5)).tri(p(0.018, 0.325, -0.345), p(-0.018, 0.325, -0.345), p(0, 0.27, -0.5));
  const c = new THREE.Color(colour), N = fine, span = 0.6; for (const s of [-1, 1]) {
    const P = (u, e) => p(s * u * span, 0.1 + 0.05 * Math.sin(u * 2.6) + (Math.abs(e) < 0.01 ? 0.014 * (1 - u) : 0), e * lerp(0.155, 0.006, Math.pow(u, 0.92)) + 0.07 * u * u - 0.03 * Math.sin(u * Math.PI));
    for (const h of [-1, 1]) for (let i = 0; i < N; i++) { const q = [[i / N, h < 0 ? -1 : 0], [i / N, h < 0 ? 0 : 1], [(i + 1) / N, h < 0 ? 0 : 1], [(i + 1) / N, h < 0 ? -1 : 0]], v = q.map(([u, e]) => P(u, e)), nn = v3().subVectors(v[1], v[0]).cross(v3().subVectors(v[3], v[0])).normalize(); if (nn.y < 0) nn.negate(); const t = h < 0 ? 1.06 : 0.94, k = v.map((a, j) => B.vert(a, nn, 0, 0, [c.r * t, c.g * t, c.b * t], q[j][0] * 0.999 + 0.0005)); s > 0 ? B.i.push(k[0], k[1], k[2], k[0], k[2], k[3]) : B.i.push(k[0], k[2], k[1], k[0], k[3], k[2]); }
  }
  return B.geo();
}

const phases = (g, n, rng, f0, f1) => g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, () => [rng() * TAU, lerp(f0, f1, rng())]).flat()), 2));

// Birds that wheel round a point, worked out by the graphics card. amount: how many of them are there.
function wheel(geo, n, { span = 0.6, r = [6, 30], h = [4, 16], speed = 0.35, beat = 0.8, f = [7, 10], frag = '', scale = [0.8, 1.2] }) {
  const rng = mulberry32(n), uni = { uBeat: { value: beat }, uAmt: { value: 0 }, uC: { value: v3() }, uSpread: { value: 1 } }, M = new THREE.Matrix4(); phases(geo, n, rng, ...f);
  const mat = painter({
    pop: 0, side: THREE.DoubleSide, uniforms: uni, vhead: FLAP(span).vhead + 'uniform float uAmt, uSpread; uniform vec3 uC;', vert: FLAP(span).vert,
    world: `
    vec3 sd = instanceMatrix[3].xyz; float k = fract(sd.x * 91.7 + sd.y * 47.3), on = step(k + 0.001, uAmt);
    float a = sd.x * 6.2832 + uTime * ${speed.toFixed(2)} * (0.7 + 0.6 * k) * (k > 0.18 ? 1.0 : -1.0), rr = mix(${r[0].toFixed(1)}, ${r[1].toFixed(1)}, sd.y) * uSpread * (1.0 + 0.25 * sin(uTime * 0.5 + k * 30.0));
    vec3 c = uC + vec3(cos(a) * rr, mix(${h[0].toFixed(1)}, ${h[1].toFixed(1)}, sd.z) * uSpread + 1.4 * sin(uTime * 0.7 + k * 50.0), sin(a) * rr), fw = normalize(vec3(-sin(a), 0.12 * cos(uTime * 0.7 + k * 50.0), cos(a)) * (k > 0.18 ? 1.0 : -1.0));
    vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw); float bk = 0.35; vec3 r2 = rt * cos(bk) - up * sin(bk), u2 = up * cos(bk) + rt * sin(bk);
    float sc = mix(${scale[0].toFixed(2)}, ${scale[1].toFixed(2)}, k) * on; w.xyz = c + (r2 * p.x + u2 * p.y - fw * p.z) * sc; vN = normalize(r2 * n.x + u2 * n.y - fw * n.z);`,
    frag,
  });
  const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(rng(), rng(), rng())); m.frustumCulled = false; m.visible = false; m.name = 'flock';
  return { mesh: m, c: uni.uC.value, spread: uni.uSpread, set(v) { uni.uAmt.value = v; m.visible = v > 0.001; } };
}

export function createFauna(land, water) {
  const root = new THREE.Group(), rng = mulberry32(404), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = v3(), K = v3();
  const beat = { value: 0.9 }, plumage = (span) => painter({ pop: 0, side: THREE.DoubleSide, uniforms: { uBeat: beat }, ...FLAP(span), frag: 'lit = 0.6; dens = clamp((0.98 - lum(col)) * 0.9, 0.03, 0.9);' });
  const birds = (geo, n, f0, f1, span) => { const g = geo; phases(g, n, rng, f0, f1); const m = new THREE.InstancedMesh(g, plumage(span), n); m.frustumCulled = false; m.name = 'birds'; root.add(m); return m; };

  // Red-crowned cranes: they stand in the shallows until you come near. One with its head up, one looking for fish.
  const flying = bird({ body: '#ffffff', tip: '#ffffff', inner: '#26242b', cover: '#ffffff', span: 0.98, chord: 0.3, long: 0.6, neck: 0.42, neckCol: '#2a2830', legs: 0.42, beak: '#8f8a5a', tail: 0.08, crown: '#d8301f', n: 19 });
  const stand = (feed) => { const B = new Build().use('#ffffff'), Y = 0.86, neck = feed ? [v3(0, Y + 0.05, -0.24), v3(0, Y + 0.02, -0.44), v3(0, Y - 0.26, -0.52), v3(0, Y - 0.52, -0.5)] : [v3(0, Y + 0.05, -0.22), v3(0, Y + 0.2, -0.33), v3(0, Y + 0.42, -0.25), v3(0, Y + 0.6, -0.27)], h = neck[3];
    B.sweep([v3(0, Y - 0.06, 0.34), v3(0, Y - 0.02, 0.12), v3(0, Y, -0.1), v3(0, Y + 0.06, -0.27)], [0.06, 0.145, 0.15, 0.055], 11, { sub: 3 }); for (const s of [-1, 1]) B.sweep([v3(s * 0.1, Y + 0.05, -0.14), v3(s * 0.13, Y + 0.02, 0.08), v3(s * 0.08, Y - 0.05, 0.33)], [0.05, 0.085, 0.03], 8, { sub: 3, wide: 0.55 });
    B.use('#26242b'); for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.026; B.sweep([v3(x * 0.8, Y + 0.02, 0.24), v3(x * 1.5, Y - 0.03, 0.42), v3(x * 1.9, Y - 0.17 - 0.02 * (i % 3), 0.5 + 0.03 * (i % 2))], [0.022, 0.028, 0.006], 5, { sub: 2 }); }
    B.use('#2a2830').sweep(neck, [0.055, 0.036, 0.028, 0.026], 8, { sub: 4 }).use('#ffffff').ball(h.x, h.y + 0.02, h.z + 0.03, 0.037, { seg: 8 }).use('#2a2830').ball(h.x, h.y + (feed ? -0.03 : 0.02), h.z - (feed ? 0 : 0.03), 0.034, { sz: 1.2, seg: 8 }).use('#d8301f').ball(h.x, h.y + (feed ? -0.03 : 0.05), h.z - 0.022, 0.026, { sy: 0.7, seg: 8 }).use('#8f8a5a').tube(v3(0, h.y + (feed ? -0.05 : 0.015), h.z - (feed ? 0.0 : 0.055)), v3(0, h.y - (feed ? 0.24 : 0.005), h.z - (feed ? 0.05 : 0.24)), 0.013, 0.003, 6);
    B.use('#2e2d33'); for (const s of [-1, 1]) { const z = s * 0.05 + 0.02; B.sweep([v3(s * 0.045, Y - 0.1, 0.05), v3(s * 0.045, 0.46, z + 0.05), v3(s * 0.045, -0.1, z)], [0.022, 0.013, 0.01], 6, { sub: 2 }).ball(s * 0.045, 0.46, z + 0.045, 0.017, { seg: 6 }); for (const a of [-0.5, 0, 0.5]) B.tube(v3(s * 0.045, 0.012, z), v3(s * 0.045 + Math.sin(a) * 0.1, 0.004, z - Math.cos(a) * 0.1), 0.007, 0.004, 4); } return B.geo(); };
  const egrets = []; for (const [s0, side, n] of [[21, -1, 7], [246, -1, 4], [388, 1, 3]]) for (let i = 0; i < n; i++) { const p = onBank(s0 + rng() * 9 - 4, -0.4 - rng() * 2.2, side); egrets.push({ s: s0, x: p.x, y: Math.max(-0.05, p.y), z: p.z, yaw: rng() * TAU, up: false, t: 0, dir: rng() * 0.9 - 0.45, v: 5 + rng() * 1.6, sz: 0.92 + rng() * 0.2, feed: rng() < 0.45 }); }
  const standM = painter({ side: THREE.DoubleSide, frag: 'lit = 0.6; dens = clamp((0.98 - lum(col)) * 0.9, 0.03, 0.9);' }), eS = [false, true].map((feed) => { const m = new THREE.InstancedMesh(stand(feed), standM, egrets.length); m.frustumCulled = false; m.name = 'cranes'; root.add(m); return m; }), eF = birds(flying, egrets.length, 6.6, 8.2, 0.98);
  // Geese in autumn, on their way.
  const geese = birds(bird({ body: '#5b4641', wing: '#54423f', tip: '#2c2526', cover: '#7a6258', neckCol: '#3a2d2b', span: 1.0, chord: 0.3, long: 0.8, neck: 0.42, beak: '#2c2526', tail: 0.12, tailCol: '#f0e6da' }), 26, 5, 6.2, 1.0), V = { x: -170, on: false };
  // Dark birds and gold ones.
  const crow = () => bird({ body: '#1d1b22', wing: '#232028', tip: '#121116', cover: '#2c2a35', span: 0.52, chord: 0.2, long: 0.42, beak: '#3a3638', tail: 0.14, n: 11 });
  const crows = wheel(crow(), 170, { span: 0.52, r: [5, 26], h: [4.5, 17], speed: 0.42, f: [8, 12], frag: 'own = 1.0; lit = 0.3; line = 0.0;', scale: [0.9, 1.7] });
  const cranes = wheel(paperCrane(1, '#e9b23c', 4), 420, { span: 0.6, r: [4, 80], h: [3, 46], speed: 0.16, beat: 0.75, f: [3.5, 5.5], frag: 'own = 1.0; lit = 0.35; col = mix(vec3(0.95, 0.72, 0.25), vec3(1.0, 0.9, 0.6), smoothstep(-0.2, 0.9, N.y)); glow = vec3(0.25, 0.16, 0.03) * (1.0 + uNight);', scale: [0.8, 1.8] });
  root.add(crows.mesh, cranes.mesh);
  // Butterflies in spring, dragonflies in summer.
  const small = (n, geo, s0, s1, d0, d1, h, sz, beatK) => {
    const rg = mulberry32(n + 3); phases(geo, n, rg, 16, 26);
    const mat = painter({ pop: 0, side: THREE.DoubleSide, uniforms: { uBeat: { value: beatK } }, vhead: 'attribute float sway; attribute vec2 aPh; uniform float uBeat;', vert: 'float fl = sin(uTime * aPh.y + aPh.x); p.y += sway * abs(p.x) * fl * uBeat; p.x *= 1.0 - sway * 0.14 * fl * fl;', frag: 'lit = 0.4; dens = 0.45;',
      world: 'vec3 ro = instanceMatrix[3].xyz; float j = aPh.x, tt = uTime * 0.55 + j * 9.0; vec3 of = vec3(sin(tt) + 0.5 * sin(tt * 2.3 + j), 0.35 * sin(tt * 1.7) + 0.25 * sin(tt * 3.1), cos(tt * 0.8) + 0.5 * cos(tt * 1.9)) * vec3(1.6, 0.8, 1.6); float ya = tt * 0.9 + sin(tt); vec3 q = p; q.xz = mat2(cos(ya), -sin(ya), sin(ya), cos(ya)) * q.xz; w.xyz = ro + of * step(0.01, upright(-ro.z, 16.0, 20.0)) + q * upright(-ro.z, 16.0, 20.0);' });
    const m = new THREE.InstancedMesh(geo, mat, n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const p = onBank(lerp(s0, s1, rg()), lerp(d0, d1, rg()), rg() < 0.5 ? -1 : 1); m.setMatrixAt(i, M.makeTranslation(p.x, Math.max(0, p.y) + lerp(h[0], h[1], rg()), p.z)); m.setColorAt(i, c.set(sz[Math.floor(rg() * sz.length)])); }
    m.frustumCulled = false; m.name = 'wings'; root.add(m); land.bins.push([m, s0, s1]);
  };
  small(70, (() => { const B = new Build().use('#fff', 1); for (const s of [-1, 1]) { const q = [v3(0, 0, -0.03), v3(0, 0, 0.03), v3(s * 0.05, 0, 0.055), v3(s * 0.075, 0, -0.05)]; if (s < 0) q.reverse(); B.quad(...q); } return B.geo(); })(), -20, 104, 0, 12, [0.6, 2], ['#f6c945', '#ffffff', '#f08a5a', '#7fb7d8'], 1.3);
  small(60, (() => { const B = new Build().use('#fff', 0).tube(v3(0, 0, -0.03), v3(0, 0, 0.12), 0.007, 0.004, 5); B.use('#eafcff', 1); for (const s of [-1, 1]) for (const z of [-0.02, 0.012]) { const q = [v3(0, 0.004, z - 0.008), v3(0, 0.004, z + 0.01), v3(s * 0.085, 0.004, z + 0.016), v3(s * 0.085, 0.004, z - 0.012)]; if (s < 0) q.reverse(); B.quad(...q); } return B.geo(); })(), 108, 210, -6, 1, [0.4, 1.5], ['#d8402c', '#2f8f86', '#3b6fa8'], 0.5);

  // Koi: they come to whoever is walking on the water.
  const NK = 22, FIRST_KOI = 4, fish = (() => {
    const B = new Build(), N = 12, w = (u) => 0.085 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)), 0.75) * (1 - 0.45 * u);
    const V = (x, z, u, e, part) => B.vert(v3(x, 0, z), UP, u, e, [1, 1, 1], part);
    for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, z0 = -0.3 + u0 * 0.6, z1 = -0.3 + u1 * 0.6, a = V(-w(u0), z0, u0, 0, u0), b = V(w(u0), z0, u0, 1, u0), c = V(-w(u1), z1, u1, 0, u1), d = V(w(u1), z1, u1, 1, u1); B.i.push(a, c, b, b, c, d); }
    for (const s of [-1, 1]) { const a = V(0, 0.27, 1, 0.5, 1), b = V(s * 0.1, 0.46, 1.4, s > 0 ? 1 : 0, 1.6), c = V(0, 0.38, 1.3, 0.5, 1.4); B.i.push(a, c, b); const e = V(s * 0.05, -0.12, 0.3, s > 0 ? 1 : 0, 0.3), f = V(s * 0.15, -0.02, 0.4, s > 0 ? 1 : 0, 0.4), g = V(s * 0.05, -0.04, 0.4, 0.5, 0.35); B.i.push(e, g, f); }
    return B.geo();
  })();
  phases(fish, NK, rng, 5, 8);
  const koiM = painter({ pop: 0, side: THREE.DoubleSide, vhead: 'attribute float sway; attribute vec2 aPh; varying vec2 vF; varying float vPh;', fhead: 'varying vec2 vF; varying float vPh;', vert: 'p.x += sin(uTime * aPh.y + aPh.x + p.z * 7.0) * 0.05 * sway * sway; vF = uv; vPh = aPh.x;',
    frag: `float k = nl(vF * vec2(0.55, 0.35) + vPh).r, d2 = nl(vF * vec2(0.8, 0.5) + vPh * 1.7).g; vec3 red = mix(vec3(0.93, 0.28, 0.12), vec3(0.98, 0.62, 0.15), step(4.6, vPh)); col = mix(vec3(1.0, 0.98, 0.94), red, smoothstep(0.47, 0.53, k)); col = mix(col, vec3(0.12, 0.12, 0.16), smoothstep(0.66, 0.7, d2) * step(vPh, 2.4)); lit = 0.3; dens = 0.5 * smoothstep(0.47, 0.53, k) + 0.12; alpha = 0.86 * smoothstep(1.55, 1.2, vF.x);`,
    end: 'gl_FragColor.a = alpha * (1.0 - air);', ...MIX });
  const koi = new THREE.InstancedMesh(fish, koiM, NK); koi.frustumCulled = false; koi.name = 'koi'; koi.renderOrder = 2; koi.count = FIRST_KOI; root.add(koi);
  const F = Array.from({ length: NK }, (_, i) => ({ x: 0, z: 0, a: rng() * TAU, r: 1.1 + (i / NK) * 4.6, w: (rng() < 0.5 ? -1 : 1) * (0.25 + rng() * 0.3), o: rng() * TAU, v: 0, sz: 0.75 + rng() * 0.7, jump: 0 }));
  let placed = false, koiTime = 0, koiPopulation = FIRST_KOI, koiDistance = 0;

  const fauna = { root, crows, cranes, geese: V, egrets, koi: F, beat };
  fauna.flush = (group) => { for (const e of egrets) if (e.s === group && !e.up) { e.up = true; e.t = -rng() * 0.7; } };
  // Begin each life with a little school. Only visible, fully emerged fish can jump.
  fauna.resetKoi = () => {
    koiTime = koiDistance = 0; koiPopulation = FIRST_KOI; koi.count = FIRST_KOI; placed = false;
    for (const f of F) { f.jump = 0; f.wet = false; f.v = 0; }
  };
  fauna.jump = () => { const f = F[Math.floor(rng() * Math.floor(koiPopulation))]; if (f.jump <= 0) f.jump = 1; return f; };
  fauna.update = (dt, t, me, onWater, from, to, exploring = false) => {
    // egrets
    egrets.forEach((e, i) => {
      const here = e.s > from - 10 && e.s < to; let a = here && !e.up ? e.sz : 0, b = 0;
      if (e.up && here) { e.t += dt; if (e.t < 0) a = e.sz; else if (e.t < 17) {   // a few running steps, a leap, and then the long easy beat of big wings
        b = e.sz * 1.15; const q = e.t, run = q - (1 - Math.exp(-q * 1.1)) / 1.1, turn = e.dir + 0.32 * Math.sin(q * 0.3), y0 = e.yaw0 ??= -e.yaw, yaw = y0 + angle(turn - y0) * (1 - Math.exp(-q * 1.5)), up = 11 * (1 - Math.exp(-Math.max(0, q - 0.35) * 0.26)); P.set(e.x + Math.sin(turn) * run * e.v, e.y + 0.8 + up + 0.35 * Math.sin(q * 0.9 + i) * Math.min(1, q * 0.4), e.z - Math.cos(turn) * run * e.v); E.set(0.34 * Math.exp(-Math.pow((q - 1.1) * 0.8, 2)) + 0.06, -yaw, -0.16 * Math.cos(q * 0.3 + i * 0.4) * Math.min(1, q * 0.3)); } }
      if (b) eF.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), K.setScalar(b))); else eF.setMatrixAt(i, M.makeScale(0, 0, 0));
      eS.forEach((m, k) => m.setMatrixAt(i, M.compose(P.set(e.x, e.y, e.z), Q.setFromEuler(E.set(0, e.yaw + 0.25 * Math.sin(t * 0.3 + i), 0)), K.setScalar(!!k === e.feed ? a : 0))));
    });
    for (const m of [...eS, eF]) m.instanceMatrix.needsUpdate = true;
    // geese
    if (V.on) V.x += 9 * dt; geese.visible = V.on && V.x < 260;
    if (geese.visible) { for (let i = 0; i < 26; i++) { const g = i < 15 ? 0 : 1, k = g ? i - 15 : i, side = k % 2 ? 1 : -1, n = Math.ceil(k / 2); P.set(V.x - n * 2.3 - g * 46, 44 + g * 11 + n * 0.25 + 0.7 * Math.sin(t * 0.8 + i), -(V.s + 118) + side * n * 1.9 - g * 24); geese.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(0, -Math.PI / 2, 0.06 * Math.sin(t + i))), K.setScalar(1.7))); } geese.instanceMatrix.needsUpdate = true; }
    // koi
    const s = -me.z;
    // Time spent in the painting and the farthest point reached both grow the school.
    // Hold the opening sparse, then ease in at most one new fish every three seconds.
    if (exploring) {
      koiTime += dt; koiDistance = Math.max(koiDistance, s);
      const target = Math.min(NK, FIRST_KOI + Math.max(0, (koiTime - 5) / 7, (koiDistance - 12) / 11));
      koiPopulation = Math.min(target, koiPopulation + dt / 3);
    }
    koi.count = Math.ceil(koiPopulation);
    F.forEach((f, i) => {
      f.o += f.w * dt * 0.8; const home = onWater ? me : null, r = f.r * (1 + 0.2 * Math.sin(t * 0.4 + i));
      let tx, tz; if (home) { tx = me.x + Math.cos(f.o) * r; tz = me.z + Math.sin(f.o) * r - 1.2; } else { const q = s + Math.sin(f.o * 0.5 + i) * 14; tx = mid(q) + Math.sin(i * 2.4 + t * 0.1) * (half(q) - 3); tz = -q; }
      if (!placed || Math.hypot(tx - f.x, tz - f.z) > 40) { f.x = tx; f.z = tz; }
      const o = f.x - mid(-f.z), lim = half(-f.z) - 1.2; if (Math.abs(o) > lim) f.x = mid(-f.z) + Math.sign(o) * lim;
      const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, -dz); let da = ((want - f.a + Math.PI * 3) % TAU) - Math.PI; f.a += clamp(da, -2.6 * dt, 2.6 * dt); f.v += (clamp(d * 1.3, 0.35, 4.2) - f.v) * Math.min(1, dt * 2);
      f.x += Math.sin(f.a) * f.v * dt; f.z -= Math.cos(f.a) * f.v * dt;
      let y = 0.014, tilt = 0; if (f.jump > 0) { f.jump -= dt * 0.95; const u = 1 - f.jump; y += Math.sin(Math.PI * clamp(u)) * 0.85; tilt = Math.cos(Math.PI * clamp(u)) * 1.1; if (f.jump <= 0 || (u > 0.02 && !f.wet)) { water.ring(f.x, f.z, 0.9); f.wet = f.jump > 0; } if (f.jump <= 0) f.wet = false; }
      koi.setMatrixAt(i, M.compose(P.set(f.x, y, f.z), Q.setFromEuler(E.set(tilt, -f.a, 0)), K.setScalar(f.sz * smooth(koiPopulation - i))));
    });
    placed = true; koi.instanceMatrix.needsUpdate = true;
  };
  return fauna;
}
