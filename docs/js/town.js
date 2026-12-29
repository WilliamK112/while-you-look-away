// What people have built along the river: white-walled houses, three bridges that are also doors
// between the ages, a pavilion, a pagoda, boats, and in the middle of it all, a city.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { painter } from './paint.js';
import { mid, half, heading, bankY, onBank, pathD } from './land.js';
import { Build, v3, UP } from './shape.js';
import { canvasTex } from './brush.js';
import { lerp, mulberry32, smooth, clamp, FONTS } from './util.js';

const TAU = Math.PI * 2;
// What a face is made of.
export const PART = { plain: 0, roof: 1, window: 2, stone: 3, lamp: 4, cloth: 5, screen: 6, train: 7, robe: 8, umbrella: 9, fur: 10, sign: 11, gilt: 12 };

export const built = (extra = '', { vhead = '', fhead = '', vert = '', uniforms = {}, ...more } = {}) => painter({
  side: THREE.DoubleSide, ...more, vhead: 'attribute float sway; varying float vP;' + vhead, fhead: 'varying float vP; uniform float uLampOn; uniform sampler2D uSign;' + fhead, vert: 'vP = sway;' + vert, uniforms: { uLampOn: LAMP, uSign: SIGN, ...uniforms },
  frag: `
  float g = ageAt(vW.z), dusk = clamp(smoothstep(1.6, 2.2, g) + 0.12, 0.0, 1.0); vec4 q = nz(vUv * 0.13 + vW.xz * 0.02);
  float snow = smoothstep(2.4, 2.9, g);
  if (vP < 0.5) { col *= 0.9 + 0.16 * q.r; col = mix(col, col * vec3(0.72, 0.74, 0.76), smoothstep(0.6, 0.85, q.a) * 0.5); }                    // plaster and wood, stained by rain
  else if (vP < 1.5) { float t = abs(fract(vUv.x * 3.4) - 0.5); line = smoothstep(0.36, 0.48, t) * 0.55; col *= 0.85 + 0.3 * q.g; float s = snow * smoothstep(0.2, 0.55, N.y + (q.r - 0.5) * 0.4); col = mix(col, vec3(0.95, 0.97, 1.0), s); line *= 1.0 - s; }
  else if (vP < 2.5) { col = mix(vec3(0.2, 0.17, 0.18), vec3(1.0, 0.66, 0.28), dusk); glow = vec3(1.0, 0.5, 0.14) * dusk * 0.55; lit = 1.0 - dusk; vec2 w = abs(fract(vUv * vec2(2.0, 2.0)) - 0.5); line = smoothstep(0.42, 0.47, max(w.x, w.y)) * 0.7; }
  else if (vP < 3.5) { vec2 b = vec2(vUv.x * 1.1 + step(0.5, fract(vUv.y * 1.05)) * 0.5, vUv.y * 2.1); vec2 w = abs(fract(b) - 0.5); line = smoothstep(0.43, 0.49, max(w.x * 0.98, w.y)) * 0.45 * smoothstep(90.0, 20.0, length(vW - uEye)); col *= 0.8 + 0.4 * nz(floor(b) * 0.17).r; col = mix(col, vec3(0.42, 0.58, 0.36), smoothstep(0.62, 0.8, q.g) * 0.4 * (1.0 - snow)); col = mix(col, vec3(0.95, 0.97, 1.0), snow * smoothstep(0.5, 0.8, N.y)); }
  else if (vP < 4.5) { glow = vC * uLampOn * (0.35 + 0.9 * dusk); lit = 1.0 - dusk * 0.8; float r = abs(fract(vUv.x * 8.0) - 0.5); line = smoothstep(0.42, 0.5, r) * 0.4; }
  else if (vP < 5.5) { col *= 0.88 + 0.2 * q.a; }
  else if (vP > 10.5) { col = mix(vC * (0.9 + 0.16 * q.a), vP > 11.5 ? vec3(0.98, 0.9, 0.7) : vec3(0.13, 0.08, 0.07), texture(uSign, vUv).r * 0.92); }                        // words written with a brush
  else if (vP > 9.5) { col *= 0.85 + 0.3 * q.a; line = smoothstep(0.66, 0.84, nz(vUv * vec2(3.0, 1.2)).b) * 0.35; }
  else if (vP > 8.5) {                                                              // oiled paper on bamboo ribs, lit from behind
    float r = abs(fract(vUv.x * 24.0) - 0.5), v = vUv.y; line = smoothstep(0.4, 0.5, r) * 0.42;
    col = mix(vC, vec3(0.97, 0.9, 0.76), smoothstep(0.02, 0.0, abs(v - 0.42) - 0.035) * 0.9); col = mix(col, vC * 0.55, smoothstep(0.93, 0.97, v)); col = mix(col, vC * 0.7, smoothstep(0.05, 0.0, v));
    glow = vC * 0.2 * smoothstep(-0.2, 0.8, dot(-V, uSunDir)); lit = 0.7; }
  else if (vP > 7.5) {                                                              // cloth that falls in folds
    float f = abs(fract(vUv.x * 8.0 + 0.6 * sin(vUv.y * 3.0) + q.r * 0.8) - 0.5); line = smoothstep(0.42, 0.5, f) * 0.5 * smoothstep(1.0, 0.35, vUv.y);
    col = mix(col, mix(col, vec3(0.95, 0.95, 0.93), 0.62), smoothstep(0.5, 0.0, vUv.y)); col *= 0.92 + 0.14 * q.a; }
  else if (vP < 6.5) { vec2 k = floor(vUv * vec2(3.0, 5.0)); float h = fract(sin(dot(k + floor(uTime * 0.7), vec2(12.9, 78.2))) * 43758.5); col = mix(vec3(0.2, 0.75, 1.0), vec3(1.0, 0.25, 0.6), h) * (0.6 + 0.6 * h); lit = 0.0; own = 1.0; }
  ${extra}`,
});
export const LAMP = { value: 1 };
// What is written along the river: couplets beside the doors, shop flags, the name over the gate.
const DOORS = [['慢走风随袖', '回头月满川', '且行且看'], ['灯下人等你', '门前水自流', '早些回家'], ['一年花几日', '一日看几回', '莫负春光'], ['山高云作伴', '夜静雪敲门', '岁岁平安']], FLAGS = ['吃茶去', '桂花糕', '修钟表', '老酒馆'], GATE = '慢慢走';
const SIGN = { value: null };
function writeSigns() {
  const { ctx, tex } = canvasTex(1024, 512, { mips: true }), all = [...DOORS.flat(), ...FLAGS, GATE].join('');
  const draw = () => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 1024, 512); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const down = (t, x, y, w, h, px) => { ctx.font = `${px}px ${FONTS.brush}`; [...t].forEach((ch, i) => ctx.fillText(ch, x + w / 2, y + ((i + 0.5) / t.length) * h)); }, along = (t, x, y, w, h, px) => { ctx.font = `${px}px ${FONTS.brush}`; [...t].forEach((ch, i) => ctx.fillText(ch, x + ((i + 0.5) / t.length) * w, y + h / 2)); };
    DOORS.forEach(([r, l, top], i) => { down(r, i * 96, 6, 48, 324, 52); down(l, i * 96 + 48, 6, 48, 324, 52); along(top, 0, 336 + i * 44, 336, 44, 42); });
    FLAGS.forEach((t, i) => down(t, 480 + i * 100, 10, 100, 330, 92)); along(GATE, 480, 380, 400, 100, 88); tex.needsUpdate = true;
  };
  draw(); for (const s of [300, 2000, 6000, 15000]) setTimeout(() => document.fonts?.load(`52px ${FONTS.brush}`, all).then((f) => f.length && draw()), s);
  tex.anisotropy = 8; SIGN.value = tex;
}
// A piece of that sheet, x0..x1 and y0..y1 in its pixels, on a rectangle facing z.
function sign(B, x, y, z, w, h, [x0, y0, x1, y1]) { const n = v3(0, 0, 1), i = B.vert(v3(x - w / 2, y, z), n, x0 / 1024, 1 - y1 / 512); B.vert(v3(x + w / 2, y, z), n, x1 / 1024, 1 - y1 / 512); B.vert(v3(x + w / 2, y + h, z), n, x1 / 1024, 1 - y0 / 512); B.vert(v3(x - w / 2, y + h, z), n, x0 / 1024, 1 - y0 / 512); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return B; }

