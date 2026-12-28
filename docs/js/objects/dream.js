// 6.2 The dream: a paper lantern. Only long, unbroken attention lights it and moves it forward.
import * as THREE from 'three';
import { Thing } from './base.js';
import { canvasTex, glowSprite, textCard } from '../aging.js';
import { clamp, damp, smooth, noise1, fitFont, wrapText, FONTS } from '../util.js';

function profile(scale = 1) {
  const pts = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    pts.push(new THREE.Vector2((0.03 + 0.125 * Math.pow(Math.sin(Math.PI * t), 0.75)) * scale, (t - 0.5) * 0.34));
  }
  return pts;
}

export class Dream extends Thing {
  constructor(G) {
    super(G, 'dream');
    this.seamable = true;
    this.pedestal(0.44, 0.15);
    this.text = 'The thing I keep putting off';
    this.p = 0; this.layers = 0; this.inFlow = false; this.lift = 0; this.liftTarget = 0;
    this.realizing = null; this.generation = 0; this.arpAt = 0; this.seenFlow = false;

    this.lantern = new THREE.Group();
    this.body.add(this.lantern);
    this.paper = canvasTex(512, 256);
    const geo = new THREE.LatheGeometry(profile(), 40).rotateY(Math.PI);
    this.paperMat = this.mat(THREE.MeshStandardMaterial, {
      map: this.paper.tex, emissiveMap: this.paper.tex, emissive: '#ffb04a', emissiveIntensity: 1.2,
      roughness: 0.95, metalness: 0, side: THREE.DoubleSide, opacity: 0.94,
    });
    this.shell = this.add(geo, this.paperMat, this.lantern);
    G.kintsugi.layer(this, { geometry: new THREE.LatheGeometry(profile(1.012), 40).rotateY(Math.PI), parent: this.lantern, w: 512, h: 256, region: [0.32, 0.12, 0.36, 0.76] });

    const rib = this.mat(THREE.MeshStandardMaterial, { color: '#4a3424', roughness: 0.7 });
    [0.2, 0.4, 0.6, 0.8].forEach((t) => {
      const r = 0.03 + 0.125 * Math.pow(Math.sin(Math.PI * t), 0.75);
      const ring = this.add(new THREE.TorusGeometry(r + 0.002, 0.0025, 6, 48), rib, this.lantern);
      ring.rotation.x = Math.PI / 2; ring.position.y = (t - 0.5) * 0.34;
    });
    [0.175, -0.175].forEach((y) => { const cap = this.add(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 20), rib, this.lantern); cap.position.y = y; });

    this.glow = glowSprite('#ffb85c', 1.25, 0.6);
    this.lantern.add(this.glow);
    this.light = new THREE.PointLight('#ffb35a', 0, 4.5, 2);
    this.lightAt = this.lantern;           // where the light shines from; see world.js

