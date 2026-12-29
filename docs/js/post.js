// On a flat screen the finished frame goes over real paper once more: contour lines where one
// thing stands in front of another, the fibre of the sheet, and a margin the brush never reached.
import * as THREE from 'three';
import { U, GLSL } from './paint.js';

const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const FS = `
varying vec2 vUv; uniform sampler2D tCol, tDep; uniform vec2 uPx, uNF; uniform float uThin, uAspect, uMargin, uLines, uRush, uDim, uZ0, uZ1, uSoft; uniform vec4 uFrame; uniform vec3 uVeil;
${GLSL}
float z(vec2 p){ float d = texture(tDep, p).r; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
void main(){
  vec2 uv = vUv, sc = vec2(uAspect, 1.0);
  vec4 n = nl(uv * sc * 1.9), f = nl(uv * sc * 5.3 + 0.37);
  vec4 c = texture(tCol, uv); if (uScroll > 0.5 && texture(tDep, uv).r > 0.99999) c = vec4(uPaper, 0.0);
  if (uRush > 0.003) { vec2 d = (uv - 0.5) * uRush * 0.16; vec4 s = c; for (int i = 1; i < 9; i++) s += texture(tCol, uv - d * float(i) * 0.125); c = s / 9.0; }
  vec2 w = (vec2(n.r, n.g) - 0.5) * uPx * 3.0, px = uPx * (0.75 + 0.9 * f.r);
  float z0 = z(uv + w), zl = z(uv + w - vec2(px.x, 0.0)), zr = z(uv + w + vec2(px.x, 0.0)), zu = z(uv + w + vec2(0.0, px.y)), zd = z(uv + w - vec2(0.0, px.y));
  float e = max(abs(zl + zr - 2.0 * z0), abs(zu + zd - 2.0 * z0)) / max(min(z0, min(min(zl, zr), min(zu, zd))) - uZ0, uZ1);
  float k = max(c.a, max(max(texture(tCol, uv - vec2(uPx.x * 1.5, 0.0)).a, texture(tCol, uv + vec2(uPx.x * 1.5, 0.0)).a), max(texture(tCol, uv - vec2(0.0, uPx.y * 1.5)).a, texture(tCol, uv + vec2(0.0, uPx.y * 1.5)).a)));
  // a blade of grass or a strand of willow is its own stroke: it needs no outline
  vec2 q2 = uPx * 2.6; vec4 t2 = (vec4(z(uv - vec2(q2.x, 0.0)), z(uv + vec2(q2.x, 0.0)), z(uv - vec2(0.0, q2.y)), z(uv + vec2(0.0, q2.y))) - z0) / max(z0 - uZ0, uZ1);
  float thin = max(smoothstep(0.02, 0.06, min(abs(t2.x), abs(t2.y))) * step(0.0, t2.x * t2.y), smoothstep(0.02, 0.06, min(abs(t2.z), abs(t2.w))) * step(0.0, t2.z * t2.w));
  float zn = max(min(z0, min(min(zl, zr), min(zu, zd))) - uZ0, 0.0);
  float ln = smoothstep(0.03, 0.16, e) * clamp(k, 0.0, 1.0) * exp(-pow(zn * uFog, 1.35)) * uLines * (0.55 + 0.75 * f.g) * (1.0 - uRush) * (1.0 - thin * mix(0.86, uThin, uNight));
  vec3 o = mix(c.rgb, uInk, clamp(ln, 0.0, 0.85));
  o *= 1.0 + (f.b - 0.5) * 0.075 + (n.b - 0.5) * 0.05;                       // the sheet
  vec2 b0 = (uv - uFrame.xy) * sc, b1 = (uFrame.zw - uv) * sc; float wash = (nl(uv * sc * vec2(0.42, 0.3) + 0.21).g - 0.5) * 0.9 + (n.r - 0.5) * 0.35;
  float m = min(min(b0.x + wash * uSoft, b1.x), min(b0.y, b1.y)) + (nl(uv * sc * vec2(0.55, 0.9) + 0.6).g - 0.5) * 0.045 + (nl(uv * sc * vec2(3.0, 7.0)).r - 0.5) * 0.028 + (f.b - 0.5) * 0.008;
  o = mix(uPaper * (1.0 + (f.b - 0.5) * 0.06), o, mix(1.0, smoothstep(0.004, 0.022 + uSoft * 0.5 * smoothstep(0.25, 0.0, b0.x - 0.1), m) * mix(uVeil.z, 1.0, smoothstep(uVeil.x, uVeil.y, uv.x + wash * 0.07)), uMargin));
  o *= 1.0 - uDim;
  gl_FragColor = vec4(o, 1.0);
  #include <colorspace_fragment>
}`;

// 16 x 16 looks into the depth of the picture, each packed into two bytes.
const DEEP = 'varying vec2 vUv; uniform sampler2D tDep; uniform vec2 uNF; uniform vec4 uAt; void main(){ float d = texture(tDep, clamp(uAt.xy + (vUv - 0.5) * uAt.zw, 0.002, 0.998)).r, z = uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)), v = clamp(log2(z + 1.0) / 11.0, 0.0, 0.9999) * 255.0; gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0); }';

export function createPost(renderer) {
  let rt = null, peep = null;
  const uni = { ...U, tCol: { value: null }, tDep: { value: null }, uPx: { value: new THREE.Vector2() }, uNF: { value: new THREE.Vector2(0.1, 1500) }, uAspect: { value: 1 }, uMargin: { value: 1 }, uThin: { value: 0.45 }, uLines: { value: 1 }, uRush: { value: 0 }, uDim: { value: 0 }, uZ0: { value: 0 }, uZ1: { value: 0.2 }, uSoft: { value: 0 }, uVeil: { value: new THREE.Vector3(-1, -0.5, 1) }, uFrame: { value: new THREE.Vector4(0, 0, 1, 1) } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: uni, vertexShader: VS, fragmentShader: FS, depthTest: false, depthWrite: false }));
  quad.frustumCulled = false;
  const scene = new THREE.Scene(), cam = new THREE.Camera(); scene.add(quad);
  function resize(w, h, samples = 4) {
    if (rt) { rt.depthTexture.dispose(); rt.dispose(); }
    rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
    uni.tCol.value = rt.texture; uni.tDep.value = rt.depthTexture; uni.uPx.value.set(1 / w, 1 / h); uni.uAspect.value = w / h;
  }
  return {
    uni, resize, scene, cam,
    get target() { return rt; },
    // x, y: where in the picture (0..1). w, h: how much of it. Gives distances along the line of sight.
    depths(x, y, w, h) {
      peep ??= { rt: new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), at: { value: new THREE.Vector4() }, quad: null };
      peep.quad ??= new THREE.Mesh(quad.geometry, new THREE.ShaderMaterial({ uniforms: { tDep: uni.tDep, uNF: uni.uNF, uAt: peep.at }, vertexShader: VS, fragmentShader: DEEP, depthTest: false, depthWrite: false })); peep.quad.frustumCulled = false; peep.at.value.set(x, y, w, h);
      const px = new Uint8Array(1024); renderer.setRenderTarget(peep.rt); renderer.render(peep.quad, cam); const got = renderer.readRenderTargetPixelsAsync(peep.rt, 0, 0, 16, 16, px); renderer.setRenderTarget(null);
      return got.then(() => Array.from({ length: 256 }, (_, i) => 2 ** (((px[i * 4] + px[i * 4 + 1] / 255) / 255) * 11) - 1));
    },
    render(world, camera) {
      uni.uNF.value.set(camera.near, camera.far);
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(world, camera);
      renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, cam);
    },
  };
}
