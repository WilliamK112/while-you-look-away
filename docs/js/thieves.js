// Three more things that take years from you, besides the phone: coins that keep rolling ahead,
// somebody who is always one step further on, and a game that is never quite over. None of them is
// loud. Each asks for one look, and then for one more.
import * as THREE from 'three';
import { WALK } from './config.js';
import { Build, UP, v3 } from './shape.js';
import { built, PART } from './town.js';
import { painter } from './paint.js';
import { blade, lantern } from './parts.js';
import { figure } from './people.js';
import { GALLOP, horse } from './horse.js';
import { peony } from './creatures.js';
import { canvasTex, glow } from './brush.js';
import { groundAt, half, heading, mid } from './land.js';
import { LINES, say } from './text.js';
import { FONTS, angleDiff, clamp, damp, deg, lerp, mulberry32, rad, smooth } from './util.js';

const TAU = Math.PI * 2, R = 0.36;

// ---- the coin: round outside, square inside, and what it is worth is written on it ----
function coinFace() {
  const N = 512, { ctx: x, tex } = canvasTex(N, N), word = '光阴通宝', c = N / 2;
  const draw = () => {
    const g = x.createRadialGradient(c * 0.8, c * 0.7, 20, c, c, c * 1.05); g.addColorStop(0, '#e9b84a'); g.addColorStop(1, '#b57a24'); x.fillStyle = g; x.fillRect(0, 0, N, N);
    x.fillStyle = '#8a5a1c'; x.beginPath(); x.arc(c, c, c * 0.83, 0, TAU); x.fill(); const f = x.createLinearGradient(0, 0, N, N); f.addColorStop(0, '#c08a34'); f.addColorStop(1, '#96651f'); x.fillStyle = f; x.beginPath(); x.arc(c, c, c * 0.8, 0, TAU); x.fill();
    x.strokeStyle = '#ffe39a'; x.lineWidth = 7; x.beginPath(); x.arc(c, c, c * 0.965, 0, TAU); x.stroke(); x.lineWidth = 5; x.beginPath(); x.arc(c, c, c * 0.845, 0, TAU); x.stroke(); const h = c * 0.31; x.fillStyle = '#e0ab42'; x.fillRect(c - h, c - h, h * 2, h * 2); x.strokeStyle = '#ffe39a'; x.lineWidth = 5; x.strokeRect(c - h, c - h, h * 2, h * 2);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${N * 0.235}px ${FONTS.brush}`; const at = [[c, c * 0.42], [c, c * 1.6], [c * 1.58, c * 1.01], [c * 0.42, c * 1.01]]; for (const [dx, dy, col] of [[5, 6, '#5f3c10'], [-2, -2, '#fff0b8'], [0, 0, '#f6cf6a']]) { x.fillStyle = col; [...word].forEach((w, i) => x.fillText(w, at[i][0] + dx, at[i][1] + dy)); } tex.needsUpdate = true;
  };
  draw(); for (const s of [400, 2500, 7000]) setTimeout(() => document.fonts?.load(`120px ${FONTS.brush}`, word).then((f) => f.length && draw()), s); tex.anisotropy = 8; return tex;
}
// The axle lies along x; it rolls towards -z.
function coinGeo(n = 44) {
  const B = new Build(), t = 0.03, h = R * 0.25, P = (s, r, a) => v3(s * t, Math.sin(a) * r, Math.cos(a) * r), sq = (a) => h / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
  for (const s of [1, -1]) { B.use('#ffffff'); const V = (p) => B.vert(p, v3(s, 0, 0), 0.5 - (s * p.z) / (2 * R), 0.5 + p.y / (2 * R)); for (let i = 0; i < n; i++) { const a = (i / n) * TAU + TAU / 8, b = ((i + 1) / n) * TAU + TAU / 8, k = [V(P(s, sq(a), a)), V(P(s, R, a)), V(P(s, R, b)), V(P(s, sq(b), b))]; if (s > 0) B.i.push(k[0], k[2], k[1], k[0], k[3], k[2]); else B.i.push(k[0], k[1], k[2], k[0], k[2], k[3]); } }
  B.use('#d9a03a', 1).at(0, 0, 0, 0, () => B.lathe([[R, -t], [R * 1.012, -t * 0.4], [R * 1.012, t * 0.4], [R, t]], n), 1, 0, Math.PI / 2); B.use('#a8742a', 1); for (let i = 0; i < 4; i++) { const a = TAU / 8 + (i / 4) * TAU, b = a + TAU / 4; B.quad(P(-1, sq(a), a), P(1, sq(a), a), P(1, sq(b), b), P(-1, sq(b), b)); } return B.geo();
}
// What it turns out to have been: a ginkgo leaf.
function leafGeo() { const B = new Build(), n = 14, a0 = -1.15, P = (k, r) => { const a = a0 + (k / n) * 2.3; return v3(Math.sin(a) * r * (1 + 0.05 * Math.sin(k * 2.6)), 0.05 * Math.sin(k * 1.7), -Math.cos(a) * r * (1 - 0.34 * Math.exp(-((k - n / 2) ** 2) / 1.2))); }; for (let k = 0; k < n; k++) { B.use(k % 2 ? '#f2c033' : '#e0a424').tri(v3(0, 0, 0.02), P(k + 1, 0.2), P(k, 0.2)); } B.use('#b9862a').tube(v3(0, 0, 0), v3(0.02, 0.01, 0.17), 0.006, 0.004, 4); return B.geo(); }

// ---- the rider: first on the list, a flower in the hat, in no doubt at all ----
function riderBody(B) {
  const red = '#c22c20', dark = '#231d24', gold = '#e9b84a';
  B.at(0, 0, 0, 0, () => figure(B, { robe: red, sash: gold, hair: '#241f24', bun: false, sit: true, arms: 'wave', collar: '#f8efd9' })); B.at(0, 1.115, 0.012, 0, () => { // black gauze, two long wings, a gold pin and a peony
    B.use(dark).lathe([[0.118, 0], [0.126, 0.02], [0.124, 0.085], [0.108, 0.115], [0.001, 0.12]], 18).at(0, 0.09, 0.035, 0, () => B.lathe([[0.092, 0], [0.09, 0.08], [0.07, 0.115], [0.001, 0.125]], 16, { flat: 0.72 })); for (const s of [-1, 1]) B.sweep([v3(s * 0.07, 0.06, 0.09), v3(s * 0.24, 0.075, 0.095), v3(s * 0.43, 0.06, 0.09)], [0.02, 0.036, 0.03], 8, { sub: 4, wide: 0.22 }); B.use(gold).ball(0, 0.052, -0.125, 0.02, { sz: 0.5 }).at(0.105, 0.075, -0.06, 0, () => peony(B, 0.062, '#ffe3e8', '#e23a5a', mulberry32(5)), 1, 0.2, -0.9);
  });
  B.use(gold, PART.gilt).at(0, 0.8, -0.142, 0, () => B.box(0, -0.075, 0, 0.17, 0.17, 0.012)); B.use('#5a3a26').sweep([v3(0.36, 1.2, -0.1), v3(0.42, 1.62, 0.02), v3(0.33, 1.9, 0.32), v3(0.16, 1.82, 0.62)], [0.013, 0.01, 0.007, 0.004], 6, { sub: 4 });
}
function riderLegs(B) {                               // astride, boots in the stirrups, a red flower on the horse's chest
  for (const s of [-1, 1]) { B.use('#b3271c', PART.robe).sweep([v3(s * 0.06, 1.62, 0.04), v3(s * 0.27, 1.5, -0.08), v3(s * 0.35, 1.2, -0.17)], [0.13, 0.125, 0.105], 12, { sub: 4 }).use('#f1e8d6').sweep([v3(s * 0.35, 1.2, -0.16), v3(s * 0.345, 0.98, -0.06)], [0.075, 0.062], 9, { sub: 2 }).use('#211c22').sweep([v3(s * 0.345, 1.04, -0.09), v3(s * 0.34, 0.78, 0.0), v3(s * 0.34, 0.7, -0.06), v3(s * 0.34, 0.69, -0.2)], [0.07, 0.056, 0.055, 0.035], 9, { sub: 3 }).use('#efe7d6').box(s * 0.34, 0.63, -0.09, 0.09, 0.02, 0.26); B.use('#c9973a').at(s * 0.34, 0.72, -0.1, Math.PI / 2, () => B.hoop(0.095, 0, 0.01, 14), 1, Math.PI / 2).use('#5a3428').tube(v3(s * 0.34, 0.81, -0.1), v3(s * 0.28, 1.36, -0.04), 0.012, 0.012, 5); }
  B.use('#d8301f').sweep([v3(-0.2, 1.3, -0.56), v3(-0.12, 1.1, -0.79), v3(0.12, 1.1, -0.79), v3(0.2, 1.3, -0.56)], [0.018, 0.022, 0.022, 0.018], 6, { sub: 4 }).at(0, 1.1, -0.82, 0, () => peony(B, 0.15, '#ff8a70', '#d8301f', mulberry32(9)), 1, -Math.PI / 2 + 0.2); for (const s of [-1, 1]) B.use('#d8301f').sweep([v3(s * 0.03, 1.04, -0.84), v3(s * 0.08, 0.86, -0.86), v3(s * 0.06, 0.72, -0.84)], [0.02, 0.026, 0.008], 6, { sub: 3 }).use('#f2c14e').ball(s * 0.075, 1.86, -0.98, 0.02, { seg: 6 });
}

// ---- the game: two old men on a raft, one who writes down births and one who writes down deaths ----
const CELL = 0.054, TOP = 0.55;
function raftGeo() {
  const B = new Build(), r = mulberry32(21); B.fine = 1.3;
  for (let i = 0; i < 11; i++) { const x = -1.35 + i * 0.27, a = 0.1 * r(); B.use(['#c6b266', '#b09c50', '#d2bf78', '#a4944a'][i % 4]).sweep([v3(x, 0.02, 2.3 - a), v3(x, 0.02, 0.6), v3(x, 0.02, -1.4), v3(x * 0.97, 0.12, -2.3), v3(x * 0.94, 0.36, -2.95 + a)], [0.115, 0.12, 0.118, 0.105, 0.085], 9, { sub: 3 }); B.use('#8a7638'); for (let k = 0; k < 6; k++) B.at(x, 0.02, 1.95 - k * 0.66 - r() * 0.2, 0, () => B.hoop(0.121, 0, 0.008, 9), 1, Math.PI / 2); }
  for (const z of [1.85, -0.05, -1.9]) B.use('#7a6636').tube(v3(-1.5, z < -1.5 ? 0.2 : 0.16, z), v3(1.5, z < -1.5 ? 0.2 : 0.16, z), 0.055, 0.05, 8).use('#d8c89a').sweep([v3(-1.42, 0.2, z - 0.05), v3(-1.4, 0.25, z + 0.03), v3(-1.36, 0.17, z + 0.07)], [0.02, 0.02, 0.02], 5, { sub: 2 }).sweep([v3(1.42, 0.2, z - 0.05), v3(1.4, 0.25, z + 0.03), v3(1.36, 0.17, z + 0.07)], [0.02, 0.02, 0.02], 5, { sub: 2 });
  B.use('#a55a3c', PART.weave).box(0, 0.145, 0, 2.5, 0.025, 1.3); for (const s of [-1, 1]) B.at(s * 0.98, 0.17, 0, 0, () => B.use(s > 0 ? '#c9b27a' : '#5f7f9f', PART.weave).lathe([[0.3, 0], [0.35, 0.05], [0.33, 0.1], [0.24, 0.12], [0.001, 0.115]], 22, { u: 5 }));
  // the board: a block of catalpa wood on four carved feet, nineteen lines each way
  B.use('#d9a95c', PART.plank).box(0, TOP - 0.15, 0, 1.1, 0.15, 1.1).use('#7a4c2c').box(0, TOP - 0.165, 0, 1.04, 0.02, 1.04); for (const x of [-0.42, 0.42]) for (const z of [-0.42, 0.42]) B.use('#7a4c2c').at(x, 0.16, z, 0, () => B.lathe([[0.05, 0], [0.085, 0.05], [0.075, 0.11], [0.1, 0.2], [0.1, 0.23]], 8)); B.use('#3a2417'); for (let i = -9; i <= 9; i++) { B.box(i * CELL, TOP + 0.0005, 0, i % 9 ? 0.0045 : 0.0075, 0.0015, 18 * CELL).box(0, TOP + 0.0005, i * CELL, 18 * CELL, 0.0015, i % 9 ? 0.0045 : 0.0075); } for (const x of [-6, 0, 6]) for (const z of [-6, 0, 6]) B.ball(x * CELL, TOP + 0.001, z * CELL, 0.011, { sy: 0.2, seg: 8 });
  for (const s of [-1, 1]) B.at(s * 0.72, 0.17, s * 0.42, 0, () => { B.use('#5a3226').lathe([[0.07, 0], [0.11, 0.03], [0.125, 0.09], [0.1, 0.125], [0.085, 0.12], [0.001, 0.1]], 18); for (let i = 0; i < 12; i++) B.use(s > 0 ? '#1d1c22' : '#f7f3e8').ball(Math.cos(i * 2.4) * 0.021 * Math.sqrt(i), 0.112 + 0.012 * (i % 2), Math.sin(i * 2.4) * 0.021 * Math.sqrt(i), 0.024, { sy: 0.45, seg: 8 }); });
  B.at(-0.98, 0.265, 0, -Math.PI / 2, () => figure(B, { robe: '#c23526', sash: '#e9b84a', hair: '#f2ede2', beard: '#faf6ec', sit: true, arms: 'front' })).at(0.98, 0.265, 0, Math.PI / 2, () => figure(B, { robe: '#f1ebdc', sash: '#4f6f8f', hair: '#2c282c', beard: '#38323a', sit: true, arms: 'front', collar: '#8fa6b8' }));
  // an old pine in a stone basin, a gourd of wine, a lamp for when it gets dark, which it does
  B.at(0.72, 0.13, -1.75, 0, () => { B.use('#8f8a80', PART.slab).lathe([[0.26, 0], [0.34, 0.06], [0.36, 0.2], [0.3, 0.2], [0.001, 0.18]], 10, { flat: 0.7 }).use('#5f4636').sweep([v3(-0.05, 0.15, 0), v3(0.1, 0.42, 0.05), v3(-0.16, 0.72, 0), v3(-0.02, 1.02, -0.05), v3(0.2, 1.22, 0)], [0.075, 0.062, 0.05, 0.034, 0.014], 9, { sub: 4 }); for (const [x, y, z, x2, y2, z2] of [[-0.16, 0.72, 0, -0.5, 0.86, 0.1], [0.05, 0.36, 0.04, 0.42, 0.62, -0.06], [-0.05, 0.95, -0.04, -0.3, 1.18, -0.12]]) B.sweep([v3(x, y, z), v3((x + x2) / 2, (y + y2) / 2 + 0.05, z), v3(x2, y2, z2)], [0.034, 0.026, 0.012], 7, { sub: 3 }); for (const [x, y, z, k] of [[-0.5, 0.9, 0.1, 0.3], [0.42, 0.66, -0.06, 0.3], [-0.3, 1.22, -0.12, 0.25], [0.2, 1.27, 0, 0.32], [-0.02, 1.08, 0.1, 0.24]]) for (let i = 0; i < 46; i++) { const a = i * 2.4, q = k * Math.sqrt((i + 0.5) / 46), p = v3(x + Math.cos(a) * q, y + 0.06 * (1 - (q / k) ** 2), z + Math.sin(a) * q * 0.8); blade(B, p, v3(Math.cos(a) * 0.7, 0.55 + 0.5 * r(), Math.sin(a) * 0.7).normalize(), v3(0, 1, 0), 0.115, ['#2f6a4a', '#3f7f52', '#275a42'][i % 3], 0.075); } });
  B.at(-0.95, 0.14, -1.35, 0, () => B.use('#d08a3a').lathe([[0.03, 0], [0.12, 0.03], [0.15, 0.13], [0.09, 0.23], [0.055, 0.26], [0.085, 0.33], [0.07, 0.41], [0.028, 0.45], [0.02, 0.5], [0.001, 0.505]], 18).use('#c5301f').hoop(0.062, 0.262, 0.014, 14)); B.use('#6b4a34').sweep([v3(-1.3, 0.1, 1.75), v3(-1.3, 1.3, 1.72), v3(-1.22, 1.72, 1.6), v3(-1.0, 1.78, 1.45)], [0.034, 0.03, 0.024, 0.014], 7, { sub: 3 }); lantern(B, -1.0, 1.42, 1.45, 0.62, '#ffb04a');
  return B;
}
function moves(n = 132) {                             // a game that looks like one: corners first, then every stone answers the last
  const r = mulberry32(19), used = new Set(), L = [[6, -6], [-6, -7], [-6, 6], [6, 7], [3, 7], [7, 3], [-3, -7], [-7, -3]], out = []; const put = (x, z) => { const k = x + ':' + z; if (Math.abs(x) > 9 || Math.abs(z) > 9 || used.has(k)) return false; used.add(k); out.push([x, z]); return true; }; for (const p of L) put(...p);
  while (out.length < n) { const b = out[out.length - 1 - Math.floor(r() * Math.min(5, out.length))], far = r() < 0.12, d = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1], [2, 1], [1, 2], [-2, 1], [-1, -2]][Math.floor(r() * 12)]; put(...(far ? [Math.round(r() * 16 - 8), Math.round(r() * 16 - 8)] : [b[0] + d[0], b[1] + d[1]])); } return out;
}

export function createThieves(G) {
  const { scene, walk, sound, captions, engine, water, post } = G, me = walk.me, gone = { value: 0 }, trot = { value: 0 }, step = { value: 0 }, wind = { value: 0 };
  const INK = 'own = 1.0; air *= 0.45; if (nz(vW.xz * 0.35 + vW.y * vec2(0.5, 0.8)).g + nz(vW.xy * 1.3).r * 0.3 < uGone * 1.5 - 0.1) discard;', solid = (extra = {}) => built(INK, { pop: 0, ...extra, uniforms: { uGone: gone, ...extra.uniforms }, fhead: 'uniform float uGone;' }), mat = solid();
  const H = { state: 'rest', kind: null, t: 0, dwell: 0, pull: 0, passed: 0, told: {}, at: v3(), over: v3(), s: 0, x: 0, v: 0, D: 6, yaw: 0, get busy() { return H.state !== 'rest'; } };
  const q = v3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), K = v3(), rnd = Math.random, group = (p) => { const o = new THREE.Group(); (p || scene).add(o); return o; }, add = (p, fn, m = mat) => { const B = new Build(); B.fine = 1.4; fn(B); const o = new THREE.Mesh(B.geo(), m); o.frustumCulled = false; o.name = 'thief'; p.add(o); return o; };
  const floor = (x, s) => Math.max(0, groundAt(x, -s));

  // ---- the coins: three to begin with, one of which you will surely follow; and all the others that come after ----
  const coin = (() => {
    const root = group(), m = painter({ side: THREE.DoubleSide, pop: 0, vhead: 'attribute float sway; varying float vP;', fhead: 'varying float vP; uniform sampler2D uCoin;', vert: 'vP = sway;', uniforms: { uCoin: { value: coinFace() } }, frag: 'col = vP < 0.5 ? texture(uCoin, vUv).rgb : vC; own = 1.0; lit = 0.7; air *= 0.35; float sp = pow(max(0.0, dot(reflect(-uSunDir, N), V)), 10.0); glow = col * 0.16 + vec3(1.0, 0.8, 0.4) * sp * 0.5; line = smoothstep(0.96, 0.99, length(vUv - 0.5) * 2.0) * 0.4 * step(vP, 0.5);' }), g = coinGeo(), N = 46, r = mulberry32(8);
    const many = new THREE.InstancedMesh(g, m, N), leaves = new THREE.InstancedMesh(leafGeo(), solid(), N + 3), C = [[5.6, 1, 0], [7.5, 0.94, 0.34], [9.4, 0.88, 0.7]].map(([lead, k, wait], i) => ({ i, lead, base: lead, k, wait, hit: 0, up: 0, chink: 0, x: 0, s: 0, at: v3(), o: new THREE.Mesh(g, m), shine: glow('#ffe08a', 1.5 * k, 0) })); for (const o of [many, leaves, ...C.map((c) => c.o)]) { o.name = 'thief'; o.frustumCulled = false; root.add(o); } for (const c of C) root.add(c.shine); const S = Array.from({ length: N }, (_, i) => ({ k: 0.34 + r() * 0.42, x: (r() - 0.5) * 9, lead: 2.6 + r() * 13, wait: 0.5 + i * 0.075, w: r() * 9, p: v3(), on: 0 })), off = (c, t) => (c.i === 0 ? H.side * (1.9 + 0.5 * Math.sin(t * 0.9)) : c.i === 1 ? -H.side * (2.2 + 0.5 * Math.sin(t * 0.8 + 2)) : H.side * 3.1 * Math.cos(t * 0.8 + 0.5)); let L = C[0], chink = 0; const lead = () => { H.x = L.x; H.s = L.s; H.lead = L.lead; H.up = L.up; };
    const roll = (o, x, y, z, yaw, lean, turn, k) => { E.set(0, yaw, lean, 'YXZ'); Q.setFromEuler(E).multiply(q4.setFromAxisAngle(X, turn)); M.compose(K.set(x, y, z), Q, s3.setScalar(k)); return M; }, q4 = new THREE.Quaternion(), X = v3(1, 0, 0), s3 = v3();
    return {
      root, D: 5.2, size: 0.42, need: 0.65, look: 0.36,
      start() { L = C[0]; many.visible = leaves.visible = false; H.flat = 0; for (const c of C) Object.assign(c, { hit: 0, up: 2.6, lead: c.base, s: me.s + c.base, x: me.x + off(c, 0), chink: 1 + c.i }); lead(); },
      call(dt, t) { // one after another they fall out of the air, ring twice, and set off in front of you: one on either side, and one that weaves
        for (const c of C) {
          const T = H.t - c.wait, b = T < 0 ? 1 : T < 0.55 ? 1 - (T / 0.55) ** 2 : T < 1.0 ? 0.22 * (1 - ((T - 0.775) / 0.225) ** 2) : T < 1.3 ? 0.06 * (1 - ((T - 1.15) / 0.15) ** 2) : 0; if (c.hit < 3 && T > [0.55, 1.0, 1.3][c.hit]) { c.hit++; sound.clink(c.at, (1.5 - c.hit * 0.3) * (1 - 0.2 * c.i)); } c.up = b * 2.6; c.lead = damp(c.lead, c.base, 2, dt); c.s = me.s + c.lead; const y = floor(c.x, c.s), want = walk.fit(clamp(me.x + off(c, t), mid(c.s) - half(c.s) - 10, mid(c.s) + half(c.s) + 10), -c.s, y, 0.3)[0]; c.x = damp(c.x, want, 1.7, dt); if ((c.chink -= dt) < 0 && T > 1.4) { c.chink = 1.6 + 1.6 * rnd(); sound.clink(c.at, 0.5); }
        } lead();
      },
      above(p) { p.copy(C[0].at); p.y += 0.7; },
      // Whichever of them you look at is the one.
      pick() { let best = null, m = 7; for (const c of C) { if (H.t < c.wait + 1.2) continue; const a = G.gazeAngle(c.at) - (c === L ? 1 : 0); if (a < m) { m = a; best = c; } } if (best && best !== L) { L = best; lead(); H.at.copy(L.at); } },
      up(dt, t) { if ((chink -= dt) < 0) { chink = Math.max(0.045, 0.32 - H.t * 0.035) * (0.6 + rnd() * 0.8); sound.clink(q.copy(H.at).add(v3((rnd() - 0.5) * 6, 0, (rnd() - 0.5) * 6)), 0.35 + rnd() * 0.4, rnd()); } H.up = 0; many.visible = true; const T = H.t; S.forEach((c, i) => { const u = smooth((T - c.wait) / 1.9), s = me.s + lerp(-6, c.lead + 0.8 * Math.sin(t * 0.7 + c.w), u), x = mid(s) + clamp(me.x - mid(me.s) + c.x + 0.9 * Math.sin(t * 1.1 + c.w), -half(s) + 1.2, half(s) - 1.2), y = floor(x, s) + R * c.k; c.on = u > 0 ? 1 : 0; c.p.set(x, y, -s); many.setMatrixAt(i, roll(null, x, y, -s, -heading(s) + 0.7 * Math.sin(t * 1.3 + c.w), 0.2 * Math.sin(t * 1.7 + c.w), -s / (R * c.k), c.k * c.on)); }); many.instanceMatrix.needsUpdate = true; for (const c of C) { c.up = damp(c.up, 0, 7, dt); if (c === L) continue; c.lead = damp(c.lead, c.base + 0.7 * Math.sin(t * 0.9 + c.i * 2), 2, dt); c.s = me.s + c.lead; c.x = damp(c.x, clamp(H.x + off(c, t), mid(c.s) - half(c.s) - 8, mid(c.s) + half(c.s) + 8), 2.6, dt); } },
      end(let2) { H.leaf = let2; if (!let2) sound.clink(H.at, 0.9); else { sound.rustle(H.at); leaves.visible = true; } },
      gone(dt, t) { // let go: they were leaves. Never followed: it falls flat, and lies still.
        const T = H.t; if (!H.leaf) { H.up = 0; H.flat = smooth(T / 0.9); for (const c of C) c.o.scale.setScalar(Math.max(0.0001, c.k * (1 - smooth((T - 1.8) / 0.7)))); return T > 2.6; }
        const c = 1 - smooth(T / 0.4), f = smooth((T - 0.12) / 0.4) * (1 - smooth((T - 3.4) / 1.2)); for (const o of C) o.o.scale.setScalar(Math.max(0.0001, o.k * c)); S.forEach((e, i) => { many.setMatrixAt(i, roll(null, e.p.x, e.p.y, e.p.z, 0, 0, T * 9, Math.max(0.0001, e.k * e.on * c))); }); many.instanceMatrix.needsUpdate = true;
        for (let i = 0; i < N + 3; i++) { const e = S[i], p = e ? e.p : C[i - N].at, w = e ? e.w : 1 + 2.1 * (i - N), k = e ? e.k * 1.7 * e.on : 1.5, y0 = p.y, y = Math.max(floor(p.x, -p.z) + 0.03, y0 + 1.5 * Math.sin(Math.min(1, T / 1.6) * Math.PI * 0.62) - T * T * 0.16), air = clamp((y - 0.05) * 2); leaves.setMatrixAt(i, roll(null, p.x + (0.5 * Math.sin(T * 1.9 + w) + T * 0.5) * air + (1 - air) * T * 0.1, y, p.z + 0.6 * Math.cos(T * 1.4 + w) * air, w + T * 1.2 * air, 0.9 * Math.sin(T * 2.3 + w) * air, 0.8 * Math.cos(T * 2.0 + w) * air, Math.max(0.0001, k * f))); } leaves.instanceMatrix.needsUpdate = true; return T > 4.8;
      },
      pose(dt, t) {
        L.x = H.x; L.s = H.s; const over = H.state === 'gone', fl = over && !H.leaf ? H.flat : 0;
        for (const c of C) { // each leans its own way, and turns as far as it has rolled
          const g0 = floor(c.x, c.s), r = R * c.k, w = t + c.i * 2.3; c.at.set(c.x, lerp(g0 + r + c.up, g0 + 0.04, fl), -c.s); E.set(0, -heading(c.s) - Math.sign(c.x - me.x || 1) * 0.55 + 0.45 * Math.sin(w * 1.1), 0.16 * Math.sin(w * 1.6) + fl * Math.PI * 0.49, 'YXZ'); c.o.position.copy(c.at); c.o.quaternion.setFromEuler(E).multiply(q4.setFromAxisAngle(X, -c.s / r - c.up * 3)); c.shine.position.copy(c.at); c.shine.position.y += 0.1; c.o.visible = c.shine.visible = H.state !== 'call' || H.t > c.wait; if (!over) c.o.scale.setScalar(c.k); c.shine.material.opacity = over ? c.shine.material.opacity * 0.9 : 0.3 + 0.2 * Math.sin(w * 5);
        } H.at.copy(L.at);
      },
    };
  })();

  // ---- the rider ----
  const rider = (() => {
    const root = group(), steed = new THREE.Mesh(horse({ hide: '#f8f4ec', mane: '#ece4d6', hoof: '#3a3230', saddle: '#b3271c', fine: 1.5 }), solid({ vhead: 'attribute float aTag; uniform float uPh, uK;' + GALLOP, vert: 'gallop(p, n, aTag, uPh, uK);', uniforms: { uPh: step, uK: trot } })); steed.frustumCulled = false; steed.name = 'thief'; root.add(steed);
    const seat = group(root), legs = add(seat, riderLegs), man = group(seat); man.position.set(0, 1.44, 0.03); add(man, riderBody); const silk = add(seat, (B) => { for (const [x, L, w, h] of [[-0.05, 1.5, 0.1, '#e23a28'], [0.07, 1.2, 0.08, '#f2c14e']]) B.use(h, PART.cloth).sheet((u, v) => v3(x + (v - 0.5) * 0.02, 2.02 + (v - 0.5) * w * (1 - 0.3 * u) - 0.05 * u, 0.12 + u * L), 22, 2, 0.006, 1, 1); }, solid({ vhead: 'uniform float uWind;', vert: 'float fl = uv.x * uv.x; p.x += fl * 0.26 * sin(uv.x * 7.0 - uTime * (5.0 + 8.0 * uWind)); p.y += fl * (0.16 * sin(uv.x * 5.0 - uTime * (4.0 + 7.0 * uWind)) - 1.5 * (1.0 - uWind)); p.z -= fl * 0.9 * (1.0 - uWind);', uniforms: { uWind: wind } }));
    let splash = 0, back = 0; legs.name = 'thief'; void silk;
    return {
      root, D: 8.4, size: 1.5, need: 0.8, look: 1.75,
      start() { H.lead = -19; H.x = lane(3.3); back = 0; sound.neigh(q.set(H.x, 1, -me.s + 14)); },
      call(dt) { const far = Math.max(9.5, Math.abs(H.x - me.x) * 1.15); H.lead = damp(H.lead, far, H.lead < 0 ? 1.5 : 1.1, dt); H.s = me.s + H.lead; H.x = damp(H.x, mid(H.s) - mid(me.s) + lane(3.3), 1.5, dt); }, up() { H.D = 8.4 + Math.min(5, H.t * 0.5); }, end() { sound.neigh(H.at); }, gone(dt) { H.v = damp(H.v, 23, 1.1, dt); H.s += H.v * dt; H.x = damp(H.x, mid(H.s) + clamp(H.x - mid(H.s), -3.5, 3.5), 1, dt); return H.s > Math.min(G.front - 16, me.s + 95) || H.t > 6; },
      pose(dt, t) {
        const w = clamp(H.v / 7), y = floor(H.x, H.s); trot.value = damp(trot.value, w, 5, dt); wind.value = damp(wind.value, clamp(H.v / 8), 3, dt); step.value += dt * (2 + clamp(H.v, 0, 13) * 1.15); root.position.set(H.x, y - (y < 0.02 ? 0.06 : 0), -H.s); root.rotation.y = -heading(H.s) + 0.05 * Math.sin(t * 0.8); H.at.set(H.x, y + 1.75, -H.s); H.over.set(H.x, y + 2.7, -H.s);
        const k = trot.value, ph = step.value; seat.position.y = k * (0.09 * Math.sin(ph + 0.5) + 0.05) + 0.02 * k * Math.sin(ph + 1.4); seat.rotation.x = 0.05 * k * Math.sin(ph + 2.2); const see = H.state === 'gone' ? 0 : H.state === 'call' ? smooth((H.t - 2.2) / 0.7) : smooth(Math.sin(t * 1.15) * 2.2); back = damp(back, see, 5, dt); man.rotation.y = lerp(0.06 * Math.sin(ph * 0.5), 2.35 * Math.sign(H.x - me.x || 1), back); man.rotation.x = -0.12 * k * (1 - back); man.rotation.z = 0.05 * Math.sin(t * 5) * back;
        sound.hooves(dt, H.at, clamp(k * 1.1), 1); if ((splash -= dt) < 0 && k > 0.2) { splash = 0.2; if (y < 0.05) water.ring(H.x + (rnd() - 0.5) * 0.6, -H.s + (rnd() - 0.5), 0.9); }
      },
    };
  })();

  // ---- the raft ----
  const game = (() => {
    const root = group(), B0 = raftGeo(), hull = new THREE.Mesh(B0.geo(), mat), L = moves(), stone = (hex) => { const B = new Build(); B.use(hex).ball(0, 0, 0, 0.0262, { sy: 0.42, seg: 12 }); const o = new THREE.InstancedMesh(B.geo(), mat, L.length / 2); o.name = 'thief'; o.frustumCulled = false; root.add(o); L.forEach(([x, z], i) => { if (i % 2 === (hex === '#1d1c22' ? 0 : 1)) o.setMatrixAt(i >> 1, M.makeTranslation(x * CELL, TOP + 0.011, z * CELL)); }); return o; }; hull.frustumCulled = false; hull.name = 'thief'; root.add(hull); const black = stone('#1d1c22'), white = stone('#f9f5ea');
    // somebody else sat down here once, for a moment
    const axe = group(root); axe.position.set(1.12, 0.16, 1.15); axe.rotation.set(-0.5, 0.5, 0.12); const shaft = add(axe, (B) => B.use('#8a6a48', PART.plank).sweep([v3(0, 0, 0), v3(0.01, 0.42, 0.02), v3(0, 0.86, 0)], [0.024, 0.02, 0.024], 8, { sub: 3 })), iron = add(axe, (B) => B.use('#6f7a86').quad(v3(-0.03, 0.74, 0.03), v3(0.03, 0.74, 0.03), v3(0.03, 0.9, 0.03), v3(-0.03, 0.9, 0.03)).sheet((u, v) => v3((v - 0.5) * 0.012 * (1 - u) * 4, lerp(0.76 - 0.07 * u * u, 0.9 + 0.07 * u * u, v), 0.02 - u * 0.24), 8, 4, 0.02, 1, 1)); const dust = [0, 1, 2, 3, 4, 5].map(() => { const s = glow('#e8dcc0', 0.3, 0); root.add(s); return s; }); let n = 0, wait = 0, rip = 0;
    return {
      root, D: 5.4, size: 1.0, need: 0.9, look: 0.75,
      start() { H.lead = -13; H.x = lane(3.4, 3.2); n = 9; wait = 0.5; black.count = 5; white.count = 4; shaft.visible = true; iron.position.y = 0; iron.rotation.x = 0; dust.forEach((s) => { s.material.opacity = 0; }); },
      call(dt) { const far = Math.max(6.4, Math.abs(H.x - me.x) * 1.1); H.lead = damp(H.lead, far, 0.9, dt); H.s = me.s + H.lead; H.x = damp(H.x, mid(H.s) - mid(me.s) + lane(3.4, 3.2), 0.8, dt); play(dt, 1.1); }, up(dt) { play(dt, Math.max(0.075, 0.6 - H.t * 0.075)); }, end(let2) { if (let2) { shaft.visible = false; sound.crumble(H.at); } },
      gone(dt) { H.v = damp(H.v, 3.4, 0.9, dt); H.s += H.v * dt; H.x = damp(H.x, mid(H.s) + clamp(H.x - mid(H.s), -3.2, 3.2), 0.6, dt); if (!shaft.visible) { const T = H.t; iron.position.y = -0.62 * smooth(T / 0.35) ** 2; iron.rotation.x = -0.9 * smooth(T / 0.4); dust.forEach((s, i) => { const u = clamp(T / 1.6 - i * 0.03); s.position.set(1.12 + 0.3 * Math.sin(i * 2.1) * u, 0.3 + i * 0.11 + 0.25 * u, 0.85 + 0.3 * Math.cos(i * 1.7) * u); s.material.opacity = 0.45 * (1 - u) * smooth(u * 6); s.scale.setScalar(0.12 + 0.5 * u); }); } return H.t > 7.5; },
      pose(dt, t) { root.position.set(H.x, 0.03 + 0.02 * Math.sin(t * 1.1), -H.s); root.rotation.set(0.012 * Math.sin(t * 0.9), -heading(H.s) + 0.05 * Math.sin(t * 0.4), 0.014 * Math.sin(t * 0.7)); H.at.set(H.x, 0.72, -H.s); H.over.set(H.x, 1.9, -H.s); if ((rip -= dt) < 0) { rip = clamp(1.6 - H.v * 0.13, 0.2, 1.6); water.ring(H.x, -H.s - 2.6, 1.1); water.ring(H.x + (rnd() - 0.5) * 2, -H.s + 1.8, 0.8); } },
    };
    function play(dt, every) { if ((wait -= dt) > 0 || n >= L.length) { if (n >= L.length && wait < -0.8) { n = 9; wait = 0.5; } } else { wait = every * (0.7 + rnd() * 0.6); n++; sound.stone(H.at, 0.6 + rnd() * 0.5); } black.count = Math.min(L.length / 2, (n + 1) >> 1); white.count = Math.min(L.length / 2, n >> 1); }
  })();

  // They keep to the middle of the river, clear of the boats along the banks; and nobody who walks with you walks through them.
  const ALL = { coin, rider, game }, WIDE = { coin: 7, rider: 4.6, game: 3.2 }, lane = (gap, w = 4.2) => { const o = me.x - mid(me.s); return mid(me.s) + (Math.abs(o) > w + 1 ? Math.sign(o) * w : clamp(o + H.side * gap, -w, w)); }; G.town.hulls.push({ o: rider.root, l: 0.65, w: 1.6 }, { o: game.root, l: 1.6, w: 2.9 }); for (const k in ALL) ALL[k].root.visible = false;

  // ---- how each of them does it ----
  // It turns up. It doesn't ask for much.
  H.call = (kind) => {
    if (H.busy || !ALL[kind]) return false; const A = ALL[kind], C = G.companion, o = C.state === 'with' ? C.x - me.x : 1; H.side = o > 0 ? -1 : 1; if (Math.abs(me.x - mid(me.s) + H.side * 3) > 7) H.side = me.x > mid(me.s) ? -1 : 1;
    Object.assign(H, { state: 'call', kind, t: 0, dwell: 0, v: 0, up: 0, s: me.s }); gone.value = 0; A.root.visible = true; A.start(); H.s = me.s + H.lead; H.was = H.s; A.pose(0.016, 0); return true;
  };
  const caught = () => { const A = ALL[H.kind]; H.state = 'up'; H.t = 0; H.s0 = me.s; H.D = Math.hypot(H.x - me.x, H.s - me.s); H.yaw = deg(Math.atan2(H.x - me.x, H.s - me.s)); H.D0 = A.D; G.phoneUp = true; G.lured = H.kind; captions.only('thief'); walk.ride(WALK.rush, 404); };
  // You look somewhere else, and that is all it takes.
  H.drop = () => {
    if (H.state !== 'up') return; const A = ALL[H.kind], sec = Math.max(1, Math.round(H.t)), d = me.s - H.s0, yr = Math.max(1, Math.round(d / 5.5)), kind = H.kind; walk.ride(0); G.phoneUp = false; G.lured = null; H.state = 'gone'; H.t = 0; sound.flip(); A.end(true); G.onPhone(H.s0, me.s, sec, yr, kind); if (d > 2) captions.center(say(yr < 2 || sec < 2 ? LINES.looked : LINES[kind + 'Down'], { ...G.vars, sec, yr }), 4.8, { key: 'phone' });
  };
  const leave = () => { H.state = 'gone'; H.t = 0; H.passed++; captions.only('thief'); ALL[H.kind].end(false); G.onIgnore(H.kind); };
  H.reset = () => { if (H.state === 'up') { walk.ride(0); G.phoneUp = false; } G.lured = null; Object.assign(H, { state: 'rest', kind: null, t: 0, dwell: 0, pull: 0, passed: 0, told: {} }); for (const k in ALL) ALL[k].root.visible = false; };

  H.update = (dt, t) => {
    if (H.state === 'rest') { H.pull = 0; return; } H.t += dt; const A = ALL[H.kind], xr = engine.inXR();
    if (H.state === 'call') {
      A.call(dt, t); A.pick?.(); if (H.kind !== 'coin') { const g = H.kind === 'game' ? 2.7 : 1.9, off = H.x - me.x; if (Math.abs(H.s - me.s) < 5 && Math.abs(off) < g) H.x = damp(H.x, me.x + (off < 0 ? -g : g), 9, dt); }      // never through you
      if (H.t > 1.6 && !H.told[H.kind + 'c']) { H.told[H.kind + 'c'] = 1; captions.near(() => H.over, say(LINES[H.kind + 'Call']), 4.6, { key: 'thief', kind: 'talk', up: 2 }); }
      const d = Math.max(1, H.at.distanceTo(U0())), a = G.gazeAngle(H.at), on = H.t > (H.kind === 'coin' ? 1.2 : 2) && a < clamp(deg(Math.atan(A.size / d)), H.kind === 'coin' ? 4.6 : 4, 15) && !G.phoneUp; H.dwell = clamp(H.dwell + (on ? dt : -dt * 1.5), 0, 9); H.pull = 0.32 * smooth(H.dwell / A.need); if (H.dwell > A.need) caught(); else if (H.t > 9.5) leave();
    } else if (H.state === 'up') {
      const river = deg(heading(me.s)); H.D = damp(H.D, A.D, 1.2, dt); A.up(dt, t); H.yaw += angleDiff(river + clamp(angleDiff(G.yaw, river), -34, 34), H.yaw) * (1 - Math.exp(-1.35 * dt)); const y = rad(H.yaw); H.s = me.s + Math.cos(y) * H.D; H.x = damp(H.x, mid(H.s) + clamp(me.x + Math.sin(y) * H.D - mid(H.s), -WIDE[H.kind], WIDE[H.kind]), 9, dt); H.pull = damp(H.pull, 0.62, 2, dt);
      if (H.t > 3 && !H.told.go) { H.told.go = 1; captions.hint(say(xr ? LINES.letGoXR : LINES.letGo), 3.4); } if ((H.t > 0.5 && G.gazeAngle(H.at) > (xr ? 27 : 23)) || me.s > 402) H.drop();
    } else { H.pull = damp(H.pull, 0, 4, dt); if (A.gone(dt, t)) { H.state = 'rest'; A.root.visible = false; return; } }
    if (H.state !== 'gone') { H.v = damp(H.v, clamp((H.s - H.was) / Math.max(dt, 0.004), 0, 24), 6, dt); } H.was = H.s; gone.value = H.state === 'gone' && H.kind !== 'coin' ? smooth((H.t - (H.kind === 'game' ? 4.5 : 1.6)) / 2.6) : 0; A.pose(dt, t); if (H.kind === 'coin') { H.over.copy(H.at); H.over.y += 0.7; if (H.state === 'call') A.above(H.over); }
    // Watching the game, days and nights go over your head.
    if (H.state === 'up' && H.kind === 'game' && !G.calm) post.uni.uDim.value = Math.max(post.uni.uDim.value, 0.3 * smooth(H.t) * Math.pow(0.5 - 0.5 * Math.cos(H.t * TAU * 0.85), 1.4));
  };
  const e0 = v3(), U0 = () => G.camera.getWorldPosition(e0);
  H.all = ALL; void UP; return H;
}
