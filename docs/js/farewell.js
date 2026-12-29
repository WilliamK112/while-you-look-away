// The end of the road. The nearer the reeds, the lighter you are: first the fingertips, then the hands,
// then all of it comes off as gold dust, and the wind takes it over to the ones who stay.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { built, PART } from './town.js';
import { painter, U } from './paint.js';
import { mid } from './land.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, damp, deg, lerp, mulberry32, rad, smooth, TOUCH } from './util.js';

const ROBE = '#4a4f7a', TRIM = '#f4eee0', SASH = '#c8402e', SKIN = '#eec7a3', TAU = Math.PI * 2;

// An old hand, held open: palm up, fingers a little curled. The wrist lies at 0 and the fingers point along -z. k: 1 right, -1 left.
function hand(B, k) {
  B.use(SKIN).sweep([v3(0, 0.002, 0.13), v3(0, 0.001, 0.05), v3(0, 0, -0.008)], [0.026, 0.0215, 0.0185], 14, { sub: 4, wide: 1.4 });
  B.sweep([v3(0, 0, 0.002), v3(0, 0, -0.03), v3(k * 0.001, 0.0005, -0.062), v3(k * 0.001, 0.003, -0.09)], [0.0165, 0.0165, 0.0148, 0.0108], 20, { sub: 5, wide: 2.45 });
  B.ball(k * 0.0245, 0.0075, -0.034, 0.0155, { sx: 0.95, sy: 0.75, sz: 1.75, seg: 14 }).ball(-k * 0.0245, 0.005, -0.034, 0.0135, { sx: 0.9, sy: 0.75, sz: 2.0, seg: 14 });
  // fingers: where they begin, how they spread, how long each bone is
  for (const [x, z, y, fan, curl, L] of [[0.0285, -0.087, 0.0015, 0.13, 0.2, [0.039, 0.025, 0.019]], [0.0095, -0.093, 0.0005, 0.03, 0.17, [0.044, 0.029, 0.021]], [-0.0098, -0.0895, 0.001, -0.07, 0.24, [0.041, 0.027, 0.02]], [-0.0275, -0.081, 0.003, -0.2, 0.34, [0.032, 0.02, 0.017]]]) {
    const p = v3(k * x, y, z), P = [p.clone().add(v3(-k * Math.sin(fan) * 0.014, -0.001, 0.014)), p.clone()]; let a = curl * 0.35; L.forEach((l, i) => { P.push(P[P.length - 1].clone().add(v3(k * Math.sin(fan) * Math.cos(a) * l, Math.sin(a) * l, -Math.cos(fan) * Math.cos(a) * l))); a += curl * (i ? 1.0 : 1.5); });
    B.use(SKIN).sweep(P, [0.0092, 0.0096, 0.0086, 0.0077, 0.006], 11, { sub: 5 });
    for (const [i, r] of [[1, 0.0094], [2, 0.0085], [3, 0.0075]]) { const c = P[i], w = r * 0.8; B.use('#c08a68', 8).sweep([-1, 0, 1].map((e) => v3(c.x + e * w * Math.cos(fan), c.y + r * (e ? 0.62 : 0.985), c.z + e * k * w * Math.sin(fan))), [0.0002, 0.0006, 0.0002], 4, { sub: 3 }); }
  }
  B.use(SKIN).sweep([v3(k * 0.022, 0.004, -0.018), v3(k * 0.043, 0.0095, -0.046), v3(k * 0.0585, 0.017, -0.073), v3(k * 0.064, 0.025, -0.097)], [0.0135, 0.0122, 0.0102, 0.0072], 12, { sub: 5 });
  // the lines of the palm: heart, head, and the long one round the thumb
  const crease = (L) => B.use('#a8714f', 7).sweep(L.map(([x, y, z]) => v3(k * x, y, z)), L.map((_, i) => (i === 0 || i === L.length - 1 ? 0.0004 : 0.0011)), 5, { sub: 5, wide: 1.5 });
  crease([[-0.036, 0.0108, -0.071], [-0.012, 0.0142, -0.0715], [0.011, 0.0135, -0.079], [0.0195, 0.0118, -0.087]]); crease([[0.035, 0.0098, -0.066], [0.012, 0.0145, -0.058], [-0.014, 0.0152, -0.049], [-0.032, 0.0118, -0.041]]);
  crease([[0.0345, 0.0102, -0.0655], [0.016, 0.0150, -0.053], [0.0065, 0.0163, -0.031], [0.0085, 0.0165, -0.008]]);
}
// The sleeve falls back from the wrist, wide and heavy.
function arm(k) {
  const B = new Build(); hand(B, k);
  B.use(ROBE, 3).sweep([v3(k * 0.1, -0.30, 0.40), v3(k * 0.055, -0.17, 0.29), v3(k * 0.012, -0.04, 0.17), v3(0, -0.008, 0.066)], [0.105, 0.1, 0.088, 0.074], 26, { sub: 6, droop: [0.1, 0.25, 0.7, 1.15], cuff: [TRIM, new THREE.Color(ROBE).multiplyScalar(0.42), 0.17] });
  return B.geo();
}
// What you see of yourself when you look down.
function robe() {
  const B = new Build(); B.fine = 1.6; const Z = 0.14;
  return B.at(0, 0, Z, 0, () => {
    B.use('#3a2b2b').ball(0.085, 0.045, -0.19, 0.055, { sz: 1.9, sy: 0.75 }).ball(-0.085, 0.045, -0.17, 0.055, { sz: 1.9, sy: 0.75 });
    B.use(ROBE, PART.robe).lathe([[0.27, 0.05], [0.285, 0.09], [0.245, 0.4], [0.195, 0.72], [0.16, 0.95]], 30, { flat: 0.86 }).use(ROBE).lathe([[0.16, 0.94], [0.18, 1.08], [0.19, 1.2], [0.165, 1.3], [0.1, 1.355]], 26, { flat: 0.78 }).use(SASH).lathe([[0.168, 0.93], [0.177, 0.98], [0.17, 1.04]], 26, { flat: 0.86 });
    for (const [s, o] of [[1, 0], [-1, 0.012]]) B.use(TRIM).sweep([v3(s * 0.085, 1.34, -0.03), v3(s * 0.075, 1.29, -0.09 - o), v3(s * 0.03, 1.2, -0.145 - o), v3(-s * 0.055, 1.07, -0.143 - o)], [0.013, 0.017, 0.018, 0.016], 8, { sub: 4, wide: 1.5 });
    B.use(SASH).ball(0.05, 0.985, -0.155, 0.032, { sx: 1.4, seg: 10 }); for (const [x, y, z] of [[0.02, 0.6, -0.225], [0.09, 0.53, -0.225]]) B.sweep([v3(0.05, 0.975, -0.155), v3((x + 0.05) / 2, 0.8, -0.2), v3(x, y, z)], [0.014, 0.02, 0.012], 6, { sub: 3, wide: 1.5 });
  }).geo();
}

