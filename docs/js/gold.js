// Gold dust. What the tree lets fall, and what you are made of once you let go. A grain is only told where
// and when it sets out; the way it takes from there is worked out on the graphics card, so there can be many.
import * as THREE from 'three';
import { U } from './paint.js';
import { mulberry32, TOUCH } from './util.js';

const LOOK = `uniform float uDim; varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q); if (r > 1.0 || vA < 0.004) discard; float core = smoothstep(0.5, 0.16, r), halo = pow(1.0 - r, 2.0); vec3 c = mix(vec3(1.0, 0.5, 0.1), vec3(1.0, 0.88, 0.52), core * 0.85); gl_FragColor = vec4(c * (core * 1.15 + halo * 0.7), core * 0.9 + halo * 0.35) * vA * uDim;\n #include <colorspace_fragment>\n }`;
const SHEER = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
export const DUST = 0, RAIN = 1, RING = 2, WHIRL = 3;   // carried by the wind; falling like stars; a ring on the water; the last of it, turning upward

export function createGold(G) {
  const { scene, engine } = G, rng = mulberry32(8080), MAX = TOUCH ? 6000 : 16000, size = { value: 400 }, dim = { value: 1 }, way = { value: new THREE.Vector3(0, 0, 0.5) }, axis = { value: new THREE.Vector3() }, fill = { value: 0 };
  const dust = (vs, uniforms = {}) => new THREE.ShaderMaterial({ uniforms: { uSize: size, uDim: dim, uTime: U.uTime, uEye: U.uEye, ...uniforms }, vertexShader: vs, fragmentShader: LOOK, ...SHEER });
  const add = (g, m) => { const o = new THREE.Points(g, m); Object.assign(o, { frustumCulled: false, visible: false, renderOrder: 6, name: 'gold' }); scene.add(o); return o; }, attr = (g, name, n, a) => g.setAttribute(name, new THREE.BufferAttribute(a, n)).getAttribute(name);

  const geo = new THREE.BufferGeometry(), pos = attr(geo, 'position', 3, new Float32Array(MAX * 3)), vel = attr(geo, 'vel', 3, new Float32Array(MAX * 3)), info = attr(geo, 'info', 4, new Float32Array(MAX * 4).fill(-99)); attr(geo, 'h', 2, Float32Array.from({ length: MAX * 2 }, rng)); for (const a of [pos, vel, info]) a.setUsage(THREE.DynamicDrawUsage);
  const grains = add(geo, dust(`attribute vec3 vel; attribute vec4 info; attribute vec2 h; uniform float uSize, uTime; uniform vec3 uWay, uAxis; varying float vA;
  void main(){
    float a = uTime - info.x, n = a / max(info.y, 0.01), kind = info.w; vA = 0.0; gl_PointSize = 1.0; gl_Position = vec4(3.0, 3.0, 3.0, 1.0); if (a < 0.0 || n >= 1.0) return;
    vec2 w = h * 6.2832; vec3 p = position + vel * (1.0 - exp(-1.5 * a)) / 1.5; float late = a * a / (a + 1.4), turn = 1.0 - exp(-0.8 * a);
    vec3 curl = vec3(0.32 * sin(p.y * 2.1 + uTime * 0.9 + w.x) + 0.3 * sin(p.z * 0.8 - uTime * 0.55), 0.22 * sin(p.x * 1.5 + uTime * 0.8 + w.y), 0.32 * cos(p.y * 1.9 - uTime * 0.7 + w.y) + 0.3 * cos(p.x * 0.9 + uTime * 0.5));
    if (kind < 0.5) p += uWay * late * (0.5 + 0.95 * h.x) + turn * curl + vec3(0.0, 0.17 * a * (0.35 + h.y), 0.0);
    else if (kind < 1.5) { p.y -= 0.5 * a + 0.055 * a * a; p += turn * curl * 1.3 + uWay * late * 0.35; }
    else if (kind < 2.5) p.y = position.y + 0.03 + 0.025 * sin(a * 3.0 + w.x);
    else { vec2 d = p.xz - uAxis.xz; float g = 3.0 * a / (1.0 + 0.3 * a) * (0.65 + 0.7 * h.x), c = cos(g), s = sin(g); d = mat2(c, -s, s, c) * d * (1.0 + 0.5 * a * (0.4 + 1.2 * h.y)); p = vec3(uAxis.x + d.x, p.y + late * (0.7 + 1.5 * h.x), uAxis.z + d.y) + uWay * late * 0.3 + turn * curl * 0.5; }
    p.y = max(p.y, 0.03); vec4 m = viewMatrix * vec4(p, 1.0); float d = max(-m.z, 0.05), px = info.z * uSize * projectionMatrix[1][1] / d; if (kind > 0.5 && kind < 1.5) px = min(px, 13.0);
    vA = smoothstep(0.0, 0.03, n) * (1.0 - smoothstep(0.6, 1.0, n)) * (0.62 + 0.38 * sin(uTime * (2.0 + 5.0 * h.y) + h.x * 90.0)) * min(1.0, px / 1.6 + 0.25) * smoothstep(0.1, 0.5, d); gl_PointSize = clamp(px, 1.7, 46.0); gl_Position = projectionMatrix * m;
  }`, { uWay: way, uAxis: axis }));

  // And what hangs in the air round you, more of it with every step.
  const M2 = TOUCH ? 2600 : 9000, g2 = new THREE.BufferGeometry(); attr(g2, 'position', 3, Float32Array.from({ length: M2 * 3 }, rng)); attr(g2, 'seed', 1, Float32Array.from({ length: M2 }, (_, i) => i / M2)); attr(g2, 'h', 3, Float32Array.from({ length: M2 * 3 }, rng));
  const haze = add(g2, dust(`attribute float seed; attribute vec3 h; uniform float uSize, uTime, uFill; uniform vec3 uEye; varying float vA; void main(){ vec3 B = seed < 0.62 || fract(seed * 31.0) < 0.3 ? vec3(7.0, 4.2, 7.0) : vec3(15.0, 5.4, 15.0); vec3 p = position * B; p += vec3(sin(uTime * 0.31 + h.x * 40.0) * 0.6 + uTime * 0.09, uTime * (0.09 + 0.12 * h.y), cos(uTime * 0.27 + h.z * 40.0) * 0.6 + uTime * 0.16); p.xz = uEye.xz + mod(p.xz - uEye.xz + B.xz * 0.5, B.xz) - B.xz * 0.5; p.y = mod(p.y, B.y) - 0.1;
    vec4 m = viewMatrix * vec4(p, 1.0); float d = -m.z, s = 0.017 + 0.05 * pow(h.x, 6.0); vA = smoothstep(seed, seed + 0.06, uFill * 1.06) * (0.62 + 0.38 * sin(uTime * (0.8 + 2.2 * h.z) + h.y * 60.0)) * smoothstep(0.3, 0.75, d) * (1.0 - smoothstep(B.x * 0.36, B.x * 0.5, length(p.xz - uEye.xz))) * smoothstep(0.0, 0.4, p.y) * (1.0 - smoothstep(B.y - 0.8, B.y - 0.15, p.y)); gl_PointSize = clamp(s * uSize * projectionMatrix[1][1] / max(d, 0.05), 1.6, 46.0); gl_Position = projectionMatrix * m; }`, { uFill: fill }));

  // A stream of it, from where you are to the ones who stay.
  const M3 = TOUCH ? 1200 : 2600, g3 = new THREE.BufferGeometry(), from = { value: new THREE.Vector3() }, to = { value: new THREE.Vector3() }, since = { value: 0 }, flow = { value: 0 }; attr(g3, 'position', 3, new Float32Array(M3 * 3)); attr(g3, 'h', 3, Float32Array.from({ length: M3 * 3 }, rng));
  const ribbon = add(g3, dust(`attribute vec3 h; uniform float uSize, uSince, uFlow; uniform vec3 uFrom, uTo; varying float vA; void main(){ float T = uSince * (0.1 + 0.04 * h.x) - h.y, n = fract(T), k = n * n * (3.0 - 2.0 * n), a = sin(3.1416 * k), q = k * 7.0 - uSince * 0.9 + h.z * 1.4; vec3 b = uTo + vec3((h.x - 0.5) * 9.0, 0.4 + 5.0 * h.z * h.z, (h.y - 0.5) * 6.0), p = mix(uFrom + vec3(0.0, 0.3 + 1.3 * h.z, 0.0), b, k); p.y += a * (2.2 + 1.6 * h.x); p += vec3(cos(q), 0.7 * sin(q), 0.0) * a * (0.5 + 1.3 * h.z);
    vec4 m = viewMatrix * vec4(p, 1.0); vA = step(0.0, T) * uFlow * smoothstep(0.0, 0.07, n) * smoothstep(1.0, 0.86, n) * (0.55 + 0.45 * sin(uSince * (3.0 + 4.0 * h.x) + h.y * 50.0)) * smoothstep(0.3, 2.0, -m.z); gl_PointSize = clamp((0.05 + 0.12 * pow(h.x, 4.0)) * uSize * projectionMatrix[1][1] / max(-m.z, 0.05), 2.2, 22.0); gl_Position = projectionMatrix * m; }`, { uFrom: from, uTo: to, uSince: since, uFlow: flow }));

  // Its light: a soft one round the body, and one lying on the water at your feet.
  const shine = { value: 0 }, light = (flat) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uK: shine }, side: THREE.DoubleSide, vertexShader: flat ? 'varying vec2 vU; void main(){ vU = uv - 0.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }' : 'varying vec2 vU; void main(){ vU = uv - 0.5; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * length(modelMatrix[0].xyz); gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; uniform float uK; void main(){ float r = length(vU) * 2.0, v = pow(max(0.0, 1.0 - r), 2.4) * uK; gl_FragColor = vec4(vec3(1.0, 0.62, 0.24) * v, v * 0.5);\n #include <colorspace_fragment>\n }', ...SHEER })); Object.assign(o, { frustumCulled: false, visible: false, renderOrder: flat ? 1 : 5, name: 'gold' }); if (flat) o.rotation.x = -Math.PI / 2; scene.add(o); return o; }, round = light(false), pool = light(true);

  const S = { way: way.value, axis: axis.value, MAX, rng, grains, dim }; let head = 0, last = -99, from0 = 0, count = 0;
  S.emit = (x, y, z, vx, vy, vz, life, big, kind = DUST) => { const i = head; head = (head + 1) % MAX; pos.array.set([x, y, z], i * 3); vel.array.set([vx, vy, vz], i * 3); info.array.set([U.uTime.value, life, big, kind], i * 4); last = Math.max(last, U.uTime.value + life); count = Math.min(MAX, count + 1); };
  // A grain as they mostly are: small, a few of them larger.
  S.grain = (k = 1) => (0.012 + 0.04 * Math.pow(rng(), 3)) * k;
  S.fill = (v) => { fill.value = v; haze.visible = v > 0.002; }; S.glow = (v, x, y, z, big = 1) => { shine.value = v; round.visible = pool.visible = v > 0.004; round.position.set(x, y + 0.95, z); round.scale.setScalar(4.4 * big); pool.position.set(x, 0.05, z); pool.scale.set(8 * big, 8 * big, 1); };
  S.stream = (v, a, b, dt) => { flow.value = v; ribbon.visible = v > 0.01; if (a) from.value.copy(a); if (b) to.value.copy(b); since.value += dt || 0; };
  const px = new THREE.Vector2();
  S.update = () => {
    const xr = engine.inXR(), L = xr && engine.renderer.xr.getBaseLayer?.(); size.value = 0.5 * (xr ? L?.framebufferHeight || L?.textureHeight || 1800 : engine.renderer.getDrawingBufferSize(px).y); dim.value = xr ? 0.72 : 1; grains.visible = U.uTime.value < last;
    if (count) { for (const [a, n] of [[pos, 3], [vel, 3], [info, 4]]) { if (count >= MAX) a.clearUpdateRanges(); else if (from0 + count <= MAX) a.addUpdateRange(from0 * n, count * n); else { a.addUpdateRange(from0 * n, (MAX - from0) * n); a.addUpdateRange(0, (from0 + count - MAX) * n); } a.needsUpdate = true; } from0 = head; count = 0; }
  };
  S.reset = () => { info.array.fill(-99); info.clearUpdateRanges(); info.needsUpdate = true; last = -99; since.value = 0; S.fill(0); S.glow(0, 0, 0, 0); S.stream(0); grains.visible = false; };
  return S;
}
