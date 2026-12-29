// The end of the road. The nearer the reeds, the lighter you are. The view steps back out of you, and for the first
// time you see who has been walking here all along; and that somebody is coming away, grain by grain, as gold.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { PART } from './town.js';
import { figure } from './people.js';
import { painter, U } from './paint.js';
import { DUST, RING, WHIRL } from './gold.js';
import { mid } from './land.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, damp, deg, easeInOut, lerp, mulberry32, rad, smooth, TOUCH } from './util.js';

const ROBE = '#4a4f7a', TRIM = '#f4eee0', SASH = '#c8402e', SKIN = '#eec7a3', TAU = Math.PI * 2;

// You, as everyone else has always seen you: an old back, white hair, a stick.
function elder() {
  const B = new Build(); B.fine = 2.6; figure(B, { robe: '#5d66a3', sash: SASH, collar: TRIM, hair: '#f3efe6', hairPart: 11, arms: 'cane' });
  return B.use('#8a4a2c').sweep([v3(-0.1, 1.655, 0.03), v3(0, 1.664, 0.036), v3(0.098, 1.676, 0.03)], [0.005, 0.0065, 0.004], 7, { sub: 3 }).ball(0.102, 1.677, 0.03, 0.013, { seg: 8 }).geo();
}
const shoe = () => new Build().use('#3a2b2b').ball(0, 0.035, -0.03, 0.055, { sz: 1.9, sy: 0.7, seg: 14 }).geo();
// The stick hangs from the hand that holds it.
const stick = () => new Build().use('#6d4a32').sweep([v3(0.012, -0.97, -0.075), v3(0.004, -0.5, -0.03), v3(0, 0, 0), v3(-0.004, 0.13, 0.012), v3(-0.012, 0.185, 0.05), v3(-0.02, 0.17, 0.09)], [0.011, 0.0125, 0.015, 0.0155, 0.017, 0.014], 9, { sub: 4 }).geo();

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
  const { scene, walk, engine, gold } = G, me = walk.me, rng = mulberry32(80), F = { on: false, u: 0, t: 0, gone: 0, out: 0 };
  // ---- a body that comes apart: k says in which order, the noise says where exactly ----
  const gone = { value: -0.4 }, pulse = { value: 0 }, key = { value: v3(0, 1, 0) }, move = { value: 0 };
  const skin = (order) => painter({
    pop: 0, alphaToCoverage: true, side: THREE.DoubleSide, uniforms: { uGone: gone, uPulse: pulse, uKey: key, uMove: move }, vhead: 'attribute float sway; varying float vP; varying vec3 vL; uniform float uMove;', vert: `vL = p; vP = sway; vK = ${order}; if (sway > 7.5 && sway < 8.5) { float h = max(0.0, 1.0 - p.y); p.z += h * h * (0.05 + 0.11 * uMove) + h * h * 0.05 * sin(uTime * 5.0 + p.x * 9.0) * uMove; p.x += h * h * 0.04 * sin(uTime * 3.1 + p.z * 8.0); }`, fhead: 'varying float vP; varying vec3 vL; uniform float uGone, uPulse; uniform vec3 uKey;',
    frag: `
    vec4 n0 = nz(vL.xy * 3.3 + vL.z * 2.1), n1 = nz(vL.zx * 9.7 + vL.y * 6.3); float e = vK + (n0.g - 0.5) * 0.42 + (n1.r - 0.5) * 0.34 - uGone; if (e < 0.0) discard;
    float rim = smoothstep(0.085, 0.0, e), soon = smoothstep(0.5, 0.0, e); own = 1.0; col = vC; lit = 0.35; { float w = dot(N, normalize(uKey)); col *= mix(mix(vec3(0.62, 0.5, 0.56), vec3(0.9, 0.8, 0.78), smoothstep(-0.35, 0.12, w)), vec3(1.05, 1.0, 0.95), smoothstep(0.1, 0.55, w + (n0.r - 0.5) * 0.2)); }
    if (vP > 6.5 && vP < 7.5) { col = mix(col, vec3(1.0, 0.8, 0.4), uPulse); glow += vec3(1.0, 0.66, 0.24) * uPulse * 0.9; line = 0.0; }
    else if (vP > 10.5 && vP < 11.5) { line = smoothstep(0.6, 0.8, nz(vUv * vec2(2.6, 0.5)).a) * 0.34; glow += vec3(0.05, 0.06, 0.09); }
    else if (vP > 7.5 && vP < 8.5) { float fo = abs(fract(vUv.x * 9.0 + 0.07 * sin(vUv.y * 5.0 + vUv.x * 31.0)) - 0.5) * 2.0, dn = smoothstep(1.0, 0.12, vUv.y); col *= mix(1.0, 0.8 + 0.3 * smoothstep(0.0, 0.8, fo), dn); line = smoothstep(0.17, 0.04, fo) * 0.42 * dn; }
    else if (vP > 8.5) line = 0.0;
    else if (vP > 2.5) { float a = vUv.x * 7.0 + 0.32 * sin(vUv.y * 3.6 + vUv.x * 9.0), fo = abs(fract(a) - 0.5) * 2.0, wd = mix(0.05, 0.2, smoothstep(0.2, 1.0, vUv.y)); col *= 0.8 + 0.3 * smoothstep(0.0, 0.75, fo); line = (1.0 - smoothstep(wd * 0.35, wd, fo)) * 0.32 * smoothstep(0.1, 0.5, vUv.y); }
    else if (vP > 0.5) { float fold = abs(fract(vUv.x * 9.0 + 0.06 * sin(vUv.y * 9.0)) - 0.5); line = smoothstep(0.4, 0.5, fold) * 0.3; }
    col = mix(col, vec3(1.0, 0.78, 0.4), soon * 0.45); glow += vec3(1.0, 0.7, 0.28) * (rim * 1.2 + soon * soon * 0.3); lineK = 1.0 - 0.6 * soon; float cov = 1.0 - 0.5 * smoothstep(0.24, 0.0, e);`, end: 'gl_FragColor.a *= cov;',
  });
  const part = (geo, mat, to) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.name = 'self'; to.add(o); return o; };
  // In a headset you keep your own eyes: there it is your hands that go.
  const armM = [0.24, 0].map((late) => skin(`clamp((p.z + 0.2) / 0.44, 0.0, 1.0) + ${late.toFixed(2)}`)), bodyM = skin('clamp(p.y / 1.34, 0.0, 1.0) * 0.9 + 0.08'), hands = new THREE.Group(), arms = [1, -1].map((k, i) => part(arm(k), armM[i], hands)), lap = part(robe(), bodyM, hands); arms.forEach((a, i) => { a.k = i ? -1 : 1; });
  // Everywhere else you see all of yourself. The hem goes first, and the back, that the wind can reach; the head last.
  const ORDER = 'clamp(p.y / 1.72, 0.0, 1.0) * 0.8 + 0.2 * smoothstep(0.2, -0.22, p.z)', order = (p) => clamp(p.y / 1.72) * 0.8 + 0.2 * smooth((0.2 - p.z) / 0.42), flesh = skin(ORDER), self = new THREE.Group(), fig = part(elder(), flesh, self), feet = [0, 1].map(() => part(shoe(), skin('0.0'), self)), cane = part(stick(), skin('0.5 + 0.4 * p.y'), self); scene.add(hands, self);
  // Grains lie on the surface, and leave when their part of it goes.
  const lie = (o, n, k, weight = () => 1) => {
    const P = o.geometry.attributes.position, I = o.geometry.index, N = I.count / 3, A = [v3(), v3(), v3()], area = [], out = []; let sum = 0;
    for (let i = 0; i < N; i++) { A.forEach((q, j) => q.fromBufferAttribute(P, I.getX(i * 3 + j))); const z = weight(A[0]); sum += A[1].sub(A[0]).cross(A[2].sub(A[0])).length() * z; area.push(sum); }
    for (let i = 0; i < n; i++) { const r = rng() * sum; let a = 0, b = N - 1; while (a < b) { const m = (a + b) >> 1; if (area[m] < r) a = m + 1; else b = m; } A.forEach((q, j) => q.fromBufferAttribute(P, I.getX(a * 3 + j))); const u = Math.sqrt(rng()), v = rng(), p = A[0].clone().multiplyScalar(1 - u).addScaledVector(A[1], u * (1 - v)).addScaledVector(A[2], u * v); out.push({ o, p, k: k(p) + (rng() - 0.5) * 0.4 }); }
    return out;
  };
  const few = TOUCH ? 0.4 : 1, palm = (p) => lerp(3.2, 0.5, smooth((p.z + 0.1) / 0.3)), skins = { hands: [...lie(arms[0], 2100 * few, (p) => clamp((p.z + 0.2) / 0.44) + 0.24, palm), ...lie(arms[1], 2100 * few, (p) => clamp((p.z + 0.2) / 0.44), palm), ...lie(lap, 1300 * few, (p) => clamp(p.y / 1.34) * 0.9 + 0.08)], self: lie(fig, 5200 * few, order) }; for (const l of Object.values(skins)) l.sort((a, b) => a.k - b.k);
  const below = (l, k) => { let a = 0, b = l.length; while (a < b) { const m = (a + b) >> 1; if (l[m].k < k) a = m + 1; else b = m; } return a; };

  const W = v3(), T1 = v3(), q0 = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'); let owed = 0, yaw = 0, ph = 0, creep = 0, still = 0, dip = 0, burst = 0, heart = v3();
  const let_go = (g, kind = DUST, big = 1) => { const p = T1.copy(g.p).applyMatrix4(g.o.matrixWorld), a = rng() * TAU, v = 0.08 + 0.3 * rng(); gold.emit(p.x, p.y, p.z, me.vx * 0.85 + Math.cos(a) * v, 0.1 + 0.4 * rng(), me.vz * 0.85 + Math.sin(a) * v, kind === WHIRL ? 6 + 5 * rng() : 4 + 5 * rng(), gold.grain(big), kind); };

  // tree: where the tree stands. from: where the reeds begin.
  F.start = (tree, from) => {
    Object.assign(F, { on: true, t: 0, u: 0, gone: 0, out: 0, outT: 0, tree, from, to: from + 21 }); yaw = G.yaw; owed = creep = still = dip = burst = 0; G.ui.hud(false); G.ui.flat(true); const T = walk.tide; T.far = me.s; T.on = true; G.companion.told.behind = 1; };
  F.reset = () => { Object.assign(F, { on: false, u: 0, t: 0, gone: 0, out: 0 }); me.out = 0; me.back = 5; G.companion.abreast = 0; me.cap = undefined; me.still = false; gone.value = -0.4; pulse.value = 0; hands.visible = self.visible = false; gold.reset(); G.marsh.lane(0); };
  // Where the hands are, for whoever wears a headset: held up by its controllers, or in front of you by themselves.
  function hold(dt, t) {
    const up = smooth(F.t / 3.2), breath = Math.sin(t * 1.3) * 0.006, eye = U.uEye.value; yaw += angleDiff(G.yaw, yaw) * (1 - Math.exp(-(Math.abs(angleDiff(G.yaw, yaw)) > 60 ? 6 : 3) * dt)); const q = q0.setFromEuler(eul.set(0, rad(-yaw), 0));
    lap.position.set(eye.x, me.y + (eye.y - me.y - 1.6), eye.z); lap.rotation.y = rad(-yaw);
    for (const a of arms) {
      const r = a.k > 0; a.position.set(a.k * 0.24, lerp(-0.62, r ? -0.128 : -0.136, up) + breath, -0.45).applyQuaternion(q).add(eye); a.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(eul.set(0.62, a.k * 0.26, a.k * -0.14)));
      const held = engine.controllers.find((o) => o.userData.inputSource?.handedness === (r ? 'right' : 'left')); if (held && held.position.lengthSq() > 0.01) { held.updateWorldMatrix(true, false); held.matrixWorld.decompose(a.position, a.quaternion, W); a.quaternion.multiply(new THREE.Quaternion().setFromEuler(eul.set(-0.5, 0, a.k * -1.2))); }
    }
    key.value.set(-0.45, 0.62, 0.64).applyQuaternion(q);
  }
  // The old one walks where you walk, and turns the way you go.
  function stroll(dt, t) {
    const v = Math.hypot(me.vx, me.vz), pace = clamp(v / 1.7, 0, 1.3); if (v > 0.25) yaw += angleDiff(deg(Math.atan2(me.vx, -me.vz)), yaw) * (1 - Math.exp(-5 * dt)); else if (F.out < 0.3) yaw = G.yaw;
    ph += me.speed * dt * 3.7; const st = Math.sin(ph); move.value = damp(move.value, pace, 5, dt); self.position.set(me.x, me.y, me.z); self.rotation.y = rad(-yaw);
    fig.position.y = Math.abs(Math.cos(ph)) * 0.03 * pace - 0.02; fig.rotation.set(-0.1 - 0.035 * pace, 0.05 * st * pace, 0.03 * st * pace); feet.forEach((m, i) => { m.position.set(i ? 0.085 : -0.085, Math.max(0, Math.cos(ph + i * Math.PI)) * 0.07 * pace, -Math.sin(ph + i * Math.PI) * 0.2 * pace); });
    cane.position.set(0.245, 1.0, -0.26).applyEuler(fig.rotation).add(fig.position); cane.rotation.set(-0.1 + 0.24 * Math.sin(ph) * pace, 0, 0.03); key.value.set(0.55, 0.7, 0.25).applyAxisAngle(W.set(0, 1, 0), rad(-me.yaw));
  }
  walk.onStep((type, x, z) => { if (!F.on || F.gone) return; const n = Math.round((TOUCH ? 14 : 34) * (0.5 + F.u)), a0 = rng() * TAU; for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, v = 1.3 + 0.1 * rng(); gold.emit(x, 0.02, z, Math.cos(a) * v, 0, Math.sin(a) * v, 1.9 + 0.7 * rng(), 0.02 + 0.016 * rng(), RING); } burst += 10 + 40 * F.u; });

  F.update = (dt, t) => {
    if (!F.on) return; F.t += dt; const xr = engine.inXR(), T = F.t, u0 = clamp((me.s - F.from) / (F.to - F.from));
    // The road decides when it begins. Once it has begun there is no way back: whether you go on, or stand, or turn round and walk to them, it goes on.
    still = me.speed < 0.4 ? still + dt : Math.max(0, still - dt * 2); if (u0 > 0 || (still > 34 && me.s > F.from - 4) || T > 170) creep = Math.max(creep, 0.0001); if (creep) creep += dt / 13; if (!F.gone) F.u = Math.max(F.u, u0, Math.min(1, creep)); const u = F.u;
    if (!xr && (me.s > F.tree + 2 || u > 0)) F.outT += dt; if (G.calm) { F.out = F.outT > 0.5 ? 1 : 0; if (F.outT < 1.4) { U.uDraw.value = Math.min(1, Math.abs(F.outT - 0.5) * 2.2); dip = 1; } else if (dip) { U.uDraw.value = 1; dip = 0; } } else F.out = easeInOut(F.outT / 3.6);
    me.out = F.out; me.back = lerp(5, 7.4, smooth(u / 0.42)); G.companion.abreast = F.out; me.cap = F.gone ? 0.001 : lerp(3, xr ? 1.25 : 1.55, smooth((me.s - F.tree) / (F.from + 4 - F.tree))); me.still = !!F.gone;
    const g = lerp(-0.38, 0.98, Math.pow(u, 1.3)); pulse.value = smooth((T - 2.4) / 2.6) * (0.75 + 0.25 * Math.sin(t * 2.6));
    // Out of the gold you come together first; then it takes you back.
    if (!F.gone) gone.value = xr ? Math.max(gone.value, g) : Math.max(g, lerp(1.75, -0.4, smooth((F.out - 0.05) / 0.62))); else gone.value = damp(gone.value, 2.4, 1.9, dt);
    hands.visible = xr && gone.value < 1.7; self.visible = !xr && F.out > 0.05 && gone.value < 1.7; if (xr) hold(dt, t); else stroll(dt, t); for (const r of [hands, self]) if (r.visible) r.updateMatrixWorld(true);
    if (u >= 0.999 && !F.gone) { F.gone = T; gold.axis.set(me.x, 0, me.z); heart.set(me.x, me.y, me.z); const l = skins[xr ? 'hands' : 'self'], n = Math.min(l.length, gold.MAX > 9000 ? 3000 : 1100); for (let i = 0; i < n; i++) let_go(l[Math.floor(rng() * l.length)], WHIRL, 1.8); }
    // What the wind takes. It blows from the reeds, back to the ones who stay.
    const l = skins[xr ? 'hands' : 'self'], w = lerp(0.3, 0.72, smooth(u * 1.3)) * (0.8 + 0.2 * Math.sin(t * 0.7)), hd = Math.atan2(mid(me.s) - mid(me.s - 20), 20); gold.way.set(-Math.sin(hd) * w, 0.02, Math.cos(hd) * w);
    if (!F.gone) {
      owed += dt * (lerp(200, 520, smooth(T / 3)) + 780 * Math.pow(u, 0.7)) * (gold.MAX > 9000 ? 1 : 0.42) + burst * (gold.MAX > 9000 ? 1 : 0.4); burst = 0; const a = below(l, gone.value - 0.1), b = Math.max(a + 1, below(l, gone.value + 0.42));
      // Seen from inside, it rises round you, just in front of your eyes; seen from outside, it comes off the back, the sleeves, the hem.
      const inside = !xr && F.out < 0.25; while (owed > 1) { owed--; if (inside) { const an = rad(G.yaw) + (rng() - 0.5) * 2.6, r = 0.35 + 0.8 * rng(); gold.emit(me.x + Math.sin(an) * r + me.vx * 0.3, me.y + 0.35 + 1.0 * rng(), me.z - Math.cos(an) * r + me.vz * 0.3, me.vx * 1.3, 0.3 + 0.5 * rng(), me.vz * 1.3, 2.6 + 2.6 * rng(), gold.grain(0.72), DUST); } else let_go(l[rng() < 0.72 ? Math.min(l.length - 1, a + Math.floor(rng() * (b - a))) : Math.min(l.length - 1, a + Math.floor(rng() * (l.length - a)))], DUST, 1.55); }
    } else owed = 0;
    F.fill = damp(F.fill ?? 0, F.gone ? 1 : smooth((u + 0.12) / 0.9), 1.3, dt); gold.fill(F.fill); const since = F.gone ? T - F.gone : 0, k = F.gone ? Math.max(0, 0.6 + 0.5 * smooth(since / 0.5) - 1.1 * smooth((since - 0.5) / 3.2)) : (0.1 + 0.5 * u) * smooth(F.out * 1.4); gold.glow(0.5 * k * (0.92 + 0.08 * Math.sin(t * 2.1)), me.x, me.y, me.z, 1 + 0.9 * u + (F.gone ? 0.5 * smooth(since) : 0)); G.marsh.lane(F.out * (1 - 0.65 * smooth((u - 0.72) / 0.28)), me, k);
    const H = G.tree.home; if (H) gold.stream(xr ? 0 : smooth((u - 0.12) / 0.4) * 0.9, W.set(me.x, me.y, me.z), T1.set(H[0], 0.2, H[2] - 9), dt); G.companion.vit = Math.max(G.companion.vit, 0.02);
  };
  // Once nothing of you is left there is only the gold, and that goes out slowly while the view draws away.
  F.fade = (dt, T) => { self.visible = hands.visible = false; F.fill = damp(F.fill ?? 0, 0, 0.9, dt); gold.fill(F.fill < 0.01 ? 0 : F.fill); gold.glow(0, 0, 0, 0); G.marsh.lane(0); if (G.tree.home) gold.stream(clamp(1 - T / 6) * 0.9, null, null, dt); else gold.stream(0); };
  F.reset(); return F;
}
