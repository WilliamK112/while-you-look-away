// The walk itself: how you get into the painting, what happens on the way, and how you leave it.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { heading, mid, half, onBank } from './land.js';
import { Paint, U } from './paint.js';
import { END, HAN, LINES, NAMES, TITLES, VIEWS, say } from './text.js';
import { angleDiff, clamp, damp, deg, easeInOut, easeOut, lerp, rad, smooth, TOUCH } from './util.js';

const [g1, g2, g3] = RIVER.gates, STOP = 372, LAKE = 384;
export const yearsAt = (s) => (s < g3 ? 20 + (Math.max(0, s) * 60) / g3 : 80 + (Math.min(s, 450) - g3) / 10.5);
const ageAt = (s) => smooth((s - g1 + 8) / 16) + smooth((s - g2 + 8) / 16) + smooth((s - g3 + 6) / 12);
const hump = (s, a, b, e = 8) => smooth((s - a) / e) * (1 - smooth((s - b) / e));
// What wants you, and where, in metres along the river: somebody ahead of you when you are young, money
// and the phone when everything comes at once, a game when the light turns gold. The dream brings the phone once more.
const CALLS = [[66, 'rider'], [122, 'phone'], [148, 'coin'], [176, 'phone'], [203, 'rider'], [244, 'game'], [290, 'coin'], [350, 'phone']];

