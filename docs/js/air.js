// What the wind carries: petals, leaves, snow, rain and fireflies. Each is a box of small things
// that travels with you, although every one of them stays where it is in the world.
import * as THREE from 'three';
import { painter, U } from './paint.js';
import { hand, pen } from './inscribe.js';
import { mulberry32 } from './util.js';

const MIX = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
const ADD = { ...MIX, blendDst: THREE.OneFactor };

function field({ n, box, fall, drift = [0, 0], size, spin = 1, frag, end = '', geo = new THREE.PlaneGeometry(1, 1), bill = false, opts = {} }) {
  const amt = { value: 0 }, off = { value: new THREE.Vector3() }, wind = new THREE.Vector2(), rng = mulberry32(n + 7), M = new THREE.Matrix4();
  const mat = painter({
    pop: 0, side: THREE.DoubleSide, uniforms: { uAmt: amt, uOff: off }, fhead: 'varying vec3 vS;',
    vhead: 'uniform float uAmt; uniform vec3 uOff; varying vec3 vS;',
    world: `
    vec3 sd = instanceMatrix[3].xyz, bx = vec3(${box.map((x) => x.toFixed(1)).join(',')}); float k = fract(sd.x * 91.7 + sd.y * 47.3 + sd.z * 13.1), k2 = fract(k * 37.7); vS = vec3(k, k2, fract(k2 * 53.3));
    vec3 v = vec3(${drift[0].toFixed(2)}, -${fall.toFixed(2)} * (0.75 + 0.5 * k2), ${drift[1].toFixed(2)});
    vec3 at = sd * bx + v * uTime + uOff + vec3(sin(uTime * (0.5 + k) + k2 * 40.0), 0.0, cos(uTime * (0.6 + k2) + k * 40.0)) * ${(0.5 * spin).toFixed(2)};
    vec3 c = uEye + mod(at - uEye, bx) - bx * vec3(0.5, 0.42, 0.5); float sz = ${size.toFixed(3)} * (0.6 + 0.8 * k2) * step(k, uAmt) * smoothstep(-0.05, 0.25, c.y);
    vec3 e = abs(c - uEye) / bx; sz *= smoothstep(0.5, 0.42, max(e.x, e.z)) * smoothstep(0.5, 1.9, length(c - uEye));
    ${bill ? `vec3 f = normalize(c - uEye), rt = normalize(vec3(-f.z, 0.0, f.x)), up = vec3(0.0, 1.0, 0.0); w.xyz = c + (rt * position.x + up * position.y) * sz;`
      : `float a1 = uTime * (1.0 + 2.2 * k) * ${spin.toFixed(2)} + k * 40.0, a2 = uTime * (0.7 + 1.6 * k2) * ${spin.toFixed(2)} + k2 * 40.0; vec3 q = position * sz; q.xy = mat2(cos(a1), -sin(a1), sin(a1), cos(a1)) * q.xy; q.yz = mat2(cos(a2), -sin(a2), sin(a2), cos(a2)) * q.yz; w.xyz = c + q;`}`,
    frag, end, ...opts,
  });
  const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(rng(), rng(), rng()));
  m.frustumCulled = false; m.visible = false; m.name = 'air';
  return { mesh: m, wind, off: off.value, set(v) { amt.value = v; m.visible = v > 0.002; }, get amount() { return amt.value; } };
}

