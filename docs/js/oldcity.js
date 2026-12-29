// The city, as it was a thousand years ago: shop houses behind the garden wall, wine towers with a
// gallery round every floor, watchtowers, a gate on a wall, roofs behind roofs until the mist takes
// them. Few kinds, drawn many times over.
import * as THREE from 'three';
import { Build, UP, v3 } from './shape.js';
import { PALE, PART, RED, STONE, TILE, WALL, lantern } from './parts.js';
import { eaves } from './market.js';
import { heading, onBank } from './land.js';
import { lerp, mulberry32 } from './util.js';

const TAU = Math.PI * 2, BEAM = '#7a3428', DARK = '#5a3428';

// ---- a roof over a rectangle: it hollows on the way up, and its corners turn towards the sky ----
// w, d: the walls below. over: how far the eave reaches out. up to u = to: 1 is the whole roof, less is
// a skirt round the storey above. ridge: how long the top is.
export function hip(B, w, d, y, rise, over, { ridge = 0.5, to = 1, M = 6, N = 4, curl = 0.55, tips = true, hex = TILE } = {}) {
  const W = w / 2 + over, D = d / 2 + over, R = (w / 2) * ridge, P = (u, side, t) => { const hw = lerp(W, R, u), hd = lerp(D, 0.02, u), e = Math.pow(Math.abs(t), 5), l = curl * Math.pow(1 - u, 3.2) * e, k = 1 + 0.035 * e * Math.pow(1 - u, 4), x = side % 2 ? (side === 1 ? hw : -hw) * k : hw * t * k, z = side % 2 ? hd * t * k : (side === 0 ? hd : -hd) * k; return v3(x, y + rise * Math.pow(u, 1.45) + l, z); };
  B.use(hex, PART.roof); for (let s = 0; s < 4; s++) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const u0 = (i / N) * to, u1 = ((i + 1) / N) * to, t0 = -1 + (2 * j) / M, t1 = -1 + (2 * (j + 1)) / M, f = s === 0 || s === 3 ? 1 : -1, a = P(u0, s, f * t0), b = P(u0, s, f * t1), c = P(u1, s, f * t1), e = P(u1, s, f * t0), L = (s % 2 ? D : W) / M / 0.62; quadUV(B, a, b, c, e, j * L, (j + 1) * L); }
  // the underside, the hips and the ridge
  B.use('#6b3a2c'); for (let s = 0; s < 4; s++) for (let j = 0; j < M; j++) { const t0 = -1 + (2 * j) / M, t1 = -1 + (2 * (j + 1)) / M, f = s === 0 || s === 3 ? 1 : -1, a = P(0, s, f * t0), b = P(0, s, f * t1), dn = (p) => p.clone().setY(p.y - 0.1), inn = (p) => v3(p.x * (1 - (over / W) * 0.9), y + 0.02, p.z * (1 - (over / D) * 0.9)); B.quad(b, a, dn(a), dn(b)).quad(dn(b), dn(a), inn(a), inn(b)); }
  if (tips) for (const sx of [0, 2]) for (const f of [-1, 1]) { const q = [0, 0.18, 0.5, 1].map((u) => P(u * to, sx, f).add(v3(0, 0.05, 0))), o = q[0].clone().sub(q[1]).setY(0).normalize(); B.use(hex).sweep([q[0].clone().addScaledVector(o, 0.32).add(v3(0, 0.3, 0)), ...q], [0.045, 0.085, 0.085, 0.08, 0.08], 5, { sub: 2 }); }
  if (to === 1) { const top = y + rise; B.use(hex).box(0, top - 0.06, 0, R * 2 + 0.2, 0.26, 0.2); for (const s of [-1, 1]) B.sweep([v3(s * (R - 0.1), top + 0.12, 0), v3(s * (R + 0.12), top + 0.34, 0), v3(s * (R + 0.02), top + 0.72, 0), v3(s * (R - 0.2), top + 0.78, 0)], [0.13, 0.13, 0.08, 0.02], 6, { sub: 2 }); }
}
function quadUV(B, a, b, c, d, u0, u1) { const n = v3().subVectors(b, a).cross(v3().subVectors(d, a)).normalize(), i = B.vert(a, n, u0, 0); B.vert(b, n, u1, 0); B.vert(c, n, u1, 0.4); B.vert(d, n, u0, 0.4); B.i.push(i, i + 1, i + 2, i, i + 2, i + 3); }

