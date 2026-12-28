// 6.5 The seed: grows only while you're not watching. In act 3 it becomes the tree it earned.
import * as THREE from 'three';
import { Thing } from './base.js';
import { canvasTex, contactShadow } from '../aging.js';
import { limb, curveThrough, leafGeometry, leafCloud } from '../shapes.js';
import { clamp, damp, smooth } from '../util.js';

// Act 3 trees. trunk: the line it grows along; crown: [x, y, z, radius] of each mass of leaves
// (+z is toward you), each reached by its own branch; bloom: share of leaves that are blossom.
const TREES = {
  big: {
    trunk: [[0, 0, 0], [0.05, 0.42, -0.02], [-0.035, 0.86, 0.01], [0.02, 1.28, 0], [0.03, 1.66, 0.01], [0.02, 2.02, -0.01]], r: 0.085,
    crown: [[0.02, 2.12, -0.02, 0.4], [0.5, 1.9, 0.08, 0.33], [-0.48, 1.94, 0.02, 0.34], [0.2, 1.84, 0.46, 0.27], [-0.26, 1.78, 0.44, 0.24], [0.26, 1.9, -0.44, 0.32], [-0.3, 1.86, -0.42, 0.31], [0.62, 1.6, -0.16, 0.2], [-0.64, 1.64, 0.18, 0.19]],
    leaves: 4400, size: 0.06, bloom: 0.6, petals: 110, look: 1.45,
  },
  small: {
    trunk: [[0, 0, 0], [-0.03, 0.3, 0.01], [0.025, 0.62, 0], [0.0, 0.96, 0.01], [0.01, 1.22, 0]], r: 0.042,
    crown: [[0.01, 1.3, 0, 0.23], [0.22, 1.14, 0.05, 0.16], [-0.21, 1.18, 0.03, 0.17], [0.03, 1.12, -0.2, 0.15]],
    leaves: 1200, size: 0.05, bloom: 0.14, petals: 12, look: 1.18,
  },
};

function leafGeo(len, wid) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.quadraticCurveTo(wid, len * 0.35, 0, len);
  s.quadraticCurveTo(-wid, len * 0.35, 0, 0);
  return new THREE.ShapeGeometry(s, 10);
}
let barkTex = null;
function barkTexture() {
  if (barkTex) return barkTex;
  const { ctx, tex } = canvasTex(128, 256);
  ctx.fillStyle = '#7d6c60'; ctx.fillRect(0, 0, 128, 256);
  for (let i = 0; i < 170; i++) {
    const x = Math.random() * 128, y = Math.random() * 256, len = 20 + Math.random() * 90, lean = (Math.random() - 0.5) * 12;
    ctx.strokeStyle = Math.random() < 0.62 ? `rgba(44,34,32,${0.1 + Math.random() * 0.25})` : `rgba(190,172,156,${0.06 + Math.random() * 0.16})`;
    ctx.lineWidth = 0.8 + Math.random() * 2.6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + lean, y + len / 2, x + lean * 0.4, y + len); ctx.stroke();
  }
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(2, 3);
  return (barkTex = tex);
}
function potProfile(k = 1) {
  return [[0.0, 0], [0.058, 0], [0.062, 0.01], [0.08, 0.1], [0.09, 0.1], [0.09, 0.122], [0.078, 0.122]].map(([x, y]) => new THREE.Vector2(x * k, y));
}

