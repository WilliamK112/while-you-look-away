// Three bridges, which are also the doors between the ages.
import { Build, v3 } from './shape.js';
import { PART, PALE, RED, STONE, TILE, WOOD, lantern, lion, ridges, roof } from './parts.js';
import { clamp, lerp } from './util.js';

const TAU = Math.PI * 2;

// ---- the first: half a moon of stone; the river draws the other half ----
// You climb it by a stair, one step at a time: short steps where it is steep, longer ones towards the
// foot and the crown, the way old masons cut them. left, right: how high the ground is at either end.
export function moonStair(left, right, { out = 20.6, top = 8.5, flat = 1.0, rise = 0.158 } = {}) {
  const bell = (x) => 0.5 + 0.5 * Math.cos(Math.PI * clamp((Math.abs(x) - flat) / (out - flat))), foot = (x) => (x < 0 ? left : right), N = (x) => Math.round((top - foot(x)) / rise);
  return {
    out, top, crest: (x) => lerp(foot(x), top, bell(x)),
    step: (x) => { const n = N(x); return foot(x) + ((top - foot(x)) * Math.min(n, Math.floor(bell(x) * n + 0.5))) / n; },
    // Where each step begins and how high it is, from the foot up.
    steps: (sx) => { const n = N(sx), at = (i) => flat + (Math.acos(clamp((2 * (i - 0.5)) / n - 1, -1, 1)) / Math.PI) * (out - flat); return Array.from({ length: n }, (_, k) => ({ x0: sx * at(k + 1), x1: k + 1 < n ? sx * at(k + 2) : 0, y: foot(sx) + ((top - foot(sx)) * (k + 1)) / n, h: (top - foot(sx)) / n })); },
  };
}
export function moonBridge(R, ry, S, wide = 2.35) {
  const B = new Build().use(STONE, PART.stone), n = 44, out = S.out, under = (x) => S.crest(x) - 0.12, A = (a, k = 0) => [Math.cos(a) * (R + k), Math.sin(a) * (ry + k)];
  for (const sz of [1, -1]) {
    const z = sz * wide, P = (x, y, o = 0) => v3(x, y, z + sz * o), put = (q, uw, uh) => { if (sz < 0) q.reverse(); return uw ? B.quad(...q, uw, uh) : B.wall(...q, 0.62); };
    for (let i = 0; i < n; i++) {
      const [x0, y0] = A(Math.PI * (i / n)), [x1, y1] = A(Math.PI * ((i + 1) / n)); put([P(x1, y1 - 0.02), P(x0, y0 - 0.02), P(x0, under(x0)), P(x1, under(x1))]);
    }
    // the ring of cut stones round the arch, each a block of its own, every other one a little longer
    const m = 29; for (let i = 0; i < m; i++) {
      const g = 0.006, a0 = Math.PI * (i / m) + g, a1 = Math.PI * ((i + 1) / m) - g, k = i % 2 ? 0.62 : 0.76, o = i % 2 ? 0.07 : 0.1, [xa, ya] = A(a0), [xb, yb] = A(a1), [xc, yc] = A(a1, k), [xd, yd] = A(a0, k), t = 0.94 + 0.1 * ((i * 7) % 5) / 5;
      B.use(PALE); B.col = B.col.map((c) => c * t); put([P(xb, yb, o), P(xa, ya, o), P(xd, yd, o), P(xc, yc, o)], 0.9, 0.4); put([P(xc, yc, o), P(xd, yd, o), P(xd, yd, 0), P(xc, yc, 0)], 0.9, 0.1); put([P(xa, ya, o), P(xa, ya, 0), P(xd, yd, 0), P(xd, yd, o)], 0.1, 0.4); put([P(xb, yb, 0), P(xb, yb, o), P(xc, yc, o), P(xc, yc, 0)], 0.1, 0.4);
    }
    // the keystone: a water beast that keeps the floods away
    B.use(PALE, PART.stone).box(0, ry - 0.12, z + sz * 0.12, 0.82, 0.86, 0.26); B.at(0, ry + 0.28, z + sz * 0.26, sz > 0 ? Math.PI : 0, () => { B.ball(0, 0, 0, 0.25, { sz: 0.9 }).ball(0, -0.1, -0.16, 0.16, { sx: 1.2, sy: 0.7 }); for (const s of [-1, 1]) B.ball(s * 0.11, 0.09, -0.18, 0.055, { seg: 8 }).sweep([v3(s * 0.12, 0.18, -0.02), v3(s * 0.2, 0.3, 0.02), v3(s * 0.17, 0.4, 0.08)], [0.05, 0.035, 0.012], 6, { sub: 2 }); });
    B.use(STONE, PART.stone); for (const sx of [-1, 1]) for (let i = 0; i < 12; i++) { const x0 = sx * lerp(R, out, i / 12), x1 = sx * lerp(R, out, (i + 1) / 12), q = [P(x0, -1.6), P(x1, -1.6), P(x1, under(x1)), P(x0, under(x0))]; if (sx < 0) q.reverse(); put(q); }
  }
  for (let i = 0; i < n; i++) { const [x0, y0] = A(Math.PI * (i / n)), [x1, y1] = A(Math.PI * ((i + 1) / n)); B.quad(v3(x0, y0, wide), v3(x0, y0, -wide), v3(x1, y1, -wide), v3(x1, y1, wide), 4, 0.5); }
  // the stair: every step a slab with its own edge
  for (const sx of [-1, 1]) for (const [i, q] of S.steps(sx).entries()) {
    const a = Math.min(Math.abs(q.x0), out - 0.02) + 0.025, b = Math.abs(q.x1), t = 0.95 + 0.09 * (((i * 13) % 7) / 7); B.use(i % 6 === 5 ? '#dcd6c8' : '#cbc5b6', PART.slab); B.col = B.col.map((c) => c * t); const P = (x, y, z) => v3(sx * x, y, z), w = wide - 0.1, y = q.y, lo = y - q.h - 0.03, Q = (...p) => { if (sx < 0) p.reverse(); B.quad(...p, 2.4, 1); };
    Q(P(b, y, w), P(a, y, w), P(a, y, -w), P(b, y, -w)); B.col = B.col.map((c) => c * 0.93); Q(P(a, y - 0.045, w), P(a, y - 0.045, -w), P(a, y, -w), P(a, y, w)); B.col = B.col.map((c) => c * 0.62); Q(P(a - 0.025, lo, w), P(a - 0.025, lo, -w), P(a - 0.025, y - 0.045, -w), P(a - 0.025, y - 0.045, w));
  }
  // the railing: posts with lotus buds, some with a small lion, slabs between them, a rail on little vases
  const gap = 1.5, K = Math.floor((out - 0.7) / gap);
  for (const sz of [-1, 1]) for (let j = -K; j <= K; j++) {
    const z = sz * (wide - 0.13), x = j * gap, y = S.crest(x), at = (q) => v3(q, S.crest(q), z);
    B.use(PALE, PART.stone).box(x, y - 0.3, z, 0.23, 1.32, 0.23).box(x, y + 0.98, z, 0.29, 0.06, 0.29);
    if (j % 4 === 0) B.at(x, y + 1.04, z, sz > 0 ? Math.PI : 0, () => lion(B, 0.44)); else B.at(x, y + 1.04, z, 0, () => B.lathe([[0.08, 0], [0.12, 0.03], [0.075, 0.075], [0.125, 0.15], [0.135, 0.21], [0.09, 0.31], [0.001, 0.37]], 9));
    if (j < K) for (const h of [0, 1]) { const a = at(x + (h ? gap / 2 : 0.115)), b = at(x + (h ? gap - 0.115 : gap / 2)); B.use(PALE).span(a, b, 0.09, 0.16, 0.56).span(a, b, 0.17, 0.72, 0.87).use(STONE, PART.stone).span(a, b, 0.34, -0.34, 0.15); B.use(PALE).span(v3(lerp(a.x, b.x, 0.12), lerp(a.y, b.y, 0.12) + 0.07, z), v3(lerp(a.x, b.x, 0.88), lerp(a.y, b.y, 0.88) + 0.07, z), 0.115, 0.17, 0.4); }
    if (j < K) for (const u of [0.3, 0.7]) { const q = at(x + gap * u); B.use(PALE).at(q.x, q.y + 0.55, z, 0, () => B.lathe([[0.045, 0], [0.075, 0.06], [0.035, 0.12], [0.06, 0.18]], 7)); }
  }
  // it ends in two drums of stone, and a lion on either side of the way
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (K * gap + 0.42), y = S.crest(x), z = sz * (wide - 0.13); B.use(PALE, PART.stone).at(x, y + 0.42, z, 0, () => B.lathe([[0.001, -0.09], [0.3, -0.09], [0.36, -0.06], [0.36, 0.06], [0.3, 0.09], [0.001, 0.09]], 20), 1, Math.PI / 2).ball(x, y + 0.42, z, 0.1, { sz: 1.5, seg: 8 }).box(x + sx * 0.12, y - 0.3, z, 0.95, 0.42, 0.26); }
  return B.geo();
}

