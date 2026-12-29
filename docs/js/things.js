// The dream, the worry, the phone, the tree and the lights: five things that each want something
// different from your eyes.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RIVER, WALK } from './config.js';
import { Build, v3 } from './shape.js';
import { built, PART } from './town.js';
import { painter, U } from './paint.js';
import { WING, paperCrane, sittingCrow } from './fauna.js';
import { canvasTex, glow, glowMat } from './brush.js';
import { mid, half, onBank, groundAt, inWall } from './land.js';
import { LEAF } from './flora.js';
import { FEED, LINES, NOTES, lang, say } from './text.js';
import { angleDiff, clamp, damp, deg, lerp, mulberry32, rad, roundRect, smooth, wrapText, FONTS } from './util.js';

const TAU = Math.PI * 2;

// ---- the dream: a gold paper crane that only waits while you look at it ----
export function createDream(G) {
  const { scene, walk, sound, captions, fauna } = G, beat = { value: 1 }, wing = { value: 0 }, rest = { value: 1 }, C = { state: 'off', at: v3(0, 2, -40), to: v3(), from: v3(), t: 0, k: 0, held: 0, lapse: 0, look: 0, years: null, told: {}, n: 0, yaw: 0 };
  const mat = painter({ pop: 0, keep: true, side: THREE.DoubleSide, vhead: 'attribute float sway; uniform float uBeat, uWing, uGlide;' + WING, vert: 'flap(p, n, sway, uWing, uBeat, uGlide, 0.69);', uniforms: { uBeat: beat, uWing: wing, uGlide: rest }, frag: 'own = 1.0; lit = 0.45; col = mix(vec3(0.93, 0.66, 0.2), vec3(1.0, 0.88, 0.5), smoothstep(-0.3, 0.9, N.y)); glow = vec3(0.3, 0.19, 0.04); air *= 0.45;' });
  const m = new THREE.Mesh(paperCrane(1.15, '#e9b23c', 9), mat), halo = glow('#ffc24a', 2.6, 0.4), g = new THREE.Group(); m.frustumCulled = false; halo.material.depthTest = false; halo.renderOrder = 8; g.add(m, halo); g.visible = false; scene.add(g);
  C.group = g;
  // It never waits in the middle of the road. It waits up the bank, or on top of a bridge, so you have to turn off and climb.
  let pace = 3; const damp0 = (v) => (pace += (v - pace) * 0.08);
  function perch(ahead = 26) {
    const side = C.n++ % 2 ? -1 : 1, r = C.n * 0.618 % 1; let s = Math.min(walk.me.s + ahead, 458), d = lerp(2.5, 12, r); const top = [[G.town.moon, G.town.moonTop(0)], [G.town.covered, G.town.deckY]].find(([o]) => -o.position.z > walk.me.s + 13 && -o.position.z < walk.me.s + 44);
    if (!top && s < 408) {                              // somewhere open, where it can be seen from the river
      let best = -1; for (let i = 0; i < 14; i++) { const s2 = s + ((i * 0.38) % 1) * 9 - 3, d2 = 1.6 + ((i * 0.618 + r) % 1) * 9, q = onBank(s2, d2, side); let room = 9; for (const [x, z, R] of G.land.solids) if (Math.abs(z - q.z) < 9) { const a = x - mid(-z), near = Math.abs(a) - half(-z) < d2 ? 0.7 : 1; room = Math.min(room, (Math.hypot(x - q.x, z - q.z) - R * 2) * near); } for (const w of G.land.walls) if (Math.abs(w[1] - q.z) < 14 && inWall(w, q.x, q.z, 2.4)) room = -1; if (room > best) { best = room; s = s2; d = d2; } }
    }
    const p = s > 408 ? v3(mid(s) + side * 9 * r, 0, -s) : onBank(s, d, side); C.top = !!top; if (top) p.copy(top[0].position).setY(top[1]);
    C.from.copy(C.at); C.to.set(p.x, Math.max(0, p.y) + 1.65 + 0.4 * r, p.z); C.t = 0; C.state = 'fly'; C.span = clamp(C.from.distanceTo(C.to) / 11, 1.6, 4); }
  C.perch = perch;
  C.reset = () => { Object.assign(C, { state: 'off', held: 0, look: 0, years: null, told: {}, n: 0, k: 0 }); g.visible = false; fauna.cranes.set(0); };
  C.start = () => { if (C.state !== 'off') return; C.at.set(walk.me.x + 4, 16, walk.me.z - 60); g.visible = true; perch(27); };
  // Nobody came for it, and the walk is over: it goes on without you.
  C.leave = () => { if (C.state !== 'fly' && C.state !== 'wait') return; C.from.copy(C.at); C.to.set(C.at.x + 40, 60, C.at.z - 150); C.t = 0; C.looked = false; C.state = 'gone'; };
  C.update = (dt, t) => {
    if (C.state === 'off') return; const me = walk.me; C.t += dt;
    if (C.state === 'gone') { if (!g.visible) return; const u = clamp(C.t / 9); C.at.lerpVectors(C.from, C.to, u * u); C.yaw = 15; if (u >= 1) g.visible = false; }
    else if (C.state === 'done') { C.looked = false;       // it wheels above you for the rest of your life
      const a = t * 0.35; C.at.lerp(v3(me.x + Math.cos(a) * 9, 9 + Math.sin(t * 0.6), me.z - 8 + Math.sin(a) * 9), 1 - Math.exp(-1.2 * dt)); C.yaw = -deg(a) + 180; fauna.cranes.c.lerp(v3(me.x, 0, me.z), 1 - Math.exp(-0.6 * dt)); fauna.cranes.set(clamp(lerp(1, G.age > 2.5 ? 0.4 : 0.14, smooth((C.t - 12) / 16)))); U.uAll.value = Math.max(0, 1 - C.t / 11) * smooth(C.t / 1.4);
    } else {
      const d = Math.hypot(C.at.x - me.x, C.at.z - me.z, (C.at.y - me.y - 1.6) * 1.2), ang = G.gazeAngle(C.at), lookd = ang < clamp(deg(Math.atan(1.6 / Math.max(1, d))), 6, 24) && !G.phoneUp; C.looked = lookd; if (lookd) C.look += dt;
      if (C.state === 'fly') { const u = smooth(C.t / C.span), y0 = C.at.x, z0 = C.at.z; C.at.lerpVectors(C.from, C.to, u); C.at.y += Math.sin(Math.PI * u) * 4.5; const dx = C.at.x - y0, dz = C.at.z - z0; if (Math.hypot(dx, dz) > 0.002) C.yaw = deg(Math.atan2(dx, -dz)); if (C.t >= C.span) { C.state = 'wait'; C.held = 0; C.lapse = 0; } }
      else if (C.state === 'wait') {
        C.at.y = C.to.y + 0.14 * Math.sin(t * 1.7); C.yaw += angleDiff(deg(Math.atan2(me.x - C.at.x, C.at.z - me.z)), C.yaw) * Math.min(1, dt * 1.5);
        if (lookd && d < 34) { C.lapse = 0; C.held += dt; if (!C.told.name && C.held > 0.5) { C.told.name = 1; captions.near(() => C.at, say(LINES.dream, G.vars), 5.5, { key: 'dream', up: -9 }); } const q = Math.floor((1 - d / 28) * 9); if (C.held > 0.6 && q > (C.q ?? -1)) { C.q = q; sound.glide(clamp(1 - d / 28)); } if (d < 11 && C.held > 1 && !C.told.buzz && !G.free) { C.told.buzz = 1; G.phone.buzz(true); } }
        else if (C.held > 0.5 && d < 26 && (C.lapse += dt) > (C.top ? 6 : 1.4)) { if (!C.told.fly) { C.told.fly = 1; captions.center(say(LINES.dreamFly, G.vars), 3.4, { key: 'dream' }); } sound.wings(C.at, 5); C.q = -1; perch(24 + 8 * (C.n % 2)); }
        if (d < 2.7 && C.held > 0.8) { C.state = 'done'; C.t = 0; C.years = G.years(); G.arrived(C.at); sound.done(); captions.center(say(LINES.dreamDone, G.vars), 5.5, { key: 'dream' }); fauna.cranes.c.copy(me); G.onLook('dream', C.at, 3); }
        else if (C.at.z > me.z + 7) perch(24);
      }
      C.k = damp(C.k, lookd ? 1 : 0.3, 4, dt);
    }
    g.position.copy(C.at); { // it leans into its turns, and lifts its head as it climbs
      const v = C.at.clone().sub(C.was || C.at), sp = v.length() / Math.max(dt, 0.001), climb = sp > 0.6 ? Math.atan2(v.y, Math.hypot(v.x, v.z)) : 0, turn = angleDiff(C.yaw, C.yawWas ?? C.yaw) / Math.max(dt, 0.001); C.was = C.at.clone(); C.yawWas = C.yaw; m.rotation.order = 'YXZ'; m.rotation.y = rad(-C.yaw); m.rotation.x = damp(m.rotation.x, clamp(climb, -0.5, 0.7) * 0.7, 4, dt); m.rotation.z = damp(m.rotation.z, clamp(-turn * 0.006, -0.55, 0.55), 3, dt);
      const fly = C.state !== 'wait', up = climb > 0.15; wing.value += dt * damp0(fly ? (up ? 9.5 : 6.6) : 2.7); beat.value = damp(beat.value, fly ? 1 : 0.42, 3, dt); rest.value = damp(rest.value, !fly || up ? 1 : smooth(Math.sin(t * 1.15) * 1.6 + 0.6), 4, dt); } m.scale.setScalar(C.state === 'done' ? 1.7 : 1); halo.material.opacity = (0.22 + 0.4 * C.k) * (0.85 + 0.15 * Math.sin(t * 3)); halo.scale.setScalar(2.2 + 1.2 * C.k);
  };
  return C;
}

