// Renderer, camera rig, WebXR sessions, controllers and the frame loop.
import * as THREE from 'three';
import { rad, deg, clamp } from './util.js';

// On a flat screen the field of view follows the window: about 82 degrees across, so a wide
// window doesn't shrink everything and a tall phone still sees a useful slice of the room.
const H_FOV = 82;

export function createEngine(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType('local-floor');
  if (renderer.xr.setFoveation) renderer.xr.setFoveation(0.4);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.03, 200);
  camera.rotation.order = 'YXZ';
  camera.userData.fovMul = 1;
  camera.userData.shiftX = 0;    // slide the picture: +0.2 moves the scene left by a fifth of the window
  camera.userData.shiftY = 0;    // +0.2 moves it up
  function fitFov() {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight), a = w / h;
    const { fovMul, shiftX, shiftY } = camera.userData;
    camera.aspect = a;
    camera.fov = clamp(deg(2 * Math.atan(Math.tan(rad(H_FOV / 2)) / a)), 50, 78) * fovMul;
    if (Math.abs(shiftX) + Math.abs(shiftY) > 0.0005) camera.setViewOffset(w, h, shiftX * w, shiftY * h, w, h);
    else if (camera.view) camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  fitFov();
  camera.position.set(0, 1.6, 0);
  const rig = new THREE.Group();
  rig.name = 'rig';
  rig.add(camera);
  scene.add(rig);

  const updaters = [];
  const selectHandlers = [];
  const startHandlers = [];
  const endHandlers = [];
  const visHandlers = [];
  const resetHandlers = [];
  let session = null;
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

  function pollSticks() {
    if (!session || !snapEnabled) return;
    let i = 0;
    for (const src of session.inputSources) {
      const gp = src.gamepad;
      if (!gp || gp.axes.length < 2) continue;
      const x = gp.axes.length >= 4 ? gp.axes[2] : gp.axes[0];
      const k = Math.min(i++, 1);
      if (snapArmed[k] && Math.abs(x) > 0.7) { snapTurn(x > 0 ? 45 : -45); snapArmed[k] = false; }
      else if (Math.abs(x) < 0.3) snapArmed[k] = true;
    }
  }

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
    rig.position.set(0, 0, 0);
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
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    resizeFns.forEach((fn) => fn(window.innerWidth, window.innerHeight));
  }
  window.addEventListener('resize', resize);

  // Shaders are compiled in the background while the landing page is being read, and nothing is
  // drawn until they are ready. Otherwise the first sight of each thing would freeze the picture.
  let warm = false;
  function prewarm() {
    const ready = renderer.compileAsync(scene, camera).catch(() => {});
    return Promise.race([ready, new Promise((r) => setTimeout(r, 5000))]).then(() => { warm = true; });
  }

  let last = performance.now();
  let manual = false;
  renderer.setAnimationLoop((time, frame) => {
    const now = time || performance.now();
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (manual) return;
    pollSticks();
    for (const fn of updaters) fn(dt, frame);
    if (warm) renderer.render(scene, camera);
  });
  // Debug only: run the world by hand at a fixed step (used to test the piece in a hidden tab).
  function step(dt, render = true) {
    manual = true;
    for (const fn of updaters) fn(dt, null);
    if (render) renderer.render(scene, camera);
  }

  return {
    THREE, renderer, scene, camera, rig, controllers,
    onUpdate: (fn) => updaters.push(fn),
    onSelect: (fn) => selectHandlers.push(fn),
    onSessionStart: (fn) => startHandlers.push(fn),
    onSessionEnd: (fn) => endHandlers.push(fn),
    onVisibility: (fn) => visHandlers.push(fn),
    onReset: (fn) => resetHandlers.push(fn),
    onResize: (fn) => resizeFns.push(fn),
    enterXR, exitXR, supports, haptic, snapTurn, fitFov, step, prewarm,
    setManual: (on) => { manual = on; },
    setSnap: (on) => { snapEnabled = on; },
    inXR: () => !!session,
    isAR: () => mode === 'immersive-ar',
    mode: () => mode,
  };
}