const WALL = '#f6f1e4', TILE = '#3a4049', WOOD = '#6b4630', RED = '#c93a28', STONE = '#b9b3a4';

// A house with stepped gable walls, the way they build them in Huizhou.
function house(B, w, h, d, { floors = 1, wing = false, words = 0 } = {}) {
  const rise = d * 0.3, e = 0.35;
  B.use(WALL).box(0, -0.6, 0, w, h + 0.6, d);
  B.use(STONE, PART.stone).box(0, -0.6, 0, w + 0.1, 0.95, d + 0.1);
  B.use(TILE, PART.roof).quad(v3(-w / 2, h - 0.12, d / 2 + e), v3(w / 2, h - 0.12, d / 2 + e), v3(w / 2, h + rise, 0), v3(-w / 2, h + rise, 0), w, 1);
  B.quad(v3(w / 2, h - 0.12, -d / 2 - e), v3(-w / 2, h - 0.12, -d / 2 - e), v3(-w / 2, h + rise, 0), v3(w / 2, h + rise, 0), w, 1);
  B.use(TILE).box(0, h + rise - 0.05, 0, w + 0.1, 0.16, 0.22);
  for (const sx of [-1, 1]) {
    const steps = [[d + 0.5, 0.42], [d * 0.66, rise * 0.62 + 0.32], [d * 0.3, rise + 0.5]];
    for (const [len, top] of steps) { B.use(WALL).box((sx * w) / 2, h - 0.3, 0, 0.26, top + 0.3, len); B.use(TILE).box((sx * w) / 2, h + top, 0, 0.5, 0.13, len + 0.34); }
  }
  for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor(w / 1.9); i++) {
    const x = -w / 2 + 1.0 + i * 1.9 + 0.1, door = f === 0 && i === Math.floor(w / 3.8);
    if (door) B.use(WOOD).box(x, -0.1, d / 2 + 0.02, 1.0, 2.1, 0.08).use(TILE).box(x, 2.2, d / 2 + 0.1, 1.5, 0.1, 0.4);
    else B.use('#caa36a', PART.window).quad(v3(x - 0.42, f * 2.7 + 1.0, d / 2 + 0.05), v3(x + 0.42, f * 2.7 + 1.0, d / 2 + 0.05), v3(x + 0.42, f * 2.7 + 1.85, d / 2 + 0.05), v3(x - 0.42, f * 2.7 + 1.85, d / 2 + 0.05));
  }
  // small high windows at the back and in the gables, each under a brow of tiles
  const win = (x, y, z, ry, k = 1) => B.at(x, y, z, ry, () => B.use('#caa36a', PART.window).quad(v3(-0.36 * k, 0, 0.02), v3(0.36 * k, 0, 0.02), v3(0.36 * k, 0.72 * k, 0.02), v3(-0.36 * k, 0.72 * k, 0.02)).use(TILE).box(0, 0.8 * k, 0.1, 1.06 * k, 0.07, 0.26).box(0, -0.07, 0.05, 0.86 * k, 0.05, 0.12));
  for (let f = 0; f < floors; f++) { for (let i = 0; i < Math.floor(w / 2.6); i++) win(-w / 2 + 1.35 + i * 2.6, f * 2.7 + 1.35, -d / 2, Math.PI, f ? 1 : 0.8); for (const sx of [-1, 1]) for (const z of f ? [0] : [-d * 0.24, d * 0.24]) win(sx * (w / 2 + 0.13), f * 2.7 + 1.3, z, (sx * Math.PI) / 2, f ? 1.1 : 0.85); }
  // the door: red couplets for the new year, a lantern on either side, two pots of green
  { const i = Math.floor(w / 3.8), x = -w / 2 + 1.1 + i * 1.9, z = d / 2 + 0.07; for (const s of [-1, 1]) { sign(B.use(RED, PART.sign), x + s * 0.72, 0.5, z, 0.23, 1.5, [words * 96 + (s < 0 ? 48 : 0), 2, words * 96 + (s < 0 ? 96 : 48), 334]); lantern(B, x + s * 1.12, 2.16, d / 2 + 0.42, 0.62); B.use('#8a5a3c').at(x + s * 1.18, -0.08, d / 2 + 0.42, 0, () => B.lathe([[0.15, 0], [0.22, 0.3], [0.19, 0.31]], 10)).use(s > 0 ? '#5f8f4e' : '#c2557a').ball(x + s * 1.18, 0.44, d / 2 + 0.42, 0.26, { sy: 0.85, seg: 8 }); } sign(B.use(RED, PART.sign), x, 2.02, z, 1.24, 0.17, [0, 336 + words * 44, 336, 380 + words * 44]); }
  if (wing) B.at(w * 0.72, 0, d * 0.12, 0, () => house(B, w * 0.55, h * 0.72, d * 0.75));
}
// A roof with turned-up corners over a ring of posts. n sides.
function pavilion(B, r, h, n = 6, tiers = 1) {
  B.use(STONE, PART.stone).lathe([[r * 1.35, -1.2], [r * 1.3, 0.1], [r * 1.25, 0.12], [0.01, 0.12]], n);
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU; B.use(RED).tube(v3(Math.cos(a) * r * 0.86, 0.1, Math.sin(a) * r * 0.86), v3(Math.cos(a) * r * 0.86, h, Math.sin(a) * r * 0.86), 0.09, 0.08, 7); }
  for (let t = 0; t < tiers; t++) roof(B, r * (1.42 - t * 0.5), h + t * 0.95, 1.25 - t * 0.1, n);
  B.use(RED).ball(0, h + tiers * 0.95 + 0.42, 0, 0.15).tube(v3(0, h + tiers * 0.95 + 0.5, 0), v3(0, h + tiers * 0.95 + 0.95, 0), 0.05, 0.01);
}
function roof(B, r, y, rise, n) {
  B.use(TILE, PART.roof);
  const N = 7, ring = (u, k) => { const a = (k / n) * TAU, rr = r * (1 - u) + 0.04, lift = Math.pow(1 - u, 5) * 0.42; return v3(Math.cos(a) * rr, y + rise * Math.pow(u, 1.55) + lift, Math.sin(a) * rr); };
  for (let k = 0; k < n; k++) for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, M = 4;
    for (let j = 0; j < M; j++) {                     // eaves sag between the corners
      const P = (u, q) => { const p = ring(u, k).lerp(ring(u, k + 1), q); p.y -= Math.pow(1 - u, 5) * 0.42 * Math.sin(Math.PI * q) * 0.95; return p; };
      B.quad(P(u0, (j + 1) / M), P(u0, j / M), P(u1, j / M), P(u1, (j + 1) / M), 0.5, 0.4);
    }
  }
}
function pagoda(B, tiers = 7) {
  let y = 0, r = 3.3;
  B.use(STONE, PART.stone).lathe([[r * 1.5, -4], [r * 1.4, 0], [0.01, 0]], 8);
  for (let t = 0; t < tiers; t++) { const h = 2.9 - t * 0.2; B.use(t % 2 ? '#efe4cf' : WALL).lathe([[r, y], [r * 0.97, y + h]], 8); for (let k = 0; k < 8; k++) { const a = ((k + 0.5) / 8) * TAU, q = r * 0.945; B.at(Math.cos(a) * q, y, Math.sin(a) * q, Math.PI / 2 - a, () => B.use('#caa36a', PART.window).quad(v3(-0.42, 0.7, 0.03), v3(0.42, 0.7, 0.03), v3(0.42, 2.0, 0.03), v3(-0.42, 2.0, 0.03))); } y += h; roof(B, r * 1.45, y - 0.25, 1.15, 8); y += 0.42; r *= 0.88; }
  B.use('#c9a24b').tube(v3(0, y, 0), v3(0, y + 3.2, 0), 0.22, 0.03, 8); for (let i = 0; i < 4; i++) B.ball(0, y + 0.6 + i * 0.55, 0, 0.36 - i * 0.06, { sy: 0.35 });
}
// First bridge: half a circle of stone; the river draws the other half.
const moonTop = (R, x) => (R + 1.25) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x) / 15.5, 1.9)), 0.72) + 0.75;
function moonBridge(R, depth = 4.6) {
  const B = new Build().use(STONE, PART.stone), n = 44, out = 15.5, top = (x) => moonTop(R, x);
  for (const sz of [1, -1]) {
    const z = (sz * depth) / 2, P = (x, y) => v3(x, y, z);
    for (let i = 0; i < n; i++) {
      const a0 = Math.PI * (i / n), a1 = Math.PI * ((i + 1) / n), x0 = Math.cos(a0) * R, x1 = Math.cos(a1) * R, y0 = Math.sin(a0) * R, y1 = Math.sin(a1) * R;
      const q = [P(x1, y1 - 0.02), P(x0, y0 - 0.02), P(x0, top(x0)), P(x1, top(x1))]; if (sz < 0) q.reverse();
      B.wall(...q, 0.62);
      // the ring of cut stones round the arch
      const r2 = R + 0.62, k = [v3(x1, y1, z + sz * 0.07), v3(x0, y0, z + sz * 0.07), v3(Math.cos(a0) * r2, Math.sin(a0) * r2, z + sz * 0.07), v3(Math.cos(a1) * r2, Math.sin(a1) * r2, z + sz * 0.07)]; if (sz < 0) k.reverse();
      B.use('#d2ccbc').quad(...k, 0.9, 0.47).use(STONE, PART.stone);
    }
    for (const sx of [-1, 1]) for (let i = 0; i < 8; i++) { const x0 = sx * lerp(R, out + 5, i / 8), x1 = sx * lerp(R, out + 5, (i + 1) / 8), q = [P(x0, -1.5), P(x1, -1.5), P(x1, top(x1)), P(x0, top(x0))]; if (sx * sz < 0) q.reverse(); B.wall(...q, 0.62); }
  }
  for (let i = 0; i < n; i++) { const a0 = Math.PI * (i / n), a1 = Math.PI * ((i + 1) / n), z = depth / 2; B.quad(v3(Math.cos(a0) * R, Math.sin(a0) * R, z), v3(Math.cos(a0) * R, Math.sin(a0) * R, -z), v3(Math.cos(a1) * R, Math.sin(a1) * R, -z), v3(Math.cos(a1) * R, Math.sin(a1) * R, z), 4, 0.5); }
  const m = 56, X = (i) => lerp(-out - 5, out + 5, i / m);
  for (let i = 0; i < m; i++) { const x0 = X(i), x1 = X(i + 1), z = depth / 2; B.quad(v3(x0, top(x0), z), v3(x1, top(x1), z), v3(x1, top(x1), -z), v3(x0, top(x0), -z), 1, 3); for (const sz of [-1, 1]) { B.use('#cfc8b8').box((x0 + x1) / 2, (top(x0) + top(x1)) / 2 + 0.42, sz * (z - 0.12), Math.abs(x1 - x0) * 1.04, 0.42, 0.14); if (i % 2 === 0) B.box(x0, top(x0) - 0.1, sz * (z - 0.12), 0.26, 1.25, 0.26).ball(x0, top(x0) + 1.26, sz * (z - 0.12), 0.17); B.use(STONE, PART.stone); } }
  return B.geo();
}
// Second bridge: the railway, on tall arches, straight from one bank to the other.
function viaduct(span = 200, H = 10.5) {
  const B = new Build().use('#a9a8a2', PART.stone), bay = 13.2, n = Math.round(span / bay), z = 2.1;
  for (let i = -n / 2; i < n / 2; i++) {
    const cx = (i + 0.5) * bay, r = bay / 2 - 1.15, base = H - 1.7 - r;
    for (const sz of [1, -1]) for (let k = 0; k < 14; k++) { const a0 = Math.PI * (k / 14), a1 = Math.PI * ((k + 1) / 14), x0 = cx + Math.cos(a0) * r, x1 = cx + Math.cos(a1) * r, q = [v3(x1, base + Math.sin(a1) * r, sz * z), v3(x0, base + Math.sin(a0) * r, sz * z), v3(x0, H - 0.6, sz * z), v3(x1, H - 0.6, sz * z)]; if (sz < 0) q.reverse(); B.quad(...q, 0.8, 1.5); }
    for (let k = 0; k < 14; k++) { const a0 = Math.PI * (k / 14), a1 = Math.PI * ((k + 1) / 14), P = (a, zz) => v3(cx + Math.cos(a) * r, base + Math.sin(a) * r, zz); B.quad(P(a0, z), P(a0, -z), P(a1, -z), P(a1, z), 3, 0.8); }
    B.box(cx + bay / 2, -3, 0, 2.3, base + 3.02, z * 2);
  }
  B.use('#8f8f8b').box(0, H - 0.6, 0, span, 0.62, z * 2 + 0.7); for (const sz of [-1, 1]) B.box(0, H + 0.02, sz * (z + 0.22), span, 0.5, 0.14);
  return B.geo();
}
function train(cars = 7) {
  const B = new Build(), L = 11.4;
  for (let i = 0; i < cars; i++) {
    const x = (i - (cars - 1) / 2) * (L + 0.5);
    B.use('#e9eee6').box(x, 0.5, 0, L, 2.5, 2.5); B.use('#2f7d78').box(x, 0.5, 0, L + 0.02, 0.75, 2.54); B.use('#5f6b70', PART.roof).box(x, 3.0, 0, L - 0.2, 0.22, 2.2);
    for (const sz of [-1, 1]) for (let k = 0; k < 7; k++) { const a = x - L / 2 + 0.95 + k * 1.58, z = sz * 1.265, q = [v3(a - 0.55, 1.5, z), v3(a + 0.55, 1.5, z), v3(a + 0.55, 2.45, z), v3(a - 0.55, 2.45, z)]; if (sz < 0) q.reverse(); B.use('#ffd58a', PART.train).quad(...q); }
    B.use('#3a3d40').box(x - 3.6, 0, 0, 2.2, 0.5, 2).box(x + 3.6, 0, 0, 2.2, 0.5, 2);
  }
  return B.geo();
}
// Third bridge: a long wooden roof with lanterns under its eaves.
function coveredBridge(W, H = 6.2) {
  const B = new Build(), L = W * 2 + 12, d = 4.2;
  for (const x of [-W * 0.62, W * 0.62]) B.use(STONE, PART.stone).box(x, -2, 0, 2.2, H + 1.2, 5.4);
  for (const x of [-L / 2 + 2, L / 2 - 2]) B.use(STONE, PART.stone).box(x, -2, 0, 5, H + 1.4, 5.8);
  B.use(WOOD).box(0, H - 0.5, 0, L, 0.5, d); for (const sz of [-1, 1]) B.box(0, H + 0.75, (sz * d) / 2, L, 0.12, 0.1).box(0, H + 0.35, (sz * d) / 2, L, 0.08, 0.08);
  const n = 13; for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) B.use(WOOD).box(-L / 2 + (i / n) * L, H, (sz * d) / 2, 0.24, 3, 0.24);
  for (const sx of [-1, 1]) for (let i = 0; i < 14; i++) B.use(STONE, PART.stone).box(sx * (L / 2 + 0.3 + i * 0.6), -2, 0, 0.62, H + 1.72 - i * 0.4, d - 0.3);
  B.use(TILE, PART.roof); const y = H + 2.75, e = 1.0; for (const sz of [-1, 1]) { const q = [v3(-L / 2 - 0.8, y, sz * (d / 2 + e)), v3(L / 2 + 0.8, y, sz * (d / 2 + e)), v3(L / 2 + 0.4, y + 1.7, 0), v3(-L / 2 - 0.4, y + 1.7, 0)]; if (sz < 0) q.reverse(); B.quad(...q, L, 1); }
  for (const x of [-W * 0.62, 0, W * 0.62]) B.at(x, y + 0.55, 0, Math.PI / 4, () => { roof(B, 3.6, 0.5, 1.9, 4); roof(B, 2.3, 1.9, 1.5, 4); });
  const lamps = []; for (let i = 1; i < n; i++) for (const sz of [-1, 1]) { const x = -L / 2 + ((i + 0.0) / n) * L + 0.9; lamps.push([x, y - 0.75, sz * (d / 2 + 0.55)]); }
  B.use('#e2432c', PART.lamp); lamps.forEach(([x, yy, z]) => B.at(x, yy, z, 0, () => B.lathe([[0.1, -0.33], [0.24, -0.22], [0.31, 0], [0.24, 0.22], [0.1, 0.33]], 12)));
  return { geo: B.geo(), lamps };
}
export function sampan({ canopy = true, man = false, lamp = true } = {}) {
  const B = new Build(), n = 16, half = (u) => 0.62 * Math.pow(Math.sin(Math.PI * clamp(u * 0.9 + 0.05)), 0.6), keel = (u) => 0.02 + 0.5 * Math.pow(Math.abs(u - 0.5) * 2, 2.6), L = 5.6;
  B.use('#5a4032'); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const u0 = i / n, u1 = (i + 1) / n, P = (u, t) => v3((u - 0.5) * L, lerp(-0.12, 0.42, t) + keel(u), s * half(u) * lerp(0.62, 1, t)), q = [P(u0, 0), P(u1, 0), P(u1, 1), P(u0, 1)]; if (s < 0) q.reverse(); B.quad(...q, 0.8, 0.3); }
  for (let i = 0; i < n; i++) { const u0 = i / n, u1 = (i + 1) / n, y = (u) => keel(u) + 0.12; B.use('#8a6a4a').quad(v3((u0 - 0.5) * L, y(u0), half(u0) * 0.86), v3((u1 - 0.5) * L, y(u1), half(u1) * 0.86), v3((u1 - 0.5) * L, y(u1), -half(u1) * 0.86), v3((u0 - 0.5) * L, y(u0), -half(u0) * 0.86)); }
  if (canopy) { const R = 0.72; B.use('#4b4f4a', PART.roof); for (let k = 0; k < 12; k++) { const a0 = Math.PI * (k / 12), a1 = Math.PI * ((k + 1) / 12), P = (a, x) => v3(x, 0.4 + Math.sin(a) * R * 1.12, Math.cos(a) * R); B.quad(P(a0, -0.55), P(a0, 1.35), P(a1, 1.35), P(a1, -0.55), 1.8, 0.3); B.quad(P(a1, -0.55), P(a1, 1.35), P(a0, 1.35), P(a0, -0.55), 1.8, 0.3); } }
  if (lamp) { B.use(WOOD).tube(v3(-1.9, 0.5, 0), v3(-2.05, 1.9, 0), 0.03, 0.02).tube(v3(-2.05, 1.9, 0), v3(-2.45, 1.85, 0), 0.02); B.use('#ff9a3c', PART.lamp).at(-2.45, 1.55, 0, 0, () => B.lathe([[0.07, -0.2], [0.17, -0.12], [0.2, 0.02], [0.15, 0.17], [0.06, 0.22]], 10)); }
  if (man) {                                          // a straw cape and hat, fishing alone in the snow
    B.use('#8d7a55', PART.cloth).at(-1.1, 0.22, 0, 0, () => B.lathe([[0.36, 0], [0.33, 0.3], [0.22, 0.66], [0.1, 0.82]], 14)).use('#b7995f', PART.roof).at(-1.1, 0.98, 0, 0, () => B.lathe([[0.42, 0], [0.24, 0.12], [0.02, 0.27]], 16)).use('#e9cba9').ball(-1.16, 0.98, 0, 0.1);
    B.use('#4d3a2a').tube(v3(-1.35, 0.62, 0.1), v3(-3.5, 1.75, 0.5), 0.016, 0.006).use('#dfe6ee').tube(v3(-3.5, 1.75, 0.5), v3(-3.72, -0.4, 0.55), 0.003);
  }
  return B.geo();
}

