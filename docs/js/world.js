// The space: sky, a floor with one growth ring for every year of the life, light that tells time,
// dust that hangs still wherever you look and drifts everywhere else, stars for whoever looks up,
// and the ring of objects (one group, so it can later shrink into the model on the table).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAYOUT, LIGHTS, RING } from './config.js';
import { clamp, damp, rad, deg, lerp, smooth } from './util.js';
import { glowTexture } from './aging.js';
import { Person } from './objects/person.js';
import { Dream } from './objects/dream.js';
import { Worry } from './objects/worry.js';
import { Phone } from './objects/phone.js';
import { Seed } from './objects/seed.js';
import { Candle } from './objects/candle.js';

// How many rings the floor has grown by each act. The quick version grows from 20 to 70 as it goes.
const AGES = { tutorial: 1, act1: 20, act2: 40, act3: 70 };

// One sky function shared by the dome and the floor, so the floor dissolves into exactly the sky
// behind it and there is no edge to the world.
const SKY_FN = `
uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 glowCol; uniform vec3 glowDir; uniform float glow; uniform float fogMix;
vec3 skyAt(vec3 d){
  float h = max(d.y, 0.0);
  vec3 col = mix(horizon, zenith, pow(smoothstep(0.0, 1.0, h), 0.6));
  col += horizon * 0.42 * exp(-h * 13.0);
  col += glowCol * glow * pow(max(dot(d, glowDir), 0.0), 8.0) * (1.0 - smoothstep(0.0, 0.6, h));
  return mix(col, horizon, fogMix);
}
float grain(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - 0.5; }
`;
const SKY_VS = 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const SKY_FS = `${SKY_FN}
varying vec3 vDir;
void main(){
  vec3 d = normalize(vDir);
  vec3 col = mix(skyAt(d), ground, smoothstep(0.06, 0.4, -d.y));
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += grain(gl_FragCoord.xy) / 200.0;
}`;

const FLOOR_FN = `${SKY_FN}
varying vec3 vWPos; uniform vec2 uCenter; uniform float uAge; uniform float uGrow; uniform float uRingA; uniform float uHaze;
`;
const FLOOR_FS = `#include <opaque_fragment>
  {
    vec2 fp = vWPos.xz - uCenter; float fr = length(fp), fa = atan(fp.y, fp.x);
    float wob = 1.0 + 0.011 * sin(fa * 3.0 + 1.3) + 0.006 * sin(fa * 7.0 + 4.0) + 0.003 * sin(fa * 17.0 + 0.6);
    float yr = pow(max(fr * wob - 0.28, 0.0) / 0.26, 1.4286);
    float yw = fwidth(yr), id = floor(yr + 0.5), sd = fract(sin(id * 127.1) * 43758.5453);
    float ln = (1.0 - smoothstep(0.0, max(yw * 1.5, 0.05 + 0.07 * sd), abs(yr - id))) * (1.0 - smoothstep(0.22, 0.6, yw));
    ln *= (0.35 + 0.65 * sd) * (mod(id, 10.0) < 0.5 ? 1.6 : 1.0) * step(0.5, id) * (1.0 - smoothstep(uAge - 0.6, uAge + 0.4, yr));
    float edge = exp(-pow((yr - uAge) * 0.8, 2.0)) * uGrow;
    gl_FragColor.rgb += vec3(0.95, 0.76, 0.5) * (ln * uRingA + edge * 0.5);
    vec3 toP = vWPos - cameraPosition; float fd = length(toP);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, skyAt(normalize(vec3(toP.x, 0.0001, toP.z))), 1.0 - exp(-uHaze * uHaze * fd * fd));
  }`;

// Khronos neutral tone mapping for dark colours, so three's fog (applied after tone mapping)
// matches the tone-mapped sky.
function toneDark(c) {
  const x = Math.min(c.r, c.g, c.b), off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c.r -= off; c.g -= off; c.b -= off;
  return c;
}