    this.tag = textCard(0.25, 0.09, 1600, (ctx, w, h, text) => {
      ctx.fillStyle = '#efe3c8'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(90,60,30,0.35)'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = '#3b2b22'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `italic 44px ${FONTS.serif}`;
      let lines = wrapText(ctx, text, w - 44);
      const px = lines.length > 1 ? 34 : fitFont(ctx, text, `italic {px}px ${FONTS.serif}`, 46, 30, w - 44);
      ctx.font = `italic ${px}px ${FONTS.serif}`;
      lines = wrapText(ctx, text, w - 44).slice(0, 2);
      lines.forEach((l, i) => ctx.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * px * 1.12));
    });
    this.tag.mesh.material = this.mat(THREE.MeshStandardMaterial, { map: this.tag.ct.tex, roughness: 0.9, side: THREE.DoubleSide });
    this.tagPivot = new THREE.Group();
    this.tagPivot.position.y = -0.18;
    this.lantern.add(this.tagPivot);
    this.tag.mesh.position.y = -0.105;
    this.tagPivot.add(this.tag.mesh);
    const string = new THREE.Mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.06, 4), rib);
    string.position.y = -0.035;
    this.tagPivot.add(string);

    this.folded = textCard(0.34, 0.2, 900, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#cdb48d'); g.addColorStop(1, '#a98d68');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(60,40,20,0.35)'; ctx.lineWidth = 2;
      for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo((i / 6) * w, 0); ctx.lineTo((i / 6) * w + 12, h); ctx.stroke(); }
      ctx.fillStyle = '#3a2a1f'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = `64px ${FONTS.hand}`; ctx.fillText('Someday', w / 2, h / 2);
    });
    this.folded.draw();
    this.folded.mesh.material = this.mat(THREE.MeshStandardMaterial, { map: this.folded.ct.tex, roughness: 1, side: THREE.DoubleSide });
    this.folded.mesh.rotation.x = -Math.PI / 2 + 0.35;
    this.folded.mesh.visible = false;
    this.root.add(this.folded.mesh);
    this.enableDust(0.18, 0.1);
    this.tag.draw(this.text);
    this.drawPaper();
  }

  lookTargets() {
    if (this.lost) return { sat: 0.35, fade: 0.35, alpha: 0.9, ghost: 0, outline: 0 };
    return super.lookTargets();
  }

  applyAnswers(a) { this.text = a.dream; this.tag.draw(this.text); }

  onPlace() { this.folded.mesh.position.set(0.12, 0.03, 0.22); }

  drawPaper() {
    const { ctx } = this.paper, W = 512, H = 256;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f6c77e'); g.addColorStop(0.5, '#ffe2ae'); g.addColorStop(1, '#f2b05a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 260; i++) {
      ctx.strokeStyle = `rgba(160,100,40,${Math.random() * 0.08})`; ctx.lineWidth = 1;
      const x = Math.random() * W, y = Math.random() * H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 30, y + (Math.random() - 0.5) * 6); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190, 110, 30, 0.55)';
    if (this.layers >= 1) { ctx.lineWidth = 2; for (let x = 8; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 18); ctx.lineTo(x, H - 18); ctx.stroke(); } }
    if (this.layers >= 2) { ctx.fillStyle = 'rgba(200, 90, 40, 0.45)'; for (let x = 24; x < W; x += 32) for (const y of [52, 128, 204]) { ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); } }
    if (this.layers >= 3) {
      ctx.strokeStyle = 'rgba(170, 60, 50, 0.5)'; ctx.lineWidth = 3;
      for (const y of [90, 166]) { ctx.beginPath(); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, y + Math.sin(x / 16) * 7); ctx.stroke(); }
    }
    if (this.state === 'fading' || this.state === 'faint') {
      ctx.strokeStyle = 'rgba(120, 70, 30, 0.28)'; ctx.lineWidth = 2;
      for (let i = 0; i < 7; i++) { const x = 140 + i * 38; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 40, H); ctx.stroke(); }
    }
    this.paper.update();
  }

  onState() { this.drawPaper(); }
  onLost() { this.inFlow = false; this.G.dreamFocus = false; }
  beginAct(P) { this.P = P.dream; }

  onFocusEnd() {
    if (this.inFlow) { this.G.sfx.snap('dream'); this.G.stats.dreamBreaks++; }
    this.inFlow = false; this.G.dreamFocus = false;
  }

  realize() {
    const G = this.G;
    this.realizing = { t: 0 };
    this.inFlow = false; G.dreamFocus = false;
    G.stats.dreamsDone++;
    G.sfx.realize('dream');
    G.captions.near(this, G.text('realized'), { hold: 3.5 });
  }

  update(dt) {
    const G = this.G, P = this.P;
    if (this.present && P && !this.realizing) {
      if (this.ghost) this.ghostUpdate(dt);
      else if (!this.lost) {
        if (this.focused && this.dwell > P.tau) {
          const ramp = clamp((this.dwell - P.tau) / 2);
          if (!this.inFlow) { this.inFlow = true; this.seenFlow = true; G.stats.dreamFlow = true; }
          G.dreamFocus = true;
          this.setV(this.v + (ramp / 8) * this.rho * dt);
          const before = this.p;
          this.p = Math.min(1, this.p + (ramp / 25) * dt);
          for (const m of [0.25, 0.5, 0.75]) if (before < m && this.p >= m) { this.layers++; this.liftTarget += 0.1; this.drawPaper(); G.sfx.milestone('dream', this.layers); }
          if (G.clock > this.arpAt) { this.arpAt = G.clock + 0.42 - 0.18 * this.p; G.sfx.arp('dream', this.p); }
          if (this.p >= 1) this.realize();
        } else if (!this.focused) this.vitality(dt, P.k, 0);
      }
    }
    if (this.realizing) this.updateRealize(dt);
    if (this.lost) G.dreamFocus = false;

    const faint = this.state === 'faint' ? 1 : 0;
    this.lift = damp(this.lift, this.liftTarget - 0.2 * faint + (this.inFlow ? 0.03 : 0), 1.5, dt);
    const bob = G.opts.reduceMotion ? 0 : Math.sin(this.t * 0.9) * 0.012;
    if (!this.realizing) this.lantern.position.y = this.lift + bob;
    this.lantern.rotation.y += dt * 0.05;
    const genScale = this.generation > 0 ? 0.5 + 0.5 * this.p : 1;
    if (!this.realizing) this.lantern.scale.setScalar(damp(this.lantern.scale.x, genScale * (faint ? 0.85 : 1), 2, dt));
    this.tagPivot.rotation.y = -this.lantern.rotation.y;
    this.tagPivot.rotation.z = G.opts.reduceMotion ? 0 : Math.sin(this.t * 1.3) * 0.06;

    const flick = G.opts.reduceMotion ? 0 : clamp((0.78 - this.v) / 0.6) * 0.35 * (0.5 + 0.5 * noise1(this.t * 3.4));
    const lit = this.lost ? 0 : this.ghost ? 0.08 : (0.15 + 0.85 * this.v) * (1 - flick) * (this.inFlow ? 1.25 : 1) * G.glow;
    const fadeOut = this.realizing ? 1 - smooth((this.realizing.t - 6) / 4) : 1;
    this.paperMat.emissiveIntensity = 1.6 * lit * fadeOut;
    this.light.intensity = 2.6 * lit * smooth(this.appear) * fadeOut * G.world.scale2;
    this.glow.material.opacity = 0.75 * lit * smooth(this.appear) * fadeOut;
    const voiced = G.phase === 'act' && !this.lost && !this.ghost ? 1 : 0;
    G.audio.loop('dream', { gain: voiced * smooth(this.appear) * (0.25 + 0.75 * this.v) * (this.inFlow ? 1.5 : 1) * fadeOut, cutoff: clamp(this.v * (this.inFlow ? 1 : 0.55)) });
    const showLantern = !this.lost;
    this.lantern.visible = showLantern;
    this.folded.mesh.visible = this.lost;
    super.update(dt);
  }

  updateRealize(dt) {
    const r = this.realizing, G = this.G;
    r.t += dt;
    this.lantern.position.y = this.lift + smooth(r.t / 10) * 5.5;
    this.lantern.rotation.y += dt * 0.25;
    if (r.t >= 10) {
      this.realizing = null;
      this.generation++;
      this.p = 0; this.layers = 0; this.liftTarget = 0; this.lift = -0.15;
      this.v = 0.5; this.damaged = false; this.deep = false; this.state = 'fading';
      this.seams.length = 0; G.kintsugi.redraw(this.seamLayer);
      this.lantern.scale.setScalar(0.3);
      this.drawPaper();
      G.captions.near(this, G.text('next'), { hold: 3 });
    }
  }
}
