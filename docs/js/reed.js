// A reed: a thin stem that gives way, long leaves that hang where they bend, and a plume of silk on top.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { lerp, mulberry32 } from './util.js';

// One plume, drawn hair by hair: (X, Y) is where it leaves the stem, k how big, and it leans with the wind.
function plume(x, r, X, Y, k) {
  const axis = (u) => [X + (26 * u + 58 * u * u * u) * k, Y - (452 * u - 26 * u * u * u) * k]; x.lineCap = 'round';
  x.strokeStyle = 'rgba(206,184,142,0.95)'; x.lineWidth = Math.max(1.2, 4.2 * k); x.beginPath(); for (let i = 0; i <= 20; i++) x.lineTo(...axis(i / 20)); x.stroke();
  for (let i = 0; i < 46; i++) {
    const u = 0.03 + 0.95 * (i / 45), [a, b] = axis(u), side = i % 2 ? 1 : -1, len = (34 + 104 * Math.pow(Math.sin(Math.PI * (0.16 + 0.8 * u)), 1.2) * (1 - 0.45 * u)) * k * (0.8 + 0.4 * r()), c = [a + side * len * 0.2 + 10 * k, b - len * 0.62], e = [a + side * len * 0.42 + len * 0.42, b - len * (0.5 - 0.42 * r())], at = (t) => { const m = 1 - t; return [m * m * a + 2 * m * t * c[0] + t * t * e[0], m * m * b + 2 * m * t * c[1] + t * t * e[1]]; };
    x.strokeStyle = 'rgba(214,194,154,0.85)'; x.lineWidth = Math.max(0.8, 1.7 * k); x.beginPath(); for (let j = 0; j <= 8; j++) x.lineTo(...at(j / 8)); x.stroke();
    for (let j = 0, n = Math.round(30 * Math.sqrt(k)); j < n; j++) { const t = 0.12 + 0.9 * (j / n), [p, q] = at(Math.min(1, t)), h = (9 + 17 * r()) * k, d = -1.25 + side * 0.55 + (r() - 0.5) * 1.5 + 0.9 * t, g = 214 + 41 * r(); x.strokeStyle = `rgba(${g},${g * 0.965},${g * 0.88},${0.55 + 0.4 * r()})`; x.lineWidth = Math.max(0.7, (1.1 + 0.9 * r()) * k); x.beginPath(); x.moveTo(p, q); x.quadraticCurveTo(p + Math.cos(d) * h * 0.6, q + Math.sin(d) * h * 0.6, p + Math.cos(d + 0.5) * h, q + Math.sin(d + 0.5) * h); x.stroke(); }
  }
}
const sheet = (w, h, fn) => { let t = null; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), mulberry32(77)); t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; }; };
export const plumeSheet = sheet(256, 512, (x, r) => plume(x, r, 92, 508, 1));
// A whole clump at once, for the ones too far away to walk through.
export const clumpSheet = sheet(1024, 1024, (x, r) => {
  const list = Array.from({ length: 13 }, (_, i) => [130 + (i * 5 % 13) * 58 + r() * 30, 0.74 + 0.26 * r(), r()]).sort((a, b) => b[1] - a[1]);
  for (const [X, k, q] of list) {
    const H = 720 * k, top = [X + 46 + 60 * q, 1020 - H], at = (u) => [X + (top[0] - X) * u * u, 1024 - H * u], tone = 0.72 + 0.28 * r(), leafy = `rgb(${190 * tone | 0},${158 * tone | 0},${104 * tone | 0})`;
    x.strokeStyle = leafy; x.lineWidth = 5; x.beginPath(); for (let i = 0; i <= 14; i++) x.lineTo(...at(i / 14)); x.stroke(); x.fillStyle = leafy;
    for (let i = 0; i < 8; i++) { const [a, b] = at(0.1 + 0.1 * i), s = i % 2 ? 1 : -1, L = 130 + 90 * r(), e = [a + s * L * 0.8 + 40, b - L * (0.35 - 0.5 * r())], c = [a + s * L * 0.3, b - L * 0.85]; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(c[0], c[1], ...e); x.quadraticCurveTo(c[0] + 3, c[1] + 15, a, b + 9); x.fill(); }
    plume(x, r, top[0], top[1] + 6, 0.52 + 0.1 * q);
  }
});