export function createWorld(G) {
  const scene = G.scene;
  const W = { frameYaw: 0, fogBoost: 1, fogTarget: 1, starTarget: 0, objs: {}, list: [], group: new THREE.Group(), lightBoost: 1, skyK: 1, ar: false, age: 20, scale2: 1 };
  scene.add(W.group);

  const skyU = {
    zenith: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, ground: { value: new THREE.Color('#06070d') },
    glowCol: { value: new THREE.Color('#ffb07a') }, glowDir: { value: new THREE.Vector3(0.5, 0.08, -0.8).normalize() }, glow: { value: 0.25 }, fogMix: { value: 0 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24), new THREE.ShaderMaterial({ uniforms: skyU, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.renderOrder = -10; sky.frustumCulled = false;
  scene.add(sky);

  scene.fog = new THREE.FogExp2('#0E1020', 0.05);
  const floorU = { uCenter: { value: new THREE.Vector2() }, uAge: { value: 20 }, uGrow: { value: 0 }, uRingA: { value: 0.1 }, uHaze: { value: 0.05 } };
  const floorMat = new THREE.MeshStandardMaterial({ color: '#2c2836', roughness: 0.96, metalness: 0, fog: false });
  floorMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, skyU, floorU);
    sh.vertexShader = 'varying vec3 vWPos;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = FLOOR_FN + '\n' + sh.fragmentShader
      .replace('#include <opaque_fragment>', FLOOR_FS)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb += grain(gl_FragCoord.xy) / 200.0;');
  };
  floorMat.customProgramCacheKey = () => 'wylw-floor';
  const floor = new THREE.Mesh(new THREE.CircleGeometry(58, 96), floorMat);
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const path = new THREE.Mesh(new THREE.RingGeometry(RING.r - 0.012, RING.r + 0.012, 160), new THREE.MeshBasicMaterial({ color: '#d8c7a8', transparent: true, opacity: 0, depthWrite: false }));
  path.rotation.x = -Math.PI / 2; path.position.y = 0.003;
  W.group.add(path);

  const hemi = new THREE.HemisphereLight('#ffffff', '#222222', 1);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.position.set(-2.5, 6, 1.5);
  scene.add(hemi, sun);
  // A soft light above the middle of the ring: every object faces you, so every object is lit
  // from the front and above. It belongs to the ring and shrinks with it into the model.
  const lamp = new THREE.PointLight('#fff1dc', 0, 9, 2);
  lamp.position.set(0, 2.75, 0);
  W.group.add(lamp);
  W.spot = new THREE.SpotLight('#fff1dc', 0, 7, 0.55, 0.85, 1.2);
  W.spot.position.set(0, 3.2, -0.6);
  scene.add(W.spot, W.spot.target);

  const pm = new THREE.PMREMGenerator(G.renderer);
  W.envMap = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  pm.dispose();
  scene.environment = W.envMap;
  scene.environmentIntensity = 0.2;

  const starGeo = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 650; i++) {
    const u = Math.random() * Math.PI * 2, v = 0.06 + Math.random() * 0.94, r = 48;
    const y = Math.pow(v, 0.8), rr = Math.sqrt(1 - y * y);
    sp.push(Math.cos(u) * rr * r, y * r, Math.sin(u) * rr * r);
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: '#fff6e8', size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  stars.frustumCulled = false;
  scene.add(stars);

  const motes = createMotes(G, W);
  scene.add(motes.points);

  const C = { person: Person, dream: Dream, worry: Worry, phone: Phone, seed: Seed, candle: Candle };
  for (const [k, Cls] of Object.entries(C)) { const o = new Cls(G); W.objs[k] = o; W.list.push(o); W.group.add(o.root); }
  W.objs.worry.setEnv(W.envMap);
  // The lantern's and the candle's light live here rather than inside those things, and are never
  // hidden, only dark: when the number of lights changes, every shader has to be compiled again.
  const carried = W.list.filter((o) => o.light);
  carried.forEach((o) => W.group.add(o.light));

  W.layout = (key, { fadeIn = true } = {}) => {
    const L = LAYOUT[key];
    for (const o of W.list) {
      if (L[o.key] === undefined) { o.hide(); continue; }
      if (o.key === 'candle') o.place(0, 0.7, G.opts.seated ? 0.6 : 0.9);
      else o.place(L[o.key], RING.r, G.ringY);
      if (!o.present) { o.show(); if (!fadeIn) o.appear = 1; else if (G.phase !== 'boot') G.sfx.appear(o.key); }
    }
  };

  // In a headset, turn the ring so the person is straight ahead of wherever you're facing.
  W.align = () => {
    const e = new THREE.Vector3(), f = new THREE.Vector3();
    G.camera.getWorldPosition(e); G.camera.getWorldDirection(f);
    W.frameYaw = deg(Math.atan2(f.x, -f.z));
    W.group.position.set(e.x, 0, e.z);
    W.group.rotation.y = -rad(W.frameYaw);
    floorU.uCenter.value.set(e.x, e.z);
  };
  W.unalign = () => { W.frameYaw = 0; W.group.position.set(0, 0, 0); W.group.rotation.set(0, 0, 0); floorU.uCenter.value.set(0, 0); };

  W.setAR = (on) => {
    W.ar = on;
    sky.visible = floor.visible = stars.visible = motes.points.visible = !on;
    scene.fog = on ? null : new THREE.FogExp2('#0E1020', 0.05);
  };

  const cA = new THREE.Color(), cB = new THREE.Color(), paper = new THREE.Color('#fff0e0');
  function sample(stops, u) {
    const x = clamp(u) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(x)), t = x - i;
    const a = stops[i], b = stops[i + 1];
    const col = (k) => cA.set(a[k]).lerp(cB.set(b[k]), t).clone();
    return { zenith: col('zenith'), horizon: col('horizon'), hemi: col('hemi'), hemiGround: col('hemiGround'), sun: col('sun'), hemiI: lerp(a.hemiI, b.hemiI, t), sunI: lerp(a.sunI, b.sunI, t) };
  }

  W.update = (dt) => {
    G.camera.getWorldPosition(sky.position);
    stars.position.copy(sky.position);
    const s = sample(LIGHTS[G.lightName] || LIGHTS.act1, G.lightU);
    const dim = clamp(clamp(G.links.dim) * 0.6 + (G.dreamFocus ? 0.12 : 0) + 0.34 * (G.links.phoneHeld || 0));
    const k = (1 - dim) * W.lightBoost;
    skyU.zenith.value.copy(s.zenith).multiplyScalar((0.6 + 0.4 * k) * W.skyK);
    skyU.horizon.value.copy(s.horizon).multiplyScalar((0.55 + 0.45 * k) * W.skyK);
    skyU.glow.value = 0.24 * k * s.sunI;
    hemi.color.copy(s.hemi); hemi.groundColor.copy(s.hemiGround); hemi.intensity = 0.8 * s.hemiI * k;
    sun.color.copy(s.sun); sun.intensity = 0.85 * s.sunI * k;
    // Lamps follow the size of the ring (by its square), so the model is lit like the room was.
    const S = W.group.scale.x;
    W.scale2 = S * S;
    lamp.color.copy(s.sun).lerp(paper, 0.6); lamp.intensity = 8.5 * clamp(s.hemiI / 1.15) * k * W.scale2; lamp.distance = 9 * S;
    scene.environmentIntensity = 0.18 * clamp(s.hemiI) * k;
    for (const o of carried) {
      if (o.root.visible) W.group.worldToLocal(o.lightAt.getWorldPosition(o.light.position));
      else o.light.intensity = 0;
    }
    W.fogBoost = damp(W.fogBoost, W.fogTarget, W.fogTarget > W.fogBoost ? 2.2 : 1.2, dt);
    const haze = 0.05 * (1 + dim * 1.5) * W.fogBoost;
    skyU.fogMix.value = clamp((W.fogBoost - 1) / 8);
    if (scene.fog) {
      toneDark(scene.fog.color.copy(skyU.horizon.value).multiplyScalar(1 + 0.42 * (1 - skyU.fogMix.value)));
      scene.fog.density = haze;
    }
    floorU.uHaze.value = haze;

    // One ring for every year: at each new age the rings sweep outward from your feet.
    const want = G.actKey === 'quick' ? 20 + 50 * clamp(G.lightU) : AGES[G.actKey] ?? 20;
    const before = W.age;
    W.age = damp(W.age, want, 1.1, dt);
    const growing = dt > 0 ? clamp(Math.abs(W.age - before) / dt / 5) : 0;
    floorU.uAge.value = W.age;
    floorU.uGrow.value = damp(floorU.uGrow.value, growing, growing > floorU.uGrow.value ? 8 : 1.2, dt);
    floorU.uRingA.value = (0.15 - 0.05 * clamp((W.age - 20) / 50)) * (0.3 + 0.7 * k);
    path.material.opacity = damp(path.material.opacity, G.phase === 'ending' ? 0.2 : 0, 1.5, dt);

    const night = clamp(1 - s.hemiI / 0.4);
    const starWant = Math.max(W.starTarget, G.attention && G.attention.resting ? 0.9 : 0, night * 0.6);
    stars.material.opacity = damp(stars.material.opacity, starWant, 0.8, dt);
    motes.update(dt, s, k, night);
  };

  W.floor = floor; W.sky = sky; W.hemi = hemi; W.sun = sun; W.path = path; W.stars = stars; W.motes = motes.points;
  return W;
}

