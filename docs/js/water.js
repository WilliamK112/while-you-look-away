// The river itself: a shallow, almost still mirror. Steps leave rings on it; the wind draws lines.
import * as THREE from 'three';
import { U, GLSL } from './paint.js';

export const RINGS = 20;
export function createWater(renderer) {
  const rt = new THREE.WebGLRenderTarget(960, 540, { type: THREE.HalfFloatType, samples: 0 });
  const uni = { ...U, uRefl: { value: rt.texture }, uReflM: { value: new THREE.Matrix4() }, uHasRefl: { value: 1 }, uRing: { value: Array.from({ length: RINGS }, () => new THREE.Vector4(0, 0, -99, 0)) }, uRain: { value: 0 }, uIce: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec3 vW; varying vec4 vR; uniform mat4 uReflM; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vR = uReflM * w; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `
varying vec3 vW; varying vec4 vR; uniform sampler2D uRefl; uniform float uHasRefl, uRain, uIce; uniform vec4 uRing[${RINGS}];
${GLSL}
float hsh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
void main(){
  if (uScroll < 0.5 && -vW.z < uRoll) discard;
  vec3 v = uEye - vW; float dist = length(v); vec3 V = uScroll > 0.5 ? normalize(uSide) : v / dist; vec2 q = vW.xz;
  float near = smoothstep(60.0, 4.0, dist);
  vec4 a = nz(q * 0.045 + uTime * vec2(0.006, 0.011)), b = nz(q * 0.16 - uTime * vec2(0.012, 0.009));
  vec2 g = ((a.rg - 0.5) * 0.9 + (b.rg - 0.5) * 0.5 * near) * 0.045;
  float ring = 0.0;
  for (int i = 0; i < ${RINGS}; i++) {
    vec4 r = uRing[i]; float t = uTime - r.z; if (t < 0.0 || t > 4.5 || r.w <= 0.0) continue;
    vec2 e = q - r.xy; float d = length(e) + 1e-4, w = 0.12 + t * 0.95, x = d - w, y = d - w * 0.62;
    float k = r.w * exp(-t * 1.05) * smoothstep(0.0, 0.12, t);
    float w1 = exp(-x * x * 55.0), w2 = exp(-y * y * 70.0) * 0.6;
    g += (e / d) * (w1 + w2) * k * 0.09; ring += (w1 + w2) * k;
  }
  if (uRain > 0.0) for (int i = 0; i < 2; i++) {               // rain: small rings everywhere
    vec2 cp = q * (1.3 + float(i) * 0.5), ce = floor(cp), f = fract(cp) - 0.5; float t = fract(uTime * 0.9 + hsh(ce + float(i) * 9.0));
    vec2 o = (vec2(hsh(ce + 1.7), hsh(ce + 5.1)) - 0.5) * 0.5; float x = length(f - o) - t * 0.3;
    ring += exp(-x * x * 900.0) * (1.0 - t) * uRain * near * 0.9;
  }
  vec3 up = normalize(vec3(g.x, 1.0, g.y)), rd = reflect(-V, up); rd.y = abs(rd.y);
  vec3 R;
  if (uHasRefl > 0.5) { vec4 t = vR; t.xy += g * t.w * (0.5 + 0.75 * near); R = texture(uRefl, clamp(t.xy / t.w, 0.002, 0.998)).rgb; }
  else R = mix(uPaper, skyCol(rd), wet(uEye + normalize(rd) * 500.0));
  vec3 wcol = uWater; float age = 0.0; if (uScroll > 0.5) { age = ageAt(vW.z); wcol = age < 1.0 ? mix(vec3(0.42, 0.7, 0.68), vec3(0.3, 0.58, 0.58), age) : age < 2.0 ? mix(vec3(0.3, 0.58, 0.58), vec3(0.86, 0.6, 0.33), age - 1.0) : mix(vec3(0.86, 0.6, 0.33), vec3(0.36, 0.46, 0.66), age - 2.0); }
  float c = wet(vW), fr = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
  vec3 body = mix(mix(uPaper, uInk, 0.05 + 0.05 * (1.0 - uNight)), wcol, c);
  vec3 o = mix(body, R, mix(0.4, 0.94, fr) * (uScroll > 0.5 ? 0.0 : 1.0));
  // lines of the current, as they are drawn on old scrolls: thin, level, broken
  float fl = q.y * 0.55 + (a.r - 0.5) * 5.0 + (b.g - 0.5) * 0.9, ln = smoothstep(0.045, 0.0, abs(fract(fl) - 0.5)) * smoothstep(0.52, 0.7, nz(q * vec2(0.05, 0.02) + 3.7).r);
  o = mix(o, uInk, ln * 0.3 * smoothstep(70.0, 8.0, dist));
  o = mix(o, mix(uInk, vec3(1.0), 0.55 + 0.45 * uNight), clamp(ring, 0.0, 1.0) * 0.5);
  if (uIce > 0.0) { float ic = smoothstep(0.55, 0.62, nz(q * 0.05).r * 0.62 + nz(mat2(0.8, 0.6, -0.6, 0.8) * q * 0.0173 + 0.31).g * 0.42 + (nz(q * 0.3).g - 0.5) * 0.2) * (uScroll > 0.5 ? 1.0 : smoothstep(190.0, 60.0, dist)) * uIce * (uScroll > 0.5 ? smoothstep(2.4, 3.0, age) : 1.0); o = mix(o, mix(uPaper, vec3(0.72, 0.8, 0.95), c), ic * 0.6); }
  float air = airAt(vec3(vW.x, 6.0, vW.z));
  o = mix(o, mix(uPaper, skyCol(normalize(vec3(-V.x, 0.012, -V.z))), c), air * 0.9);
  if (uScroll < 0.5) o *= 1.0 - 0.62 * exp(-max(-vW.z - uRoll, 0.0) * 0.16);
  o = mix(uPaper, o, drawn(uScroll > 0.5 ? 0.0 : dist, a.g));
  gl_FragColor = vec4(o, 0.0);
  #include <colorspace_fragment>
}`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1500).rotateX(-Math.PI / 2), mat);
  mesh.name = 'water'; mesh.position.z = -300; mesh.renderOrder = -5; mesh.frustumCulled = false;

  // The mirrored world, drawn from below the surface.
  const cam = new THREE.PerspectiveCamera(), e = new THREE.Vector3(), f = new THREE.Vector3(), u = new THREE.Vector3(), t = new THREE.Vector3();
  const plane = new THREE.Plane(), cp = new THREE.Vector4(), q4 = new THREE.Vector4();
  function reflect(scene, camera) {
    camera.getWorldPosition(e); camera.getWorldDirection(f); u.set(0, 1, 0).applyQuaternion(camera.getWorldQuaternion(new THREE.Quaternion()));
    cam.position.set(e.x, -e.y, e.z); cam.up.set(u.x, -u.y, u.z); t.set(e.x + f.x, -(e.y + f.y), e.z + f.z); cam.lookAt(t);
    cam.near = camera.near; cam.far = camera.far; cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    cam.projectionMatrix.copy(camera.projectionMatrix);
    uni.uReflM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    // keep only what stands above the water
    plane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, -0.02, 0)).applyMatrix4(cam.matrixWorldInverse);
    cp.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const P = cam.projectionMatrix.elements;
    q4.set((Math.sign(cp.x) + P[8]) / P[0], (Math.sign(cp.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]);
    cp.multiplyScalar(2 / cp.dot(q4));
    P[2] = cp.x; P[6] = cp.y; P[10] = cp.z + 1; P[14] = cp.w;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const old = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false;
    mesh.visible = false;
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    renderer.setRenderTarget(old); renderer.xr.enabled = xr; mesh.visible = true;
  }
  let ri = 0;
  return {
    mesh, uni, cam, reflect,
    ring(x, z, k = 1) { uni.uRing.value[ri].set(x, z, U.uTime.value, k); ri = (ri + 1) % RINGS; },
    resize(w, h) { rt.setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h))); },
    setMirror(on) { uni.uHasRefl.value = on ? 1 : 0; },
  };
}
