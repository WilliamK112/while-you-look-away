// Every small thing you notice is one word of a poem: four lines, one for each season. Before each
// bridge a stone tortoise carries a tablet, and your words are stamped on it in red. Where you
// looked away, the stone stays empty, as it does on very old stones where a word is lost.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { built, PART } from './town.js';
import { canvasTex, glow } from './brush.js';
import { peony } from './creatures.js';
import { bankY, half, heading, mid, onBank } from './land.js';
import { PLACES } from './places.js';
import { HAN, LINES, POEM, VERSE, WORDS, say } from './text.js';
import { FONTS, clamp, damp, lerp, mulberry32, smooth } from './util.js';

const TAU = Math.PI * 2, STONE = '#aaa697', DARK = '#8a8b7e', PALE = '#c3beaf', FW = 344, FH = 1000, TOP = 216;
const ALL = POEM.map((p) => p.line).join('') + HAN.join('');

// A flat shape with its edges cut off all round: pts go round it anticlockwise, seen from the front.
function plate(B, pts, d, b = 0.03) {
  const c = pts.reduce((a, p) => a.add(p), v3()).divideScalar(pts.length), inn = pts.map((p) => { const q = p.clone().sub(c), l = q.length(); return q.multiplyScalar((l - b) / l).add(c); }), n = pts.length, at = (p, z) => v3(p.x, p.y, z);
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.tri(at(c, d / 2), at(inn[i], d / 2), at(inn[j], d / 2)).tri(at(c, -d / 2), at(inn[j], -d / 2), at(inn[i], -d / 2)).quad(at(pts[i], d / 2 - b), at(pts[j], d / 2 - b), at(inn[j], d / 2), at(inn[i], d / 2), 0.4, 0.1).quad(at(pts[j], b - d / 2), at(pts[i], b - d / 2), at(inn[i], -d / 2), at(inn[j], -d / 2), 0.4, 0.1).quad(at(pts[i], b - d / 2), at(pts[j], b - d / 2), at(pts[j], d / 2 - b), at(pts[i], d / 2 - b), 0.4, 0.3); }
}
// ---- the tortoise: one of the nine sons of the dragon, the one who likes to carry heavy things ----
function tortoise(B) {
  const r = mulberry32(7); B.use('#9c988a', PART.slab).box(0, -0.7, 0, 1.66, 0.8, 2.5).use('#b7b2a3', PART.slab).box(0, 0.1, 0, 1.5, 0.08, 2.34); B.use('#a39f90'); // waves all round the plinth
  for (const [x, z, n, ry] of [[0, 1.25, 6, 0], [0, -1.25, 6, Math.PI], [0.83, 0, 9, Math.PI / 2], [-0.83, 0, 9, -Math.PI / 2]]) B.at(x, -0.12, z, ry, () => { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.262; for (const k of [0.115, 0.075, 0.035]) B.sweep([v3(u - k, 0, 0), v3(u - k * 0.7, k * 0.75, 0.012), v3(u, k * 1.05, 0.016), v3(u + k * 0.7, k * 0.75, 0.012), v3(u + k, 0, 0)], [0.008, 0.012, 0.012, 0.012, 0.008], 5, { sub: 2 }); } });
  const cy = 0.36, a = 0.6, b = 0.4, c = 0.88, S = (th, ph) => v3(a * Math.sin(th) * Math.cos(ph), cy + b * Math.sin(ph) * 0.999, c * Math.sin(ph === 0 ? 0 : 0)); void S;
  B.use(DARK).ball(0, cy, 0, 1, { sx: a, sy: b, sz: c, seg: 30 }); { const L = []; for (let i = 0; i <= 28; i++) { const q = (i / 28) * TAU; L.push(v3(Math.cos(q) * 0.665, cy - 0.035 + 0.02 * Math.cos(q * 14), Math.sin(q) * 0.95)); } B.use(STONE).sweep(L, L.map(() => 0.062), 9, { sub: 2, wide: 1.2 }); }
  // thirteen big scales and the small ones round the edge
  const scale = (x, z, k) => { const y = b * Math.sqrt(Math.max(0, 1 - (x / a) ** 2 - (z / c) ** 2)), n = v3(x / a ** 2, y / b ** 2, z / c ** 2).normalize(); B.use(r() < 0.5 ? '#94958a' : '#9c9d8f').along(v3(x, cy + y - 0.012, z), n, () => B.lathe([[k, 0], [k * 0.97, 0.022], [k * 0.78, 0.04], [k * 0.74, 0.034], [k * 0.42, 0.05], [0.001, 0.056]], 6)); };
  for (const z of [-0.62, -0.31, 0, 0.31, 0.62]) scale(0, z, 0.165); for (const s of [-1, 1]) { for (const z of [-0.47, -0.16, 0.16, 0.47]) scale(s * 0.275, z, 0.16); for (const z of [-0.3, 0, 0.3]) scale(s * 0.46, z, 0.135); }
  for (const s of [-1, 1]) for (const z of [-1, 1]) { B.use(STONE).sweep([v3(s * 0.42, 0.34, z * 0.55), v3(s * 0.63, 0.31, z * 0.74), v3(s * 0.67, 0.2, z * 0.84)], [0.15, 0.135, 0.12], 11, { sub: 3 }); for (const k of [-1, 0, 1]) B.use(PALE).sweep([v3(s * (0.67 + k * 0.012) + k * 0.062, 0.215, z * 0.88 + 0.03), v3(s * 0.68 + k * 0.075, 0.2, z * 0.88 + 0.09), v3(s * 0.68 + k * 0.078, 0.175, z * 0.88 + 0.125)], [0.042, 0.035, 0.008], 7, { sub: 2 }); }
  B.use(STONE).sweep([v3(0, 0.3, -0.86), v3(0.06, 0.26, -1.02), v3(0.2, 0.25, -1.06), v3(0.27, 0.32, -0.98)], [0.09, 0.065, 0.045, 0.014], 9, { sub: 3 });
}
function tortoiseHead(B) {                            // looking up: horns, a beard, two teeth, and the ribs of its neck
  B.use(STONE).sweep([v3(0, -0.06, -0.22), v3(0, 0.05, 0.02), v3(0, 0.24, 0.16), v3(0, 0.42, 0.24)], [0.2, 0.185, 0.155, 0.15], 14, { sub: 4 }); for (let i = 0; i < 5; i++) { const u = i / 4, p = v3(0, lerp(0.04, 0.34, u), lerp(0.13, 0.335, u)); B.use('#959688').sweep([v3(-0.13, p.y + 0.03, p.z - 0.1), v3(0, p.y - 0.02, p.z + 0.02), v3(0.13, p.y + 0.03, p.z - 0.1)], [0.012, 0.022, 0.012], 6, { sub: 3 }); }
  B.use(STONE).ball(0, 0.5, 0.28, 0.19, { sy: 0.88, sz: 1.12, seg: 16 }).ball(0, 0.455, 0.47, 0.128, { sy: 0.72, sz: 1.1, seg: 14 }).use('#6a6a60').sweep([v3(-0.13, 0.425, 0.42), v3(-0.07, 0.4, 0.55), v3(0.07, 0.4, 0.55), v3(0.13, 0.425, 0.42)], [0.012, 0.017, 0.017, 0.012], 6, { sub: 3 }).use('#efe9d8'); for (const s of [-1, 1]) { B.use('#efe9d8').at(s * 0.075, 0.41, 0.55, 0, () => B.lathe([[0.016, 0], [0.004, 0.05]], 6), 1, Math.PI);
    B.use(PALE).ball(s * 0.05, 0.505, 0.575, 0.03, { seg: 8 }).use('#f4eedd').ball(s * 0.115, 0.565, 0.4, 0.05, { seg: 12 }).use('#2b2a2c').ball(s * 0.128, 0.572, 0.44, 0.022, { seg: 8 }).use(PALE).sweep([v3(s * 0.05, 0.62, 0.45), v3(s * 0.13, 0.65, 0.38), v3(s * 0.2, 0.6, 0.27)], [0.02, 0.036, 0.012], 7, { sub: 3 }).use(DARK).sweep([v3(s * 0.09, 0.62, 0.26), v3(s * 0.13, 0.73, 0.14), v3(s * 0.12, 0.79, 0.0), v3(s * 0.15, 0.86, -0.1)], [0.036, 0.03, 0.022, 0.006], 8, { sub: 3 }).use(STONE).sweep([v3(s * 0.17, 0.53, 0.2), v3(s * 0.27, 0.57, 0.12), v3(s * 0.33, 0.54, 0.02)], [0.045, 0.05, 0.01], 8, { sub: 3, wide: 0.5 }); }
  for (const x of [-0.06, 0, 0.06]) B.use(PALE).sweep([v3(x, 0.385, 0.5), v3(x * 1.3, 0.28, 0.52), v3(x * 1.7, 0.2, 0.46)], [0.022, 0.02, 0.004], 6, { sub: 3 });
}
// ---- the tablet: two dragons asleep round its top, and a face to be written on, front and back ----
const SW = 1.02, SH = 2.12, SD = 0.25, Y0 = 0.72;
function tablet(B) {
  B.use('#a19d8e').box(0, Y0 - 0.14, 0, 1.2, 0.2, 0.44).use(PALE); for (const z of [-1, 1]) for (let i = 0; i < 9; i++) B.at((i - 4) * 0.128, Y0 - 0.05, z * 0.225, 0, () => B.sweep([v3(-0.055, -0.07, 0), v3(-0.045, 0.02, 0), v3(0, 0.05, 0), v3(0.045, 0.02, 0), v3(0.055, -0.07, 0)], [0.012, 0.015, 0.015, 0.015, 0.012], 5, { sub: 2 }));
  B.use('#b1ad9f').at(0, Y0 + 0.05, 0, 0, () => plate(B, [v3(-SW / 2, 0), v3(SW / 2, 0), v3(SW / 2, SH / 2), v3(SW / 2, SH), v3(-SW / 2, SH), v3(-SW / 2, SH / 2)], SD));
  const hy = Y0 + 0.035 + SH, W = 0.6, H = 0.84, top = [v3(-W, -0.03), v3(W, -0.03)]; for (let i = 0; i <= 14; i++) { const q = (i / 14) * Math.PI; top.push(v3(Math.cos(q) * W, 0.26 + Math.sin(q) * (H - 0.26))); }
  B.at(0, hy, 0, 0, () => { B.use('#a5a192'); plate(B, top, SD + 0.06, 0.04); for (const f of [0, Math.PI]) B.at(0, 0, 0, f, () => { const z = SD / 2 + 0.035; for (const s of [-1, 1]) { // a dragon: down the shoulder, round, and its head by the pearl
        B.use(PALE).sweep([v3(s * 0.17, 0.06, z), v3(s * 0.34, 0.03, z + 0.02), v3(s * 0.52, 0.12, z), v3(s * 0.53, 0.34, z), v3(s * 0.4, 0.57, z), v3(s * 0.2, 0.7, z), v3(s * 0.12, 0.62, z + 0.03)], [0.012, 0.045, 0.062, 0.07, 0.066, 0.055, 0.05], 10, { sub: 5 }); for (let i = 0; i < 9; i++) { const q = 0.15 + i * 0.24, x = Math.cos(q) * 0.565, y = 0.24 + Math.sin(q) * 0.53; if (x < 0.14) break; B.use('#b8b3a4').tri(v3(s * x - 0.03, y - 0.03, z + 0.02), v3(s * x + 0.03, y + 0.02, z + 0.02), v3(s * (x + 0.045), y + 0.075, z)).tri(v3(s * x + 0.03, y + 0.02, z + 0.02), v3(s * x - 0.03, y - 0.03, z + 0.02), v3(s * (x + 0.045), y + 0.075, z)); }
        B.use(PALE).ball(s * 0.125, 0.6, z + 0.045, 0.062, { sy: 0.85, sz: 1.0, seg: 10 }).ball(s * 0.07, 0.575, z + 0.06, 0.04, { sy: 0.7, seg: 8 }).use('#3a3936').ball(s * 0.115, 0.625, z + 0.098, 0.013, { seg: 6 }).use(PALE).sweep([v3(s * 0.15, 0.645, z + 0.05), v3(s * 0.21, 0.69, z + 0.05), v3(s * 0.27, 0.69, z + 0.03)], [0.016, 0.014, 0.004], 6, { sub: 3 }).sweep([v3(s * 0.05, 0.56, z + 0.07), v3(s * 0.1, 0.5, z + 0.05), v3(s * 0.19, 0.49, z + 0.04), v3(s * 0.23, 0.53, z + 0.03)], [0.008, 0.01, 0.008, 0.003], 5, { sub: 3 }); for (const [cx, cy, k] of [[0.42, 0.24, 0.05], [0.33, 0.43, 0.042]]) B.use('#b8b3a4').sweep([v3(s * (cx - k), cy, z + 0.03), v3(s * cx, cy + k, z + 0.04), v3(s * (cx + k), cy, z + 0.04), v3(s * cx, cy - k * 0.7, z + 0.04), v3(s * (cx - k * 0.3), cy + k * 0.1, z + 0.04)], [0.006, 0.014, 0.014, 0.012, 0.006], 6, { sub: 3 }); }
      B.use('#d9a94a').ball(0, 0.665, z + 0.05, 0.05, { seg: 12 }); }); });
  // the two written faces, and the small one with the season's name
  for (const f of [0, Math.PI]) B.at(0, 0, 0, f, () => { const put = (x, y, z, w, h, [u0, w0, u1, w1]) => { const n = v3(0, 0, 1), i = B.vert(v3(x - w / 2, y, z), n, u0 / FW, 1 - w1 / FH, [1, 1, 1], 17); B.vert(v3(x + w / 2, y, z), n, u1 / FW, 1 - w1 / FH, [1, 1, 1], 17); B.vert(v3(x + w / 2, y + h, z), n, u1 / FW, 1 - w0 / FH, [1, 1, 1], 17); B.vert(v3(x - w / 2, y + h, z), n, u0 / FW, 1 - w0 / FH, [1, 1, 1], 17); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }; put(0, Y0 + 0.13, SD / 2 + 0.006, 0.86, 1.96, [0, TOP, FW, FH]); put(0, hy + 0.1, SD / 2 + 0.05, 0.3, 0.37, [0, 0, 170, 210]); });
}
// Red with pale words, the way a reader stamps what he loves; a lost word is an empty square.
function seal(x, ch, cx, cy, k, how, a = 1) {
  x.save(); x.translate(cx, cy); if (how === 'none') { x.lineWidth = 3.5; x.strokeStyle = '#dcd8cb'; x.strokeRect(-k * 0.4 + 2.5, -k * 0.4 + 2.5, k * 0.8, k * 0.8); x.strokeStyle = '#77746a'; x.strokeRect(-k * 0.4, -k * 0.4, k * 0.8, k * 0.8); x.lineWidth = 1.6; x.globalAlpha = 0.5; x.beginPath(); for (let i = 0; i < 5; i++) { x.moveTo(-k * 0.3 + i * k * 0.12, k * (0.28 - 0.1 * (i % 2))); x.lineTo(-k * 0.16 + i * k * 0.12, -k * (0.2 + 0.08 * (i % 3))); } x.stroke(); x.restore(); return; }
  x.rotate((((cy * 7.3) % 5) - 2.5) * 0.012); x.scale(a, a); const gold = how === 'gold'; if (gold) { const g = x.createLinearGradient(-k / 2, -k / 2, k / 2, k / 2); g.addColorStop(0, '#f7d57c'); g.addColorStop(0.5, '#e2a93c'); g.addColorStop(1, '#c78a24'); x.fillStyle = g; } else x.fillStyle = '#c5301f'; x.beginPath(); x.roundRect ? x.roundRect(-k / 2, -k / 2, k, k, k * 0.13) : x.rect(-k / 2, -k / 2, k, k); x.fill(); x.lineWidth = k * 0.035; x.strokeStyle = gold ? '#8a3d14' : '#f6e6cf'; x.strokeRect(-k * 0.42, -k * 0.42, k * 0.84, k * 0.84); x.fillStyle = gold ? '#8a2414' : '#fbf1de'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${k * 0.8}px ${FONTS.brush}`; x.fillText(ch, 0, k * 0.04); x.restore();
}

export function createVerse(G) {
  const { land, scene, sound, captions, walk } = G, me = walk.me, rng = mulberry32(61), spark = glow('#ffb36a', 0.9, 0); scene.add(spark); let flash = 0; const q = v3();
  const S = POEM.map((P, i) => {
    const { ctx: x, tex } = canvasTex(FW, FH), T = { i, on: Array(7).fill(0), n: 0, wait: 0, told: false, full: false, at: [], nod: 0, heads: [] }; tex.anisotropy = 8;
    const spots = Array.from({ length: 130 }, () => [rng() * FW, rng() * FH, 4 + rng() * 46, rng()]);
    T.draw = () => {
      x.fillStyle = '#b6b2a4'; x.fillRect(0, 0, FW, FH); for (const [a, b, r, k] of spots) { x.globalAlpha = 0.05 + 0.06 * k; x.fillStyle = k < 0.5 ? '#8f8c80' : '#d6d2c5'; x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); } x.globalAlpha = 1;
      x.fillStyle = '#8c2a1c'; x.fillRect(0, 0, 170, 210); x.strokeStyle = '#e2b45a'; x.lineWidth = 6; x.strokeRect(9, 9, 152, 192); x.fillStyle = '#f2cf7c'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `142px ${FONTS.brush}`; x.fillText(HAN[i], 85, 110);
      for (const [o, c] of [[2, '#dedacd'], [0, '#7f7c71']]) { x.strokeStyle = c; x.lineWidth = 3; x.strokeRect(12 + o, TOP + 12 + o, FW - 24, FH - TOP - 24); x.strokeRect(62 + o, TOP + 20 + o, FW - 124, FH - TOP - 40); x.lineWidth = 3.2; for (const s of [0, 1]) { x.beginPath(); const X = (u) => (s ? FW - u : u) + o; for (let y = TOP + 22; y < FH - 60; y += 54) { const k = ((y - TOP) / 54) % 2 < 1 ? 1 : -1; x.moveTo(X(37), y + o); x.bezierCurveTo(X(37 + 16 * k), y + 18 + o, X(37 + 16 * k), y + 36 + o, X(37), y + 54 + o); x.moveTo(X(37 + 9 * k), y + 18 + o); x.bezierCurveTo(X(37 - 2 * k), y + 10 + o, X(37 - 15 * k), y + 20 + o, X(37 - 9 * k), y + 30 + o); x.bezierCurveTo(X(37 - 4 * k), y + 35 + o, X(37 + 1 * k), y + 28 + o, X(37 - 5 * k), y + 24 + o); } x.stroke(); } }
      [...P.line].forEach((ch, k) => seal(x, ch, FW / 2, TOP + 78 + k * 105, T.on[k] ? 92 : 88, T.on[k] ? (T.full ? 'gold' : 'red') : 'none')); tex.needsUpdate = true;
    };
    T.draw(); const mat = built('if (vP > 16.5) { vec3 w = texture(uTab, vUv).rgb; float red = smoothstep(0.17, 0.36, w.r - w.b); col = w * (0.94 + 0.1 * q.r); own = max(wet(vW), red * 0.97); glow = w * 0.12 * red; line = 0.0; dens = mix(0.35, 0.8, red); }', { uniforms: { uTab: { value: tex } }, fhead: 'uniform sampler2D uTab;' });
    for (const side of [-1, 1]) {
      const [s, d] = PLACES[`stone${i}${side < 0 ? 'l' : 'r'}`], g = new THREE.Group(), p = onBank(s, d, side), B = new Build(), Hd = new Build(); B.fine = 1.2; const lo = Math.min(...[-1, 1].map((k) => bankY(s, d + k * 0.9, side))); tortoise(B); tablet(B); if (i < 2) for (let k = 0; k < 4; k++) { const a = rng() * TAU; B.at(Math.cos(a) * 1.25, -0.12, Math.sin(a) * 1.55, a, () => peony(B, 0.16, ['#f7b8c8', '#fff4f0'][k % 2], '#d8506a', rng), 1, 0.3); }
      g.position.set(p.x, Math.max(lo + 0.12, p.y - 0.05), p.z); g.rotation.y = (side > 0 ? -Math.PI / 2 : Math.PI / 2) - heading(s) + side * 0.5; const o = new THREE.Mesh(B.geo(), mat); o.name = 'tablet'; tortoiseHead(Hd); const h = new THREE.Mesh(Hd.geo(), mat); h.name = 'tablet'; h.position.set(0, 0.4, 0.84); g.add(o, h); T.heads.push(h); (side > 0 ? land.near : land.far).add(g); land.bins.push([g, s - 6, s + 6]); g.updateMatrixWorld(true);
      land.walls.push([p.x, p.z, 0.85, 1.4, g.rotation.y]); T.at.push(g);
    }
    T.s = (PLACES[`stone${i}l`][0] + PLACES[`stone${i}r`][0]) / 2; return T;
  });
  for (const w of [400, 2400, 7000, 16000]) setTimeout(() => document.fonts?.load(`90px ${FONTS.brush}`, ALL).then((f) => f.length && S.forEach((T) => T.draw())), w);

  const V = { stones: S, on: false };
  const got = (i) => POEM[i].ids.map((id) => G.finds.list.find((f) => f.id === id)?.found);
  V.has = (i) => got(i).filter(Boolean).length; V.reset = () => S.forEach((T) => { Object.assign(T, { on: Array(7).fill(0), n: 0, wait: 0, told: false, full: false }); T.draw(); });
  // Something was noticed: its word is yours from now on. The seventh word finishes the line.
  V.found = (f) => { const w = WORDS[f.id], n = V.has(w.i), all = n === 7; G.ui.verse(w.i, f.id, all); if (all) { V.done = w.i; V.wait = 4.2; } return all; };
  V.update = (dt) => {
    if (!V.on) return; if (V.wait > 0 && (V.wait -= dt) <= 0) { sound.line(); G.gust = 1; captions.center(say(VERSE[V.done]), 5.4, { key: 'verse' }); }
    flash = Math.max(0, flash - dt * 2.4); spark.material.opacity = flash * 0.8; spark.scale.setScalar(0.5 + 0.8 * (1 - flash));
    S.forEach((T) => {
      const near = Math.abs(me.s - T.s) < 15; T.nod = damp(T.nod, 0, 2.2, dt); for (const h of T.heads) h.rotation.x = 0.32 * Math.sin(T.nod * 5) * Math.min(1, T.nod); if (!near || G.phoneUp) return;
      const g = T.at[me.x < mid(me.s) ? 0 : 1], have = got(T.i); if ((T.wait -= dt) > 0) return;
      const k = have.findIndex((h, j) => h && !T.on[j]); if (k >= 0) { T.on[k] = 1; T.nod = 1; T.wait = 0.26; if (have.filter(Boolean).length === 7 && T.on.every(Boolean)) { T.full = true; T.wait = 0.5; } T.draw(); q.set(0, Y0 + 0.13 + 1.96 * (1 - (78 + k * 105) / (FH - TOP)), 0.3); g.localToWorld(q); spark.position.copy(q); flash = 1; sound.stamp(q, 0.8); if (T.full) sound.gild(q); return; }
      if (!T.told && !captions.busy && T.s - me.s < 9) { T.told = true; const miss = 7 - have.filter(Boolean).length; captions.near(() => g.getWorldPosition(q).setY(g.position.y + 2.2), say(miss ? LINES.missing : LINES.whole, { n: miss }), 4.6, { key: 'verse' }); }
    });
  };
  void clamp; void smooth; return V;
}
