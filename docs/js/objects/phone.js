// 6.4 The phone: the only cold light in the room. Looking at it speeds up everything else.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Thing } from './base.js';
import { canvasTex, glowSprite } from '../aging.js';
import { clamp, damp, smooth, roundRect, FONTS } from '../util.js';

const MODELS = {
  thick: { w: 0.07, h: 0.136, d: 0.017, sw: 0.054, sh: 0.112, font: 1 },
  thin: { w: 0.074, h: 0.154, d: 0.008, sw: 0.068, sh: 0.145, font: 1 },
  big: { w: 0.08, h: 0.164, d: 0.009, sw: 0.074, sh: 0.155, font: 1.45 },
};
const SW = 256, SH = 540;
const FEED = ['Wait for the end...', 'You need to see this', 'Nobody expected this', 'This changed everything', 'Day 37 of trying',
  'Rate my setup', "POV: it's 2 a.m.", 'Top 10 moments', 'Is this real?', 'Everyone is talking about it', "Can't stop watching",
  'One more video', 'Before you scroll...', 'Part 2 is wild', 'Watch till the end', 'Okay, last one'];
const HOLD = 0.38;            // how far from your eyes the phone comes when you look at it (m)
const _eye = new THREE.Vector3(), _f = new THREE.Vector3(), _dir = new THREE.Vector3(), _held = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);

