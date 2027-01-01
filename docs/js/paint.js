// The look of the whole piece. One small painter draws everything in the world: ink on paper
// wherever nobody is looking, mineral colour wherever you are. Where the two meet, the pigment
// spreads and dries like watercolour.
import * as THREE from 'three';
import { AGES, RIVER } from './config.js';
import { clamp, lerp, mulberry32, rad, smooth } from './util.js';

const C = (h) => new THREE.Color(h);
const set4 = (k) => ({ value: AGES.map((a) => C(a[k])) });

export const U = {
  uTime: { value: 0 }, uEye: { value: new THREE.Vector3(0, 1.6, 0) }, uNoise: { value: null },
  uGaze: { value: null }, uMap: { value: null }, uMapRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  uScroll: { value: 0 }, uSide: { value: new THREE.Vector3(0.9, 0.45, 0) }, uDraw: { value: 1 }, uAll: { value: 0 }, uPool: { value: 0 },
  uFront: { value: 9999 }, uRoll: { value: -9999 }, uFog: { value: 0.0036 }, uMist: { value: 1 }, uWash: { value: 0.56 }, uNight: { value: 0 }, uStain: { value: 0 }, uOpen: { value: 0 },
  uPaper: { value: C('#f4ebda') }, uInk: { value: C('#2c2a2d') }, uSkyTop: { value: C('#7fbccb') }, uSkyHor: { value: C('#fde6d2') },
  uCloud: { value: C('#fff') }, uSun: { value: C('#e2482f') }, uSunDir: { value: new THREE.Vector3(0, 0.2, -1) }, uSunR: { value: 0.05 }, uGlow: { value: 0.5 },
  uLit: { value: C('#fff') }, uShade: { value: C('#8fa3c9') }, uWater: { value: C('#a9d8d2') }, uFar: { value: C('#1f7a92') },
  uGate: { value: new THREE.Vector3(...RIVER.gates) },
  uHi: set4('hi'), uMid: set4('mid'), uLow: set4('low'), uGrass: set4('grass'), uLeaf: set4('leaf'),
};

// ---- a tile of noise, used for every brush stroke, wash edge, cloud and wave ----
function noiseTile() {
  const N = 256, out = new Uint8Array(N * N * 4), rng = mulberry32(11);
  const octave = (fx, fy) => {
    const g = new Float32Array(fx * fy).map(() => rng());
    return (u, v) => {
      const x = u * fx, y = v * fy, i = Math.floor(x), j = Math.floor(y), f = smooth(x - i), h = smooth(y - j);
      const at = (a, b) => g[((b % fy) + fy) % fy * fx + ((a % fx) + fx) % fx];
      return lerp(lerp(at(i, j), at(i + 1, j), f), lerp(at(i, j + 1), at(i + 1, j + 1), f), h);
    };
  };
  const fbm = (fx, fy, n, gain = 0.5) => {
    const o = Array.from({ length: n }, (_, k) => octave(fx << k, fy << k));
    let sum = 0; for (let k = 0; k < n; k++) sum += Math.pow(gain, k);
    return (u, v) => { let a = 0, w = 1; for (const f of o) { a += f(u, v) * w; w *= gain; } return a / sum; };
  };
  const L = [fbm(4, 4, 6), fbm(5, 5, 6), fbm(32, 32, 3, 0.7), fbm(22, 3, 4, 0.6)], k = [1.75, 1.75, 1.5, 1.7];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let c = 0; c < 4; c++) out[(y * N + x) * 4 + c] = 255 * clamp((L[c](x / N, y / N) - 0.5) * k[c] + 0.5);
  const t = new THREE.DataTexture(out, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}
U.uNoise.value = noiseTile();

