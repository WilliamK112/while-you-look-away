// What people have built along the river: white-walled houses, three bridges that are also doors
// between the ages, a pavilion, a pagoda, boats, and in the middle of it all, a city.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { painter } from './paint.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { inWall, mid, half, heading, bankY, fbm2, fenceD, onBank, pathD, groundAt, yard } from './land.js';
import { Build, v3, UP } from './shape.js';
import { canvasTex } from './brush.js';
import { lerp, mulberry32, smooth, clamp, FONTS } from './util.js';
import { PART, WALL, TILE, WOOD, RED, STONE, PALE, lantern, lion, ridges, roof } from './parts.js';
import { COVER, coverStep, coveredBridge, longBridge, moonBridge, moonStair } from './bridges.js';
import { sampan, wheelFrame, wheelGeo, wheelWater } from './boats.js';
export { PART, sampan };

const TAU = Math.PI * 2;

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
  else if (vP > 15.5) {                                                             // cut stone, worn by feet: a few chisel strokes, a joint here and there
    vec4 w = nz(vW.xz * 0.23 + vW.y * 0.31); col *= 0.88 + 0.22 * w.r; line = smoothstep(0.7, 0.86, w.b) * 0.22 * smoothstep(30.0, 6.0, length(vW - uEye)); float jt = abs(fract(vUv.x + floor(vW.y * 6.3) * 0.37) - 0.5); line = max(line, smoothstep(0.012, 0.0, jt) * 0.5); col = mix(col, vec3(0.45, 0.6, 0.4), smoothstep(0.66, 0.85, w.g) * 0.3 * (1.0 - snow)); col = mix(col, vec3(0.95, 0.97, 1.0), snow * smoothstep(0.5, 0.8, N.y) * 0.9); }
  else if (vP > 14.5) {                                                             // a window of carved wood, paper behind it, a lamp behind that
    vec2 c = vUv * 2.0, w = abs(fract(c) - 0.5), w2 = abs(fract(vec2(c.x + c.y, c.x - c.y) * 0.5) - 0.5); float fr = max(smoothstep(0.40, 0.44, max(w.x, w.y)), smoothstep(0.44, 0.47, max(w2.x, w2.y)));
    col = mix(mix(vec3(0.93, 0.87, 0.74), vec3(1.0, 0.72, 0.36), dusk), vC, fr); glow = vec3(1.0, 0.5, 0.14) * dusk * 0.5 * (1.0 - fr); lit = 1.0 - dusk * (1.0 - fr); line = fr * 0.25; }
  else if (vP > 13.5) {                                                             // bamboo mat: over two, under two
    vec2 c = vUv * vec2(9.0, 7.0), f = fract(c) - 0.5; float o = step(0.5, fract((floor(c.x) + floor(c.y)) * 0.5)), e = mix(abs(f.x), abs(f.y), o); col *= 0.72 + 0.55 * (1.0 - e * 1.5) + 0.16 * (q.a - 0.5); line = smoothstep(0.4, 0.5, max(abs(f.x), abs(f.y))) * 0.4; }
  else if (vP > 12.5) {                                                             // boards: grain, seams, pegs, and dark where the water reaches
    vec4 w = nz(vec2(vUv.x * 0.11, vUv.y * 1.3)); float sm = min(fract(vUv.y), 1.0 - fract(vUv.y)); col *= 0.74 + 0.52 * w.a; col = mix(col, col * vec3(0.72, 0.76, 0.74), smoothstep(0.55, 0.8, q.g) * 0.5); line = max(smoothstep(0.62, 0.8, w.a) * 0.35, smoothstep(0.035, 0.0, sm) * 0.55); vec2 pg = vec2(fract(vUv.x * 1.3) - 0.5, (sm - 0.17) * 0.7); line = max(line, smoothstep(0.034, 0.02, length(pg)) * 0.6);
    col = mix(col, vec3(0.95, 0.97, 1.0), snow * smoothstep(0.55, 0.85, N.y) * 0.85); }
  else if (vP > 10.5) { col = mix(vC * (0.9 + 0.16 * q.a), vP > 11.5 ? vec3(0.98, 0.9, 0.7) : vec3(0.13, 0.08, 0.07), texture(uSign, vUv).r * 0.92); }                        // words written with a brush
  else if (vP > 9.5) { col *= 0.85 + 0.3 * q.a; line = smoothstep(0.66, 0.84, nz(vUv * vec2(3.0, 1.2)).b) * 0.35; }
  else if (vP > 8.5) {                                                              // oiled paper on bamboo ribs, lit from behind
    float r = abs(fract(vUv.x * 24.0) - 0.5), v = vUv.y; line = smoothstep(0.4, 0.5, r) * 0.42;
    col = mix(vC, vec3(0.97, 0.9, 0.76), smoothstep(0.02, 0.0, abs(v - 0.42) - 0.035) * 0.9); col = mix(col, vC * 0.55, smoothstep(0.93, 0.97, v)); col = mix(col, vC * 0.7, smoothstep(0.05, 0.0, v));
    glow = vC * 0.2 * smoothstep(-0.2, 0.8, dot(-V, uSunDir)); lit = 0.7; }
  else if (vP > 7.5) {                                                              // cloth that falls in folds
    float f = abs(fract(vUv.x * 8.0 + 0.6 * sin(vUv.y * 3.0) + q.r * 0.8) - 0.5); line = smoothstep(0.42, 0.5, f) * 0.5 * smoothstep(1.0, 0.35, vUv.y);
    col = mix(col, mix(col, vec3(0.95, 0.95, 0.93), 0.62), smoothstep(0.5, 0.0, vUv.y)); col *= 0.92 + 0.14 * q.a; }
  else if (vP < 6.5) { float a = nz(vec2(vUv.x * 0.5, vUv.y * 0.22 - uTime * 0.42)).b, b = nz(vec2(vUv.x * 0.9 + 0.3, vUv.y * 0.4 - uTime * 0.7)).a; col = mix(uWater, vec3(1.0), 0.25 + 0.6 * smoothstep(0.4, 0.75, a * 0.6 + b * 0.5)); line = smoothstep(0.7, 0.85, b) * 0.3; lit = 0.35; dens = 0.12; }     // running water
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
// The pagoda: a gallery round every storey, red posts, a small bell at each corner. The top storey is
// open, and in it hangs the great bell. Returns where.
function pagoda(B, tiers = 7) {
  let y = 0, r = 3.3, bell = null;
  for (let t = 0; t < tiers; t++) {
    const open = t === tiers - 1, h = open ? 3.3 : 2.9 - t * 0.2, R = open ? 2.15 : r, at = (k, q) => v3(Math.cos((k / 8) * TAU) * q, 0, Math.sin((k / 8) * TAU) * q), edge = (q, lo, hi, w) => { for (let k = 0; k < 8; k++) B.span(at(k, q).setY(y), at(k + 1, q).setY(y), w, lo, hi); };
    if (t) { B.use('#7a4a34', PART.plank).lathe([[0.01, y - 0.02], [R * 1.24, y - 0.02], [R * 1.24, y + 0.08], [0.01, y + 0.08]], 8, { u: 6 }); B.use(RED); edge(R * 1.2, 0.62, 0.7, 0.08); edge(R * 1.2, 0.3, 0.35, 0.05); for (let k = 0; k < 24; k++) { const a = at(Math.floor(k / 3), R * 1.2), b = at(Math.floor(k / 3) + 1, R * 1.2), p = a.lerp(b, (k % 3) / 3); B.box(p.x, y + 0.06, p.z, 0.07, k % 3 ? 0.58 : 0.74, 0.07); } }
    if (open) { bell = [y, h]; for (let k = 0; k < 8; k++) { const p = at(k, R); B.use(RED).tube(v3(p.x, y, p.z), v3(p.x, y + h, p.z), 0.13, 0.12, 9).use('#efe4cf').box(p.x, y + 0.05, p.z, 0.4, 0.14, 0.4); } B.use('#7a3a28'); edge(R, h - 0.42, h - 0.1, 0.16); B.use('#5a3b28').box(0, y + h - 0.34, 0, R * 1.9, 0.24, 0.26).box(0, y + h - 0.34, 0, 0.26, 0.24, R * 1.9); }
    else {
      B.use(t % 2 ? '#efe4cf' : WALL).lathe([[r, y], [r * 0.97, y + h]], 8);
      for (let k = 0; k < 8; k++) { const p = at(k, r * 1.0), a = ((k + 0.5) / 8) * TAU, q = r * 0.93; B.use(RED).tube(v3(p.x, y, p.z), v3(p.x * 0.97, y + h, p.z * 0.97), 0.11, 0.1, 7); B.at(Math.cos(a) * q, y, Math.sin(a) * q, Math.PI / 2 - a, () => { const w = r * 0.24, top = Math.min(2.0, h - 0.5); if (k % 2) B.use('#5b3a28', PART.lattice).quad(v3(-w, 0.75, 0.05), v3(w, 0.75, 0.05), v3(w, top, 0.05), v3(-w, top, 0.05), 1.5, 2); else { B.use('#6a2a20').box(0, 0.05, 0.03, w * 1.7, top - 0.05, 0.07); for (const s of [-1, 1]) B.use('#d8a63a').ball(s * w * 0.22, 1.05, 0.09, 0.045, { seg: 6 }); } B.use('#5b3a28').box(0, top, 0.05, w * 2.2, 0.09, 0.09); }); }
    }
    y += h; B.use('#8a4a34').lathe([[R * 1.02, y - 0.3], [R * 1.14, y - 0.18], [R * 1.2, y - 0.1]], 8); const rise = t === tiers - 2 ? 0.58 : 1.15; roof(B, R * 1.5, y - 0.25, rise, 8); ridges(B, R * 1.5, y - 0.25, rise, 8); y += 0.42; r *= 0.88;
  }
  B.use('#c9a24b').lathe([[0.42, y + 0.35], [0.5, y + 0.45], [0.3, y + 0.62], [0.2, y + 0.75]], 10).tube(v3(0, y + 0.3, 0), v3(0, y + 3.4, 0), 0.12, 0.03, 8); for (let i = 0; i < 6; i++) B.at(0, y + 0.95 + i * 0.32, 0, 0, () => B.hoop(0.34 - i * 0.035, 0, 0.045, 12)); B.ball(0, y + 3.3, 0, 0.13, { seg: 8 });
  return bell;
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

// ---- the furniture of daily life ----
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
// The terrace the pagoda stands on, the stair up to it, the paved way from the footpath, two lions and
// a bronze burner. Facing -x. ground(x): how high the grass is there, seen from the terrace's foot.
const TERRACE = { r: 5.4, h: 1.62, run: 0.32, w: 1.5 };
function terrace(B, ground, far) {
  const { r, h, run, w } = TERRACE, n = 8, C = (k, q) => v3(Math.cos(((k + 0.5) / n) * TAU) * q, 0, Math.sin(((k + 0.5) / n) * TAU) * q), R = r / Math.cos(Math.PI / n);
  B.use(STONE, PART.stone).at(0, 0, 0, Math.PI / n, () => B.lathe([[R + 0.16, -4], [R + 0.1, h - 0.24]], n, { u: 9 }).use(PALE, PART.stone).lathe([[R + 0.1, h - 0.24], [R + 0.2, h - 0.2], [R + 0.2, h - 0.02], [R + 0.16, h]], n, { u: 9 }).use('#cbc5b6', PART.slab).lathe([[R + 0.16, h], [3, h]], n, { u: 12 }));
  // balustrade all round but for the stair
  for (let k = 0; k < n; k++) { const a = C(k, R - 0.12).setY(h), b = C(k + 1, R - 0.12).setY(h), m = 3; for (let i = 0; i < m; i++) { const p = a.clone().lerp(b, i / m), q = a.clone().lerp(b, (i + 1) / m); if (p.x < -4 && Math.abs((p.z + q.z) / 2) < w) { for (const e of [p, q]) if (Math.abs(e.z) > 0.1) B.use(PALE, PART.stone).box(e.x, h, e.z, 0.22, 1.0, 0.22).ball(e.x, h + 1.1, e.z, 0.15, { seg: 8 }); continue; } B.use(PALE, PART.stone).box(p.x, h, p.z, 0.2, 0.96, 0.2).ball(p.x, h + 1.06, p.z, 0.14, { seg: 8 }).span(p, q, 0.09, 0.08, 0.5).span(p, q, 0.15, 0.66, 0.8); const c = p.clone().lerp(q, 0.5); B.at(c.x, h + 0.5, c.z, 0, () => B.lathe([[0.045, 0], [0.08, 0.06], [0.04, 0.12], [0.06, 0.17]], 7)); } }
  const foot = ground(-r - 2.6), N = Math.max(6, Math.round((h - foot) / 0.165)), up = (h - foot) / N, end = r + N * run;
  for (let i = 1; i < N; i++) { const y = h - up * i, x = -(r + (i - 0.5) * run); B.use('#8d877a', PART.slab).box(x, -1.5, 0, run, y + 1.46, w * 2).use(i % 4 ? '#cbc5b6' : '#dcd6c8', PART.slab).box(x - 0.012, y - 0.05, 0, run + 0.03, 0.05, w * 2); }
  for (const s of [-1, 1]) { const z = s * (w + 0.17); B.use(STONE, PART.stone).span(v3(-end - 0.1, foot, z), v3(-r, h, z), 0.34, -1.4, 0.16).use(PALE, PART.stone).span(v3(-end - 0.1, foot, z), v3(-r, h, z), 0.42, 0.16, 0.28); const x = -end - 1.05, y = ground(x); B.use(PALE, PART.stone).box(x, y - 0.3, s * 2.5, 0.95, 0.42, 1.2).box(x, y + 0.12, s * 2.5, 0.78, 0.5, 1.02).box(x, y + 0.62, s * 2.5, 0.92, 0.1, 1.16); B.at(x, y + 0.7, s * 2.5, Math.PI / 2, () => lion(B, 1.05)); }
  // the way to the river: big worn slabs, not quite in line
  const rg = mulberry32(31); for (let x = -end - 0.55; x > -far; x -= 1.02) for (const s of [-1, 1]) { const y = ground(x); B.use(['#c3bdae', '#cfc9ba', '#b7b1a2'][Math.floor(rg() * 3)], PART.slab).at(x, y - 0.1, s * 0.62 + (rg() - 0.5) * 0.05, (rg() - 0.5) * 0.05, () => B.box(0, 0, 0, 0.97, 0.135, 1.18)); }
  // three legs, two ears, sand and incense
  const bx = -end - 3.6, bz = -2.5, by = ground(bx); B.use('#5f6a50').at(bx, by, bz, 0, () => { for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; B.sweep([v3(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36), v3(Math.cos(a) * 0.42, 0.22, Math.sin(a) * 0.42), v3(Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3)], [0.05, 0.065, 0.1], 7, { sub: 2 }); } B.lathe([[0.001, 0.4], [0.3, 0.42], [0.47, 0.56], [0.52, 0.76], [0.47, 0.94], [0.53, 1.0], [0.53, 1.06], [0.44, 1.06], [0.42, 0.98], [0.001, 0.97]], 20); for (const s of [-1, 1]) B.sweep([v3(-0.13, 1.02, s * 0.48), v3(-0.12, 1.3, s * 0.52), v3(0.12, 1.3, s * 0.52), v3(0.13, 1.02, s * 0.48)], [0.035, 0.035, 0.035, 0.035], 6, { sub: 3 }); B.use('#d8b45a').hoop(0.525, 0.76, 0.02, 20).use('#b8a888').lathe([[0.42, 0.985], [0.001, 1.0]], 16).use('#c8402a'); for (let i = 0; i < 5; i++) B.tube(v3((i - 2) * 0.06, 0.98, 0.03 * (i % 2)), v3((i - 2) * 0.075, 1.34, 0.03 * (i % 2)), 0.008, 0.006, 4); });
  return { end, foot, N, up, burner: [bx, by + 1.35, bz] };
}
// A landing stage: boards on two long beams, posts capped with iron, a rope between them. The boards are at y = 0.
const PIER = { from: -4.7, to: 2.7, w: 0.86 };
const jetty = (B) => {
  const n = 24, w = (PIER.to - PIER.from) / n; for (let i = 0; i < n; i++) { const k = (i * 7) % 5; B.use(['#94724f', '#8a6846', '#9b7a58', '#84633f', '#90704e'][k], PART.plank).box(0.02 * ((k % 3) - 1), -0.07, PIER.from + (i + 0.5) * w, PIER.w * 2 - 0.05 * (k % 2), 0.07, w - 0.028); }
  for (const x of [-0.62, 0.62]) B.use('#5d4231', PART.plank).box(x, -0.25, (PIER.from + PIER.to) / 2, 0.14, 0.18, PIER.to - PIER.from - 0.1);
  for (const z of [-4.45, -2.3, -0.2]) { for (const x of [-0.86, 0.86]) B.use('#5d4231').tube(v3(x, -2, z), v3(x, 0.62, z), 0.085, 0.075, 9).use('#3a3634').at(x, 0.6, z, 0, () => B.lathe([[0.088, -0.05], [0.095, 0], [0.085, 0.05], [0.001, 0.08]], 10)); B.use('#5d4231').tube(v3(-0.9, -0.33, z), v3(0.9, -0.33, z), 0.06, 0.06, 7); }
  for (const x of [-0.86]) for (const [a, b] of [[-4.45, -2.3], [-2.3, -0.2]]) B.use('#b59a68').sweep([v3(x, 0.5, a), v3(x, 0.27, (a + b) / 2), v3(x, 0.5, b)], [0.02, 0.02, 0.02], 6, { sub: 4 });
  B.use('#b59a68'); for (let i = 0; i < 4; i++) B.at(0.86, 0.1 + i * 0.045, -4.45, 0, () => B.hoop(0.11, 0, 0.022, 12)); lantern(B, 0.86, 0.98, -4.45, 0.55, '#ffab4a'); B.use('#5d4231').sweep([v3(0.86, 0.6, -4.45), v3(1.02, 1.05, -4.45), v3(0.86, 1.28, -4.45)], [0.022, 0.02, 0.014], 6, { sub: 3 });
};
const boulder = (seed) => {
  const rng = mulberry32(seed), g = new THREE.IcosahedronGeometry(1, 5), p = g.attributes.position, d = v3(), cuts = Array.from({ length: 13 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 13, a = i * 2.4 + rng() * 1.1, r = Math.sqrt(1 - y * y); return [v3(Math.cos(a) * r, y * 0.9 + 0.08, Math.sin(a) * r).normalize(), 0.6 + rng() * 0.3]; });
  for (let i = 0; i < p.count; i++) {
    d.set(p.getX(i), p.getY(i), p.getZ(i)).normalize(); let r = 1.02; for (const [n, k] of cuts) { const c = d.dot(n); if (c > 0.2) r = Math.min(r, k / c); }
    r *= 0.97 + 0.09 * (fbm2(d.x * 3 + seed, d.z * 3 + d.y * 4) - 0.5) + 0.05 * (fbm2(d.y * 7 + seed, d.x * 7 - d.z * 6) - 0.5); p.setXYZ(i, d.x * r, Math.max(-0.42, d.y * r * 0.86), d.z * r);
  }
  const m = mergeVertices(g.deleteAttribute('uv').deleteAttribute('normal'), 1e-4); m.computeVertexNormals(); return m;
};

