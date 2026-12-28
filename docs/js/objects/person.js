// 6.1 The person: a framed photograph that fades, calls you, and keeps your gold seams on its glass.
import * as THREE from 'three';
import { Thing } from './base.js';
import { canvasTex, glowSprite } from '../aging.js';
import { frameGeometry } from '../shapes.js';
import { paintPhoto } from '../photo.js';
import { clamp, between, cap, fitFont, FONTS } from '../util.js';

const W = 512, H = 700, PH = { x: 34, y: 34, w: 444, h: 520 };
// The frame's moulding, from the outer edge in: [distance in, height].
const MOULDING = [[0, -0.015], [0, 0.004], [0.0015, 0.0085], [0.005, 0.0122], [0.0105, 0.014], [0.0165, 0.0132], [0.0205, 0.0098], [0.0225, 0.0066],
  [0.0245, 0.0058], [0.0305, 0.0062], [0.0325, 0.0086], [0.0355, 0.0094], [0.0385, 0.0078], [0.0405, 0.0042], [0.042, 0.0012], [0.042, -0.001]];

function woodTexture() {
  const ct = canvasTex(512, 128);
  const { ctx } = ct;
  ctx.fillStyle = '#8a5a3a'; ctx.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 150; i++) {
    const y = Math.random() * 128, a = 0.05 + Math.random() * 0.13, ph = Math.random() * 6.28, bend = 1 + Math.random() * 3;
    ctx.strokeStyle = Math.random() < 0.5 ? `rgba(52,28,16,${a})` : `rgba(196,146,104,${a})`;
    ctx.lineWidth = 0.6 + Math.random() * 1.8;
    ctx.beginPath();
    for (let x = 0; x <= 512; x += 16) ctx.lineTo(x, y + Math.sin((x / 512) * Math.PI * 2 + ph) * bend);
    ctx.stroke();
  }
  ct.tex.wrapS = ct.tex.wrapT = THREE.RepeatWrapping;
  return ct.tex;
}

export class Person extends Thing {
  constructor(G) {
    super(G, 'person');
    this.seamable = true;
    this.focusOffset = 0.02;
    this.pedestal(0.27, 0.18);
    const wood = woodTexture();
    const woodMat = this.mat(THREE.MeshStandardMaterial, { map: wood, color: '#c9936a', roughness: 0.62, metalness: 0.02 });
    const fw = 0.34, fh = 0.44, bar = 0.042, depth = 0.03;
    this.frame = new THREE.Group();
    this.frame.rotation.x = -0.1;
    this.body.add(this.frame);
    this.add(frameGeometry(fw, fh, MOULDING), woodMat, this.frame);
    // Plain boxes stand in for the moulding when only the edges remain.
    const ghostMat = new THREE.MeshBasicMaterial({ visible: false });
    for (const [w, h] of [[fw, fh], [fw - 2 * bar, fh - 2 * bar]]) this.outline(this.add(new THREE.BoxGeometry(w, h, depth), ghostMat, this.frame));
    const back = this.add(new THREE.BoxGeometry(fw - 0.01, fh - 0.01, 0.006), woodMat, this.frame);
    back.position.z = -depth / 2 + 0.003;
    const strut = this.add(new THREE.BoxGeometry(0.03, 0.3, 0.012), woodMat, this.frame);
    strut.position.set(0, -0.08, -0.07); strut.rotation.x = 0.42;

    this.photo = canvasTex(W, H);
    this.photoMat = this.mat(THREE.MeshStandardMaterial, { map: this.photo.tex, roughness: 0.92, metalness: 0 });
    const iw = fw - 2 * bar, ih = fh - 2 * bar;
    this.photoMesh = this.add(new THREE.PlaneGeometry(iw, ih), this.photoMat, this.frame);
    this.photoMesh.position.z = 0.002;
    const glass = this.add(new THREE.PlaneGeometry(iw, ih), this.mat(THREE.MeshStandardMaterial, { color: '#ffffff', roughness: 0.06, metalness: 0.0, opacity: 0.07, depthWrite: false }), this.frame);
    glass.position.z = 0.006;
    G.kintsugi.layer(this, { geometry: new THREE.PlaneGeometry(iw, ih).translate(0, 0, 0.008), parent: this.frame, w: 512, h: 660, origin: 'corner' });

    this.dustLayer = new THREE.Mesh(new THREE.BoxGeometry(fw * 0.96, 0.004, depth * 0.9),
      new THREE.MeshStandardMaterial({ color: '#b9b2a6', roughness: 1, transparent: true, opacity: 0 }));
    this.dustLayer.position.y = fh / 2 + 0.002;
    this.frame.add(this.dustLayer);

    this.glow = glowSprite('#ffb48a', 0.95, 0.2);
    this.glow.position.z = -0.05;
    this.frame.add(this.glow);
    this.enableDust(fh / 2, 0.15);

    this.name = 'someone you miss'; this.memorial = false;
    this.drawn = ''; this.sepia = 0;
    this.calling = null; this.nextCall = Infinity; this.motifAt = 3;
    this.ghostSeen = false;
    this.draw();
  }

