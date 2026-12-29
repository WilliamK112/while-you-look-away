// Small things along the way. Each keeps one touch of red or gold that never fades, so you can tell
// from afar that something is there. Look, and a red ring closes round it, the way a reader marks a
// line he loves; the page leans in, and it comes to life.
import { teaTable } from './pavilion.js';
import { BOW_AT, LINE_AT, bench, blanket, bowArm, erhu, kiteGirl, kiteLine, lowWall, stretch, musicSeat, orange, swallowKite, swingFrame, swingSeat } from './craft.js';
import { CAT_TAIL, cat, catHead, catOpen, catShut, catTail, dog, dogHead, dogLeg, dogTail } from './creatures.js';
import * as THREE from 'three';
import { Build, v3, UP } from './shape.js';
import { built, PART } from './town.js';
import { lantern } from './parts.js';
import { addWild } from './wild.js';
import { figure, sleeve } from './people.js';
import { glow } from './brush.js';
import { circle, stroke } from './stroke.js';
import { mid, half, heading, onBank, pathD, groundAt } from './land.js';
import { FINDS, WORDS, say } from './text.js';
import { clamp, damp, deg, lerp, mulberry32, rad, smooth, angleDiff } from './util.js';

const TAU = Math.PI * 2, NEED = 0.95, q0 = v3();
const VIVID = ['if (vLive > 0.5) { own = max(wet(vW), 0.97); air *= 0.55; }', { vhead: 'varying float vLive;', fhead: 'varying float vLive;', vert: 'vLive = step(40.0, sway); vP = sway - 50.0 * vLive;', popB: 8 }];
export function createFinds(G) {
  const { land, town, fauna, sound, captions, walk, water, scene, engine, post } = G, mat = built(...VIVID), list = [], rng = mulberry32(99);
  const mesh = (fn, parent) => { const B = new Build(); fn(B); const m = new THREE.Mesh(B.geo(), mat); m.name = 'find'; parent.add(m); return m; };
  // A place on the bank; +z of the group points to the water.
  const spot = (s, d, side, y = 0) => { const g = new THREE.Group(), p = onBank(s, d, side); g.position.set(p.x, p.y + y, p.z); g.rotation.y = (side > 0 ? -Math.PI / 2 : Math.PI / 2) - heading(s); (side > 0 ? land.near : land.far).add(g); land.bins.push([g, s - 6, s + 6]); return g; };
  const kid = (o) => (B) => B.at(0, 0, 0, 0, () => figure(B, { bun: false, ...o }), 0.68);
  const steam = (parent, x, y, z) => { const s = [0, 1, 2].map(() => { const q = glow('#ffffff', 0.3, 0.25); parent.add(q); return q; }); return (t, k) => s.forEach((q, i) => { const u = (t * 0.35 + i / 3) % 1; q.position.set(x + Math.sin(t + i * 2) * 0.05, y + u * 0.7, z); q.scale.setScalar(0.12 + u * 0.4); q.material.opacity = (1 - u) * u * (0.5 + k * 1.4); }); };
  const add = (id, o) => { const f = { id, size: 1, range: 30, found: false, t: 99, k: 0, at: v3(), dwell: 0, clear: 0, life: 0, ...o }; list.push(f); return f; };
  const local = (g, x, y, z) => (v) => g.localToWorld(v.set(x, y, z));

  // ---- spring ----
  { const g = spot(24, 12, -1), kite = new THREE.Group(), girl = mesh((B) => B.vivid(() => B.at(0, 0, 0, 0, () => kiteGirl(B, figure), 0.68)), g), line = mesh(kiteLine, g), a = v3(), b = v3(), q = v3(), eye = v3(), to3 = v3(), pull = stretch(line); mesh((B) => B.vivid(() => swallowKite(B)), kite); kite.scale.setScalar(2.2); g.add(kite);
    const FLY = [[5, 11, 7, 2.2], [5.6, 8.4, 3, 1.7]]; let yaw = null, tip = 0.5, ph = 0;                 // it keeps its own slow time, so that looking at it doesn't make it jump
    add('kite', { s: 24, root: g, size: 2.1, range: 48, focus: (v) => kite.getWorldPosition(v), update(dt, t, k, f) {
      ph += dt * (0.5 + 0.28 * k); const r = 1.1 + 0.8 * k; const [kx, ky, kz, ks] = FLY[f.home || 0]; q.set(kx + Math.sin(ph) * r, ky + Math.sin(ph * 2) * r * 0.42, kz + Math.cos(ph * 0.7) * 0.8); kite.scale.setScalar(ks);
      // It shows its face to whoever is looking up, and leans the way it is going.
      to3.subVectors(g.worldToLocal(engine.camera.getWorldPosition(eye)), q); const to = Math.atan2(to3.x, to3.z); yaw = yaw === null ? to : yaw + rad(angleDiff(deg(to), deg(yaw))) * (1 - Math.exp(-1.5 * dt)); tip = damp(tip, clamp(Math.atan2(-to3.y, Math.hypot(to3.x, to3.z)), 0.1, 0.8), 1.5, dt);
      kite.position.copy(q); kite.rotation.set(tip + 0.06 * Math.sin(ph * 1.7), yaw + 0.14 * Math.sin(ph * 0.6), -0.2 * Math.cos(ph) * (0.7 + 0.3 * k), 'YXZ'); kite.updateMatrix();
      // She turns with it. The line runs from her hand to its breast.
      girl.rotation.set(0.05 + 0.03 * Math.sin(ph * 2), Math.atan2(-q.x, -q.z), 0, 'YXZ'); girl.updateMatrix(); a.copy(LINE_AT).multiplyScalar(0.68).applyMatrix4(girl.matrix); b.set(0, 0.12, 0.02).applyMatrix4(kite.matrix); pull(a, b, eye, Math.min(0.62, Math.tan(rad(engine.camera.fov) / 2))); } }); }
  { const g = spot(40, 9.4, 1), sw = new THREE.Group(); mesh(swingFrame, g); sw.position.y = 3.45; g.add(sw);
    mesh((B) => { swingSeat(B); B.at(0, -2.7, 0, Math.PI, () => B.vivid(() => figure(B, { robe: '#e04a5e', sash: '#f2c14e', sit: true, arms: 'front' })), 0.78); }, sw);
    add('swing', { s: 40, root: g, size: 1.6, focus: local(sw, 0, -2.1, 0), update(dt, t, k) { sw.rotation.x = Math.sin(t * 1.9) * (0.24 + 0.55 * k); } }); }
  { const g = new THREE.Group(); g.position.copy(town.pavilion.position); g.position.y = 0.67; land.far.add(g); land.bins.push([g, 56, 76]);
    g.rotation.y = Math.PI / 2; mesh(teaTable, g); const st = steam(g, 0.24, 0.76, 0.05);
    add('tea', { s: 66, root: g, size: 0.75, range: 14, focus: local(g, 0, 0.8, 0), update: (dt, t, k) => st(t, k) }); }
  { const g = spot(80, 2.6, 1), [o, head, tail] = [0, 0, 0].map(() => new THREE.Group()), live = (fn, to) => mesh((B) => B.vivid(() => fn(B)), to); mesh(lowWall, g); o.position.set(-0.12, 0.668, 0); o.rotation.y = -Math.PI / 2; g.add(o); o.add(head, tail); tail.position.copy(CAT_TAIL);
    live(cat, o); live(catHead, head); live(catTail, tail); const shut = live(catShut, head), open = live(catOpen, head);
    add('cat', { s: 80, root: g, size: 0.62, range: 20, focus: local(g, 0.05, 0.85, 0), on: () => sound.meow(g.position), update(dt, t, k) { const e = smooth(k), see = k > 0.3 && t % 4.3 > 0.16; shut.visible = !see; open.visible = see; head.position.set(0, lerp(0.112, 0.205, e), lerp(-0.25, -0.21, e)); head.rotation.set(lerp(-0.08, 0.1, e), -0.95 * e, lerp(0.16, -0.05, e)); o.children[2].scale.y = 1 + 0.018 * Math.sin(t * 1.7); tail.rotation.x = Math.sin(t * (1 + 2.4 * k)) * (0.14 + 0.3 * k); } }); }
  // ---- summer ----
  { const g = new THREE.Group(), p = onBank(127, pathD(127) - 1.5, -1), [body, head, tail] = [0, 0, 0].map(() => new THREE.Group()); scene.add(g); g.add(body); body.add(head, tail); mesh(dog, body); mesh(dogHead, head); mesh(dogTail, tail); head.position.set(0, 0.615, -0.355); tail.position.set(0, 0.5, 0.31);
    const legs = [[-0.078, -0.23], [0.078, -0.23], [-0.078, 0.24], [0.078, 0.24]].map(([x, z], i) => { const l = new THREE.Group(); l.position.set(x, 0.38, z); body.add(l); mesh((B) => dogLeg(B, i > 1), l); return l; });
    const D = { x: p.x, y: p.y, z: p.z, yaw: 90, v: 0, ph: 0 }; G.dog = D;
    add('dog', { s: 127, root: g, size: 0.85, range: 26, focus: (v) => v.set(D.x, D.y + 0.5, D.z), on: () => sound.bark(g.position), reset() { Object.assign(D, { x: p.x, y: p.y, z: p.z, yaw: 90, v: 0 }); }, update(dt, t, k, f) {
      const me = walk.me, here = f.found && (f.home || G.free || (me.s < 330 && !G.lost)), h = rad(me.yawWay), tx = f.home ? f.home[0] : me.x - Math.cos(h) * 1.7 + Math.sin(h) * (1.8 + Math.sin(t * 0.3) * 1.6), tz = f.home ? f.home[1] : me.z - Math.sin(h) * 1.7 - Math.cos(h) * (1.8 + Math.sin(t * 0.3) * 1.6), dx = tx - D.x, dz = tz - D.z, d = Math.hypot(dx, dz);
      const want = here && d > 0.7 ? clamp(d * 1.8, 0, 7) : 0; D.v = damp(D.v, want, 5, dt); if (D.v > 0.15 && d > 0.05) { const [ax, az] = f.home ? [tx, tz] : walk.guide(D, tx, tz), ex = ax - D.x, ez = az - D.z, e = Math.hypot(ex, ez) || 1; if (f.home) { D.x += (ex / e) * D.v * dt; D.z += (ez / e) * D.v * dt; } else { walk.stepTo(D, D.x + (ex / e) * D.v * dt, D.z + (ez / e) * D.v * dt, 0.3); } D.yaw += angleDiff(deg(Math.atan2(dx, -dz)), D.yaw) * Math.min(1, dt * 7); }
      if (!f.home) for (const q of [me, G.companion, ...G.child.bodies()]) { const ox = D.x - q.x, oz = D.z - q.z, o = Math.hypot(ox, oz); if (o < 0.62 && o > 0.001) walk.stepTo(D, D.x + (ox / o) * (0.62 - o), D.z + (oz / o) * (0.62 - o), 0.3); }
      const fl = walk.floorAt(D.x, D.z, D.y)[0]; D.y = damp(D.y, fl, 12, dt); const p0 = D.ph; D.ph += D.v * dt * 4.2; if (fl < 0.03 && Math.floor(p0 / Math.PI) !== Math.floor(D.ph / Math.PI) && D.v > 0.4) water.ring(D.x, D.z, 0.4);
      const run = clamp(D.v / 3); g.position.set(D.x, D.y + Math.abs(Math.sin(D.ph)) * 0.1 * run, D.z); g.rotation.y = rad(-D.yaw); const sit = 1 - clamp(run * 3); body.rotation.x = 0.62 * sit + Math.cos(D.ph) * 0.08 * run; body.position.y = -0.055 * sit; legs.forEach((l, i) => { l.rotation.x = Math.sin(D.ph + (i < 2 ? 0 : 2.4) + (i % 2) * 0.5) * 0.85 * run + (i > 1 ? 0.68 : -0.62) * sit; }); head.rotation.set(-0.5 * sit - Math.cos(D.ph) * 0.06 * run, clamp(rad(angleDiff(D.yaw, deg(Math.atan2(me.x - D.x, D.z - me.z)))), -1.1, 1.1) * (0.35 + 0.65 * sit), 0.22 * Math.sin(t * 0.8) * sit); tail.rotation.x = -0.5 * sit; tail.rotation.z = Math.sin(t * (f.found ? 13 : 4)) * (f.found ? 0.6 : 0.2);
      g.visible = D.z < -(G.edge + 1) && Math.abs(D.z - me.z) < 90 && 127 < G.front - 6; } }); }
  { const s = 147, g = spot(s, pathD(s) + 3.4, -1); mesh((B) => B.at(0, 0, 0, Math.PI, () => figure(B, { robe: '#e9e1cf', sash: '#3f5f88', hat: '#f4f0e6', bun: false, arms: 'front' })), g); const pot = mesh((B) => B.use('#3a3d40').at(0.45, 0.84, 1.25, 0, () => B.lathe([[0.16, 0], [0.26, 0.14], [0.25, 0.2], [0.02, 0.17]], 16)).vivid(() => B.use('#d8301f').at(-0.35, 0.84, 1.5, 0, () => B.lathe([[0.08, 0], [0.2, 0.14], [0.19, 0.14], [0.01, 0.1]], 16)).use('#ffd27a').at(-0.35, 0.95, 1.5, 0, () => B.lathe([[0.165, 0], [0.01, 0.035]], 14))), g), st = steam(g, 0.45, 1.05, 1.25), s2 = steam(g, -0.35, 1.0, 1.5);
    add('noodles', { s, root: g, size: 0.95, range: 26, focus: local(g, 0, 1.15, 0.9), update(dt, t, k) { st(t, k + 0.3); s2(t + 1, k); } }); }
  { const s = 190, g = spot(s, pathD(s) + 1.9, 1), who = new THREE.Group(), arm = new THREE.Group(), high = () => Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { q0.set(Math.cos(i * 0.785) * 0.95, 0, Math.sin(i * 0.785) * 0.95); g.updateMatrixWorld(); g.localToWorld(q0); return groundAt(q0.x, q0.z); })); g.position.y = high() + 0.03; who.rotation.y = Math.PI; g.add(who); mesh(musicSeat, who); arm.position.copy(BOW_AT);
    const man = new THREE.Group(); who.add(man); man.add(arm); mesh((B) => { B.vivid(() => erhu(B)); B.at(0, 0.06, 0, 0, () => figure(B, { robe: '#4d6076', sash: '#b98a4a', sit: true, arms: 'fiddle', bun: false, turban: '#2c3646', hair: '#c9c4ba', beard: '#ece7dc' })); }, man); mesh((B) => bowArm(B, sleeve, '#4d6076'), arm);
    add('music', { s, root: g, size: 1, range: 22, focus: local(g, 0, 0.9, 0.2), on: () => sound.erhu(g.position), update(dt, t, k) { const w = t * (1.6 + 1.4 * k); arm.rotation.y = 0.2 * Math.sin(w); man.rotation.z = 0.035 * Math.sin(w * 0.5) * (1 + 1.6 * k); man.rotation.x = -0.03 - 0.03 * Math.sin(w) * (1 + k); } }); }
  // High up in the wine tower, somebody leans on the rail with a red lantern and has seen you.
  { const T = town.tall, g = new THREE.Group(), who = new THREE.Group(), lamp = new THREE.Group(); g.position.set(T.x, T.y, T.z); g.rotation.y = T.ry; land.far.add(g); land.bins.push([g, 118, 236]); who.position.set(0.15, -1.38, 0.02); g.add(who); const tower = built(VIVID[0], { ...VIVID[1], pop: 2, popF: 46, popB: 24 }), put = (fn, to) => { mesh(fn, to).material = tower; };
    put((B) => B.at(0, 0, 0, Math.PI, () => figure(B, { robe: '#c8402e', sash: '#f2c14e', hair: '#1d1a1e', arms: 'wave' }), 1.15), who); put((B) => B.use('#ffcf7a', PART.lamp).quad(v3(-0.95, -1.05, -0.62), v3(0.95, -1.05, -0.62), v3(0.95, 0.75, -0.62), v3(-0.95, 0.75, -0.62), 0.25, 1).use('#5a3428').box(0, -1.05, -0.6, 0.05, 1.8, 0.04).box(0, 0.05, -0.6, 1.9, 0.05, 0.04).box(-0.97, -1.05, -0.6, 0.08, 1.85, 0.06).box(0.97, -1.05, -0.6, 0.08, 1.85, 0.06), g); lamp.position.set(-0.75, 0.72, 0.4); g.add(lamp); put((B) => B.vivid(() => lantern(B, 0, 0, 0, 1.1)), lamp);
    add('window', { s: T.s, size: 1.6, range: 75, focus: (v) => g.getWorldPosition(v), update(dt, t, k) { who.rotation.z = Math.sin(t * 5) * 0.1 * k; who.position.y = -1.38 + 0.05 * Math.abs(Math.sin(t * 5)) * k; lamp.rotation.z = Math.sin(t * 1.7) * (0.08 + 0.22 * k); } }); }
  // ---- autumn ----
  { let v = 0.55; mesh((B) => B.vivid(() => { for (let i = 0; i < 4; i++) B.at(0, 0, 0, 0, () => B.use('#d8402c', PART.cloth).sweep([v3(-0.36, 2.46, 0), v3(-0.1, 2.5, 0.05), v3(0.36, 2.46, 0)], [0.05, 0.06, 0.05], 7, { sub: 2 }).sweep([v3(0, 2.45, 0.03), v3(0.05, 2.2, 0.1), v3(-0.04, 1.86, 0.06)], [0.045, 0.07, 0.03], 7, { sub: 3 }), 1, Math.PI / 2 - (i / 4) * TAU); }), town.wheel); add('wheel', { s: 243, size: 2.4, range: 26, focus: (q) => q.copy(town.wheel.position), update(dt, t, k) { v = lerp(0.55, 2.6, k); town.wheel.rotation.x += v * dt; if (k > 0.2 && Math.random() < dt * 6) water.ring(town.wheel.position.x + (Math.random() - 0.5) * 2, town.wheel.position.z + (Math.random() - 0.5) * 4, 0.6); } }); }
  // The great bell hangs in the top of the pagoda, where it has always hung. For the last evening somebody has carried it down.
  { const g = new THREE.Group(), b = new THREE.Group(), low = new THREE.Group(), cast = (B) => { B.vivid(() => B.use('#7d8a5e').lathe([[0.02, -0.14], [0.2, -0.16], [0.36, -0.26], [0.43, -0.45], [0.46, -0.9], [0.5, -1.3], [0.62, -1.56], [0.6, -1.6], [0.53, -1.58], [0.44, -1.3], [0.4, -0.5], [0.01, -0.3]], 28).use('#d8ab45')); for (const y of [-0.42, -0.86, -1.4]) B.at(0, 0, 0, 0, () => B.hoop(y < -1 ? 0.545 : y < -0.5 ? 0.462 : 0.43, y, 0.018, 28)); for (let i = 0; i < 16; i++) for (const y of [-0.53, -0.64, -0.75]) { const a = (i / 16) * TAU; B.ball(Math.cos(a) * 0.452, y, Math.sin(a) * 0.452, 0.025, { seg: 5 }); } for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; B.ball(Math.cos(a) * 0.485, -1.13, Math.sin(a) * 0.485, 0.075, { sz: 1, seg: 8 }); } B.use('#5a6446').sweep([v3(-0.16, -0.16, 0), v3(-0.15, 0.02, 0), v3(0, 0.1, 0), v3(0.15, 0.02, 0), v3(0.16, -0.16, 0)], [0.04, 0.05, 0.045, 0.05, 0.04], 7, { sub: 3 }).use('#d8301f', PART.cloth).tube(v3(0, 0.02, 0), v3(0, 0.16, 0), 0.03, 0.03, 6); };
    b.scale.setScalar(1.28); town.belfry.add(b); mesh(cast, b); const log = new THREE.Group(); log.position.set(0, -1.55, 0); town.belfry.add(log); mesh((B) => B.use('#8a5a38', PART.plank).tube(v3(1.0, 0, 0), v3(2.0, 0, 0), 0.09, 0.1, 9).use('#4a3426').tube(v3(1.2, 0, 0), v3(1.2, 1.5, 0), 0.012, 0.012, 4).tube(v3(1.8, 0, 0), v3(1.8, 1.5, 0), 0.012, 0.012, 4), log);
    scene.add(g); g.visible = false; mesh((B) => { B.vivid(() => { B.use('#c0392b').box(0, 2.95, 0, 3.2, 0.24, 0.26); for (const x of [-1.3, 1.3]) B.box(x, 0, 0, 0.26, 3.1, 0.26); }); B.use('#3a4049', PART.roof); for (const z of [-1, 1]) { const q = [v3(-2, 3.15, z * 1.1), v3(2, 3.15, z * 1.1), v3(1.6, 3.95, 0), v3(-1.6, 3.95, 0)]; if (z < 0) q.reverse(); B.quad(...q, 3, 0.6); } }, g); low.position.y = 2.85; g.add(low); mesh(cast, low);
    const smoke = [0, 1, 2, 3].map(() => { const s = glow('#ffffff', 0.5, 0.2); scene.add(s); return s; }); let ring = 9;
    add('bell', { s: 272, root: g, size: 2.3, range: 78, span: 78, focus: (v) => (g.visible ? low : b).getWorldPosition(v).add(q0.set(0, g.visible ? -0.8 : -1.1, 0)), reset: () => { g.visible = false; }, on() { ring = 0; sound.templeBell(b.getWorldPosition(v3())); fauna.flush(246); }, update(dt, t) { ring += dt; const w = Math.sin(ring * 2.4) * 0.3 * Math.exp(-ring * 0.22) * (ring < 30 ? 1 : 0); b.rotation.z = -w * 0.8; low.rotation.x = w; log.position.x = -0.42 * Math.max(0, 1 - ring * 3.2) + 0.12 * Math.sin(t * 0.8);
      smoke.forEach((s, i) => { const u = (t * 0.12 + i / 4) % 1; s.position.set(town.burner.x + 0.5 * u * Math.sin(t * 0.4 + i), town.burner.y + u * 2.4, town.burner.z + 0.4 * u * Math.cos(t * 0.33 + i * 2)); s.scale.setScalar(0.2 + u * 1.1); s.material.opacity = (1 - u) * u * 0.9; }); } }); }
  { const g = spot(287, pathD(287) + 1.7, -1), a = new THREE.Group(), c = new THREE.Group(); mesh(bench, g); g.add(a, c); a.position.x = -0.34; c.position.x = 0.34; for (const [q, o] of [[a, { robe: '#6d7f8c', hair: '#e8e4dc', bun: false }], [c, { robe: '#a8625a', hair: '#efebe3' }]]) mesh((B) => B.at(0, 0.42, 0, Math.PI, () => figure(B, { sit: true, arms: 'front', ...o })), q); mesh((B) => B.vivid(() => { blanket(B); orange(B, 0, 1.06, 0.33, 0.088); }), g);
    add('elders', { s: 287, root: g, size: 1.05, range: 22, focus: local(g, 0, 1.0, 0.1), update(dt, t, k) { a.rotation.z = -0.02 - 0.13 * k; c.rotation.z = 0.02 + 0.1 * k; } }); }
  add('geese', { s: 262, span: 58, size: 9, range: 400, focus: (v) => v.set(fauna.geese.x - 14, 46, -(fauna.geese.s + 118)), ready: () => fauna.geese.on && fauna.geese.x > -110 && fauna.geese.x < 120, on: () => sound.wings(null, 9) });
  // ---- winter ----
  mesh((B) => B.vivid(() => { B.use('#d8301f', PART.cloth).at(-1.1, 0.86, 0, 0, () => B.lathe([[0.15, 0], [0.21, 0.05], [0.14, 0.11]], 16)).quad(v3(-1.02, 0.9, 0.2), v3(-0.86, 0.9, 0.16), v3(-0.8, 0.5, 0.26), v3(-0.96, 0.5, 0.3)); }), town.fisher);
  add('fisher', { s: 374, root: town.fisher, size: 1.5, range: 32, focus: (v) => v.copy(town.fisher.position).setY(1), on: () => { const p = town.fisher.position; water.ring(p.x - 1.4, p.z - 3, 1); water.ring(p.x - 1.8, p.z - 2.6, 0.8); sound.ripple(p); } });
  { const g = spot(345, 4.4, 1), h = new THREE.Group(); g.add(h); mesh((B) => { B.use('#f8fbff').ball(0, 0.26, 0, 0.3, { sz: 1.25 }).ball(0, 0.6, 0.18, 0.2).use('#3a5a44'); for (const x of [-0.08, 0.08]) B.tube(v3(x, 0.74, 0.14), v3(x * 1.8, 1.08, 0.04), 0.035, 0.012, 6); B.vivid(() => B.use('#d8301f').ball(-0.08, 0.63, 0.36, 0.024).ball(0.08, 0.63, 0.36, 0.024).at(0, 0.45, 0.12, 0, () => B.lathe([[0.19, -0.04], [0.23, 0], [0.19, 0.04]], 16)).quad(v3(0.12, 0.42, 0.33), v3(0.24, 0.42, 0.3), v3(0.26, 0.12, 0.36), v3(0.14, 0.12, 0.38))); }, h);
    add('rabbit', { s: 345, root: g, size: 0.8, range: 20, focus: local(g, 0, 0.5, 0.1), update(dt, t, k) { h.position.y = Math.abs(Math.sin(t * 5)) * 0.3 * k; h.rotation.y = Math.sin(t * 2.5) * 0.4 * k; } }); }
  { const p = onBank(362, 1.6, -1); add('plum', { s: 362, size: 2.6, range: 22, focus: (v) => v.set(p.x, p.y + 3, p.z), on() { G.gust = 1; } }); town.plumAt = p; }
  { const st = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.05).translate(-0.5, 0, 0), new THREE.MeshBasicMaterial({ color: '#fff4d0', transparent: true, opacity: 0, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); scene.add(st); st.frustumCulled = false; st.visible = false; let u = 9, dir = v3();
    add('star', { s: 372, span: 60, size: 30, range: 900, quiet: true, shot: () => st.position, focus: (v) => v.copy(walk.me).setY(300), ready: () => G.pitch > 20 && G.age > 2.6, need: 0.9, on() { u = 0; const y = rad(G.yaw - 16); dir.set(Math.sin(y), 0, -Math.cos(y)); st.visible = true; sound.star(); }, update(dt) { if (u > 2) { st.visible = false; return; } u += dt * 0.9; const e = smooth(clamp(u)), y = rad(G.yaw0 ?? G.yaw), c = G.camera; st.position.set(walk.me.x + dir.x * 260 + -dir.z * lerp(-60, 90, e), 190 - e * 70, walk.me.z + dir.z * 260 + dir.x * lerp(-60, 90, e)); st.scale.set(60, 12, 1); st.lookAt(walk.me.x, 0, walk.me.z); st.rotateZ(0.42); st.material.opacity = Math.sin(Math.PI * clamp(u)) * 0.95; } }); }

  addWild({ G, add, mesh, spot, steam, local, kid, mat }); list.sort((a, b) => a.s - b.s);
  // ---- the red dots, and noticing ----
  const dotT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = 'rgba(197,48,31,0.22)'; x.beginPath(); x.arc(32, 32, 30, 0, TAU); x.fill(); x.fillStyle = '#c5301f'; x.beginPath(); x.arc(32, 32, 13, 0, TAU); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const dots = list.map((f) => { if (f.quiet) return null; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotT, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, sizeAttenuation: false })); s.renderOrder = 900; scene.add(G.engine.layerOf(s, 3)); s.visible = false; return s; });
  const hide = () => dots.forEach((d) => { if (d) { d.visible = false; d.material.opacity = 0; } });
  const F = { list, torn: (c, seed) => torn(c, seed), get count() { return list.filter((f) => f.found).length; }, get hot() { return hot; }, total: list.length, on: false, hide, all: () => list.forEach((f) => { f.fine = null; if (f.root && f.root !== town.fisher) f.root.children.forEach((o) => { o.visible = true; }); }) };
  F.reset = () => { hot = null; F.rest(); list.forEach((f) => { f.found = false; f.k = 0; f.t = 99; f.dwell = 0; f.pic = f.asked = null; f.clear = 0; f.life = (f.life || 0) + 1; f.reset?.(); }); };

  // ---- noticing ----
  const ring = circle(), wind = stroke('#e0602a', 5, 0.8), e = v3(), q = v3(), AIR = ['#ef7f9a', '#2f9a63', '#e0602a', '#e8eeff']; scene.add(engine.layerOf(ring.mesh, 3), engine.layerOf(wind.mesh, 4));
  let hot = null, lean = 1, page = 0, calm = 0, blow = 9, hum = 5;
  const far = (f) => Math.max(1, f.at.distanceTo(G.camera.getWorldPosition(e))), frame = (k) => { const v = lerp(-0.07, 0.03, k); post.uni.uFrame.value.set(...(k < 0.03 ? [-0.3, -0.3, 1.3, 1.3] : [v, v * 1.35, 1 - v, 1 - v * 1.35])); };
  // Back to the plain view.
  F.rest = () => { lean = 1; page = 0; G.page = 0; G.camera.userData.fovMul = 1; ring.set(0, 0, 1); wind.set(0, 0, 0); };
  // The nearest thing ahead that you haven't noticed: what a child would point at.
  F.next = () => { let best = null, bd = 1e9; const me = walk.me; for (const f of list) { if (f.quiet || f.found || f.id === 'geese' || f.s > G.front - 10 || f.s < G.edge + 6 || f.s < me.s - 5) continue; const d = Math.hypot(f.at.x - me.x, f.at.z - me.z); if (d < Math.min(46, f.range + 14) && d < bd) { bd = d; best = f; } } return best; };
  // A small square of the picture as it was when you saw it. It goes on your wall and on your scroll. One is taken at once; and a better one when you
  // stay with it. If a branch or somebody's back was in the way, there is a painting of the thing ready, in the same colours.
  const torn = (c, seed) => { const m = document.createElement('canvas'), x = m.getContext('2d'), n = 72; m.width = m.height = 256; x.filter = 'blur(1.6px)'; x.beginPath(); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, c1 = Math.cos(a), s1 = Math.sin(a), sq = 1 / Math.max(Math.abs(c1), Math.abs(s1)), r = Math.min(sq, 1.27) * (112 + 7 * Math.sin(i * 12.9 + seed) + 5 * Math.sin(i * 5.3 + seed * 2)); x.lineTo(128 + c1 * r, 128 + s1 * r); } x.fill(); const g = c.getContext('2d'); g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0); return c; };
  const keep = (f, then) => engine.snapshot((cv) => {
    const cam = G.camera; q.copy(f.shot ? f.shot() : f.at); const far = -e.copy(q).applyMatrix4(cam.matrixWorldInverse).z; q.project(cam); const u = 0.5 + 0.5 * q.x, v = 0.5 + 0.5 * q.y, h = Math.min(cv.height * 0.6, cv.width * 0.86), x = u * cv.width, y = (1 - v) * cv.height, c = document.createElement('canvas'), life = f.life;
    c.width = c.height = 256; c.getContext('2d').drawImage(cv, clamp(x - h / 2, cv.width * 0.05, cv.width * 0.95 - h), clamp(y - h / 2, cv.height * 0.06, cv.height * 0.94 - h), h, h, 0, 0, 256, 256);
    // Is there anything between it and you?
    const r = clamp((f.size * 0.9) / (far * Math.tan(rad(cam.fov / 2))), 0.04, 0.6), out = Math.abs(q.x) > 0.98 || Math.abs(q.y) > 0.98 || far < 0.3, near = far - f.size * 1.5 - 0.3;
    (out ? Promise.resolve([]) : post.depths(u, v, r / cam.aspect, r)).then((z) => z.filter((d) => d > near).length / 256, () => 0).then((clear) => { if (f.life !== life) return; if (clear >= f.clear) { f.clear = clear; f.pic = torn(c, f.s); } then?.(f); });
  });
  const settle = (f) => { if (f.clear < 0.62) f.pic = G.wall.painting(f.id) || f.pic; if (f.pic) G.ui.collect(f); };

  F.update = (dt, t) => {
    const me = walk.me, xr = engine.inXR(); F.looking = null; let eye = null;
    list.forEach((f, i) => {
      const near = Math.abs(f.s - me.s) < (f.span || 70), fine = near || !!f.home; if (f.root && f.fine !== fine && f.root !== town.fisher) { f.fine = fine; f.root.children.forEach((o) => { o.visible = fine; }); } const up = f.s < G.front - 10 && f.s > G.edge + 6; f.t += dt; f.k = damp(f.k, f.home || (f.found && f.t < 7) ? 1 : f.found ? 0.25 : 0, 2.2, dt);
      if (near || f.home || f.id === 'dog' || f.t < 5) f.update?.(dt, t, f.k, f);
      f.focus(f.at); const d = Math.hypot(f.at.x - me.x, f.at.z - me.z), dot = dots[i], can = F.on && near && up && !f.found && !f.home && d < f.range && (!f.ready || f.ready());
      if (dot) { const show = can && f.dwell < 0.06 ? smooth((f.range - d) / 6) * (0.75 + 0.25 * Math.sin(t * 2.6 + i)) : 0; dot.material.opacity = damp(dot.material.opacity, show, 6, dt); dot.visible = dot.material.opacity > 0.02; if (dot.visible) { dot.position.copy(f.at); dot.position.y += f.size * 0.55 + 0.42 + 0.06 * Math.sin(t * 2 + i); dot.scale.setScalar((xr ? 0.018 : 0.03) * (0.4 + 0.6 * lean)); } }
      if (!can || G.phoneUp) { f.dwell = 0; return; }
      const a = f.quiet ? 0 : G.gazeAngle(f.at); f.dwell = a < Math.max(4.5, deg(Math.atan(f.size / Math.max(d, 0.5)))) ? f.dwell + dt : Math.max(0, f.dwell - dt * 2.5); if (f.dwell > 0.04 && !f.quiet && (!eye || f.dwell > eye.dwell)) eye = f;
      if (f.dwell > (f.need || NEED)) { f.found = true; f.t = 0; f.years = G.years(); if (!f.quiet) hot = f; sound.find(f.at); f.on?.(); captions.near(() => f.at, say(FINDS[f.id], G.vars), 4, { kind: 'find', mark: WORDS[f.id].ch, up: f.quiet ? -14 : -5 }); if (!f.quiet) keep(f); G.onFind(f); }
    });
    if (eye && eye.dwell > 0.1) F.looking = eye; if (!F.on) return;
    // The ring, and leaning in: what you look at grows, and the page closes round it.
    const open = !xr && !G.phoneUp && G.phone.state === 'rest', held = hot && hot.t < 3.9 && G.gazeAngle(hot.at) < Math.max(9, deg(Math.atan((hot.size * 1.8) / far(hot)))) ? hot : null, who = eye && !eye.found ? eye : held, r = eye && !eye.found ? eye : hot && hot.t < 1.3 ? hot : null;
    if (r) { ring.mesh.position.copy(r.at); ring.u.uSeed.value = r.s * 0.13; ring.set(r.found ? 1.1 : (r.dwell / NEED) * 1.05, r.found ? 1 - smooth((r.t - 0.4) / 0.8) : clamp(r.dwell * 6), Math.max(r.size * 1.05 + 0.2, far(r) * 0.045) * (r.found ? 1 + 0.25 * smooth(r.t) : 1)); } else ring.set(0, 0, 1);
    let want = 1; if (open && !G.calm && who && (who.found || who.dwell > 0.2)) want = clamp(deg(2 * Math.atan((who.size * 1.9) / far(who))) / engine.naturalFov(), 0.42, 1);
    lean = damp(lean, want, want < lean ? 2.8 : 3.4, dt); page = damp(page, open && held ? 1 : 0, held ? 4 : 3, dt); G.page = page; const u = G.camera.userData; if (Math.abs(u.fovMul - lean) > 0.0005) { u.fovMul = lean; engine.fitFov(); } if (!xr) frame(page);
    for (const f of list) if (f.found && !f.asked && f.t > (f.quiet ? 0.55 : 1.6) && f.t < 9) { f.asked = true; if (f === held || f.quiet) keep(f, settle); else settle(f); }
    // Nobody small beside you? Then now and then the wind shows you something. And everything makes a little noise.
    blow += dt; calm = eye || held || G.phoneUp || G.child?.leads || captions.busy ? Math.min(calm, 4) : calm + dt; hum -= dt;
    if (blow < 2.4) wind.set(smooth((blow - 0.7) / 1.5) * 0.98, smooth(blow / 1.5), Math.min(1, blow * 5) * 0.85 * (1 - smooth((blow - 1.6) / 0.8))); else { wind.set(0, 0, 0); if (calm > 6.5) { const f = F.next(); calm = f ? 0 : 5; if (f && G.gazeAngle(f.at) > 7) { blow = 0; G.camera.getWorldPosition(e); const y = rad(G.yaw), L = f.at.distanceTo(e), s = angleDiff(deg(Math.atan2(f.at.x - e.x, e.z - f.at.z)), G.yaw) > 0 ? -1 : 1, P = wind.p; P[0].set(e.x + Math.sin(y) * 3.6 + Math.cos(y) * 1.5 * s, e.y - 0.75, e.z - Math.cos(y) * 3.6 + Math.sin(y) * 1.5 * s); P[3].copy(f.at); P[1].set(P[0].x + Math.sin(y) * L * 0.3, P[0].y + 0.4 + L * 0.1, P[0].z - Math.cos(y) * L * 0.3); P[2].lerpVectors(P[0], P[3], 0.72); P[2].y += 1 + L * 0.16; wind.u.uCol.value.set(AIR[clamp(Math.round(G.age), 0, 3)]); wind.u.uSeed.value = Math.random(); sound.breeze(P[1]); } } }
    if (hum < 0) { const f = F.next(); hum = 5 + Math.random() * 3; if (f && !eye && !held && !G.phoneUp && far(f) < 32) sound.hint(f.id, f.at); }
  };
  return F;
}
