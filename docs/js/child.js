// The small one. A drop of colour falls on the river and somebody takes their first steps. They run
// ahead and point at what grown-ups miss, and every time you look away, they have grown. One day
// there is a boat. No words are needed for any of it, in any language.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { built, PART, sampan } from './town.js';
import { sleeve } from './people.js';
import { painter } from './paint.js';
import { canvasTex, glow } from './brush.js';
import { blot, stroke } from './stroke.js';
import { mid, half, heading } from './land.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, damp, deg, lerp, rad, smooth, FONTS } from './util.js';

const HAIR = 11, BORN = 28, ROBE = '#ee7a2b';
// Age, height as a share of a grown-up's, and how big the head is for that body.
const SHAPE = [[1, 0.47, 1.62], [2.5, 0.55, 1.5], [5, 0.67, 1.36], [8, 0.78, 1.25], [12, 0.91, 1.1], [16, 0.99, 1.02], [20, 1, 1]];
const shapeAt = (a) => { let i = 0; while (i < SHAPE.length - 2 && a > SHAPE[i + 1][0]) i++; const p = SHAPE[i], q = SHAPE[i + 1], t = clamp((a - p[0]) / (q[0] - p[0])); return [lerp(p[1], q[1], t), lerp(p[2], q[2], t)]; };