// The wind itself, the way a brush puts it down: long dry strokes, all one way.
function strokes(n, box) {
  const amt = { value: 0 }, off = { value: new THREE.Vector3() }, way = { value: new THREE.Vector3(0, 0, -1) }, rng = mulberry32(n + 3), M = new THREE.Matrix4(), geo = new THREE.PlaneGeometry(1, 1, 1, 14);
  const mat = painter({
    pop: 0, side: THREE.DoubleSide, uniforms: { uAmt: amt, uOff: off, uWay: way }, vhead: 'uniform float uAmt; uniform vec3 uOff, uWay; varying vec4 vS;', fhead: 'varying vec4 vS;',
    world: `
    vec3 sd = instanceMatrix[3].xyz, bx = vec3(${box.map((x) => x.toFixed(1)).join(',')}); float k = fract(sd.x * 91.7 + sd.y * 47.3 + sd.z * 13.1), k2 = fract(k * 37.7), k3 = fract(k2 * 53.3);
    vec3 at = sd * bx + uOff * (0.8 + 0.45 * k2), mid = uEye + mod(at - uEye, bx) - bx * vec3(0.5, 0.36, 0.5), e = mid - uEye; float u = position.y;
    vec3 sideV = normalize(cross(uWay, e + vec3(0.0, 0.003, 0.0))); float bend = sin(u * (2.2 + 3.0 * k) + k2 * 6.28 + uTime * 1.3) * (0.06 + 0.2 * k3);
    w.xyz = mid + uWay * u * (3.0 + 6.0 * k3) + sideV * (position.x * (0.05 + 0.24 * k2 * k2 * k2) * (0.35 + 0.65 * sin(3.1416 * smoothstep(-0.5, 0.75, u))) + bend);
    float gap = length(cross(e, uWay)), rim = max(abs(e.x) / bx.x, abs(e.z) / bx.z); vS = vec4(k, k2, k3, smoothstep(k * 0.85, k * 0.85 + 0.15, uAmt) * smoothstep(0.7, 2.4, gap) * smoothstep(0.5, 0.4, rim) * smoothstep(0.1, 0.7, mid.y));`,
    frag: 'float t = vUv.y, x = abs(vUv.x - 0.5) * 2.0, g = nz(vec2(vUv.x * 0.09 + vS.x * 7.0, t * 0.035 + vS.y * 5.0)).r, h = nz(vec2(vUv.x * 0.4 + vS.y * 3.0, t * 0.02 + vS.x)).g; float dry = smoothstep(0.12, 0.5, g * 0.6 + h * 0.6 - 0.34 * t * t - 0.1 * x); alpha = vS.w * smoothstep(0.0, 0.12, t) * smoothstep(1.0, 0.62, t) * smoothstep(1.0, 0.55, x) * dry * (0.4 + 0.45 * vS.z);',
    end: 'gl_FragColor = vec4(vS.y > 0.86 ? vec3(0.8, 0.6, 0.26) : uInk, alpha);', ...MIX,
  });
  const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(rng(), rng(), rng()));
  m.frustumCulled = false; m.visible = false; m.name = 'air';
  return { mesh: m, wind: new THREE.Vector2(), off: off.value, way: way.value, set(v) { amt.value = v; m.visible = v > 0.004; }, get amount() { return amt.value; } };
}