export function createFarewell(G) {
  const { scene, walk, captions, sound, engine } = G, me = walk.me, rng = mulberry32(80), F = { on: false, u: 0, t: 0, gone: 0 };
  // ---- a body that comes apart: k says in which order, the noise says where exactly ----
  const gone = { value: -0.4 }, pulse = { value: 0 }, key = { value: v3(0, 1, 0) };
  const skin = (order) => painter({
    pop: 0, alphaToCoverage: true, side: THREE.DoubleSide, uniforms: { uGone: gone, uPulse: pulse, uKey: key }, vhead: 'attribute float sway; varying float vP; varying vec3 vL;', vert: `vL = p; vP = sway; vK = ${order};`, fhead: 'varying float vP; varying vec3 vL; uniform float uGone, uPulse; uniform vec3 uKey;',
    frag: `
    vec4 n0 = nz(vL.xy * 3.3 + vL.z * 2.1), n1 = nz(vL.zx * 9.7 + vL.y * 6.3); float e = vK + (n0.g - 0.5) * 0.42 + (n1.r - 0.5) * 0.34 - uGone; if (e < 0.0) discard;
    float rim = smoothstep(0.085, 0.0, e), soon = smoothstep(0.5, 0.0, e); own = 1.0; col = vC; lit = 0.35; { float w = dot(N, normalize(uKey)); col *= mix(mix(vec3(0.62, 0.5, 0.56), vec3(0.9, 0.8, 0.78), smoothstep(-0.35, 0.12, w)), vec3(1.05, 1.0, 0.95), smoothstep(0.1, 0.55, w + (n0.r - 0.5) * 0.2)); }
    if (vP > 6.5 && vP < 7.5) { col = mix(col, vec3(1.0, 0.8, 0.4), uPulse); glow += vec3(1.0, 0.66, 0.24) * uPulse * 0.9; line = 0.0; }
    else if (vP > 7.5) line = 0.0;
    else if (vP > 2.5) { float a = vUv.x * 7.0 + 0.32 * sin(vUv.y * 3.6 + vUv.x * 9.0), fo = abs(fract(a) - 0.5) * 2.0, wd = mix(0.05, 0.2, smoothstep(0.2, 1.0, vUv.y)); col *= 0.8 + 0.3 * smoothstep(0.0, 0.75, fo); line = (1.0 - smoothstep(wd * 0.35, wd, fo)) * 0.32 * smoothstep(0.1, 0.5, vUv.y); }
    else if (vP > 0.5) { float fold = abs(fract(vUv.x * 9.0 + 0.06 * sin(vUv.y * 9.0)) - 0.5); line = smoothstep(0.4, 0.5, fold) * 0.3; }
    col = mix(col, vec3(1.0, 0.78, 0.4), soon * 0.45); glow += vec3(1.0, 0.7, 0.28) * (rim * 1.2 + soon * soon * 0.3); lineK = 1.0 - 0.6 * soon; float cov = 1.0 - 0.5 * smoothstep(0.24, 0.0, e);`, end: 'gl_FragColor.a *= cov;',
  });
  const armM = [0.24, 0].map((late) => skin(`clamp((p.z + 0.2) / 0.44, 0.0, 1.0) + ${late.toFixed(2)}`)), bodyM = skin('clamp(p.y / 1.34, 0.0, 1.0) * 0.9 + 0.08');
  const root = new THREE.Group(), part = (geo, mat) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.visible = false; o.name = 'self'; root.add(o); return o; }; scene.add(root);
  const arms = [1, -1].map((k, i) => part(arm(k), armM[i])), body = part(robe(), bodyM); arms.forEach((a, i) => { a.k = i ? -1 : 1; });
  // Grains lie on the skin, and leave when their part of it goes.
  const grains = []; for (const [o, n] of (TOUCH ? [[arms[0], 700], [arms[1], 700], [body, 500]] : [[arms[0], 2100], [arms[1], 2100], [body, 1300]])) {
    const P = o.geometry.attributes.position, I = o.geometry.index, N = I.count / 3, A = [v3(), v3(), v3()], area = []; let sum = 0;
    for (let i = 0; i < N; i++) { A.forEach((q, j) => q.fromBufferAttribute(P, I.getX(i * 3 + j))); const z = o === body ? 1 : lerp(3.2, 0.5, smooth((A[0].z + 0.1) / 0.3)); sum += A[1].sub(A[0]).cross(A[2].sub(A[0])).length() * z; area.push(sum); }
    for (let i = 0; i < n; i++) { const r = rng() * sum; let a = 0, b = N - 1; while (a < b) { const m = (a + b) >> 1; if (area[m] < r) a = m + 1; else b = m; } A.forEach((q, j) => q.fromBufferAttribute(P, I.getX(a * 3 + j))); const u = Math.sqrt(rng()), v = rng(), p = A[0].clone().multiplyScalar(1 - u).addScaledVector(A[1], u * (1 - v)).addScaledVector(A[2], u * v); grains.push({ o, p, k: (o === body ? clamp(p.y / 1.34) * 0.9 + 0.08 : clamp((p.z + 0.2) / 0.44) + (o === arms[0] ? 0.24 : 0)) + (rng() - 0.5) * 0.4 }); }
  }
  grains.sort((a, b) => a.k - b.k);

  // ---- the dust itself ----
  const MAX = TOUCH ? 1400 : 4200, pos = new Float32Array(MAX * 3), dat = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), life = new Float32Array(MAX), age = new Float32Array(MAX).fill(9), geo = new THREE.BufferGeometry(); let head = 0;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); geo.setAttribute('dat', new THREE.BufferAttribute(dat, 3).setUsage(THREE.DynamicDrawUsage));
  const dim = { value: 1 }, GOLD = `uniform float uDim; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0 || vA < 0.004) discard; float core = smoothstep(0.5, 0.16, r), halo = pow(1.0 - r, 2.0); vec3 c = mix(vec3(1.0, 0.5, 0.1), vec3(1.0, 0.88, 0.52), core * 0.85); gl_FragColor = vec4(c * (core * 1.15 + halo * 0.7), core * 0.9 + halo * 0.35) * vA * uDim;\n #include <colorspace_fragment>\n }`;
  const size = { value: 400 }, big = { value: 1 }, fill = { value: 0 }, dust = (vs, uniforms = {}) => new THREE.ShaderMaterial({ uniforms: { uSize: size, uBig: big, uDim: dim, uTime: U.uTime, uEye: U.uEye, ...uniforms }, vertexShader: vs, fragmentShader: 'varying float vA; ' + GOLD, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor });
  const points = new THREE.Points(geo, dust(`attribute vec3 dat; uniform float uSize, uBig, uTime; varying float vA; void main(){ vec4 m = viewMatrix * vec4(position, 1.0); vA = dat.y * (0.62 + 0.38 * sin(uTime * (2.0 + 5.0 * dat.z) + dat.z * 90.0)); gl_PointSize = clamp(dat.x * uBig * uSize * projectionMatrix[1][1] / max(-m.z, 0.05), 1.6, 46.0); vA *= min(1.0, dat.x * uBig * uSize * projectionMatrix[1][1] / max(-m.z, 0.05) / 1.6 + 0.25); gl_Position = projectionMatrix * m; }`));
  // And what hangs in the air between the reeds, more of it with every step.
  const M2 = TOUCH ? 2600 : 9000, g2 = new THREE.BufferGeometry(), a2 = new Float32Array(M2 * 3), b2 = new Float32Array(M2); for (let i = 0; i < M2; i++) { a2.set([rng(), rng(), rng()], i * 3); b2[i] = i / M2; } g2.setAttribute('position', new THREE.BufferAttribute(a2, 3)); g2.setAttribute('seed', new THREE.BufferAttribute(b2, 1)); g2.setAttribute('h', new THREE.BufferAttribute(Float32Array.from({ length: M2 * 3 }, () => rng()), 3));
  const haze = new THREE.Points(g2, dust(`attribute float seed; attribute vec3 h; uniform float uSize, uTime, uFill; uniform vec3 uEye; varying float vA; void main(){ vec3 B = seed < 0.62 || fract(seed * 31.0) < 0.3 ? vec3(4.8, 3.9, 4.8) : vec3(9.6, 4.4, 9.6); vec3 p = position * B; p += vec3(sin(uTime * 0.31 + h.x * 40.0) * 0.6 + uTime * 0.09, uTime * (0.09 + 0.12 * h.y), cos(uTime * 0.27 + h.z * 40.0) * 0.6 + uTime * 0.16); p.xz = uEye.xz + mod(p.xz - uEye.xz + B.xz * 0.5, B.xz) - B.xz * 0.5; p.y = mod(p.y, B.y) - 0.1;
    vec4 m = viewMatrix * vec4(p, 1.0); float d = -m.z, s = 0.017 + 0.05 * pow(h.x, 6.0); vA = smoothstep(seed, seed + 0.06, uFill * 1.06) * (0.62 + 0.38 * sin(uTime * (0.8 + 2.2 * h.z) + h.y * 60.0)) * smoothstep(0.3, 0.75, d) * (1.0 - smoothstep(B.x * 0.36, B.x * 0.5, length(p.xz - uEye.xz))) * smoothstep(0.0, 0.4, p.y) * (1.0 - smoothstep(B.y - 0.8, B.y - 0.15, p.y)); gl_PointSize = clamp(s * uSize * projectionMatrix[1][1] / max(d, 0.05), 1.6, 46.0); gl_Position = projectionMatrix * m; }`, { uFill: fill }));
  for (const o of [points, haze]) { o.frustumCulled = false; o.visible = false; o.renderOrder = 6; o.name = 'gold'; scene.add(o); }

  const M3 = TOUCH ? 1200 : 2600, g3 = new THREE.BufferGeometry(), from = { value: v3() }, to = { value: v3() }, since = { value: 0 }, pale = { value: 0 }; g3.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M3 * 3), 3)); g3.setAttribute('h', new THREE.BufferAttribute(Float32Array.from({ length: M3 * 3 }, () => rng()), 3));
  const ribbon = new THREE.Points(g3, dust(`attribute vec3 h; uniform float uSize, uBig, uSince, uPale; uniform vec3 uFrom, uTo; varying float vA; void main(){ float T = uSince * (0.13 + 0.05 * h.x) - h.y, n = fract(T), k = n * n * (3.0 - 2.0 * n), a = sin(3.1416 * k), q = k * 7.0 - uSince * 0.9 + h.z * 1.4; vec3 b = uTo + vec3((h.x - 0.5) * 11.0, 0.3 + 3.4 * h.z * h.z, (h.y - 0.5) * 5.0), p = mix(uFrom + vec3(0.0, 0.2 + 1.35 * h.z, 0.0), b, k); p.y += a * (4.4 + 1.6 * h.x); p += vec3(cos(q), 0.7 * sin(q), 0.0) * a * (0.5 + 1.3 * h.z);
    vec4 m = viewMatrix * vec4(p, 1.0); vA = step(0.0, T) * smoothstep(0.0, 0.07, n) * smoothstep(1.0, 0.86, n) * (0.55 + 0.45 * sin(uSince * (3.0 + 4.0 * h.x) + h.y * 50.0)) * (step(h.z, 1.0 - 0.8 * uPale)); gl_PointSize = clamp((0.11 + 0.26 * pow(h.x, 4.0)) * uBig * uSize * projectionMatrix[1][1] / max(-m.z, 0.05), mix(4.2, 3.0, uPale), 22.0); gl_Position = projectionMatrix * m; }`, { uFrom: from, uTo: to, uSince: since, uPale: pale }));
  Object.assign(ribbon, { frustumCulled: false, visible: false, renderOrder: 6, name: 'gold' }); scene.add(ribbon);
  const way = v3(), W = v3(), T1 = v3(), q0 = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'); let next = 0, owed = 0, yaw = 0, s0 = 0, vit = 0;
  function emit(g) {
    const i = head = (head + 1) % MAX, p = T1.copy(g.p).applyMatrix4(g.o.matrixWorld), a = rng() * TAU, v = 0.05 + 0.16 * rng(); pos.set([p.x, p.y, p.z], i * 3); vel.set([me.vx * 0.75 + Math.cos(a) * v, 0.05 + 0.2 * rng(), me.vz * 0.75 + Math.sin(a) * v], i * 3); age[i] = 0; life[i] = 4.5 + 6.5 * rng(); dat.set([0.009 + 0.021 * Math.pow(rng(), 2.4), 0, rng()], i * 3);
  }
  // It hangs round you a while, turning; then the wind has it.
  function drift(dt, t, wind) {
    for (let i = 0; i < MAX; i++) {
      if (age[i] > life[i]) { dat[i * 3 + 1] = 0; continue; } const a = (age[i] += dt), j = i * 3, x = pos[j], y = pos[j + 1], z = pos[j + 2], h = dat[j + 2] * 6.28, late = smooth((a - 1.2) / 3), k = 1 - Math.exp(-1.5 * dt);
      const sx = Math.sin(y * 2.3 + t * 0.9 + h) * 0.34 + Math.sin(z * 1.1 - t * 0.6) * 0.22, sy = 0.13 + Math.sin(x * 1.7 + t * 0.8 + h * 2) * 0.16, sz = Math.cos(y * 2.1 - t * 0.7 + h) * 0.34 + Math.cos(x * 1.3 + t * 0.5) * 0.22;
      vel[j] += (sx - way.x * wind * late - vel[j]) * k; vel[j + 1] += (sy - vel[j + 1]) * k; vel[j + 2] += (sz - way.z * wind * late - vel[j + 2]) * k; pos[j] += vel[j] * dt; pos[j + 1] = Math.max(0.03, y + vel[j + 1] * dt); pos[j + 2] += vel[j + 2] * dt; dat[j + 1] = Math.min(1, a * 4) * smooth((life[i] - a) / 2.2);
    }
    geo.attributes.position.needsUpdate = geo.attributes.dat.needsUpdate = true;
  }

  F.start = () => { const A = G.gather, C = G.companion; vit = C.vit; C.told.behind = 1; G.ui.hud(false); G.ui.flat(true); Object.assign(F, { on: true, t: 0, u: 0, gone: 0 }); way.copy(A.dir).negate(); s0 = me.s; yaw = G.yaw; next = owed = 0; age.fill(9); dat.fill(0); points.visible = haze.visible = true; };
  F.reset = () => { G.marsh.hush(0); Object.assign(F, { on: false, u: 0, t: 0, gone: 0, own: 1 }); me.drift = null; me.lean = 0; gone.value = -0.4; fill.value = 0; big.value = 1; since.value = 0; for (const o of [...arms, body, points, haze, ribbon]) o.visible = false; };
  // Where the arms are: at first they come up, and you look at your own hands; then one of them reaches out.
  function pose(dt, t) {
    const u = F.u, xr = engine.inXR(), up = smooth(F.t / 3.2), out = smooth((u - 0.2) / 0.22), breath = Math.sin(t * 1.3) * 0.006; yaw += angleDiff(G.yaw, yaw) * (1 - Math.exp(-(Math.abs(angleDiff(G.yaw, yaw)) > 60 ? 6 : 3) * dt));
    const eye = U.uEye.value, q = q0.setFromEuler(eul.set(xr ? 0 : rad(clamp(G.pitch, -40, 25)) * 0.62, rad(-yaw), 0)); body.position.set(eye.x, me.y + (eye.y - me.y - 1.6), eye.z); body.rotation.y = rad(-yaw); body.visible = u < 1;
    const wide = Math.min(1, innerWidth / innerHeight / 1.1);
    for (const a of arms) {
      const r = a.k > 0, reach = r ? out : -0.35 * out, sh = 0.0022 * Math.sin(t * 9.1 + a.k) * smooth(u * 4), x = a.k * lerp(0.2, r ? 0.125 : 0.235, out) * (xr ? 1.2 : lerp(0.62, 1, wide)), y = lerp(-0.62, r ? lerp(-0.128, -0.142, out) : lerp(-0.136, -0.19, out), up) + breath + sh, z = -(0.45 + 0.2 * Math.max(0, reach) + 0.03 * reach);
      a.position.set(x, y, z).applyQuaternion(q).add(eye); a.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(eul.set(lerp(0.62, r ? 0.46 : 0.55, out) + sh * 4, a.k * lerp(0.26, r ? 0.12 : 0.3, out), a.k * lerp(-0.14, r ? 0.2 : -0.24, out))));
      const c = xr && engine.controllers[r ? 0 : 1], held = c && engine.controllers.find((o) => o.userData.inputSource?.handedness === (r ? 'right' : 'left')); if (held && held.position.lengthSq() > 0.01) { held.updateWorldMatrix(true, false); held.matrixWorld.decompose(a.position, a.quaternion, W); a.quaternion.multiply(new THREE.Quaternion().setFromEuler(eul.set(-0.5, 0, a.k * -1.2))); }
      a.visible = u < 1; a.updateMatrixWorld(true);
    }
    body.updateMatrixWorld(true); key.value.set(-0.45, 0.62, 0.64).applyQuaternion(q);
  }
  // How many pixels high the picture is: in a headset, one eye's.
  const tall = (xr) => { const L = xr && engine.renderer.xr.getBaseLayer?.(); return xr ? L?.framebufferHeight || L?.textureHeight || 1800 : engine.renderer.getDrawingBufferSize(new THREE.Vector2()).y; };
  F.update = (dt, t) => {
    if (!F.on) return; F.t += dt; const xr = engine.inXR(), T = F.t, goal = 457; dim.value = xr ? 0.72 : 1; size.value = 0.5 * tall(xr);
    if (!F.gone) {
      // You need not walk. It is not far, and it comes to meet you. Whoever walks back towards the others may, for a while; then the legs have no weight left to push with.
      F.own = 1 - smooth((T - 5) / 11);
      const v = (xr ? 0.8 : 1.6) * smooth((T - 1.4) / 4) * smooth((goal + 3 - me.s) / 3), tx = mid(goal) - me.x, tz = -goal - 2 - me.z, l = Math.hypot(tx, tz) || 1; me.drift = [(tx / l) * v, (tz / l) * v];
      F.u = Math.max(F.u, clamp((me.s - s0) / (goal - s0))); const g = -0.34 + 1.95 * clamp((F.u - 0.09) / 0.88); gone.value = Math.max(gone.value, g); fill.value = damp(fill.value, smooth((F.u - 0.08) / 0.8), 1.6, dt); G.marsh.hush(smooth((F.u - 0.3) / 0.6)); pulse.value = smooth((T - 2.4) / 2.6) * (0.75 + 0.25 * Math.sin(t * 2.6));
      if (F.u >= 0.995) { F.gone = T; me.drift = [0, 0]; }
    } else { gone.value = damp(gone.value, 2.2, 1.5, dt); me.drift = [0, 0]; }
    G.companion.vit = Math.max(G.companion.vit, vit); pose(dt, t);
    // A few grains from the start; then as many as there are.
    const front = gone.value + 0.06; while (next < grains.length && grains[next].k < front) { const g = grains[next++]; emit(g); }
    owed += dt * lerp(14, 60, F.u) * (F.gone ? 0 : 1); while (owed > 1 && next < grains.length) { owed--; emit(grains[Math.min(grains.length - 1, next + Math.floor(rng() * rng() * 320))]); }
    drift(dt, t, lerp(0.25, 1.15, smooth(F.u * 1.2)) * (0.75 + 0.25 * Math.sin(t * 0.9)));
  };
  // In the picture you are the one place the brush never touched, and out of it the gold goes over to them.
  F.paint = (dt, t, u, w) => {
    if (!F.on) return; for (const o of [...arms, body]) o.visible = false; me.drift = null; dim.value = 1; fill.value = damp(fill.value, 0, 1.6, dt); size.value = 0.5 * engine.renderer.getDrawingBufferSize(new THREE.Vector2()).y; G.marsh.hush(1 - u, 1); drift(dt, t, 1.2);
    const H = G.tree.home; from.value.set(me.x, me.y, me.z); to.value.set(H[0], 0.4, H[2] + 5); ribbon.visible = u > 0.07; if (ribbon.visible) since.value += dt; pale.value = w;
  };
  F.reset(); return F;
}
