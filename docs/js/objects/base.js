// What every object shares: vitality, states with hysteresis,
// the damaged flag behind kintsugi, loss, ghosts, appearing, breathing, dust and pedestals.
import * as THREE from 'three';
import { RING } from '../config.js';
import { agingUniforms, agedMaterial, outlineOf, contactShadow } from '../aging.js';
import { plinthGeometry, stoneMaterial } from '../shapes.js';
import { clamp, lerp, damp, smooth, rad } from '../util.js';

export class Thing {
  constructor(G, key) {
    this.G = G; this.key = key;
    this.root = new THREE.Group(); this.root.name = key;
    this.stand = new THREE.Group();
    this.body = new THREE.Group();
    this.root.add(this.stand, this.body);
    this.root.visible = false;
    this.uniforms = agingUniforms();
    this.mats = []; this.outlines = [];
    this.v = 1; this.state = 'vivid';
    this.damaged = false; this.deep = false;
    this.lost = false; this.ghost = false; this.everLost = false;
    this.present = false; this.hidden = false;
    this.seams = []; this.seamable = false; this.usesVitality = true;
    this.a = 0; this.focused = false; this.dwell = 0; this.gazeAngle = 180; this.inView = false; this.everFocused = false;
    this.angle = 0; this.dist = RING.r; this.baseY = RING.y;
    this.focusOffset = 0; this.focusLocal = new THREE.Vector3(0, RING.y, 0);
    this.appear = 0; this.appearTarget = 0;
    this.whisperAt = -99; this.ghostStare = 0; this.floorV = 0; this.tutorialLock = false;
    this.t = Math.random() * 10;
    this.look = { sat: 1, fade: 0, alpha: 1, ghost: 0, outline: 0 };
    this.pedTop = null; this.dust = null;
  }

  get attendable() { return this.present && this.appear > 0.5 && !this.hidden; }
  get rho() { return this.damaged ? 0.6 : 1; }

  mat(Kind, params) { const m = agedMaterial(Kind, params, this.uniforms); this.mats.push(m); return m; }
  add(geo, mat, parent = this.body) { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; }
  outline(mesh, threshold) { const o = outlineOf(mesh, '#d6def2', threshold); this.outlines.push(o); return o; }

  // A slim stone plinth whose top sits `topOffset` below the object's focus height.
  pedestal(topOffset, shadow = 0.16) {
    this.pedTop = topOffset;
    this.ped = new THREE.Mesh(plinthGeometry(1), stoneMaterial());
    this.capShadow = contactShadow(shadow, 0.6);
    this.floorShadow = contactShadow(0.36, 0.5);
    this.floorShadow.position.y = 0.002;
    this.stand.add(this.ped, this.capShadow, this.floorShadow);
  }

  place(angle, dist = RING.r, y = this.G.ringY) {
    this.angle = angle; this.dist = dist; this.baseY = y;
    const a = rad(angle);
    this.root.position.set(Math.sin(a) * dist, 0, -Math.cos(a) * dist);
    this.root.rotation.set(0, -a, 0);
    this.body.position.y = y;
    this.focusLocal.set(0, y + this.focusOffset, 0);
    if (this.ped) {
      const top = Math.max(0.3, y - this.pedTop) + 0.0125;
      this.ped.geometry = plinthGeometry(top);
      this.capShadow.position.y = top + 0.001;
    }
    this.onPlace && this.onPlace();
  }

  focusWorld(target) {
    this.root.updateWorldMatrix(true, false);
    return this.root.localToWorld(target.copy(this.focusLocal));
  }

  show() { this.present = true; this.appearTarget = 1; this.root.visible = true; }
  hide() { this.appearTarget = 0; this.present = false; }

  // Generic rule: decay when not focused, restore when focused.
  vitality(dt, k, r) {
    if (this.lost || this.ghost || this.G.frozen) return;
    if (this.a >= 1) this.setV(this.v + r * this.rho * dt);
    else this.setV(this.v - k * this.G.M * (1 - this.a) * dt);
  }

  setV(nv) {
    if (this.lost) return;
    const old = this.v;
    nv = clamp(nv, Math.max(this.floorV, this.tutorialLock ? 0.32 : 0), 1);
    this.v = nv;
    if (!this.tutorialLock) {
      if (nv < 0.5) this.damaged = true;
      if (nv < 0.2 && this.damaged) this.deep = true;
      if (this.damaged && nv >= 0.9) {
        if (this.seamable && !this.ghost) this.G.kintsugi.add(this, this.deep ? 'deep' : 'fine');
        this.damaged = false; this.deep = false;
      }
      if (old >= 0.35 && nv < 0.35) this.G.whisper(this);
      if (nv <= 0) { this.loseIt(); return; }
    }
    this.updateState();
  }

  updateState() {
    if (this.lost) { this.state = 'lost'; return; }
    if (this.ghost) { this.state = 'ghost'; return; }
    const v = this.v, s = this.state, h = 0.02;
    let ns = s;
    if (s === 'vivid') { if (v < 0.75 - h) ns = v < 0.4 - h ? 'faint' : 'fading'; }
    else if (s === 'fading') { if (v > 0.75 + h) ns = 'vivid'; else if (v < 0.4 - h) ns = 'faint'; }
    else if (v > 0.4 + h) ns = v > 0.75 + h ? 'vivid' : 'fading';
    else ns = 'faint';
    if (ns !== s) { this.state = ns; this.onState && this.onState(ns, s); }
  }

