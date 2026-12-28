// The shared visual language of aging: desaturate, grey out, thin out, and the ghost tint.
import * as THREE from 'three';

export function agingUniforms() {
  return { uSat: { value: 1 }, uFade: { value: 0 }, uGhost: { value: 0 }, uAlpha: { value: 1 } };
}

// Any built-in lit or basic material, with the aging terms injected after the colour is final
// (before tone mapping and fog), so fog and tone mapping still behave.
export function agedMaterial(Kind, params, uniforms) {
  const m = new Kind({ transparent: true, ...params });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = 'uniform float uSat;\nuniform float uFade;\nuniform float uGhost;\nuniform float uAlpha;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `#include <opaque_fragment>
        float agedL = dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114));
        gl_FragColor.rgb = mix(vec3(agedL), gl_FragColor.rgb, uSat);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.34, 0.35, 0.38) * (0.55 + agedL), uFade);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.55, 0.63, 0.80) * (0.35 + agedL * 0.8), uGhost);
        gl_FragColor.a *= uAlpha;`);
  };
  m.customProgramCacheKey = () => 'aged';
  return m;
}

export function canvasTex(w, h, { srgb = true, mips = true } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (!mips) { tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter; }
  return { canvas, ctx, tex, w, h, update() { tex.needsUpdate = true; } };
}

let glowTex = null;
export function glowTexture() {
  if (glowTex) return glowTex;
  const { ctx, tex } = canvasTex(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  glowTex = tex;
  return tex;
}

export function glowSprite(color, size, opacity = 1) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color: new THREE.Color(color), transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  s.userData.base = opacity;
  return s;
}

let shadowTex = null;
export function contactShadow(radius, opacity = 0.55) {
  if (!shadowTex) {
    const { ctx, tex } = canvasTex(128, 128);
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(0,0,0,0.9)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.35)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    shadowTex = tex;
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false, toneMapped: false }),
  );
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = -1;
  return m;
}

// Wire outline shown when something is lost or a ghost: "only the edges remain".
export function outlineOf(mesh, color = '#cfd8ee', threshold = 25) {
  const lines = new THREE.LineSegments(
    new THREE.EdgesGeometry(mesh.geometry, threshold),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false }),
  );
  lines.raycast = () => {};
  mesh.add(lines);
  return lines;
}

// A flat, unlit text card (labels, tags). Returns { mesh, draw(text) }.
export function textCard(w, h, pxPerM, drawFn, { depthTest = true, opacity = 1 } = {}) {
  const ct = canvasTex(Math.round(w * pxPerM), Math.round(h * pxPerM));
  const mat = new THREE.MeshBasicMaterial({ map: ct.tex, transparent: true, opacity, depthWrite: false, depthTest, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  const draw = (...args) => { ct.ctx.clearRect(0, 0, ct.w, ct.h); drawFn(ct.ctx, ct.w, ct.h, ...args); ct.update(); };
  return { mesh, draw, ct };
}
