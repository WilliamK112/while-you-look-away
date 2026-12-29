// People, drawn the way Feng Zikai drew them: a few strokes, no faces. They come from everywhere,
// walk the paths, cross the bridges, and never look at you.
import * as THREE from 'three';
import { Build, v3, UP } from './shape.js';
import { built, PART } from './town.js';
import { mid, heading, onBank, pathD } from './land.js';
import { RIVER } from './config.js';
import { mulberry32, lerp } from './util.js';

// An oiled-paper umbrella. The stick hangs down from the origin; the canopy opens above it.
export function umbrella(B, colour, r = 0.62, stick = 1.0) {
  B.use('#6d4a32').tube(v3(0, -stick, 0), v3(0, 0.02, 0), 0.012, 0.012, 6);
  B.use(colour, PART.umbrella).lathe([[r, -0.26 * r], [r * 0.96, -0.2 * r], [r * 0.72, 0.0], [r * 0.4, 0.17 * r], [r * 0.12, 0.27 * r], [0.012, 0.3 * r]], 36);
  B.use('#2f2624').tube(v3(0, 0.28 * r, 0), v3(0, 0.42 * r, 0), 0.03, 0.014, 8);
  return B;
}
// Faces -z. arms: 'down', 'hold' (umbrella), 'wave', 'front', 'back'
export function figure(B, { robe = '#4f739b', sash = '#c8b27a', hair = '#2a272c', skin = '#eecfb2', bun = true, hat = null, brolly = null, pole = null, staff = false, arms = 'down', sit = false, collar = '#f4eee0', hairPart = 0, legs = null, scarf = null, turban = null, beard = null, brim = null, cape = null, pack = null, kid = null, chair = null } = {}) {
  const dy = sit ? -0.42 : 0, P = (x, y, z) => v3(x, y + dy, z);
  if (chair) {   // Wheels, a seat, a back to lean on.
    const wheel = (x, y, z, r, w) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, b = ((i + 1) / 16) * Math.PI * 2; B.tube(v3(x, y + Math.cos(a) * r, z + Math.sin(a) * r), v3(x, y + Math.cos(b) * r, z + Math.sin(b) * r), w, w, 5); } for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; B.tube(v3(x, y + Math.cos(a) * r, z + Math.sin(a) * r), v3(x, y - Math.cos(a) * r, z - Math.sin(a) * r), 0.007, 0.007, 4); } };
    B.use('#39404a'); for (const x of [-0.31, 0.31]) { wheel(x, 0.31, 0.1, 0.3, 0.02); wheel(x * 0.8, 0.1, -0.34, 0.085, 0.016); B.tube(v3(x * 0.86, 0.5, 0.2), v3(x * 0.86, 0.98, 0.26), 0.016).tube(v3(x * 0.86, 0.98, 0.26), v3(x * 0.86, 0.98, 0.38), 0.016); } B.use(chair).box(0, 0.44, -0.02, 0.5, 0.05, 0.46).box(0, 0.5, 0.21, 0.5, 0.36, 0.04).box(0, 0.12, -0.4, 0.34, 0.03, 0.16);
    return B.at(0, 0.48, 0.02, 0, () => { figure(B, { robe, sash, hair, skin, bun, collar, hairPart, scarf, turban, beard, hat, arms: 'front', sit: true }); B.use(legs || robe).box(0, 0.0, -0.22, 0.32, 0.12, 0.34).box(0, -0.34, -0.36, 0.28, 0.36, 0.1); });
  }
  if (legs) { B.use(legs); for (const x of [-0.08, 0.08]) B.tube(v3(x, 0.84, 0), v3(x * 1.1, 0.07, 0.01), 0.088, 0.062, 8); B.use('#2f2a2c'); for (const x of [-0.088, 0.088]) B.ball(x, 0.045, -0.035, 0.058, { sz: 1.9, sy: 0.75 }); B.use(robe, PART.robe).lathe([[0.17, 0.66], [0.182, 0.78], [0.16, 0.95]], 18, { flat: 0.8 }); }
  else if (sit) B.use(robe, PART.robe).lathe([[0.3, 0.02], [0.33, 0.12], [0.27, 0.34], [0.17, 0.5]], 18, { flat: 1.15 });
  else B.use(robe, PART.robe).lathe([[0.25, 0.05], [0.27, 0.09], [0.232, 0.4], [0.182, 0.72], [0.15, 0.95]], 18, { flat: 0.82 });
  B.use(robe).at(0, dy, 0, 0, () => B.lathe([[0.15, 0.94], [0.168, 1.08], [0.185, 1.2], [0.168, 1.31], [0.1, 1.375], [0.05, 1.4]], 16, { flat: 0.76 }).use(sash).lathe([[0.158, 0.93], [0.166, 0.98], [0.16, 1.04]], 16, { flat: 0.84 }).use(collar).lathe([[0.062, 1.36], [0.07, 1.4], [0.056, 1.42]], 12));
  B.use(skin).ball(0, 1.5 + dy, -0.004, 0.096, { sy: 1.16 }).tube(P(0, 1.38, 0), P(0, 1.46, 0), 0.042);
  B.use(hair, hairPart).ball(0, 1.535 + dy, 0.024, 0.108, { sy: 1.02 }); if (bun) B.ball(0, 1.662 + dy, 0.03, 0.05, { sy: 0.85 });
  if (scarf) B.use(scarf).ball(0, 1.535 + dy, 0.03, 0.121, { sy: 1.1 }).at(0, dy, 0, 0, () => B.lathe([[0.19, 1.2], [0.168, 1.31], [0.115, 1.4], [0.098, 1.46]], 16, { flat: 0.82 }));
  if (turban) B.use(turban).at(0, 1.555 + dy, 0.012, 0, () => B.lathe([[0.104, 0], [0.138, 0.03], [0.142, 0.075], [0.11, 0.125], [0.05, 0.15], [0.01, 0.152]], 18)).use('#f4e6c0').ball(0, 1.62 + dy, -0.128, 0.022);
  if (beard) B.use(beard).ball(0, 1.425 + dy, -0.052, 0.064, { sy: 1.25 });
  if (brim) B.use(brim).at(0, 1.575 + dy, 0.01, 0, () => B.lathe([[0.4, 0.05], [0.36, 0.015], [0.15, 0], [0.125, 0.05], [0.105, 0.15], [0.01, 0.175]], 22)).use('#c5301f').at(0, 1.575 + dy, 0.01, 0, () => B.lathe([[0.13, 0.012], [0.131, 0.04]], 18));
  if (cape) { B.use(cape[0], PART.cloth).at(0, dy, 0, 0, () => B.lathe([[0.34, 0.78], [0.315, 0.86]], 18, { flat: 0.74 }).use(cape[1]).lathe([[0.318, 0.855], [0.29, 0.95]], 18, { flat: 0.74 }).use(cape[0]).lathe([[0.292, 0.945], [0.225, 1.2], [0.09, 1.385]], 18, { flat: 0.74 })); }
  if (pack) B.use(pack).box(0, 0.98 + dy, 0.2, 0.28, 0.36, 0.17).use('#f1e3c4').box(0, 1.02 + dy, 0.295, 0.2, 0.13, 0.03);
  if (kid) B.at(0, 1.32 + dy, 0.03, 0, () => figure(B, { sit: true, arms: 'wave', ...kid }), 0.5);
  if (hat) B.use(hat, PART.roof).at(0, 1.55 + dy, 0, 0, () => B.lathe([[0.36, 0], [0.2, 0.1], [0.02, 0.23]], 18));
  const arm = (sx, elbow, hand) => { B.use(robe).tube(P(sx * 0.155, 1.29, 0), P(...elbow), 0.058, 0.07, 8).tube(P(...elbow), P(...hand), 0.07, 0.098, 8).use(skin).ball(hand[0], hand[1] + dy, hand[2] - 0.02, 0.036); };
  const down = (sx) => arm(sx, [sx * 0.235, 1.03, 0.02], [sx * 0.2, 0.83, -0.08]);
  if (arms === 'hold') { arm(1, [0.25, 1.07, -0.03], [0.16, 1.17, -0.21]); down(-1); } else if (arms === 'wave') { arm(1, [0.32, 1.36, -0.04], [0.36, 1.62, -0.08]); down(-1); }
  else if (arms === 'front') { arm(1, [0.23, 1.04, -0.08], [0.06, 1.04, -0.24]); arm(-1, [-0.23, 1.04, -0.08], [-0.06, 1.04, -0.24]); } else if (arms === 'back') { arm(1, [0.22, 1.04, 0.1], [0.05, 0.98, 0.18]); arm(-1, [-0.22, 1.04, 0.1], [-0.05, 0.98, 0.18]); } else { down(1); down(-1); }
  if (brolly) B.at(0.13, 1.98 + dy, -0.1, 0, () => umbrella(B, brolly, 0.6, 0.98), 1, 0.12, 0.05);
  if (staff) B.use('#6d4a32').tube(P(0.24, 0.02, -0.26), P(0.21, 1.34, -0.14), 0.016, 0.014, 6);
  if (pole) { B.use('#8a6a4a').tube(P(0.13, 1.42, 0.85), P(0.13, 1.42, -0.85), 0.017); for (const z of [-0.8, 0.8]) { for (const x of [-0.13, 0.13]) B.use('#8a6a4a').tube(P(0.13, 1.42, z), P(0.13 + x, 0.62, z), 0.006); B.use(pole).at(0.13, 0.38 + dy, z, 0, () => B.lathe([[0.16, 0], [0.23, 0.24], [0.22, 0.26], [0.01, 0.2]], 14)); } }
  return B;
}

