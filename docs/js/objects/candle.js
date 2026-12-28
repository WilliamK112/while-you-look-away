// 6.6 The candle (act 3 only): it only ever gets shorter. Watching it slows it a little.
import * as THREE from 'three';
import { Thing } from './base.js';
import { canvasTex, glowSprite, contactShadow } from '../aging.js';
import { plinthGeometry, stoneMaterial } from '../shapes.js';
import { clamp, damp, smooth, noise1 } from '../util.js';

function flameTexture() {
  const ct = canvasTex(64, 128);
  const { ctx } = ct;
  const g = ctx.createRadialGradient(32, 92, 2, 32, 80, 60);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.25, 'rgba(255,226,150,0.95)');
  g.addColorStop(0.55, 'rgba(255,160,60,0.55)');
  g.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(32, 4);
  ctx.bezierCurveTo(52, 50, 60, 84, 32, 124);
  ctx.bezierCurveTo(4, 84, 12, 50, 32, 4);
  ctx.fill();
  return ct.tex;
}

export class Candle extends Thing {
  constructor(G) {
    super(G, 'candle');
    this.usesVitality = false;
    this.w = 1; this.out = false; this.beatAt = 0; this.crackleAt = 0; this.hMax = 0.15;
    this.stem = new THREE.Mesh(plinthGeometry(0.7, 0.66), stoneMaterial());
    this.stand.add(this.stem);
    this.stand.add(contactShadow(0.22, 0.45));
    this.dish = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.085, 0.014, 40), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 0.62, metalness: 0.45 }));
    this.stand.add(this.dish);
    this.waxMat = new THREE.MeshStandardMaterial({ color: '#F3E9D2', roughness: 0.55, emissive: '#ff9a40', emissiveIntensity: 0.12, transparent: true });
    this.wax = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 1, 24).translate(0, 0.5, 0), this.waxMat);
    this.stand.add(this.wax);
    this.wick = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.012, 4), new THREE.MeshBasicMaterial({ color: '#1a1410' }));
    this.stand.add(this.wick);
    this.flame = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameTexture(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.flame.scale.set(0.022, 0.05, 1);
    this.stand.add(this.flame);
    this.halo = glowSprite('#FFB347', 0.5, 0.5);
    this.stand.add(this.halo);
    this.light = new THREE.PointLight('#ffb35a', 0, 5, 1.6);
    this.lightAt = new THREE.Object3D();   // where the light shines from; see world.js
    this.stand.add(this.lightAt);
  }

  place(angle, dist, y) {
    super.place(angle, dist, y);
    this.flameY0 = y;
    this.base = y - this.hMax - 0.03;
    this.stem.geometry = plinthGeometry(this.base - 0.007, 0.66);
    this.dish.position.y = this.base;
    this.layoutWax();
  }

  layoutWax() {
    const h = 0.008 + this.hMax * this.w;
    this.wax.position.y = this.base + 0.007;
    this.wax.scale.y = h;
    const top = this.base + 0.007 + h;
    this.wick.position.y = top + 0.006;
    this.flame.position.y = top + 0.028;
    this.halo.position.y = top + 0.03;
    this.lightAt.position.y = top + 0.2;      // held above the flame, so the dish isn't burnt out
    this.focusLocal.set(0, top + 0.025, 0);
  }

  beginAct(P) { this.P = P.candle; this.w = 1; this.out = false; }

  update(dt) {
    const G = this.G, P = this.P;
    if (this.present && P && !this.out && G.phase === 'act') {
      const rate = (this.focused ? P.watched : P.burn) * G.M * (G.treeFocused ? 0.7 : 1);
      this.w = Math.max(0, this.w - rate * dt);
      G.stats.candleWatch += this.focused ? dt : 0;
      if (this.focused && G.clock >= this.beatAt) {
        const bpm = 45 + 15 * this.w;
        this.beatAt = G.clock + 60 / bpm;
        G.sfx.heartbeat('candle');
      }
      if (G.clock >= this.crackleAt) { this.crackleAt = G.clock + 0.4 + G.rng() * 1.6; G.sfx.crackle('candle'); }
      if (this.w <= 0) this.blowOut();
    }
    this.layoutWax();
    const ap = smooth(this.appear), rm = G.opts.reduceMotion;
    const low = clamp((0.15 - this.w) / 0.15);
    const wob = rm ? 0 : noise1(this.t * 1.8) * (0.06 + 0.25 * low);
    this.alive = damp(this.alive ?? 0, this.out ? 0 : 1, this.out ? 8 : 2, dt);
    const k = this.alive * ap;
    this.flame.scale.set(0.022 * (1 + wob * 0.3), 0.05 * (1 - wob * 0.25 + (rm ? 0 : noise1(this.t * 7) * 0.05)), 1);
    this.flame.material.opacity = k;
    this.halo.material.opacity = 0.55 * k * (1 + wob * 0.5);
    this.light.intensity = 1.9 * k * (1 + wob * 0.4) * G.world.scale2;
    this.waxMat.opacity = ap;
    this.waxMat.emissiveIntensity = 0.05 + 0.15 * k;
    this.stand.visible = ap > 0.02;
    this.t += dt;
    this.appear = damp(this.appear, this.appearTarget, 1.6, dt);
    if (this.appearTarget === 0 && this.appear < 0.01) { this.appear = 0; this.root.visible = false; }
  }

  blowOut() {
    const G = this.G;
    this.out = true;
    G.sfx.blowout('candle');
    G.fx.burst(this.stand, { color: '#b9b4ad', count: 22, spread: 0.02, rise: 0.35, life: 3.5, size: 0.02, pos: [0, this.flame.position.y, 0], additive: false, opacity: 0.45, drift: 0.015, jitter: 1.2 });
    G.onCandleOut();
  }
}