// ---- one storey: posts, walls of lattice between them, a rail in front ----
function storey(B, w, d, y, h, { nx = 5, nz = 4, rail = true, lit = 0.3, wall = WALL, open = false, seed = 1, posts = RED } = {}) {
  const r = mulberry32(seed), g = 0.95; B.use(wall).box(0, y, 0, w - g * 2, h, d - g * 2);
  for (const [n, L, D, ry] of [[nx, w, d, 0], [nx, w, d, Math.PI], [nz, d, w, Math.PI / 2], [nz, d, w, -Math.PI / 2]]) B.at(0, y, 0, ry, () => {
    const z = D / 2 - g + 0.03, W = L - g * 2, bw = W / n; for (let i = 0; i < n; i++) { const x = -W / 2 + (i + 0.5) * bw, on = r() < lit, k = Math.max(1, Math.round(bw / 0.95)); B.use(on ? '#ffbe62' : '#6b3a2c', on ? PART.lamp : PART.lattice); if (on) { B.quad(v3(x - bw * 0.42, 0.75, z), v3(x + bw * 0.42, 0.75, z), v3(x + bw * 0.42, h - 0.55, z), v3(x - bw * 0.42, h - 0.55, z), 0.25, 1); B.use('#6b3a2c'); for (let j = 1; j < 4; j++) B.box(x - bw * 0.42 + (j / 4) * bw * 0.84, 0.75, z + 0.015, 0.035, h - 1.3, 0.02); B.box(x, 0.75 + (h - 1.3) * 0.62, z + 0.015, bw * 0.84, 0.035, 0.02); } else if (open && i === Math.floor(n / 2)) B.use('#3a2620').quad(v3(x - bw * 0.42, 0, z), v3(x + bw * 0.42, 0, z), v3(x + bw * 0.42, h - 0.55, z), v3(x - bw * 0.42, h - 0.55, z)); else B.quad(v3(x - bw * 0.42, 0.55, z), v3(x + bw * 0.42, 0.55, z), v3(x + bw * 0.42, h - 0.55, z), v3(x - bw * 0.42, h - 0.55, z), k, Math.max(1, Math.round((h - 1.1) / 0.95))); }
    B.use(BEAM).box(0, h - 0.42, z + 0.03, W + 0.1, 0.16, 0.12); const e = D / 2 - 0.12, m = Math.max(2, Math.round(n * 0.75)); for (let i = 0; i <= m; i++) { const x = -(L / 2 - 0.12) + (i / m) * (L - 0.24); B.use(posts).tube(v3(x, 0, e), v3(x, h, e), 0.115, 0.105, 7).use(PALE).box(x, 0, e, 0.34, 0.12, 0.34); } B.use(posts).box(0, h - 0.24, e, L - 0.1, 0.2, 0.16);
    if (rail) { B.box(0, 0.88, e, L - 0.2, 0.07, 0.09).box(0, 0.3, e, L - 0.2, 0.05, 0.06); const c = Math.round(L / 0.55); for (let i = 1; i < c; i++) B.box(-L / 2 + (i / c) * L, 0.3, e, 0.045, 0.6, 0.045); }
  });
}
const floorSlab = (B, w, d, y) => B.use(DARK, PART.plank).box(0, y - 0.16, 0, w + 0.1, 0.16, d + 0.1);
const base = (B, w, d) => B.use(STONE, PART.stone).box(0, -3, 0, w + 1.0, 3.35, d + 1.0).use(PALE, PART.slab).box(0, 0.35, 0, w + 1.2, 0.12, d + 1.2);