// ---- the worry: an ink crow. Every second you give it becomes another crow ----
export function createWorry(G) {
  const { scene, walk, sound, captions, fauna } = G, C = { state: 'off', load: 0, peak: 0, look: 0, at: v3(), n: 0, caw: 3, told: {}, t: 0 }, g = new THREE.Group(), bird = new THREE.Group(), mat = built('own = 1.0; lit = 0.25;'), B = new Build();
  // An old mooring post, split at the top, with what is left of a rope and one dead branch.
  B.use('#6b4a34', PART.plank).lathe([[0.1, -1.7], [0.088, -0.6], [0.095, 0.1], [0.08, 0.7], [0.084, 1.16], [0.07, 1.235], [0.001, 1.25]], 11, { flat: 0.92, u: 3 }).use('#5a3f2d').sweep([v3(0.04, 0.62, 0), v3(0.24, 0.86, 0.05), v3(0.34, 1.12, 0.02), v3(0.52, 1.24, 0.08)], [0.04, 0.03, 0.022, 0.008], 7, { sub: 3 }).sweep([v3(0.33, 1.08, 0.02), v3(0.3, 1.26, -0.06), v3(0.36, 1.4, -0.1)], [0.018, 0.013, 0.004], 6, { sub: 2 }); for (let i = 0; i < 4; i++) B.use(i % 2 ? '#b59a68' : '#a68b5a').at(0, 0.34 + i * 0.05, 0, i, () => B.hoop(0.104, 0, 0.026, 14), 1, 0.06); B.use('#b59a68').sweep([v3(0.1, 0.4, 0.05), v3(0.17, 0.2, 0.09), v3(0.14, -0.1, 0.1), v3(0.18, -0.34, 0.12)], [0.024, 0.024, 0.022, 0.014], 7, { sub: 3 });
  const post = new THREE.Mesh(B.geo(), built()); g.add(post, bird); scene.add(g); g.visible = false;
  const [K0, K1, K2] = sittingCrow(), cr = new THREE.Mesh(K0, mat), head = new THREE.Group(), jaw = new THREE.Mesh(K2, mat); head.position.set(0, 0.35, -0.13); jaw.position.set(0, 0.062, -0.09); head.add(new THREE.Mesh(K1, mat), jaw); cr.add(head); bird.add(cr); bird.position.y = 1.25; bird.scale.setScalar(1.55); let open = 0, turn = 0, tilt = 0, next = 0;
  function perch() { const s = walk.me.s + 15 + (C.n % 3) * 3, side = C.n++ % 2 ? -1 : 1, off = 3.2 + (C.n % 3); if (s > 452) return; const x = mid(s) + side * off * (s > 380 ? 1 : 1) + (walk.me.x - mid(walk.me.s)) * 0.55, y = Math.max(0, groundAt(x, -s)); g.position.set(x, y, -s); g.rotation.y = Math.PI * 0.85 * side; C.state = 'perch'; C.t = 0; g.visible = true; sound.wings(g.position, 4); }
  C.reset = () => { Object.assign(C, { state: 'off', load: 0, peak: 0, look: 0, n: 0, caw: 3, told: {}, t: 0 }); g.visible = false; fauna.crows.set(0); U.uStain.value = 0; };
  C.start = () => { if (C.state === 'off') perch(); };
  C.leave = () => { if (C.state !== 'off') C.state = 'gone'; g.visible = false; C.looked = false; };
  C.update = (dt, t) => {
    if (C.state === 'off') return; const me = walk.me; if (C.state === 'gone') { C.load = Math.max(0, C.load - dt * 0.2); fauna.crows.set(C.load); U.uStain.value = damp(U.uStain.value, 0, 1.5, dt); return; } C.t += dt; C.at.copy(g.position); C.at.y += 1.8;
    const d = Math.hypot(C.at.x - me.x, C.at.z - me.z), a = G.gazeAngle(C.at), up = G.gazeAngle(v3(me.x, me.y + 40, me.z - 30)), at = !G.phoneUp && ((C.state === 'perch' && a < clamp(deg(Math.atan(0.8 / d)), 4.5, 16) && d < 34) || (C.load > 0.25 && up < 26)); C.looked = at;
    C.load = clamp(C.load + (at ? 0.17 : -0.028) * dt); C.peak = Math.max(C.peak, C.load); if (at) C.look += dt;
    if (at && !C.told.name) { C.told.name = 1; captions.near(() => C.at, say(LINES.worry, G.vars), 3.2, { key: 'worry', up: 8 }); }
    if (C.load > 0.34 && !C.told.grow) { C.told.grow = 1; captions.center(say(LINES.worryGrow, G.vars), 3.8, { key: 'worry' }); } if (C.peak > 0.5 && C.load < 0.3 && !C.told.ease) { C.told.ease = 1; captions.center(say(LINES.worryEase, G.vars), 3.6, { key: 'worry' }); }
    if (C.state === 'perch') {
      // It looks about in quick small turns, as birds do; it bows when it calls; and once you look at it, it looks at you.
      if ((next -= dt) < 0) { next = 0.5 + Math.random() * 1.6; const w = deg(Math.atan2(me.x - C.at.x, C.at.z - me.z)) + deg(g.rotation.y); turn = at ? clamp(rad(-angleDiff(w, 0)), -1.5, 1.5) : (Math.random() - 0.5) * 2.2; tilt = (Math.random() - 0.5) * 0.7; }
      if ((C.caw -= dt * (at ? 2.2 : 1)) < 0) { C.caw = 5 + 4 * Math.random(); if (d < 30) sound.caw(C.at, 0.6 + C.load); open = 1; } open = Math.max(0, open - dt * 1.9); const cry = Math.sin(Math.PI * clamp(open)); head.rotation.set(-0.28 * cry, damp(head.rotation.y, turn, 14, dt), damp(head.rotation.z, tilt, 14, dt)); jaw.rotation.x = 0.42 * cry; cr.rotation.x = 0.2 * cry + 0.02 * Math.sin(t * 1.9); bird.visible = true; if (C.at.z > me.z + 6 || d > 60) { C.state = 'away'; C.t = 0; sound.wings(C.at, 6); } }
    else { bird.visible = false; if (C.t > (G.age > 2.5 ? 9 : 5)) perch(); }
    fauna.crows.set(C.load < 0.02 ? 0 : 0.03 + 0.97 * Math.pow(C.load, 1.25)); fauna.crows.c.lerp(v3(me.x, me.y, me.z - 5), C.first ? 1 - Math.exp(-1.6 * dt) : 1); C.first = 1; U.uStain.value = damp(U.uStain.value, C.load * 0.8, 1.5, dt);
  };
  return C;
}

