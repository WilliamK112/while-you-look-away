// Time, as a painter would show it. A handscroll is only ever open at one place: what you have
// passed is rolled up behind you. Here the roll is as big as a hill, and it follows.
import * as THREE from 'three';
import { painter, U } from './paint.js';
import { Build, v3 } from './shape.js';
import { mid } from './land.js';
import { clamp, lerp } from './util.js';

export function createRoll() {
  const L = 92, turn = { value: 0 }, long = { value: 1 }, off = { value: 0 }, root = new THREE.Group(), g = new THREE.CylinderGeometry(1, 1, L, 96, 40, true).rotateZ(Math.PI / 2);
  const paper = painter({
    pop: 0, keep: true, uniforms: { uTurn: turn, uLong: long, uFar_: off }, vhead: 'varying float vX; uniform float uLong;', fhead: 'varying float vX; uniform float uTurn, uLong, uFar_;', vert: 'vX = position.x * uLong;',
    frag: `
    float t = vUv.x * 40.0 + uTurn, e = ${(L / 2).toFixed(1)} * uLong - abs(vX), up = clamp(N.y, -1.0, 1.0); vec4 f = nz(vec2(vX * 0.07, t * 0.09)), h = nz(vec2(vX * 0.006, t * 0.011));
    // the painting you walked through, wound on: hills in ink wash, one above another, and mist between
    float ground = 0.0, edge = 0.0; for (int i = 0; i < 3; i++) { float fi = float(i), rows = 13.33, y = fract(t / rows + fi * 0.333 + 0.1), rn = floor(t / rows + fi * 0.333 + 0.1); vec4 r = nz(vec2(vX * (0.011 + 0.004 * fi) + rn * 0.37 + fi * 0.19, 0.17 + fi * 0.23)), r2 = nz(vec2(vX * 0.05 + rn * 0.7, 0.4 + fi * 0.2)); float top = 0.12 + 0.5 * pow(r.r, 1.6) + 0.07 * r2.g; float inside = smoothstep(top + 0.008, top - 0.008, y); ground = max(ground, inside * smoothstep(-0.05, top, y) * 0.62); edge = max(edge, smoothstep(0.014, 0.0, abs(y - top)) * 0.55); }
    vec3 sheet = mix(vec3(0.957, 0.92, 0.845), vec3(0.93, 0.87, 0.75), 0.6 * f.r); sheet = mix(sheet, mix(vec3(0.3, 0.42, 0.5), vec3(0.55, 0.33, 0.3), h.g), ground * mix(0.62, 0.86, uFar_));
    float silk = smoothstep(5.4, 5.2, e), rim = smoothstep(0.5, 0.35, abs(e - 5.4)); vec2 q = vec2(vX, t) * 0.62; vec2 qf = fract(q) - 0.5; float pat = smoothstep(0.09, 0.03, abs(length(qf) - 0.3)) + smoothstep(0.1, 0.04, abs(abs(qf.x) + abs(qf.y) - 0.13));
    sheet = mix(sheet, mix(vec3(0.13, 0.33, 0.36), vec3(0.86, 0.7, 0.36), clamp(pat, 0.0, 1.0) * 0.8), silk); sheet = mix(sheet, vec3(0.78, 0.2, 0.13), rim);
    float bend = mix(0.3, 1.0, smoothstep(-1.0, 0.3, up)) + 0.09 * exp(-pow((up - 0.42) * 4.5, 2.0)) - 0.3 * smoothstep(0.62, 1.0, up);
    col = sheet * bend * mix(vec3(1.0), vec3(0.56, 0.62, 0.86), uNight * 0.75) * (0.96 + 0.08 * f.b); lit = 0.0; own = 1.0; line = max(edge * (1.0 - silk) * 0.8, smoothstep(0.06, 0.0, abs(e - 5.9)) * 0.7); air = min(air, 0.14);`,
  });
  const body = new THREE.Mesh(g, paper); body.frustumCulled = false; root.add(body);
  // The wooden roller, its knobs, and the spiral you can see from the side.
  const B = new Build().use('#5b3a28'); for (const s of [-1, 1]) B.at((s * L) / 2, 0, 0, 0, () => { B.tube(v3(-s * 0.4, 0, 0), v3(s * 3.2, 0, 0), 0.2, 0.2, 20).use('#c9a24b').tube(v3(s * 3.2, 0, 0), v3(s * 3.6, 0, 0), 0.3, 0.3, 20).use('#efe7d3').tube(v3(s * 3.6, 0, 0), v3(s * 5.6, 0, 0), 0.27, 0.36, 20).tube(v3(s * 5.6, 0, 0), v3(s * 5.61, 0, 0), 0.36, 0.0, 20).use('#5b3a28'); });
  const rod = new THREE.Mesh(B.geo(), painter({ pop: 0, keep: true, side: THREE.DoubleSide, uniforms: { uLong: long }, vhead: 'uniform float uLong;', vert: `p.x += sign(p.x) * ${(L / 2).toFixed(1)} * (uLong - 1.0);` })), caps = []; rod.frustumCulled = false; root.add(rod);
  const cap = painter({ pop: 0, keep: true, side: THREE.DoubleSide, frag: 'vec2 q = vUv - 0.5; float r = length(q) * 2.0, an = atan(q.y, q.x) / 6.2831; float l = abs(fract(r * 15.0 + an) - 0.5); if (r > 1.0) discard; col = vec3(0.93, 0.87, 0.75) * (0.75 + 0.25 * r) * mix(vec3(1.0), vec3(0.56, 0.62, 0.86), uNight * 0.75); lit = 0.0; line = smoothstep(0.3, 0.46, l) * 0.75; own = 1.0;' });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 64).rotateY((s * Math.PI) / 2), cap); m.position.x = (s * L) / 2; m.frustumCulled = false; root.add(m); caps.push([m, s]); }
  root.name = 'roll'; root.visible = false;
  let s = -9999, last = -9999;
  // The longer the life, the thicker the roll.
  const radius = (x) => lerp(3.9, 7.2, clamp((x + 40) / 470));
  return {
    root, radius, get s() { return s; },
    // x: up to where the scroll is rolled up. home: once it runs home, where its middle is (x, s, y), how far it is turned (ry), how thick it is (R), how many times its
    // own size (big), how much longer than that (long), and how far it has come (way).
    set(x, home = null) {
      s = x; U.uRoll.value = x; root.visible = home ? home.on : x > -300; const R = home ? home.R : radius(x), big = home ? home.big : 1, way = home ? home.way : x; long.value = home ? home.long : 1; off.value = home ? home.off : 0;
      if (last > -300 || home) turn.value += (way - last) * (40 / (Math.PI * 2 * R)); last = way;
      if (home) root.position.set(home.x, home.y, -home.s); else root.position.set(mid(x), R - 0.15, -x); root.rotation.y = home ? home.ry : 0;
      body.scale.set(big * long.value, R, R); rod.scale.set(big, R, R); for (const [m, k] of caps) { m.scale.set(1, R, R); m.position.x = (k * L * big * long.value) / 2; } rod.rotation.x = -turn.value * 0.1;
    },
  };
}