// ---- the furniture of daily life ----
const LANTERN = [[0.1, -0.33], [0.24, -0.22], [0.31, 0], [0.24, 0.22], [0.1, 0.33]];
const lantern = (B, x, y, z, k = 1, hex = '#e2432c') => B.use(hex, PART.lamp).at(x, y, z, 0, () => B.lathe(LANTERN, 12), k);
const gateway = (B) => {                              // a paifang: you walk through it into the village
  for (const x of [-3.4, -1.5, 1.5, 3.4]) B.use(STONE, PART.stone).box(x, 0, 0, 0.42, Math.abs(x) < 2 ? 5.6 : 4.2, 0.42).box(x, 0, 0, 0.8, 0.7, 1.0);
  for (const [y, w, x] of [[4.2, 3.4, 0], [4.9, 3.4, 0], [3.2, 2.3, -2.45], [3.2, 2.3, 2.45]]) B.use(RED).box(x, y, 0, w, 0.3, 0.3);
  B.use('#2f4a6b').box(0, 4.48, 0, 2.6, 0.44, 0.2); for (const r of [0, Math.PI]) B.at(0, 0, 0, r, () => sign(B.use('#2f4a6b', PART.gilt), 0, 4.5, 0.11, 1.9, 0.4, [480, 382, 880, 478]));
  for (const [x, y, w] of [[0, 5.6, 4.6], [-2.6, 4.2, 2.5], [2.6, 4.2, 2.5]]) for (const sz of [-1, 1]) { const q = [v3(x - w / 2, y + 0.12, sz * 0.9), v3(x + w / 2, y + 0.12, sz * 0.9), v3(x + w * 0.42, y + 0.75, 0), v3(x - w * 0.42, y + 0.75, 0)]; if (sz < 0) q.reverse(); B.use(TILE, PART.roof).quad(...q, w, 0.4); }
  lantern(B, -2.45, 2.75, 0, 0.9); lantern(B, 2.45, 2.75, 0, 0.9);
};
const stall = (B, cloth, fruit) => {
  for (const x of [-1.1, 1.1]) for (const z of [-0.7, 0.7]) B.use(WOOD).tube(v3(x, 0, z), v3(x, z < 0 ? 2.0 : 2.35, z), 0.045);
  for (let i = 0; i < 6; i++) { const x0 = -1.3 + i * 0.4333, x1 = x0 + 0.4333; B.use(i % 2 ? '#f3ead6' : cloth, PART.cloth).quad(v3(x0, 1.9, -1.05), v3(x0, 2.4, 0.85), v3(x1, 2.4, 0.85), v3(x1, 1.9, -1.05)).quad(v3(x0, 1.66, -1.07), v3(x0, 1.9, -1.05), v3(x1, 1.9, -1.05), v3(x1, 1.66, -1.07)); }
  B.use('#8a6a4a').box(0, 0.75, -0.3, 2.3, 0.09, 1.0).box(-0.9, 0, -0.3, 0.1, 0.75, 0.8).box(0.9, 0, -0.3, 0.1, 0.75, 0.8);
  for (let i = 0; i < 4; i++) { const x = -0.8 + i * 0.53; B.use('#b98d55').at(x, 0.84, -0.35, 0, () => B.lathe([[0.15, 0], [0.21, 0.1], [0.19, 0.11]], 10)); for (let k = 0; k < 5; k++) B.use(fruit[(i + k) % fruit.length]).ball(x + Math.cos(k * 1.3) * 0.09, 0.96 + (k === 4 ? 0.07 : 0), -0.35 + Math.sin(k * 1.3) * 0.09, 0.062, { seg: 8 }); }
  lantern(B, -1.15, 1.62, -0.95, 0.55, '#ffab4a'); lantern(B, 1.15, 1.62, -0.95, 0.55, '#ffab4a');
};
const stoneLamp = (B) => { B.use(STONE, PART.stone).lathe([[0.3, -0.3], [0.28, 0.08], [0.13, 0.14], [0.1, 0.9], [0.26, 0.98], [0.28, 1.06]], 6).use('#ffc46a', PART.lamp).lathe([[0.17, 1.06], [0.17, 1.36]], 6).use(STONE, PART.stone).lathe([[0.4, 1.34], [0.36, 1.42], [0.1, 1.62], [0.05, 1.76]], 6); };
const haystack = (B) => { B.use('#dcb050', PART.fur).lathe([[0.85, -0.1], [0.95, 0.4], [0.85, 1.0], [0.5, 1.55], [0.1, 1.9]], 16, { u: 3 }).use('#6b4630').tube(v3(0, 1.8, 0), v3(0, 2.3, 0), 0.04); };
const banner = (B, hex, k = 0) => { B.use('#6b4630').tube(v3(0, -0.3, 0), v3(0, 5.2, 0), 0.05, 0.03).tube(v3(0, 4.9, 0), v3(0, 4.9, -0.75), 0.02); const n = 7; for (let i = 0; i < n; i++) { const P = (t, z) => v3(0.13 * Math.sin(t * 5) * t, 4.86 - t * 3.0, z), a = i / n, b = (i + 1) / n; for (const s of [-1, 1]) { const x0 = 480 + k * 100, u = (z) => (s > 0 ? -0.1 - z : z + 0.72) / 0.62, V = (t, z) => B.vert(P(t, z).add(v3(s * 0.008, 0, 0)), v3(s, 0, 0), (x0 + u(z) * 100) / 1024, 1 - (4 + t * 340) / 512); B.use(hex, PART.gilt); const j = V(a, -0.72); V(b, -0.72); V(b, -0.1); V(a, -0.1); B.i.push(j, j + 1, j + 2, j, j + 2, j + 3); } } };
const laundry = (B) => { for (const x of [-1.8, 1.8]) B.use('#8a6a4a').tube(v3(x, -0.2, 0), v3(x, 2.1, 0), 0.04); B.tube(v3(-1.8, 2.0, 0), v3(1.8, 2.0, 0), 0.012); ['#e9e1cf', '#5f86a8', '#c9584a', '#e2c070'].forEach((c, i) => { const x = -1.4 + i * 0.8; for (let k = 0; k < 4; k++) { const P = (t, u) => v3(x + u * 0.6, 1.98 - t * 1.05, 0.12 * Math.sin(t * 3 + i) * t); B.use(c, PART.cloth).quad(P(k / 4, 0), P((k + 1) / 4, 0), P((k + 1) / 4, 1), P(k / 4, 1)); } }); };
const jetty = (B) => { for (let i = 0; i < 11; i++) B.use('#8b6b4d').box(0, 0.42, -i * 0.42, 1.5, 0.08, 0.36); for (const z of [-0.2, -2.2, -4.2]) for (const x of [-0.72, 0.72]) B.use('#6b4a34').tube(v3(x, -1, z), v3(x, 0.95, z), 0.07); };
const wheelGeo = () => { const B = new Build(), n = 16; for (const x of [-0.42, 0.42]) for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU, b = ((i + 1) / 32) * TAU; for (const r of [2.35, 1.5]) B.use(WOOD).tube(v3(x, Math.sin(a) * r, Math.cos(a) * r), v3(x, Math.sin(b) * r, Math.cos(b) * r), 0.05, 0.05, 4); } for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c = Math.cos(a), s = Math.sin(a); for (const x of [-0.42, 0.42]) B.use(WOOD).tube(v3(x, 0, 0), v3(x, s * 2.4, c * 2.4), 0.035, 0.035, 4); B.use('#8a6a4a').quad(v3(-0.5, s * 2.1, c * 2.1), v3(0.5, s * 2.1, c * 2.1), v3(0.5, s * 2.62, c * 2.62), v3(-0.5, s * 2.62, c * 2.62)); } B.use(WOOD).tube(v3(-1, 0, 0), v3(1, 0, 0), 0.12, 0.12, 8); return B.geo(); };
const boulder = (seed) => { const rng = mulberry32(seed), g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, o = [rng() * 9, rng() * 9, rng() * 9]; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.72 + 0.34 * Math.sin(x * 2.3 + o[0]) * Math.sin(y * 2.9 + o[1]) + 0.3 * Math.sin(z * 2.6 + o[2]) * Math.cos(x * 1.7); p.setXYZ(i, x * k, Math.max(-0.35, y * k * 0.78), z * k); } g.computeVertexNormals(); return g; };

