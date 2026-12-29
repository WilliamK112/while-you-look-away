// The one who walks beside you, under a red umbrella. They keep pace while you look at them. When
// you don't, their colour goes, then their step; and what falls far enough behind is rolled up.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { built } from './town.js';
import { figure, umbrella } from './people.js';
import { mid, half, groundAt } from './land.js';
import { LINES, TALK, TALK_GONE, say } from './text.js';
import { angleDiff, clamp, damp, deg, lerp, rad, smooth } from './util.js';

const HAIR = 11, HAND = v3(0.157, 1.176, -0.218);
export function createCompanion(G) {
  const { scene, walk, sound, captions, water, town, camera, engine } = G, root = new THREE.Group(), body = new THREE.Group();
  const uVit = { value: 1 }, uGold = { value: 0 }, uAge = { value: 0 }, uMove = { value: 0 }, uHere = { value: 1 };
  const extra = `
  if (vP > 10.5 && vP < 11.5) { col = mix(vC, vec3(0.95, 0.94, 0.92), uOld * (0.75 + 0.25 * q.a)); line = smoothstep(0.62, 0.8, nz(vUv * vec2(2.0, 0.6)).a) * 0.4; }
  if (vP > 7.5 && vP < 8.5) { vec2 fl = abs(fract(vUv * vec2(7.0, 5.0) + vec2(0.0, floor(vUv.x * 7.0) * 0.5)) - 0.5); col = mix(col, vec3(0.96, 0.93, 0.85), smoothstep(0.16, 0.1, length(fl)) * 0.75 * smoothstep(0.75, 0.2, vUv.y)); }
  if (uGold > 0.01) { float cr = abs(nz(vUv * vec2(0.9, 0.5) + 0.3).r - 0.5) + abs(nz(vUv * vec2(1.9, 1.1)).g - 0.5) * 0.3, sm = smoothstep(0.03, 0.012, cr) * uGold; col = mix(col, vec3(1.0, 0.8, 0.32), sm); glow += vec3(0.5, 0.32, 0.06) * sm; line *= 1.0 - sm; }
  own = max(wet(vW) * uHere, uVit); dens = clamp((0.98 - lum(col)) * 1.05, 0.0, 1.0) * 0.8;`;
  const more = {
    pop: 0, uniforms: { uVit, uGold, uHere, uOld: uAge, uMove }, fhead: 'uniform float uVit, uGold, uHere, uOld;', vhead: 'uniform float uMove;',
    vert: 'if (sway > 7.5 && sway < 8.5) { float h = max(0.0, 1.0 - p.y); p.z += h * h * (0.05 + 0.13 * uMove) + h * h * 0.05 * sin(uTime * 5.0 + p.x * 9.0) * uMove; p.x += h * h * 0.04 * sin(uTime * 3.1 + p.z * 8.0); }',
  };
  const mat = built(extra, more), B1 = new Build(), B2 = new Build(), B3 = new Build(); B1.fine = 2.4;
  figure(B1, { robe: '#2f6690', sash: '#c8402e', collar: '#f6efe0', arms: 'hold', hair: '#26232a', hairPart: HAIR }); umbrella(B2, '#d6301f', 0.72, 1.12); B3.use('#3a2b2b').ball(0, 0.035, -0.03, 0.055, { sz: 1.9, sy: 0.7 });
  const fig = new THREE.Mesh(B1.geo(), mat), top = new THREE.Mesh(B2.geo(), mat), feet = [0, 1].map(() => new THREE.Mesh(B3.geo(), mat));
  for (const m of [fig, top, ...feet]) { m.frustumCulled = false; m.name = 'companion'; } body.add(fig, top, ...feet); root.add(body); scene.add(root); root.visible = false;

  const C = { root, vit: 1, x: 1.6, z: -2.4, y: 0, s: 2.4, yaw: 0, v: 0, looked: false, look: 0, dwell: 0, state: 'off', gone: false, ph: 0, said: new Set(), lostAge: null, seams: 0, dist: 0, chest: v3(), over: v3(), told: {}, free: false, share: 0 };
  C.begin = (gone, free) => { Object.assign(C, { vit: gone ? 0 : 1, state: 'with', gone, free, look: 0, lostAge: null, seams: 0, told: {}, share: 0, late: false, abreast: 0, look0: 0 }); C.said.clear(); uGold.value = 0; C.goal = null; fig.visible = feet[0].visible = feet[1].visible = true;
    // Someone who has died: the colour never quite comes back, and the river shows no reflection.
    uHere.value = gone ? 0.62 : 1; root.traverse((o) => o.layers.set(gone ? 4 : 0)); C.x = walk.me.x + 1.7; C.z = walk.me.z - 4.2; C.y = 0; root.visible = true; };
  // What is left of somebody you lost sight of: a red umbrella on the snow.
  C.leave = (x, z) => { C.state = 'left'; fig.visible = feet[0].visible = feet[1].visible = false; root.visible = true; root.position.set(x, 0, z); root.rotation.set(0, 0.7, 0); body.rotation.x = 0; body.scale.z = 1; top.position.set(0, 0.36, 0); top.rotation.set(1.28, 0, 0.35); top.scale.setScalar(1.15); uVit.value = 1; uGold.value = 0; C.over.set(x, 1.6, z); C.chest.set(x, 0.4, z); C.dist = Math.hypot(x - walk.me.x, z - walk.me.z); };
  C.hide = () => { root.visible = false; C.state = 'off'; };
  const tell = (k, text, hold = 3.6) => { if (C.told[k]) return; C.told[k] = 1; captions.near(() => C.over, text, hold, { key: 'person', up: 3 }); };

  C.update = (dt, t, age) => {
    if (C.state === 'off' || C.state === 'left') return;
    const me = walk.me, dx = C.x - me.x, dz = C.z - me.z, dist = Math.hypot(dx, dz); C.dist = dist; C.s = -C.z;
    C.chest.set(C.x, C.y + 1.25, C.z); C.over.set(C.x, Math.min(C.y + 2.62 + 0.012 * dist, me.y + 1.62 + dist * 0.33), C.z); const a = G.gazeAngle(C.chest), wide = clamp(deg(Math.atan(0.75 / Math.max(dist, 1))), 5, 22);
    C.looked = a < wide && !G.phoneUp && dist < 90; C.dwell = C.looked ? C.dwell + dt : 0; if (C.looked) C.look += dt;
    const last = C.late || C.goal; uAge.value = last ? 1 : smooth((age - 1.5) / 1.2);
    if (C.state === 'with') {
      if (!C.gone) {
        const v0 = C.vit; C.vit = clamp(C.vit + (C.looked ? 0.42 : C.free || last ? 0 : -0.017) * dt);
        if (C.looked && v0 < 0.42 && C.dwell > 1.1 && (C.away || 0) > 7) { C.vit = Math.max(C.vit, 0.7); C.away = 0; C.seams++; uGold.value = Math.min(1, uGold.value + 0.5); sound.seam(C.chest); captions.near(() => C.over, say(LINES.back, G.vars), 3.6, { key: 'person', up: 3 }); G.onLook('person', C.chest, 1); }
        if (C.vit < 0.42) C.away = (C.away || 0) + dt; if (C.vit > 0.75) { C.away = 0; C.told.behind = 0; }
        if (C.vit < 0.34 && !last) tell('behind', say(LINES.behind, G.vars));
      }
      // Beside you and a little ahead while you care; further and further back when you don't.
      const near = C.gone ? 1 : smooth(C.vit * 1.5), h = rad(me.yawBody), rain = C.share, side = Math.min(lerp(1.6, 0.82, rain), engine.inXR() ? 9 : Math.tan(rad(camera.fov / 2)) * camera.aspect * 2.1), lead = lerp(-32, lerp(3.7, 1.15, rain), near), idle = me.speed < 0.4 ? 0.84 : 1, ab = C.abreast || 0;
      // At your right hand; at your left if there is a wall; and where the way is narrow, a step behind you.
      const at = (sd0, ld0, sd = lerp(sd0, Math.sign(sd0) * 1.2, ab), ld = lerp(ld0, 0.12, ab)) => [me.x + Math.cos(h) * sd + Math.sin(h) * ld, me.z + Math.sin(h) * sd - Math.cos(h) * ld], SLOT = [[side, lead * idle], [-side, lead * idle], [side, 0.5], [-side, 0.5], [0.25, -1.5]], fits = (p) => { const f = walk.fit(p[0], p[1], me.y, 0.55); return Math.hypot(f[0] - p[0], f[1] - p[1]) < 0.2 && Math.abs(walk.floorAt(p[0], p[1], me.y)[0] - me.y) < 0.95 && walk.clear(me.x, me.z, p[0], p[1], me.y); };
      if (near >= 0.6 && !C.goal) { C.slotT = (C.slotT || 0) - dt; if (C.slotT < 0) { C.slotT = 0.16; const now = C.slot || 0; if (fits(at(...SLOT[now]))) { C.calm = (C.calm || 0) + 0.16; if (now && C.calm > 1.1) { const better = SLOT.findIndex((q) => fits(at(...q))); if (better < now) { C.slot = better; C.calm = 0; } } } else { const i = SLOT.findIndex((q) => fits(at(...q))); C.slot = i < 0 ? 4 : i; C.calm = 0; } } } else C.slot = 0;
      let [gx, gz] = at(...SLOT[C.slot || 0]);
      if (C.goal) { gx = C.goal[0]; gz = C.goal[1]; } else if (near < 0.6) { const s = me.s + lead; gx = lerp(mid(s) + 1.2, gx, near); gz = lerp(-s, gz, near); }
      if (!C.goal) [gx, gz] = walk.guide(C, gx, gz);
      const ex = gx - C.x, ez = gz - C.z, d = Math.hypot(ex, ez), vmax = C.gone ? 8 : lerp(0.5, 7.2, smooth(C.vit * 1.25)), kv = C.goal || !C.way?.ok ? 0 : near * (d < 14 ? 1 : 0); let wx = me.vx * kv + ex * 1.3, wz = me.vz * kv + ez * 1.3; const w = Math.hypot(wx, wz), cut = d < 0.22 && me.speed < 0.3 ? 0 : Math.min(1, vmax / (w || 1));
      C.vx = damp(C.vx || 0, wx * cut, 5, dt); C.vz = damp(C.vz || 0, wz * cut, 5, dt); const x0 = C.x, z0 = C.z; if (C.goal) { C.x += C.vx * dt; C.z += C.vz * dt; } else walk.stepTo(C, C.x + C.vx * dt, C.z + C.vz * dt, 0.5); C.v = Math.hypot(C.x - x0, C.z - z0) / Math.max(dt, 0.001); if (C.v > 14) C.v = 0;
      // Caught behind something while you weren't looking? They have found another way round.
      if (!C.goal && !C.gone && near > 0.6 && dist > 11 && a > 65) { const p = walk.behind(4.5); C.x = p[0]; C.z = p[1]; C.y = p[2]; C.vx = C.vz = 0; }
      if (!C.goal) for (const q of G.child?.bodies?.() || []) { const ox = C.x - q.x, oz = C.z - q.z, o = Math.hypot(ox, oz); if (o < 0.8 && o > 0.001 && Math.abs(q.y - C.y) < 1) walk.stepTo(C, C.x + (ox / o) * (0.8 - o) * 0.4, C.z + (oz / o) * (0.8 - o) * 0.4, 0.5); }
      // Don't stand on your toes.
      const near2 = Math.hypot(C.x - me.x, C.z - me.z); if (near2 < 0.66) walk.stepTo(C, C.x + ((C.x - me.x) / (near2 || 1)) * (0.66 - near2), C.z + ((C.z - me.z) / (near2 || 1)) * (0.66 - near2), 0.4); if (!C.goal) walk.room(C, [me, ...(G.child?.bodies?.() || [])], 0.58, 0.4, dt);
      const yaw = C.v > 0.25 ? deg(Math.atan2(C.vx, -C.vz)) : C.goal || (C.looked && dist < 6) ? deg(Math.atan2(-dx, dz)) : me.yawBody; C.yaw += angleDiff(yaw, C.yaw) * (1 - Math.exp(-3.4 * dt));
      if (!C.gone && !C.free && !C.late && !C.goal && G.edge > -200 && C.s < G.edge + 7) { C.state = 'taken'; C.lostAge = G.years(); C.t0 = 0; sound.lost(C.chest); captions.center(say(LINES.taken, G.vars), 4.4); G.onLost(); }
      // What they say, if you give them a moment.
      const k = Math.min(3, Math.round(last ? 3 : age)), pool = C.gone ? TALK_GONE[k] : TALK[k]; if (C.dwell > 1.5 && dist < 9 && !captions.busy && !(C.late && G.farewell.on) && (C.next || 0) < t) { const i = pool.findIndex((_, j) => !C.said.has(k + ':' + j)); if (i >= 0) { C.said.add(k + ':' + i); C.next = t + 9; captions.near(() => C.over, say(pool[i], G.vars), 3.4, { kind: 'talk', key: 'person', up: 3 }); sound.call(C.chest); } }
    } else if (C.state === 'taken') { C.t0 += dt; C.vit = Math.max(0, C.vit - dt * 0.3); C.v = 0; if (C.t0 > 6) root.visible = false; }
    // On the ground, over the bridges with you, or on the water.
    const f = walk.floorAt(C.x, C.z, C.y); C.y = damp(C.y, f[0], 12, dt);
    const flat = C.state === 'taken' ? smooth(C.t0 / 3) : 0;
    root.position.set(C.x, C.y, C.z); root.rotation.set(0, rad(-C.yaw), 0); body.rotation.x = -flat * 1.5; body.scale.z = lerp(1, 0.05, flat);
    // The walk itself.
    const pace = clamp(C.v / 2.4, 0, 1.6); uMove.value = damp(uMove.value, pace, 5, dt); const p0 = C.ph; C.ph += C.v * dt * 3.5; const st = Math.sin(C.ph);
    fig.position.y = Math.abs(Math.cos(C.ph)) * 0.03 * pace - 0.02 * uAge.value; fig.rotation.set(-0.05 * pace - 0.12 * uAge.value, 0.05 * st * pace, 0.025 * st * pace);
    feet.forEach((m, i) => { const q = Math.sin(C.ph + i * Math.PI); m.position.set(i ? 0.085 : -0.085, Math.max(0, Math.cos(C.ph + i * Math.PI)) * 0.07 * pace, -q * 0.2 * pace); });
    if (Math.floor(p0 / Math.PI) !== Math.floor(C.ph / Math.PI) && C.v > 0.3 && f[0] < 0.03 && dist < 30 && !C.gone) water.ring(C.x, C.z, 0.55);
    const sh = C.share, you = C.lean = damp(C.lean ?? 1, (C.slot || 0) % 2 && C.slot < 4 ? -1 : 1, 2, dt); top.rotation.set(lerp(0.26, 0.03, sh) + 0.02 * Math.sin(t * 1.3), 0, lerp(-0.03, 0.28 * you, sh) + 0.02 * Math.sin(t * 1.1)); top.scale.setScalar(lerp(1, 1.45, sh)); top.position.set(0, lerp(0.88, 1.14, sh) + 0.015 * Math.abs(st) * pace, 0).applyEuler(top.rotation).add(HAND).applyEuler(fig.rotation).add(fig.position);
    // On the last evening those who are gone are here too, in full colour.
    if ((C.goal || C.late) && C.gone) { uVit.value = damp(uVit.value, C.look0 && C.looked ? 1 : uVit.value, 0.9, dt); if (C.looked) C.look0 = 1; uHere.value = damp(uHere.value, 1, 0.9, dt); root.traverse((o) => o.layers.set(0)); } else uVit.value = C.gone ? 0 : damp(uVit.value, clamp(C.vit * 1.25), 3, dt);
  };
  return C;
}
