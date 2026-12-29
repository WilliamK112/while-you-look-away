// The last evening. You turn round, and under the tree you planted stands everyone and everything
// you really looked at. Then the walk ends the way it began, only backwards: the world goes flat
// and is a painting again, and this time you are in it.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { built, PART } from './town.js';
import { figure } from './people.js';
import { mid } from './land.js';
import { Paint } from './paint.js';
import { clamp, damp, deg, lerp, rad, smooth } from './util.js';

// Where things stand: metres from you towards the tree, metres to the right, and a turn.
const PLACE = {
  tea: [8.6, 3.3, 0], elders: [10.4, 5.6, -0.3], music: [9.8, -4.9, 0.35], rabbit: [6.8, -3.5, 0.4], cat: [12.6, -8.2, 0.35], noodles: [12.8, 9.0, -0.4],
  swing: [17, -8.5, 0.3], kite: [15, -14, 0.4], bell: [19, 12.5, -0.35],
  stove: [6.7, 5.3, 0], fox: [5.7, -5.5, 0], deer: [15.2, -5.3, 0], buffalo: [8.3, 9.8, 0], nest: [11.4, -12.6, 0], dandelion: [4.7, -3.4, 0], butterfly: [10.4, -1.3, 0], fireflies: [12.5, 1.3, 0],
  frog: [3.7, 3.3, 0], lotus: [4.6, 4.6, 0], dragonfly: [3.4, -5.2, 0], ducks: [8.7, -8.7, 0],
};
const FAR = 21;

export function createGather(G) {
  const { scene, walk, land, sound } = G, me = walk.me, A = { on: false, seen: false, t: 0, items: [], at: v3(), you: null }, mat = built('own = max(wet(vW), 0.97); glow += vC * 0.12 * uNight;', { pop: 0 });
  const solid = (fn, m = mat) => { const B = new Build(); fn(B); const o = new THREE.Mesh(B.geo(), m); o.frustumCulled = false; o.visible = false; o.name = 'gather'; scene.add(o); return o; };
  // A little hill of snow for the tree, a table for the noodles, and you, as somebody else would paint you.
  const hill = solid((B) => B.use('#f3f7ff').lathe([[7.4, -0.3], [6.2, 0.1], [4.2, 0.45], [2, 0.66], [0.01, 0.72]], 40)), table = solid((B) => { B.use('#7a5238').box(0.05, 0.74, 1.36, 1.7, 0.08, 0.7); for (const x of [-0.7, 0.8]) for (const z of [1.1, 1.62]) B.box(x, 0, z, 0.08, 0.74, 0.08); });
  A.you = solid((B) => { B.fine = 1.7; figure(B, { robe: '#4a4f7a', sash: '#c8402e', hair: '#f0ece2', arms: 'down' }); B.use('#6d4a32').tube(v3(-0.36, 0.02, -0.3), v3(-0.3, 1.02, -0.12), 0.018, 0.016, 6).use('#3a2b2b').ball(0.085, 0.035, -0.03, 0.055, { sz: 1.9, sy: 0.7 }).ball(-0.085, 0.035, -0.1, 0.055, { sz: 1.9, sy: 0.7 }); }, built('own = 1.0; glow += vC * 0.12 * uNight;', { pop: 0 }));
  const dir = v3(), side = v3(), spot = (d, l, out = v3()) => out.set(A.at.x + dir.x * d + side.x * l, 0, A.at.z + dir.z * d + side.z * l), facing = (x, z) => deg(Math.atan2(A.at.x - x, z - A.at.z));
  const find = (id) => G.finds.list.find((f) => f.id === id);

  // Set it all out behind your back, as many times as it takes until you turn round.
  function lay() {
    A.at.set(me.x, 0, me.z); const tz = Math.max(me.s - FAR, 408), tx = lerp(mid(tz), me.x, 0.7); dir.set(tx - me.x, 0, -tz - me.z); const D = dir.length(); dir.normalize(); side.set(-dir.z, 0, dir.x); A.D = D; const k = D / FAR;
    const T = G.tree, p = spot(D, 1.5); T.home = [p.x, 0.55, p.z, lerp(1.25, 2.1, smooth(T.grow))]; hill.position.set(p.x, 0, p.z); hill.visible = true; A.items = [];
    for (const f of G.finds.list) {
      if (!f.found) continue; if (f.id === 'dog') { const q = spot(4.7, 2.1); f.home = [q.x, q.z]; continue; }
      if (f.id === 'fisher') { const m = G.town.movers.find((o) => o.o === G.town.fisher), q = spot(14 * k, 13); m.s = -q.z; m.off = q.x - mid(m.s); continue; }
      const P = PLACE[f.id]; if (!P || !f.root) continue; const g = f.root, q = spot(P[0] * k, P[1]); f.was ??= [g.position.clone(), g.rotation.y]; f.home = true; g.position.copy(q); g.rotation.y = rad(180 - facing(q.x, q.z)) + P[2]; A.items.push(g); if (f.id === 'noodles') { table.position.copy(q); table.rotation.y = g.rotation.y; table.visible = true; A.items.push(table); }
    }
    // Whoever walked with you: close by if you kept looking, far off if you didn't. If you lost them, there is only the umbrella.
    const C = G.companion; if (C.state === 'taken' || C.state === 'left') { const q = spot(6.2, 1.5); C.leave(q.x, q.z); } else if (C.state === 'with') { const q = C.gone || C.vit > 0.4 ? spot(6.0, 1.45) : spot(13 * k, 3.6); C.goal = [q.x, q.z]; if (!A.seen) { C.x = q.x; C.z = q.z; } }
    const K = G.child; if (['home', 'gather', 'back', 'gone', 'sail'].includes(K.state)) { const a = spot(6.9, -1.5), b = spot(5.0, -0.55); K.gather([a.x, a.z], [b.x, b.z]); }
  }
  A.start = () => { A.on = true; A.seen = false; A.t = 0; lay(); };
  A.reset = () => { A.on = A.seen = false; for (const o of [hill, table, A.you]) o.visible = false; for (const f of G.finds.list) { if (f.was) { f.root.position.copy(f.was[0]); f.root.rotation.y = f.was[1]; f.was = null; } f.home = null; } G.tree.home = null; G.companion.goal = null; };
  // The tree is what you turn towards.
  A.update = (dt) => {
    if (!A.on) return; A.t += dt; const T = G.tree, off = T.home ? G.gazeAngle(v3(T.home[0], 5, T.home[2])) : 0;
    if (!A.seen) { if (off < 50) { A.seen = true; const D = find('dandelion'); if (D?.home) D.t = 0; for (const g of [...A.items, hill]) Paint.mark(g.position.x, g.position.z, 1, 6); Paint.mark(me.x, me.z, 1, 12); } else if (Math.hypot(me.x - A.at.x, me.z - A.at.z) > 3) lay(); }
    for (const g of A.items) g.visible = true; hill.visible = true; A.you.visible = false;
  };
  // The old one in the picture, standing where you stand.
  A.paint = (on) => { A.you.visible = on; A.you.position.set(me.x, me.y, me.z); A.you.rotation.y = rad(-deg(Math.atan2(dir.x, -dir.z))); hill.visible = true; for (const g of A.items) g.visible = true; };
  A.dir = dir; A.side = side; A.spot = spot; return A;
}