// ---- the kinds: how wide, how deep, and how to build them ----
const KINDS = {
  // a shop below, a family above
  shop: [9.5, 7.6, (B) => { base(B, 9.5, 7.6); storey(B, 9.5, 7.6, 0.47, 3.2, { rail: false, open: true, lit: 0.2, seed: 3 }); hip(B, 8.4, 6.5, 3.62, 1.5, 1.5, { to: 0.36, curl: 0.4 }); floorSlab(B, 8.4, 6.5, 4.24); storey(B, 8.4, 6.5, 4.24, 2.9, { seed: 8, lit: 0.35 }); hip(B, 8.4, 6.5, 7.1, 2.5, 1.25, { ridge: 0.6 }); for (const s of [-1, 1]) lantern(B, s * 2.1, 2.9, 4.35, 1.1); }],
  // long, low and white, with a plain gabled roof
  hall: [12, 7, (B) => { base(B, 12, 7); B.use(WALL).box(0, 0.47, 0, 12, 3.6, 7); for (let i = 0; i < 5; i++) for (const s of [0, Math.PI]) B.at(0, 0, 0, s, () => B.use(i === 2 ? '#7a3428' : '#6b3a2c', i === 2 ? PART.plank : PART.lattice).quad(v3(-5 + i * 2.25 - 0.1, i === 2 ? 0.5 : 1.3, 3.53), v3(-3.6 + i * 2.25 - 0.1, i === 2 ? 0.5 : 1.3, 3.53), v3(-3.6 + i * 2.25 - 0.1, 3.0, 3.53), v3(-5 + i * 2.25 - 0.1, 3.0, 3.53), 2, 2)); hip(B, 12, 7, 4.0, 2.7, 1.0, { ridge: 0.72, curl: 0.35 }); }],
  // three floors of wine and singing
  inn: [11.5, 9.4, (B) => { base(B, 11.5, 9.4); let y = 0.47, w = 11.5, d = 9.4; [3.6, 3.2, 3.0].forEach((h, i) => { if (i) floorSlab(B, w, d, y); storey(B, w, d, y, h, { nx: 6, nz: 5, rail: i > 0, open: !i, lit: 0.42, seed: 11 + i }); y += h; const last = i === 2; hip(B, w - (last ? 0 : 1.2), d - (last ? 0 : 1.2), y - 0.06, last ? 3.2 : 1.7, last ? 1.5 : 1.9, last ? { ridge: 0.5, curl: 0.75 } : { to: 0.38, curl: 0.55 }); if (!last) { y += 0.62; w -= 1.2; d -= 1.2; } }); for (const s of [-1, 1]) for (const [yy, z] of [[3.1, 5.4], [6.9, 4.9]]) for (const q of [0.42, 0.86]) lantern(B, s * 5 * q, yy, z, 1.0); }],
  // five floors, each smaller than the last: from here they watch for fires
  watch: [8.6, 8.6, (B) => { base(B, 8.6, 8.6); let y = 0.47, w = 8.6; for (let i = 0; i < 5; i++) { const h = 3.4 - i * 0.16, last = i === 4; if (i) floorSlab(B, w, w, y); storey(B, w, w, y, h, { nx: 4, nz: 4, rail: i > 0, open: !i, lit: 0.36, seed: 21 + i }); y += h; const next = w - 0.95; hip(B, last ? w : next, last ? w : next, y - 0.06, last ? 3.4 : 1.4, last ? 1.4 : 1.7, last ? { ridge: 0.06, curl: 0.8 } : { to: 0.36, curl: 0.5 }); if (!last) { y += 0.48; w = next; } else B.use('#d8a63a').ball(0, y + 3.65, 0, 0.3, { seg: 10 }).tube(v3(0, y + 3.8, 0), v3(0, y + 4.8, 0), 0.08, 0.015, 7); } }],
  // the city gate: an arch in a thick wall, and a hall on top of it
  gate: [30, 9, (B) => {
    const H = 7.2, w = 30, z0 = 4.5, n = 12, r = 2.1, spring = 2.6; B.use('#a9a497', PART.stone); for (const s of [-1, 1]) B.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => { const P = (k) => v3(Math.cos(Math.PI * (k / n)) * r, spring + Math.sin(Math.PI * (k / n)) * r, z0); B.wall(v3(-w / 2 - 0.5, -3, z0 + 0.9), v3(-r, -3, z0 + 0.9), v3(-r, H, z0), v3(-w / 2, H, z0), 0.6).wall(v3(r, -3, z0 + 0.9), v3(w / 2 + 0.5, -3, z0 + 0.9), v3(w / 2, H, z0), v3(r, H, z0), 0.6); for (let k = 0; k < n; k++) { const a = P(k), b = P(k + 1); B.wall(b, a, v3(a.x, H, z0), v3(b.x, H, z0), 0.6); } });
    B.use('#6f6a60', PART.stone); for (let k = 0; k < n; k++) { const a0 = Math.PI * (k / n), a1 = Math.PI * ((k + 1) / n), A = (a, z) => v3(Math.cos(a) * r, spring + Math.sin(a) * r, z); B.quad(A(a0, -z0), A(a0, z0), A(a1, z0), A(a1, -z0)); } for (const s of [-1, 1]) B.quad(v3(s * r, -3, -s * z0), v3(s * r, -3, s * z0), v3(s * r, spring, s * z0), v3(s * r, spring, -s * z0), 3, 2);
    B.use(PALE, PART.slab).box(0, H - 0.02, 0, w, 0.2, z0 * 2 + 0.3); B.use('#a9a497', PART.stone); for (const s of [-1, 1]) for (let i = 0; i < 20; i++) B.box(-w / 2 + 0.75 + i * 1.5, H + 0.18, s * (z0 - 0.1), 0.95, 0.95, 0.4);
    B.at(0, H - 0.2, 0, 0, () => { storey(B, 17, 6.8, 0.4, 3.4, { nx: 7, nz: 3, open: true, seed: 31 }); hip(B, 15.6, 5.6, 3.74, 1.5, 2.0, { to: 0.36 }); floorSlab(B, 15.6, 5.6, 4.36); storey(B, 15.6, 5.6, 4.36, 2.9, { nx: 7, nz: 3, seed: 37, lit: 0.4 }); hip(B, 15.6, 5.6, 7.2, 3.2, 1.7, { ridge: 0.7, curl: 0.8 }); });
  }],
};