  applyAnswers(a) {
    this.name = a.name; this.memorial = a.memorial;
    this.floorV = a.memorial ? 0.3 : 0;
    this.draw(true);
  }

  // The photo on its paper mount, the name handwritten below.
  draw(force) {
    const mode = this.lost ? 'blank' : this.ghost ? 'ghost' : this.state === 'faint' ? 'blur' : 'clear';
    const sepia = this.sepia > 0.5, key = mode + (sepia ? ':sepia' : '') + this.name;
    if (!force && key === this.drawn) return;
    this.drawn = key;
    const { ctx } = this.photo;
    ctx.fillStyle = '#efe5d3'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { ctx.fillStyle = `rgba(120,100,80,${Math.random() * 0.05})`; ctx.fillRect(Math.random() * W, Math.random() * H, 1.5, 1.5); }
    const { x, y, w, h } = PH;
    paintPhoto(ctx, x, y, w, h, mode, sepia);
    ctx.strokeStyle = 'rgba(80,60,50,0.25)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h);
    const name = cap(this.name);
    fitFont(ctx, name, `{px}px ${FONTS.hand}`, 60, 30, w - 20);
    ctx.fillStyle = '#3a2a2a'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(name, W / 2, y + h + (H - y - h) / 2);
    this.photo.update();
  }

  lookTargets() {
    const t = super.lookTargets();
    if (this.lost) { t.alpha = 0.5; t.fade = 0.5; }
    return t;
  }

  // The point on the frame's side nearest `from` (world space), a little below the middle:
  // where the worry's ink takes hold.
  edgeWorld(from, out) {
    this.frame.updateWorldMatrix(true, false);
    const side = this.frame.worldToLocal(out.copy(from)).x >= 0 ? 1 : -1;
    return this.frame.localToWorld(out.set(side * 0.17, -0.06, -0.004));
  }

  beginAct(P) {
    this.P = P.person;
    this.calling = null;
    this.nextCall = this.P.call ? (this.P.first ?? between(this.G.rng, this.P.call)) : Infinity;
    this.ghostSeen = false;
  }

  onFocusStart() { if (this.ghost && !this.ghostSeen) { this.ghostSeen = true; this.G.captions.near(this, this.G.text('ghost'), { hold: 4 }); } }
  onGhost() { this.draw(true); }
  onRevive() { this.draw(true); }
  onLost() { this.draw(true); if (this.calling) this.endCall(false); }

  startCall() {
    const G = this.G;
    this.calling = { t: 0 };
    G.stats.calls++;
    if (this.memorial) this.sepia = 1;
    this.callSound = G.sfx.callStart('person');
    G.captions.near(this, G.text(this.memorial ? 'memory' : 'call'), { hold: 3.6, kind: 'call' });
  }

  endCall(answered) {
    const G = this.G;
    if (answered) {
      G.stats.answered++;
      this.setV(this.v + 0.25);
      G.sfx.callResolve('person');
      G.fx.burst(this.frame, { color: '#ffc9a0', count: 26, spread: 0.22, rise: 0.25, life: 1.8, size: 0.03 });
    } else {
      G.stats.missed++;
      this.setV(this.v - 0.08);
      if (this.callSound) this.callSound.stop();
    }
    this.calling = null;
    this.sepia = 0;
    if (this.P && this.P.call) this.nextCall = G.lifeTime + between(G.rng, this.P.call);
  }

  update(dt) {
    const G = this.G;
    if (this.present && this.P) {
      if (this.ghost) this.ghostUpdate(dt);
      else this.vitality(dt, this.P.k * (G.phase === 'act' ? G.links.personMult : 1), this.P.r);
      if (G.phase === 'act' && !this.calling && !this.lost && !this.ghost && G.lifeTime >= this.nextCall) this.startCall();
      if (this.calling) {
        this.calling.t += dt;
        if (this.focused) this.endCall(true);
        else if (this.calling.t >= 4) this.endCall(false);
      }
      if (!this.calling && G.clock >= this.motifAt) {
        this.motifAt = G.clock + 7.5;
        if (!this.lost && !this.ghost) G.sfx.motif('person', 0.25 + 0.75 * this.v, this.v);
      }
    }
    const call = this.calling ? (G.opts.reduceMotion ? 0.8 : 0.55 + 0.45 * Math.sin(this.calling.t * Math.PI * 2 * 1.1)) : 0;
    this.glow.material.opacity = (this.lost || this.ghost ? 0.03 : 0.08 + 0.2 * this.v + 0.55 * call) * G.glow;
    this.glow.scale.setScalar(0.85 + 0.35 * call);
    this.dustLayer.material.opacity = clamp((0.75 - this.v) / 0.5) * 0.8 * (this.lost ? 0.3 : 1) * this.appear;
    this.draw();
    super.update(dt);
  }
}
