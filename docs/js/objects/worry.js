// 6.3 The worry: a blob of ink with an oil-slick sheen. A glance settles it; staring feeds it;
// ignoring it for 20 seconds makes it follow you.
import * as THREE from 'three';
import { Thing } from './base.js';
import { textCard, glowSprite } from '../aging.js';
import { limb } from '../shapes.js';
import { clamp, damp, smooth, angleDiff, wrap360, fitFont, wrapText, FONTS } from '../util.js';

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
uniform float uTime; uniform float uAmp; uniform float uChurn;
vec3 inkDisp(vec3 p){
  float n=snoise(p*2.1+vec3(0.0,uTime*0.35,uTime*0.21));
  float n2=snoise(p*4.7-vec3(uTime*0.6))*uChurn;
  return p*(1.0+uAmp*(n+0.45*n2));
}`;

const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

// The oil-slick edge: dark in the middle, a thin shifting rainbow at the silhouette, so the ink
// still reads against a night sky without ever looking lit from inside.
const RIM = `#include <emissivemap_fragment>
  float inkF = pow(1.0 - clamp(abs(dot(normalize(vViewPosition), normal)), 0.0, 1.0), 2.3);
  vec3 inkSheen = 0.5 + 0.5 * cos(6.2831 * (inkF * 1.35 + uInkT * 0.045 + vec3(0.0, 0.33, 0.67)));
  totalEmissiveRadiance += mix(vec3(0.40, 0.28, 0.72), inkSheen, 0.62) * inkF * uRim;`;
function rimPatch(sh, u) {
  sh.uniforms.uInkT = u.uTime; sh.uniforms.uRim = u.uRim;
  sh.fragmentShader = 'uniform float uInkT;\nuniform float uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', RIM);
}

export class Worry extends Thing {
  constructor(G) {
    super(G, 'worry');
    this.usesVitality = false;
    this.text = "Something I can't stop thinking about";
    this.s = 0.8; this.home = 72; this.lastFaced = 0; this.lastWasGlance = false; this.clearT = 0;
    this.rum = 0; this.copiesShown = 0; this.safe = false; this.avoiding = false; this.tendrilT = 0;
    this.u = { uTime: { value: 0 }, uAmp: { value: 0.1 }, uChurn: { value: 0 }, uRim: { value: 0.6 } };
    this.mat0 = new THREE.MeshPhysicalMaterial({
      color: '#0d0a16', roughness: 0.24, metalness: 0, iridescence: 1, iridescenceIOR: 1.7,
      iridescenceThicknessRange: [140, 520], clearcoat: 1, clearcoatRoughness: 0.12, envMapIntensity: 0.75, transparent: true,
    });
    this.mat0.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.u);
      rimPatch(sh, this.u);
      sh.vertexShader = NOISE + '\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', `vec3 wP0=inkDisp(position); vec3 wN=normalize(position);
          vec3 wT=normalize(abs(wN.y)>0.99?cross(wN,vec3(1.0,0.0,0.0)):cross(wN,vec3(0.0,1.0,0.0))); vec3 wB=cross(wN,wT);
          vec3 objectNormal=normalize(cross(inkDisp(position+wT*0.01)-wP0,inkDisp(position+wB*0.01)-wP0));`)
        .replace('#include <begin_vertex>', 'vec3 transformed = wP0;');
    };
    this.mat0.customProgramCacheKey = () => 'worry-ink';
    this.blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 16), this.mat0);
    this.body.add(this.blob);
    this.halo = glowSprite('#7a5cc4', 1, 0);
    this.body.add(this.halo);

    const draw = (ctx, w, h, text) => {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const px = fitFont(ctx, text, `italic {px}px ${FONTS.serif}`, 52, 28, w - 40);
      const lines = wrapText(ctx, text, w - 40).slice(0, 2);
      ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 10;
      ctx.fillStyle = '#e6dcff';
      lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.15));
    };
    this.inner = textCard(0.42, 0.13, 1200, draw, { depthTest: false });
    this.inner.mesh.renderOrder = 20;
    this.body.add(this.inner.mesh);
    this.copyMats = [];
    this.copies = new THREE.Group();
    this.body.add(this.copies);
    for (let i = 0; i < 9; i++) {
      const m = new THREE.SpriteMaterial({ map: this.inner.ct.tex, transparent: true, opacity: 0, depthWrite: false, color: '#cbbdf0' });
      const sp = new THREE.Sprite(m);
      sp.scale.set(0.36, 0.11, 1);
      sp.userData = { r: 0.32 + i * 0.045, tilt: (i % 3 - 1) * 0.5 + i * 0.13, speed: 0.35 + (i % 4) * 0.12, ph: i * 2.1 };
      this.copies.add(sp); this.copyMats.push(m);
    }
    this.tendrilU = { uTime: this.u.uTime, uRim: { value: 0.9 } };
    this.tendrilMat = new THREE.MeshPhysicalMaterial({ color: '#120f1a', roughness: 0.25, iridescence: 0.8, iridescenceIOR: 1.6, envMapIntensity: 1.2, transparent: true, opacity: 0 });
    this.tendrilMat.onBeforeCompile = (sh) => rimPatch(sh, this.tendrilU);
    this.tendrilMat.customProgramCacheKey = () => 'worry-tendril';
    this.tendril = new THREE.Mesh(new THREE.BufferGeometry(), this.tendrilMat);
    this.tendril.raycast = () => {};
    this.tendrilAt = 0;
    this.inner.draw(this.text);
  }

  get attendable() { return this.present && this.appear > 0.5 && !this.hidden; }

  applyAnswers(a) { this.text = a.worry; this.safe = !!a.crisis; this.inner.draw(this.text); }

  setEnv(env) { this.mat0.envMap = env; this.tendrilMat.envMap = env; }

  beginAct(P) {
    this.P = P.worry;
    if (!this.P) return;
    if (this.P.start != null && !this.begun) this.s = this.P.start;
    this.begun = true;
    this.lastFaced = this.G.lifeTime; this.lastWasGlance = false; this.avoiding = false;
    this.home = this.angle;
  }

  settle() { this.s = clamp(this.s * 0.8, 0.3, 2); this.dist = 1.6; }

  onFocusEnd(dur, kind) {
    const G = this.G;
    this.lastFaced = G.lifeTime; this.lastWasGlance = kind === 'glance';
    if (kind === 'glance') {
      this.s = clamp(this.s - 0.15, 0.3, 2);
      this.clearT = 2; G.stats.worryAcks++;
      G.sfx.sigh('worry');
    }
  }

  update(dt) {
    const G = this.G;
    if (this.present && this.P && G.phase === 'act') {
      const ruminating = this.focused && this.dwell > 1.5;
      if (ruminating) { this.s += 0.25 * dt; G.stats.worryStare += dt; }
      if (!this.focused) {
        const since = G.lifeTime - this.lastFaced;
        const wasAvoiding = this.avoiding;
        this.avoiding = since > 20;
        if (this.avoiding) {
          this.s += 0.02 * G.M * dt; G.stats.worryAvoid += dt;
          if (!wasAvoiding) G.whisper(this, true);
          if (!this.safe) this.follow(dt);
        } else if (this.lastWasGlance) this.s -= 0.01 * G.M * dt;
        else this.returnHome(dt);
      }
      if (G.attention.resting) this.s -= 0.03 * dt;
      this.s = clamp(this.s, 0.3, this.safe ? 1.0 : 2.0);
      G.stats.worryMax = Math.max(G.stats.worryMax, this.s);
      this.rum = damp(this.rum, ruminating ? 1 : 0, ruminating ? 1.2 : 0.5, dt);
      if (ruminating) this.copiesShown = Math.min(9, this.copiesShown + dt / 0.6);
      else this.copiesShown = Math.max(0, this.copiesShown - dt * 0.8);
    }
    this.animate(dt);
    this.updateTendril(dt);
    super.update(dt);
  }

  // Avoided: drift closer, and toward the edge of your view (about 45 degrees off your gaze).
  follow(dt) {
    const G = this.G;
    let dist = Math.max(0.8, this.dist - 0.04 * G.M * dt);
    const gaze = G.attention.yaw, off = angleDiff(this.angle, gaze);
    const target = gaze + Math.sign(off || 1) * 45;
    let step = clamp(angleDiff(target, this.angle), -3 * dt, 3 * dt);
    const next = wrap360(this.angle + step);
    for (const o of G.world.list) {
      if (o === this || !o.present || o.key === 'candle') continue;
      if (Math.abs(angleDiff(next, o.angle)) < 30) { step = 0; break; }
    }
    this.place(wrap360(this.angle + step), dist, this.baseY);
  }

  returnHome(dt) {
    const step = clamp(angleDiff(this.home, this.angle), -2 * dt, 2 * dt);
    this.place(wrap360(this.angle + step), Math.min(1.6, this.dist + 0.02 * dt), this.baseY);
  }

  animate(dt) {
    const G = this.G, s = this.s, calm = G.opts.reduceMotion ? 0.4 : 1;
    this.u.uTime.value += dt * (0.35 + 0.45 * s + this.rum * 1.2) * calm;
    this.u.uAmp.value = damp(this.u.uAmp.value, (0.05 + 0.2 * clamp((s - 0.3) / 1.7) + this.rum * 0.08) * calm, 2, dt);
    this.u.uChurn.value = damp(this.u.uChurn.value, clamp((s - 0.9) / 1.1) + this.rum, 2, dt);
    this.blob.scale.setScalar(damp(this.blob.scale.x, s, 3, dt));
    const ap = smooth(this.appear), grow = clamp((s - 0.3) / 1.7);
    this.mat0.opacity = ap;
    this.u.uRim.value = (0.55 + 0.5 * grow + 0.45 * this.rum) * (0.35 + 0.65 * G.glow);
    this.halo.scale.setScalar(this.blob.scale.x * 0.62 + 0.2);
    this.halo.material.opacity = ap * (0.08 + 0.12 * grow + 0.12 * this.rum) * G.glow;
    this.clearT = Math.max(0, this.clearT - dt);
    const camQ = G.camera.getWorldQuaternion(_q1), parentQ = this.body.getWorldQuaternion(_q2);
    this.inner.mesh.quaternion.copy(parentQ.invert().multiply(camQ));
    this.inner.mesh.material.opacity = ap * (this.clearT > 0 ? 0.95 : 0.2 + 0.15 * this.rum);
    this.inner.mesh.scale.setScalar(0.55 + 0.35 * s);
    this.copiesShown = this.safe ? 0 : this.copiesShown;
    this.copies.children.forEach((sp, i) => {
      const d = sp.userData, a = this.u.uTime.value * d.speed + d.ph, r = d.r * (0.6 + 0.5 * s);
      sp.position.set(Math.cos(a) * r, Math.sin(a * 0.7 + d.tilt) * r * 0.35, Math.sin(a) * r);
      this.copyMats[i].opacity = ap * clamp(this.copiesShown - i) * 0.7;
    });
    G.audio.loop('worry', { gain: (G.phase === 'act' ? 1 : 0) * ap * (0.12 + 0.45 * grow), beat: this.rum });
  }

  // Above 1.3 the ink reaches the person's frame (person decays 1.5x).
  updateTendril(dt) {
    const G = this.G, person = G.world.objs.person;
    const want = this.present && G.phase !== 'ending' && !this.safe && this.s > 1.3 && person.present && !person.lost;
    this.tendrilT = clamp(this.tendrilT + (want ? dt / 2.5 : -dt / 1.5));
    G.links.personMult = this.tendrilT > 0.6 ? 1.5 : 1;
    if (this.tendrilT <= 0) { if (this.tendril.parent) this.tendril.parent.remove(this.tendril); return; }
    if (!this.tendril.parent) G.world.group.add(this.tendril);
    this.tendrilMat.opacity = smooth(this.tendrilT) * smooth(this.appear) * 0.96;
    this.tendrilU.uRim.value = 0.75 * (0.35 + 0.65 * G.glow);
    if ((this.tendrilAt -= dt) > 0) return;
    this.tendrilAt = 1 / 15;
    const g = G.world.group, ut = this.u.uTime.value;
    this.focusWorld(_a);
    person.edgeWorld(_a, _b);
    // Leave from the side of the blob facing the frame, not from its centre.
    _c.subVectors(_b, _a).normalize();
    _a.addScaledVector(_c, 0.17 * this.blob.scale.x * 0.55);
    g.worldToLocal(_a); g.worldToLocal(_b);
    const reach = smooth(this.tendrilT), end = _a.clone().lerp(_b, reach);
    const len = _a.distanceTo(end), side = new THREE.Vector3(-(end.z - _a.z), 0, end.x - _a.x).normalize();
    const pts = [_a.clone()];
    for (let i = 1; i < 5; i++) {
      const t = i / 5, q = _a.clone().lerp(end, t);
      const sag = Math.sin(Math.PI * t) * (0.1 + 0.05 * Math.sin(ut * 0.8 + t * 3));
      q.y -= sag;
      q.addScaledVector(side, Math.sin(ut * 1.1 + t * 7) * 0.025 * Math.sin(Math.PI * t) * Math.min(1, len));
      pts.push(q);
    }
    pts.push(end);
    const curve = new THREE.CatmullRomCurve3(pts);
    this.tendril.geometry.dispose();
    const thick = 1 + 0.6 * clamp(this.s - 1.3);
    // Thick where it leaves the orb, thinning to a hair: ink that reaches, not a hose.
    this.tendril.geometry = limb(curve, 48, 7, (t) => (0.0016 + 0.0062 * Math.pow(1 - t, 1.4) + 0.016 * Math.exp(-t * 16)) * thick);
  }
}
