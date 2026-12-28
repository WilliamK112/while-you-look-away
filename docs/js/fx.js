// Tiny particle bursts: warm motes when a call is answered, likes, water, petals, smoke.
import * as THREE from 'three';
import { glowTexture } from './aging.js';

export function createFx(G) {
  const live = [];
  const sparkMat = (o) => new THREE.PointsMaterial({ map: glowTexture(), transparent: true, opacity: 0, depthWrite: false, sizeAttenuation: true, toneMapped: false, ...o });
  // One unseen speck keeps this shader alive; without it every burst would compile it again.
  const keep = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)), sparkMat());
  keep.visible = false; G.scene.add(keep);

  function burst(parent, o = {}) {
    const {
      color = '#ffffff', count = 20, spread = 0.2, rise = 0.2, life = 1.5, size = 0.03,
      pos = [0, 0, 0], gravity = 0, drift = 0.06, additive = true, toward = null, opacity = 1, jitter = 0,
    } = o;
    const n = Math.max(1, G.opts.reduceMotion ? Math.ceil(count / 3) : count);
    const p = new Float32Array(n * 3), vel = new Float32Array(n * 3), delay = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, r = Math.cbrt(Math.random()) * spread * 0.5, y = (Math.random() - 0.5) * spread * 0.5;
      p[i * 3] = pos[0] + Math.cos(a) * r; p[i * 3 + 1] = pos[1] + y; p[i * 3 + 2] = pos[2] + Math.sin(a) * r;
      vel[i * 3] = Math.cos(a) * drift * (0.4 + Math.random());
      vel[i * 3 + 1] = rise / life * (0.6 + Math.random() * 0.8);
      vel[i * 3 + 2] = Math.sin(a) * drift * (0.4 + Math.random());
      if (toward) { vel[i * 3] += toward[0]; vel[i * 3 + 1] += toward[1]; vel[i * 3 + 2] += toward[2]; }
      delay[i] = Math.random() * jitter;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const mat = sparkMat({ color: new THREE.Color(color), size, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    const pts = new THREE.Points(geo, mat);
    pts.raycast = () => {};
    pts.frustumCulled = false;
    parent.add(pts);
    live.push({ pts, vel, delay, life: life + jitter, t: 0, gravity, n, opacity });
  }

  function update(dt) {
    for (let k = live.length - 1; k >= 0; k--) {
      const s = live[k];
      s.t += dt;
      const p = s.pts.geometry.attributes.position.array;
      for (let i = 0; i < s.n; i++) {
        if (s.t < s.delay[i]) continue;
        s.vel[i * 3 + 1] -= s.gravity * dt;
        p[i * 3] += s.vel[i * 3] * dt; p[i * 3 + 1] += s.vel[i * 3 + 1] * dt; p[i * 3 + 2] += s.vel[i * 3 + 2] * dt;
      }
      s.pts.geometry.attributes.position.needsUpdate = true;
      const u = s.t / s.life;
      s.pts.material.opacity = s.opacity * (u < 0.12 ? u / 0.12 : Math.max(0, 1 - (u - 0.12) / 0.88) ** 1.5);
      if (s.t >= s.life) {
        s.pts.parent && s.pts.parent.remove(s.pts);
        s.pts.geometry.dispose(); s.pts.material.dispose();
        live.splice(k, 1);
      }
    }
  }

  return { burst, update };
}
