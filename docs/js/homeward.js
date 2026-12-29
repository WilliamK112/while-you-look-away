// The way home, that nobody can walk. You are drawn up out of the reeds and back over your whole life: the great
// scroll rolls open in front of you, and winter, autumn, summer and spring stand up again out of the paper, in colour
// where you looked. At the very beginning it all goes flat once more, and is the painting you walked into.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { mid } from './land.js';
import { Paint, U } from './paint.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, deg, easeInOut, lerp, rad, smooth } from './util.js';

const NEAR = 30, TT = 13, UP = 4.4, DOWN = 3.8, END = -17, HIGH = 26, LOW = 12, AHEAD = 33, [g1, g2, g3] = RIVER.gates;
const FLAT = 5.4, HOLD = 3.4, OUT = 5.8, LOOK = 5;
// How much of the way is behind you after t seconds: away gently, then fast, then gently down.
const ramp = (x) => { x = clamp(x); return x * x * x - (x * x * x * x) / 2; }, gone = (t) => (UP * ramp(t / UP) + clamp(t - UP, 0, TT - UP - DOWN) + (t > TT - DOWN ? DOWN / 2 - DOWN * ramp((TT - t) / DOWN) : 0)) / (TT - (UP + DOWN) / 2);

export function createHomeward(G) {
  const { engine, camera, walk, captions, sound, roll, land, post, sky, air, water } = G, me = walk.me, rig = engine.rig, v = () => new THREE.Vector3(), P0 = v(), aim = v(), a0 = v(), a1 = v(), a2 = v(), fwd = v(), H = { t: 0, gold: false, rush: 0 };
  const told = new Set(), once = (k, c, fn) => { if (c && !told.has(k)) { told.add(k); fn(); } }, narrow = () => innerWidth / innerHeight;
  const course = (c) => deg(Math.atan((mid(c + 60) - mid(c - 10)) / 70));

  H.start = (gold) => {
    camera.getWorldPosition(P0); told.clear(); Object.assign(H, { t: 0, gold, c0: -P0.z, oy: 0, op: 0, idle: 9, fold: 0, roll0: G.edge }); H.oy = angleDiff(me.yaw, course(H.c0)); H.op = me.pitch; H.pool = U.uPool.value; const T0 = G.tree.home; H.wait = T0 ? 1.5 * (1 - smooth((H.c0 + T0[2] - 14) / 20)) : 0; H.side = T0 && P0.x > T0[0] ? 1 : -1;
    me.out = 0; me.trunk = null; me.still = false; me.cap = undefined; walk.keys.clear(); Paint.sendMap(); sound.paper(2); sound.setMusic(0.75); G.gust = 1; G.ui.flat(true);
  };
  // The seasons, by what lies in front of you.
  const season = (c) => smooth((c - g1 + 94) / 80) + smooth((c - g2 + 94) / 80) + smooth((c - g3 + 94) / 80);
  function air_(m, k = 1) { air.snow.set(clamp(m - 2) * 0.85); air.leaves.set(clamp(1.25 - Math.abs(m - 2) * 1.6) * 0.8); air.petals.set(clamp(1.1 - m) * 0.75 * k); air.rain.set(0); air.fireflies.set(0); water.uni.uRain.value = 0; water.uni.uIce.value = smooth((m - 2.1) / 0.9) * 0.9; }
  const lay = (x) => { G.edge = x; G.journey.edge = x; roll.set(x); };

  H.fly = (dt) => {
    H.t += dt; const T = H.t, k = gone(T <= H.wait ? 0 : (T - H.wait) * TT / (TT - H.wait)), c = lerp(H.c0, END, k), up = smooth(T / 4), down = smooth((T - TT + 3.6) / 3.6);
    // Your eyes stay your own. Only when you leave them alone do they drift back to the river.
    const y0 = me.yaw, p0 = me.pitch; walk.gaze(dt); const dy = me.yaw - y0, dp = me.pitch - p0; H.idle = Math.abs(dy) + Math.abs(dp) > 0.03 ? 0 : H.idle + dt; H.oy += dy; H.op += dp; const go = smooth((H.idle - 0.6) / 1.4) * smooth((T - 0.6) / 2.4);
    H.oy -= Math.sign(H.oy) * Math.min(Math.abs(H.oy), Math.min(Math.abs(H.oy) * 0.9, 24) * go * dt); H.op -= H.op * 0.7 * go * dt; me.yaw = course(c) + H.oy; me.pitch = clamp(lerp(0, -12.5, up) + 3 * down + H.op, -78, 70);
    const y = lerp(lerp(P0.y, HIGH, up), LOW, down); me.x = lerp(P0.x, mid(c), smooth(T / 3.4)); const O = G.tree.home; if (O && !G.gather.home) { const z = G.gather.size, d = 9.5 * z * smooth(1 - Math.abs(c + O[2]) / (24 * z)) - H.side * (me.x - O[0]); me.x += H.side * 0.5 * (d + Math.sqrt(d * d + 1.5)) * (1 - smooth((y - 14 * z) / 3)) * smooth(T / 1.6); } me.z = -c; me.s = c; me.y = 0; me.water = false; camera.userData.fovMul = 1; engine.fitFov();
    rig.position.set(me.x, 0, me.z); rig.rotation.set(0, 0, 0); camera.up.set(0, 1, 0); camera.position.set(0, y, 0); camera.rotation.set(rad(me.pitch), rad(-me.yaw), 0, 'YXZ');
    // First you pass over the roll; then it follows you, and opens. At the end it goes on underneath, and away.
    const ahead = lerp(AHEAD, -78, easeInOut((T - TT + 2.3) / 2.7)); lay(Math.min(H.roll0, c + ahead));
    const m = season(c); G.age = m; Paint.mood(m); sound.setAge(Math.round(m)); U.uPool.value = Math.max(H.pool, smooth(T / 1.6)); U.uFog.value = lerp(0.0022, 0.0011, smooth(T / 4)); U.uMist.value = lerp(1, 0.45, smooth(T / 4)); U.uOpen.value = smooth((c - 392) / 60); air_(m);
    // Behind the covered bridge nobody sees them leave; they are at the beginning before you are.
    if (!G.gather.home) { const f = smooth((238 - c) / 22); if (f > 0) G.gather.fold(f); else G.gather.show(); if (f >= 1) G.gather.bring(); } if (G.gather.home) G.gather.stand(G.edge, H.gold, 1.1);
    G.farewell.fade(dt, T); once('road', T > 1.3, () => captions.center(say(LINES.road), 3.6, { key: 'lake', off: engine.naturalFov() * 0.3 }));
    for (const [i, g] of [[3, g3], [2, g2], [1, g1]]) once('page' + i, G.edge < g + 4, () => { sound.paper(1); sound.glide(0.25 + 0.2 * (3 - i)); });
    return T >= TT;
  };

  // u: how flat it has become. w: how far the painter has stepped back.
  function lens(u, w) {
    const a = narrow(), nat = rad(engine.naturalFov()), k = smooth(u), D = Math.exp(lerp(Math.log(NEAR), Math.log(950), u)), y0 = rad(H.y1), p0 = rad(H.p1), el = lerp(-p0, rad(12.5), k), yaw = rad(H.y1 + angleDiff(0, H.y1) * k), near = Math.max(16.8, 14 / a), h = lerp(lerp(2 * NEAR * Math.tan(nat / 2), near, k), Math.max(74, 50 / a), w);
    a0.set(Math.sin(y0) * Math.cos(p0), Math.sin(p0), -Math.cos(y0) * Math.cos(p0)).multiplyScalar(NEAR).add(H.e1); a1.set(1.1, 6 + (near - 16.8) * 0.22, -14); a2.set(3, 17, -66); aim.lerpVectors(a0, a1, k).lerp(a2, w);
    fwd.set(Math.sin(yaw) * Math.cos(el), -Math.sin(el), -Math.cos(yaw) * Math.cos(el)); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.position.copy(aim).addScaledVector(fwd, -D); camera.up.set(0, 1, 0); camera.lookAt(aim);
    const d = camera.userData; d.fovAbs = deg(2 * Math.atan(h / 2 / D)); d.fovMul = 1; d.shiftX = d.shiftY = 0; const here = D + (-188 - aim.z) / -Math.cos(el); camera.near = Math.max(0.1, D - 60 - 70 * u); camera.far = lerp(1500, here, smooth(u * 1.3)); engine.fitFov(); rig.updateMatrixWorld(true);
    post.uni.uZ0.value = Math.max(0, D - 60) * smooth(u / 0.1); post.uni.uZ1.value = lerp(0.2, 180, smooth(u / 0.6)); sky.lens.set(1, lerp(p0, rad(-7), k), lerp(Math.tan(nat / 2), Math.tan(rad(26)), k), a); sky.back.value = yaw; const az = rad(a < 0.8 ? -3.4 : 5.6), sl = rad(13); sky.sun.set(Math.sin(az) * Math.cos(sl), Math.sin(sl), -Math.cos(az) * Math.cos(sl), k);
    // The sheet closes round it: first a page, then a hanging scroll.
    const mg = lerp(-0.3, 0.03, smooth(u * 1.3 - 0.25)), half = Math.min(0.5 - mg, lerp(0.5 - mg, 0.36 / a + 0.02, w)); post.uni.uFrame.value.set(0.5 - half, mg, 0.5 + half, 1 - mg);
  }
  H.flatten = () => { H.t = 0; camera.updateMatrixWorld(true); H.e1 = camera.getWorldPosition(v()); H.y1 = me.yaw; H.p1 = me.pitch; H.r1 = G.edge; H.rush = 0; told.clear(); };
  // Whoever would rather not be carried through the air opens their eyes and is there.
  H.leap = () => { H.gold = G.farewell.on; me.x = mid(END); me.z = -END; me.s = END; me.y = 0; me.yaw = 0; me.pitch = -9; rig.position.set(me.x, 0, me.z); rig.rotation.set(0, 0, 0); camera.position.set(0, LOW, 0); camera.rotation.set(rad(-9), 0, 0, 'YXZ'); rig.updateMatrixWorld(true); U.uEye.value.set(me.x, LOW, me.z); G.gather.bring(); Paint.sendMap(); G.farewell.fade(9, 9); lay(-90); H.flatten(); };
  H.paint = (dt, t) => {
    H.t += dt * (H.t < H.rush ? 3.2 : 1); const calm = G.calm, T = H.t, Z = 6.4, u = calm ? 1 : easeInOut(T / FLAT), w = calm ? (T > Z ? 1 : 0) : easeInOut((T - FLAT - HOLD) / OUT), end = calm ? Z + 1.3 : FLAT + HOLD + OUT;
    lay(Math.max(-95, H.r1 - 26 * T)); if (calm) U.uDraw.value = Math.min(1, T * 1.1, Math.abs(T - Z) * 1.2); G.age = 0; Paint.mood(0); sound.setAge(0); U.uFog.value = lerp(0.0011, 0.0006, u); U.uMist.value = lerp(0.45, 0.25, u); U.uPool.value = 1; U.uOpen.value = 0; air_(0, 1 - smooth(u * 1.6)); me.y = 0;
    lens(u, w); G.gather.stand(G.edge, H.gold, 1.1 + 0.95 * w); G.farewell.fade(dt, 9);
    if (H.gold) once('blank', T > (calm ? 1.2 : FLAT - 0.6), () => captions.center(say(LINES.blank), 4.8, { key: 'lake', off: engine.naturalFov() * 0.37 })); once('kept', T > (calm ? Z + 0.4 : FLAT + HOLD + (H.gold ? 1.9 : 0.2)), () => captions.center(say(LINES.kept), 4.4, { key: 'lake', off: engine.naturalFov() * 0.285 }));
    once('stamp', T > end + 0.5, () => { sound.flip(); sound.select(); G.ui.stamp(true); engine.snapshot((cv) => G.finale.keep(cv, post.uni.uFrame.value)); });
    if (T > end + LOOK) U.uDraw.value = Math.max(0, 1 - (T - end - LOOK) / 1.2); return T > end + LOOK + 1.3;
  };
  // A click turns to the next page.
  H.skip = () => { const end = G.calm ? 7.7 : FLAT + HOLD + OUT, T = H.t; if (T > end - 0.2) H.t = Math.max(T, end + LOOK); else H.rush = T < FLAT - 1 && !G.calm ? FLAT : end; };
  return H;
}