export function createTown(land) {
  writeSigns();
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), K = v3(1, 1, 1), rng = mulberry32(515), mat = built();
  const town = { lamps: [], movers: [], hulls: [], train: null, trainX: -400, floors: [], wheel: null };
  const put = (geo, x, y, z, ry = 0, sc = 1, name = 'house', m = mat) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(sc); o.name = name; (x - mid(-z) > 0 ? land.near : land.far).add(o); land.bins.push([o, -z - 12, -z + 12]); return o; };
  // Houses, a few kinds, turned towards the water.
  const kinds = [[6.4, 3.1, 5, {}], [8.2, 5.6, 5.6, { floors: 2 }], [5.4, 3.0, 4.6, { wing: true }], [7.2, 5.5, 5.2, { floors: 2, wing: true }]].map(([w, h, d, o], words) => { const B = new Build(); house(B, w, h, d, { ...o, words }); return [B.geo(), w, d, o.wing]; });
  const spots = [11, 20].map((d) => onBank(272, d, 1));
  const settle = (n, s0, s1, side, d0 = 9, d1 = 22) => { for (let i = 0; i < n; i++) for (let tries = 0; tries < 12; tries++) { const s = lerp(s0, s1, (i + rng()) / n), d = lerp(d0, d1, rng()), p = onBank(s, d, side); if (spots.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 10.5) || !land.free(p.x, p.z, 4.6)) continue; spots.push(p.clone()); const [geo, w, dp, wing] = kinds[Math.floor(rng() * kinds.length)], ry = (side > 0 ? -Math.PI / 2 : Math.PI / 2) - heading(s) + (rng() - 0.5) * 0.7; put(geo, p.x, p.y + 0.1, p.z, ry); land.walls.push([p.x, p.z, w / 2 + 0.15, dp / 2 + 0.2, ry]); yard(p.x, p.z, dp / 2 + 1.7); land.take(p.x, p.z, w / 2 + 0.6); if (wing) { const a = w * 0.72, b = dp * 0.12, c = Math.cos(ry), n = Math.sin(ry), x = p.x + a * c + b * n, z = p.z - a * n + b * c; land.walls.push([x, z, w * 0.275 + 0.1, dp * 0.375 + 0.15, ry]); yard(x, z, dp / 2 + 1.7); land.take(x, z, w * 0.3 + 0.6); } break; } };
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

  // The three doors.
  const [g1, g2, g3] = RIVER.gates, gate = (geo, s, name) => { const o = put(geo, mid(s), 0, -s, -heading(s), 1, name); land.far.add(o); return o; };
  // The ground at either end of the first bridge, so that its lowest step lies on the grass.
  const R1 = Math.min(8.7, half(g1) - 0.8), end = (sx) => { const a = -heading(g1), x = sx * 20.7; return Math.max(0.2, groundAt(mid(g1) + x * Math.cos(a), -g1 - x * Math.sin(a))) - 0.02; }, stair = moonStair(end(-1), end(1));
  town.moon = gate(moonBridge(R1, 7.35, stair), g1, 'moonbridge'); town.moonTop = stair.step; town.moonRise = stair.crest;
  town.viaduct = gate(longBridge(), g2, 'viaduct');
  const cb = coveredBridge(half(g3)), CL = cb.long, CE = COVER.n * COVER.run; town.covered = gate(cb.geo, g3, 'covered'); town.covered.updateMatrixWorld(); town.deckY = COVER.H; cb.lamps.forEach(([x, y, z]) => town.lamps.push(town.covered.localToWorld(v3(x, y, z))));
  town.moon.updateMatrixWorld(); town.viaduct.updateMatrixWorld();
  for (let i = -8; i < 8; i++) { const p = town.viaduct.localToWorld(v3((i + 1) * 13.2, 0, 0)); land.walls.push([p.x, p.z, 1.15, 2.1, town.viaduct.rotation.y]); }
  for (const x of [-half(g3) * 0.62, half(g3) * 0.62]) for (const z of [-1.5, 0, 1.5]) { const p = town.covered.localToWorld(v3(x, 0, z)); land.solids.push([p.x, p.z, 1.5, 3]); }
  // The sides of the steps and the feet of the bridges are stone; only the steps themselves let you up.
  const flank = (o, x, hw, hd, top) => { const p = o.localToWorld(v3(x, 0, 0)), s = -p.z; if (top > bankY(s, Math.abs(p.x - mid(s)) - half(s), 1) + 0.3) land.walls.push([p.x, p.z, hw, hd, o.rotation.y, top]); };
  for (const sx of [-1, 1]) {
    for (let x = R1 + 0.6; x < 20; x += 1.1) flank(town.moon, sx * x, 0.55, 2.4, town.moonRise(sx * (x + 1.1)) - 0.45);
    flank(town.covered, sx * (CL / 2 - 2), 2.5, 2.9, 4.9); for (let e = 0.9; e < CE - 0.2; e += 1.1) flank(town.covered, sx * (CL / 2 + e), 0.55, 2.2, coverStep(e + 1.1) - 0.4);
    // and nobody steps through the railing where it is low
    for (const sz of [-1, 1]) for (const [o, x, z, w] of [[town.moon, sx * 18.2, sz * 2.24, 2.4], [town.covered, sx * (CL / 2 + CE / 2 + 1), sz * 2.06, CE / 2 - 1]]) { const p = o.localToWorld(v3(x, 0, z)); land.walls.push([p.x, p.z, w, 0.12, o.rotation.y]); }
  }
  for (const [o, long, w] of [[town.moon, 21.4, 2.9], [town.covered, CL / 2 + CE + 0.5, 3.1]]) for (let x = -long; x <= long; x += 2) { const p = o.localToWorld(v3(x, 0, 0)); land.take(p.x, p.z, w); }
  // Where you can stand: bridges, the pavilion, jetties. Each answers with a height, or nothing.
  const deck = (o, w, h) => { const q = v3(); return (x, z) => { o.worldToLocal(q.set(x, 0, z)); return h(q.x, q.z, w); }; };
  town.floors.push({ s: g1, r: 24, steps: true, fn: deck(town.moon, 2.1, (x, z, w) => (Math.abs(z) < w && Math.abs(x) < stair.out ? town.moonTop(x) : null)) });
  town.floors.push({ s: g3, r: 30, steps: (x, z) => Math.abs(town.covered.worldToLocal(v3(x, 0, z)).x) > CL / 2, fn: deck(town.covered, 1.95, (x, z, w) => { const e = Math.abs(x) - CL / 2; return Math.abs(z) < w && e < CE ? coverStep(e) : null; }) });
  const cars = built(`if (vP > 6.5) { col = vec3(1.0, 0.86, 0.55); glow = vec3(1.0, 0.6, 0.2) * 0.6; lit = 0.0; }`);
  town.train = new THREE.Mesh(train(), cars); town.train.name = 'train'; town.train.position.set(-400, 10.55, 0); town.train.visible = false; town.viaduct.add(town.train);

  // A pavilion on a rock in the river, and a pagoda that can be seen from everywhere in autumn.
  const pav = new Build(); pavilion(pav, 2.1, 2.9, 6, 2); const pg = onBank(66, -2.4, -1); town.pavilion = put(pav.geo(), pg.x, 0.55, pg.z, -0.31, 1, 'pavilion'); town.floors.push({ s: 66, r: 5, fn: (x, z) => (Math.hypot(x - pg.x, z - pg.z) < 2.5 ? 0.67 : null) });
  land.take(pg.x, pg.z, 3.1);
  const pag = new Build(), bell = pagoda(pag), pp = onBank(272, 30, 1), tb = new Build(), ground = (x) => groundAt(pp.x + x, pp.z) - pp.y, T0 = terrace(tb, ground, half(272) + 30 - (pathD(272) + half(272)) - 0.8), TH = pp.y + TERRACE.h;
  town.pagoda = put(pag.geo(), pp.x, TH, pp.z, Math.PI / 8, 1.15, 'pagoda'); town.court = put(tb.geo(), pp.x, pp.y, pp.z, 0, 1, 'terrace'); town.burner = v3(...T0.burner).add(pp);
  land.solids.push([pp.x, pp.z, 3.95], [pp.x, pp.z, TERRACE.r - 0.1, TH - 0.62]); land.solids.push([pp.x + T0.burner[0], pp.z + T0.burner[2], 0.6]); land.take(pp.x + T0.burner[0], pp.z + T0.burner[2], 1.2); land.take(pp.x, pp.z, 7.4); yard(pp.x, pp.z, 9.2); yard(pp.x - 5, pp.z, 8);
  for (const s of [-1, 1]) { land.walls.push([pp.x - (TERRACE.r + T0.end) / 2, pp.z + s * (TERRACE.w + 0.17), (T0.end - TERRACE.r) / 2 + 0.1, 0.17, 0]); land.solids.push([pp.x - T0.end - 1.05, pp.z + s * 2.5, 0.75]); land.take(pp.x - T0.end - 1, pp.z + s * 2.5, 1.2); }
  for (let x = -TERRACE.r; x > -(30 - pathD(272)); x -= 1.6) land.take(pp.x + x, pp.z, 2.0);
  // the balustrade holds you in, but for the head of the stair
  for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU, x = Math.cos(a) * (TERRACE.r + 0.1), z = Math.sin(a) * (TERRACE.r + 0.1); if (x < 0 && Math.abs(z) < TERRACE.w + 0.5) continue; land.walls.push([pp.x + x, pp.z + z, 0.12, 0.78, -a]); }
  town.floors.push({ s: 272, r: 16, steps: (x) => pp.x - x > TERRACE.r, fn: (x, z) => { const dx = pp.x - x, dz = z - pp.z; if (Math.hypot(dx, dz) < TERRACE.r + 0.15) return TH; if (dx > 0 && dx < T0.end && Math.abs(dz) < TERRACE.w) return TH - T0.up * Math.min(T0.N, 1 + Math.floor((dx - TERRACE.r) / TERRACE.run)); return null; } });
  town.belfry = new THREE.Group(); town.belfry.position.set(0, bell[0] + bell[1] - 0.36, 0); town.pagoda.add(town.belfry);

  // Everyday things along the paths.
  const shape = (fn) => { const B = new Build(); fn(B); return B.geo(); }, face = (s, side) => (side > 0 ? Math.PI / 2 : -Math.PI / 2) - heading(s);
  const spot = (geo, s, d, side, turn = 0, sc = 1, name = 'thing', solid = 0) => { const w = { stall: 1.9, laundry: 2.2, hay: 1.1, gateway: 2.6 }[name] || 0.5, p = onBank(s, d, side);
    // Loose things look for a place of their own; stalls and gates stand where they are meant to.
    if (name !== 'stall' && name !== 'gateway') for (let k = 1; k < 40 && (!land.free(p.x, p.z, w) || land.walls.some((q) => inWall(q, p.x, p.z, w * 0.8))); k++) { s += (k % 2 ? 1 : -1) * k * 0.6; onBank(s, d, side, p); }
    if (solid) land.solids.push([p.x, p.z, solid]); land.take(p.x, p.z, w); return put(geo, p.x, p.y - 0.02, p.z, turn, sc, name); };
  const fruits = [['#e8772e', '#d8402c', '#f2b632'], ['#7fae4a', '#d8402c', '#e7d36a'], ['#b8475f', '#e8772e', '#7fae4a']], cloths = ['#c9483a', '#3f7f86', '#d79a35', '#5a6fa0'];
  const stalls = cloths.map((c, i) => shape((B) => stall(B, c, fruits[i % 3])));
  [[134, -1], [140, 1], [147, -1], [156, -1], [163, 1], [178, -1], [186, 1], [240, -1], [247, -1], [256, 1]].forEach(([s, side], i) => spot(stalls[i % 4], s, pathD(s) + 2.6, side, face(s, side) + Math.PI, 1, 'stall', 1.3));
  const gw = shape(gateway); for (const [s, side] of [[230, -1], [236, 1], [350, -1]]) spot(gw, s, pathD(s), side, -heading(s), 1, 'gateway');
  const lampG = shape(stoneLamp); for (let i = 0; i < 30; i++) { const s = -8 + i * 14 + rng() * 5, side = i % 2 ? 1 : -1; if (Math.abs(s - g1) < 8 || Math.abs(s - g3) < 10) continue; spot(lampG, s, pathD(s) - 1.7, side, rng(), 1, 'lamp', 0.3); }
  for (const [o, x] of [[town.moon, 20.2], [town.covered, CL / 2 + 8.6]]) for (const sx of [-1, 1]) for (const z of [-2.7, 2.7]) { const p = o.localToWorld(v3(sx * x, 0, z)), s = -p.z, side = Math.sign(p.x - mid(s)); spot(lampG, s, Math.abs(p.x - mid(s)) - half(s), side, 0, 1.1, 'lamp', 0.3); }
  const hay = shape(haystack); for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1; spot(hay, 224 + rng() * 92, 12 + rng() * 7, side, 0, 0.8 + rng() * 0.5, 'hay', 1); }
  const flags = ['#c93a28', '#3f7f86', '#e0ab45', '#3f5f88'].map((c, k) => shape((B) => banner(B, c, k))); for (let i = 0; i < 18; i++) { const s = i < 11 ? 126 + i * 7.6 : 228 + (i - 11) * 12, side = i % 2 ? 1 : -1; spot(flags[i % 4], s, pathD(s) + 1.6 + rng(), side, face(s, side) + (side > 0 ? 0 : Math.PI) + rng() * 0.5, 0.9 + rng() * 0.25, 'banner', 0.2); }
  const wash = shape(laundry); for (const [s, side] of [[72, 1], [250, 1], [268, -1], [300, 1]]) spot(wash, s, 11.5, side, 0.4 + rng(), 1, 'laundry');
  const pier = shape(jetty); for (const [s, side] of [[36, -1], [91, 1], [126, 1], [236, -1], [298, -1]]) {
    const p = onBank(s, 0.4, side), y = Math.max(0.42, bankY(s, 3.0, side) + 0.06), o = put(pier, p.x, y, p.z, face(s, side) + Math.PI, 1, 'jetty'); o.updateMatrixWorld();
    for (let z = PIER.from; z <= PIER.to; z += 1.2) { const q = o.localToWorld(v3(0, 0, z)); land.take(q.x, q.z, 1.1); } town.floors.push({ s, r: 6, fn: deck(o, PIER.w, (x, z, w) => (Math.abs(x) < w && z > PIER.from && z < PIER.to ? y : null)) });
  }
  // The water wheel. The frame stands still; the wheel turns on it, the way the river goes.
  const wg = onBank(243, -1.2, 1), wy = 1.25, wr = 0.3 - heading(243), shore = groundAt(wg.x + 4.8 * Math.cos(wr), wg.z - 4.8 * Math.sin(wr)) - wy; town.wheel = put(wheelGeo(), wg.x, wy, wg.z, wr, 1, 'wheel'); town.wheel.rotation.order = 'YXZ'; put(wheelFrame(shore), wg.x, wy, wg.z, wr, 1, 'wheelframe'); put(wheelWater(shore), wg.x, wy, wg.z, wr, 1, 'wheelwater', built('own = max(wet(vW), 0.5);'));
  for (const x of [-1, 0.2, 1, 2.4, 3.9, 4.85]) { const c = [wg.x + x * Math.cos(wr), wg.z - x * Math.sin(wr)]; land.take(c[0], c[1], x < 2 ? 2.6 : 1); land.solids.push([c[0], c[1], x < 2 ? 0.75 : x > 4 ? 0.72 : 0.4]); }
  for (const [s, off] of [[34, -6.1], [94.4, 7.4], [124, 7.8], [238, -6.6], [231, -6.6], [245, -6.6], [262, 7.0], [255, 7.0], [269, 7.0], [296, -7.8], [374, -6.4], [199, 3.4]]) land.take(mid(s) + off, -s, 2.6);
  const stone = painter({ frag: `float g = ageAt(vW.z); vec4 q = nz(vW.xz * 0.21 + vW.y * 0.17), cs = nz(vec2(dot(vW.xz, normalize(vec2(-N.z, N.x) + 1e-4)) * 0.55, vW.y * 0.2 + q.r * 0.12));
    col = mix(vec3(0.66, 0.67, 0.64), vec3(0.43, 0.49, 0.52), q.r * 0.7 + 0.3 * cs.a) * vC; col *= 0.72 + 0.42 * smoothstep(-0.2, 0.75, N.y); col = mix(col, mix(vec3(0.42, 0.56, 0.34), vec3(0.62, 0.55, 0.3), smoothstep(1.4, 2.0, g)), smoothstep(0.45, 0.95, N.y + (q.g - 0.5) * 0.9) * 0.6 * smoothstep(2.9, 2.4, g));
    col = mix(col, vec3(0.95, 0.97, 1.0), smoothstep(2.4, 2.9, g) * smoothstep(0.3, 0.6, N.y + (q.g - 0.5) * 0.5)); col *= 0.7 + 0.3 * smoothstep(0.0, 0.16, vW.y); line = smoothstep(0.62, 0.78, cs.a) * 0.5 * smoothstep(0.95, 0.5, N.y); line = max(line, smoothstep(0.72, 0.84, q.b) * 0.3);` });
  [3, 8, 21].forEach((seed) => { const g = boulder(seed), n = 60, m = new THREE.InstancedMesh(g, stone, n), c = new THREE.Color(), r2 = mulberry32(seed + 700); for (let i = 0; i < n; i++) { let s = -30 + rng() * 440, d; const side = rng() < 0.5 ? -1 : 1, big = rng() < 0.16; d = big ? 9 + rng() * 14 : -1.4 + rng() * 2.4; let k = big ? 1 + rng() * 1.5 : 0.25 + rng() * 0.75; const p = onBank(s, d, side);
    // Not through a landing stage, a cart, a house, a boat or a bridge, and not on the path.
    for (let t = 0; t < 14 && (!land.free(p.x, p.z, k * 1.25) || Math.abs(d - pathD(s)) < 1.3 + k || Math.abs(d - fenceD(s, side)) < 0.4 + k * 1.3); t++) { s += (r2() - 0.5) * 16; if (big) d = 9 + r2() * 12; onBank(s, d, side, p); if (t === 13) k = 0.0001; } if (k > 0.3) land.take(p.x, p.z, k);
    m.setMatrixAt(i, M.compose(v3(p.x, Math.max(-0.25, p.y - 0.12 * k), p.z), Q.setFromAxisAngle(UP, rng() * TAU), v3(k * 1.2, k, k))); const t = 0.85 + rng() * 0.3; m.setColorAt(i, c.setRGB(t, t, t)); if (k > 0.55) land.solids.push([p.x, p.z, k * 0.85]); } m.frustumCulled = false; m.name = 'rocks'; land.far.add(m); });

  // Boats, some moored, some drifting.
  const boatA = sampan(), boatB = sampan({ canopy: false }), boatC = sampan({ canopy: false, man: true });
  const boat = (geo, s, off, turn, name = 'boat', drift = 0) => { const o = put(geo, mid(s) + off, 0.05, -s, turn, 1, name); town.movers.push({ o, s, off, turn, drift, t: rng() * 9 }); town.hulls.push({ o, l: 2.75, w: 0.72 }); return o; };
  town.boats = [boat(boatA, 34, -6.1, 1.42), boat(boatB, 94.4, 7.4, 1.7), boat(boatA, 124, 7.8, 1.4), boat(boatA, 238, -6.6, 1.7, 'boat', 0.25), boat(boatA, 262, 7.0, 1.2, 'boat', 0.2), boat(boatB, 296, -7.8, 1.5)];
  town.fisher = boat(boatC, 374, -6.4, 2.2, 'fisher');

  town.update = (dt, t) => {
    for (const m of town.movers) { const s = m.s + (m.drift ? 7 * Math.sin(t * 0.045 * m.drift * 4 + m.t) : 0); m.o.position.set(mid(s) + m.off, 0.05 + 0.025 * Math.sin(t * 0.9 + m.t), -s); m.o.rotation.set(0.02 * Math.sin(t * 0.7 + m.t), m.turn - heading(s) + 0.05 * Math.sin(t * 0.23 + m.t), 0.018 * Math.sin(t * 0.8 + m.t * 2)); }
    if (town.train.visible) { town.trainX += 30 * dt; town.train.position.x = town.trainX; if (town.trainX > 190) town.train.visible = false; }
    LAMP.value = 0.92 + 0.08 * Math.sin(t * 5.1) * Math.sin(t * 2.3);
  };
  town.sendTrain = () => { town.trainX = -150; town.train.visible = true; };
  return town;
}