// Dust in the air, and the whole idea of the piece in one glance: whatever is in the middle of
// your view hangs perfectly still, and everything else keeps drifting. Scrolling makes it race.
function createMotes(G, W) {
  const N = 300, R = 4.6, TOP = 3.1;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), base = [], ph = [], vel = [];
  for (let i = 0; i < N; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.95 + Math.pow(Math.random(), 0.7) * (R - 1);
    pos.set([Math.cos(a) * r, 0.1 + Math.random() * (TOP - 0.2), Math.sin(a) * r], i * 3);
    base.push(0.2 + 0.8 * Math.pow(Math.random(), 1.6)); ph.push(Math.random() * 6.28);
    const b = Math.random() * Math.PI * 2, v = 0.035 + Math.random() * 0.05;
    vel.push(Math.cos(b) * v, (Math.random() - 0.32) * 0.05, Math.sin(b) * v);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({
    map: glowTexture(), size: 0.026, vertexColors: true, transparent: true, opacity: 0, depthWrite: false,
    blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false, fog: false,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false; points.raycast = () => {};
  const e = new THREE.Vector3(), f = new THREE.Vector3(), nightCol = new THREE.Color('#ffc98a');
  const C0 = Math.cos(rad(25)), C1 = Math.cos(rad(8));
  let t = 0, rush = 1;

  function update(dt, s, k, night) {
    t += dt;
    G.camera.getWorldPosition(e); G.camera.getWorldDirection(f);
    const moving = G.phase === 'transition', ending = G.phase === 'ending';
    rush = damp(rush, moving ? 16 : 1, 2, dt);
    const M = G.M * rush * (G.opts.reduceMotion ? 0.3 : 1), lift = moving && !G.opts.reduceMotion ? 0.05 : 0;
    const cx = W.group.position.x, cz = W.group.position.z;
    for (let i = 0; i < N; i++) {
      const j = i * 3, dx = pos[j] - e.x, dy = pos[j + 1] - e.y, dz = pos[j + 2] - e.z;
      const c = (dx * f.x + dy * f.y + dz * f.z) / (Math.hypot(dx, dy, dz) || 1);
      const held = moving ? 0 : smooth((c - C0) / (C1 - C0));
      const go = (1 - held) * M * dt, sway = Math.sin(t * 0.55 + ph[i]);
      pos[j] += (vel[j] + sway * 0.018) * go;
      pos[j + 1] += (vel[j + 1] + lift + Math.cos(t * 0.4 + ph[i]) * 0.01) * go;
      pos[j + 2] += (vel[j + 2] + sway * 0.014) * go;
      if (!ending) {
        if (pos[j + 1] > TOP) pos[j + 1] = 0.08; else if (pos[j + 1] < 0.06) pos[j + 1] = TOP - 0.05;
        const rx = pos[j] - cx, rz = pos[j + 2] - cz, r = Math.hypot(rx, rz);
        if (r > R) { pos[j] = cx - rx * 0.96; pos[j + 2] = cz - rz * 0.96; }
        else if (r < 0.8) { pos[j] = cx + (rx / (r || 1)) * 0.82; pos[j + 2] = cz + (rz / (r || 1)) * 0.82; }
      }
      col[j] = col[j + 1] = col[j + 2] = base[i] * (0.55 + 0.75 * held);
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true;
    mat.color.copy(s.sun).lerp(s.hemi, 0.3).lerp(nightCol, night);
    mat.opacity = damp(mat.opacity, (ending ? 0.16 : 0.62) * (0.45 + 0.55 * k), 1.2, dt);
  }
  return { points, update };
}