// Somebody who can be any age, with arms that move. No face: put in whoever you are thinking of.
export function person(G, { robe = ROBE, sash = '#2f6690', hair = '#26232a', skin = '#eecfb2', lantern = false } = {}) {
  const uOld = { value: 0 }, uLive = { value: 0.94 }, uMove = { value: 0 }, mat = built(`
  if (vP > 10.5 && vP < 11.5) { col = mix(vC, vec3(0.95, 0.94, 0.92), uOld); line = smoothstep(0.62, 0.8, nz(vUv * vec2(2.0, 0.6)).a) * 0.4; }
  own = max(wet(vW), uLive); glow += vC * 0.3 * uNight; dens = clamp((0.98 - lum(col)) * 1.05, 0.0, 1.0) * 0.8;`, { pop: 0, uniforms: { uOld, uLive, uMove }, fhead: 'uniform float uOld, uLive;', vhead: 'uniform float uMove;', vert: 'if (sway > 7.5 && sway < 8.5) { float h = max(0.0, 1.0 - p.y); p.z += h * h * (0.05 + 0.2 * uMove) + h * h * 0.05 * sin(uTime * 7.0 + p.x * 9.0) * uMove; }' });
  const make = (parent, fn) => { const B = new Build(); B.fine = 1.7; fn(B); const m = new THREE.Mesh(B.geo(), mat); m.frustumCulled = false; m.name = 'small'; parent.add(m); return m; };
  const root = new THREE.Group(), tilt = new THREE.Group(), head = new THREE.Group(), arms = [1, -1].map((s) => { const g = new THREE.Group(); g.position.set(s * 0.155, 1.29, 0); return g; }); root.add(tilt); tilt.add(head, ...arms); head.position.y = 1.42; root.visible = false;
  make(tilt, (B) => B.use(robe, PART.robe).lathe([[0.25, 0.05], [0.27, 0.09], [0.232, 0.4], [0.182, 0.72], [0.15, 0.95]], 20, { flat: 0.82 }).use(robe).lathe([[0.15, 0.94], [0.168, 1.08], [0.185, 1.2], [0.168, 1.31], [0.1, 1.375], [0.05, 1.4]], 18, { flat: 0.76 }).use(sash).lathe([[0.158, 0.93], [0.166, 0.98], [0.16, 1.04]], 18, { flat: 0.84 }).use('#f6efe0').lathe([[0.062, 1.36], [0.07, 1.4], [0.056, 1.42]], 14));
  make(tilt, (B) => { const lap = (s, o) => B.use('#f6efe0').sweep([v3(s * 0.05, 1.402, 0.03), v3(s * 0.075, 1.345, -0.07 - o), v3(s * 0.03, 1.225, -0.137 - o), v3(-s * 0.055, 1.09, -0.131 - o)], [0.013, 0.017, 0.018, 0.016], 6, { sub: 3, wide: 1.5 }); lap(1, 0); lap(-1, 0.012); B.use(sash).ball(0.05, 0.985, -0.142, 0.03, { sx: 1.4, seg: 8 }); for (const [x, y, z] of [[0.02, 0.62, -0.2], [0.09, 0.55, -0.195]]) B.sweep([v3(0.05, 0.975, -0.142), v3((x + 0.05) / 2, 0.8, -0.178), v3(x, y, z)], [0.014, 0.02, 0.012], 5, { sub: 2, wide: 1.5 }); });
  make(head, (B) => B.use(skin).ball(0, 0.08, -0.004, 0.096, { sy: 1.16 }).tube(v3(0, -0.05, 0), v3(0, 0.04, 0), 0.042).use(hair, HAIR).ball(0, 0.115, 0.024, 0.108, { sy: 1.02 }));
  const two = make(head, (B) => { B.use(hair, HAIR); for (const s of [-1, 1]) B.ball(s * 0.085, 0.205, 0.02, 0.046); B.use('#d8301f').ball(-0.085, 0.175, 0.012, 0.03).ball(0.085, 0.175, 0.012, 0.03); }), one = make(head, (B) => B.use(hair, HAIR).ball(0, 0.242, 0.03, 0.05, { sy: 0.85 }));
  arms.forEach((g, i) => { const s = i ? -1 : 1; make(g, (B) => sleeve(B, v3(-s * 0.012, 0, 0), v3(s * 0.07, -0.26, 0.015), v3(s * 0.05, -0.48, -0.062), { robe, skin, trim: sash })); });
  const feet = [0, 1].map(() => make(root, (B) => B.use('#3a2b2b').ball(0, 0.035, -0.03, 0.055, { sz: 1.9, sy: 0.7 })));
  const phone = new THREE.Group(), pg = glow('#8fd0ff', 0.85, 0.75); { const B = new Build(); B.use('#bfe6ff').box(0, 0, 0, 0.1, 0.17, 0.014); phone.add(new THREE.Mesh(B.geo(), built('own = 1.0; lit = 0.0; glow = vec3(0.2, 0.42, 0.6);', { pop: 0 })), pg); phone.position.set(0, 1.1, -0.36); phone.rotation.x = -0.5; tilt.add(phone); phone.visible = false; }
  if (lantern) { const g = new THREE.Group(), l = glow('#ffb35c', 2.6, 0.6); make(g, (B) => B.use('#6d4a32').tube(v3(0, 0, 0), v3(0, 0.12, -0.62), 0.014, 0.012).tube(v3(0, 0.12, -0.62), v3(0, -0.16, -0.62), 0.005)); const B = new Build(); B.use('#ff8a34', PART.lamp).at(0, -0.36, -0.62, 0, () => B.lathe([[0.06, -0.17], [0.15, -0.1], [0.19, 0], [0.15, 0.1], [0.06, 0.17]], 14)); g.add(new THREE.Mesh(B.geo(), built('own = 1.0;', { pop: 0 })), l); l.position.set(0, -0.36, -0.62); g.position.set(-0.23, 1.02, -0.36); tilt.add(g); }
  const A = [[0, 0], [0, 0]], L = [0, 0], P = { root, tilt, head, uLive, uOld, step: 0, h: 1, age: 1, wet: false };
  // how: what the arms are doing. up: how high they point. look: where the head turns. sit, wob: a fall, a wobble.
  P.pose = (dt, t, { age = 20, old = 0, v = 0, how = 'down', up = 0, look = [0, 0], hop = 0, wob = 0, sit = 0 }) => {
    const [h, k] = shapeAt(age), pace = clamp(v / (1.1 + 1.3 * h), 0, 1.6), s0 = P.step; P.h = h; P.age = age; P.step += (v * dt * 3.5) / (0.42 + 0.58 * h); const st = Math.sin(P.step), sw = 0.6 * pace * st; P.beat = Math.floor(s0 / Math.PI) !== Math.floor(P.step / Math.PI);
    tilt.scale.setScalar(h); head.scale.setScalar(k); two.visible = age < 11; one.visible = !two.visible; uOld.value = old; uMove.value = damp(uMove.value, pace, 6, dt);
    const W = { down: [[0.08 - sw, 0.07], [0.08 + sw, 0.07]], point: [[1.57 + up, 0.03], [0.05, 0.12]], wave: [[2.85, 0.12 + 0.5 * Math.sin(t * 9)], [0.05, 0.1]], out: [[1.35, 0.6 + wob], [1.35, 0.6 - wob]], up: [[2.85, 0.35], [2.85, 0.35]], phone: [[0.98, -0.3], [0.98, -0.3]], lamp: [[0.08 - sw, 0.07], [0.62, 0.12]], point2: [[1.57 + up, 0.03], [0.62, 0.12]], up2: [[2.85, 0.35], [0.9, 0.2]] }[how];
    W.forEach((w, i) => w.forEach((x, j) => { A[i][j] = damp(A[i][j], x, how === 'wave' && j ? 26 : 9, dt); })); arms[0].rotation.set(A[0][0], 0, A[0][1]); arms[1].rotation.set(A[1][0], 0, -A[1][1]); phone.visible = how === 'phone'; pg.material.opacity = 0.55 + 0.2 * Math.sin(t * 3);
    L[0] = damp(L[0], clamp(look[0], -1.2, 1.2), 7, dt); L[1] = damp(L[1], look[1], 7, dt); head.rotation.set(L[1], L[0], 0);
    tilt.position.y = (Math.abs(Math.cos(P.step)) * 0.035 * pace - sit * 0.36) * h + hop; tilt.rotation.set(-0.06 * pace - 0.14 * old + sit * 0.22, 0.06 * st * pace, 0.03 * st * pace + wob * 0.22);
    feet.forEach((m, i) => { const q = P.step + i * Math.PI; m.scale.setScalar(h * lerp(1.25, 1, clamp(age / 12))); m.position.set((i ? 0.085 : -0.085) * h, Math.max(0, Math.cos(q)) * 0.08 * pace * h + hop, (-Math.sin(q) * 0.2 * pace - sit * 0.34) * h); });
  };
  return P;
}

