// The reeds of the lake. A few at first, each by itself; then more; then nothing else. The ones you walk among
// are real, down to the silk, and bow aside for you; those farther off are whole clumps painted at once.
import * as THREE from 'three';
import { LAKE, mid } from './land.js';
import { painter } from './paint.js';
import { AMONG, clumpSheet, plumeSheet, reedGeometry } from './reed.js';
import { mulberry32, smooth, TOUCH } from './util.js';

const TAU = Math.PI * 2, BOX = 24, CX = mid(LAKE.s);
// How close together they stand: 0 open water, 1 no way to see through.
const THICK = `float thick(vec2 at){ vec2 q = vec2((at.x - ${CX.toFixed(2)}) * 0.72, max(0.0, -at.y - ${LAKE.s.toFixed(1)})); return pow(smoothstep(5.0, 29.0, length(q)), 1.25) * smoothstep(6.0, 12.0, q.y); }`;

export function createMarsh(G) {
  const { scene, flora } = G, rng = mulberry32(4711), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), v = (x, y, z) => new THREE.Vector3(x, y, z), root = new THREE.Group(), S = { root };
  S.at = (x, s) => { const q = Math.max(0, s - LAKE.s); return Math.pow(smooth((Math.hypot((x - CX) * 0.72, q) - 5) / 24), 1.25) * smooth((q - 6) / 6); };
  const uni = { uWind: flora.wind, uCut: { value: 9999 }, uHush: { value: 0 }, uOwn: { value: 0 }, uSilk: { value: plumeSheet() }, uClump: { value: clumpSheet() } };
  // They make way: nobody has a stalk in the eye.
  const MOVE = `
    vec3 sd = instanceMatrix[3].xyz; vec2 bx = vec2(${BOX.toFixed(1)}), at = uEye.xz + mod(sd.xz * bx - uEye.xz + bx * 0.5, bx) - bx * 0.5, d = at - uEye.xz; float k2 = fract(sd.y * 57.3), k3 = fract(sd.y * 191.7), much = thick(at), r = max(length(d), 0.02), r2 = sqrt(r * r + 0.42);
    float up = step(-at.y, uCut) * smoothstep(sd.y * 0.96, sd.y * 0.96 + 0.04, much) * smoothstep(0.5, 0.42, max(abs(d.x), abs(d.y)) / bx.x) * (0.64 + 0.36 * k2 + 0.24 * much); vec3 q = mat3(M) * p * up; at += d / r * (r2 - r);
    float ph = uTime * 1.25 + at.y * 0.34 + at.x * 0.13, gust = 0.5 + 0.5 * sin(ph + 0.8 * sin(ph * 0.37)), b = sway * up * uWind * (0.07 + 0.3 * gust * gust); q.z -= b; q.x += 0.3 * b + 0.028 * sway * sin(uTime * 3.1 + k3 * 40.0); q.y -= b * b * 0.3;
    float aside = smoothstep(1.8, 0.4, r2) * smoothstep(0.1, 0.8, sway) * up; q.xz += d / r * aside * 0.55; q.y -= aside * 0.2; w.xyz = vec3(at.x, -0.2, at.y) + q;`;
  const near = ['straw', 'silk'].map((k) => painter({ pop: 0, side: THREE.DoubleSide, alphaToCoverage: k === 'silk', uniforms: uni, vhead: `attribute float sway; uniform float uWind, uCut; ${THICK}`, fhead: 'uniform sampler2D uSilk; uniform float uHush, uOwn;', world: MOVE, frag: AMONG[k] + ' col *= mix(vec3(1.0), vec3(0.34, 0.37, 0.54), uHush); glow *= 1.0 - uHush; own = max(wet(vW), uOwn);', end: k === 'silk' ? 'gl_FragColor.a = cov;' : '' }));
  const n = TOUCH ? 380 : 800; S.field = [];
  for (let i = 0; i < 3; i++) { const m = new THREE.InstancedMesh(reedGeometry(301 + i * 7, { h: 2.55 + 0.2 * i, lean: 0.28 + 0.1 * i, segs: 6, cuts: TOUCH ? 5 : 8 }), near, n); for (let k = 0; k < n; k++) m.setMatrixAt(k, M.compose(v(rng(), rng(), rng()), Q.setFromAxisAngle(UP, Math.PI / 2 + (rng() - 0.5) * 1.9), v(1, 0.92 + rng() * 0.2, 1))); m.frustumCulled = false; m.visible = false; m.layers.set(4); m.name = 'marsh'; root.add(m); S.field.push(m); }
  // Clumps, far off: they sink out of sight where you come near, and real ones stand there instead.
  const far = painter({
    pop: 0, side: THREE.DoubleSide, alphaToCoverage: true, uniforms: uni, vhead: 'uniform float uWind, uCut;', fhead: 'uniform sampler2D uClump; uniform float uHush, uOwn;',
    world: `vec3 at = M[3].xyz; float r = length(at.xz - uEye.xz), h = uv.y * uv.y, ph = uTime * 1.25 + at.z * 0.34 + at.x * 0.13, gust = 0.5 + 0.5 * sin(ph + 0.8 * sin(ph * 0.37)); vK = max(uScroll, smoothstep(8.0, 11.5, r)) * step(-at.z, uCut); if (vK < 0.01) w.y = -9.0; w.z -= h * uWind * (0.07 + 0.3 * gust * gust); w.x += 0.1 * h * gust * uWind;`,
    frag: `vec4 t = texture(uClump, vUv); vec2 dx = dFdx(vUv) * 1024.0, dy = dFdy(vUv) * 1024.0; float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))), al = t.a * (1.0 + 0.3 * lod), cov = clamp((al - 0.36) / max(fwidth(al), 0.001) + 0.5, 0.0, 1.0); if (cov < 0.05) discard;
    float silk = smoothstep(0.62, 0.8, t.b / max(t.r, 0.01)); cov *= vK * mix(0.62, 1.0, silk); vec3 k = t.rgb / max(t.a, 0.2); col = mix(vec3(0.62, 0.56, 0.44), vec3(0.95, 0.95, 0.98), silk) * (0.72 + 0.3 * min(k.r, 1.0)) * vC; dens = mix(0.42, 0.2, silk); lit = 0.4; glow = vec3(0.08, 0.1, 0.15) * uNight * silk; N = vec3(0.0, 1.0, 0.0); float up2 = smoothstep(0.0, 0.75, vUv.y); col *= mix(vec3(1.0), mix(vec3(0.2, 0.25, 0.42), vec3(1.0), up2), uNight); air = max(air, 0.72 * (1.0 - exp(-max(0.0, length(vW - uEye) - 1.5) * mix(0.12, 0.05, silk))) * mix(1.0, 0.75, silk)); col *= mix(vec3(1.0), vec3(0.34, 0.37, 0.54), uHush); glow *= 1.0 - uHush; own = max(wet(vW), uOwn);`, end: 'gl_FragColor.a = cov;',
  });
  { const p = [], nn = [], u = [], c = [], ix = []; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI, x = Math.cos(a) * 1.75, z = Math.sin(a) * 1.75, b = p.length / 3; for (const [e, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { p.push(e * x, y * 3.35, e * z); nn.push(0, 1, 0); u.push((e + 1) / 2, y); c.push(1, 1, 1); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
    const spots = []; for (let i = 0; i < 9000 && spots.length < (TOUCH ? 700 : 1300); i++) { const x = CX + (rng() - 0.5) * 112, s = LAKE.s + 6 + Math.pow(rng(), 0.9) * 74; if (rng() < S.at(x, s) * 0.9) spots.push([x, s]); }
    const m = new THREE.InstancedMesh(g, far, spots.length), col = new THREE.Color(); spots.forEach(([x, s], i) => { const f = 0.74 + 0.3 * rng(); m.setMatrixAt(i, M.compose(v(x, -0.25, -s), Q.setFromAxisAngle(UP, rng() * TAU), v(1, f, 1))); m.setColorAt(i, col.setScalar(0.88 + 0.16 * rng())); }); m.frustumCulled = false; m.visible = false; m.name = 'marsh'; root.add(m); S.far = m; }
  scene.add(root);
  // Nothing stands between the painter and you.
  S.hush = (v, own = 0) => { uni.uHush.value = v; uni.uOwn.value = Math.max(own, v); };
  S.cut = (s = 9999) => { uni.uCut.value = s; };
  S.show = (s, scroll = false) => { S.far.visible = scroll || s > 296; for (const m of S.field) m.visible = s > 414 && !(scroll && s > 9000); };
  return S;
}