  loseIt() {
    this.lost = true; this.everLost = true; this.v = 0; this.state = 'lost';
    this.G.stats.lost[this.key] = (this.G.stats.lost[this.key] || 0) + 1;
    this.G.sfx.lost(this.key);
    this.onLost && this.onLost();
  }

  makeGhost() {
    this.lost = false; this.ghost = true; this.v = 0.15; this.state = 'ghost'; this.ghostStare = 0;
    this.damaged = false; this.deep = false;
    this.onGhost && this.onGhost();
  }

  ghostUpdate(dt) {
    if (!this.ghost) return;
    this.ghostStare = this.focused ? this.ghostStare + dt : 0;
    if (this.ghostStare >= 5) this.revive();
  }

  revive() {
    this.ghost = false; this.v = 0.8; this.state = 'fading'; this.updateState();
    this.G.kintsugi.add(this, 'rebirth');
    this.G.captions.near(this, this.G.text('revived'), { hold: 4 });
    this.G.stats.revived[this.key] = true;
    this.onRevive && this.onRevive();
  }

  lookTargets() {
    const v = this.v;
    if (this.lost) return { sat: 0, fade: 0.65, alpha: 0.1, ghost: 0, outline: 0.42 };
    if (this.ghost) return { sat: 0.1, fade: 0, alpha: 0.28, ghost: 1, outline: 0.55 };
    return {
      sat: clamp(0.12 + 0.88 * smooth((v - 0.05) / 0.75)),
      fade: clamp((0.75 - v) / 0.75) * 0.55,
      alpha: v >= 0.4 ? 1 : v >= 0.2 ? lerp(0.55, 1, (v - 0.2) / 0.2) : lerp(0.36, 0.55, v / 0.2),
      ghost: 0, outline: 0,
    };
  }

  applyLook(dt) {
    this.t += dt;
    const tg = this.lookTargets(), L = this.look, k = 2.5;
    for (const key of ['sat', 'fade', 'alpha', 'ghost', 'outline']) L[key] = damp(L[key], tg[key], k, dt);
    this.appear = damp(this.appear, this.appearTarget, 1.6, dt);
    if (this.appearTarget === 0 && this.appear < 0.01) { this.appear = 0; this.root.visible = false; }
    const ap = smooth(this.appear);
    this.uniforms.uSat.value = L.sat;
    this.uniforms.uFade.value = L.fade;
    this.uniforms.uGhost.value = L.ghost;
    this.uniforms.uAlpha.value = L.alpha * ap * (this.endAlpha ?? 1);
    const shimmer = this.ghost ? 0.12 * Math.sin(this.t * 2.2) : 0;
    for (const o of this.outlines) o.material.opacity = (L.outline + shimmer) * ap;
    const breathe = this.lost ? 0 : (this.G.opts.reduceMotion ? 0.003 : 0.01) * Math.sin((this.t * Math.PI * 2) / 5);
    this.body.scale.setScalar((0.75 + 0.25 * ap) * (1 + breathe));
    this.stand.visible = ap > 0.02 && !this.noStand;
    if (this.ped) {
      const pa = 0.2 + 0.8 * ap;
      this.floorShadow.material.opacity = 0.5 * pa;
    }
    this.updateDust(dt);
  }

  // A few grey motes settle on things that have started to fade.
  enableDust(top, radius = 0.12) {
    const n = 14, pos = new Float32Array(n * 3);
    this.dustInfo = { top, radius, n, speed: [] };
    for (let i = 0; i < n; i++) { this.respawnMote(pos, i, true); this.dustInfo.speed.push(0.015 + Math.random() * 0.02); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#c9c0b2', size: 0.01, transparent: true, opacity: 0, depthWrite: false }));
    this.dust.raycast = () => {};
    this.body.add(this.dust);
  }
  respawnMote(pos, i, anywhere) {
    const { top, radius } = this.dustInfo, a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * radius;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = top + 0.12 + (anywhere ? -Math.random() * 0.3 : Math.random() * 0.05);
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  updateDust(dt) {
    if (!this.dust) return;
    const amt = this.lost || this.ghost || this.G.opts.reduceMotion ? 0 : clamp((0.75 - this.v) / 0.6);
    this.dust.material.opacity = damp(this.dust.material.opacity, amt * 0.55 * smooth(this.appear), 2, dt);
    if (this.dust.material.opacity < 0.01) return;
    const pos = this.dust.geometry.attributes.position.array, { top, n, speed } = this.dustInfo;
    for (let i = 0; i < n; i++) {
      pos[i * 3 + 1] -= speed[i] * dt;
      pos[i * 3] += Math.sin(this.t * 0.7 + i) * 0.002 * dt;
      if (pos[i * 3 + 1] < top - 0.22) this.respawnMote(pos, i, false);
    }
    this.dust.geometry.attributes.position.needsUpdate = true;
  }

  // Hooks overridden by each object.
  beginAct() {}
  settle() {}
  update(dt) { this.applyLook(dt); }
  applyAnswers() {}
}