// ---- the second: a long bridge on tall arches, straight from one bank to the other ----
export function longBridge(span = 200, H = 10.5) {
  const B = new Build().use('#aaa79d', PART.stone), bay = 13.2, n = Math.round(span / bay), z = 2.1;
  for (let i = -n / 2; i < n / 2; i++) {
    const cx = (i + 0.5) * bay, r = bay / 2 - 1.15, base = H - 1.7 - r, m = 18;
    for (const sz of [1, -1]) for (let k = 0; k < m; k++) {
      const a0 = Math.PI * (k / m), a1 = Math.PI * ((k + 1) / m), P = (a, q, o = 0) => v3(cx + Math.cos(a) * (r + q), base + Math.sin(a) * (r + q), sz * (z + o)), put = (q, w, h) => { if (sz < 0) q.reverse(); B.quad(...q, w, h); };
      const p0 = P(a0, 0), p1 = P(a1, 0); B.use('#aaa79d', PART.stone); put([p1, p0, v3(p0.x, H - 0.6, p0.z), v3(p1.x, H - 0.6, p1.z)], 0.8, 1.5); B.use(k % 2 ? PALE : '#c8c2b3'); put([P(a1, 0, 0.07), P(a0, 0, 0.07), P(a0, 0.5, 0.07), P(a1, 0.5, 0.07)], 1, 0.4); put([P(a1, 0.5, 0.07), P(a0, 0.5, 0.07), P(a0, 0.5), P(a1, 0.5)], 1, 0.1);
    }
    B.use('#aaa79d', PART.stone); for (let k = 0; k < m; k++) { const a0 = Math.PI * (k / m), a1 = Math.PI * ((k + 1) / m), P = (a, zz) => v3(cx + Math.cos(a) * r, base + Math.sin(a) * r, zz); B.quad(P(a0, z), P(a0, -z), P(a1, -z), P(a1, z), 3, 0.8); }
    B.box(cx + bay / 2, -3, 0, 2.3, H - 0.58 + 3, z * 2);
    // On every pier, a carved panel: a beast's face that drinks the flood, as on the old bridges.
    for (const sz of [-1, 1]) B.at(cx + bay / 2, H - 3.5, sz * (z + 0.02), sz > 0 ? 0 : Math.PI, () => { B.use(PALE).box(0, -0.1, 0.03, 1.62, 0.14, 0.12).box(0, 1.74, 0.03, 1.62, 0.14, 0.12).box(-0.76, 0, 0.03, 0.12, 1.78, 0.1).box(0.76, 0, 0.03, 0.12, 1.78, 0.1); B.use('#9a978e').ball(0, 0.92, 0.02, 0.5, { sz: 0.42, sy: 1.02, seg: 14 }).use(PALE).ball(0, 0.78, 0.2, 0.16, { sz: 0.8, sy: 0.7, seg: 10 }); for (const s of [-1, 1]) B.use(PALE).ball(s * 0.2, 1.08, 0.16, 0.1, { sz: 0.7, seg: 10 }).use('#4a4844').ball(s * 0.2, 1.07, 0.23, 0.04, { seg: 8 }).use(PALE).sweep([v3(s * 0.14, 1.26, 0.12), v3(s * 0.34, 1.34, 0.12), v3(s * 0.52, 1.24, 0.08), v3(s * 0.5, 1.1, 0.06)], [0.06, 0.06, 0.045, 0.015], 7, { sub: 3 }).sweep([v3(s * 0.12, 0.62, 0.18), v3(s * 0.32, 0.56, 0.16), v3(s * 0.5, 0.66, 0.1), v3(s * 0.58, 0.8, 0.05)], [0.045, 0.05, 0.035, 0.012], 7, { sub: 3 }); B.use('#6d6a63').sweep([v3(-0.24, 0.54, 0.17), v3(0, 0.46, 0.2), v3(0.24, 0.54, 0.17)], [0.03, 0.05, 0.03], 7, { sub: 3 }); });
    for (const sz of [-1, 1]) B.use('#b9b3a4', PART.stone).at(cx + bay / 2, -3, sz * z, 0, () => { const h = base + 2.4, q = [v3(-1.15, 0, 0), v3(0, 0, sz * 1.3), v3(0, h, sz * 1.3), v3(-1.15, h, 0)], p = [v3(0, 0, sz * 1.3), v3(1.15, 0, 0), v3(1.15, h, 0), v3(0, h, sz * 1.3)]; if (sz < 0) { q.reverse(); p.reverse(); } B.quad(...q, 1.7, h).quad(...p, 1.7, h); const t = [v3(-1.15, h, 0), v3(0, h, sz * 1.3), v3(1.15, h, 0)], c = v3(0, h + 0.7, 0); for (let e = 0; e < 2; e++) sz > 0 ? B.tri(t[e], t[e + 1], c) : B.tri(t[e + 1], t[e], c); });
  }
  B.use('#b9b3a4', PART.stone).box(0, H - 0.6, 0, span, 0.62, z * 2 + 0.7);
  const m = Math.round(span / 3.3); for (const sz of [-1, 1]) { const q = sz * (z + 0.2); B.use(PALE).box(0, H + 0.02, q, span, 0.52, 0.1).box(0, H + 0.72, q, span, 0.12, 0.17); for (let i = 0; i <= m; i++) { const x = (i / m - 0.5) * span; B.use(PALE).box(x, H, q, 0.24, 1.02, 0.24).ball(x, H + 1.13, q, 0.15, { seg: 6 }); } }
  return B.geo();
}