export function createChild(G) {
  const { scene, walk, sound, captions, water, engine } = G, me = walk.me, line = stroke(ROBE, 5, 0.7), pool = blot('#d9441f'), big = person(G), tiny = person(G, { lantern: true });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), painter({ pop: 0, keep: true, frag: 'own = 1.0; col = vec3(0.72, 0.11, 0.05); lit = 0.4; glow = vec3(0.14, 0.02, 0.0); air = 0.0;' })); drop.visible = false; drop.frustumCulled = false;
  scene.add(big.root, tiny.root, drop, engine.layerOf(line.mesh, 4), engine.layerOf(pool.mesh, 4));

  // ---- the boat: a square sail, so that someone looking after it sees who is standing there ----
  const boat = new THREE.Group(), sail = new THREE.Group(), BT = { s: 0, off: 0, v: 0, dir: 1, open: 0 }; {
    const mat = built('own = max(wet(vW), 0.92);', { pop: 0 }), M = (B, g) => { const m = new THREE.Mesh(B.geo ? B.geo() : B, mat); m.frustumCulled = false; m.name = 'boat'; g.add(m); }, P = (u, v) => v3(-0.5 * Math.sin(Math.PI * u) * (0.55 + 0.45 * Math.sin(Math.PI * v)), v * 2.9, (u - 0.5) * 2.5), B = new Build(), F = new Build(); M(sampan({ canopy: false }), boat);
    F.use('#6b4630').tube(v3(-0.5, 0.2, 0), v3(-0.5, 4.5, 0), 0.055, 0.035, 9).use('#d8301f', PART.cloth).tri(v3(-0.5, 4.5, 0), v3(-0.5, 4.05, 0), v3(-0.62, 4.3, 1.15)); M(F, boat);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) B.use(j % 2 ? '#f4e6c6' : '#fbf1da', PART.cloth).quad(P(i / 8, j / 6), P((i + 1) / 8, j / 6), P((i + 1) / 8, (j + 1) / 6), P(i / 8, (j + 1) / 6)); for (let j = 0; j <= 6; j++) for (let i = 0; i < 8; i++) B.use('#7a5238').tube(P(i / 8, j / 6), P((i + 1) / 8, j / 6), 0.025, 0.025, 5); M(B, sail); sail.position.set(-0.42, 1.12, 0); boat.add(sail); boat.visible = false; scene.add(boat);
  }
  const deck = (x) => boat.localToWorld(v3(x, 0.2, 0));

  // ---- pencil marks on a door frame, the way every family keeps them ----
  const RW = 1.1, RH = 2.1, tape = canvasTex(352, 672, { mips: false }), rule = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH).translate(0, RH / 2, 0), new THREE.MeshBasicMaterial({ map: tape.tex, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide })); rule.renderOrder = 899; rule.visible = false; scene.add(engine.layerOf(rule, 3)); let ruleT = 99;
  function measure() {
    const c = tape.ctx, W = 352, H = 672, Y = (a) => H - ((shapeAt(a)[0] * 1.7) / RH) * H, all = [...C.marks.slice(-5), C.age], ink = G.age > 2.5 ? '#f3e2b2' : '#2c2a2d', halo = G.age > 2.5 ? 'rgba(10,16,38,0.9)' : 'rgba(249,243,230,0.95)'; c.clearRect(0, 0, W, H); c.lineCap = 'round'; c.textBaseline = 'middle'; c.textAlign = 'left';
    let last = 1e9; for (let i = all.length - 1; i >= 0; i--) { const y = Y(all[i]), now = i === all.length - 1; if (!now && y - last < 34) continue; last = Math.max(y, last === 1e9 ? y : last); c.strokeStyle = now ? '#d8301f' : ink; for (const [col, w] of [[halo, now ? 16 : 13], [c.strokeStyle, now ? 7 : 4]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(30, y + 2); c.quadraticCurveTo(100, y - 3, now ? 200 : 160, y); c.stroke(); } c.font = `${now ? 78 : 56}px ${FONTS.brush}`; c.shadowColor = halo; c.shadowBlur = 14; c.fillStyle = now ? '#d8301f' : ink; for (let k = 0; k < 3; k++) c.fillText(String(Math.max(1, Math.round(all[i]))), now ? 216 : 176, y + 3); c.shadowBlur = 0; }
    tape.update(); ruleT = 0;
  }

  const bodies = [];
  const actor = (fig) => ({ fig, x: 0, y: 0, z: 0, yaw: 180, vx: 0, vz: 0, v: 0, pt: 0, skip: null, f: null, side: 1, ph: Math.random() * 9 }), K = actor(big), S = actor(tiny);
  const C = { state: 'off', t: 0, age: 1, seen: 1, marks: [], look: 0, bye: 0, looked: false, leads: false, dist: 0, at: v3(), over: v3(), told: {}, idle: 0, away: 0, hello: 99, k: K, s: S };
  // Who is walking here now, so that the others can step aside.
  C.bodies = () => { bodies.length = 0; if (big.root.visible && !K.aboard && ['first', 'with', 'home'].includes(C.state)) bodies.push(K); if (tiny.root.visible && !S.aboard && C.state === 'home') bodies.push(S); return bodies; };
  C.reset = () => { K.way = S.way = null; Object.assign(C, { state: 'off', t: 0, age: 1, seen: 1, marks: [], look: 0, bye: 0, looked: false, leads: false, told: {}, idle: 0, away: 0, hello: 99 }); for (const q of [K, S]) Object.assign(q, { pt: 0, skip: null, f: null, vx: 0, vz: 0, v: 0, goal: null }); big.root.visible = tiny.root.visible = boat.visible = drop.visible = rule.visible = false; line.set(0, 0, 0); pool.set(0, 0); ruleT = 99; };
  C.hide = () => { big.root.visible = tiny.root.visible = boat.visible = drop.visible = rule.visible = false; line.set(0, 0, 0); pool.set(0, 0); };

  // On the last evening they are under the tree; run: they go there on their own feet.
  C.gather = (a, b, run = false) => { if (C.state !== 'gather') { C.state = 'gather'; C.t = 0; C.age = 40; line.set(0, 0, 0); K.aboard = S.aboard = false; if (!run) K.y = S.y = 0; ruleT = 99; } K.goal = a; S.goal = b; if (!run) for (const [q, p] of [[K, a], [S, b]]) { Object.assign(q, { x: p[0], z: p[1], vx: 0, vz: 0 }); q.yaw = to(q, me.x, me.z); } };

  // ---- getting about ----
  // Nobody stands inside anybody, not even while they wave.
  function aside(q, dt, free = false) {
    const x0 = q.x, z0 = q.z, move = (x, z) => { if (free) { q.x = x; q.z = z; } else walk.stepTo(q, x, z, 0.32); };
    const away = (o, r) => { const ox = q.x - o.x, oz = q.z - o.z, gap = Math.hypot(ox, oz); if (gap < r) move(q.x + (ox / (gap || 1)) * (r - gap), q.z + (oz / (gap || 1)) * (r - gap)); }; away(me, 0.85); if (['with', 'left'].includes(G.companion.state) && Math.abs(G.companion.y - q.y) < 1) away(G.companion, 0.78); if (q === S) away(K, 0.6); if (!free) walk.room(q, [me, ...(['with', 'left'].includes(G.companion.state) ? [G.companion] : []), ...C.bodies()], 0.55, 0.3, dt); return Math.hypot(q.x - x0, q.z - z0) / Math.max(dt, 0.001);
  }
  const stand = (q, dt) => { q.v = Math.max(q.v, Math.min(4, aside(q, dt))); };
  function go(q, tx, tz, vmax, dt, near = 0.25) {
    const far = Math.hypot(tx - q.x, tz - q.z), free = q.goal || C.state === 'board'; if (!free) { [tx, tz] = walk.fit(tx, tz, q.y, 0.4); [tx, tz] = walk.guide(q, tx, tz); }
    const ex = tx - q.x, ez = tz - q.z, d = Math.hypot(ex, ez) || 0.001, want = far < near ? 0 : Math.min(vmax, (free || q.way?.ok ? d : Math.max(d, 1.5)) * 2.4), x0 = q.x, z0 = q.z; q.vx = damp(q.vx, (ex / d) * want, 5, dt); q.vz = damp(q.vz, (ez / d) * want, 5, dt); const move = (x, z) => { if (free) { q.x = x; q.z = z; } else walk.stepTo(q, x, z, 0.32); }; move(q.x + q.vx * dt, q.z + q.vz * dt);
    aside(q, dt, free);
    q.v = Math.min(Math.hypot(q.vx, q.vz), Math.hypot(q.x - x0, q.z - z0) / Math.max(dt, 0.001) + 0.05);
    if (q.v > 0.35) q.yaw += angleDiff(deg(Math.atan2(q.vx, -q.vz)), q.yaw) * (1 - Math.exp(-7 * dt)); return far;
  }
  const to = (q, x, z) => deg(Math.atan2(x - q.x, q.z - z)), face = (q, x, z, dt, k = 6) => { q.yaw += angleDiff(to(q, x, z), q.yaw) * (1 - Math.exp(-k * dt)); }, atMe = (q) => [-rad(angleDiff(to(q, me.x, me.z), q.yaw)), clamp(Math.atan2(me.y + 1.6 - q.y - 1.5 * q.fig.h, Math.max(1, Math.hypot(me.x - q.x, me.z - q.z))), -0.3, 0.6)];
  const put = (q, x, z) => { const p = walk.fit(x, z, me.y, 0.4), ok = walk.clear(me.x, me.z, p[0], p[1], me.y) && walk.floorAt(p[0], p[1], me.y)[0] > me.y - 1.2, b = ok ? p : walk.behind(2.5); q.x = b[0]; q.z = b[1]; q.way = null; q.vx = q.vz = q.v = 0; q.y = walk.floorAt(q.x, q.z, me.y)[0]; }, beside = (q, yaw, d) => put(q, me.x + Math.sin(rad(yaw)) * d, me.z - Math.cos(rad(yaw)) * d), hopping = (g, n = 2, h = 0.2) => (g < n * 0.36 ? Math.abs(Math.sin((g / 0.36) * Math.PI)) * h : 0);
  function draw(q, dt, t, o) {
    const f = q.fig; if (!q.aboard) q.y = damp(q.y, walk.floorAt(q.x, q.z, q.y)[0], 12, dt); f.pose(dt, t, { v: q.v, ...o }); f.root.position.set(q.x, q.y, q.z); f.root.rotation.y = rad(-q.yaw); f.root.visible = true; if (f.beat && q.v > 0.4 && q.y < 0.03) water.ring(q.x, q.z, 0.25 + 0.3 * f.h);
  }
  // Running ahead, and pointing. A child sees the small things first.
  function play(q, dt, t, lamp, side, lead) {
    const h = rad(me.yawWay), c = Math.cos(h), n = Math.sin(h), vmax = clamp(me.speed * 1.35 + 2.8, 2.8, 9.5), hot = G.finds.hot, down = lamp ? 'lamp' : 'down'; C.leads = false;
    if (hot && hot === q.f && hot.t < 2) { if (hot.t < 0.05 + dt) sound.laugh(q, q.fig.age); q.vx *= 0.8; q.vz *= 0.8; q.v *= 0.8; stand(q, dt); face(q, me.x, me.z, dt); line.set(0, 0, 0); return { how: lamp ? 'up2' : 'up', hop: hopping(hot.t, 4, 0.24), look: atMe(q) }; }
    const f = G.phoneUp ? null : G.finds.next(); if (f !== q.f) { q.f = f; q.pt = 0; q.side = f && angleDiff(deg(Math.atan2(f.at.x - me.x, me.z - f.at.z)), me.yawWay) > 0 ? -1 : 1; }
    if (f && f !== q.skip) {
      const dx = f.at.x - me.x, dz = f.at.z - me.z, d = Math.hypot(dx, dz) || 1, k = clamp(d * 0.42, 1.9, 4.6), w = 1.05 * q.side, left = go(q, me.x + (dx / d) * k - (dz / d) * w, me.z + (dz / d) * k + (dx / d) * w, vmax, dt, 0.45); C.leads = true;
      if (left > 1.3) { line.set(0, 0, 0); return { how: down, look: [0, 0] }; }
      const g0 = q.pt % 3.6; q.pt += dt; const g = q.pt % 3.6, H = q.fig.h, ex = f.at.x - q.x, ez = f.at.z - q.z, e = Math.hypot(ex, ez) || 1, up = clamp(Math.atan2(f.at.y - q.y - 1.29 * H, e), -0.5, 1.15); if (g < g0 || q.pt <= dt) sound.laugh(q, q.fig.age); if (q.pt > 18) q.skip = f; face(q, f.at.x, f.at.z, dt, 9);
      const L = q.pt % 5.2, P = line.p; P[0].set(q.x + (ex / e) * 0.6 * H, q.y + (1.29 + Math.sin(up) * 0.52) * H + 0.02, q.z + (ez / e) * 0.6 * H); P[3].copy(f.at); P[1].lerpVectors(P[0], P[3], 0.3); P[1].y += 0.3 + e * 0.07; P[2].lerpVectors(P[0], P[3], 0.72); P[2].y += 0.4 + e * 0.12; line.set(smooth((L - 2.4) / 1.1) * 0.98, smooth((L - 0.25) / 1.0), 0.85 * clamp(q.v < 1.5 ? 1 : 0));
      return { how: lamp ? 'point2' : 'point', up, hop: hopping(g, 2, 0.16), look: g > 2.1 ? atMe(q) : [0, up * 0.6] };
    }
    line.set(0, 0, 0); const a = side + 0.6 * Math.sin(t * 0.53 + q.ph), b = lead + 1.7 * Math.sin(t * 0.37 + q.ph); go(q, me.x + c * a + n * b, me.z + n * a - c * b, vmax, dt, 0.5); const g = (t * 0.9 + q.ph) % 7; if (C.looked && me.speed < 0.7 && C.dist < 9) face(q, me.x, me.z, dt, 3); return { how: down, hop: q.v > 1 && g < 1.4 ? hopping(g, 3, 0.13) : 0, look: C.looked ? atMe(q) : [0.5 * Math.sin(t * 0.7 + q.ph), 0] };
  }

  // ---- their life ----
  C.start = () => {
    if (C.state !== 'off') return; const hd = deg(heading(me.s)), y = hd + clamp(angleDiff(G.yaw, hd), -28, 28), s = me.s + 8.5 * Math.cos(rad(y)), x = clamp(me.x + 8.5 * Math.sin(rad(y)), mid(s) - half(s) + 2, mid(s) + half(s) - 2); put(K, x, -s); K.y = 0; K.yaw = to(K, me.x, me.z); C.state = 'drop'; C.t = 0; C.age = 1; pool.mesh.position.set(x, 0.045, -s); pool.mesh.scale.setScalar(2.3);
  };
  C.afterPhone = () => { if (!['with', 'first'].includes(C.state)) return; C.state = 'with'; beside(K, G.yaw - 9, 4.4); K.yaw = to(K, me.x, me.z); C.away = 9; C.hello = 0; };
  const leave = () => { C.state = 'board'; C.t = 0; C.age = Math.max(C.age, 19); line.set(0, 0, 0); };
  C.update = (dt, t) => {
    if (C.state === 'off') return; C.t += dt; const T = C.t, free = G.free, st = C.state;
    C.at.set(K.x, K.y + 1.15 * big.h, K.z); C.over.set(K.x, K.y + 1.85 * big.h + 0.35, K.z); C.dist = Math.hypot(K.x - me.x, K.z - me.z); const ang = G.gazeAngle(C.at), here = big.root.visible && !G.phoneUp, view = here && ang < 30 && C.dist < 60; C.looked = here && C.dist < 90 && ang < clamp(deg(Math.atan(0.7 / Math.max(1, C.dist))), 4.5, 20); if (C.looked) C.look += dt;
    if (pool.mesh.visible && st !== 'drop') { C.wetT = (C.wetT || 0) + dt; pool.set(0.15 + 0.8 * (1 - Math.exp(-C.wetT * 1.3)), 0.75 * (1 - smooth((C.wetT - 2) / 7))); }

    if (st === 'drop') {                                // colour, falling
      const u = T / 1.1; drop.visible = u < 1; drop.position.set(K.x, 10 * (1 - u * u) + 0.1, K.z); drop.scale.set(1, 1 + 0.9 * u, 1); if (u >= 1) { sound.drop(K); for (const r of [0.5, 0.9, 1.4]) water.ring(K.x, K.z, r); C.state = 'first'; C.t = 0; C.wetT = 0; pool.set(0.1, 0.7); sound.lullaby('box'); }
    } else if (st === 'first') {                        // and somebody takes their first steps, while you watch
      const fell = C.fall, down = fell !== undefined && T - fell < 1.5, sit = down ? Math.sin(Math.PI * clamp((T - fell) / 1.5)) : 0; let left = C.dist; if (T > 1.5 && !down && (view || T > 9)) { left = go(K, me.x, me.z, 1.05, dt, 1.2); if (fell === undefined && T > 3 && C.dist < 6.2) { C.fall = T; water.ring(K.x, K.z, 0.9); sound.ripple(K); } } else { K.vx *= 0.8; K.vz *= 0.8; K.v *= 0.8; stand(K, dt); } face(K, me.x, me.z, dt);
      const e = clamp(T / 0.8), pop = e < 1 ? 1 + 2.2 * Math.pow(e - 1, 3) + 1.2 * Math.pow(e - 1, 2) : 1; draw(K, dt, t, { age: 1, how: 'out', wob: 0.32 * Math.sin(t * 5.2) * (1 - sit), sit, look: atMe(K) }); big.root.scale.setScalar(Math.max(0.02, pop));
      if (left < 2 || T > 16 || K.z > me.z + 3) { C.state = 'with'; C.t = 0; C.hello = 0; C.fall = undefined; big.root.scale.setScalar(1); sound.laugh(K, 1); captions.near(() => C.over, say(LINES.kid, G.vars), 4.4, { key: 'child', up: 5 }); G.onLook('child', C.at, 2); }
    } else if (st === 'with') {
      // Nobody grows while you are looking at them. Look away, and it all happens at once.
      const lo = free ? Math.max(C.age, Math.min(6.5, C.age + dt * 0.7)) : clamp(G.years() - BORN - 1, 1, 27);
      if (view) { if (C.away > 0.6 && C.age - C.seen > 1.5) { C.marks.push(C.seen); measure(); sound.grow(K); C.hello = 0; if (!C.told.grew) { C.told.grew = 1; captions.near(() => C.over, say(LINES.grew, G.vars), 4, { key: 'child', up: 5 }); } } C.seen = C.age; C.away = 0; if (!free && C.age < lo - 5) C.age += dt * 1.2; } else { C.away += dt; C.age = free ? lo : Math.min(lo + 4, Math.max(C.age + dt * 0.55, lo)); }
      C.hello += dt; const a = C.age, teen = a > 13 && a < 18.6; C.idle = C.looked && C.dist < 14 ? Math.max(0, C.idle - dt * 3.5) : Math.min(3, C.idle + dt); if (C.dist > 15 && !view) beside(K, G.yaw - 110, 7);
      let o; if (G.phoneUp) { K.vx *= 0.9; K.vz *= 0.9; K.v = 0; stand(K, dt); o = {}; } else if (C.hello < 2.2) { K.vx *= 0.85; K.vz *= 0.85; K.v *= 0.85; stand(K, dt); face(K, me.x, me.z, dt); o = { how: 'wave', hop: a < 12 ? hopping(C.hello, 2, 0.14) : 0, look: atMe(K) }; } else if (a < 13) o = play(K, dt, t, false, -1.7, 3.8);
      else {                                            // nearly grown: a little further off, and looking at their own hands
        line.set(0, 0, 0); C.leads = false; const h = rad(me.yawWay), sd = teen ? -2.9 : -1.9, ld = teen ? 5 : 3.4; go(K, me.x + Math.cos(h) * sd + Math.sin(h) * ld, me.z + Math.sin(h) * sd - Math.cos(h) * ld, clamp(me.speed * 1.3 + 2.2, 2.2, 9), dt, 0.6); const busy = teen && C.idle > 1.4; if (C.busy && !busy) C.hello = 0.6; C.busy = busy; o = { how: busy ? 'phone' : 'down', look: busy ? [0, -0.5] : C.looked ? atMe(K) : [0, 0] };
      }
      draw(K, dt, t, { age: a, ...o }); if (!free && me.s > 178) leave();
    } else if (st === 'board') {                        // there is a boat
      if (C.age < 19.5) C.age += dt * 2; const p = deck(1.25); if (!K.aboard) { const d = go(K, p.x, p.z, clamp(me.speed * 1.4 + 3, 4.6, 12), dt, 0.1); if (d < 0.7 || G.phoneUp || T > 12) { K.aboard = true; C.t = 0; sound.ripple(K); } draw(K, dt, t, { age: C.age, look: [0, 0] }); }
      else { K.x = p.x; K.y = p.y; K.z = p.z; K.v = 0; face(K, me.x, me.z, dt, 5); draw(K, dt, t, { age: C.age, how: T > 0.7 ? 'wave' : 'down', look: atMe(K) }); if (T > 2.2 && (C.dist < 15 || T > 7 || G.phoneUp || BT.s < me.s + 6)) { C.state = 'sail'; C.t = 0; sound.lullaby('flute'); if (!G.phoneUp) captions.center(say(LINES.bye, G.vars), 4.6, { key: 'child' }); } }
    } else if (st === 'sail') {                         // Look for as long as you can.
      BT.v = damp(BT.v, Math.max(3.9 + T * 0.1, me.speed * 1.06 + 0.9), 0.9, dt); BT.open = damp(BT.open, 1, 1.6, dt); if (C.looked) { C.bye += dt; C.last = T; } const p = deck(1.25); K.x = p.x; K.y = p.y; K.z = p.z; K.v = 0; const wave = T < 5 || T - (C.last ?? 0) < 2.5; if (wave) face(K, me.x, me.z, dt, 5); else K.yaw += angleDiff(deg(heading(BT.s)), K.yaw) * (1 - Math.exp(-2 * dt));
      draw(K, dt, t, { age: 24, how: wave ? 'wave' : 'down', look: wave ? atMe(K) : [0, 0] }); if (BT.s > 318 || C.dist > 135) { C.state = 'gone'; K.aboard = false; big.root.visible = boat.visible = false; G.onGone(C.bye); }
    } else if (st === 'gone') { if (!free && me.s > 346 && !G.phoneUp && G.phone.state === 'rest') { C.state = 'back'; C.t = 0; Object.assign(BT, { s: Math.min(me.s + 72, 452), off: -3.5, v: 8, dir: -1, open: 1 }); boat.visible = true; sound.lullaby('box'); } }
    else if (st === 'back') {                           // and one winter night, a light comes up the river
      const stop = me.s + 9; BT.v = damp(BT.v, clamp((BT.s - stop) * 0.55, 0, 9), 2, dt); if (BT.s - stop < 7) BT.open = damp(BT.open, 0.12, 1.5, dt); const p = deck(-1.15), p2 = deck(-1.95); K.aboard = S.aboard = true; Object.assign(K, { x: p.x, y: p.y, z: p.z, v: 0 }); Object.assign(S, { x: p2.x, y: p2.y, z: p2.z, v: 0 }); face(K, me.x, me.z, dt); face(S, me.x, me.z, dt); draw(K, dt, t, { age: 40, old: 0.35, how: BT.s - me.s < 40 ? 'wave' : 'down', look: atMe(K) }); draw(S, dt, t, { age: 4, how: 'up2', hop: hopping(t % 1.8, 2, 0.12) });
      if (BT.s - stop < 1.2 || T > 14) { C.state = 'home'; C.t = 0; K.aboard = S.aboard = false; K.y = S.y = 0; sound.laugh(S, 4); sound.ripple(S); captions.near(() => v3(S.x, S.y + 1.7, S.z), say(LINES.home, G.vars), 4.6, { key: 'child', up: 6 }); G.onLook('child', C.at, 3); }
    } else if (st === 'home' || st === 'gather') {      // two of them now
      if (st === 'home') { BT.off = damp(BT.off, -half(BT.s) + 3, 0.5, dt); BT.v = 0; draw(S, dt, t, { age: 4, ...play(S, dt, t, true, -0.9, 3.4) }); const h = rad(me.yawWay); if (T < 1.6) { face(K, me.x, me.z, dt); K.v = 0; stand(K, dt); } else go(K, me.x - Math.cos(h) * 1.9 + Math.sin(h) * 2.6, me.z - Math.sin(h) * 1.9 - Math.cos(h) * 2.6, clamp(me.speed * 1.3 + 2.2, 2.2, 9), dt, 0.5); draw(K, dt, t, { age: 40, old: 0.35, how: T < 1.6 ? 'wave' : 'down', look: C.looked ? atMe(K) : [0, 0] }); if (C.dist > 18 && !view) beside(K, G.yaw - 110, 7); if (Math.hypot(S.x - me.x, S.z - me.z) > 18 && G.gazeAngle(v3(S.x, 1, S.z)) > 40) beside(S, G.yaw - 130, 6); }
      else for (const q of [K, S]) if (q.goal) { const d = go(q, q.goal[0], q.goal[1], 7, dt, 0.2); if (d < 0.6) face(q, me.x, me.z, dt); const small = q === S, wav = small || Math.sin(t * 0.4 + 1) > 0.2; draw(q, dt, t, { age: small ? 4 : 40, old: small ? 0 : 0.35, how: d > 0.6 ? (small ? 'lamp' : 'down') : small ? 'up2' : wav ? 'wave' : 'down', hop: small ? hopping(t % 2.6, 3, 0.16) : 0, look: atMe(q) }); }
    }

    if (!free && !boat.visible && me.s > 140 && ['first', 'with'].includes(C.state)) { Object.assign(BT, { s: 199, off: 3.4, v: 0, dir: 1, open: 0.12 }); boat.visible = true; }
    if (boat.visible) { const D = BT.dir; BT.s += BT.v * D * dt; if (D > 0 && BT.v > 0.2) BT.off = damp(BT.off, 0, 0.12, dt); boat.position.set(mid(BT.s) + BT.off, 0.05 + 0.03 * Math.sin(t * 0.9), -BT.s); boat.rotation.set(0.025 * Math.sin(t * 0.7), -Math.PI / 2 - heading(BT.s) + (D < 0 ? Math.PI : 0) + 0.04 * Math.sin(t * 0.31), 0.02 * Math.sin(t * 0.8)); sail.scale.set(BT.open, BT.open, 1); boat.updateMatrixWorld(); if (C.state === 'home' && BT.s < me.s - 45) boat.visible = false; }
    ruleT += dt; const show = ruleT < 3.6 ? Math.min(clamp(ruleT / 0.35), clamp((3.6 - ruleT) / 0.6)) * (1 - clamp((G.page || 0) * 3)) : 0; rule.material.opacity = show; rule.visible = show > 0.01; if (rule.visible) { const y = Math.atan2(K.x - me.x, me.z - K.z), w = 0.34 + 0.26 * big.h; rule.position.set(K.x + Math.cos(y) * (w + 0.18), K.y, K.z + Math.sin(y) * (w + 0.18)); rule.rotation.y = -y; }
  };
  return C;
}
