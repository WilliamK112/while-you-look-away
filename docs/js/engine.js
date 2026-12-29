// Renderer, camera rig, WebXR sessions, controllers, the passes of a frame and the frame loop.
import * as THREE from 'three';
import { rad, deg, clamp } from './util.js';
import { createPost } from './post.js';
import { createPace } from './pace.js';

// What is drawn when. WORLD is painted and mirrored in the river, SURFACE is painted but not
// mirrored, OVER goes on top of the finished picture: words, and the phone, which nobody painted.
export const LAYER = { world: 0, surface: 4, over: 3 };

// On a flat screen the field of view follows the window: about 82 degrees across, so a wide
// window doesn't shrink everything and a tall phone still sees a useful slice of the room.
const H_FOV = 82;

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  // How many pixels to paint: the screen's own, up to a limit, and fewer if the machine is slow.
  let quality = 1;
  const pixelRatio = () => Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5.2e6 / (window.innerWidth * window.innerHeight))) * quality;
  renderer.setPixelRatio(pixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.autoClear = false; renderer.setClearColor(0x000000, 0);
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  if (renderer.xr.setFoveation) renderer.xr.setFoveation(0.4);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 1500);
  camera.rotation.order = 'YXZ';
  camera.userData.fovMul = 1;
  camera.userData.shiftX = 0;    // slide the picture: +0.2 moves the scene left by a fifth of the window
  camera.userData.shiftY = 0;    // +0.2 moves it up
  function fitFov() {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight), a = w / h;
    const { fovMul, shiftX, shiftY, fovAbs } = camera.userData;
    camera.aspect = a;
    camera.fov = fovAbs || clamp(deg(2 * Math.atan(Math.tan(rad(H_FOV / 2)) / a)), 50, 78) * fovMul;
    if (Math.abs(shiftX) + Math.abs(shiftY) > 0.0005) camera.setViewOffset(w, h, shiftX * w, shiftY * h, w, h);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  const naturalFov = () => clamp(deg(2 * Math.atan((Math.tan(rad(H_FOV / 2)) * window.innerHeight) / window.innerWidth)), 50, 78);
  fitFov();
  camera.position.set(0, 1.6, 0);
  const rig = new THREE.Group();
  rig.name = 'rig';
  rig.add(camera);
  scene.add(rig);

  // ---- a frame: the mirror, the world, the paper, then whatever lies on top ----
  const post = createPost(renderer), over = new Set(), shots = [];
  let water = null, session = null;
  const fit = () => {
    const p = renderer.getPixelRatio(), w = Math.max(2, Math.round(window.innerWidth * p)), h = Math.max(2, Math.round(window.innerHeight * p));
    post.resize(w, h, quality < 0.7 ? 2 : 4); if (water) water.resize(w * 0.5, h * 0.5);
  };
  fit();
  function layerOf(obj, layer) { over.add(obj); obj.userData.layer = layer; obj.traverse((o) => o.layers.set(session ? 0 : layer)); return obj; }
  const relayer = () => over.forEach((o) => { if (o.parent) o.traverse((c) => c.layers.set(session ? 0 : o.userData.layer)); else over.delete(o); });
  function draw() {
    if (session) { renderer.clear(); renderer.render(scene, camera); return; }
    if (water) water.reflect(scene, camera);
    camera.layers.set(LAYER.world); camera.layers.enable(LAYER.surface);
    post.render(scene, camera); if (shots.length) shots.splice(0).forEach((fn) => fn(canvas));
    camera.layers.set(LAYER.over); renderer.clearDepth(); const { near, far } = camera, long = near > 1; if (long) { camera.near = 0.1; camera.far = 50; camera.updateProjectionMatrix(); } renderer.render(scene, camera); if (long) { camera.near = near; camera.far = far; camera.updateProjectionMatrix(); }
    camera.layers.enable(LAYER.world); camera.layers.enable(LAYER.surface);
  }

  const updaters = [];
  const selectHandlers = [];
  const startHandlers = [];
  const endHandlers = [];
  const visHandlers = [];
  const resetHandlers = [];
  let mode = null;
  let snapEnabled = false;
  const snapArmed = [true, true];

  // Controllers: only the select event matters here (phone put-down, final choice, UI).
  const controllers = [0, 1].map((i) => {
    const c = renderer.xr.getController(i);
    c.addEventListener('select', () => selectHandlers.forEach((fn) => fn({ source: 'xr', controller: c })));
    c.addEventListener('connected', (e) => { c.userData.inputSource = e.data; });
    c.addEventListener('disconnected', () => { c.userData.inputSource = null; });
    rig.add(c);
    return c;
  });

  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  function snapTurn(degrees) {
    rig.updateMatrixWorld(true);
    rig.localToWorld(tmpA.copy(camera.position));
    rig.rotation.y -= rad(degrees);
    rig.updateMatrixWorld(true);
    rig.localToWorld(tmpB.copy(camera.position));
    rig.position.x += tmpA.x - tmpB.x;
    rig.position.z += tmpA.z - tmpB.z;
  }

  // The left stick walks, the right one turns. With one hand, or none, hold the trigger to walk.
  let squeeze = 0;
  controllers.forEach((c) => { c.addEventListener('selectstart', () => { squeeze = performance.now(); }); c.addEventListener('selectend', () => { squeeze = 0; }); });
  function sticks() {
    const out = { x: 0, y: 0 }; if (!session || !snapEnabled) return out;
    let i = 0;
    for (const src of session.inputSources) {
      const gp = src.gamepad; if (!gp || gp.axes.length < 2) continue;
      const x = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0], y = gp.axes.length >= 4 ? gp.axes[3] : gp.axes[1], k = Math.min(i++, 1), dead = (v) => (Math.abs(v) < 0.18 ? 0 : v);
      if (src.handedness === 'right') { if (snapArmed[k] && Math.abs(x) > 0.7) { snapTurn(x > 0 ? 45 : -45); snapArmed[k] = false; } else if (Math.abs(x) < 0.3) snapArmed[k] = true; if (Math.abs(y) > Math.abs(x)) out.y -= dead(y); } else { out.x += dead(x); out.y -= dead(y); }
    }
    if (squeeze && performance.now() - squeeze > 350) out.y = 1;
    return out;
  }

  // Has anybody a stick to push? Bare hands, and eyes that choose, have none.
  const pads = () => !!session && [...session.inputSources].some((s) => !s.hand && s.gamepad?.axes.length >= 2);
  async function supports(m) {
    try { return !!(navigator.xr && (await navigator.xr.isSessionSupported(m))); } catch { return false; }
  }

  // Must be called synchronously from a click handler: requestSession needs the user gesture.
  function enterXR(m, overlayRoot) {
    if (!navigator.xr) return Promise.reject(new Error('WebXR not available'));
    const init = { requiredFeatures: ['local-floor'], optionalFeatures: ['hand-tracking', 'bounded-floor'] };
    if (m === 'immersive-ar' && overlayRoot) { init.optionalFeatures.push('dom-overlay'); init.domOverlay = { root: overlayRoot }; }
    return navigator.xr.requestSession(m, init).then(async (s) => {
      session = s;
      mode = m;
      relayer(); if (water) water.setMirror(false); if (queue || !warm) hurry();      // there, nothing is prepared on the side: show what there is
      s.addEventListener('end', onEnd);
      s.addEventListener('visibilitychange', () => visHandlers.forEach((fn) => fn(s.visibilityState)));
      await renderer.xr.setSession(s);
      const ref = renderer.xr.getReferenceSpace();
      if (ref && ref.addEventListener) ref.addEventListener('reset', () => resetHandlers.forEach((fn) => fn()));
      startHandlers.forEach((fn) => fn(m));
      return s;
    });
  }

  function onEnd() {
    const was = mode;
    session = null;
    mode = null;
    relayer(); if (water) water.setMirror(true);
    rig.rotation.set(0, 0, 0);
    camera.position.set(0, camera.userData.eye || 1.6, 0);
    endHandlers.forEach((fn) => fn(was));
  }

  function exitXR() { if (session) return session.end().catch(() => {}); return Promise.resolve(); }

  function haptic(intensity = 0.5, ms = 80) {
    if (!session) return;
    for (const src of session.inputSources) {
      const gp = src.gamepad;
      if (!gp) continue;
      const act = gp.hapticActuators && gp.hapticActuators[0];
      if (act && act.pulse) act.pulse(intensity, ms).catch?.(() => {});
      else if (gp.vibrationActuator && gp.vibrationActuator.playEffect) {
        gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: intensity, weakMagnitude: intensity }).catch(() => {});
      }
    }
  }

  const resizeFns = [];
  function resize() {
    if (renderer.xr.isPresenting) return;
    fitFov();
    renderer.setPixelRatio(pixelRatio());
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    fit();
    resizeFns.forEach((fn) => fn(window.innerWidth, window.innerHeight));
  }
  window.addEventListener('resize', resize); renderer.xr.addEventListener('sessionend', resize);      // the headset leaves its own lens in the camera

  // ---- everything is made ready beforehand ----
  // The first sight of a thing used to stop the picture for a moment, and the music with it: its program had to be built and
  // its shape handed over. Now the programs are built side by side while the opening is read, for what stands nearest first;
  // nothing is shown before its own is there; and each thing is drawn once where nobody sees it, four dots large, so that it
  // is at hand when you come round the bend.
  renderer.debug.checkShaderErrors = false;
  const nook = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), peep = new THREE.PerspectiveCamera(), bag = { list: [], traverse(fn) { this.list.forEach(fn); }, traverseVisible() {} }; peep.layers.enableAll();
  const paints = (o) => (o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material, top = (o) => o.layers.mask === 1 << LAYER.over, into = (target, fn) => { const old = renderer.getRenderTarget(), xr = renderer.xr.enabled; renderer.xr.enabled = false; renderer.setRenderTarget(target); fn(); renderer.setRenderTarget(old); renderer.xr.enabled = xr; };
  let warm = false, queue = null, asked = [], built = [], first = null, begin = null, since0 = 0;
  // How far up the river it stands.
  const c0 = new THREE.Vector3(), where = (o) => { const b = o.isInstancedMesh ? o : o.geometry; if (!b.boundingSphere) b.computeBoundingSphere(); return -c0.copy(b.boundingSphere.center).applyMatrix4(o.matrixWorld).z; };
  function list() {
    scene.updateMatrixWorld(true); const all = [], seen = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }, view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    scene.traverse((o) => { if (paints(o)) all.push({ o, s: where(o), now: seen(o) && (!o.frustumCulled || view.intersectsObject(o)) }); }); for (const q of all) q.o.material.visible = false;
    all.sort((p, q) => q.now - p.now || p.s - q.s); queue = all.map((q) => q.o); first = all.filter((q) => q.now).map((q) => q.o); since0 = performance.now(); ask(first.length);
  }
  function ask(n) {
    const a = queue.splice(0, n); for (const [target, l] of [[nook, a.filter((o) => !top(o))], [null, a.filter(top)]]) if (l.length) into(target, () => { bag.list = l; renderer.compile(bag, camera); });
    for (const o of a) asked.push([o, renderer.properties.get(o.material).currentProgram]);
  }
  function once(o) { if (top(o)) return; const { visible, frustumCulled } = o; o.visible = true; o.frustumCulled = false; into(nook, () => renderer.render(o, peep)); o.visible = visible; o.frustumCulled = frustumCulled; }
  // ms: how long it may take of this frame.
  function prepare(ms) {
    if (!queue) return; const end = performance.now() + ms; if (queue.length && asked.length < 24) ask(4);
    asked = asked.filter(([o, p]) => { if (p && !p.isReady()) return true; o.material.visible = true; built.push(o); return false; });
    while (built.length && performance.now() < end) once(built.shift()); if (!queue.length && !asked.length && !built.length) { queue = null; nook.dispose(); }
  }
  // No time left for any of this: show it all.
  function hurry() { if (!queue) list(); scene.traverse((o) => { if (paints(o)) o.material.visible = true; }); queue = null; asked = []; built = []; warm = true; begin?.(); }
  const prewarm = () => new Promise((r) => { begin = r; });

  // If the picture can't keep up, paint fewer pixels rather than fewer frames.
  let slow = 0, spent = 0, frames = 0;
  function watch(dt) {
    if (session || document.hidden || dt > 0.09) return;
    spent += dt; frames++;
    if (spent < 1.5) return;
    const fps = frames / spent; spent = frames = 0;
    slow = fps < 40 ? slow + 1 : 0;
    if (slow >= 2 && quality > 0.5) { quality *= 0.8; slow = 0; renderer.setPixelRatio(pixelRatio()); renderer.setSize(window.innerWidth, window.innerHeight, false); fit(); }
  }

  let last = performance.now(), idle = true;
  let manual = false; const pace = createPace();
  renderer.setAnimationLoop((time, frame) => {
    const now = time || performance.now();
    if (!session && !pace(now, idle ? 24 : 13)) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (manual) return;
    for (const fn of updaters) fn(dt, frame);
    if (!warm) { if (!queue) list(); prepare(24); if (first.every((o) => o.material.visible) || performance.now() - since0 > 9000) { warm = true; begin?.(); } return; }
    draw(); watch(dt); if (!session) prepare(idle ? 8 : 3);
  });
  // Debug only: run the world by hand at a fixed step (used to test the piece in a hidden tab).
  function step(dt, render = true) {
    manual = true; if (queue || !warm) hurry();
    for (const fn of updaters) fn(dt, null);
    if (render) draw();
  }

  return {
    THREE, renderer, scene, camera, rig, controllers, post, draw, layerOf,
    setWater: (w) => { water = w; fit(); },
    get quality() { return quality; },
    onUpdate: (fn) => updaters.push(fn),
    onSelect: (fn) => selectHandlers.push(fn),
    onSessionStart: (fn) => startHandlers.push(fn),
    onSessionEnd: (fn) => endHandlers.push(fn),
    onVisibility: (fn) => visHandlers.push(fn),
    onReset: (fn) => resetHandlers.push(fn),
    onResize: (fn) => resizeFns.push(fn),
    get preparing() { return queue ? queue.length + asked.length + built.length : warm ? 0 : -1; },
    refit: fit, sticks, pads, enterXR, exitXR, supports, haptic, snapTurn, fitFov, naturalFov, step, prewarm,
    setManual: (on) => { manual = on; },
    setIdle: (on) => { idle = on; },
    snapshot: (fn) => { if (!session) shots.push(fn); },
    setSnap: (on) => { snapEnabled = on; },
    inXR: () => !!session,
    isAR: () => mode === 'immersive-ar',
    mode: () => mode,
  };
}