// kinds of reed for the eye that stands among them. sway: how far each part gives way; colour red over 0.97 marks the silk.
export function reedGeometry(seed, { h = 2.7, segs = 6, leaves = 7, cuts = 6, lean = 0.34 } = {}) {
  const B = new Build(), r = mulberry32(seed), stem = (u) => v3(lean * u * u, h * u * (1 - 0.03 * u), 0.05 * Math.sin(u * 3)), T0 = v3(0, 0, 1);
  { const base = B.p.length / 3; for (let i = 0; i <= segs; i++) { const u = i / segs, p = stem(u), w = lerp(0.0072, 0.0034, u); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; B.vert(v3(p.x + Math.cos(a) * w, p.y, p.z + Math.sin(a) * w), v3(Math.cos(a), 0.2, Math.sin(a)), u, k / 3, [0.8, 0.66, 0.42], u * u); } } for (let i = 0; i < segs; i++) for (let k = 0; k < 3; k++) { const a = base + i * 3 + k, b = base + i * 3 + ((k + 1) % 3); B.i.push(a, a + 3, b, b, a + 3, b + 3); } }
  for (let n = 0; n < leaves; n++) {
    const u = 0.12 + 0.66 * (n / Math.max(1, leaves - 1)) + 0.05 * r(), p = stem(u), a = n * 2.6 + r() * 0.9, out = v3(Math.cos(a) * 0.8 + 0.35, 0, Math.sin(a) * 0.8), L = 0.5 + 0.42 * r(), w = 0.0065 + 0.0055 * r(), side = out.clone().cross(v3(0, 1, 0)).normalize(), t = 0.72 + 0.34 * r(), base = B.p.length / 3; out.normalize();
    for (let i = 0; i <= cuts; i++) { const q = i / cuts, c = v3(p.x, p.y, p.z).addScaledVector(out, L * (0.14 * q + 0.72 * q * q)).add(v3(0, L * (1.15 * q - 1.28 * q * q), 0)), k = w * Math.pow(Math.sin(Math.PI * (0.2 + 0.8 * q)), 0.8); for (const e of [-1, 1]) B.vert(c.clone().addScaledVector(side, e * k), v3(out.x * 0.5, 0.8, out.z * 0.5).normalize(), q, e, [0.78 * t, 0.66 * t, 0.4 * t], u * u + q * q * 0.3); }
    for (let i = 0; i < cuts; i++) { const j = base + i * 2; B.i.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); }
  }
  const cut = B.i.length;
  { const top = stem(1), W = 0.17, H = 0.66; for (const turn of [0, 1.15]) { const base = B.p.length / 3, d = v3(Math.cos(turn), 0, Math.sin(turn)); for (let i = 0; i <= 3; i++) { const q = i / 3; for (const e of [0, 1]) { const x = (e - 0.36) * W * 2, c = top.clone().addScaledVector(d, x).add(v3(0.1 * q * q, H * q * (1 - 0.1 * q) - 0.03, 0)); B.vert(c, T0.clone().lerp(v3(0, 1, 0), 0.4).normalize(), e, q, [1, 1, 1], 1 + 0.5 * q); } } for (let i = 0; i < 3; i++) { const j = base + i * 2; B.i.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } } }
  const G = B.geo(); G.addGroup(0, cut, 0); G.addGroup(cut, B.i.length - cut, 1); return G;
}
// What a reed is made of. Silk in the light of the season, straw below it.
const TONE = `
  float g = ageAt(vW.z), cov = 1.0, deep = length(vW - uEye); vec3 straw = mix(mix(vec3(0.52, 0.66, 0.3), vec3(0.93, 0.72, 0.36), smoothstep(0.9, 2.0, g)), vec3(0.72, 0.7, 0.66), smoothstep(2.3, 2.95, g)), silk = mix(mix(vec3(0.7, 0.5, 0.48), vec3(1.0, 0.9, 0.72), smoothstep(0.9, 2.0, g)), vec3(0.97, 0.97, 1.0), smoothstep(2.3, 2.95, g));`;
const SILK = `vec4 t = texture(uSilk, vUv); vec2 dx = dFdx(vUv) * vec2(256.0, 512.0), dy = dFdy(vUv) * vec2(256.0, 512.0); float lod = max(0.0, 0.5 * log2(max(dot(dx, dx), dot(dy, dy)))), al = t.a * (1.0 + 0.34 * lod); cov = clamp((al - 0.36) / max(fwidth(al), 0.001) + 0.5, 0.0, 1.0); if (cov < 0.05) discard; col = silk * (0.74 + 0.3 * t.r); dens = 0.16 + 0.3 * (1.0 - t.r); lit = 0.35; glow = vec3(0.10, 0.12, 0.18) * uNight;`;
const STRAW = 'col = vC * straw * 1.35; lit = 0.6; line = smoothstep(0.75, 1.0, abs(vUv.y)) * 0.35;';
export const REED = `${TONE}
  if (vK > 0.5) { ${SILK} }
  else { ${STRAW} }`;
// Among them: the light stays up in the silk, and the feet of the reeds stand in the dark. What is farther off is dimmer.
export const AMONG = {
  silk: `${TONE} ${SILK} air = max(air, 0.5 * (1.0 - exp(-max(0.0, deep - 3.0) * 0.07)));`,
  straw: `${TONE} ${STRAW} float up = smoothstep(-0.1, 2.0, vW.y); col *= mix(vec3(1.0), mix(vec3(0.16, 0.21, 0.38), vec3(0.98, 0.97, 0.98), up * up), uNight); line = 0.0; lineK = 0.16; air = max(air, 0.72 * (1.0 - exp(-max(0.0, deep - 1.5) * 0.12)));`,
};
