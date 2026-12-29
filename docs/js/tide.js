// Going back. You may look back for as long as you like; walking there is another matter. What the river
// carries comes at you, the place you want pales in front of you, and in the end you are set down where you turned.
import { heading } from './land.js';
import { U } from './paint.js';
import { LINES, say } from './text.js';
import { angleDiff, clamp, damp, deg, lerp, rad, smooth } from './util.js';

export function createTide(G) {
  const { walk, air, captions, sound, engine, post } = G, me = walk.me, tide = walk.tide, T = { e: 0, fog: 0, n: 0, told: false, held: false, music: false };
  const mist = (v) => { U.uFog.value = Math.max(0.0005, U.uFog.value + v - T.fog); T.fog = v; };
  T.reset = () => { mist(0); Object.assign(T, { e: 0, n: tide.carried, told: false, held: false, music: false }); tide.on = false; air.flow.set(0, 0); air.strokes.set(0); air.song.set(0); };
  T.update = (dt) => {
    // For somebody who has fallen behind, the way back is longer, while you keep your eyes on them.
    const C = G.companion, K = G.child, after = (C.state === 'with' && !C.gone && C.looked && C.vit < 0.75 && C.s < me.s - 3) || (K.looked && K.dist > 6 && -K.k.z < me.s - 4), lake = G.journey.state === 'lake', to = lake ? 10 : after ? 44 : 17;
    tide.reach = damp(tide.reach, to, to > tide.reach ? 4 : 0.3, dt);
    const h = heading(me.s), face = smooth((Math.cos(rad(angleDiff(G.yaw, 180 + deg(h)))) + 0.25) / 0.9), want = tide.path ? 1 : tide.k * lerp(0.35, 1, face) * (tide.trying ? 1 : 0.55); T.e = damp(T.e, tide.on ? want : 0, tide.path ? 5 : 2.2, dt); if (T.e < 0.002) T.e = 0;
    const e = T.e, v = 15 * e * (0.7 + 0.3 * Math.sin(tide.ph)); air.flow.set(Math.sin(h) * v, -Math.cos(h) * v); air.strokes.way.set(Math.sin(h), 0, -Math.cos(h)); air.strokes.set(e * (G.calm ? 0.35 : 1)); air.song.set(smooth((e - 0.12) / 0.6)); if (tide.path && !G.calm && !engine.inXR()) post.uni.uRush.value = Math.max(post.uni.uRush.value, 0.42 * Math.sin(Math.PI * clamp(tide.t / tide.T))); mist(0.021 * e * e);
    if (e > 0.06 && !G.phoneUp) { sound.setMusic(lerp(1, 0.3, e)); T.music = true; } else if (T.music) { T.music = false; if (!G.phoneUp) sound.setMusic(1); }
    const last = G.farewell.on; if (last && tide.trying && tide.k > 0.12 && !T.held && !captions.busy) { T.held = true; captions.center(say(LINES.hold), 4.6, { key: 'lake' }); }
    if (tide.trying && tide.k > 0.3 && !T.told && !last && !captions.busy) { T.told = true; captions.center(say(LINES.against), 5, { key: 'tide' }); }
    if (tide.carried > T.n) { T.n = tide.carried; const L = LINES.carried; if (!last) captions.center(say(L[(J_n++) % L.length]), 5, { key: 'tide' }); T.told = true; G.gust = 1; engine.haptic(0.5, 260); sound.paper(1); }
  };
  let J_n = 0;
  return T;
}