export function createPeople(land, town) {
  const mat = built(), rng = mulberry32(808), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), K = v3(), P = v3();
  const kinds = [
    { robe: '#5f9f95', brolly: '#e0ab45', arms: 'hold' }, { robe: '#8d9aa8', hat: '#c7a765', arms: 'back', bun: false }, { robe: '#e2a7a4', brolly: '#f1e3c4', arms: 'hold', skin: '#c98f66' },
    { robe: '#3f5f88', arms: 'down', skin: '#6f4730', hair: '#1d1a1c' }, { robe: '#c98a4b', pole: '#d9b36a', hat: '#c7a765', bun: false }, { robe: '#efe9dc', sash: '#3f5f88', hat: '#3a3a40', arms: 'front', bun: false },
    { robe: '#7a5a86', brolly: '#4f9a8f', arms: 'hold' }, { robe: '#77705f', hair: '#e8e4dc', staff: true, arms: 'front' },
    // And the rest of the world, out for the same walk.
    { robe: '#2f7f86', sash: '#e7d3b0', scarf: '#ecd9b8', skin: '#d8a883', bun: false, arms: 'front' }, { robe: '#f0e9da', sash: '#d9862b', turban: '#d9762b', skin: '#a56f48', beard: '#2f2826', bun: false, arms: 'back' },
    { robe: '#3b4252', legs: '#333a48', sash: '#c5301f', collar: '#ffffff', skin: '#7d5236', hair: '#1d1a1c', bun: false, arms: 'down' }, { robe: '#5f86a8', legs: '#6b5a4a', sash: '#4a3a30', skin: '#f2d3bd', hair: '#b8703a', bun: false, pack: '#c5402e', arms: 'down' },
    { robe: '#4f8a6a', chair: '#8a4a3a', legs: '#3f5566', skin: '#e6bd98', hair: '#5a3a28' }, { robe: '#d98a2f', sash: '#2f7f6a', scarf: '#c8402e', skin: '#5f3d2a', bun: false, arms: 'down' },
    { robe: '#e9e0cc', legs: '#e9e0cc', cape: ['#c8402e', '#f0c24a'], brim: '#e6c98a', skin: '#b9805a', bun: false, arms: 'down' }, { robe: '#3f6fa0', legs: '#4a4a52', sash: '#3a2b2b', skin: '#eecfb2', hair: '#4a3020', bun: false, arms: 'down', kid: { robe: '#ecb23a', sash: '#c5301f', hair: '#4a3020', bun: false } },
  ].map((o) => figure(new Build(), o).geo());
  const list = kinds.map(() => []);
  const walker = (kind, o) => { list[kind].push({ ph: rng() * 6, size: 0.95 + rng() * 0.12, ...o }); return list[kind][list[kind].length - 1]; };
  // Along the paths: more of them, and faster, in the middle of life.
  const crowd = (n, s0, s1, v0, v1) => { for (let i = 0; i < n; i++) walker(Math.floor(rng() * kinds.length), { s: lerp(s0, s1, rng()), s0, s1, side: rng() < 0.5 ? -1 : 1, v: (rng() < 0.5 ? -1 : 1) * lerp(v0, v1, rng()), d: (rng() - 0.5) * 1.1 }); };
  crowd(9, -20, 98, 0.5, 0.9); crowd(26, 122, 208, 1.1, 1.9); crowd(13, 224, 316, 0.4, 0.8); crowd(4, 332, 388, 0.3, 0.5);
  // Across the bridges.
  for (let i = 0; i < 9; i++) walker([0, 8, 6, 15, 4, 9, 12, 2, 7][i], { on: town.moon, top: town.moonTop, x: lerp(-15, 15, (i + rng() * 0.7) / 9), v: (i % 3 ? 1 : -1) * (0.45 + rng() * 0.25), w: 19, z: (i % 3 ? 0.8 : -0.8) });
  for (let i = 0; i < 6; i++) walker([1, 13, 5, 7, 14, 0][i], { on: town.covered, top: () => town.deckY, x: lerp(-14, 14, i / 6), v: (i % 2 ? 1 : -1) * 0.5, w: 17, z: i % 2 ? 0.9 : -0.9 });
  const mesh = kinds.map((g, i) => { const m = new THREE.InstancedMesh(g, mat, Math.max(1, list[i].length)); m.frustumCulled = false; m.name = 'people'; m.count = list[i].length; land.far.add(m); return m; });
  function update(dt, t, from, to) {
    list.forEach((L, k) => {
      L.forEach((w, i) => {
        let yaw;
        if (w.on) {
          w.x += w.v * dt; if (Math.abs(w.x) > w.w) { w.x = Math.sign(w.x) * w.w; w.v = -w.v; }
          P.set(w.x, w.top(w.x), w.z); w.on.localToWorld(P); yaw = w.on.rotation.y + (w.v > 0 ? -Math.PI / 2 : Math.PI / 2);
        } else {
          w.s += w.v * dt; if (w.s > w.s1) w.s = w.s0; if (w.s < w.s0) w.s = w.s1;
          if (w.s < from || w.s > to) { mesh[k].setMatrixAt(i, M.makeScale(0, 0, 0)); return; }
          onBank(w.s, pathD(w.s) + w.d, w.side, P); yaw = -heading(w.s) + (w.v > 0 ? 0 : Math.PI);
        }
        const st = t * Math.abs(w.v) * 5.2 + w.ph; P.y += Math.abs(Math.sin(st)) * 0.035 * Math.min(1, Math.abs(w.v)); E.set(-0.03 * Math.abs(w.v), yaw, Math.sin(st) * 0.03);
        mesh[k].setMatrixAt(i, M.compose(P, Q.setFromEuler(E), K.setScalar(w.size)));
      });
      mesh[k].instanceMatrix.needsUpdate = true;
    });
  }
  return { update, list, mat };
}
