// Small helpers for textures painted on a canvas.
import * as THREE from 'three';

export function canvasTex(w, h, { mips = true } = {}) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d'), tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = mips; tex.minFilter = mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  return { canvas, ctx, tex, update() { tex.needsUpdate = true; } };
}

// A soft round light, added over whatever is behind it. It leaves the picture's line mask alone.
let glowT = null;
export function glowTexture() {
  if (glowT) return glowT;
  const { ctx, tex } = canvasTex(128, 128), g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) { const t = i / 10; g.addColorStop(t, `rgba(255,255,255,${(Math.pow(1 - t, 2.4)).toFixed(3)})`); }
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); return (glowT = tex);
}
export function glowMat(colour, opacity = 1, extra = {}) {
  return { map: glowTexture(), color: colour, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, ...extra };
}
export function glow(colour, size, opacity = 1) { const s = new THREE.Sprite(new THREE.SpriteMaterial(glowMat(colour, opacity))); s.scale.setScalar(size); return s; }
