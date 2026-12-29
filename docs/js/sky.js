// The paper behind everything: washes of sky, clouds drawn with a wide dry brush, the farthest
// ridges, and one sun that becomes one moon.
import * as THREE from 'three';
import { painter, U, GLSL } from './paint.js';

const VS = 'varying vec3 vDir; varying vec4 vAt; void main(){ vDir = position; gl_Position = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); vAt = gl_Position; gl_Position.z = gl_Position.w * 0.99999; }';
const FS = `
varying vec3 vDir;
${GLSL}
uniform float uStars; uniform vec4 uLens, uDawn; uniform vec4 uTop; varying vec4 vAt;      // uLens: on, pitch, tan(half the field of view), aspect. uTop: how high up the roll stands that climbs the sky (0 in front, pi / 2 overhead, pi behind you), whether it does, and which way it lies. uDawn: a sun over the place where it all began
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){
  vec3 d = normalize(vDir);
  if (uLens.x > 0.5 && cameraPosition.y > 0.0) { vec2 q = vAt.xy / vAt.w * uLens.z * vec2(uLens.w, 1.0); d = normalize(vec3(q.x, q.y * cos(uLens.y) + sin(uLens.y), q.y * sin(uLens.y) - cos(uLens.y))); }
  vec3 p = uEye + d * 900.0;
  float el = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.x, -d.z) * 0.15915494, px = fwidth(el);
  float c = wet(p), grain = nl(d.xz * 3.1 + d.y).b;
  vec3 A = skyCol(d);
  // Looking back, the sky is laid out from below: under the roll it is painted, above it there is only paper.
  float high = atan(d.y, dot(d.xz, uTop.zw)), over = smoothstep(-0.004, 0.004, high - uTop.x), bare = uTop.y * over, laid = uTop.y - bare; c = max(c, laid);
  // clouds: long strokes that stay level, thinner towards the horizon
  vec2 q = d.xz / (abs(d.y) + 0.2);
  float n1 = nl(q * vec2(0.05, 0.075) + uTime * vec2(0.0011, 0.0004)).r, n2 = nl(q * vec2(0.12, 0.2) - uTime * vec2(0.0016, 0.0)).g, n3 = nl(q * vec2(0.4, 0.7)).b;
  float cl = smoothstep(0.5, 0.8, n1 * 0.64 + n2 * 0.4 + (n3 - 0.5) * 0.14) * smoothstep(0.01, 0.16, d.y);
  A = mix(A, uCloud, cl * mix(0.72, 0.5, uNight));
  // stars, for whoever looks up
  float ce = max(cos(el), 0.12); vec2 sg = vec2(az * 440.0, el * 70.03), sc = floor(sg); float sh = hash(sc);
  float st = step(0.972, sh) * smoothstep(0.17, 0.0, length((fract(sg) - 0.5 - (vec2(hash(sc + 3.0), hash(sc + 7.0)) - 0.5) * 0.6) * vec2(ce, 1.0))) * (0.55 + 0.45 * sin(uTime * (1.0 + 3.0 * hash(sc + 1.0)) + sh * 60.0));
  float band = smoothstep(0.35, 0.8, nl(vec2(az * 3.0 + el * 0.6, el * 0.5)).r) * smoothstep(0.5, 0.0, abs(el - 0.75 - 0.3 * sin(az * 6.2831853)));
  A += uNight * uStars * (st * vec3(1.0, 0.95, 0.85) * (1.0 - cl) + band * vec3(0.16, 0.2, 0.36));
  // the sun, pressed on like a seal; unpainted, only its outline
  float sd = acos(clamp(dot(d, uSunDir), -1.0, 1.0)); c = max(c, uPool * smoothstep(0.55, 0.12, sd + (nl(d.xy * 1.7).g - 0.5) * 0.35) * smoothstep(-0.01, 0.13, d.y + (n3 - 0.5) * 0.05)); float rr = uSunR * (1.0 + (nl(d.xy * 4.0).r - 0.5) * 0.05), disc = smoothstep(rr + px, rr - px, sd);
  A = mix(A, uSun * (0.94 + 0.1 * grain), disc * (1.0 - cl * 0.55));
  A += uSun * 0.1 * exp(-sd / (uSunR * 2.6)) * uGlow;
  if (uDawn.w * laid > 0.001) { float s2 = acos(clamp(dot(d, uDawn.xyz), -1.0, 1.0)), r2 = 0.058 * (1.0 + (nl(d.xy * 4.0).r - 0.5) * 0.05); A += uSun * 0.2 * exp(-s2 / 0.17) * uDawn.w * laid; A = mix(A, uSun * (0.94 + 0.1 * grain), smoothstep(r2 + px, r2 - px, s2) * (1.0 - cl * 0.4) * uDawn.w * laid); }
  vec3 B = mix(uPaper, uInk, cl * mix(0.1, 0.14, uNight) + st * uNight * 0.9 * uStars);
  B = mix(B, uInk, 0.6 * smoothstep(px * 2.0, 0.0, abs(sd - rr)));
  // three rows of far mountains, low where the river leaves and comes from
  float open = mix(0.42 + 0.58 * smoothstep(0.02, 0.2, abs(abs(abs(az) - 0.25) - 0.25)), 0.16 + 0.84 * smoothstep(0.05, 0.22, abs(az)), uOpen);
  for (int i = 0; i < 3; i++) {
    float f = float(i), k = 3.0 - f; vec4 r1 = nl(vec2(az * k + f * 0.37, 0.13 + f * 0.31)), r2 = nl(vec2(az * k * 4.0 + f * 0.2, 0.71 + f * 0.17));
    float r = (0.03 + (0.24 - 0.05 * f) * pow(r1.r, 2.0) + 0.06 * r2.g * r1.r + 0.012 * (r2.b - 0.5)) * open;
    float m = smoothstep(r + px, r - px, el), deep = 1.0 - clamp(el / max(r, 0.01), 0.0, 1.0); deep = pow(deep, 0.75);
    vec3 hz = skyCol(normalize(vec3(d.x, 0.012, d.z)));
    A = mix(A, mix(mix(hz, uFar * mix(uShade, uLit, 0.45), 0.34 + 0.16 * f), hz, clamp(deep * 1.12, 0.0, 1.0)), m);
    B = mix(B, mix(uPaper, uInk, (0.1 + 0.07 * f) * (1.0 - deep)), m);
    float ln = smoothstep(px * 1.8, 0.0, abs(el - r)) * (0.2 + 0.16 * f);
    B = mix(B, uInk, ln); A = mix(A, uInk, ln * 0.3);
  }
  A = mix(A, uInk, uStain * 0.3); B = mix(B, uInk, uStain * 0.3);
  vec3 o = mix(B, A, c); o *= 1.0 - 0.35 * c * (1.0 - c) * (1.0 - uNight);
  o *= 1.0 - 0.34 * laid * exp(-max(uTop.x - high, 0.0) * 22.0); o = mix(o, uPaper, bare); o = mix(uPaper, o, drawn(420.0, grain));
  gl_FragColor = vec4(o, 0.0);
  #include <colorspace_fragment>
}`;

export function createSky() {
  const uStars = { value: 1 }, uLens = { value: new THREE.Vector4(0, 0, 0.5, 2) }, uTop = { value: new THREE.Vector4(4, 0, 0, 1) }, uDawn = { value: new THREE.Vector4(0, 0, 1, 0) };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { ...U, uStars, uLens, uTop, uDawn }, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false }));
  m.renderOrder = -10; m.frustumCulled = false; m.name = 'sky';
  return { mesh: m, stars: uStars, lens: uLens.value, top: uTop.value, dawn: uDawn.value };
}
