// When nothing of you is left, somebody looks back. From the place where you went, the view draws up and away; and the
// great roll that followed you all your life runs home by itself, and winter, autumn, summer and spring stand up again
// behind it, in colour where you looked. Between those who came to see you off there is one blank. It has your shape.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { heading, mid } from './land.js';
import { Paint, U } from './paint.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, deg, easeInOut, lerp, rad, smooth } from './util.js';

const [g1, g2, g3] = RIVER.gates, FIRST = -95, TURN = 4.4, ROLL = 3.5, OPEN = 8.2, REST = 4.5, CLOSE = 1.3, END = ROLL + OPEN + REST;

export function createHomeward(G) {
  const { engine, camera, walk, captions, sound, roll, post, air, water } = G, me = walk.me, rig = engine.rig, v = () => new THREE.Vector3(), P0 = v(), O = v(), at = v(), to = v(), FAR = v(), HOME = v(), H = { t: 0, gold: false, cut: false, rush: 0 };
  const told = new Set(), once = (k, c, fn) => { if (c && !told.has(k)) { told.add(k); fn(); } }, bearing = (x, z) => deg(Math.atan2(x, -z));
  // The seasons, by how far the scroll has opened.
  const season = (c) => smooth((c - g1 + 60) / 90) + smooth((c - g2 + 60) / 90) + smooth((c - g3 + 60) / 90);
  function air_(m) { air.snow.set(clamp(m - 2) * 0.85); air.leaves.set(clamp(1.25 - Math.abs(m - 2) * 1.6) * 0.8); air.petals.set(clamp(1.1 - m) * 0.75); air.rain.set(0); air.fireflies.set(0); water.uni.uRain.value = 0; }

  // gold: did you go, or do you only look back? cut: no travelling, you are up there at once.
  H.start = (gold, cut = false) => {
    camera.getWorldPosition(P0); told.clear(); O.set(me.x, me.y + 1.1, me.z); const back = 180 + deg(heading(400)), r = Math.hypot(P0.x - O.x, P0.z - O.z);
    // The view goes round the place where you were, on whichever side is nearer.
    const a0 = r > 0.4 ? bearing(P0.x - O.x, P0.z - O.z) : me.yaw + 180, d = angleDiff(back + 180, a0), C = G.companion;
    Object.assign(H, { t: 0, gold, cut, rush: 0, a0, r0: r, back, last: null, da: Math.abs(d) < 150 ? d : C.x < O.x ? (d > 0 ? d - 360 : d) : d < 0 ? d + 360 : d, y0: me.yaw, p0: me.pitch, oy: 0, op: 0, idle: 9, roll0: G.edge, pool: U.uPool.value });
    FAR.set(mid(350) * 0.6 + O.x * 0.4, 0, -350); { const A = G.gather, D = A.spot(17, 1.2); HOME.set(D.x, 3.4, D.z); } G.gather.leave(gold); me.out = 0; me.trunk = null; me.still = false; me.cap = undefined; walk.keys.clear(); Paint.sendMap(); sound.paper(2); sound.setMusic(0.8); G.gust = 1; G.ui.flat(true);
  };
  const lay = (x) => { G.edge = x; G.journey.edge = x; roll.set(x); };
  const wide = () => clamp(innerWidth / innerHeight, 0.45, 1.8);

  H.update = (dt) => {
    H.t += dt * (H.t < H.rush ? 3.2 : 1); const T = H.t, xr = engine.inXR(), q = H.cut ? 1 : easeInOut(T / TURN), open = easeInOut((T - ROLL) / OPEN), up = H.cut ? 1 : easeInOut((T - TURN + 1.3) / (OPEN + 0.6)), w = wide();
    // Your eyes stay your own: look round as you like. Left alone, they come back to the river.
    const y0 = me.yaw, p0 = me.pitch; walk.gaze(dt); const dy = me.yaw - y0, dp = me.pitch - p0; H.idle = Math.abs(dy) + Math.abs(dp) > 0.03 ? 0 : H.idle + dt; H.oy = clamp(H.oy + dy, -150, 150); H.op += dp; const calm = smooth((H.idle - 0.8) / 1.4); H.oy -= H.oy * 0.9 * calm * dt; H.op -= H.op * 0.9 * calm * dt;
    if (!xr) {
      // Round the gold first, low over the reeds, with the moon and the lake going by behind it; then up and away.
      const a = rad(H.a0 + H.da * q), r = lerp(lerp(H.r0, 9, q), Math.max(30, 506 + O.z) + lerp(9, 0, clamp(w - 0.5)), up), y = lerp(lerp(P0.y, 4.1, H.cut ? 1 : smooth(T / 2.6)), lerp(60, 52, clamp(w - 0.5)), up); at.set(O.x + Math.sin(a) * r, y, O.z - Math.cos(a) * r);
      const over = smooth(up * 1.15); to.set(O.x, lerp(P0.y, 3.1, smooth(T / 2.4)), O.z).lerp(HOME, H.cut ? 1 : smooth((T - 1.9) / 2.6)).lerp(FAR, over); const k = H.cut ? 1 : smooth(T / 1.6), dx = to.x - at.x, dz = to.z - at.z, by = bearing(dx, dz), bp = deg(Math.atan2(to.y - at.y, Math.hypot(dx, dz)));
      // Turning, it always turns the same way.
      const go = angleDiff(by, H.last ?? H.y0); H.last = (H.last ?? H.y0) + go; me.yaw = H.y0 + (H.last - H.y0) * k + H.oy; me.pitch = clamp(lerp(H.p0, bp, k) + H.op, -80, 70);
      me.x = at.x; me.z = at.z; me.s = -at.z; me.y = 0; me.water = false; camera.userData.fovMul = 1; engine.fitFov(); rig.position.set(at.x, 0, at.z); rig.rotation.set(0, 0, 0); camera.up.set(0, 1, 0); camera.position.set(0, at.y, 0); camera.rotation.set(rad(me.pitch), rad(-me.yaw), 0, 'YXZ');
    }
    lay(lerp(H.roll0, FIRST, open)); const m = Math.min(3, season(G.edge)); Paint.mood(m); sound.setAge(Math.round(m)); air_(m); U.uPool.value = Math.max(H.pool, smooth((T - 1) / 2)); U.uFog.value = lerp(0.0022, 0.0010, open); U.uMist.value = lerp(1, 0.4, open);
    G.farewell.fade(dt, T); G.gather.stay(H.cut ? 1 : smooth((T - 2.6) / 1.4), 1 + 0.75 * up);
    once('road', T > ROLL + 1.3, () => captions.center(say(LINES.road), 3.8, { key: 'lake', off: engine.inXR() ? undefined : engine.naturalFov() * 0.31 })); if (H.gold) once('blank', T > ROLL + OPEN - 1.5, () => captions.center(say(LINES.blank), 4.8, { key: 'lake', off: engine.inXR() ? undefined : engine.naturalFov() * 0.31 }));
    for (const [i, g] of [[3, g3], [2, g2], [1, g1]]) once('page' + i, G.edge < g + 4, () => { sound.paper(1); sound.glide(0.25 + 0.2 * (3 - i)); });
    once('keep', T > END - 1.2 && !xr, () => engine.snapshot((cv) => G.finale.keep(cv, post.uni.uFrame.value)));
    U.uDraw.value = Math.min(H.cut ? Math.min(1, T / 1.2) : 1, Math.max(0, 1 - (T - END) / CLOSE)); return T > END + CLOSE + 0.1;
  };
  // A click turns to the next page.
  H.skip = () => { H.rush = H.t < ROLL + OPEN - 1 ? ROLL + OPEN - 0.6 : END; if (H.t > ROLL + OPEN + 1) H.t = Math.max(H.t, END); };
  return H;
}