// ---- where you have been looking: a small map of directions that fills fast and fades slowly ----
const GW = 96, GH = 48;
const gaze = new Float32Array(GW * GH), gazeB = new Uint8Array(GW * GH), dirs = new Float32Array(GW * GH * 3);
for (let j = 0, i = 0; j < GH; j++) for (let x = 0; x < GW; x++, i++) {
  const az = ((x + 0.5) / GW - 0.5) * Math.PI * 2, el = ((j + 0.5) / GH - 0.5) * Math.PI;
  dirs.set([Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)], i * 3);
}
const byteTex = (data, w, h, wrap) => { const t = new THREE.DataTexture(data, w, h, THREE.RedFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.wrapS = wrap; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
U.uGaze.value = byteTex(gazeB, GW, GH, THREE.RepeatWrapping);

// ---- and where on the river you were when you looked there: this one is kept, for the scroll ----
export const MAP = { w: 512, h: 48, s0: -40, s1: 480, x0: -90, x1: 60 };
const mapF = new Float32Array(MAP.w * MAP.h), mapB = new Uint8Array(MAP.w * MAP.h);
U.uMap.value = byteTex(mapB, MAP.w, MAP.h, THREE.ClampToEdgeWrapping);
U.uMapRect.value.set(MAP.s0, MAP.x0, 1 / (MAP.s1 - MAP.s0), 1 / (MAP.x1 - MAP.x0));

const f3 = new THREE.Vector3();
export const Paint = {
  gaze, inner: 21, outer: 47, fade: 1 / 12,
  // dir: unit vector of the gaze. k: how much of the world it paints (none while it is on the phone).
  look(dt, dir, k = 1, rate = 3.4) {
    const c0 = Math.cos(rad(this.outer)), c1 = Math.cos(rad(this.inner)), up = 1 - Math.exp(-rate * dt), dn = this.fade * dt * (k < 0.5 ? 3 : 1);
    for (let i = 0, j = 0; i < gaze.length; i++, j += 3) {
      const d = dirs[j] * dir.x + dirs[j + 1] * dir.y + dirs[j + 2] * dir.z;
      const t = d <= c0 ? 0 : smooth((d - c0) / (c1 - c0)) * k, g = gaze[i];
      gaze[i] = t > g ? g + (t - g) * up : Math.max(t, g - dn);
      gazeB[i] = gaze[i] * 255;
    }
    U.uGaze.value.needsUpdate = true;
  },
  wipe(v = 0) { gaze.fill(v); },
  // Remember a look at world position (x, z) on the map the scroll is painted from.
  mark(x, z, amount, r = 9) {
    const px = ((-z - MAP.s0) / (MAP.s1 - MAP.s0)) * MAP.w, py = ((x - MAP.x0) / (MAP.x1 - MAP.x0)) * MAP.h;
    const rx = (r / (MAP.s1 - MAP.s0)) * MAP.w, ry = (r * 1.6 / (MAP.x1 - MAP.x0)) * MAP.h;
    for (let j = Math.max(0, Math.floor(py - 2 * ry)); j <= Math.min(MAP.h - 1, py + 2 * ry); j++) for (let i = Math.max(0, Math.floor(px - 2 * rx)); i <= Math.min(MAP.w - 1, px + 2 * rx); i++) {
      const a = (i - px) / rx, b = (j - py) / ry, k = j * MAP.w + i;
      mapF[k] = Math.min(1, mapF[k] + amount * Math.exp(-(a * a + b * b)));
    }
  },
  mapAt(s) { const i = clamp(Math.round(((s - MAP.s0) / (MAP.s1 - MAP.s0)) * MAP.w), 0, MAP.w - 1); let m = 0; for (let j = 0; j < MAP.h; j++) m = Math.max(m, mapF[j * MAP.w + i]); return m; },
  // Nothing was seen between these two places: the scroll stays bare there.
  erase(s0, s1) { const a = ((s0 - MAP.s0) / (MAP.s1 - MAP.s0)) * MAP.w, b = ((s1 - MAP.s0) / (MAP.s1 - MAP.s0)) * MAP.w; for (let i = Math.max(0, Math.floor(a)); i <= Math.min(MAP.w - 1, b); i++) { const k = 1 - 0.96 * smooth(Math.min(i - a, b - i) / 5); for (let j = 0; j < MAP.h; j++) mapF[j * MAP.w + i] *= k; } },
  dryMap(k) { for (let i = 0; i < mapF.length; i++) mapF[i] *= k; },
  sendMap() { for (let i = 0; i < mapF.length; i++) mapB[i] = mapF[i] * 255; U.uMap.value.needsUpdate = true; },
  clearMap() { mapF.fill(0); },
  map: mapF,
  // Mix the light and the paper of two neighbouring ages. a: 0 to 3.
  mood(a) {
    const i = Math.min(2, Math.floor(a)), t = a - i, P = AGES[i], Q = AGES[i + 1];
    const mix = (u, k) => U[u].value.set(P[k]).lerp(tmpC.set(Q[k]), t);
    mix('uPaper', 'paper'); mix('uInk', 'ink'); mix('uSkyTop', 'skyTop'); mix('uSkyHor', 'skyHor'); mix('uCloud', 'cloud'); mix('uSun', 'sun');
    mix('uLit', 'lit'); mix('uShade', 'shade'); mix('uWater', 'water'); mix('uFar', 'hi');
    const n = (k) => lerp(P[k], Q[k], t);
    const az = rad(n('sunAz')), el = rad(n('sunEl'));
    U.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    U.uSunR.value = n('sunR'); U.uGlow.value = n('glow'); U.uWash.value = n('wash'); U.uNight.value = smooth(a - 2);
  },
};
const tmpC = new THREE.Color();
Paint.mood(0);

// ---- the shared GLSL ----
export const GLSL = `
precision highp sampler2D;
uniform float uFront, uRoll, uTime, uScroll, uDraw, uAll, uPool, uFog, uMist, uWash, uNight, uStain, uSunR, uGlow, uOpen;
uniform sampler2D uNoise, uGaze, uMap;
uniform vec3 uEye, uSide, uPaper, uInk, uSkyTop, uSkyHor, uCloud, uSun, uSunDir, uLit, uShade, uWater, uFar, uGate;
uniform vec4 uMapRect;
uniform vec3 uHi[4], uMid[4], uLow[4], uGrass[4], uLeaf[4];
vec4 nz(vec2 p){ return texture(uNoise, p); }
vec4 nl(vec2 p){ return textureLod(uNoise, p, 0.0); }
float ageAt(float z){ return smoothstep(uGate.x-15., uGate.x+15., -z) + smoothstep(uGate.y-15., uGate.y+15., -z) + smoothstep(uGate.z-15., uGate.z+15., -z); }
vec3 pal(vec3 p[4], float a){ float i = floor(min(a, 2.999)); int k = int(i); return mix(p[k], p[k+1], a - i); }
float lum(vec3 c){ return dot(c, vec3(.30, .59, .11)); }
vec3 skyCol(vec3 d){
  float h = max(d.y, 0.0);
  vec3 c = mix(uSkyHor, uSkyTop, pow(smoothstep(0.0, 0.72, h), 0.62));
  float s = max(dot(d, uSunDir), 0.0);
  return mix(c, uSun, uGlow * (0.42 * pow(s, 7.0) + 0.3 * pow(s, 70.0)) * (1.0 - 0.4 * uNight));
}
// How much colour has reached this point: 0 bare ink, 1 fully painted.
float wet(vec3 p){
  if (uScroll > 0.5) {
    float m = texture(uMap, (vec2(-p.z, p.x) - uMapRect.xy) * uMapRect.zw).r, n = nz(p.xz * 0.021 + p.y * 0.017).r;
    return max(uAll, smoothstep(0.2, 0.55, m + (n - 0.5) * 0.7 * smoothstep(0.0, 0.2, m)));
  }
  vec3 d = normalize(p - uEye);
  float m = texture(uGaze, vec2(atan(d.x, -d.z) * 0.15915494 + 0.5, asin(clamp(d.y, -1.0, 1.0)) * 0.31830989 + 0.5)).r;
  m = max(m, uAll);
  if (uPool > 0.001) { vec2 mq = (vec2(-p.z, p.x) - uMapRect.xy) * uMapRect.zw, me = abs(mq - 0.5); m = max(m, uPool * texture(uMap, mq).r * step(max(me.x, me.y), 0.5)); }
  float n = nl(d.xz * 0.8 + d.y * vec2(0.9, -0.6)).r * 0.7 + nl(d.xz * 2.7 - d.y * vec2(1.3, 2.1)).g * 0.3;
  return smoothstep(0.2, 0.6, m + (n - 0.5) * 0.75 * smoothstep(0.0, 0.25, m));
}
float drawn(float dist, float n){ return uDraw >= 1.0 ? 1.0 : smoothstep(0.0, 0.2, uDraw * 1.35 - sqrt(min(dist, 420.0) / 420.0) + (n - 0.5) * 0.35 - 0.08); }
float airAt(vec3 p){
  if (uScroll > 0.5) { float f = nl(p.xz * 0.004 + 0.3).r, u = -p.x - 30.0; return clamp(exp(-max(p.y, 0.0) / (5.0 + 10.0 * f)) * smoothstep(20.0, 75.0, u) * 0.92 + smoothstep(60.0, 330.0, u) * 0.8, 0.0, 0.97); }
  float dist = length(p - uEye), n = nl(p.xz * 0.006 + uTime * 0.0016).r;
  float low = exp(-max(p.y, 0.0) / (5.0 + 9.0 * n)) * smoothstep(22.0, 95.0, dist) * uMist;
  return clamp(1.0 - exp(-pow(dist * uFog, 1.35)) + low * 0.92, 0.0, 1.0);
}
// a: painted colour. dens: how dark the ink wash is. line: contour ink. c: how painted it is.
vec4 finish(vec3 a, float dens, float line, float air, vec3 p, float c){
  vec3 v = p - uEye; float dist = length(v); vec3 d = v / dist;
  float n = nz(p.xz * 0.05 + p.y * 0.043).r;
  vec3 far = uScroll > 0.5 ? uPaper : skyCol(normalize(vec3(d.x, max(d.y, 0.012), d.z)));
  vec3 A = mix(mix(a, uInk, line * 0.62), far, air);
  float w = floor(dens * 5.0 + (n - 0.5) * 1.1 + 0.5) / 5.0;      // the five tones of ink
  vec3 B = mix(uPaper, uInk, clamp(mix(dens, w, 0.55) * uWash + line * 0.8, 0.0, 1.0));
  B = mix(B, uPaper, air);
  vec3 o = mix(B, A, c);
  o *= 1.0 - 0.5 * c * (1.0 - c) * (1.0 - uNight);                 // pigment gathers at the wet edge
  o = mix(o, uInk * (1.0 - 0.8 * uNight), uStain * 0.35 * (1.0 - air * 0.5));
  float r = drawn(uScroll > 0.5 ? 0.0 : dist, n);
  return vec4(mix(uPaper, o, r), (1.0 - air) * r);
}
// How far a thing at river position s has stood up from the paper: 0 flat, 1 upright. The front
// runs ahead of you at each bridge; the great roll of paper comes from behind.
float upright(float s, float front, float back){ return uScroll > 0.5 ? 1.0 : min(smoothstep(0.0, front, uFront - s), smoothstep(0.0, back, s - uRoll)); }
// Light as a painter lays it down: two washes with a soft uneven border between them.
vec3 shadeIt(vec3 a, vec3 N, float n){
  float l = dot(N, uSunDir) * 0.5 + 0.5 + N.y * 0.14;
  l = mix(l, smoothstep(0.38, 0.62, l + (n - 0.5) * 0.3), 0.6);
  return a * mix(mix(uLit, uShade, 0.6), uLit, clamp(l, 0.0, 1.0));
}
`;

const VERT = (head, vert, world) => `
varying vec3 vW, vN, vC; varying vec2 vUv; varying float vK;
${GLSL}
${head}
void main(){
  vec3 p = position, n = normal; vUv = uv; vC = vec3(1.0); vK = 0.0;
  #ifdef USE_COLOR
  vC = color;
  #endif
  #ifdef USE_INSTANCING_COLOR
  vC *= instanceColor;
  #endif
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
  M = modelMatrix * instanceMatrix;
  #endif
  ${vert}
  mat3 m = mat3(M);
  n /= vec3(dot(m[0], m[0]), dot(m[1], m[1]), dot(m[2], m[2]));
  vN = normalize(m * n);
  vec4 w = M * vec4(p, 1.0);
  ${world}
  #if POP > 0
  {
    vec3 ro = M[3].xyz; float k = upright(-ro.z, POPF, POPB);
    if (k < 0.999) {
    #if POP == 1
      // first a drawing lying on the sheet, then a cut-out on its edge, then a solid thing
      float kk = k + sin(k * 3.1416) * 0.14 * (1.0 - k), th = (1.0 - kk) * 1.5708, fl = mix(0.05, 1.0, smoothstep(0.4, 1.0, k));
      vec2 dir = normalize(ro.xz - uEye.xz + vec2(0.0, -0.01)); vec3 r = w.xyz - ro; float a = dot(r.xz, dir); vec2 b = r.xz - a * dir; a *= fl;
      w.xyz = ro + vec3(b.x, 0.0, b.y) + vec3(dir.x, 0.0, dir.y) * (a * cos(th) + r.y * sin(th)) + vec3(0.0, r.y * cos(th) + 0.12 * (1.0 - k), 0.0);
    #else
      w.y = ro.y + (w.y - ro.y) * (k + sin(k * 3.1416) * 0.1 * (1.0 - k)) - (1.0 - k) * 1.5;
    #endif
    }
  }
  #endif
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = (head, frag, end) => `
varying vec3 vW, vN, vC; varying vec2 vUv; varying float vK;
${GLSL}
${head}
void main(){
  vec3 N = normalize(vN);
  #ifdef DOUBLE_SIDED
  if (!gl_FrontFacing) N = -N;
  #endif
  vec3 V = uScroll > 0.5 ? normalize(uSide) : normalize(uEye - vW);
  vec3 col = vC; float dens = -1.0, line = 0.0, alpha = 1.0, air = airAt(vW), own = -1.0, lineK = 1.0, lit = 1.0; vec3 glow = vec3(0.0);
  vec4 tx = nz(vW.xz * 0.06 + vW.y * 0.05);
  ${frag}
  #ifndef KEEP
  if (uScroll < 0.5 && -vW.z < uRoll - 0.5) discard;
  #endif
  vec3 a = mix(col, shadeIt(col, N, tx.r), lit) + glow;
  if (dens < 0.0) dens = clamp((0.98 - lum(a)) * 1.05, 0.0, 1.0);
  float c = own < 0.0 ? wet(vW) : own;
  vec4 o = finish(a, dens, line, air, vW, c);
  #ifndef KEEP
  if (uScroll < 0.5) o.rgb *= 1.0 - 0.6 * exp(-max(-vW.z - uRoll, 0.0) * 0.17);      // the shadow under the great roll
  #endif
  gl_FragColor = vec4(o.rgb, o.a * lineK);
  ${end}
  #include <colorspace_fragment>
}`;

// A material that paints. vert: change p / n. world: change w. frag: set col, line, glow, alpha...
export function painter({ vert = '', world = '', frag = '', end = '', vhead = '', fhead = '', head = '', uniforms = {}, pop = 1, popF = 16, popB = 20, keep = false, ...opts } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...uniforms }, vertexShader: VERT(head + vhead, vert, world), fragmentShader: FRAG(head + fhead, frag, end),
    defines: { POP: pop, POPF: popF.toFixed(1), POPB: popB.toFixed(1), ...(keep ? { KEEP: 1 } : {}) }, vertexColors: true, ...opts,
  });
}