export function createOldCity(land, built, gate2) {
  const rng = mulberry32(1127), mat = built('', { pop: 2, popF: 46, popB: 24 }), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), lots = new Map(), C = { tall: null };
  const add = (kind, s, d, side, sc = 1, turn = 0, sink = 0) => { const p = onBank(s, d, side), ry = (side > 0 ? -Math.PI / 2 : Math.PI / 2) - heading(s) + turn, k = kind + ':' + side, [w, l] = KINDS[kind]; if ([[0, 0], [-1, -1], [1, -1], [-1, 1], [1, 1]].some(([i, j]) => { const a = i * w * sc * 0.45, b = j * l * sc * 0.45, x = p.x + a * Math.cos(ry) + b * Math.sin(ry), z = p.z - a * Math.sin(ry) + b * Math.cos(ry); return land.peaks.some(([X, Z, R]) => Math.hypot(X - x, Z - z) < R * 0.92); })) return [p, ry];      // no house grows out of a rock
    if (!lots.has(k)) lots.set(k, []); lots.get(k).push(M.compose(v3(p.x, p.y - 0.25 - sink, p.z), Q.setFromAxisAngle(UP, ry), v3(sc, sc, sc)).clone()); return [p, ry]; };
  // Rows behind rows, with streets between. The further back, the taller, so that each looks over the one before.
  const ROWS = [[31.5, ['shop', 'hall', 'shop', 'inn', 'shop'], 1], [43, ['inn', 'shop', 'hall', 'shop'], 1.08], [56, ['shop', 'watch', 'inn', 'hall'], 1.2], [72, ['inn', 'shop', 'watch', 'inn'], 1.35], [92, ['watch', 'inn', 'inn'], 1.6], [116, ['inn', 'watch'], 1.9]];
  for (const side of [-1, 1]) ROWS.forEach(([d, set, sc], r) => {
    let s = 129 + rng() * 5 - r * 1.5, i = Math.floor(rng() * set.length); while (s < gate2 - 9) {
      let kind = set[i++ % set.length]; const w = KINDS[kind][0] * sc; if (side < 0 && r === 0 && !C.tall && s > 160 && s + w < 192) kind = 'inn'; const W = KINDS[kind][0] * sc, c = s + W / 2; if (c + W / 2 > gate2 - 5.5) break; const g = 1.6 + rng() * 2.6 + (rng() < 0.22 ? 5 : 0);
      if (side > 0 && r === 3 && Math.abs(c - 168) < 24) { s += W + g; continue; }                      // the gate stands here
      const [p, ry] = add(kind, c, d + rng() * 1.6, side, sc * (0.95 + rng() * 0.1), (rng() - 0.5) * 0.08); if (kind === 'inn' && side < 0 && r === 0 && !C.tall && c > 158) C.tall = { s: c, x: p.x + Math.sin(ry) * 3.4, y: p.y - 0.25 + 0.47 + 3.6 + 0.62 + 3.2 + 0.62 + 1.5, z: p.z + Math.cos(ry) * 3.4, ry }; s += W + g;
    }
  });
  add('gate', 168, 73, 1, 1.25);
  // and beyond the long bridge, the last few before the fields begin
  for (const side of [-1, 1]) { add('shop', gate2 + 12, 46, side); add('hall', gate2 + 13, 62, side, 1.1); add('inn', gate2 + 17, 80, side, 1.3); }
  const geo = {}; for (const [k, L] of lots) { const [kind, side] = k.split(':'); geo[kind] ??= (() => { const B = new Build(); KINDS[kind][2](B); return B.geo(); })(); const m = new THREE.InstancedMesh(geo[kind], mat, L.length); L.forEach((q, i) => m.setMatrixAt(i, q)); m.computeBoundingSphere(); m.name = 'city'; (+side > 0 ? land.near : land.far).add(m); land.bins.push([m, 118, 240]); }
  C.count = [...lots].map(([k, L]) => [k, L.length, geo[k.split(':')[0]].index.count / 3]); return C;
}
