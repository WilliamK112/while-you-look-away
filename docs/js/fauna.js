// Birds, fish and small wings.
import * as THREE from 'three';
import { painter, U } from './paint.js';
import { Build, v3, UP } from './shape.js';
import { MIX } from './air.js';
import { mid, half, onBank, heading } from './land.js';
import { mulberry32, lerp, clamp, rad } from './util.js';

const TAU = Math.PI * 2;
// A bird facing -z. Wings are flat; `part` 1 marks what beats.
function bird({ body = '#fff', wing = body, tip = wing, span = 1, chord = 0.3, long = 0.5, neck = 0, legs = 0, beak = '#d9a441', tail = 0.2 }) {
  const B = new Build().use(body);
  B.at(0, 0, 0, 0, () => B.lathe([[0.001, -long * 0.5], [long * 0.11, -long * 0.3], [long * 0.15, 0], [long * 0.1, long * 0.3], [0.001, long * 0.5]], 10), 1, -Math.PI / 2);
  if (neck) B.tube(v3(0, 0.02, -long * 0.4), v3(0, 0.07, -long * 0.5 - neck * 0.5), 0.035, 0.02, 6).tube(v3(0, 0.07, -long * 0.5 - neck * 0.5), v3(0, 0.05, -long * 0.5 - neck), 0.02, 0.022, 6);
  const hz = -long * 0.5 - neck; B.ball(0, neck ? 0.05 : 0.03, hz, long * 0.085 + 0.012).use(beak).tube(v3(0, neck ? 0.045 : 0.025, hz - 0.03), v3(0, neck ? 0.03 : 0.01, hz - 0.1 - long * 0.12), 0.012, 0.002, 5);
  B.use(body); B.quad(v3(-0.05 * long, 0, long * 0.42), v3(0.05 * long, 0, long * 0.42), v3(0.16 * long, 0, long * 0.5 + tail), v3(-0.16 * long, 0, long * 0.5 + tail));
  if (legs) B.use('#33343a').tube(v3(0.02, -0.03, long * 0.3), v3(0.02, -0.02, long * 0.5 + legs), 0.007).tube(v3(-0.02, -0.03, long * 0.3), v3(-0.02, -0.02, long * 0.5 + legs), 0.007);
  const W = (sx) => { const N = 4; for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, P = (u, e) => v3(sx * (0.04 + u * span), 0.02, -chord * 0.5 - 0.14 * Math.sin(u * 2.6) * span * 0.6 + e * chord * (1 - u * u * 0.75) + u * u * 0.22 * span); B.use(i > 2 ? tip : wing, 1); const q = [P(u0, 0), P(u0, 1), P(u1, 1), P(u1, 0)]; if (sx < 0) q.reverse(); B.quad(...q); } };
  W(1); W(-1); return B.geo();
}
export function paperCrane(size = 1, colour = '#e9b23c') {      // a few folds
  const B = new Build().use(colour), p = (x, y, z) => v3(x * size, y * size, z * size);
  const top = p(0, 0.16, 0), f = p(0, 0, -0.2), b = p(0, 0, 0.2), l = p(-0.1, 0.0, 0), r = p(0.1, 0.0, 0), d = p(0, -0.1, 0);
  B.tri(f, r, top).tri(r, b, top).tri(b, l, top).tri(l, f, top).tri(r, f, d).tri(b, r, d).tri(l, b, d).tri(f, l, d);
  B.tri(p(-0.02, 0.02, -0.12), p(0.02, 0.02, -0.12), p(0, 0.34, -0.36)).tri(p(0.02, -0.02, -0.12), p(-0.02, -0.02, -0.12), p(0, 0.34, -0.36)).tri(p(0, 0.34, -0.36), p(0.014, 0.3, -0.335), p(0, 0.25, -0.47)).tri(p(-0.014, 0.3, -0.335), p(0, 0.34, -0.36), p(0, 0.25, -0.47));
  B.tri(p(0.02, 0.02, 0.12), p(-0.02, 0.02, 0.12), p(0, 0.36, 0.42)).tri(p(-0.02, -0.02, 0.12), p(0.02, -0.02, 0.12), p(0, 0.36, 0.42));
  B.use(colour, 1); for (const s of [-1, 1]) { const q = [p(0, 0.1, -0.13), p(0, 0.1, 0.13), p(s * 0.52, 0.12, 0.05)]; if (s < 0) q.reverse(); B.tri(...q); }
  return B.geo();
}