// An old song about leaving and coming back, blown apart by that wind: “When I set out, the willows swayed;
// now that I return, the snow falls thick.” Four columns, four characters each, over two thousand years old.
const SONG = '昔我往矣杨柳依依今我来思雨雪霏霏';
function characters(groups, box) {
  const n = groups * 4, amt = { value: 0 }, off = { value: new THREE.Vector3() }, rng = mulberry32(61), M = new THREE.Matrix4(), geo = new THREE.PlaneGeometry(1, 1), cv = document.createElement('canvas'), tex = new THREE.CanvasTexture(cv); cv.width = cv.height = 1024; tex.anisotropy = 4;
  pen('zh', SONG).then(() => { const x = cv.getContext('2d'), [st, face] = hand('zh'); x.font = `${st}214px "${face}", KaiTi, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; [...SONG].forEach((h, i) => x.fillText(h, 128 + 256 * (i % 4), 132 + 256 * Math.floor(i / 4))); tex.needsUpdate = true; }).catch(() => {});
  const cell = new Float32Array(n * 2); for (let i = 0; i < n; i++) { cell[i * 2] = i % 4; cell[i * 2 + 1] = Math.floor(i / 4) % 4; } geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 2));
  const mat = painter({
    pop: 0, side: THREE.DoubleSide, uniforms: { uAmt: amt, uOff: off, uSong: { value: tex } }, vhead: 'uniform float uAmt; uniform vec3 uOff; attribute vec2 aCell; varying vec4 vS; varying vec2 vCell;', fhead: 'uniform sampler2D uSong; varying vec4 vS; varying vec2 vCell;',
    world: `
    vec3 sd = instanceMatrix[3].xyz, bx = vec3(${box.map((x) => x.toFixed(1)).join(',')}); float k = fract(sd.x * 91.7 + sd.y * 47.3 + sd.z * 13.1), k2 = fract(k * 37.7), j = fract(k2 * 53.3 + aCell.x * 0.377), size = 0.55 + 0.5 * k2; vCell = aCell;
    vec3 mid = uEye + mod(sd * bx + uOff * (0.5 + 0.2 * k2) - uEye, bx) - bx * 0.5; mid.y = 1.2 + 3.4 * sd.y; vec3 e = mid - uEye; float far = length(e.xz), loose = smoothstep(17.0, 3.0, far);
    vec3 f = normalize(vec3(e.x, 0.0, e.z)), rt = vec3(-f.z, 0.0, f.x), up = vec3(0.0, 1.0, 0.0); float a = loose * (j - 0.5) * 2.6 + 0.12 * sin(uTime * 1.7 + j * 40.0), t = uTime * 0.9 + j * 30.0;
    mid += up * (1.5 - aCell.x) * size * 1.02 + (rt * sin(t + j * 9.0) + up * cos(t * 1.3)) * loose * (0.3 + 1.1 * j);
    vec2 q = mat2(cos(a), -sin(a), sin(a), cos(a)) * position.xy * size; w.xyz = mid + rt * q.x + up * q.y;
    vS = vec4(k, loose, j, smoothstep(k * 0.6, k * 0.6 + 0.3, uAmt) * smoothstep(1.4, 3.6, far) * smoothstep(0.5, 0.36, max(abs(e.x) / bx.x, abs(e.z) / bx.z)));`,
    frag: 'float ink = texture2D(uSong, (vec2(vCell.x, 3.0 - vCell.y) + vUv) * 0.25).a, g = nz(vUv * 0.17 + vS.xz * 3.0).r * 0.6 + nz(vUv * 0.5 + vS.zx).g * 0.4; alpha = vS.w * ink * smoothstep(vS.y * 0.72 - 0.12, vS.y * 0.72 + 0.1, g) * 0.86;',
    end: 'gl_FragColor = vec4(vS.x > 0.8 ? vec3(0.76, 0.2, 0.13) : uInk, alpha);', ...MIX,
  });
  const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < groups; i++) { M.makeTranslation(rng(), rng(), rng()); for (let k = 0; k < 4; k++) m.setMatrixAt(i * 4 + k, M); }
  m.frustumCulled = false; m.visible = false; m.name = 'air'; return { mesh: m, wind: new THREE.Vector2(), off: off.value, set(v) { amt.value = v; m.visible = v > 0.004; }, get amount() { return amt.value; } };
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
  air.strokes = strokes(210, [30, 9, 46]); air.song = characters(16, [26, 1, 46]);
  const all = ['petals', 'leaves', 'snow', 'rain', 'fireflies', 'strokes', 'song'].map((k) => air[k]); root.add(...all.map((f) => f.mesh));
  // One wind for all of them (metres a second), on top of what each does by itself.
  air.flow = new THREE.Vector2(); air.update = (dt) => { for (const f of all) { f.off.x += (f.wind.x + air.flow.x) * dt; f.off.z += (f.wind.y + air.flow.y) * dt; } };
  return air;
}
export { MIX, ADD };