export class Seed extends Thing {
  constructor(G) {
    super(G, 'seed');
    this.seamable = true;
    this.pedestal(0.2, 0.13);
    this.text = "Something I'm growing";
    this.g = 0.05; this.gd = 0.05; this.c = 1; this.curl = 0; this.droop = 0; this.curling = false;
    this.thirsty = false; this.tree = null; this.treeClass = null; this.petalAt = 0; this.chimeAt = 0;

    this.potGroup = new THREE.Group();
    this.potGroup.position.y = -0.2;
    this.body.add(this.potGroup);
    const tc = canvasTex(256, 128);
    const g = tc.ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#c9775a'); g.addColorStop(1, '#a35b43');
    tc.ctx.fillStyle = g; tc.ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 500; i++) { tc.ctx.fillStyle = `rgba(80,30,20,${Math.random() * 0.12})`; tc.ctx.fillRect(Math.random() * 256, Math.random() * 128, 2, 2); }
    tc.ctx.fillStyle = 'rgba(255,220,190,0.18)'; tc.ctx.fillRect(0, 8, 256, 6);
    const potMat = this.mat(THREE.MeshStandardMaterial, { map: tc.tex, roughness: 0.9 });
    this.pot = this.add(new THREE.LatheGeometry(potProfile(), 36).rotateY(Math.PI), potMat, this.potGroup);
    this.outline(this.pot, 40);
    G.kintsugi.layer(this, { geometry: new THREE.LatheGeometry(potProfile(1.01), 36).rotateY(Math.PI), parent: this.potGroup, w: 512, h: 256, region: [0.3, 0.2, 0.4, 0.65] });
    const soil = this.add(new THREE.CircleGeometry(0.079, 24), this.mat(THREE.MeshStandardMaterial, { color: '#3b2a20', roughness: 1 }), this.potGroup);
    soil.rotation.x = -Math.PI / 2; soil.position.y = 0.112;

