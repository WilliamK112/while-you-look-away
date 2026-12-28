// What the wind carries: petals, leaves, snow, rain and fireflies. Each is a box of small things
// that travels with you, although every one of them stays where it is in the world.
import * as THREE from 'three';
import { painter, U } from './paint.js';
import { mulberry32 } from './util.js';

const MIX = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const ADD = { ...MIX, blendDst: THREE.OneFactor };

function field({ n, box, fall, drift = [0, 0], size, spin = 1, frag, end = '', geo = new THREE.PlaneGeometry(1, 1), bill = false, opts = {} }) {
  const amt = { value: 0 }, wind = { value: new THREE.Vector2() }, rng = mulberry32(n + 7), M = new THREE.Matrix4();
  const mat = painter({
    pop: 0, side: THREE.DoubleSide, uniforms: { uAmt: amt, uDrift: wind }, fhead: 'varying vec3 vS;',
    vhead: 'uniform float uAmt; uniform vec2 uDrift; varying vec3 vS;',
    world: `
    vec3 sd = instanceMatrix[3].xyz, bx = vec3(${box.map((x) => x.toFixed(1)).join(',')}); float k = fract(sd.x * 91.7 + sd.y * 47.3 + sd.z * 13.1), k2 = fract(k * 37.7); vS = vec3(k, k2, fract(k2 * 53.3));
    vec3 v = vec3(${drift[0].toFixed(2)} + uDrift.x, -${fall.toFixed(2)} * (0.75 + 0.5 * k2), ${drift[1].toFixed(2)} + uDrift.y);
    vec3 at = sd * bx + v * uTime + vec3(sin(uTime * (0.5 + k) + k2 * 40.0), 0.0, cos(uTime * (0.6 + k2) + k * 40.0)) * ${(0.5 * spin).toFixed(2)};
    vec3 c = uEye + mod(at - uEye, bx) - bx * vec3(0.5, 0.42, 0.5); float sz = ${size.toFixed(3)} * (0.6 + 0.8 * k2) * step(k, uAmt) * smoothstep(-0.05, 0.25, c.y);
    vec3 e = abs(c - uEye) / bx; sz *= smoothstep(0.5, 0.42, max(e.x, e.z));
    ${bill ? `vec3 f = normalize(c - uEye), rt = normalize(vec3(-f.z, 0.0, f.x)), up = vec3(0.0, 1.0, 0.0); w.xyz = c + (rt * position.x + up * position.y) * sz;`
      : `float a1 = uTime * (1.0 + 2.2 * k) * ${spin.toFixed(2)} + k * 40.0, a2 = uTime * (0.7 + 1.6 * k2) * ${spin.toFixed(2)} + k2 * 40.0; vec3 q = position * sz; q.xy = mat2(cos(a1), -sin(a1), sin(a1), cos(a1)) * q.xy; q.yz = mat2(cos(a2), -sin(a2), sin(a2), cos(a2)) * q.yz; w.xyz = c + q;`}`,
    frag, end, ...opts,
  });
  const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(rng(), rng(), rng()));
  m.frustumCulled = false; m.visible = false; m.name = 'air';
  return { mesh: m, wind: wind.value, set(v) { amt.value = v; m.visible = v > 0.002; }, get amount() { return amt.value; } };
}

export function createAir() {
  const root = new THREE.Group();
  const air = {
    root,
    petals: field({ n: 900, box: [46, 15, 46], fall: 0.55, drift: [0.5, 0.35], size: 0.125, frag: 'vec2 q = vUv - 0.5; q.x *= 1.0 + 1.1 * (q.y + 0.5); if (length(q * vec2(1.7, 1.05)) > 0.5 || (q.y > 0.36 && abs(q.x) < 0.06)) discard; col = mix(vec3(0.95, 0.55, 0.65), vec3(1.0, 0.88, 0.9), vS.y); lit = 0.35; dens = 0.25; lineK = 0.0;' }),
    leaves: field({ n: 620, box: [50, 17, 50], fall: 0.85, drift: [0.8, 0.2], size: 0.17, spin: 1.2, frag: 'vec2 q = vUv - 0.5; float an = atan(q.x, q.y), r = length(q) * 2.0; if (r > 0.45 + 0.5 * pow(abs(cos(an * 2.5)), 1.6)) discard; col = mix(vec3(0.85, 0.2, 0.1), vec3(0.96, 0.66, 0.16), vS.y); line = smoothstep(0.05, 0.0, abs(sin(an * 2.5)) * r) * 0.5; lit = 0.5; dens = 0.5; lineK = 0.0;' }),
    snow: field({ n: 2600, box: [44, 16, 44], fall: 0.8, drift: [0.35, 0.1], size: 0.055, spin: 0.6, bill: true, frag: 'float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard; col = vec3(0.97, 0.98, 1.0); lit = 0.0; own = 1.0; alpha = smoothstep(1.0, 0.35, r) * 0.9;', end: 'gl_FragColor = vec4(mix(uPaper, vec3(0.97, 0.98, 1.0), 0.9), alpha);', opts: MIX }),
    rain: field({ n: 3400, box: [30, 13, 30], fall: 13, drift: [1.6, 0], size: 1, spin: 0, bill: true, geo: new THREE.PlaneGeometry(0.02, 1.15), frag: 'alpha = smoothstep(0.0, 0.6, vUv.y) * smoothstep(1.0, 0.85, vUv.y) * smoothstep(0.5, 0.2, abs(vUv.x - 0.5)) * (0.35 + 0.5 * vS.y);', end: 'gl_FragColor = vec4(mix(uInk, vec3(0.5, 0.66, 0.74), 0.5 + 0.4 * vS.z), alpha);', opts: MIX }),
    fireflies: field({ n: 260, box: [48, 7, 48], fall: 0.0, size: 0.3, spin: 2.6, bill: true, frag: 'float r = length(vUv - 0.5) * 2.0, b = pow(0.5 + 0.5 * sin(uTime * (1.2 + 1.8 * vS.x) + vS.y * 60.0), 3.0); alpha = (pow(max(0.0, 1.0 - r), 3.0) * 0.55 + smoothstep(0.16, 0.08, r)) * b;', end: 'gl_FragColor = vec4(1.0, 0.83, 0.38, alpha);', opts: ADD }),
  };
  root.add(...['petals', 'leaves', 'snow', 'rain', 'fireflies'].map((k) => air[k].mesh));
  return air;
}
export { MIX, ADD };