// ---- the phone: the one thing here that nobody painted ----
export function createPhone(G) {
  const { scene, walk, sound, captions, engine, post } = G, SW = 360, SH = 760, scr = canvasTex(SW, SH, { mips: false }), x = scr.ctx, P = { state: 'rest', t: 0, time: 0, spans: [], raise: 0, yaw: 0, pitch: 0, scroll: 0, cards: [], at: v3(), next: 0, n: 0, told: {} };
  const root = new THREE.Group(), W = 0.076, H = 0.16; root.add(new THREE.Mesh(new RoundedBoxGeometry(W, H, 0.009, 5, 0.0085), new THREE.MeshBasicMaterial({ color: '#15171c', fog: false }))); const face = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.005, H - 0.005), new THREE.MeshBasicMaterial({ map: scr.tex, fog: false })); face.position.z = 0.0052; root.add(face);
  const edge = new THREE.Mesh(new RoundedBoxGeometry(W + 0.0016, H + 0.0016, 0.0076, 5, 0.0076), new THREE.MeshBasicMaterial({ color: '#7d828c', fog: false })); root.add(edge); const halo = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.44), new THREE.MeshBasicMaterial(glowMat('#8fd0ff', 0))); halo.position.z = -0.012; root.add(halo); root.visible = false; scene.add(engine.layerOf(root, 3)); P.root = root;
  const hue = [['#ff4d8d', '#ff9a3d'], ['#5b5bff', '#c04dff'], ['#00c2a8', '#0072ff'], ['#ff3d3d', '#7a1fff'], ['#ffd23d', '#ff5a3d'], ['#2bd96b', '#0aa1c7']], font = (px, w = 500) => `${w} ${px}px ${FONTS.sans}`;
  const card = (i) => { const r = mulberry32(i * 77 + 5), [a, b] = hue[Math.floor(r() * hue.length)]; return { a, b, text: say(FEED[(i * 5 + 2) % FEED.length]), n: Math.floor(1 + r() * 900) + (r() < 0.6 ? 'K' : ''), blobs: Array.from({ length: 5 }, () => [r() * SW, r() * SH, 60 + r() * 150]), liked: r() < 0.3 }; };
  function draw() {
    x.save(); roundRect(x, 0, 0, SW, SH, 38); x.clip(); x.fillStyle = '#05070c'; x.fillRect(0, 0, SW, SH);
    if (P.state === 'up' || P.state === 'down') {
      const i = Math.floor(P.scroll), f = P.scroll - i, e = f < 0.35 ? smooth(f / 0.35) : 1; for (const k of [0, 1]) {
        const c = (P.cards[i + k] ??= card(i + k)), y = (k - 1 + (1 - e)) * SH; if (y > SH || y < -SH) continue; const g = x.createLinearGradient(0, y, SW, y + SH); g.addColorStop(0, c.a); g.addColorStop(1, c.b); x.fillStyle = g; x.fillRect(0, y, SW, SH);
        for (const [bx, by, br] of c.blobs) { x.fillStyle = 'rgba(255,255,255,0.13)'; x.beginPath(); x.arc(bx + Math.sin(P.t * 2 + br) * 18, y + by, br, 0, TAU); x.fill(); } x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y + SH * 0.7, SW, SH * 0.3);
        x.fillStyle = '#fff'; x.font = font(38, 700); x.textAlign = 'left'; x.textBaseline = 'middle'; x.direction = lang.rtl ? 'rtl' : 'ltr'; x.textAlign = lang.rtl ? 'right' : 'left'; wrapText(x, c.text, SW - 110).slice(0, 3).forEach((l, j) => x.fillText(l, lang.rtl ? SW - 84 : 24, y + SH - 150 + j * 46)); x.direction = 'ltr'; x.textAlign = 'center'; x.font = font(46); ['♥', '✉', '↗'].forEach((s, j) => { x.fillStyle = j === 0 && c.liked ? '#ff3b5c' : '#fff'; x.fillText(s, SW - 42, y + SH * 0.5 + j * 88); }); x.font = font(20, 600); x.fillStyle = '#fff'; x.fillText(c.n, SW - 42, y + SH * 0.5 + 36);
      }
    } else {
      const g = x.createLinearGradient(0, 0, 0, SH); g.addColorStop(0, '#1a2c52'); g.addColorStop(1, '#080b14'); x.fillStyle = g; x.fillRect(0, 0, SW, SH); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = font(84, 300); x.fillText(['8:20', '14:40', '18:06', '23:58'][clamp(Math.round(G.age), 0, 3)], SW / 2, 150);
      P.notes?.forEach((n, i) => { const y = 250 + i * 112; x.fillStyle = 'rgba(240,246,255,0.93)'; roundRect(x, 16, y, SW - 32, 98, 24); x.fill(); x.fillStyle = hue[(i + P.n) % 6][0]; roundRect(x, 32, y + 24, 50, 50, 13); x.fill(); x.fillStyle = '#0d1422'; x.textAlign = 'left'; x.font = font(24, 600); wrapText(x, n, SW - 130).slice(0, 2).forEach((l, j, all) => x.fillText(l, 96, y + 49 + (j - (all.length - 1) / 2) * 30)); });
    }
    x.restore(); scr.update();
  }
  P.reset = () => { Object.assign(P, { state: 'rest', t: 0, time: 0, spans: [], raise: 0, n: 0, told: {}, notes: [] }); root.visible = false; post.uni.uRush.value = 0; };
  P.buzz = (heavy = false) => { if (P.state === 'up' || P.state === 'buzz') return false; P.state = 'buzz'; P.t = 0; P.n++; P.dwell = 0; const k = 1 + (P.n > 1) + (P.n > 3); P.notes = Array.from({ length: k }, (_, i) => say(NOTES[(P.n * 2 + i * 3) % NOTES.length])); draw(); sound.buzz(heavy || P.n > 2); engine.haptic(0.6, 140); P.again = 1.6; return true; };
  P.putDown = () => { if (P.state !== 'up') return; const sec = Math.max(1, Math.round(P.t)), d = walk.me.s - P.s0, yr = Math.max(1, Math.round(d / 5.5)); P.state = 'down'; P.t2 = 0; walk.ride(0); G.phoneUp = false; sound.flip(); P.spans.push([P.s0, walk.me.s, yr]); G.onPhone(P.s0, walk.me.s, sec, yr); if (d > 2) captions.center(say(yr < 2 || sec < 2 ? LINES.down1 : LINES.down, { ...G.vars, sec, yr }), 4.4, { key: 'phone' }); };
  P.update = (dt) => {
    const me = walk.me; P.t += dt; const xr = engine.inXR(), away = Math.hypot(angleDiff(P.yaw, G.yaw) * Math.cos(rad(G.pitch)), P.pitch - (1 - clamp(P.raise)) * 34 - G.pitch);
    if (P.state === 'buzz') {
      P.raise = damp(P.raise, 1, 5, dt); if ((P.again -= dt) < 0 && P.t < 5) { P.again = 1.7; sound.buzz(P.n > 2); }
      P.dwell = away < 11.5 ? P.dwell + dt : 0; if (P.dwell > 0.22) { P.state = 'up'; P.t = 0; P.s0 = me.s; P.cards = []; P.scroll = Math.floor(P.n * 7); P.shown = P.scroll; G.phoneUp = true; walk.ride(WALK.rush, 404); sound.ping(); if (!P.told.up) { P.told.up = 1; } } else if (P.t > 7) { P.state = 'rest'; G.onIgnore(); }
    } else if (P.state === 'up') {
      P.raise = damp(P.raise, 2, 4.5, dt); P.time += dt; P.scroll += dt * 1.55; if (Math.floor(P.scroll) !== P.shown) { P.shown = Math.floor(P.scroll); sound.tick(); if (P.shown % 4 === 0) sound.ping(); } draw();
      const k = 1 - Math.exp(-1.3 * dt); P.yaw += angleDiff(G.yaw, P.yaw) * k; P.pitch += (clamp(G.pitch, -30, 24) - P.pitch) * k; if (P.t > 0.5 && away > (xr ? 24 : 21)) P.putDown(); else if (P.t > 3.4 && !P.told.put) { P.told.put = 1; captions.hint(say(xr ? LINES.putDownXR : LINES.putDown), 3); } if (me.s > 402) P.putDown();
    } else { P.raise = damp(P.raise, 0, 4, dt); if (P.state === 'down' && (P.t2 += dt) > 1.5) P.state = 'rest'; }
    if (P.state !== 'up') { const k = 1 - Math.exp(-(P.raise < 0.05 ? 30 : 4) * dt); P.yaw += angleDiff(me.yawBody + (xr ? 20 : 24), P.yaw) * k; P.pitch += (clamp(me.pitchBody, -30, 20) - 16.5 - P.pitch) * k; }
    root.visible = P.raise > 0.02; const u = clamp(P.raise - 1), r = clamp(P.raise), q = rad(P.pitch - (1 - r) * 34), y = rad(P.yaw), dist = lerp(0.46, 0.27, u); G.camera.getWorldPosition(P.at); const e = v3().copy(P.at);
    P.at.x += Math.sin(y) * Math.cos(q) * dist; P.at.y += Math.sin(q) * dist; P.at.z -= Math.cos(y) * Math.cos(q) * dist; root.position.copy(P.at); root.lookAt(e); const sh = P.state === 'buzz' && P.again > 1.1 ? Math.sin(P.t * 90) * 0.035 : 0; root.rotateZ(lerp(-0.16, 0, u) + sh); halo.material.opacity = (P.state === 'buzz' ? 0.34 + 0.16 * Math.sin(P.t * 8) : 0.5 * u);
    const rush = P.state === 'up' ? 0.85 : G.thieves.pull; post.uni.uRush.value = damp(post.uni.uRush.value, rush, rush ? 1.6 : 3.4, dt); post.uni.uDim.value = 0.28 * u;
  };
  return P;
}