// ---- the third: a long wooden roof with lanterns under its eaves ----
export const COVER = { H: 6.2, rise: 0.2, run: 0.3, n: 28 };
export const coverStep = (e) => (e < 0 ? COVER.H : COVER.H - COVER.rise * (1 + Math.floor(e / COVER.run)));
export function coveredBridge(W) {
  const { H, rise, run, n: N } = COVER, B = new Build(), L = W * 2 + 12, d = 4.2;
  for (const x of [-W * 0.62, W * 0.62]) B.use(STONE, PART.stone).box(x, -2, 0, 2.2, H + 1.2, 5.4).box(x, H - 0.95, 0, 2.7, 0.22, 5.8);
  for (const x of [-L / 2 + 2, L / 2 - 2]) B.use(STONE, PART.stone).box(x, -2, 0, 5, H + 1.4, 5.8);
  // the logs that carry it, stacked like a hand of fingers, each layer reaching further out
  for (const x of [-W * 0.62, W * 0.62]) for (let k = 0; k < 3; k++) for (const z of [-1.7, -0.6, 0.6, 1.7]) B.use('#5a3b28').tube(v3(x - 1.9 - k * 0.8, H - 0.98 + k * 0.17 + 0.3, z), v3(x + 1.9 + k * 0.8, H - 0.98 + k * 0.17 + 0.3, z), 0.1, 0.1, 6);
  B.use(WOOD, PART.plank).box(0, H - 0.2, 0, L, 0.2, d); for (const sz of [-1, 1]) { const z = (sz * d) / 2; B.use(WOOD).box(0, H + 0.95, z, L, 0.12, 0.14).box(0, H + 0.12, z, L, 0.1, 0.1); for (let x = -L / 2 + 0.3; x < L / 2; x += 0.42) B.box(x, H + 0.2, z, 0.06, 0.78, 0.05); B.box(0, H + 0.42, sz * (d / 2 - 0.36), L - 0.6, 0.07, 0.42); }
  const n = 13; for (let i = 0; i <= n; i++) for (const sz of [-1, 1]) { const x = -L / 2 + (i / n) * L, z = (sz * d) / 2; B.use(RED).tube(v3(x, H, z), v3(x, H + 3, z), 0.13, 0.12, 9).use(STONE).box(x, H, z, 0.36, 0.14, 0.36).use(WOOD); for (const sx of [-1, 1]) B.sweep([v3(x + sx * 0.1, H + 2.25, z), v3(x + sx * 0.32, H + 2.42, z), v3(x + sx * 0.52, H + 2.72, z)], [0.05, 0.06, 0.04], 5, { sub: 2 }); }
  // steps up to it at either end, between two sloping walls
  for (const sx of [-1, 1]) {
    for (let i = 0; i < N; i++) { const x = sx * (L / 2 + (i + 0.5) * run), y = H - rise * (i + 1); B.use('#8d877a', PART.slab).box(x, -2, 0, run, y + 1.96, d - 0.32).use(i % 5 === 4 ? '#dcd6c8' : '#cbc5b6', PART.slab).box(x + sx * 0.012, y - 0.05, 0, run + 0.03, 0.05, d - 0.3); }
    for (const sz of [-1, 1]) { const a = v3(sx * (L / 2), H, sz * (d / 2 - 0.06)), b = v3(sx * (L / 2 + N * run), H - N * rise, sz * (d / 2 - 0.06)); B.use(STONE, PART.stone).span(a, b, 0.34, -1.6, 0.22).use(PALE).span(a, b, 0.4, 0.22, 0.34); }
  }
  B.use(TILE, PART.roof); const y = H + 2.75, e = 1.0; for (const sz of [-1, 1]) { const q = [v3(-L / 2 - 0.8, y, sz * (d / 2 + e)), v3(L / 2 + 0.8, y, sz * (d / 2 + e)), v3(L / 2 + 0.4, y + 1.7, 0), v3(-L / 2 - 0.4, y + 1.7, 0)]; if (sz < 0) q.reverse(); B.quad(...q, L, 1); }
  B.use(TILE).box(0, y + 1.62, 0, L + 0.9, 0.2, 0.24); for (const sz of [-1, 1]) B.use('#5a3b28').box(0, y - 0.12, sz * (d / 2 + e - 0.04), L + 1.5, 0.12, 0.06);
  for (const x of [-W * 0.62, 0, W * 0.62]) B.at(x, y + 0.55, 0, Math.PI / 4, () => { roof(B, 3.6, 0.5, 1.9, 4); ridges(B, 3.6, 0.5, 1.9, 4); roof(B, 2.3, 1.9, 1.5, 4); ridges(B, 2.3, 1.9, 1.5, 4, false); B.use('#c9a24b').ball(0, 3.5, 0, 0.17).tube(v3(0, 3.6, 0), v3(0, 4.1, 0), 0.05, 0.01); });
  const lamps = []; for (let i = 1; i < n; i++) for (const sz of [-1, 1]) lamps.push([-L / 2 + (i / n) * L + 0.9, y - 0.75, sz * (d / 2 + 0.55)]);
  lamps.forEach(([x, yy, z]) => lantern(B, x, yy, z));
  return { geo: B.geo(), lamps, long: L };
}