const FLAP = { vhead: 'attribute float sway; attribute vec2 aPh; uniform float uBeat;', vert: 'float fl = sin(uTime * aPh.y + aPh.x); p.y += sway * abs(p.x) * fl * uBeat; p.x *= 1.0 - sway * 0.14 * fl * fl;' };
const phases = (g, n, rng, f0, f1) => g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: n }, () => [rng() * TAU, lerp(f0, f1, rng())]).flat()), 2));

// Birds that wheel round a point, worked out by the graphics card. amount: how many of them are there.
function wheel(geo, n, { r = [6, 30], h = [4, 16], speed = 0.35, beat = 0.8, f = [7, 10], frag = '', scale = [0.8, 1.2] }) {
  const rng = mulberry32(n), uni = { uBeat: { value: beat }, uAmt: { value: 0 }, uC: { value: v3() }, uSpread: { value: 1 } }, M = new THREE.Matrix4(); phases(geo, n, rng, ...f);
  const mat = painter({
    pop: 0, side: THREE.DoubleSide, uniforms: uni, vhead: FLAP.vhead + 'uniform float uAmt, uSpread; uniform vec3 uC;', vert: FLAP.vert,
    world: `
    vec3 sd = instanceMatrix[3].xyz; float k = fract(sd.x * 91.7 + sd.y * 47.3), on = step(k + 0.001, uAmt);
    float a = sd.x * 6.2832 + uTime * ${speed.toFixed(2)} * (0.7 + 0.6 * k) * (k > 0.18 ? 1.0 : -1.0), rr = mix(${r[0].toFixed(1)}, ${r[1].toFixed(1)}, sd.y) * uSpread * (1.0 + 0.25 * sin(uTime * 0.5 + k * 30.0));
    vec3 c = uC + vec3(cos(a) * rr, mix(${h[0].toFixed(1)}, ${h[1].toFixed(1)}, sd.z) * uSpread + 1.4 * sin(uTime * 0.7 + k * 50.0), sin(a) * rr), fw = normalize(vec3(-sin(a), 0.12 * cos(uTime * 0.7 + k * 50.0), cos(a)) * (k > 0.18 ? 1.0 : -1.0));
    vec3 rt = normalize(cross(fw, vec3(0.0, 1.0, 0.0))), up = cross(rt, fw); float bk = 0.35; vec3 r2 = rt * cos(bk) - up * sin(bk), u2 = up * cos(bk) + rt * sin(bk);
    float sc = mix(${scale[0].toFixed(2)}, ${scale[1].toFixed(2)}, k) * on; w.xyz = c + (r2 * p.x + u2 * p.y - fw * p.z) * sc; vN = normalize(r2 * n.x + u2 * n.y - fw * n.z);`,
    frag,
  });
  const m = new THREE.InstancedMesh(geo, mat, n); for (let i = 0; i < n; i++) m.setMatrixAt(i, M.makeTranslation(rng(), rng(), rng())); m.frustumCulled = false; m.visible = false; m.name = 'flock';
  return { mesh: m, c: uni.uC.value, spread: uni.uSpread, set(v) { uni.uAmt.value = v; m.visible = v > 0.001; } };
}

