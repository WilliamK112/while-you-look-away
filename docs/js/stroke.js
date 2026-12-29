// Single strokes of the brush that hang in the air: the red thread between two people, the wind
// that shows you something, the ring a reader draws round a line he loves, a drop of pigment.
import * as THREE from 'three';
import { GLSL, U } from './paint.js';

// Laid over the picture without touching its line mask, so the paper pass leaves them alone.
const LAID = { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const N = 64, STRIP = (() => { const g = new THREE.BufferGeometry(), p = [], i = []; for (let k = 0; k <= N; k++) { p.push(k / N, -1, 0, k / N, 1, 0); if (k < N) { const j = k * 2; i.push(j, j + 1, j + 2, j + 2, j + 1, j + 3); } } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(i); return g; })();
const mesh = (geo, uniforms, vertexShader, fragmentShader, more = {}) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...LAID, ...more, uniforms: { ...U, ...uniforms }, vertexShader, fragmentShader: GLSL + fragmentShader })); m.frustumCulled = false; m.visible = false; m.renderOrder = 6; return m; };

// Along a curve with four control points. px: half its width, on a window 1080 high.
export function stroke(colour, px = 3, dry = 0.5) {
  const u = { uP: { value: [0, 1, 2, 3].map(() => new THREE.Vector3()) }, uCol: { value: new THREE.Color(colour) }, uPx: { value: px }, uA: { value: 0 }, uB: { value: 1 }, uOp: { value: 0 }, uDry: { value: dry }, uSeed: { value: 0.37 } };
  const m = mesh(STRIP, u, `
uniform vec3 uP[4]; uniform float uPx, uA, uB; varying vec2 vS;
vec3 bez(float t){ float k = 1.0 - t; return uP[0] * k * k * k + 3.0 * uP[1] * k * k * t + 3.0 * uP[2] * k * t * t + uP[3] * t * t * t; }
void main(){
  float t = mix(uA, uB, position.x); vS = position.xy;
  vec3 p = (viewMatrix * vec4(bez(t), 1.0)).xyz, q = (viewMatrix * vec4(bez(t + 0.01), 1.0)).xyz, n = normalize(cross(q - p, p) + vec3(0.0, 1e-7, 0.0));
  float w = uPx / projectionMatrix[1][1] / 540.0 * max(length(p), 0.2) * (0.3 + 0.7 * sin(3.1416 * pow(position.x, 0.75)));
  gl_Position = projectionMatrix * vec4(p + n * position.y * w, 1.0);
}`, `
uniform vec3 uCol; uniform float uOp, uDry, uSeed; varying vec2 vS;
void main(){
  float s = vS.x, d = uDry * smoothstep(0.25, 1.0, s); vec4 f = nl(vec2(s * 1.3 + uSeed, vS.y * 0.05 + uSeed)), g = nl(vec2(s * 0.3 + uSeed, vS.y * 0.4 + uSeed * 2.0));
  float k = smoothstep(1.0, 0.55, abs(vS.y) + (f.b - 0.5) * 0.5) * mix(1.0, smoothstep(d - 0.2, d + 0.12, g.a), step(0.01, d));
  if (k * uOp < 0.004) discard; gl_FragColor = vec4(uCol, k * uOp);
  #include <colorspace_fragment>
}`);
  return { mesh: m, u, p: u.uP.value, set(a, b, op) { u.uA.value = a; u.uB.value = b; u.uOp.value = op; m.visible = op > 0.01 && b - a > 0.002; } };
}

// The red ring. It draws itself round what you are looking at, and closes when you have really looked.
export function circle(colour = '#c5301f') {
  const u = { uCol: { value: new THREE.Color(colour) }, uK: { value: 0 }, uOp: { value: 0 }, uSize: { value: 1 }, uSeed: { value: 0 } };
  const m = mesh(new THREE.PlaneGeometry(2.4, 2.4), u, 'uniform float uSize; varying vec2 vS; void main(){ vS = position.xy; vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += position.xy * uSize; gl_Position = projectionMatrix * c; }', `
uniform vec3 uCol; uniform float uK, uOp, uSeed; varying vec2 vS;
void main(){
  float a = fract(atan(vS.x, vS.y) / 6.2831853 + 0.07), r = length(vS), n = nl(vec2(a * 0.6 + uSeed, uSeed * 3.1)).r;
  float R = 0.84 + 0.1 * (a - 0.5) + 0.1 * (n - 0.5), th = mix(0.035, 0.078, smoothstep(0.0, 0.3, a)) * mix(1.0, 0.45, smoothstep(0.5, 1.0, a));
  float k = smoothstep(1.0, 0.55, abs(r - R) / th + (nl(vec2(a * 7.0, r * 2.0 + uSeed)).b - 0.5) * 0.6);
  k *= mix(1.0, smoothstep(0.3, 0.55, nl(vec2(a * 0.8 + uSeed, r * 5.0)).a), smoothstep(0.55, 1.0, a) * 0.85) * smoothstep(uK + 0.004, uK - 0.03, a);
  if (k * uOp < 0.004) discard; gl_FragColor = vec4(uCol, k * uOp);
  #include <colorspace_fragment>
}`, { depthTest: false });
  m.renderOrder = 905; return { mesh: m, u, set(k, op, size) { u.uK.value = k; u.uOp.value = op; u.uSize.value = size; m.visible = op > 0.01; } };
}

// A drop of colour spreading on the water: pigment runs to the rim and dries there.
export function blot(colour) {
  const u = { uCol: { value: new THREE.Color(colour) }, uR: { value: 0 }, uOp: { value: 0 } };
  const m = mesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), u, 'varying vec2 vS; void main(){ vS = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', `
uniform vec3 uCol; uniform float uR, uOp; varying vec2 vS;
void main(){
  float r = length(vS) + (nl(vS * 0.28 + 0.4).r * 0.65 + nl(vS * 0.9).g * 0.35 - 0.5) * 0.55 * uR, k = smoothstep(uR, uR * 0.9, r);
  k *= 0.42 + 0.58 * smoothstep(uR * 0.55, uR * 0.96, r); if (k * uOp < 0.004) discard; gl_FragColor = vec4(uCol, k * uOp);
  #include <colorspace_fragment>
}`);
  return { mesh: m, u, set(r, op) { u.uR.value = r; u.uOp.value = op; m.visible = op > 0.01; } };
}
