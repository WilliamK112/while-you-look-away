// The last evening. Out of the snow and the bare paper, one after another, stands up everyone and everything
// you really looked at; and last the tree you planted, and one night wind sets it in flower. They walk with you as far
// as the reeds. And when the life has been unrolled once more, they stand where it began, and the blank among them is you.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { built } from './town.js';
import { figure } from './people.js';
import { groundAt, mid } from './land.js';
import { setDown } from './places.js';
import { RAIN } from './gold.js';
import { Paint, painter } from './paint.js';
import { angleDiff, clamp, deg, lerp, rad, smooth } from './util.js';

// Where things stand: metres ahead, metres to the right, and a turn.
const PLACE = {
  tea: [8.6, 4.2, 0], elders: [10.4, 6.6, -0.3], music: [9.8, -5.2, 0.35], rabbit: [7.2, -3.4, 0.4], cat: [12.6, -8.2, 0.35], noodles: [12.8, 9.6, -0.4],
  swing: [17, -8.5, 0.3], kite: [15, -12.4, 0.4], bell: [19, 13, -0.35],
  stove: [6.7, 6.2, 0], fox: [5.7, -5.9, 0], deer: [15.4, -6.4, 0], buffalo: [8.3, 10.6, 0], nest: [11.4, -12.6, 0], dandelion: [4.7, -3.6, 0], butterfly: [12.4, -4.6, 0], fireflies: [12.5, 2.2, 0],
  frog: [3.7, 3.4, 0], lotus: [4.6, 5.0, 0], dragonfly: [3.4, -5.2, 0], ducks: [8.7, -8.7, 0],
};
// And what is only here in this shape: the tea with its two stools, the bell under its own small roof, the cook and his table.
const HERE = { tea: [[0, 0, 0.56], [-0.95, 0, 0.26], [0.95, 0, 0.26]], bell: [[-1.3, 0, 0.2], [0, 0, 0.62], [1.3, 0, 0.2]], noodles: [[0, 0, 0.35], [0.05, 1.36, 0.85, 0.35]] };
const HILL = [[0.01, 0.72], [2, 0.66], [4.2, 0.45], [6.2, 0.1], [7.4, -0.3]];
const over = (k) => 1 + 2.5 * Math.pow(k - 1, 3) + 1.5 * Math.pow(k - 1, 2);   // a little too far, and back