// ---- the tree: planted, then left alone, which is what it needed ----
export function createTree(G, flora) {
  const { scene, walk, captions } = G, T = { grow: 0, at: v3(), moved: false, on: false, told: false, watched: 0, bloom: 1 }, g = new THREE.Group(), open = { value: 1 };
  const t = flora.tree(27, { h: 10, r: 0.62, trunk: 0.36, levels: 4, kids: [3, 3], angle: [0.5, 1.05], shrink: 0.72, gnarl: 0.5, up: 0.1, leaf: LEAF.blossom, size: 1.35, per: 5, spread: 0.9, lean: 0.3 });
  const wood = new THREE.Mesh(t.wood, painter({ pop: 0, keep: true, frag: 'vec4 b = nz(vec2(vUv.x * 2.0, vUv.y)); col = vec3(0.3, 0.21, 0.2) * (0.75 + 0.6 * b.a); line = smoothstep(0.55, 0.9, 1.0 - abs(dot(N, V))) * 0.7; air *= 0.5;' }));
  const leaf = new THREE.Mesh(t.leaf, painter({ pop: 0, keep: true, side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { uLeafs: { value: flora.sheet }, uBloom: open }, fhead: 'uniform sampler2D uLeafs; uniform float uBloom;', frag: 'vec4 t = texture(uLeafs, vUv); float cov = clamp((t.a - 0.42) / max(fwidth(t.a), 0.001) + 0.5, 0.0, 1.0); if (cov < 0.05 || (uBloom < 0.999 && nz(vW.xy * 0.21 + vW.z * 0.29).r > uBloom * 1.2 - 0.05)) discard; N = normalize(vN); col = vC * t.rgb * mix(vec3(0.98, 0.66, 0.74), vec3(1.0, 0.86, 0.9), tx.r); lit = 0.45; own = max(wet(vW), 0.55); air *= 0.5; glow = vec3(0.1, 0.05, 0.07) * uNight; if (uBloom < 0.999) glow += vec3(0.9, 0.5, 0.2) * uBloom * (1.0 - uBloom) * 2.4;', end: 'gl_FragColor.a = cov;' }));
  for (const m of [wood, leaf]) { m.frustumCulled = false; m.name = 'tree'; } g.add(wood, leaf); g.visible = false; scene.add(g);
  const p0 = onBank(13, 4.6, 1); T.group = g;
  // On the unrolled scroll it stands where you planted it, as big as it has grown.
  T.plant = (size = lerp(0.5, 1.45, smooth(T.grow))) => { g.position.copy(p0); g.position.y -= 0.1; g.scale.setScalar(size); g.visible = true; };
  T.reset = () => { Object.assign(T, { bloom: 1, home: null, grow: 0, moved: false, on: true, told: false, watched: 0 }); T.plant(0.13); g.visible = true; };
  T.update = (dt) => {
    open.value = T.bloom; if (!T.on) { g.visible = false; return; } const me = walk.me; T.at.copy(g.position); T.at.y += 5 * g.scale.x; const seen = G.gazeAngle(T.at) < 14 && !G.phoneUp; if (seen) T.watched += dt;
    T.grow = clamp(T.grow + (seen && !T.moved ? -0.02 : 1 / 190) * dt);
    if (!T.told && Math.hypot(p0.x - me.x, p0.z - me.z) < 13 && G.gazeAngle(v3(p0.x, p0.y + 1, p0.z)) < 20 && !captions.busy) { T.told = true; captions.near(v3(p0.x, p0.y + 1.2, p0.z), say(LINES.seed, G.vars), 4.6, { key: 'tree', up: 9 }); }
    // When its place has been rolled up it goes on growing, behind everything, taller than time.
    if (!G.free && !T.moved && G.edge > -6 && G.gazeAngle(T.at) > 70) T.moved = true;
    if (T.home) { g.position.set(T.home[0], T.home[1], T.home[2]); g.scale.setScalar(T.home[3]); } else if (T.moved) { const s = G.edge - 22; g.position.set(mid(s) + 5, -2, -s); g.scale.setScalar(lerp(1.7, 3.1, smooth(T.grow))); } else { g.position.copy(p0); g.position.y -= 0.1; g.scale.setScalar(lerp(0.13, 0.85, smooth(T.grow * 3))); }
  };
  return T;
}

