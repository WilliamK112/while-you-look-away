// Turning in place on desktop and phone: drag, keys, or the gyroscope. Off while in XR.
import * as THREE from 'three';
import { clamp, rad, deg, damp, angleDiff } from './util.js';

export function createLook(camera, canvas) {
  let yaw = 0, pitch = 0;            // degrees; yaw is clockwise from the start direction
  let enabled = true;
  let drag = null;
  const keys = new Set();
  const clickFns = [];
  let gyroOn = false, gyroZero = null, gyroYaw = 0, gyroPitch = 0, gyroOffset = 0;
  let script = null;                 // scripted glide: { yaw, pitch, rate }

  const sens = () => 0.22 * (camera.fov / 70);
  const typing = () => { const t = document.activeElement; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); };

  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled) return;
    canvas.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.x = e.clientX; drag.y = e.clientY;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    if (script) return;
    if (gyroOn) gyroOffset -= dx * sens();
    else { yaw -= dx * sens(); pitch = clamp(pitch + dy * sens(), -80, 80); }
  });
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const wasClick = drag.moved < 6;
    drag = null;
    if (wasClick && enabled) clickFns.forEach((fn) => fn({ x: e.clientX, y: e.clientY }));
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) drag = null; });

  window.addEventListener('keydown', (e) => {
    if (typing()) return;
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's'].includes(k)) { keys.add(k); e.preventDefault(); }
    if (k === ' ' && enabled && !e.repeat) { e.preventDefault(); clickFns.forEach((fn) => fn({ center: true })); }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  // Device orientation -> yaw/pitch (same maths as three's old DeviceOrientationControls).
  const euler = new THREE.Euler(), q = new THREE.Quaternion(), q0 = new THREE.Quaternion();
  const q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
  const zee = new THREE.Vector3(0, 0, 1), f = new THREE.Vector3();
  function onOrient(e) {
    if (e.alpha == null) return;
    const orient = rad((screen.orientation && screen.orientation.angle) || window.orientation || 0);
    euler.set(rad(e.beta), rad(e.alpha), -rad(e.gamma), 'YXZ');
    q.setFromEuler(euler).multiply(q1).multiply(q0.setFromAxisAngle(zee, -orient));
    f.set(0, 0, -1).applyQuaternion(q);
    const y = deg(Math.atan2(f.x, -f.z));
    if (gyroZero === null) { gyroZero = y; gyroOffset = yaw; }
    gyroYaw = angleDiff(y, gyroZero);
    gyroPitch = clamp(deg(Math.asin(clamp(f.y, -1, 1))), -85, 85);
    gyroOn = true;
  }
  async function enableGyro() {
    if (!('DeviceOrientationEvent' in window) || !matchMedia('(pointer: coarse)').matches) return false;
    try {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const r = await DeviceOrientationEvent.requestPermission();
        if (r !== 'granted') return false;
      }
      window.addEventListener('deviceorientation', onOrient);
      return true;
    } catch { return false; }
  }

  function update(dt) {
    if (!enabled) return;
    if (script) {
      yaw = damp(yaw, script.yaw, script.rate, dt);
      pitch = damp(pitch, script.pitch, script.rate, dt);
    } else if (gyroOn) {
      yaw = gyroYaw + gyroOffset;
      pitch = gyroPitch;
    } else {
      const h = (keys.has('arrowright') || keys.has('d') ? 1 : 0) - (keys.has('arrowleft') || keys.has('a') ? 1 : 0);
      const v = (keys.has('arrowup') || keys.has('w') ? 1 : 0) - (keys.has('arrowdown') || keys.has('s') ? 1 : 0);
      yaw += h * 90 * dt;
      pitch = clamp(pitch + v * 60 * dt, -80, 80);
    }
    camera.rotation.set(rad(pitch), rad(-yaw), 0, 'YXZ');
  }

  return {
    update, enableGyro,
    onClick: (fn) => clickFns.push(fn),
    setEnabled: (on) => { enabled = on; drag = null; keys.clear(); },
    glideTo: (y, p, rate = 1.2) => { script = { yaw: yaw + angleDiff(y, yaw), pitch: p, rate }; },
    release: () => { if (gyroOn) gyroOffset = yaw - gyroYaw; script = null; },
    reset: (y = 0, p = 0) => { yaw = y; pitch = p; gyroZero = null; gyroOffset = 0; script = null; },
    get yaw() { return yaw; }, get pitch() { return pitch; },
    get gyro() { return gyroOn; },
  };
}