    this.leafMat = this.mat(THREE.MeshStandardMaterial, { color: '#8DBF8B', roughness: 0.75, side: THREE.DoubleSide });
    this.stem = this.add(new THREE.CylinderGeometry(0.0035, 0.005, 1, 6).translate(0, 0.5, 0), this.leafMat, this.potGroup);
    this.stem.position.y = 0.112;
    this.leaves = [];
    for (let i = 0; i < 6; i++) {
      const pivot = new THREE.Group();
      pivot.rotation.y = i * 2.4;
      const leaf = new THREE.Mesh(i < 2 ? leafGeo(0.05, 0.022) : leafGeo(0.075, 0.03), this.leafMat);
      pivot.add(leaf);
      this.potGroup.add(pivot);
      this.leaves.push({ pivot, leaf, at: i < 2 ? 0.25 : 0.3 + (i - 2) * 0.16 });
    }
    this.bud = this.add(new THREE.SphereGeometry(0.016, 12, 10), this.mat(THREE.MeshStandardMaterial, { color: '#c9a3a8', roughness: 0.6 }), this.potGroup);
    this.bud.scale.set(1, 1.35, 1);
    this.flower = new THREE.Group();
    const petalMat = this.mat(THREE.MeshStandardMaterial, { color: '#F4C7CF', roughness: 0.6, side: THREE.DoubleSide });
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(leafGeo(0.04, 0.026), petalMat);
      p.rotation.set(0, 0, 0); const piv = new THREE.Group(); piv.rotation.y = (i / 5) * Math.PI * 2; p.rotation.x = 1.15; piv.add(p); this.flower.add(piv);
    }
    this.flower.add(new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), this.mat(THREE.MeshStandardMaterial, { color: '#f2c94c', roughness: 0.5 })));
    this.potGroup.add(this.flower);
    this.focusOffset = 0.0;
    this.enableDust(0.0, 0.09);
    this.layoutPlant();
    // The tree comes much later. Its materials are made now, with one unseen leaf, so that its
    // shaders are ready long before anyone turns to look at it.
    this.bark = this.mat(THREE.MeshStandardMaterial, { map: barkTexture(), roughness: 0.96 });
    this.cloudMat = this.mat(THREE.MeshStandardMaterial, { color: '#ffffff', roughness: 0.82, side: THREE.DoubleSide });
    const early = leafCloud(leafGeometry(0.03, 0.01), this.cloudMat, 1, Math.random, () => ({ pos: new THREE.Vector3(), out: new THREE.Vector3(0, 1, 0), size: 1, color: new THREE.Color() }));
    early.visible = false;
    this.root.add(early);
  }

  applyAnswers(a) { this.text = a.seed; }
  beginAct(P) { this.P = P.seed; if (this.P && this.P.tree && !this.tree) this.becomeTree(); }
  settle(next) { if (next === 'act3' && !this.tree) this.becomeTree(); }

  onFocusStart() {
    if (!this.P || this.lost) return;
    this.c = 1; this.thirsty = false;
    this.G.sfx.drop('seed');
    const grown = this.lookY ? this.tree : this.potGroup;
    this.G.fx.burst(grown, { color: '#9fd7ff', count: 10, spread: 0.08, rise: -0.05, life: 0.8, size: 0.012, pos: [0, this.lookY || 0.2, this.lookY ? 0.2 : 0], gravity: 0.6, additive: false, opacity: 0.8 });
  }
  onFocusEnd() { this.curling = false; }

  update(dt) {
    const G = this.G, P = this.P;
    if (this.present && P && G.phase === 'act') {
      if (this.ghost) this.ghostUpdate(dt);
      else if (!this.lost) {
        this.c = Math.max(0, this.c - P.care * G.M * dt);
        if (!this.focused) { if (this.c > 0) this.g = Math.min(1, this.g + (this.c / 60) * G.M * dt); }
        else if (this.dwell > 4) {
          this.g = Math.max(0, this.g - 0.03 * dt);
          if (!this.curling) { this.curling = true; G.sfx.creak('seed'); G.stats.seedCurled = true; G.hint('seed'); }
        }
        if (this.c <= 0) {
          if (!this.thirsty) { this.thirsty = true; G.whisper(this, true); }
          this.setV(this.v - (1 / 40) * G.M * dt);
        } else if (this.v < 1) this.setV(this.v + (1 / 30) * dt);
        if (!this.focused && this.c > 0 && G.clock > this.chimeAt && this.gd < this.g - 0.01) { this.chimeAt = G.clock + 2.5 + G.rng() * 3; G.sfx.chime('seed'); }
      }
    }
    if (!this.inView || this.G.phase !== 'act') this.gd = this.g;
    this.curl = damp(this.curl, this.focused && this.dwell > 4 ? 1 : 0, 1.5, dt);
    this.droop = damp(this.droop, this.lost ? 1 : this.thirsty ? 0.7 : 0, 1, dt);
    if (this.tree) this.updateTree(dt); else this.layoutPlant();
    super.update(dt);
  }

  // Stages: 0-0.2 two leaves, 0.2-0.5 seedling, 0.5-0.8 bud, 0.8+ flower.
  layoutPlant() {
    const g = this.gd, h = 0.03 + 0.26 * smooth(g / 0.85);
    this.stem.scale.set(1 + g, h, 1 + g);
    const nLeaves = g < 0.2 ? 2 : g < 0.5 ? 4 : 6;
    this.leaves.forEach((L, i) => {
      L.pivot.visible = i < nLeaves;
      L.pivot.position.y = 0.112 + h * (i < 2 ? 0.95 : L.at);
      const s = i < 2 ? 0.7 + 0.6 * clamp(g / 0.3) : 0.5 + 0.7 * clamp((g - 0.2) / 0.6);
      L.leaf.scale.set(s * (1 - 0.6 * this.curl), s, s);
      L.leaf.rotation.z = -(1.05 - 0.85 * this.curl + 1.25 * this.droop);
    });
    const top = 0.112 + h;
    this.bud.visible = g >= 0.5 && g < 0.8; this.bud.position.y = top + 0.012;
    this.flower.visible = g >= 0.8; this.flower.position.y = top + 0.004; this.flower.scale.setScalar(0.8 + clamp((g - 0.8) / 0.2) * 0.5);
    this.focusLocal.y = this.baseY - 0.2 + Math.min(top, 0.25);
  }

  // Act 3: g >= 0.6 a flowering tree, 0.3-0.6 a small tree, below 0.3 still a thin sapling in
  // the same pot.
  becomeTree() {
    const G = this.G, g = this.g;
    this.treeClass = g >= 0.6 ? 'big' : g >= 0.3 ? 'small' : 'sapling';
    G.stats.tree = this.treeClass;
    this.tree = new THREE.Group();
    if (this.treeClass === 'sapling') this.growSapling(); else this.growTree(TREES[this.treeClass]);
  }

  growSapling() {
    [this.stem, this.bud, this.flower, ...this.leaves.map((L) => L.pivot)].forEach((m) => m.removeFromParent());
    this.potGroup.add(this.tree);
    this.tree.position.y = 0.108;
    const line = curveThrough([[0, 0, 0], [0.014, 0.12, 0.004], [-0.008, 0.25, -0.002], [0.012, 0.37, 0.004]]);
    this.add(limb(line, 20, 8, (t) => 0.0052 * (1 - 0.62 * t)), this.bark, this.tree);
    const rng = this.G.rng, green = new THREE.Color('#9fca94'), pale = new THREE.Color('#c9d79a'), p = new THREE.Vector3();
    for (let i = 0; i < 9; i++) {
      const t = 0.36 + (0.64 * i) / 8, piv = new THREE.Group(), leaf = new THREE.Mesh(leafGeometry(0.07, 0.021), this.mat(THREE.MeshStandardMaterial, { color: green.clone().lerp(pale, rng()), roughness: 0.75, side: THREE.DoubleSide }));
      piv.position.copy(line.getPointAt(Math.min(1, t), p)); piv.rotation.y = i * 2.4;
      leaf.rotation.z = i === 8 ? -0.15 : -(0.85 + 0.3 * rng()); leaf.scale.setScalar(1 - 0.4 * (i / 8));
      piv.add(leaf); this.tree.add(piv);
    }
    this.focusOffset = 0.1;
    this.focusLocal.y = this.baseY + this.focusOffset;
  }

  growTree(T) {
    const G = this.G, rng = G.rng, color = (c) => new THREE.Color(c);
    this.potGroup.visible = false; this.noStand = true; this.stand.visible = false; this.ped = null;
    this.body.visible = false; this.dust = null;
    this.root.add(this.tree);
    const trunk = curveThrough(T.trunk), wide = (t) => T.r * (1 - 0.6 * t) + T.r * 0.75 * Math.exp(-t * 17);
    this.add(limb(trunk, 40, 14, wide), this.bark, this.tree);
    // The pot's gold seams carry over as scars on the trunk, facing you.
    G.kintsugi.transfer(this, { geometry: limb(trunk, 40, 14, (t) => wide(t) * 1.012), parent: this.tree, w: 256, h: 1024, region: [0.36, 0.2, 0.28, 0.5] });
    const p = new THREE.Vector3();
    const tall = T.trunk.at(-1)[1], core = new THREE.IcosahedronGeometry(1, 2), coreMat = this.mat(THREE.MeshStandardMaterial, { color: T.bloom > 0.4 ? '#6d5257' : '#4c6b4d', roughness: 1 });
    T.crown.forEach(([x, y, z, r], i) => {
      const mass = this.add(core, coreMat, this.tree);      // a shaded heart, so the crown isn't see-through
      mass.position.set(x, y, z); mass.scale.set(r * 0.5, r * 0.36, r * 0.5);
      if (!i) return;                                       // the trunk itself reaches the first one
      // Each limb leaves the trunk well below where it is going, so it always climbs.
      const at = clamp((y - 0.16 - 0.95 * Math.hypot(x, z)) / tall, 0.36, 0.9);
      trunk.getPointAt(at, p);
      const r0 = wide(at) * 0.58, line = curveThrough([[p.x, p.y, p.z], [p.x + (x - p.x) * 0.5, p.y + (y - p.y) * 0.42, p.z + (z - p.z) * 0.5], [x, y, z]]);
      this.add(limb(line, 14, 7, (t) => r0 * (1 - 0.75 * t)), this.bark, this.tree);
    });
    // Leaves sit mostly on the outside of each mass, face outward and are lighter toward the top.
    const total = T.crown.reduce((a, c) => a + c[3] ** 2, 0), greens = ['#8cc08d', '#9dcf98', '#b6d9a0'].map(color), pinks = ['#ffd3dc', '#ffe9ec', '#fbbccb'].map(color);
    const pick = (a) => a[Math.floor(rng() * a.length)], dir = () => { const u = rng() * 2 - 1, a = rng() * Math.PI * 2, k = Math.sqrt(1 - u * u); return new THREE.Vector3(k * Math.cos(a), u, k * Math.sin(a)); };
    const geo = leafGeometry(T.size, T.size * 0.4);
    this.tree.add(leafCloud(geo, this.cloudMat, T.leaves, rng, () => {
      let w = rng() * total, c = T.crown[0];
      for (const k of T.crown) { w -= k[3] ** 2; if (w <= 0) { c = k; break; } }
      const d = dir(), k = 0.44 + 0.6 * Math.sqrt(rng()), pos = new THREE.Vector3(c[0] + d.x * c[3] * k, c[1] + d.y * c[3] * k * 0.78, c[2] + d.z * c[3] * k);
      const shade = 0.42 + 0.42 * clamp((k - 0.44) / 0.6) + 0.22 * (d.y * 0.5 + 0.5);
      return { pos, out: d.lerp(dir(), 0.28).normalize(), size: 0.65 + 0.65 * rng(), color: pick(rng() < T.bloom ? pinks : greens).clone().multiplyScalar(shade) };
    }));
    // Fallen petals around the roots.
    this.tree.add(this.petals = leafCloud(leafGeometry(0.034, 0.013), this.cloudMat, T.petals, rng, () => {
      const a = rng() * Math.PI * 2, r = 0.14 + 0.85 * Math.sqrt(rng());
      return { pos: new THREE.Vector3(Math.cos(a) * r, 0.008, Math.sin(a) * r), out: dir().multiplyScalar(0.25).add(new THREE.Vector3(0, 1, 0)).normalize(), size: 0.8 + 0.5 * rng(), color: pick(pinks).clone().multiplyScalar(0.72) };
    }));
    const shadow = contactShadow(0.8, 0.5); shadow.position.y = 0.003; this.tree.add(shadow);
    this.lookY = T.look; this.topY = T.crown[0][1];
    this.focusLocal.set(0, this.lookY, 0);
  }

  // The ring can be laid out again after the tree has grown (a headset recentre): keep its own height.
  onPlace() { if (this.lookY) this.focusLocal.set(0, this.lookY, 0); }

  updateTree(dt) {
    const G = this.G, ap = smooth(this.appear);
    const small = this.treeClass === 'sapling';
    // In the model on the table the tree keeps to the size of the others, so it doesn't hide your map.
    const model = G.phase === 'ending';
    this.modelK = damp(this.modelK ?? 1, model ? 0.5 : 1, 1.6, dt);
    if (!small) { this.tree.scale.setScalar((0.75 + 0.25 * ap) * this.modelK); this.petals.visible = !model; this.focusLocal.y = this.lookY * this.modelK; }
    this.tree.rotation.z = G.opts.reduceMotion ? 0 : Math.sin(this.t * (small ? 0.8 : 0.4)) * (small ? 0.03 : 0.008) - 0.5 * (small ? this.droop : 0);
    G.treeFocused = this.focused && !this.lost;
    if (G.treeFocused && G.clock > this.petalAt && !small) {
      this.petalAt = G.clock + 0.35;
      G.fx.burst(this.tree, { color: '#F4C7CF', count: 5, spread: 0.7, rise: -0.15, life: 3.2, size: 0.03, pos: [0, this.topY - 0.25, 0.25], toward: [0, 0, 0.35], additive: false, opacity: 0.9 });
    }
  }

  lookTargets() {
    const t = super.lookTargets();
    if (this.lost) { t.alpha = 0.6; t.sat = 0.05; }
    return t;
  }
}
