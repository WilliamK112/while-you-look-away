// A horse at full gallop. One shape; the legs, the mane and the tail are moved by the graphics card,
// so a whole herd costs no more than one of them.
import * as THREE from 'three';
import { Build, v3 } from './shape.js';
import { PART } from './parts.js';
import { mulberry32 } from './util.js';

const TAU = Math.PI * 2;
// tag: 1 left fore, 2 right fore, 3 left hind, 4 right hind, 5 tail, 6 mane. It faces -z and stands on y = 0.
export function horse({ hide = '#f4f1ea', mane = '#dcd6cb', hoof = '#4a4340', saddle = null, fine = 1 } = {}) {
  const B = new Build(), r = mulberry32(5), n = Math.round(12 * fine), tag = (k, fn) => { B.tag = k; fn(); B.tag = 0; }; B.tags = [];
  B.use(hide, PART.fur).sweep([v3(0, 1.2, 0.7), v3(0, 1.2, 0.5), v3(0, 1.135, 0.12), v3(0, 1.12, -0.22), v3(0, 1.17, -0.5), v3(0, 1.28, -0.66)], [0.12, 0.25, 0.25, 0.27, 0.245, 0.15], n, { sub: 3, wide: 0.86 });
  B.sweep([v3(0, 1.2, -0.5), v3(0, 1.42, -0.74), v3(0, 1.64, -0.93), v3(0, 1.77, -1.0)], [0.21, 0.155, 0.112, 0.1], n, { sub: 3, wide: 0.72 });
  B.sweep([v3(0, 1.81, -0.95), v3(0, 1.755, -1.09), v3(0, 1.64, -1.25), v3(0, 1.555, -1.355)], [0.092, 0.1, 0.066, 0.056], n, { sub: 3, wide: 0.78 }); B.ball(0, 1.68, -1.06, 0.085, { sx: 0.8, sz: 1.2, seg: 10 });
  for (const s of [-1, 1]) { B.use(hide).sweep([v3(s * 0.045, 1.86, -0.94), v3(s * 0.062, 1.93, -0.945), v3(s * 0.05, 2.0, -0.965)], [0.026, 0.03, 0.004], 7, { sub: 2, wide: 0.6 }).use('#1c181a').ball(s * 0.078, 1.765, -1.1, 0.019, { sx: 0.6, seg: 8 }).use('#8a7a74').ball(s * 0.032, 1.57, -1.395, 0.013, { seg: 6 }); }
  B.use('#c9bfb4').ball(0, 1.545, -1.375, 0.047, { sx: 0.9, seg: 10 });
  const leg = (k, s, pts, rad) => tag(k, () => { B.use(hide, PART.fur).sweep(pts.map(([x, y, z]) => v3(s * x, y, z)), rad, 9, { sub: 2, wide: 0.88 }); const [x, , z] = pts[pts.length - 1]; B.use(hoof).at(s * x, 0, z - 0.035, 0, () => B.lathe([[0.001, 0], [0.066, 0.002], [0.062, 0.03], [0.047, 0.1], [0.001, 0.11]], 10, { flat: 1.15 })); });
  for (const s of [-1, 1]) { leg(s < 0 ? 1 : 2, s, [[0.12, 1.12, -0.5], [0.135, 0.84, -0.5], [0.13, 0.56, -0.5], [0.13, 0.32, -0.49], [0.13, 0.15, -0.5], [0.13, 0.08, -0.53]], [0.125, 0.085, 0.06, 0.04, 0.048, 0.046]); leg(s < 0 ? 3 : 4, s, [[0.12, 1.15, 0.5], [0.14, 0.86, 0.42], [0.135, 0.6, 0.57], [0.13, 0.33, 0.55], [0.13, 0.15, 0.53], [0.13, 0.08, 0.5]], [0.19, 0.125, 0.062, 0.043, 0.05, 0.047]); }
  // mane and tail: long locks, flying
  tag(6, () => { for (let i = 0; i < 15; i++) { const t = i / 14, o = v3((i % 2 ? 1 : -1) * 0.012, 1.86 - t * 0.5, -0.9 + t * 0.44), l = 0.24 + 0.14 * Math.sin(t * 3) + r() * 0.06; B.use(i % 3 ? mane : hide).sweep([o, o.clone().add(v3((r() - 0.5) * 0.07, 0.06, l * 0.45)), o.clone().add(v3((r() - 0.5) * 0.14, -0.02 - r() * 0.06, l))], [0.03, 0.036, 0.004], 5, { sub: 2, wide: 0.5 }); } B.use(mane).sweep([v3(0, 1.88, -0.96), v3(0.01, 1.87, -1.06), v3(0.015, 1.78, -1.14)], [0.028, 0.026, 0.004], 6, { sub: 2 }); });
  tag(5, () => { for (let i = 0; i < 9; i++) { const a = i * 2.4, q = i ? 0.025 : 0, x = Math.cos(a) * q, y = Math.sin(a) * q, l = 0.95 + r() * 0.3; B.use(i % 3 ? mane : hide).sweep([v3(x, 1.27 + y, 0.7), v3(x * 2.4, 1.36 + y * 2, 0.92), v3(x * 5, 1.24 + y * 4.5, 0.7 + l * 0.7), v3(x * 4, 0.98 + y * 4, 0.72 + l)], [0.032, 0.045, 0.045, 0.004], 6, { sub: 3, wide: 0.7 }); } });
  if (saddle) { B.use(saddle, PART.cloth).sheet((u, v) => { const a = (u - 0.5) * 2.5; return v3(Math.sin(a) * 0.272, 1.13 + Math.cos(a) * 0.3 - (Math.abs(a) > 1 ? (Math.abs(a) - 1) * 0.16 : 0), -0.24 + v * 0.54); }, 14, 2, 0.02, 1, 1).use('#7a4a30').ball(0, 1.42, 0.02, 0.17, { sy: 0.42, sz: 1.35, seg: 12 }).sweep([v3(-0.1, 1.44, -0.2), v3(0, 1.54, -0.23), v3(0.1, 1.44, -0.2)], [0.03, 0.035, 0.03], 7, { sub: 2 }).use('#5a3428').sweep([v3(0.06, 1.62, -1.24), v3(0.16, 1.5, -0.9), v3(0.09, 1.48, -0.42)], [0.008, 0.008, 0.008], 5, { sub: 3 }).sweep([v3(-0.06, 1.62, -1.24), v3(-0.16, 1.5, -0.9), v3(-0.09, 1.48, -0.42)], [0.008, 0.008, 0.008], 5, { sub: 3 }).at(0, 1.67, -1.2, 0, () => B.hoop(0.072, 0, 0.009, 12), 1, -0.75); }
  const g = B.geo(); g.setAttribute('aTag', new THREE.Float32BufferAttribute(B.tags, 1)); return g;
}
// ph: where in the stride. k: 0 standing, 1 flat out.
export const GALLOP = `
void turnX(inout vec3 p, inout vec3 n, vec2 o, float a){ float c = cos(a), s = sin(a); vec2 q = p.yz - o; p.yz = o + vec2(q.x * c - q.y * s, q.x * s + q.y * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); }
void gallop(inout vec3 p, inout vec3 n, float tag, float ph, float k){
  if (tag > 0.5 && tag < 4.5) {
    bool fore = tag < 2.5; float o = ph + (fore ? 0.0 : 2.6) + (tag == 2.0 || tag == 4.0 ? 0.75 : 0.0), a = sin(o) * (fore ? 0.78 : 0.7) + (fore ? 0.1 : -0.06), f = max(0.0, cos(o)); vec2 hip = fore ? vec2(1.06, -0.5) : vec2(1.08, 0.46), knee = fore ? vec2(0.56, -0.5) : vec2(0.6, 0.57);
    float low = smoothstep(knee.x + 0.09, knee.x - 0.09, p.y), hoof = smoothstep(0.2, 0.1, p.y), up = smoothstep(hip.x + 0.08, hip.x - 0.22, p.y); vec3 q = p, m = n;
    turnX(q, m, vec2(0.13, fore ? -0.5 : 0.52), (fore ? -0.9 : -0.5) * f * k * hoof); turnX(q, m, knee, (fore ? -1.75 : 1.05) * f * k * low); turnX(q, m, hip, a * k * up); p = q; n = normalize(m);
  } else if (tag > 4.5 && tag < 5.5) { float u = clamp((p.z - 0.7) / 1.1, 0.0, 1.0); p.y += u * (0.16 * k * sin(ph - u * 3.2) + 0.12 * k) - (1.0 - k) * u * u * 0.85; p.z -= (1.0 - k) * u * 0.75; p.x += u * 0.09 * sin(ph * 0.5 + u * 4.0 + uTime); }
  else if (tag > 5.5) { float u = clamp((p.z + 0.98) * 1.6 + (1.86 - p.y) * -0.4, 0.0, 1.0); p.y += k * 0.05 * sin(ph + p.y * 9.0) - (1.0 - k) * 0.12 * u; p.x += 0.03 * sin(ph * 0.7 + p.y * 13.0) * (0.4 + k); }
  float nod = 0.075 * k * sin(ph + 0.9); if (p.z < -0.45 && (tag < 0.5 || tag > 5.5)) { vec3 q = p, m = n; turnX(q, m, vec2(1.15, -0.4), nod * -1.3 * smoothstep(-0.45, -0.8, p.z)); p = q; n = m; }
  vec3 q = p, m = n; turnX(q, m, vec2(1.1, 0.0), 0.075 * k * sin(ph + 2.2)); p = q; n = m; p.y += k * (0.09 * sin(ph + 0.5) + 0.05);
}`;