// ---- the lights: in the last winter, everything you really looked at floats back as a lamp ----
export function createLights(G) {
  const MAX = 90, { scene, walk, sound, captions, water } = G, L = { looks: [], on: false, shown: 0 }, B = new Build(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = v3(), K = v3(), rng = mulberry32(71);
  B.use('#ffb45a', PART.lamp).lathe([[0.1, 0.03], [0.15, 0.14], [0.13, 0.3], [0.08, 0.34]], 8).use('#e58aa0'); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, b = a + 0.39, c = a - 0.39; B.tri(v3(Math.cos(c) * 0.12, 0.02, Math.sin(c) * 0.12), v3(Math.cos(b) * 0.12, 0.02, Math.sin(b) * 0.12), v3(Math.cos(a) * 0.3, 0.17, Math.sin(a) * 0.3)); }
  const lamp = new THREE.InstancedMesh(B.geo(), built('own = 1.0;', { pop: 0 }), MAX), halo = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...glowMat('#fff'), map: undefined, color: undefined, opacity: 1, fog: false, uniforms: { uT: U.uTime }, vertexShader: 'varying vec2 vU; varying float vK; uniform float uT; void main(){ vU = uv - 0.5; vec4 c = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(instanceMatrix[0].xyz); vK = 0.85 + 0.15 * sin(uT * 4.0 + instanceMatrix[3].x * 9.0); c.xy += position.xy * s * vK; gl_Position = projectionMatrix * c; }', fragmentShader: 'varying vec2 vU; varying float vK; void main(){ float r = length(vU) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.68, 0.3), pow(max(0.0, 1.0 - r), 2.6) * 0.62 * vK); }' }), MAX);
  for (const m of [lamp, halo]) { m.frustumCulled = false; m.visible = false; m.count = 0; scene.add(m); } halo.renderOrder = 5;
  L.reset = () => { L.looks = []; L.on = false; L.shown = 0; L.list = null; lamp.visible = halo.visible = false; };
  // Remember a look. label: what it was.
  L.add = (kind, label, weight = 1) => { const q = L.looks[L.looks.length - 1]; if (q && q.label === label && G.clock - q.t < 14) { q.w += weight; return; } L.looks.push({ kind, label, w: weight, t: G.clock, years: G.years() }); };
  L.start = () => {
    if (L.on) return; L.on = true; const all = L.looks.slice(0, 400), step = Math.max(1, all.length / MAX), pick = []; for (let i = 0; i < all.length && pick.length < MAX; i += step) pick.push(all[Math.floor(i)]);
    L.list = pick.map((q, i) => { const s = 344 + ((i + 0.5) / Math.max(8, pick.length)) * 112, w = Math.min(half(s) - 1.5, 26); let off = (rng() * 2 - 1) * w; if (Math.abs(off) < 1.6) off += Math.sign(off || 1) * 1.6; return { ...q, x: mid(s) + off, z: -s, ph: rng() * 9, k: 0, on: false, sz: 0.85 + clamp(q.w / 5) * 0.7 }; });
    lamp.visible = halo.visible = true; lamp.count = halo.count = L.list.length;
  };
  L.late = (q) => { if (!L.on || L.list.length >= MAX) return; const me = walk.me, a = rad(G.yaw); L.list.push({ ...q, x: me.x + Math.sin(a) * 3 + rng(), z: me.z - Math.cos(a) * 3, ph: rng() * 9, k: 0, on: false, sz: 1 }); lamp.count = halo.count = L.list.length; };
  L.update = (dt, t) => {
    if (!L.on) return; const me = walk.me; let best = null, ba = 5;
    L.list.forEach((q, i) => {
      const d = Math.hypot(q.x - me.x, q.z - me.z); if (!q.on && d < 34 && t > (L.next || 0)) { q.on = true; L.shown++; L.next = t + 0.16; sound.light(i); }
      q.k = damp(q.k, q.on ? 1 : 0, 2.2, dt); q.z -= dt * 0.05; const y = 0.02 + 0.015 * Math.sin(t * 1.3 + q.ph); P.set(q.x + 0.12 * Math.sin(t * 0.3 + q.ph), y, q.z);
      lamp.setMatrixAt(i, M.compose(P, Q.setFromAxisAngle(v3(0, 1, 0), q.ph + t * 0.1), K.setScalar(q.sz * q.k + 0.0001))); P.y += 0.2 * q.sz; halo.setMatrixAt(i, M.compose(P, Q.identity(), K.setScalar(2.5 * q.sz * q.k + 0.0001)));
      if (q.on && d < 15) { const a = G.gazeAngle(v3(q.x, 0.3, q.z)); if (a < ba) { ba = a; best = q; } }
    });
    lamp.instanceMatrix.needsUpdate = halo.instanceMatrix.needsUpdate = true;
    if (best && best === L.eye) { if ((L.dwell += dt) > 0.55 && L.told !== best) { L.told = best; captions.near(v3(best.x, 0.5, best.z), best.label, 2.4, { key: 'lamp', up: 5 }); } } else { L.eye = best; L.dwell = 0; }
  };
  return L;
}
