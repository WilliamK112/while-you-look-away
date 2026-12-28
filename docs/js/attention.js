// Head-gaze attention: focus with hysteresis, confirm and grace, periphery,
// episodes, the hidden "look at the sky" rest, and the 10 Hz log for the ending map.
import * as THREE from 'three';
import { ATT } from './config.js';
import { clamp, deg, rad, angleDiff } from './util.js';

export function createAttention(G) {
  const st = {
    t: 0, focus: null, focusStart: 0, pending: null, pendingT: 0, graceT: 0,
    yaw: 0, pitch: 0, restT: 0, resting: false, logT: 0,
  };
  const e = new THREE.Vector3(), f = new THREE.Vector3(), p = new THREE.Vector3(), d = new THREE.Vector3();
  const startFns = [], endFns = [];

  function halfFov() {
    if (G.engine.inXR()) return ATT.halfFovXR;
    const c = G.camera;
    return deg(Math.atan(Math.tan(rad(c.fov / 2)) * c.aspect));
  }

  function startFocus(o) {
    st.focus = o;
    st.focusStart = st.t - st.pendingT;
    st.pending = null; st.pendingT = 0; st.graceT = 0;
    o.focused = true;
    o.dwell = st.t - st.focusStart;
    o.everFocused = true;
    o.onFocusStart && o.onFocusStart();
    startFns.forEach((fn) => fn(o));
  }

  function endFocus() {
    const o = st.focus;
    if (!o) return;
    const dur = Math.max(0, st.t - st.focusStart - st.graceT);
    const kind = dur < 0.15 ? 'scan' : dur < 1.5 ? 'glance' : dur < 3 ? 'look' : 'stare';
    st.focus = null; st.graceT = 0;
    o.focused = false;
    o.dwell = 0;
    o.onFocusEnd && o.onFocusEnd(dur, kind);
    endFns.forEach((fn) => fn(o, dur, kind));
  }

  // Gaze direction relative to the ring's own frame (the ring may be rotated to face you in XR).
  function sampleGaze() {
    G.camera.getWorldPosition(e);
    G.camera.getWorldDirection(f);
    st.yaw = angleDiff(deg(Math.atan2(f.x, -f.z)), G.world ? G.world.frameYaw : 0);
    st.pitch = deg(Math.asin(clamp(f.y, -1, 1)));
  }

  function angleTo(o) {
    o.focusWorld(p);
    d.subVectors(p, e);
    const len = d.length() || 1;
    return deg(Math.acos(clamp(f.dot(d) / len, -1, 1)));
  }

  function update(dt, objs, logging) {
    st.t += dt;
    sampleGaze();
    const hf = halfFov();
    let best = null, bestAng = 999;
    for (const o of objs) {
      if (!o.attendable) { o.gazeAngle = 180; o.inView = false; continue; }
      const ang = angleTo(o);
      o.gazeAngle = ang;
      o.inView = ang < hf;
      if (ang < bestAng) { bestAng = ang; best = o; }
    }

    const cur = st.focus;
    if (cur) {
      if (!cur.attendable) endFocus();
      else if (cur.gazeAngle > ATT.exit) { st.graceT += dt; if (st.graceT > ATT.grace) endFocus(); }
      else st.graceT = 0;
    }
    if (!st.focus) {
      const cand = best && bestAng < ATT.enter ? best : null;
      if (cand && cand === st.pending) { st.pendingT += dt; if (st.pendingT >= ATT.confirm) startFocus(cand); }
      else { st.pending = cand; st.pendingT = 0; }
    }
    if (st.focus) st.focus.dwell = st.t - st.focusStart;

    for (const o of objs) o.a = !o.attendable ? 0 : o === st.focus ? 1 : o.inView ? ATT.periph : 0;

    // Hidden rule: nothing in focus and head tilted up past 25 degrees for 3 seconds.
    if (!st.focus && st.pitch > ATT.restPitch) st.restT += dt; else st.restT = 0;
    st.resting = st.restT >= ATT.restTime;

    if (logging) {
      const key = st.focus ? st.focus.key : 'elsewhere';
      G.stats.time[key] = (G.stats.time[key] || 0) + dt;
      G.stats.total += dt;
      if (st.resting) G.stats.rest += dt;
      st.logT += dt;
      while (st.logT >= ATT.logEvery) {
        st.logT -= ATT.logEvery;
        G.log.push({ act: G.actKey, t: G.lifeTime, yaw: st.yaw, pitch: st.pitch, focus: key });
      }
    }
  }

  function clear() { if (st.focus) endFocus(); st.pending = null; st.pendingT = 0; st.restT = 0; st.resting = false; }

  return {
    st, update, clear, endFocus, sampleGaze,
    onStart: (fn) => startFns.push(fn),
    onEnd: (fn) => endFns.push(fn),
    get focus() { return st.focus; },
    get resting() { return st.resting; },
    get yaw() { return st.yaw; },
    get pitch() { return st.pitch; },
  };
}