export function createJourney(G) {
  const { engine, camera, walk, captions, sound, water, town, fauna, air, roll, land, post, sky } = G, me = walk.me, rig = engine.rig;
  const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), eye = v(), dir = v(0, 0, -1), aim = v(), p = v(), q = v();
  const J = { state: 'landing', t: 0, walkT: 0, edge: -9999, done: new Set(), share: {}, buzzes: [], marks: [], hit: null, idle: 9, paused: false };
  const once = (k, c, fn) => { if (c && !J.done.has(k)) { J.done.add(k); fn(); } };
  G.gazeAngle = (at) => deg(Math.acos(clamp(q.copy(at).sub(eye).normalize().dot(dir), -1, 1)));
  G.years = () => yearsAt(me.s); G.journey = J;

  // ---- the painting, seen flat: this same world through a very long lens ----
  const wide = () => innerWidth / innerHeight > 1.15, T0 = v(4, 17, -70), T1 = v(), frame0 = (o) => (wide() ? [lerp(-0.2, 0.013, o), 0.028, 0.987, 0.972] : [0.02, lerp(0.555, 0.075, o), 0.98, 0.985]);
  function lens(u, w = u) {
    const o = G.overture.o, nat = rad(engine.naturalFov()), pitch = rad(3), D = Math.exp(lerp(Math.log(950), Math.log(60), u)), el = lerp(rad(12.5), -pitch, u), H = lerp(wide() ? 74 : 150, 120 * Math.tan(nat / 2), u), tall = me.y + 1.62;
    T1.set(me.x, tall + 60 * Math.sin(pitch), me.z - 60 * Math.cos(pitch)); aim.lerpVectors(T0, T1, smooth(u));
    rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.position.set(aim.x, aim.y + D * Math.sin(el), aim.z + D * Math.cos(el)); camera.up.set(0, 1, 0); camera.lookAt(aim);
    const d = camera.userData; d.fovAbs = deg(2 * Math.atan(H / 2 / D)); d.shiftX = wide() ? -0.17 * (1 - u) * (1 - o) : 0; d.shiftY = wide() ? 0 : lerp(0.272, -0.085, o) * (1 - u);
    camera.near = Math.max(0.1, D - 130); camera.far = D + lerp(118, 1440, u * u); engine.fitFov(); rig.updateMatrixWorld(true);
    post.uni.uZ0.value = Math.max(0, D - 60) * (1 - smooth((u - 0.9) / 0.1)); post.uni.uZ1.value = lerp(180, 0.2, smooth((u - 0.4) / 0.6)); sky.lens.set(u < 1 ? 1 : 0, lerp(rad(-7), pitch, smooth(u)), lerp(Math.tan(rad(26)), Math.tan(nat / 2), u), camera.aspect);
    const f = frame0(o), k = smooth(w * 1.25), F = post.uni.uFrame.value; F.set(lerp(f[0], -0.3, k), lerp(f[1], -0.3, k), lerp(f[2], 1.3, k), lerp(f[3], 1.3, k)); if (wide()) post.uni.uVeil.value.set(0.3, 0.57, lerp(0.17, 1, Math.max(k, o))); else post.uni.uVeil.value.set(-1, -0.5, 1);
    if (u >= 1) firstPerson();
  }
  function firstPerson() { camera.userData.fovAbs = 0; camera.userData.shiftX = camera.userData.shiftY = 0; camera.near = 0.1; camera.far = 1500; engine.fitFov(); post.uni.uZ0.value = 0; post.uni.uZ1.value = 0.2; post.uni.uSoft.value = 0; post.uni.uVeil.value.set(-1, -0.5, 1); post.uni.uFrame.value.set(-0.3, -0.3, 1.3, 1.3); sky.lens.x = 0; }
  J.lens = lens; J.firstPerson = firstPerson;
  addEventListener('pointermove', (e) => { if (J.state !== 'landing') return; J.idle = 0; J.at = [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2]; });

  function landing(dt, t) {
    const O = G.overture; O.update(dt); lens(0); U.uEye.value.set(0, 1.62, 0); Paint.mood(0); U.uFront.value = 133; U.uPool.value = 1; U.uDraw.value = O.on ? O.draw : Math.min(1, U.uDraw.value + dt / 3.4); J.idle += dt;
    // Colour follows the pointer; left alone, it wanders up the river by itself.
    let at = null; if (J.idle < 3.5 && J.at) { p.set(J.at[0], J.at[1], 0.5).unproject(camera).sub(camera.position).normalize(); const k = (6 - camera.position.y) / p.y; if (k > 0) { at = p.multiplyScalar(k).add(camera.position); at.z = Math.max(at.z, -150); } }
    if (!at) { const s = 46 + 44 * Math.sin(t * 0.21 + 0.4); at = p.set(mid(s) + 24 * Math.sin(t * 0.37 + 1), 0, -s); }
    J.gx = damp(J.gx ?? at.x, at.x, 3.5, dt); J.gz = damp(J.gz ?? at.z, at.z, 3.5, dt); Paint.mark(J.gx, J.gz, dt * 2.6, 17); Paint.dryMap(Math.exp(-dt * 0.17)); Paint.sendMap();
    G.age = 0; G.front = 133; weather(0, dt); land.show(-60, 260);
  }

  // ---- in ----
  J.begin = (o = {}) => {
    G.free = !!o.free; J.state = 'enter'; J.t = 0; engine.setIdle(false); J.xr = engine.inXR(); sound.init(); sound.setAge(0); sound.setMusic(0.0); setTimeout(() => sound.enter(), 60);
    walk.setPos(0, 0, 0); walk.look(0, 3); me.yawBody = me.yawWay = 0; me.pitchBody = 0; walk.setOn(false); walk.setBob(!G.calm); walk.setEdge(-60); walk.setLimit(474);
    J.edge = -9999; J.share = { person: 0, child: 0, dream: 0, worry: 0, phone: 0, coin: 0, rider: 0, game: 0, small: 0, world: 0 }; J.attentionSeasons = Array.from({ length: 4 }, () => ({})); J.done.clear(); fauna.resetKoi(); J.koi = 6; J.buzzes = CALLS.slice(); J.passed = 0; J.marks = []; J.walkT = 0; J.night = false;
    G.gather.reset(); G.lights.reset(); G.tide.reset(); G.farewell.reset(); me.trunk = null; G.towers.reset(); G.finds.reset(); G.child.reset(); G.dream.reset(); G.worry.reset(); G.phone.reset(); G.thieves.reset(); G.verse.reset(); G.tree.reset(); G.clock = 0; G.lost = false; G.phoneUp = false; G.edge = -9999; captions.clear();
    if (J.xr) { firstPerson(); U.uFront.value = 24; U.uPool.value = 0; }
  };
  function enter(dt) {
    J.t += dt; const T = J.xr ? 7 : G.calm ? 2.6 : 7.4, u = clamp(J.t / T), e = easeInOut(u); U.uDraw.value = Math.min(1, U.uDraw.value + dt / 1.5);
    if (J.xr) { U.uFront.value = lerp(24, 133, e); walk.update(dt); } else if (G.calm) { U.uDraw.value = Math.abs(u * 2 - 1) * 1.4; lens(u < 0.5 ? 0 : 1); } else lens(e, smooth(u * 1.7));
    U.uEye.value.set(me.x, me.y + 1.62, me.z); U.uPool.value = 1 - smooth((u - 0.45) / 0.55); Paint.dryMap(Math.exp(-dt * 0.17)); Paint.sendMap(); dir.set(0, 0.04, -1).normalize(); Paint.look(dt, dir, smooth((u - 0.35) / 0.4)); Paint.mood(0); weather(0, dt); land.show(-60, 260);
    if (u >= 1) {
      J.state = 'walk'; J.t = 0; Paint.clearMap(); U.uPool.value = 0; U.uDraw.value = 1; firstPerson(); walk.setOn(true); walk.tide.on = !G.free; sound.setMusic(1); G.companion.begin(G.gone, G.free); J.edge = -66;
      captions.title(say(TITLES[0]), HAN[0], 4.4, undefined, '20'); sound.gate(); G.finds.on = G.verse.on = true; G.ui.playing(true); if (G.free) U.uFront.value = 160;
    }
  }

  // ---- the weather of a life ----
  function weather(s, dt) {
    const a = ageAt(s), gust = (G.gust = Math.max(0, (G.gust || 0) - dt * 0.11)), rain = hump(s, 146, 186, 9), storm = hump(s, 78, 97, 9);
    air.petals.set(clamp((1 - smooth((s - 98) / 22)) * (0.34 + 0.66 * storm) + (s > 340 ? gust * 0.8 : 0))); air.petals.wind.x = 0.4 + 4.6 * storm; if (G.tide.e > 0.02) air[s < 210 ? 'petals' : s < 326 ? 'leaves' : 'snow'].set(Math.max(G.tide.e, s < 98 ? 0.34 : 0)); air.rain.set(rain); water.uni.uRain.value = rain; G.companion.share = damp(G.companion.share || 0, rain, 1.5, dt);
    air.leaves.set(hump(s, 203, 318, 14) * (0.55 + 0.45 * Math.max(0, Math.sin(U.uTime.value * 0.21)))); air.snow.set(smooth((s - 318) / 16) * 0.85); air.fireflies.set(hump(s, 288, 330, 12)); water.uni.uIce.value = smooth((s - 322) / 20) * 0.9; U.uOpen.value = smooth((s - 392) / 60);
    return { a, rain };
  }

  // ---- what are you looking at? ----
  const herdAt = (out = v()) => town.viaduct.localToWorld(out.set(town.herdX - 14, 12, 0));
  const cherry = [20, 34, 52, 76, 90], views = [
    ['pavilion', () => [town.pavilion.position.x, 2.5, town.pavilion.position.z], 5, 60], ['moon', () => [mid(g1), 5, -g1], 13, 70], ['viaduct', () => [mid(g2), 9, -g2], 26, 90], ['covered', () => [mid(g3), 8, -g3], 14, 80], ['pagoda', () => { const o = town.pagoda.position; return [o.x, o.y + 14, o.z]; }, 11, 150],
    ['towers', () => G.towers.at(), 13, 210], ['horses', () => (town.herd.visible ? herdAt().toArray() : null), 16, 200], ['tree', () => (G.tree.grow > 0.12 ? G.tree.at.toArray() : null), 6, 140],
    ...cherry.map((s) => ['cherry', () => onBank(s, 3, s % 4 ? 1 : -1).setY(4).toArray(), 4, 26]), ...[124, 140, 160, 182, 200].map((s) => ['city', () => onBank(s, 26, s % 3 ? -1 : 1).setY(16).toArray(), 14, 80]), ...[131, 150, 172, 194].map((s) => ['market', () => onBank(s, 8, s % 4 ? -1 : 1).setY(1.6).toArray(), 5, 30]), ...[118, 138, 164].map((s) => ['lotus', () => onBank(s, -3, s % 4 ? 1 : -1).setY(0.4).toArray(), 3, 16]),
    ...[236, 256, 278, 300].map((s) => ['village', () => onBank(s, 17, s % 3 ? 1 : -1).setY(3).toArray(), 7, 50]), ...[228, 264, 296, 312].map((s) => ['maple', () => onBank(s, 4, s % 8 ? -1 : 1).setY(4).toArray(), 4, 26]), ...[340, 360, 384].map((s) => ['pines', () => onBank(s, 7, s % 8 ? 1 : -1).setY(4).toArray(), 5, 34]),
  ];
  function seen(age) {
    const k = clamp(Math.round(age), 0, 3); let best = null, ba = 99;
    for (const [id, at, r, far] of views) { const w = at(); if (!w) continue; q.set(...w); const d = q.distanceTo(eye); if (d > far) continue; p.copy(q); const a = G.gazeAngle(p) - deg(Math.atan(r / Math.max(d, 1))); if (a < 0 && d * 0.05 + a < ba) { ba = d * 0.05 + a; best = id; } }
    if (best) return VIEWS[best]; if (deg(Math.acos(clamp(dir.dot(U.uSunDir.value), -1, 1))) < 8) return VIEWS.sun[k];
    if (!G.free && G.edge > -200 && Math.abs(angleDiff(G.yaw, 180)) < 50) return VIEWS.roll; return VIEWS[G.pitch > 17 ? 'sky' : G.pitch > -5 ? 'hills' : 'river'][k];
  }
  let kind = 'world', view = null, dwell = 0;
  function account(dt) {
    const f = G.finds.looking, k = G.phoneUp ? G.lured || 'phone' : f ? 'small' : G.child.looked && !(G.companion.looked && G.companion.dist < G.child.dist) ? 'child' : G.companion.looked && G.companion.state === 'with' ? 'person' : G.dream.looked ? 'dream' : G.worry.looked ? 'worry' : 'world', w = k === 'world' ? seen(G.age) : k;
    J.share[k] += dt; const season = me.s < g1 ? 0 : me.s < g2 ? 1 : me.s < g3 ? 2 : 3; const stats = J.attentionSeasons[season]; stats[k] = (stats[k] || 0) + dt; if (k === kind && w === view) dwell += dt; else { kind = k; view = w; dwell = 0; }
    if (dwell > 1 && !G.phoneUp && k !== 'small' && k !== 'worry') { if (dwell - dt <= 1) G.lights.add(k, label(k, w), 1); else { const L = G.lights.looks[G.lights.looks.length - 1]; if (L) L.w += dt; } }
  }
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const label = (k, w) => (k === 'person' ? cap(G.vars.name) : k === 'child' ? say(END.shares.child) : k === 'dream' ? G.vars.dream : say(w));
  G.onLook = (k, at, w) => G.lights.add(k, label(k), w);
  G.onGone = (seen) => { J.marks.push({ kind: 'sail', s: 205, seen, years: Math.round(yearsAt(195)) }); };
  G.onFind = (f) => { G.lights.add('small', say(NAMES[f.id]), 2); J.marks.push({ kind: 'small', id: f.id, s: me.s }); G.verse.found(f); };
  G.onPhone = (s0, s1, sec, yr, by = 'phone') => { J.marks.push({ kind: 'phone', by, s: (s0 + s1) / 2, s0, s1, yr, sec }); if (s1 - s0 > 6) Paint.erase(s0 + 1, s1 - 1); J.quiet = 2; sound.setMusic(1); G.child.afterPhone(); };
  G.onIgnore = () => { J.passed++; G.gust = Math.max(G.gust || 0, 0.7); sound.passed(); once('passed', !captions.busy, () => captions.center(say(LINES.passed), 4.2)); }; G.onLost = () => { G.lost = true; J.marks.push({ kind: 'lost', s: me.s }); }; G.arrived = () => { J.marks.push({ kind: 'dream', s: me.s, years: Math.round(yearsAt(me.s)) }); engine.haptic(0.7, 220); };

  // ---- on foot ----
  function onFoot(dt, t) {
    J.walkT += dt; const s = me.s, free = G.free, T = J.walkT, W = weather(s, dt), xr = engine.inXR(), back = Math.abs(angleDiff(G.yaw, 180)) < 60; G.clock += dt; G.age = W.a; Paint.mood(W.a);
    // Time. It never stops, it never runs, and it does not let you fall far ahead.
    if (!free) { const gap = s - J.edge, want = 1.42 + Math.max(0, gap - 72) * 0.13; J.edge = Math.min(STOP, J.edge + (J.edge < STOP ? Math.max(want, G.phoneUp ? me.speed * 0.98 : 0) * dt : 0)); G.edge = J.edge; roll.set(J.edge); walk.setEdge(J.edge); } else { G.edge = -9999; if (J.edge > -9000) { J.edge -= dt * clamp(40 + me.s * 0.3, 40, 150); if (J.edge < -90) J.edge = -9999; roll.set(J.edge); walk.setEdge(-60); } }
    // The country ahead stands up as you come to each bridge.
    const f = U.uFront.value, goal = free ? 760 : Math.max(f, s < 74 ? 133 : s < 184 ? 243 : s < 294 ? 353 : 760); U.uFront.value = f + Math.min(goal - f, (free ? 60 : G.phoneUp ? 110 : 33) * dt); G.front = U.uFront.value;
    once('rise1', !free && s > 74, () => { sound.paper(1); }); once('rise2', !free && s > 184, () => sound.paper(1)); once('rise3', !free && s > 294, () => sound.paper(1));
    for (let i = 1; i < 4; i++) once('age' + i, s > RIVER.gates[i - 1] - 6, () => { captions.title(say(TITLES[i]), HAN[i], 4.4, i === 3, String(20 + i * 20)); sound.gate(); sound.setAge(i); });
    if (free) sound.setAge(Math.round(W.a));
    // Words, only when they are needed.
    const calm = !captions.busy && !G.phoneUp;
    once('look', T > 5.6, () => captions.center(say(LINES.look), 4)); once('walk', T > 10.4, () => { if (me.walked < 9) captions.hint(say(xr ? (engine.pads() ? LINES.walkXR : LINES.walkHand) : TOUCH ? LINES.walkTouch : LINES.walk), 5.5); });
    once('person', T > 13 && calm && G.companion.dist < 14, () => captions.near(() => G.companion.over, say(G.gone ? LINES.absent : LINES.person, G.vars), 5.4, { key: 'person', up: 3 }));
    once('roll', !free && T > 20 && calm && (back || s - J.edge < 26 || T > 46), () => captions.center(say(LINES.roll), 5));
    once('rain', W.rain > 0.5 && G.companion.state === 'with' && G.companion.dist < 9 && calm, () => captions.near(() => G.companion.over, say(LINES.rain, G.vars), 4, { key: 'person', up: 3 }));
    if (s > 17 && T > 9) G.dream.start(); if (free ? T > 9 : s > 46 && T > 22 && !G.phoneUp) once('small', calm || s > 56, () => G.child.start()); if (!free && s > 88) G.worry.start();
    if (!free && J.buzzes.length && s > J.buzzes[0][0]) { if (J.buzzes.length > 1 && s > J.buzzes[1][0]) J.buzzes.shift(); else if (!G.phoneUp && !J.quiet && G.phone.state === 'rest' && !G.thieves.busy) { const k = J.buzzes.shift()[1]; if (k === 'phone') G.phone.buzz(); else G.thieves.call(k); J.quiet = 9; } } J.quiet = Math.max(0, (J.quiet || 0) - dt);
    // Things that happen because you are there.
    for (const g of [21, 246, 388]) once('egret' + g, Math.abs(s - g) < 9, () => { fauna.flush(g); sound.wings(v(mid(g), 2, -g), 9); });
    once('horses', s > 172, () => { town.sendHerd(); sound.neigh(herdAt()); }); if (free && s > 164 && s < 260 && !town.herd.visible && (J.herdT = (J.herdT || 0) + dt) > 30) { J.herdT = 0; town.sendHerd(); }
    once('geese', s > 236, () => { fauna.geese.s = s + 16; fauna.geese.x = -125; fauna.geese.on = true; });
    if ((J.koi = (J.koi ?? 6) - dt) < 0) { J.koi = 5 + Math.random() * 9; if (s < 212 && me.water) { const k = fauna.jump(); if (k) setTimeout(() => sound.ripple(v(k.x, 0, k.z)), 900); } }
    if (s > 340 && (free ? T > 5 : true)) G.lights.start(); once('lamps', G.lights.shown > 5 && calm, () => captions.center(say(G.lights.list.length < 9 ? LINES.few : LINES.lamps), 5, { key: 'lake' }));
    // The record of where your eyes were.
    if (!G.phoneUp) { const L = G.pitch < -2 ? Math.min(46, 1.62 / Math.tan(rad(-G.pitch))) : 40; Paint.mark(me.x, me.z, dt * 0.75, 9); for (const k of [0.45, 1]) Paint.mark(me.x + dir.x * L * k, me.z + dir.z * L * k, dt * 0.8, 6 + L * 0.2 * k); }
    account(dt);
    const near = clamp(1 - Math.abs(s - J.edge - 4) / 60), hf = town.herd.visible ? clamp(1 - Math.hypot(town.herdX - 14 - (me.x - mid(g2)), s - g2) / 125) : 0; if (hf) sound.hooves(dt, herdAt(p), hf);
    sound.update(dt, { water: me.water ? 1 : 0.55, wind: 0.35 + 0.5 * (W.a > 1.6 ? 1 : 0) + (G.gust || 0) + 1.3 * G.tide.e, rain: W.rain, city: Math.max(hump(s, 112, 206, 14) * 0.8, 1.3 * G.towers.near), cicada: hump(s, 108, 208, 14) * (1 - W.rain) * 0.8, roll: free ? 0 : near * near, hoof: hf * hf, birds: G.phoneUp ? 0 : [1, 0.5, 0.35, 0][Math.round(W.a)] * (1 - W.rain), rush: G.phoneUp ? 1 : 0.5 * G.tide.e });
    if (G.phoneUp) sound.setMusic(0.06);
    if (!free && !G.phoneUp && s > LAKE && (s > LAKE + 18 || Math.abs(angleDiff(G.yaw, deg(heading(s)))) < 75)) { J.state = 'lake'; J.t = 0; } once('shore', free && s > 462, () => captions.center(say(LINES.shore), 5));
  }

  // ---- the lake: everyone is there; and beyond them stand the reeds ----
  function lake(dt, t) {
    J.t += dt; const T = J.t, A = G.gather, F = G.farewell, s = me.s; if (!A.on) { G.tide.reset(); A.start(); me.road = A.road; G.dream.leave(); G.worry.leave(); } A.update(dt);
    if (J.edge < STOP) { J.edge = Math.min(STOP, J.edge + dt * Math.max(3, (STOP - J.edge) * 0.6)); G.edge = J.edge; roll.set(J.edge); } walk.setEdge(STOP + 14); U.uFog.value = damp(U.uFog.value, 0.0022, 0.6, dt); me.cap = damp(me.cap ?? 3.4, A.open < 1 ? 2.6 : 3.6, 1.6, dt);
    const some = A.items.length > 0 || G.finds.count > 1 || A.kids || G.companion.vit > 0.4, C = G.companion;
    once('flower', A.open > 0.3, () => { captions.center(say(LINES.flower), 3.4, { key: 'lake' }); sound.lullaby('flute'); if (G.dream.state === 'done') sound.star(); });
    once('here', A.open >= 1 && !captions.busy, () => captions.center(say(some ? LINES.here : LINES.bare), 4, F.on && !engine.inXR() ? { key: 'lake', off: engine.naturalFov() * 0.31 } : { key: 'lake' })); once('moon', T > 50 && s < A.edge - 3 && !captions.busy, () => captions.center(say(LINES.moon), 4.8, F.on && !engine.inXR() ? { key: 'lake', off: engine.naturalFov() * 0.31 } : { key: 'lake' }));
    // Then the road goes on for you alone, and with every step a little more of you stays behind as gold.
    if (G.gentle) { once('reeds', s > A.edge - 7 && !captions.busy, () => captions.center(say(LINES.reeds), 3.6, { key: 'lake' })); if (s > A.edge + 9) toFly(); return; }
    if (!F.on) { if (s < A.s - 3 || !A.open) return; F.start(A.s, A.edge + 1); me.trunk = G.tree.home; } F.update(dt, t); const u = F.u, high = { key: 'lake', off: engine.inXR() ? undefined : engine.naturalFov() * 0.31 }; sound.setMusic(lerp(1, 0.3, smooth(u * 1.1)));
    once('reeds', engine.inXR() && !captions.busy && s > A.edge - 7, () => captions.center(say(LINES.reeds), 3.2, high)); once('myself', F.out > 0.72 && !captions.busy, () => captions.center(say(LINES.myself), 4, high)); once('slowly', s > A.edge + 1 && C.state === 'with' && (!captions.busy || s > A.edge + 9), () => { captions.near(() => C.over, say(LINES.slowly), 4, { kind: 'talk', key: 'person', up: 3 }); sound.call?.(C.chest); });
    once('lookback', s > A.edge + 2 && u < 0.75 && F.out > 0.9 && Math.abs(angleDiff(G.yaw, deg(heading(s)) + 180)) < 42 && !captions.busy, () => captions.center(say(some ? LINES.there : LINES.bare), 4.8, high)); once('lighter', u > 0.56 && !captions.busy, () => captions.center(say(LINES.lighter), 4.4, high));
    once('fades', F.gone && F.t > F.gone + 0.9, () => { captions.center(say(LINES.fades), 3.7, high); sound.star(); }); if (F.gone && F.t > F.gone + 4.6) toFly();
  }
  const leave = () => { G.tide.reset(); G.finds.rest(); G.finds.on = false; G.thieves.reset(); G.phone.reset(); G.worry.reset(); G.ui.hud(false); me.still = false; me.cap = undefined; me.road = null; };

  // ---- and then the view looks back, and all of it opens once more ----
  function toFly() { leave(); if (G.calm || engine.inXR()) { J.state = 'shut'; J.t = 0; return; } J.state = 'fly'; J.t = 0; G.homeward.start(G.farewell.on); }
  // In a headset, and for whoever would rather not be carried through the air, the paper goes white for a breath; then you stand high over the lake, facing the way you came.
  function shut(dt) { J.t += dt; U.uDraw.value = Math.max(0, 1 - J.t / 1.1); G.farewell.fade(dt, 9); if (J.t < 1.3) return; captions.clear(); J.state = 'fly'; J.t = 0; G.homeward.start(G.farewell.on, true); if (engine.inXR()) { walk.setPos(mid(474), -474, 0); me.y = 17; engine.snapTurn(angleDiff(180 + deg(heading(400)), G.yaw)); } }
  function fly(dt) { sound.update(dt, { water: 0.5, wind: 0.8, rain: 0, city: 0, cicada: 0, roll: 0.8 * clamp((J.edge + 60) / 380), hoof: 0, birds: 0, rush: 0 }); if (!G.homeward.update(dt)) return; J.state = 'scroll'; J.t = 0; me.y = 0; firstPerson(); U.uPool.value = 0; walk.setOn(false); G.ui.flat(false); G.gather.reset(); G.farewell.reset(); G.finale.start(); }
  // On the way you may ask time to let go of you: the great roll runs back, and gives back what it had taken. Or take its hand again.
  J.roam = (v) => {
    if (J.state !== 'walk' || !!G.free === v || G.phoneUp || walk.riding) return false; G.free = v; G.companion.free = v; walk.tide.on = !v; walk.tide.far = me.s; if (!v) { J.edge = Math.max(-66, me.s - 66); G.edge = J.edge; roll.set(J.edge); }
    captions.center(say(v ? LINES.wander : LINES.again), 4.6, { key: 'tide' }); sound.paper(1); return true;
  };
  // Straight to the unrolled scroll, from the pause card.
  J.finish = () => { if (!['walk', 'lake'].includes(J.state)) return; leave(); G.farewell.reset(); J.state = 'scroll'; J.t = 0; walk.setOn(false); captions.clear(); sound.paper(2); G.finale.start(); };

  J.update = (dt) => {
    const t = (U.uTime.value += dt); air.update(dt); if (J.state === 'scroll') { G.finale.update(dt, t); return; }
    if (J.state === 'landing') landing(dt, t); else if (J.state === 'enter') enter(dt); else {
      const J0 = J.state, high = J0 === 'fly'; if (!high) walk.update(dt); else { fly(dt); if (J.state === 'scroll') return; if (engine.inXR()) walk.apply(true); }
      { rig.updateMatrixWorld(true); camera.getWorldPosition(eye); camera.getWorldDirection(dir); U.uEye.value.copy(eye); G.yaw = deg(Math.atan2(dir.x, -dir.z)); G.pitch = deg(Math.asin(clamp(dir.y, -1, 1))); }
      // Your body turns more slowly than your eyes.
      const off = angleDiff(G.yaw, me.yawBody), hold = G.companion.looked || G.phoneUp, lim = hold ? 75 : 55; if (Math.abs(off) > lim) me.yawBody += off - Math.sign(off) * lim; if (me.speed > 0.5 && !hold) me.yawBody += angleDiff(G.yaw, me.yawBody) * (1 - Math.exp(-1.1 * dt)); me.pitchBody = damp(me.pitchBody, G.pitch, 1.2, dt);
      // Whoever walks beside you follows the body; and once you see yourself from outside, the way your feet go.
      if (me.out < 0.001) me.yawWay = me.yawBody; else if (me.speed > 0.5) { const w = deg(me.way), back = me.vz > 0.4 && Math.abs(angleDiff(G.yaw, w)) > 100 ? 180 : 0; me.yawWay += angleDiff(w + back, me.yawWay) * (1 - Math.exp(-2 * dt)); } else { const o = angleDiff(G.yaw, me.yawWay); if (Math.abs(o) > lim) me.yawWay += (o - Math.sign(o) * lim) * (1 - Math.exp(-3 * dt)); }
      { Paint.look(dt, dir, G.phoneUp ? 0 : 1 - 0.9 * G.tide.e); if (high) land.show(-90, 700); else land.show(me.s - 130, Math.min(me.s + 270, G.front + 30)); G.marsh.show(high ? 500 : me.s); post.uni.uThin.value = lerp(0.45, 0.93, smooth((me.s - 404) / 24)); me.slow = G.free ? 1 - 0.5 * G.marsh.at(me.x, me.s) : 1; }
      if (high) { /* nothing left to decide */ } else if (J0 === 'shut') shut(dt); else if (J0 === 'lake') { G.age = 3; weather(me.s, dt); G.clock += dt; account(dt); lake(dt, t); const far = G.marsh.at(me.x, me.s); sound.update(dt, { water: 0.8 - 0.6 * far, wind: 0.6 + 0.45 * far, rain: 0, city: 0, cicada: 0, roll: 0, hoof: 0, birds: 0, rush: 0 }); } else onFoot(dt, t);
      if (J.state === 'scroll') return;
      G.companion.update(dt, t, G.age); G.child.update(dt, t); G.tree.update(dt); G.gold.update(); G.dream.update(dt, t); G.worry.update(dt, t); G.phone.update(dt); G.thieves.update(dt, t); G.finds.update(dt, t); G.verse.update(dt); if (J0 === 'walk' || J0 === 'lake') { G.tide.update(dt); G.towers.update(dt); } G.lights.update(dt, t); captions.update(dt); G.ui.tick(dt);
    }
    if (J.state === 'landing' || J.state === 'enter') { rig.updateMatrixWorld(true); eye.copy(U.uEye.value); G.finds.update(dt, t); }
    if (J.state === 'walk') { const r = water.uni.uRain.value; post.uni.uDim.value = Math.max(post.uni.uDim.value, 0.09 * r); }
    const s = me.s; town.update(dt, t); people(dt, t, s); fauna.update(dt, t, U.uEye.value, me.water, s - 70, s + 170, J.state === 'walk' || J.state === 'lake');
  };
  const people = (dt, t, s) => (J.state === 'fly' ? G.people.update(dt, t, Math.max(150, G.edge), 400) : G.people.update(dt, t, s - 70, Math.min(s + 170, G.front - 8), [me, ...(G.companion.state === 'with' ? [G.companion] : []), ...G.child.bodies()]));
  walk.onStep((type, x, z, sp) => { sound.step(type, v(x, 0, z)); if (type === 'water') water.ring(x, z, clamp(0.55 + sp * 0.1, 0.5, 1.2)); });
  const letGo = () => { if (J.state === 'fly') G.homeward.skip(); if (G.phoneUp) (G.lured ? G.thieves.drop : G.phone.putDown)(); }; walk.onClick(letGo); engine.onSelect(letGo);
  return J;
}
