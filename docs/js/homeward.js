// When nothing of you is left, somebody looks back. From the place where you went, the view draws up and away; and the
// great roll that followed you all your life runs home by itself, and winter, autumn, summer and spring stand up again
// behind it, in colour where you looked. At the far end it climbs on, up the sky, and out at the top of the picture: now
// all of it is open. Between those who came to see you off there is one blank. It has your shape.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { heading, mid } from './land.js';
import { Paint, U } from './paint.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, deg, easeInOut, lerp, rad, smooth } from './util.js';

const [g1, g2, g3] = RIVER.gates, TURN = 4.2, ROLL = 3.3, RISE = 7.2, SPEED = 112, RAMP = 2.4, REST = 3.4, CLOSE = 1.3, BEND = -20, ARC = 75, THICK = 0.068;

export function createHomeward(G) {
  const { engine, camera, walk, captions, sound, roll, sky, post, air, water } = G, me = walk.me, rig = engine.rig, v = () => new THREE.Vector3(), P0 = v(), O = v(), at = v(), to = v(), FAR = v(), HOME = v(), H = { t: 0, gold: false, cut: false, fast: false, top: 0 };
  const told = new Set(), once = (k, c, fn) => { if (c && !told.has(k)) { told.add(k); fn(); } }, bearing = (x, z) => deg(Math.atan2(x, -z));
  // The seasons, by how far the scroll has opened.
  const season = (c) => smooth((c - g1 + 60) / 90) + smooth((c - g2 + 60) / 90) + smooth((c - g3 + 60) / 90);
  function air_(m) { air.snow.set(clamp(m - 2) * 0.85); air.leaves.set(clamp(1.25 - Math.abs(m - 2) * 1.6) * 0.8); air.petals.set(clamp(1.1 - m) * 0.75); air.rain.set(0); air.fireflies.set(0); water.uni.uRain.value = 0; }

  // gold: did you go, or do you only look back? cut: no travelling, you are up there at once.
  H.start = (gold, cut = false) => {
    camera.getWorldPosition(P0); told.clear(); O.set(me.x, me.y + 1.1, me.z); const back = 180 + deg(heading(400)), r = Math.hypot(P0.x - O.x, P0.z - O.z);
    // The view goes round the place where you were, on whichever side is nearer.
    const a0 = r > 0.4 ? bearing(P0.x - O.x, P0.z - O.z) : me.yaw + 180, d = angleDiff(back + 180, a0), C = G.companion;
    Object.assign(H, { t: 0, gold, cut, fast: false, top: 0, shot: 0, R0: roll.radius(G.edge), a0, r0: r, back, last: null, da: Math.abs(d) < 150 ? d : C.x < O.x ? (d > 0 ? d - 360 : d) : d < 0 ? d + 360 : d, y0: me.yaw, p0: me.pitch, oy: 0, op: 0, idle: 9, roll0: G.edge, pool: U.uPool.value });
    FAR.set(mid(350) * 0.6 + O.x * 0.4, 12, -334); sky.dawn.set(Math.sin(rad(back + 1.5)) * Math.cos(rad(9.2)), Math.sin(rad(9.2)), -Math.cos(rad(back + 1.5)) * Math.cos(rad(9.2)), 1); { const A = G.gather, D = A.spot(17, 1.2); HOME.set(D.x, 3.4, D.z); } G.gather.leave(gold); me.out = 0; me.trunk = null; me.still = false; me.cap = undefined; walk.keys.clear(); Paint.sendMap(); G.wall.load(); sound.paper(2); sound.setMusic(0.8); G.gust = 1; G.ui.flat(true);
  };
  // The roll runs home: along the river to where it all began; there the paper bends up, as a sheet does against a wall, and the roll
  // climbs on. To your eye it keeps its size, so it always reaches across the picture. sc, h: where you look from. pitch: how steeply.
  function unroll(t, sc, h, pitch, xr, cx = 0, yaw = 180) {
    const tv = xr ? 1 : Math.tan(rad(engine.naturalFov() / 2)), asp = xr ? 1.6 : innerWidth / innerHeight, d = t <= 0 ? 0 : t < RAMP ? (SPEED * t * t) / (2 * RAMP) : SPEED * (t - RAMP / 2), flat = H.roll0 - BEND, a = clamp((d - flat) / ARC, 0, Math.PI / 2), over = Math.max(0, d - flat - (ARC * Math.PI) / 2), x = H.roll0 - Math.min(d, flat) - ARC * Math.sin(a);
    const far = sc - x, g = smooth(d / 260), R = lerp(H.R0, THICK * far * tv * clamp(asp, 0.55, 1), g), half = lerp(46, far * tv * asp * 1.22 + 30, g), big = R / H.R0; let s = x + R * Math.sin(a), y = ARC * (1 - Math.cos(a)) + R * Math.cos(a) - 0.15;
    if (over) { const D = Math.hypot(sc - s, y - h), a1 = Math.min(3.1, Math.atan2(y - h, sc - s) + over / D); s = sc - D * Math.cos(a1); y = h + D * Math.sin(a1); }
    const e = Math.atan2(y - h, sc - s), lay = smooth((d - 240) / 170), ry = -rad(angleDiff(xr ? H.back : yaw, 180)) * lay; G.edge = G.journey.edge = x - over; roll.set(x - over, { s, y, R, big, long: half / (46 * big), way: H.roll0 - d, off: g, on: e < rad(xr ? 165 : 80), ry, x: lerp(mid(Math.max(x, -95)), cx + Math.tan(ry) * (sc - s), lay) }); sky.top.set(e, smooth((d - 190) / 150), Math.sin(ry), Math.cos(ry));
    if (!H.top && e > (xr ? rad(72) : rad(pitch) + Math.atan(tv * (1 + 2.6 * THICK)))) H.top = H.t; once('bend', a > 0.2, () => sound.paper(2)); once('open', H.top, () => { sound.gate(); G.gust = 1; });
  }
  H.rest = () => { sky.top.set(4, 0, 0, 1); sky.dawn.w = 0; };
  const wide = () => clamp(innerWidth / innerHeight, 0.45, 1.8);

  H.update = (dt) => {
    H.t += dt * (H.fast && !H.top ? 3.2 : 1); const T = H.t, xr = engine.inXR(), q = H.cut ? 1 : easeInOut(T / TURN), up = H.cut ? 1 : easeInOut((T - ROLL + 0.3) / RISE), w = wide(); let sc = 474, h = 18.6, tilt = 0;
    // Your eyes stay your own: look round as you like. Left alone, they come back to the river.
    const y0 = me.yaw, p0 = me.pitch; walk.gaze(dt); const dy = me.yaw - y0, dp = me.pitch - p0; H.idle = Math.abs(dy) + Math.abs(dp) > 0.03 ? 0 : H.idle + dt; H.oy = clamp(H.oy + dy, -150, 150); H.op += dp; const calm = smooth((H.idle - 0.8) / 1.4); H.oy -= H.oy * 0.9 * calm * dt; H.op -= H.op * 0.9 * calm * dt;
    if (!xr) {
      // Round the gold first, low over the reeds, with the moon and the lake going by behind it; then up and away.
      const a = rad(H.a0 + H.da * q), r = lerp(lerp(H.r0, 9, q), Math.max(30, 534 + O.z) + lerp(9, 0, clamp(w - 0.5)), up), y = lerp(lerp(P0.y, 4.1, H.cut ? 1 : smooth(T / 2.6)), lerp(60, 50, clamp(w - 0.5)), up); at.set(O.x + Math.sin(a) * r, y, O.z - Math.cos(a) * r);
      const over = smooth(up * 1.15); to.set(O.x, lerp(P0.y, 3.1, smooth(T / 2.4)), O.z).lerp(HOME, H.cut ? 1 : smooth((T - 1.9) / 2.6)).lerp(FAR, over); const k = H.cut ? 1 : smooth(T / 1.6), dx = to.x - at.x, dz = to.z - at.z, by = bearing(dx, dz), bp = deg(Math.atan2(to.y - at.y, Math.hypot(dx, dz))); sc = -at.z; h = at.y; tilt = bp;
      // Turning, it always turns the same way.
      const go = angleDiff(by, H.last ?? H.y0); H.last = (H.last ?? H.y0) + go; me.yaw = H.y0 + (H.last - H.y0) * k + H.oy; me.pitch = clamp(lerp(H.p0, bp, k) + H.op, -80, 70);
      me.x = at.x; me.z = at.z; me.s = -at.z; me.y = 0; me.water = false; camera.userData.fovMul = 1; engine.fitFov(); rig.position.set(at.x, 0, at.z); rig.rotation.set(0, 0, 0); camera.up.set(0, 1, 0); camera.position.set(0, at.y, 0); camera.rotation.set(rad(me.pitch), rad(-me.yaw), 0, 'YXZ');
    }
    unroll(T - ROLL, sc, h, tilt, xr, me.x, H.last ?? 180); const open = clamp((H.roll0 - G.edge) / 460), m = Math.min(3, season(G.edge)); Paint.mood(m); sound.setAge(Math.round(m)); air_(m); U.uPool.value = Math.max(H.pool, smooth((T - 1) / 2)); U.uFog.value = lerp(0.0022, 0.0010, open); U.uMist.value = lerp(1, 0.4, open);
    G.farewell.fade(dt, T); G.gather.stay(H.cut ? 1 : smooth((T - 2.6) / 1.4), 1 + 0.75 * up);
    once('road', G.edge < 262, () => captions.center(say(LINES.road), 2.7, { key: 'lake', off: engine.inXR() ? undefined : engine.naturalFov() * 0.31 })); if (H.gold) once('blank', H.top, () => captions.center(say(LINES.blank), REST - 0.9, { key: 'lake', off: xr ? undefined : 2.3 - tilt }));
    for (const [i, g] of [[3, g3], [2, g2], [1, g1]]) once('page' + i, G.edge < g + 4, () => { sound.paper(1); sound.glide(0.25 + 0.2 * (3 - i)); });
    U.uDraw.value = H.cut ? Math.min(1, T / 1.2) : 1; if (!H.top || T < H.top + REST) return false;
    // On a screen the last sight of it stays in front, and behind it the long scroll is already on its way.
    if (xr) { U.uDraw.value = Math.max(0, 1 - (T - H.top - REST) / CLOSE); return T > H.top + REST + CLOSE + 0.1; }
    if (!H.shot) { H.shot = 0.001; engine.snapshot((cv) => { if (G.journey.state !== 'fly') return; G.finale.keep(cv, post.uni.uFrame.value); G.finale.cover(cv); H.shot = 9; }); } else H.shot += dt; return H.shot > 0.4;
  };
  // A click turns to the next page.
  H.skip = () => { if (!H.top) H.fast = true; else H.t = Math.max(H.t, H.top + REST); };
  return H;
}
