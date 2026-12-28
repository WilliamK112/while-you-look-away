// Kintsugi: seeded gold seams that flow in over 0.8 s and never go away.
import * as THREE from 'three';
import { canvasTex } from './aging.js';
import { mulberry32, hashString, smooth } from './util.js';

export function createKintsugi(G) {
  const layers = [];
  const flows = [];

  // An unlit transparent canvas laid over an object's surface; gold stays bright in the dark.
  function layer(thing, { geometry, w = 512, h = 512, parent = thing.body, region = [0, 0, 1, 1], origin = 'edge' }) {
    const ct = canvasTex(w, h);
    const mat = new THREE.MeshBasicMaterial({
      map: ct.tex, transparent: true, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.renderOrder = 3;
    mesh.raycast = () => {};
    parent.add(mesh);
    const L = { thing, ct, mesh, region, origin, seams: thing.seams };
    thing.seamLayer = L;
    layers.push(L);
    redraw(L);
    return L;
  }

  function genPath(rng, L, type) {
    const [rx, ry, rw, rh] = L.region;
    const P = (u, v) => [(rx + u * rw) * L.ct.w, (ry + v * rh) * L.ct.h];
    const H = L.ct.h * rh;
    if (type === 'rebirth') {
      const v0 = 0.3 + rng() * 0.4, pts = [];
      for (let i = 0; i <= 10; i++) pts.push(P(i / 10, v0 + (rng() - 0.5) * 0.09));
      return { main: pts, branches: [], width: 0.05 * H };
    }
    const deep = type === 'deep';
    let u, v, ang;
    if (L.origin === 'corner') {
      const c = Math.floor(rng() * 4);
      u = c % 2 ? 0.03 : 0.97; v = c < 2 ? 0.03 : 0.97;
      ang = Math.atan2(0.5 - v, 0.5 - u) + (rng() - 0.5) * 0.4;
    } else {
      const side = Math.floor(rng() * 4), s = 0.15 + rng() * 0.7;
      [u, v] = [[s, 0.02], [0.98, s], [s, 0.98], [0.02, s]][side];
      ang = Math.atan2(0.5 - v, 0.5 - u) + (rng() - 0.5) * 0.7;
    }
    const segs = deep ? 5 + Math.floor(rng() * 3) : 3 + Math.floor(rng() * 3);
    const len = () => (deep ? 0.08 + rng() * 0.07 : 0.1 + rng() * 0.08);
    const turn = deep ? 0.8 : 0.6;
    const main = [P(u, v)];
    const walk = (u0, v0, a0, n, scale) => {
      const out = [];
      let uu = u0, vv = v0, aa = a0;
      for (let i = 0; i < n; i++) {
        aa += (rng() - 0.5) * turn;
        uu = Math.min(0.98, Math.max(0.02, uu + Math.cos(aa) * len() * scale));
        vv = Math.min(0.98, Math.max(0.02, vv + Math.sin(aa) * len() * scale));
        out.push([uu, vv]);
      }
      return out;
    };
    const uvs = walk(u, v, ang, segs, 1);
    uvs.forEach(([a, b]) => main.push(P(a, b)));
    const branches = [];
    if (deep) {
      const nb = 1 + Math.floor(rng() * 2);
      for (let b = 0; b < nb; b++) {
        const at = 1 + Math.floor(rng() * (uvs.length - 1));
        const [bu, bv] = uvs[at - 1];
        const pts = [P(bu, bv)];
        walk(bu, bv, ang + (rng() < 0.5 ? -1 : 1) * (0.7 + rng() * 0.6), 2 + Math.floor(rng() * 2), 0.6).forEach(([a, c]) => pts.push(P(a, c)));
        branches.push({ at, pts });
      }
    }
    return { main, branches, width: (deep ? 0.017 : 0.009) * H };
  }

  function partial(pts, t) {
    let total = 0;
    const seg = [];
    for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); total += d; }
    let left = total * t;
    const out = [pts[0]];
    for (let i = 1; i < pts.length && left > 0; i++) {
      const d = seg[i - 1];
      if (left >= d) { out.push(pts[i]); left -= d; }
      else { const k = left / d; out.push([pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k]); left = 0; }
    }
    return out;
  }

  function stroke(ctx, pts, w) {
    if (pts.length < 2) return;
    const path = () => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); };
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save();
    ctx.shadowColor = 'rgba(255, 196, 92, 0.85)'; ctx.shadowBlur = w * 2.6;
    ctx.strokeStyle = '#8f6a26'; ctx.lineWidth = w * 2.1; path(); ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#D4A84B'; ctx.lineWidth = w * 1.35; path(); ctx.stroke();
    ctx.strokeStyle = '#FFE08A'; ctx.lineWidth = w * 0.75; path(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 248, 225, 0.85)'; ctx.lineWidth = Math.max(1, w * 0.22); path(); ctx.stroke();
  }

  function drawSeam(ctx, s) {
    const t = smooth(s.progress);
    stroke(ctx, partial(s.main, t), s.width);
    for (const b of s.branches) {
      const start = b.at / (s.main.length - 1);
      if (t > start) stroke(ctx, partial(b.pts, Math.min(1, (t - start) / (1 - start + 1e-6))), s.width * 0.6);
    }
  }

  function redraw(L) {
    L.ct.ctx.clearRect(0, 0, L.ct.w, L.ct.h);
    for (const s of L.seams) drawSeam(L.ct.ctx, s);
    L.ct.update();
  }

  function add(thing, type) {
    const L = thing.seamLayer;
    if (!L) return;
    const rng = mulberry32((G.seedBase ^ hashString(thing.key) ^ Math.imul(thing.seams.length + 1, 7919)) >>> 0);
    const seam = { type, act: G.actKey, progress: 0, ...genPath(rng, L, type) };
    thing.seams.push(seam);
    G.stats.seams[thing.key] = (G.stats.seams[thing.key] || 0) + 1;
    G.sfx.seam(thing.key, type);
    flows.push({ L, seam });
  }

  // Re-home all of an object's seams onto a new surface (the pot's seams become scars on the tree).
  function transfer(thing, opts) {
    const old = thing.seams.map((s) => s.type);
    thing.seams.length = 0;
    const L = layer(thing, opts);
    const rngBase = G.seedBase ^ hashString(thing.key + ':tree');
    old.forEach((type, i) => {
      const seam = { type, act: 'carried', progress: 1, ...genPath(mulberry32((rngBase ^ Math.imul(i + 1, 7919)) >>> 0), L, type) };
      thing.seams.push(seam);
    });
    redraw(L);
    return L;
  }

  function update(dt) {
    for (let i = flows.length - 1; i >= 0; i--) {
      const f = flows[i];
      f.seam.progress = Math.min(1, f.seam.progress + dt / 0.8);
      redraw(f.L);
      if (f.seam.progress >= 1) flows.splice(i, 1);
    }
    for (const L of layers) L.mesh.material.opacity = smooth(L.thing.appear) * (L.thing.seamVisible ?? 1);
  }

  return { layer, add, transfer, update, redraw };
}