export class Phone extends Thing {
  constructor(G) {
    super(G, 'phone');
    this.usesVitality = false;
    this.pedestal(0.13, 0.13);
    this.P = 0; this.faceDown = false; this.flip = 0; this.buzzT = 0; this.levels = [0.3, 0.6, 0.9]; this.buzzAt = 0;
    this.scroll = 0; this.cards = []; this.cardAt = 0; this.likeIn = 4; this.like = 0; this.label = 'My phone';
    this.special = null; this.screenAt = 0; this.model = null;
    this.holder = new THREE.Group();
    this.restPos = new THREE.Vector3(0, -0.05, 0);
    this.restQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0, 0));
    this.holder.position.copy(this.restPos);
    this.holder.quaternion.copy(this.restQ);
    this.body.add(this.holder);
    this.lift = 0;
    this.flipper = new THREE.Group();
    this.holder.add(this.flipper);
    this.caseMat = new THREE.MeshStandardMaterial({ color: '#1d2027', roughness: 0.35, metalness: 0.6, transparent: true });
    this.screen = canvasTex(SW, SH, { mips: false });
    this.screenMat = new THREE.MeshBasicMaterial({ map: this.screen.tex, toneMapped: false, transparent: true });
    this.rim = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#7FD3FF', transparent: true, opacity: 0, toneMapped: false, depthWrite: false }));
    this.glow = glowSprite('#7FD3FF', 0.55, 0.35);
    this.glow.position.z = 0.05;
    this.holder.add(this.glow);
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.012, 0.05), new THREE.MeshStandardMaterial({ color: '#30343c', roughness: 0.5, metalness: 0.4 }));
    stand.position.set(0, -0.115, -0.012);
    this.body.add(stand);
    this.setModel('thick');
  }

  setModel(name) {
    if (this.model === name) return;
    this.model = name;
    const m = (this.spec = MODELS[name]);
    this.flipper.clear();
    const box = new THREE.Mesh(new RoundedBoxGeometry(m.w, m.h, m.d, 4, Math.min(0.009, m.d / 2.2)), this.caseMat);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(m.sw, m.sh), this.screenMat);
    scr.position.z = m.d / 2 + 0.0006;
    this.rim.scale.set(m.w + 0.012, m.h + 0.012, 1);
    this.rim.position.z = -m.d / 2 - 0.002; this.rim.rotation.y = Math.PI;
    this.flipper.add(box, scr, this.rim);
    this.focusOffset = -0.04;
    this.place(this.angle, this.dist, this.baseY);
  }

  applyAnswers(a) { this.label = a.distraction; }

  beginAct(P) {
    this.Pp = P.phone;
    this.setModel(P.phone.model);
    this.P = P.phone.start || 0; this.faceDown = false; this.levels = [0.3, 0.6, 0.9]; this.buzzAt = 0;
    this.special = P.phone.special ? { at: P.phone.special, shown: false, until: 0, done: false } : null;
  }

  settle() { this.P = 0; this.faceDown = false; }

  onSelect() { if (!this.faceDown && this.focused) this.putDown(); }

  putDown() {
    this.faceDown = true; this.G.stats.putDown++;
    this.G.sfx.flip('phone');
    this.G.attention.endFocus();
  }

  buzz(heavy) {
    const G = this.G;
    this.buzzT = heavy ? 0.7 : 0.4;
    G.sfx.buzz('phone', heavy);
    G.engine.haptic(heavy ? 0.9 : 0.5, heavy ? 160 : 80);
    G.stats.buzzes++;
    if (!heavy) G.captions.notif(G.nextNotif(), this);
  }

  update(dt) {
    const G = this.G, Pp = this.Pp;
    if (this.present && Pp && G.phase === 'act') {
      if (this.faceDown) {
        this.P += 0.01 * dt;
        if (this.P >= 1) { this.faceDown = false; this.P = 0.92; this.buzz(true); }
      } else if (this.focused) {
        this.P = Math.max(0, this.P - 0.2 * dt);
        if ((this.cardAt -= dt) <= 0) {
          this.cardAt = 0.8; G.stats.cards++; G.sfx.tick('phone');
          if (--this.likeIn <= 0) { this.likeIn = 3 + Math.floor(G.rng() * 5); this.like = 1; G.sfx.like('phone'); G.fx.burst(this.holder, { color: G.rng() < 0.5 ? '#ff7eb6' : '#7FD3FF', count: 16, spread: 0.06, rise: 0.12, life: 0.9, size: 0.02, pos: [0, 0.02, 0.03] }); }
        }
        if (this.dwell > 2) G.hint('scroll');
        if (this.dwell > 7) G.hint('putDown', `${G.selectVerb()} to put it down.`);
      } else {
        this.P = Math.min(1, this.P + Pp.pull * dt);
        if (this.levels.length && this.P >= this.levels[0]) { this.levels.shift(); this.buzz(false); if (this.P >= 0.9) this.buzzAt = 4; }
        else if (!this.levels.length && this.P >= 0.9 && (this.buzzAt -= dt) <= 0) { this.buzzAt = 4; this.buzz(false); }
      }
      this.updateSpecial(dt);
    }
    this.animate(dt);
    super.update(dt);
  }

  // Act 3: "{name} sent you a photo." Looking at the phone then is good for the person.
  updateSpecial(dt) {
    const G = this.G, s = this.special;
    if (!s || s.done) return;
    if (!s.shown && G.lifeTime >= s.at) {
      s.shown = true; s.until = G.clock + 7;
      if (this.faceDown) { this.faceDown = false; G.sfx.flip('phone'); }
      G.sfx.buzz('phone', false); G.engine.haptic(0.5, 80);
      G.captions.notif(G.text('photo'), this, { warm: true });
    }
    if (s.shown && this.focused) { s.done = true; G.world.objs.person.setV(G.world.objs.person.v + 0.15); G.stats.photo = true; }
    if (s.shown && G.clock > s.until) s.done = true;
  }

  // Looking at the phone brings it up to your face, the way a phone does; looking away lets it
  // sink back onto its stand, still lit, still waiting.
  holdPose(k) {
    if (k < 0.001) { this.holder.position.copy(this.restPos); this.holder.quaternion.copy(this.restQ); return; }
    const G = this.G, sc = this.body.scale.x || 1;
    this.root.updateWorldMatrix(true, true);
    this.body.worldToLocal(G.camera.getWorldPosition(_eye));
    this.body.worldToLocal(this.focusWorld(_f));
    _dir.subVectors(_f, _eye);
    const dist = _dir.length();
    _dir.normalize();
    _held.copy(_eye).addScaledVector(_dir, Math.min(dist, HOLD / sc));
    _held.y -= 0.03 / sc;
    this.holder.position.lerpVectors(this.restPos, _held, k);
    _m.lookAt(_eye, this.holder.position, _up);
    _q.setFromRotationMatrix(_m);
    this.holder.quaternion.copy(this.restQ).slerp(_q, k);
  }

  animate(dt) {
    const G = this.G, ap = smooth(this.appear);
    const want = this.focused && !this.faceDown && G.phase === 'act' ? 1 : 0;
    this.lift = damp(this.lift, want, want ? 3.2 : 2.6, dt);
    const held = smooth(this.lift);
    this.holdPose(held);
    G.links.phoneHeld = held;
    this.flip = damp(this.flip, this.faceDown ? 1 : 0, 6, dt);
    this.flipper.rotation.y = this.flip * Math.PI;
    this.buzzT = Math.max(0, this.buzzT - dt);
    const j = this.buzzT > 0 && !G.opts.reduceMotion ? 0.0025 : 0;
    this.flipper.position.set((Math.random() - 0.5) * j, (Math.random() - 0.5) * j, 0);
    const lit = this.faceDown ? 0 : this.focused ? 1 : 0.35 + 0.65 * clamp(this.P);
    this.glow.material.opacity = 0.42 * lit * ap * (1 - this.flip) * G.glow * (1 - 0.85 * held);
    this.screenMat.color.setScalar(0.2 + 0.8 * G.glow);
    this.screenMat.opacity = ap;
    this.caseMat.opacity = ap;
    this.rim.material.opacity = this.faceDown ? ap * (0.12 + 0.1 * Math.sin(G.clock * 1.4)) : 0;
    this.like = Math.max(0, this.like - dt * 1.6);
    if (this.focused) this.scroll += dt / 0.8;
    if ((this.screenAt -= dt) <= 0 && !this.faceDown) { this.screenAt = this.focused ? 1 / 30 : 0.5; this.drawScreen(); }
  }

  drawScreen() {
    const { ctx } = this.screen, f = this.spec.font, G = this.G;
    const special = this.special && this.special.shown && !this.special.done;
    ctx.fillStyle = '#0b0f18'; ctx.fillRect(0, 0, SW, SH);
    if (special) {
      const photo = G.world.objs.person.photo.canvas;
      ctx.drawImage(photo, 14, 70, SW - 28, (SW - 28) * (photo.height / photo.width));
      ctx.fillStyle = '#fff'; ctx.font = `600 ${18 * f}px ${FONTS.sans}`; ctx.textAlign = 'center';
      ctx.fillText('New photo', SW / 2, 44);
      this.screen.update();
      return;
    }
    if (!this.focused) {
      const g = ctx.createLinearGradient(0, 0, SW, SH);
      g.addColorStop(0, '#1f3a5c'); g.addColorStop(1, '#3a1f4f');
      ctx.fillStyle = g; ctx.fillRect(0, 0, SW, SH);
      ctx.fillStyle = 'rgba(255,255,255,0.92)'; ctx.textAlign = 'center';
      ctx.font = `200 ${64 * f}px ${FONTS.sans}`;
      const mins = Math.floor(G.lifeTime * 4) % 60, hrs = 7 + Math.floor(G.lifeTime / 15) % 12;
      ctx.fillText(`${hrs}:${String(mins).padStart(2, '0')}`, SW / 2, 120);
      const n = Math.min(4, Math.floor(this.P * 5));
      for (let i = 0; i < n; i++) {
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, 16, 170 + i * 62, SW - 32, 52, 14); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(30, 186 + i * 62, 120 + ((i * 37) % 60), 8);
        ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(30, 202 + i * 62, 170 - ((i * 23) % 50), 7);
      }
      this.screen.update();
      return;
    }
    const cardH = 190 * f, off = (this.scroll % 1) * cardH, first = Math.floor(this.scroll);
    for (let i = -1; i < Math.ceil(SH / cardH) + 1; i++) {
      const idx = first + i, y = 54 + i * cardH - off, hue = (idx * 67) % 360;
      ctx.fillStyle = '#151b27'; roundRect(ctx, 10, y, SW - 20, cardH - 12, 14); ctx.fill();
      const g = ctx.createLinearGradient(10, y, SW - 10, y + cardH * 0.6);
      g.addColorStop(0, `hsl(${hue},85%,62%)`); g.addColorStop(1, `hsl(${(hue + 50) % 360},80%,48%)`);
      ctx.fillStyle = g; roundRect(ctx, 18, y + 8, SW - 36, cardH * 0.58, 10); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(70 + (idx * 29) % 100, y + 40 + (idx * 13) % 40, 18 + (idx % 3) * 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.94)'; ctx.font = `600 ${19 * f}px ${FONTS.sans}`; ctx.textAlign = 'left';
      ctx.fillText(FEED[((idx % FEED.length) + FEED.length) % FEED.length], 22, y + cardH * 0.7, SW - 44);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(22, y + cardH * 0.7 + 14 * f, 150 - (idx * 17) % 60, 7 * f);
      ctx.fillStyle = '#ff6f9f'; ctx.font = `${16 * f}px ${FONTS.sans}`; ctx.textAlign = 'right';
      ctx.fillText(`♥ ${(idx * 97) % 900 + 12}`, SW - 24, y + cardH - 26);
    }
    ctx.fillStyle = 'rgba(11,15,24,0.96)'; ctx.fillRect(0, 0, SW, 50);
    ctx.fillStyle = '#e9f6ff'; ctx.textAlign = 'left'; ctx.font = `600 ${17 * f}px ${FONTS.sans}`;
    ctx.fillText(this.label.slice(0, 22), 16, 33);
    if (this.like > 0) {
      ctx.globalAlpha = this.like; ctx.fillStyle = '#ff4f8b'; ctx.textAlign = 'center';
      ctx.font = `${(90 + 40 * (1 - this.like)) * f}px ${FONTS.sans}`; ctx.fillText('♥', SW / 2, SH / 2 + 30);
      ctx.globalAlpha = 1;
    }
    this.screen.update();
  }
}