export function createGather(G) {
  const { scene, walk, land, sound, water, gold } = G, me = walk.me, A = { on: false, t: 0, items: [], at: v3(), face: v3(), you: null, open: 0 }, mat = built('own = max(wet(vW), 0.97); glow += vC * 0.12 * uNight;', { pop: 0 });
  const solid = (fn, m = mat) => { const B = new Build(); fn(B); const o = new THREE.Mesh(B.geo(), m); o.frustumCulled = false; o.visible = false; o.name = 'gather'; scene.add(o); return o; };
  // A little hill for the tree, white in winter and green at the start; a table for the noodles; and you, as somebody else would paint you.
  const hill = solid((B) => B.use('#ffffff').lathe([...HILL].reverse(), 40), built('float yr = ageAt(vW.z); own = max(wet(vW), 0.97); col = mix(vec3(0.6, 0.76, 0.46), vec3(0.95, 0.97, 1.0), smoothstep(1.0, 2.4, yr)) * (0.92 + 0.14 * q.r); glow += col * 0.1 * uNight;', { pop: 0 })), table = solid((B) => { B.use('#7a5238').box(0.05, 0.74, 1.36, 1.7, 0.08, 0.7); for (const x of [-0.7, 0.8]) for (const z of [1.1, 1.62]) B.box(x, 0, z, 0.08, 0.74, 0.08); });
  A.you = solid((B) => { B.fine = 1.7; figure(B, { robe: '#4a4f7a', sash: '#c8402e', hair: '#f0ece2', arms: 'down' }); B.use('#6d4a32').tube(v3(-0.36, 0.02, -0.3), v3(-0.3, 1.02, -0.12), 0.018, 0.016, 6).use('#3a2b2b').ball(0.085, 0.035, -0.03, 0.055, { sz: 1.9, sy: 0.7 }).ball(-0.085, 0.035, -0.1, 0.055, { sz: 1.9, sy: 0.7 }); }, built('own = 1.0; glow += vC * 0.12 * uNight;', { pop: 0 }));
  // And how the picture has it: you looked at everything, never at yourself. Where you stood, the paper is still bare.
  A.blank = solid((B) => { B.fine = 1.7; figure(B, { robe: '#ffffff', sash: '#ffffff', arms: 'down' }); }, painter({ pop: 0, side: THREE.DoubleSide, frag: 'own = 1.0; lit = 0.0; col = vec3(0.905, 0.835, 0.70); dens = 0.0; line = 0.0; air = 0.0;' }));
  const dir = v3(), side = v3(), spot = (d, l, out = v3()) => out.set(A.at.x + dir.x * d + side.x * l, 0, A.at.z + dir.z * d + side.z * l), towards = (x, z, px, pz) => rad(180 - deg(Math.atan2(px - x, z - pz)));
  // It is all as solid here as where you found it, and the hill carries you.
  const { walls, posts } = land.guests, empty = () => { walls.length = posts.length = 0; };
  function settle(f) {
    const g = f.root, turn = g.rotation.y - f.was[1], turned = (a, b, r) => { const c = Math.cos(r), n = Math.sin(r); return [g.position.x + a * c + b * n, g.position.z - a * n + b * c]; }, W = [], P = [], [p0, r0] = f.was;
    for (const [a, b, ...q] of HERE[f.id] || []) if (q.length > 1) walls.push([...turned(a, b, g.rotation.y), ...q, g.rotation.y]); else posts.push([...turned(a, b, g.rotation.y), q[0]]);
    if (!HERE[f.id]) { setDown(f.id, p0.x, p0.z, r0, W, P); for (const [x, z, a, b, r] of W) walls.push([...turned(x - p0.x, z - p0.z, turn), a, b, r + turn]); for (const [x, z, r] of P) posts.push([...turned(x - p0.x, z - p0.z, turn), r]); }
  }
  const solids = () => { empty(); const H = G.tree.home; if (H) posts.push([H[0], H[2], 0.42 * A.size]); for (const i of A.items) if (i.f) settle(i.f); };
  const mound = { s: 0, r: 8, snow: true, fn: (x, z) => { const d = Math.hypot(x - hill.position.x, z - hill.position.z); if (A.on) for (let i = 1; i < HILL.length; i++) if (d < HILL[i][0]) return Math.max(0, lerp(HILL[i - 1][1], HILL[i][1], (d - HILL[i - 1][0]) / (HILL[i][0] - HILL[i - 1][0]))); return null; } }, level = (q) => { q.y = Math.max(0, mound.fn(q.x, q.z) ?? 0, groundAt(q.x, q.z)); return q; }; G.town.floors.push(mound);
  const find = (id) => G.finds.list.find((f) => f.id === id), put = (o, q, turn) => { o.position.copy(q); o.rotation.order = 'YXZ'; o.rotation.set(0, turn, 0); };
  // How a thing gets up: lying flat, thin as paper, then upright, then round.
  const rise = (o, k, r = 0) => { if (k >= 1) { o.rotation.x = r; o.scale.setScalar(1); return; } if (o === A.kite) { o.scale.setScalar(Math.max(0.001, over(k))); return; } const e = k <= 0 ? 0 : over(k), z = smooth((k - 0.3) / 0.55), w = lerp(0.35, 1, smooth(k / 0.4)); o.rotation.x = r - (1 - e) * 1.52; o.scale.set(w, w, lerp(0.03, 1, z)); };

  // Set it all out: the tree stands D ahead and l to the right, and is so many times as large.
  function lay(D, l, size) {
    const T = G.tree, p = spot(D, l); A.size = size * lerp(0.62, 1, smooth(T.grow)); hill.position.copy(p); mound.s = -hill.position.z; mound.r = 9; T.home = [p.x, level(p).y - 0.14, p.z, A.size]; A.items = [];
    for (const f of G.finds.list) {
      if (!f.found || !f.root || !PLACE[f.id]) continue; const P = PLACE[f.id];
      const g = f.root, q = level(spot(P[0], P[1])); f.was ??= [g.position.clone(), g.rotation.y, g.rotation.order]; f.home = 1; put(g, q, towards(q.x, q.z, A.face.x, A.face.z) + P[2]); A.items.push({ o: g, f, d: P[0], turn: P[2], k: 0 }); if (f.id === 'noodles') { put(table, q, g.rotation.y); A.items.push({ o: table, d: P[0], turn: P[2], k: 0 }); }
    }
    A.items.sort((a, b) => a.d - b.d); solids();
  }

  A.kite = find('kite')?.root;
  A.start = () => {
    const s0 = clamp(me.s + 14, 397, 404), x0 = lerp(mid(s0), me.x, 0.6); Object.assign(A, { on: true, t: 0, open: 0, near: false, away: false, grown: 0, wood: false, fall: 0 }); A.at.set(x0, 0, -s0); dir.set(mid(s0 + 24) - x0, 0, -24).normalize(); side.set(-dir.z, 0, dir.x); A.face.copy(A.at); lay(27, 3.4, 1.28); A.s = -G.tree.home[2]; A.edge = Math.max(442, A.s + 15);
    const n = A.items.length, gap = Math.min(0.4, 3.2 / Math.max(1, n)); A.items.forEach((i, j) => { i.due = 1.3 + j * gap; }); A.due = 2.4 + n * gap; G.tree.bloom = 0; G.tree.home[3] = 0.001;
    // Whoever walked with you walks with you still. If you neglected them they stand by themselves, a long way over; if you lost them, there is only the umbrella.
    const C = G.companion; A.alone = null; if (C.state === 'taken' || C.state === 'left') { const q = spot(7.6, 1.9); C.leave(q.x, q.z); A.alone = 0.9; } else if (C.state === 'with' && !C.gone && C.vit < 0.4) { const q = spot(14.5, 5.6); C.goal = [q.x, q.z]; C.x = q.x; C.z = q.z; A.alone = 2.4; } else C.late = true;
    const K = G.child; A.kids = ['home', 'gather', 'back', 'gone', 'sail'].includes(K.state); if (A.kids) { const a = spot(17.4, -2.9), b = spot(15.8, -2.0); A.come = K.state === 'home' ? 9 : 0; K.gather([a.x, a.z], [b.x, b.z], K.state === 'home'); }
    const dog = find('dog'); if (dog?.found) { const q = spot(16.4, 1.3); dog.home = [q.x, q.z]; }
  };
  A.reset = () => {
    A.on = false; A.items = []; empty(); for (const o of [hill, table, A.you, A.blank]) { o.visible = false; o.scale.setScalar(1); } for (const f of G.finds.list) { if (f.was) { rise(f.root, 1); f.root.position.copy(f.was[0]); f.root.rotation.set(0, f.was[1], 0, f.was[2]); f.was = null; if (f.id === 'bell') f.root.visible = false; } f.home = null; }
    G.tree.home = null; G.tree.bloom = 1; const C = G.companion; C.goal = null; C.late = false; C.root.scale.setScalar(1); for (const q of [G.child.k, G.child.s]) q.fig.root.scale.setScalar(1);
  };

  // Overnight, all of it at once; and what the wind shakes down falls like stars.
  const crown = v3();
  function sparks(n, slow) {
    const L = G.tree.group.children[1], p = L.geometry.attributes.position, R = gold.rng; L.updateWorldMatrix(true, false);
    for (let i = 0; i < n; i++) { crown.fromBufferAttribute(p, Math.floor(R() * p.count)).applyMatrix4(L.matrixWorld); const a = R() * 6.283, v = slow ? 0.2 : 0.5 + 1.9 * R(); gold.emit(crown.x, crown.y, crown.z, Math.cos(a) * v, slow ? 0 : 0.6 + 1.5 * R(), Math.sin(a) * v, 4.5 + 4.5 * R(), gold.grain(slow ? 3 : 4), RAIN); }
  }
  A.update = (dt) => {
    if (!A.on) return; A.t += dt; const T = G.tree, H = T.home, C = G.companion, K = G.child; hill.visible = true; A.you.visible = A.blank.visible = false;
    for (const i of A.items) {
      const o = i.o; o.visible = true; if (i.k >= 1) continue; if (!i.up && (A.t > i.due || Math.hypot(o.position.x - me.x, o.position.z - me.z) < 8.5)) { i.up = true; sound.glide(clamp(A.items.indexOf(i) / Math.max(8, A.items.length))); water.ring(o.position.x, o.position.z, 1.3); Paint.mark(o.position.x, o.position.z, 1, 6); }
      if (i.up) i.k = Math.min(1, i.k + dt / 0.95); o.visible = i.up; rise(o, i.k);
    }
    const one = (t0) => smooth((A.t - t0) / 0.7); if (A.alone !== null) { const k = one(A.alone); C.root.scale.set(k || 0.001, over(k || 0.001) || 0.001, k || 0.001); }
    if (A.kids && A.come < 1) { A.come = Math.min(1, Math.max(0, A.t - 1.4) / 0.8); K.k.fig.root.scale.setScalar(Math.max(0.01, over(A.come))); K.s.fig.root.scale.setScalar(Math.max(0.01, over(A.come))); }
    // The tree: out of the ground, up, and into flower.
    A.grown = Math.min(1, A.grown + (A.t > 0.35 ? dt / 2.3 : 0)); H[3] = Math.max(0.001, A.size * (A.grown < 1 ? over(smooth(A.grown)) : 1)); const hk = smooth(A.grown * 1.6); hill.scale.set(Math.max(0.01, hk), Math.max(0.01, hk), Math.max(0.01, hk));
    if (A.grown > 0 && !A.wood) { A.wood = true; sound.paper(1); Paint.mark(H[0], H[2], 1, 9); } if (A.grown >= 1 && (A.t > A.due || Math.hypot(H[0] - me.x, H[2] - me.z) < 17)) { if (!A.open) { sparks(gold.MAX > 9000 ? 900 : 380); sound.star(); sound.done(); G.gust = 1; } A.open = Math.min(1, A.open + dt / 1.7); } T.bloom = A.open;
    if (A.open) { A.fall += dt * (gold.MAX > 9000 ? 34 : 14) * (A.t < A.due + 16 ? 1 : 0.4); const n = Math.floor(A.fall); A.fall -= n; if (n) sparks(n, true); }
    // Those who can, come with you to the edge of the reeds, and wait there; the rest turn to look after you once your back is turned.
    // They stand to both sides of where you will pass.
    const go = Math.hypot(me.vx, me.vz) > 0.8 && me.vz < 0 ? clamp(me.vx / -me.vz, -1, 1) : 0, at = (l, d) => [me.x + go * Math.max(0, A.edge - me.s) + l, -(A.edge + d)];
    if (!A.near && me.s > A.s - 6) { A.near = true; if (A.kids) K.gather(at(-2.6, -0.6), at(-1.7, 0.8), true); const dog = find('dog'); if (dog?.found) dog.home = at(2.6, 1.1); }
    if (!A.away && C.late && C.state === 'with' && me.s > A.edge - 3) { A.away = true; C.goal = at(2.7, 0.3); }
    if ((A.turnT = (A.turnT || 0) - dt) < 0) { A.turnT = 0.5; let any = false; for (const i of A.items) { const p = i.o.position; if (i.k < 1 || me.s < -p.z + 4 || Math.hypot(p.x - me.x, p.z - me.z) < 6 || G.gazeAngle(crown.set(p.x, 1, p.z)) < 62) continue; const y = towards(p.x, p.z, me.x, me.z) + i.turn; if (Math.abs(angleDiff(deg(y), deg(i.o.rotation.y))) > 22) { i.o.rotation.y = y; any = true; } } if (any) solids(); }
  };

  // Seen from where you went: they are all still there, and between the one with the umbrella and the children there is a place for you.
  A.leave = (gold) => {
    const C = G.companion, K = G.child, z = -(A.edge + 0.3), near = C.state === 'with' && C.late; A.gap = gold ? A.blank : A.you; A.me = level(v3(near ? (C.goal ? C.goal[0] : C.x) - 1.5 : A.kids ? K.k.x + 3.2 : me.x, 0, near ? (C.goal ? C.goal[1] : C.z) : z));
    A.gap.position.copy(A.me); A.gap.rotation.y = 0; A.gap.visible = false;
  };
  A.stay = (k, size) => { A.gap.visible = k > 0.01; A.gap.scale.setScalar(Math.max(0.01, over(k)) * size); if (G.companion.state === 'with') G.companion.root.scale.setScalar(size); if (A.kids) for (const q of [G.child.k, G.child.s]) q.fig.root.scale.setScalar(size); };
  // The way from here: down the middle of them, and on into the reeds.
  A.road = () => { const x = me.x - A.at.x, z = me.z - A.at.z; return Math.atan2(dir.x, -dir.z) - clamp((x * side.x + z * side.z) * 0.045, -0.4, 0.4); };
  A.dir = dir; A.side = side; A.spot = spot; return A;
}
