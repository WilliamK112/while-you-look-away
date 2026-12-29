// Words, written on the picture itself: ink with a halo of paper round it, gold at night. They hang
// in the world, so they work the same on a screen and in a headset, and they are never covered.
import * as THREE from 'three';
import { U } from './paint.js';
import { faces, lang } from './text.js';
import { clamp, damp, deg, rad, angleDiff, balance, FONTS } from './util.js';

const STYLE = {
  caption: { px: 46, dist: 2, max: 760 }, talk: { px: 50, dist: 2, max: 760, italic: true }, hint: { px: 42, dist: 2, max: 980, italic: true },
  center: { px: 56, dist: 2, max: 1080 }, title: { px: 70, dist: 2.4, max: 1300 }, find: { px: 44, dist: 2, max: 700, seal: true },
};
export function createCaptions(G) {
  const panels = [], e = new THREE.Vector3(), f = new THREE.Vector3(), p = new THREE.Vector3(), camQ = new THREE.Quaternion(), { engine, scene, camera } = G;
  const cardMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false });
  // One unseen card keeps this shader alive; without it every line of text would compile it again.
  const keep = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), cardMat(new THREE.CanvasTexture(document.createElement('canvas')))); keep.visible = false; scene.add(engine.layerOf(keep, 3));

  function gaze() { camera.getWorldPosition(e); camera.getWorldDirection(f); camera.getWorldQuaternion(camQ); return { yaw: deg(Math.atan2(f.x, -f.z)), pitch: deg(Math.asin(clamp(f.y, -1, 1))) }; }
  const angles = (q) => { const dx = q.x - e.x, dy = q.y - e.y, dz = q.z - e.z; return { yaw: deg(Math.atan2(dx, -dz)), pitch: deg(Math.atan2(dy, Math.hypot(dx, dz))) }; };
  // Half the width, in degrees, of what fits on the screen.
  const reach = () => (engine.inXR() ? 34 : deg(Math.atan(Math.tan(rad(engine.naturalFov() / 2)) * camera.aspect)));
  // Leaning in narrows the view; the words shrink with it, so they stay the same size on the screen.
  const zoom = () => (engine.inXR() ? 1 : Math.tan(rad(camera.fov / 2)) / Math.tan(rad(engine.naturalFov() / 2)));

  function draw(text, st, han, dark, num, mark = '见') {
    const c = document.createElement('canvas'), ctx = c.getContext('2d'), F = faces(), rtl = lang.rtl, px = Math.round(st.px * F.k), night = dark ?? U.uNight.value > 0.5;
    const font = F.text(px, st.italic), max = engine.inXR() ? st.max : Math.min(st.max, 1000 * reach() / 24);
    ctx.font = font; ctx.direction = rtl ? 'rtl' : 'ltr'; const lines = balance(ctx, text, max), lh = px * F.line, w = Math.max(...lines.map((l) => ctx.measureText(l).width)), pad = px * 0.95, nf = `${Math.round(px * 2.1)}px ${FONTS.brush}`, nw = num ? ((ctx.font = nf), ctx.measureText(num).width) : 0, hx = (han ? px * 3.1 : 0) + (num ? nw + px * 0.7 : 0), sx = st.seal ? px * 1.25 : 0;
    c.width = Math.ceil(w + pad * 2 + hx + sx); c.height = Math.ceil(Math.max(lines.length * lh, han ? px * 3 : 0) + pad * 1.5);
    const paper = night ? '10,16,38' : '249,243,230', ink = night ? '#f3e2b2' : '#231f22';
    const put = (fn) => { ctx.shadowColor = `rgba(${paper},0.95)`; ctx.fillStyle = ink; for (const b of [px * 0.75, px * 0.75, px * 0.4, px * 0.4, px * 0.2]) { ctx.shadowBlur = b; fn(); } ctx.shadowBlur = 0; fn(); };
    ctx.direction = rtl ? 'rtl' : 'ltr'; ctx.textBaseline = 'middle'; ctx.textAlign = han ? 'left' : 'center';
    const y0 = c.height / 2 - ((lines.length - 1) * lh) / 2;
    put(() => { ctx.font = font; lines.forEach((l, i) => ctx.fillText(l, han ? pad + hx : (c.width + (rtl ? sx : -sx)) / 2, y0 + lh * i)); });
    if (han) { put(() => { ctx.font = `${px * 2.7}px ${FONTS.brush}`; ctx.fillText(han, pad * 0.6, c.height / 2 + px * 0.1); if (num) { ctx.font = nf; ctx.fillText(num, pad * 0.6 + px * 3.0, c.height / 2 + px * 0.12); } }); }
    if (st.seal) { const s = px * 0.86, x = rtl ? pad - s * 0.1 : c.width - pad - s * 0.9, y = c.height / 2 - s / 2; ctx.fillStyle = '#c5301f'; ctx.beginPath(); ctx.roundRect?.(x, y, s, s, s * 0.16); if (!ctx.roundRect) ctx.rect(x, y, s, s); ctx.fill(); ctx.fillStyle = '#fbf1de'; ctx.textAlign = 'center'; ctx.font = `${s * 0.78}px ${FONTS.brush}`; ctx.fillText(mark, x + s / 2, y + s * 0.54); }
    return c;
  }
  function spawn(text, kind, place, hold, o = {}) {
    if (!text) return null;
    const g = gaze(), st = STYLE[kind] || STYLE.caption, c = draw(text, st, o.han, o.dark, o.num, o.mark), tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const k = ((st.dist / 1000) * 0.92) * (engine.inXR() ? 0.85 : Math.min(1, reach() / 38)), mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.width * k, c.height * k), cardMat(tex)); mesh.renderOrder = 1000 + panels.length;
    scene.add(engine.layerOf(mesh, 3));
    const P = { mesh, kind, st, t: 0, hold, yaw: g.yaw, pitch: g.pitch, off: [0, 0], at: null, hw: deg(Math.atan((c.width * k) / 2 / st.dist)), hh: deg(Math.atan((c.height * k) / 2 / st.dist)), th: deg(Math.atan((c.height * k) / 2 / st.dist)) * (1 - (st.px * faces().k * 1.1) / c.height), lift: 0, key: o.key, ...place };
    if (P.off[1] !== undefined && !P.at) for (let i = 0; i < 5; i++) { const q = panels.find((x) => !x.at && x.t < x.hold && Math.abs(x.off[1] - P.off[1]) < x.hh + P.hh); if (!q) break; P.off = [P.off[0], q.off[1] + (q.hh + P.hh) * 0.86]; }
    // One line at a time in one place: what stood there goes first.
    if (!P.at) for (const q of panels) if (!q.at && q.t >= q.hold && Math.abs(q.off[1] - P.off[1]) < q.hh + P.hh) { q.t = Math.max(q.t, q.hold + 0.36); P.t = Math.min(P.t, (q.t - q.hold - 0.8) * 0.8); }
    panels.push(P); if (panels.length > 7) kill(panels[0]); position(P); return P;
  }
  function position(P) {
    const y = rad(P.yaw), q = rad(P.pitch), d = P.st.dist; P.mesh.position.set(e.x + Math.sin(y) * Math.cos(q) * d, e.y + Math.sin(q) * d, e.z - Math.cos(y) * Math.cos(q) * d);
    P.mesh.scale.setScalar(zoom()); if (engine.inXR()) P.mesh.lookAt(e); else P.mesh.quaternion.copy(camQ);
  }
  function kill(P) { const i = panels.indexOf(P); if (i >= 0) panels.splice(i, 1); scene.remove(P.mesh); P.mesh.material.map.dispose(); P.mesh.material.dispose(); P.mesh.geometry.dispose(); }
  const only = (key) => { if (key) for (const q of [...panels]) if (q.key === key) q.hold = Math.min(q.hold, q.t); };
  const low = () => (engine.inXR() ? -15 : -engine.naturalFov() * 0.33);

  function update(dt) {
    const g = gaze(), xr = engine.inXR(), z = zoom(), hw = deg(Math.atan(Math.tan(rad(reach())) * z));
    // While the row of found words shows, the lines at the foot of the picture stand above it.
    const rim = xr ? 0 : G.wall?.rim ?? 0, foot = rim ? deg(Math.atan(Math.tan(rad(engine.naturalFov() / 2)) * (1 - 2 * rim))) + 0.5 : -90; let lift = 0; for (const P of panels) if (!P.at && P.off[1] < 0) lift = Math.max(lift, foot + P.th - P.off[1]);
    for (let i = panels.length - 1; i >= 0; i--) {
      const P = panels[i]; P.t += dt; P.mesh.material.opacity = Math.min(clamp(P.t / 0.45), clamp((P.hold + 0.8 - P.t) / 0.8)) * (P.dim ?? 1);
      if (P.at) {                                     // beside the thing it speaks of, but always on the screen
        const a = angles(typeof P.at === 'function' ? P.at(p) : P.at), dy = angleDiff(a.yaw, g.yaw), lim = Math.max(2 * z, hw - (P.hw + 2) * z), v = xr ? 24 : camera.fov / 2 - (P.hh * 1.3 + 1) * z;
        const y = g.yaw + clamp(dy, -lim, lim), q = g.pitch + clamp(a.pitch + (P.up ?? -7) * z - g.pitch, -v, v); const k = P.t < dt * 1.5 ? 1 : 1 - Math.exp(-14 * dt); P.yaw += angleDiff(y, P.yaw) * k; P.pitch += (q - P.pitch) * k;
      } else if (xr) { const dy = angleDiff(g.yaw + P.off[0], P.yaw); if (Math.abs(dy) > 10) P.yaw += dy * (1 - Math.exp(-2.5 * dt)); P.pitch = damp(P.pitch, clamp(g.pitch, -25, 25) + P.off[1], 1.6, dt); } else { P.lift = P.off[1] < 0 ? (P.t <= dt * 1.5 ? lift : damp(P.lift, lift, 7, dt)) : 0; P.yaw = g.yaw + P.off[0] * z; P.pitch = g.pitch + (P.off[1] + P.lift) * z; }
      position(P); if (P.t > P.hold + 0.8) kill(P);
    }
  }
  return {
    update, spawn, only,
    near: (at, text, hold = 3.4, o = {}) => { only(o.key); return spawn(text, o.kind || 'caption', { at, up: o.up }, hold, o); },
    center: (text, hold = 3.6, o = {}) => { only(o.key); return spawn(text, o.kind || 'center', { off: [0, o.off ?? low()] }, hold, o); },
    hint: (text, hold = 5) => { only('hint'); return spawn(text, 'hint', { off: [0, low() * 1.12] }, hold, { key: 'hint' }); },
    title: (text, han, hold = 4.2, dark = undefined, num = '') => { for (const q of panels) q.hold = Math.min(q.hold, q.t); return spawn(text, 'title', { off: [0, engine.inXR() ? 9 : engine.naturalFov() * 0.2] }, hold, { han, dark, num }); },
    clear: () => { while (panels.length) kill(panels[0]); }, get busy() { return panels.some((q) => q.kind !== 'find' && q.t < q.hold); },
  };
}