export function createFauna(land, water) {
  const root = new THREE.Group(), rng = mulberry32(404), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), P = v3(), K = v3();
  const beat = { value: 0.7 }, plumage = painter({ pop: 0, side: THREE.DoubleSide, uniforms: { uBeat: beat }, ...FLAP, frag: 'lit = 0.6; dens = clamp((0.98 - lum(col)) * 0.9, 0.03, 0.9);' });
  const birds = (geo, n, f0, f1) => { const g = geo; phases(g, n, rng, f0, f1); const m = new THREE.InstancedMesh(g, plumage, n); m.frustumCulled = false; m.name = 'birds'; root.add(m); return m; };

  // Egrets: they stand in the shallows until you look at them.
  const flying = bird({ body: '#ffffff', wing: '#ffffff', span: 0.75, chord: 0.3, long: 0.55, neck: 0.16, legs: 0.3, beak: '#e0a02c', tail: 0.1 });
  const standing = (() => { const B = new Build().use('#ffffff'); B.at(0, 0.62, 0, 0, () => B.lathe([[0.001, -0.3], [0.075, -0.16], [0.1, 0.02], [0.06, 0.2], [0.02, 0.27]], 12), 1, -1.0); B.tube(v3(0, 0.72, -0.18), v3(0, 0.92, -0.12), 0.035, 0.024).tube(v3(0, 0.92, -0.12), v3(0, 1.08, -0.2), 0.024, 0.022).ball(0, 1.1, -0.23, 0.04).use('#e0a02c').tube(v3(0, 1.1, -0.26), v3(0, 1.06, -0.42), 0.012, 0.002).use('#33343a').tube(v3(0.03, 0.55, 0.03), v3(0.03, -0.1, 0.02), 0.008).tube(v3(-0.03, 0.55, 0.03), v3(-0.03, -0.1, 0.0), 0.008); return B.geo(); })();
  const egrets = []; for (const [s0, side, n] of [[21, -1, 7], [54, 1, 4], [92, -1, 5], [246, -1, 4], [388, 1, 3]]) for (let i = 0; i < n; i++) { const p = onBank(s0 + rng() * 9 - 4, -0.4 - rng() * 2.2, side); egrets.push({ s: s0, x: p.x, y: Math.max(-0.05, p.y), z: p.z, yaw: rng() * TAU, up: false, t: 0, dir: rng() * 0.9 - 0.45, v: 5.5 + rng() * 2, sz: 0.9 + rng() * 0.25 }); }
  const eS = new THREE.InstancedMesh(standing, painter({ side: THREE.DoubleSide, frag: 'lit = 0.6; dens = clamp((0.98 - lum(col)) * 0.9, 0.03, 0.9);' }), egrets.length), eF = birds(flying, egrets.length, 6, 7.5); eS.frustumCulled = false; root.add(eS);
  // Geese in autumn, on their way.
  const geese = birds(bird({ body: '#4b3a38', wing: '#54423f', tip: '#2c2526', span: 1.0, chord: 0.34, long: 0.8, neck: 0.42, beak: '#2c2526', tail: 0.12 }), 26, 4.5, 5.5), V = { x: -170, on: false };
  // Dark birds and gold ones.
  const crow = () => bird({ body: '#1d1b22', wing: '#232028', tip: '#121116', span: 0.52, chord: 0.24, long: 0.42, beak: '#3a3638', tail: 0.16 });
  const crows = wheel(crow(), 170, { r: [5, 26], h: [4.5, 17], speed: 0.42, f: [8, 12], frag: 'own = 1.0; lit = 0.3; line = 0.0;', scale: [0.9, 1.7] });
  const cranes = wheel(paperCrane(1), 420, { r: [4, 80], h: [3, 46], speed: 0.16, beat: 0.75, f: [3.5, 5.5], frag: 'own = 1.0; lit = 0.35; col = mix(vec3(0.95, 0.72, 0.25), vec3(1.0, 0.9, 0.6), smoothstep(-0.2, 0.9, N.y)); glow = vec3(0.25, 0.16, 0.03) * (1.0 + uNight);', scale: [0.8, 1.8] });
  root.add(crows.mesh, cranes.mesh);
  // Butterflies in spring, dragonflies in summer.
  const small = (n, geo, s0, s1, d0, d1, h, sz, beatK) => {
    const rg = mulberry32(n + 3); phases(geo, n, rg, 16, 26);
    const mat = painter({ pop: 0, side: THREE.DoubleSide, uniforms: { uBeat: { value: beatK } }, vhead: FLAP.vhead, vert: FLAP.vert, frag: 'lit = 0.4; dens = 0.45;',
      world: 'vec3 ro = instanceMatrix[3].xyz; float j = aPh.x, tt = uTime * 0.55 + j * 9.0; vec3 of = vec3(sin(tt) + 0.5 * sin(tt * 2.3 + j), 0.35 * sin(tt * 1.7) + 0.25 * sin(tt * 3.1), cos(tt * 0.8) + 0.5 * cos(tt * 1.9)) * vec3(1.6, 0.8, 1.6); float ya = tt * 0.9 + sin(tt); vec3 q = p; q.xz = mat2(cos(ya), -sin(ya), sin(ya), cos(ya)) * q.xz; w.xyz = ro + of * step(0.01, upright(-ro.z, 16.0, 20.0)) + q * upright(-ro.z, 16.0, 20.0);' });
    const m = new THREE.InstancedMesh(geo, mat, n), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const p = onBank(lerp(s0, s1, rg()), lerp(d0, d1, rg()), rg() < 0.5 ? -1 : 1); m.setMatrixAt(i, M.makeTranslation(p.x, Math.max(0, p.y) + lerp(h[0], h[1], rg()), p.z)); m.setColorAt(i, c.set(sz[Math.floor(rg() * sz.length)])); }
    m.frustumCulled = false; m.name = 'wings'; root.add(m); land.bins.push([m, s0, s1]);
  };
  small(70, (() => { const B = new Build().use('#fff', 1); for (const s of [-1, 1]) { const q = [v3(0, 0, -0.03), v3(0, 0, 0.03), v3(s * 0.05, 0, 0.055), v3(s * 0.075, 0, -0.05)]; if (s < 0) q.reverse(); B.quad(...q); } return B.geo(); })(), -20, 104, 0, 12, [0.6, 2], ['#f6c945', '#ffffff', '#f08a5a', '#7fb7d8'], 1.3);
  small(60, (() => { const B = new Build().use('#fff', 0).tube(v3(0, 0, -0.03), v3(0, 0, 0.12), 0.007, 0.004, 5); B.use('#eafcff', 1); for (const s of [-1, 1]) for (const z of [-0.02, 0.012]) { const q = [v3(0, 0.004, z - 0.008), v3(0, 0.004, z + 0.01), v3(s * 0.085, 0.004, z + 0.016), v3(s * 0.085, 0.004, z - 0.012)]; if (s < 0) q.reverse(); B.quad(...q); } return B.geo(); })(), 108, 210, -6, 1, [0.4, 1.5], ['#d8402c', '#2f8f86', '#3b6fa8'], 0.5);

  // Koi: they come to whoever is walking on the water.
  const NK = 22, fish = (() => {
    const B = new Build(), N = 12, w = (u) => 0.085 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.05)), 0.75) * (1 - 0.45 * u);
    const V = (x, z, u, e, part) => B.vert(v3(x, 0, z), UP, u, e, [1, 1, 1], part);
    for (let i = 0; i < N; i++) { const u0 = i / N, u1 = (i + 1) / N, z0 = -0.3 + u0 * 0.6, z1 = -0.3 + u1 * 0.6, a = V(-w(u0), z0, u0, 0, u0), b = V(w(u0), z0, u0, 1, u0), c = V(-w(u1), z1, u1, 0, u1), d = V(w(u1), z1, u1, 1, u1); B.i.push(a, c, b, b, c, d); }
    for (const s of [-1, 1]) { const a = V(0, 0.27, 1, 0.5, 1), b = V(s * 0.1, 0.46, 1.4, s > 0 ? 1 : 0, 1.6), c = V(0, 0.38, 1.3, 0.5, 1.4); B.i.push(a, c, b); const e = V(s * 0.05, -0.12, 0.3, s > 0 ? 1 : 0, 0.3), f = V(s * 0.15, -0.02, 0.4, s > 0 ? 1 : 0, 0.4), g = V(s * 0.05, -0.04, 0.4, 0.5, 0.35); B.i.push(e, g, f); }
    return B.geo();
  })();
  phases(fish, NK, rng, 5, 8);
  const koiM = painter({ pop: 0, side: THREE.DoubleSide, vhead: 'attribute float sway; attribute vec2 aPh; varying vec2 vF; varying float vPh;', fhead: 'varying vec2 vF; varying float vPh;', vert: 'p.x += sin(uTime * aPh.y + aPh.x + p.z * 7.0) * 0.05 * sway * sway; vF = uv; vPh = aPh.x;',
    frag: `float k = nl(vF * vec2(0.55, 0.35) + vPh).r, d2 = nl(vF * vec2(0.8, 0.5) + vPh * 1.7).g; vec3 red = mix(vec3(0.93, 0.28, 0.12), vec3(0.98, 0.62, 0.15), step(4.6, vPh)); col = mix(vec3(1.0, 0.98, 0.94), red, smoothstep(0.47, 0.53, k)); col = mix(col, vec3(0.12, 0.12, 0.16), smoothstep(0.66, 0.7, d2) * step(vPh, 2.4)); lit = 0.3; dens = 0.5 * smoothstep(0.47, 0.53, k) + 0.12; alpha = 0.86 * smoothstep(1.55, 1.2, vF.x);`,
    end: 'gl_FragColor.a = alpha * (1.0 - air);', ...MIX });
  const koi = new THREE.InstancedMesh(fish, koiM, NK); koi.frustumCulled = false; koi.name = 'koi'; koi.renderOrder = 2; root.add(koi);
  const F = Array.from({ length: NK }, (_, i) => ({ x: 0, z: 0, a: rng() * TAU, r: 1.1 + (i / NK) * 4.6, w: (rng() < 0.5 ? -1 : 1) * (0.25 + rng() * 0.3), o: rng() * TAU, v: 0, sz: 0.75 + rng() * 0.7, jump: 0 }));
  let placed = false;

  const fauna = { root, crows, cranes, geese: V, egrets, koi: F, beat };
  fauna.flush = (group) => { for (const e of egrets) if (e.s === group && !e.up) { e.up = true; e.t = -rng() * 0.7; } };
  fauna.jump = () => { const f = F[Math.floor(rng() * NK)]; if (f.jump <= 0) f.jump = 1; return f; };
  fauna.update = (dt, t, me, onWater, from, to) => {
    // egrets
    egrets.forEach((e, i) => {
      const here = e.s > from - 10 && e.s < to; let a = here && !e.up ? e.sz : 0, b = 0;
      if (e.up && here) { e.t += dt; if (e.t < 0) a = e.sz; else if (e.t < 16) { b = e.sz * 1.25; const q = e.t, yaw = Math.PI * 0.1 * Math.sin(q * 0.3) + e.dir; P.set(e.x + Math.sin(yaw) * q * e.v + e.dir * q * 1.5, e.y + 0.7 + 9 * (1 - Math.exp(-q * 0.34)) + 0.8 * Math.sin(q), e.z - Math.cos(yaw) * q * e.v); E.set(0.22 * Math.exp(-q * 0.4), -yaw, 0.18 * Math.sin(q * 0.8 + i)); } }
      if (b) eF.setMatrixAt(i, M.compose(P, Q.setFromEuler(E), K.setScalar(b))); else eF.setMatrixAt(i, M.makeScale(0, 0, 0));
      eS.setMatrixAt(i, M.compose(P.set(e.x, e.y, e.z), Q.setFromEuler(E.set(0, e.yaw + 0.25 * Math.sin(t * 0.3 + i), 0)), K.setScalar(a)));
    });
    eS.instanceMatrix.needsUpdate = eF.instanceMatrix.needsUpdate = true;
    // geese
    if (V.on) V.x += 9 * dt; geese.visible = V.on && V.x < 260;
    if (geese.visible) { for (let i = 0; i < 26; i++) { const g = i < 15 ? 0 : 1, k = g ? i - 15 : i, side = k % 2 ? 1 : -1, n = Math.ceil(k / 2); P.set(V.x - n * 2.3 - g * 46, 44 + g * 11 + n * 0.25 + 0.7 * Math.sin(t * 0.8 + i), -(V.s + 118) + side * n * 1.9 - g * 24); geese.setMatrixAt(i, M.compose(P, Q.setFromEuler(E.set(0, -Math.PI / 2, 0.06 * Math.sin(t + i))), K.setScalar(1.7))); } geese.instanceMatrix.needsUpdate = true; }
    // koi
    const s = -me.z;
    F.forEach((f, i) => {
      f.o += f.w * dt * 0.8; const home = onWater ? me : null, r = f.r * (1 + 0.2 * Math.sin(t * 0.4 + i));
      let tx, tz; if (home) { tx = me.x + Math.cos(f.o) * r; tz = me.z + Math.sin(f.o) * r - 1.2; } else { const q = s + Math.sin(f.o * 0.5 + i) * 14; tx = mid(q) + Math.sin(i * 2.4 + t * 0.1) * (half(q) - 3); tz = -q; }
      if (!placed || Math.hypot(tx - f.x, tz - f.z) > 40) { f.x = tx; f.z = tz; }
      const o = f.x - mid(-f.z), lim = half(-f.z) - 1.2; if (Math.abs(o) > lim) f.x = mid(-f.z) + Math.sign(o) * lim;
      const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz), want = Math.atan2(dx, -dz); let da = ((want - f.a + Math.PI * 3) % TAU) - Math.PI; f.a += clamp(da, -2.6 * dt, 2.6 * dt); f.v += (clamp(d * 1.3, 0.35, 4.2) - f.v) * Math.min(1, dt * 2);
      f.x += Math.sin(f.a) * f.v * dt; f.z -= Math.cos(f.a) * f.v * dt;
      let y = 0.014, tilt = 0; if (f.jump > 0) { f.jump -= dt * 0.95; const u = 1 - f.jump; y += Math.sin(Math.PI * clamp(u)) * 0.85; tilt = Math.cos(Math.PI * clamp(u)) * 1.1; if (f.jump <= 0 || (u > 0.02 && !f.wet)) { water.ring(f.x, f.z, 0.9); f.wet = f.jump > 0; } if (f.jump <= 0) f.wet = false; }
      koi.setMatrixAt(i, M.compose(P.set(f.x, y, f.z), Q.setFromEuler(E.set(tilt, -f.a, 0)), K.setScalar(f.sz)));
    });
    placed = true; koi.instanceMatrix.needsUpdate = true;
  };
  return fauna;
}