export function createTown(land) {
  writeSigns();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), K = v3(1, 1, 1), rng = mulberry32(515), mat = built();
  const town = { lamps: [], movers: [], train: null, trainX: -400, floors: [], wheel: null };
  const put = (geo, x, y, z, ry = 0, sc = 1, name = 'house', m = mat) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(sc); o.name = name; (x - mid(-z) > 0 ? land.near : land.far).add(o); land.bins.push([o, -z - 12, -z + 12]); return o; };
  // Houses, a few kinds, turned towards the water.
  const kinds = [[6.4, 3.1, 5, {}], [8.2, 5.6, 5.6, { floors: 2 }], [5.4, 3.0, 4.6, { wing: true }], [7.2, 5.5, 5.2, { floors: 2, wing: true }]].map(([w, h, d, o], words) => { const B = new Build(); house(B, w, h, d, { ...o, words }); return [B.geo(), w, d, o.wing]; });
  const spots = [];
  const settle = (n, s0, s1, side, d0 = 9, d1 = 22) => { for (let i = 0; i < n; i++) for (let tries = 0; tries < 12; tries++) { const s = lerp(s0, s1, (i + rng()) / n), d = lerp(d0, d1, rng()), p = onBank(s, d, side); if (spots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 10.5)) continue; spots.push(p.clone()); const [geo, w, dp, wing] = kinds[Math.floor(rng() * kinds.length)], ry = (side > 0 ? -Math.PI / 2 : Math.PI / 2) - heading(s) + (rng() - 0.5) * 0.7; put(geo, p.x, p.y + 0.1, p.z, ry); land.walls.push([p.x, p.z, w / 2 + 0.15, dp / 2 + 0.2, ry]); if (wing) { const a = w * 0.72, b = dp * 0.12, c = Math.cos(ry), n = Math.sin(ry); land.walls.push([p.x + a * c + b * n, p.z - a * n + b * c, w * 0.275 + 0.1, dp * 0.375 + 0.15, ry]); } break; } };
  settle(5, 58, 98, 1); settle(3, 20, 60, -1, 14, 24); settle(9, 232, 312, -1); settle(7, 240, 316, 1); settle(4, 344, 392, -1, 10, 20); settle(3, 350, 396, 1, 12, 22);

  // The city: towers behind towers, everything at once.
  const tower = (() => { const B = new Build(); B.use('#c4d3da').box(0, 0, 0, 1, 1, 1); return B.geo(); })();
  const glass = painter({
    pop: 2, popF: 46, popB: 24,
    frag: `vec2 k = vC.r > 0.5 ? vec2(1.0, 1.35) : vec2(0.8, 1.1); float side = abs(N.x) > 0.5 ? vW.z : vW.x; vec2 q = vec2(side * 0.42, vW.y * 0.36) * k, id = floor(q), f = fract(q);
    float h = fract(sin(dot(id + floor(vC.gb * 40.0), vec2(27.1, 61.7))) * 43758.5), win = step(0.2, f.x) * step(f.x, 0.8) * step(0.22, f.y) * step(f.y, 0.78) * step(abs(N.y), 0.5);
    float far = max(smoothstep(190.0, 60.0, length(vW - uEye)), max(uScroll, uPool)), on = step(0.72, h + 0.1 * sin(uTime * 0.6 + h * 40.0));
    col = mix(vec3(0.62, 0.76, 0.83), vec3(0.83, 0.87, 0.86), vC.g); col = mix(col, vec3(0.33, 0.52, 0.64), win * 0.75 * far); glow = vec3(1.0, 0.72, 0.36) * win * on * 0.45 * far; line = (1.0 - win) * 0.0 + win * 0.18 * far; line = max(line, 0.3 * step(0.94, fract(vW.y * 0.09)) * far);`,
  });
  const T = []; for (const side of [-1, 1]) for (let i = 0; i < 52; i++) { const s = 132 + rng() * 92, d = 30 + Math.pow(rng(), 1.2) * 100, p = onBank(s, d, side), w = 6 + rng() * 8, h = lerp(14, 74, Math.pow(rng(), 1.5)) * smooth((s - 122) / 26) * smooth((236 - s) / 26); if (h < 8) continue; T.push([p.x, p.y - 2, p.z, w, h, 6 + rng() * 8, (rng() < 0.5 ? 0 : 0.2) + (rng() - 0.5) * 0.3, side]); }
  for (const side of [-1, 1]) { const L = T.filter((t) => t[7] === side), m = new THREE.InstancedMesh(tower, glass, L.length), c = new THREE.Color(); L.forEach(([x, y, z, w, h, d, a], i) => { m.setMatrixAt(i, M.compose(v3(x, y, z), Q.setFromAxisAngle(UP, a), v3(w, h, d))); m.setColorAt(i, c.setRGB(rng(), rng(), rng())); }); m.frustumCulled = false; m.name = 'city'; (side > 0 ? land.near : land.far).add(m); land.bins.push([m, 118, 240]); L.forEach((t) => land.walls.push([t[0], t[2], t[3] / 2, t[5] / 2, t[6]])); }
  { const t = T.filter((q) => q[7] < 0 && q[4] > 26 && -q[2] > 150 && -q[2] < 200).sort((a, b) => b[0] - a[0])[0] || T[0], ry = t[6] + Math.PI / 2; town.tall = { s: -t[2], x: t[0] + Math.sin(ry) * (t[3] / 2 + 0.12), y: Math.min(17, t[4] * 0.62), z: t[2] + Math.cos(ry) * (t[3] / 2 + 0.12), ry }; }
  const board = new Build().use('#ffffff', PART.screen).quad(v3(-3, 0, 0), v3(3, 0, 0), v3(3, 9, 0), v3(-3, 9, 0)).geo();
  T.filter((t) => t[4] > 26).slice(0, 9).forEach(([x, , z, , h, d], i) => { const side = x - mid(-z) > 0 ? 1 : -1; (town.boards ??= []).push(put(board, x - side * (d / 2 + 4.4), h * 0.5, z + (i % 2 ? 1 : -1), side > 0 ? -Math.PI / 2 : Math.PI / 2, 0.8, 'screen')); });

  // The three doors.
  const [g1, g2, g3] = RIVER.gates, gate = (geo, s, name) => { const o = put(geo, mid(s), 0, -s, -heading(s), 1, name); land.far.add(o); return o; };
  const R1 = Math.min(8.7, half(g1) - 0.8);
  town.moon = gate(moonBridge(R1), g1, 'moonbridge'); town.moonTop = (x) => moonTop(R1, x);
  town.viaduct = gate(viaduct(), g2, 'viaduct');
  const cb = coveredBridge(half(g3)), CL = half(g3) * 2 + 12; town.covered = gate(cb.geo, g3, 'covered'); town.covered.updateMatrixWorld(); town.deckY = 6.2; cb.lamps.forEach(([x, y, z]) => town.lamps.push(town.covered.localToWorld(v3(x, y, z))));
  town.moon.updateMatrixWorld(); town.viaduct.updateMatrixWorld();
  for (let i = -8; i < 8; i++) { const p = town.viaduct.localToWorld(v3((i + 1) * 13.2, 0, 0)); land.walls.push([p.x, p.z, 1.15, 2.1, town.viaduct.rotation.y]); }
  for (const x of [-half(g3) * 0.62, half(g3) * 0.62]) for (const z of [-1.5, 0, 1.5]) { const p = town.covered.localToWorld(v3(x, 0, z)); land.solids.push([p.x, p.z, 1.5, 3]); }
  // The sides of the steps and the feet of the bridges are stone; only the steps themselves let you up.
  const flank = (o, x, hw, hd, top) => { const p = o.localToWorld(v3(x, 0, 0)), s = -p.z; if (top > bankY(s, Math.abs(p.x - mid(s)) - half(s), 1) + 0.3) land.walls.push([p.x, p.z, hw, hd, o.rotation.y, top]); };
  for (const sx of [-1, 1]) {
    for (let x = R1 + 0.6; x < 20; x += 1.1) flank(town.moon, sx * x, 0.55, 2.3, town.moonTop(x + 1.1) - 0.45);
    flank(town.covered, sx * (CL / 2 - 2), 2.5, 2.9, 4.9); for (let e = 0.9; e < 8.4; e += 1.1) flank(town.covered, sx * (CL / 2 + e), 0.55, 1.95, 6.2 - 0.28 - (e + 1.1) * 0.667 - 0.4);
  }
  // Where you can stand: bridges, the pavilion, jetties. Each answers with a height, or nothing.
  const deck = (o, w, h) => { const q = v3(); return (x, z) => { o.worldToLocal(q.set(x, 0, z)); return h(q.x, q.z, w); }; };
  town.floors.push({ s: g1, r: 24, fn: deck(town.moon, 2.2, (x, z, w) => (Math.abs(z) < w && Math.abs(x) < 20.4 ? town.moonTop(x) : null)) });
  town.floors.push({ s: g3, r: 30, fn: deck(town.covered, 1.95, (x, z, w) => { const e = Math.abs(x) - CL / 2; return Math.abs(z) < w && e < 8.6 ? (e < 0 ? 6.2 : 6.2 - 0.28 - e * 0.667) : null; }) });
  const cars = built(`if (vP > 6.5) { col = vec3(1.0, 0.86, 0.55); glow = vec3(1.0, 0.6, 0.2) * 0.6; lit = 0.0; }`);
  town.train = new THREE.Mesh(train(), cars); town.train.name = 'train'; town.train.position.set(-400, 10.55, 0); town.train.visible = false; town.viaduct.add(town.train);

  // A pavilion on a rock in the river, and a pagoda that can be seen from everywhere in autumn.
  const pav = new Build(); pavilion(pav, 2.1, 2.9, 6, 2); const pg = onBank(66, -2.4, -1); town.pavilion = put(pav.geo(), pg.x, 0.55, pg.z, -0.31, 1, 'pavilion'); town.floors.push({ s: 66, r: 5, fn: (x, z) => (Math.hypot(x - pg.x, z - pg.z) < 2.5 ? 0.67 : null) });
  const pag = new Build(); pagoda(pag); const pp = onBank(272, 30, 1); town.pagoda = put(pag.geo(), pp.x, pp.y + 2.5, pp.z, 0.2, 1.15, 'pagoda'); land.solids.push([pp.x, pp.z, 5.6]);

  // Everyday things along the paths.
  const shape = (fn) => { const B = new Build(); fn(B); return B.geo(); }, face = (s, side) => (side > 0 ? Math.PI / 2 : -Math.PI / 2) - heading(s);
  const spot = (geo, s, d, side, turn = 0, sc = 1, name = 'thing', solid = 0) => { const p = onBank(s, d, side); if (solid) land.solids.push([p.x, p.z, solid]); return put(geo, p.x, p.y - 0.02, p.z, turn, sc, name); };
  const fruits = [['#e8772e', '#d8402c', '#f2b632'], ['#7fae4a', '#d8402c', '#e7d36a'], ['#b8475f', '#e8772e', '#7fae4a']], cloths = ['#c9483a', '#3f7f86', '#d79a35', '#5a6fa0'];
  const stalls = cloths.map((c, i) => shape((B) => stall(B, c, fruits[i % 3])));
  [[134, -1], [140, 1], [147, -1], [156, -1], [163, 1], [178, -1], [186, 1], [240, -1], [247, -1], [256, 1]].forEach(([s, side], i) => spot(stalls[i % 4], s, pathD(s) + 2.6, side, face(s, side) + Math.PI, 1, 'stall', 1.3));
  const gw = shape(gateway); for (const [s, side] of [[230, -1], [236, 1], [350, -1]]) spot(gw, s, pathD(s), side, -heading(s), 1, 'gateway');
  const lampG = shape(stoneLamp); for (let i = 0; i < 30; i++) { const s = -8 + i * 14 + rng() * 5, side = i % 2 ? 1 : -1; if (Math.abs(s - g1) < 8 || Math.abs(s - g3) < 10) continue; spot(lampG, s, pathD(s) - 1.7, side, rng(), 1, 'lamp', 0.3); }
  for (const [o, x] of [[town.moon, 20.2], [town.covered, CL / 2 + 8.6]]) for (const sx of [-1, 1]) for (const z of [-2.7, 2.7]) { const p = o.localToWorld(v3(sx * x, 0, z)), s = -p.z, side = Math.sign(p.x - mid(s)); spot(lampG, s, Math.abs(p.x - mid(s)) - half(s), side, 0, 1.1, 'lamp', 0.3); }
  const hay = shape(haystack); for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1; spot(hay, 224 + rng() * 92, 12 + rng() * 9, side, 0, 0.8 + rng() * 0.5, 'hay', 1); }
  const flags = ['#c93a28', '#3f7f86', '#e0ab45', '#3f5f88'].map((c, k) => shape((B) => banner(B, c, k))); for (let i = 0; i < 18; i++) { const s = i < 11 ? 126 + i * 7.6 : 228 + (i - 11) * 12, side = i % 2 ? 1 : -1; spot(flags[i % 4], s, pathD(s) + 1.6 + rng(), side, face(s, side) + (side > 0 ? 0 : Math.PI) + rng() * 0.5, 0.9 + rng() * 0.25, 'banner', 0.2); }
  const wash = shape(laundry); for (const [s, side] of [[72, 1], [250, 1], [268, -1], [300, 1]]) spot(wash, s, 11.5, side, 0.4 + rng(), 1, 'laundry');
  const pier = shape(jetty); for (const [s, side] of [[36, -1], [91, 1], [126, 1], [236, -1], [298, -1]]) spot(pier, s, 0.6, side, face(s, side) + Math.PI, 1, 'jetty');
  const wg = onBank(243, -1.2, 1); town.wheel = put(wheelGeo(), wg.x, 1.5, wg.z, 0.5 - heading(243), 1, 'wheel');
  const stone = painter({ frag: 'vec4 q = nz(vW.xz * 0.21 + vW.y * 0.17); col = mix(vec3(0.6, 0.62, 0.6), vec3(0.42, 0.49, 0.52), q.r) * vC; col = mix(col, pal(uGrass, ageAt(vW.z)) * 0.8, smoothstep(0.35, 0.8, N.y + (q.g - 0.5)) * 0.65); line = smoothstep(0.64, 0.8, q.a) * 0.5;' });
  [3, 8, 21].forEach((seed) => { const g = boulder(seed), n = 60, m = new THREE.InstancedMesh(g, stone, n), c = new THREE.Color(); for (let i = 0; i < n; i++) { const s = -30 + rng() * 440, side = rng() < 0.5 ? -1 : 1, big = rng() < 0.16, d = big ? 9 + rng() * 14 : -1.4 + rng() * 2.4, k = big ? 1 + rng() * 1.5 : 0.25 + rng() * 0.75, p = onBank(s, d, side); m.setMatrixAt(i, M.compose(v3(p.x, Math.max(-0.25, p.y - 0.12 * k), p.z), Q.setFromAxisAngle(UP, rng() * TAU), v3(k * 1.2, k, k))); const t = 0.85 + rng() * 0.3; m.setColorAt(i, c.setRGB(t, t, t)); if (k > 0.55) land.solids.push([p.x, p.z, k * 0.85]); } m.frustumCulled = false; m.name = 'rocks'; land.far.add(m); });

  // Boats, some moored, some drifting.
  const boatA = sampan(), boatB = sampan({ canopy: false }), boatC = sampan({ canopy: false, man: true });
  const boat = (geo, s, off, turn, name = 'boat', drift = 0) => { const o = put(geo, mid(s) + off, 0.05, -s, turn, 1, name); town.movers.push({ o, s, off, turn, drift, t: rng() * 9 }); return o; };
  town.boats = [boat(boatA, 34, -7.2, 1.3), boat(boatB, 89, 7.6, 1.8), boat(boatA, 124, 7.8, 1.4), boat(boatA, 238, -6.6, 1.7, 'boat', 0.25), boat(boatA, 262, 7.0, 1.2, 'boat', 0.2), boat(boatB, 296, -7.8, 1.5)];
  town.fisher = boat(boatC, 374, -6.4, 2.2, 'fisher');

  town.update = (dt, t) => {
    for (const m of town.movers) { m.s += m.drift * dt; const s = m.s; m.o.position.set(mid(s) + m.off, 0.05 + 0.025 * Math.sin(t * 0.9 + m.t), -s); m.o.rotation.set(0.02 * Math.sin(t * 0.7 + m.t), m.turn - heading(s) + 0.05 * Math.sin(t * 0.23 + m.t), 0.018 * Math.sin(t * 0.8 + m.t * 2)); }
    if (town.train.visible) { town.trainX += 30 * dt; town.train.position.x = town.trainX; if (town.trainX > 190) town.train.visible = false; }
    LAMP.value = 0.92 + 0.08 * Math.sin(t * 5.1) * Math.sin(t * 2.3);
  };
  town.sendTrain = () => { town.trainX = -150; town.train.visible = true; };
  return town;
}
