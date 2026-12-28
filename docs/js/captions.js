// In-world text (works the same on screen and in a headset): captions, whispers with arrows,
// phone notifications, act titles and hints. Serif, white on a soft dark card, never occluded.
// In a headset text stands upright and faces you; on a flat screen it lies flat on the screen,
// so nothing is ever skewed, and side captions are kept inside whatever window you have.
import * as THREE from 'three';
import { clamp, damp, deg, rad, angleDiff, wrapText, roundRect, FONTS } from './util.js';

const STYLE = {
  caption: { font: `{px}px ${FONTS.serif}`, px: 52, color: '#fbf6ee', bg: 'rgba(10,12,24,0.62)', dist: 1.5, max: 900 },
  call: { font: `{px}px ${FONTS.serif}`, px: 54, color: '#ffe3d6', bg: 'rgba(40,18,22,0.62)', dist: 1.5, max: 900 },
  whisper: { font: `italic {px}px ${FONTS.serif}`, px: 46, color: '#e8e2f6', bg: 'rgba(10,12,24,0.5)', dist: 1.5, max: 820 },
  hint: { font: `italic {px}px ${FONTS.serif}`, px: 46, color: '#fff4dc', bg: 'rgba(10,12,24,0.5)', dist: 1.6, max: 900 },
  center: { font: `{px}px ${FONTS.serif}`, px: 56, color: '#fbf6ee', bg: 'rgba(10,12,24,0.45)', dist: 1.7, max: 1000 },
  title: { font: `{px}px ${FONTS.serif}`, px: 104, sub: `italic {px}px ${FONTS.serif}`, subPx: 48, color: '#fff8ec', bg: null, dist: 2.3, max: 1200 },
  notif: { font: `500 {px}px ${FONTS.sans}`, px: 34, color: '#0d1422', bg: 'rgba(236,246,255,0.94)', dist: 1.35, max: 640, radius: 26 },
};

export function createCaptions(G) {
  const panels = [];
  const e = new THREE.Vector3(), f = new THREE.Vector3(), p = new THREE.Vector3(), camQ = new THREE.Quaternion();
  const cardMat = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  // One unseen card keeps this shader alive; without it every line of text would compile it again.
  const keep = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), cardMat(new THREE.CanvasTexture(document.createElement('canvas'))));
  keep.visible = false; G.scene.add(keep);

  function gaze() {
    G.camera.getWorldPosition(e);
    G.camera.getWorldDirection(f);
    G.camera.getWorldQuaternion(camQ);
    return { yaw: deg(Math.atan2(f.x, -f.z)), pitch: deg(Math.asin(clamp(f.y, -1, 1))) };
  }
  function yawPitchOf(thing) {
    thing.focusWorld(p);
    const dx = p.x - e.x, dy = p.y - e.y, dz = p.z - e.z;
    return { yaw: deg(Math.atan2(dx, -dz)), pitch: deg(Math.atan2(dy, Math.hypot(dx, dz))) };
  }
  // How far to the side a caption of this width may sit and still be fully visible.
  function sideYaw(widthM, dist) {
    const half = deg(Math.atan(widthM / 2 / dist));
    if (G.engine.inXR()) return 30;
    const c = G.camera, hf = deg(Math.atan(Math.tan(rad(c.fov / 2)) * c.aspect));
    return clamp(hf - half - 3, 0, 44);
  }

  function boxCanvas(text, st, arrow, warm, max) {
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    ctx.font = st.font.replace('{px}', st.px);
    const lines = wrapText(ctx, text, max);
    const lh = st.px * 1.28;
    const tw = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const padX = st.bg ? st.px * 0.75 : 10, padY = st.bg ? st.px * 0.45 : 10;
    const arrowW = arrow ? st.px * 0.9 : 0, dot = st === STYLE.notif ? st.px * 1.1 : 0;
    c.width = Math.ceil(tw + padX * 2 + arrowW + dot);
    c.height = Math.ceil(lines.length * lh + padY * 2);
    ctx.font = st.font.replace('{px}', st.px);
    if (st.bg) {
      ctx.fillStyle = warm ? 'rgba(255,240,226,0.95)' : st.bg;
      roundRect(ctx, 0, 0, c.width, c.height, st.radius || st.px * 0.42);
      ctx.fill();
    }
    if (dot) { ctx.fillStyle = warm ? '#E8A598' : '#39a7e6'; ctx.beginPath(); ctx.arc(padX + dot * 0.32, c.height / 2, st.px * 0.32, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = st.color; ctx.textBaseline = 'middle';
    if (!st.bg) { ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = 18; }
    const x0 = padX + dot + (arrow === 'left' ? arrowW : 0);
    ctx.textAlign = st.bg ? 'left' : 'center';
    lines.forEach((l, i) => ctx.fillText(l, st.bg ? x0 : c.width / 2, padY + lh * (i + 0.5)));
    if (arrow) {
      ctx.font = `${st.px}px ${FONTS.sans}`; ctx.textAlign = 'center';
      ctx.fillText(arrow === 'left' ? '‹' : '›', arrow === 'left' ? padX + arrowW * 0.35 : c.width - padX - arrowW * 0.35, c.height / 2);
    }
    return c;
  }

  // Act titles: a large first sentence ("Twenty.") over a quieter line ("Everything is still ahead.").
  function titleCanvas(text, st) {
    const m = /^(.{2,14}?[.!?])\s+(.+)$/.exec(text);
    const head = m ? m[1] : text, sub = m ? m[2] : '';
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    const hp = sub ? st.px : Math.round(st.px * 0.7);
    ctx.font = st.font.replace('{px}', hp);
    const hw = ctx.measureText(head).width;
    let sw = 0, subLines = [];
    if (sub) {
      ctx.font = st.sub.replace('{px}', st.subPx);
      subLines = wrapText(ctx, sub, st.max);
      sw = Math.max(...subLines.map((l) => ctx.measureText(l).width));
    }
    const pad = 64, gap = sub ? st.subPx * 0.55 : 0, slh = st.subPx * 1.32;
    c.width = Math.ceil(Math.max(hw, sw) + pad * 2);
    c.height = Math.ceil(pad * 2 + hp * 1.12 + (sub ? gap + subLines.length * slh : 0));
    // A soft pool of shade, so the words also read over a tree in bloom.
    ctx.save(); ctx.translate(c.width / 2, c.height / 2); ctx.scale(c.width / 2, c.height / 2);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    for (let i = 0; i <= 8; i++) shade.addColorStop(i / 8, `rgba(8,6,16,${(0.55 * (0.5 + 0.5 * Math.cos(Math.PI * i / 8))).toFixed(3)})`);
    ctx.fillStyle = shade; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(8,6,16,0.9)'; ctx.shadowBlur = 22;
    for (let pass = 0; pass < 2; pass++) {
      ctx.fillStyle = st.color;
      ctx.font = st.font.replace('{px}', hp);
      ctx.fillText(head, c.width / 2, pad + hp * 0.56);
      if (!sub) continue;
      ctx.font = st.sub.replace('{px}', st.subPx);
      ctx.fillStyle = 'rgba(255,248,236,0.84)';
      subLines.forEach((l, i) => ctx.fillText(l, c.width / 2, pad + hp * 1.12 + gap + slh * (i + 0.5)));
    }
    return c;
  }

  // place: { yaw, pitch } fixed in the room, or { side: -1|1, pitch } = at the edge of view on that
  // side, where it stays until you have turned far enough to see the thing it speaks for.
  function spawn(text, kind, place, hold, opts = {}) {
    if (!text) return null;
    gaze();
    const st = STYLE[kind] || STYLE.caption;
    const arrow = place.side ? (place.arrow === false ? null : place.side < 0 ? 'left' : 'right') : null;
    const c = kind === 'title' ? titleCanvas(text, st) : boxCanvas(text, st, arrow, opts.warm, arrow ? 600 : st.max);   // narrow at the sides, clear of what you're looking at
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
    const scale = (st.dist / 1.5) / 1000;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(c.width * scale, c.height * scale),
      cardMat(tex));
    mesh.renderOrder = 1000 + panels.length;
    G.scene.add(mesh);
    let yaw = place.yaw, offYaw = place.offYaw || 0;
    if (place.side) {
      const g = gaze();
      offYaw = place.side * Math.min(place.max ?? 44, sideYaw(c.width * scale, st.dist));
      yaw = g.yaw + offYaw;
    }
    const half = (px) => deg(Math.atan((px * scale) / 2 / st.dist));
    const P = { mesh, kind, st, t: 0, hold, yaw, pitch: place.pitch, follow: place.follow || !!place.side, offYaw, offPitch: 0, key: opts.key, thing: place.side && place.thing, hw: half(c.width), hh: half(c.height) };
    // Never on top of words that are still being read: move down past them (notifications move up).
    const dir = kind === 'notif' ? 1 : -1;
    for (let i = 0; i < 6; i++) {
      const q = panels.find((x) => x.t < x.hold + 0.3 && Math.abs(angleDiff(x.yaw, P.yaw)) < x.hw + P.hw + 1 && Math.abs(x.pitch - P.pitch) < x.hh + P.hh + 0.6);
      if (!q) break;
      P.pitch = q.pitch + dir * (q.hh + P.hh + 1);
    }
    P.offPitch = P.pitch - gaze().pitch;
    panels.push(P);
    if (panels.length > 6) kill(panels[0]);
    position(P);
    return P;
  }

  function position(P) {
    const y = rad(P.yaw), pi = rad(P.pitch), d = P.st.dist;
    P.mesh.position.set(e.x + Math.sin(y) * Math.cos(pi) * d, e.y + Math.sin(pi) * d, e.z - Math.cos(y) * Math.cos(pi) * d);
    if (G.engine.inXR()) P.mesh.lookAt(e);
    else P.mesh.quaternion.copy(camQ);
  }

  function kill(P) {
    const i = panels.indexOf(P);
    if (i >= 0) panels.splice(i, 1);
    G.scene.remove(P.mesh);
    P.mesh.material.map.dispose(); P.mesh.material.dispose(); P.mesh.geometry.dispose();
  }

  // Near an object if it's comfortably in view; otherwise at the edge of view, with an arrow.
  function near(thing, text, { hold = 3, kind = 'caption' } = {}) {
    const g = gaze(), o = yawPitchOf(thing), d = angleDiff(o.yaw, g.yaw);
    if (Math.abs(d) <= Math.min(34, sideYaw(0.3, 1.5) + 6) && Math.abs(o.pitch - g.pitch) < 40) return spawn(text, kind, { yaw: o.yaw, pitch: o.pitch - 11 }, hold);
    return spawn(text, kind, { side: Math.sign(d || 1), pitch: g.pitch - 6, thing }, hold);
  }
  function whisper(thing, text) {
    const g = gaze(), o = yawPitchOf(thing), d = angleDiff(o.yaw, g.yaw);
    return spawn(text, 'whisper', { side: Math.sign(d || 1), pitch: g.pitch - 4, thing }, 3);
  }
  function notif(text, thing, opts = {}) {
    const g = gaze(), o = yawPitchOf(thing), d = angleDiff(o.yaw, g.yaw);
    return spawn(text, 'notif', { side: Math.sign(d || 1), pitch: g.pitch + 7, arrow: false, max: 26 }, 3, opts);
  }
  function hint(text, hold = 4) { const g = gaze(); return spawn(text, 'hint', { yaw: g.yaw, pitch: g.pitch - 14, follow: true }, hold); }
  function center(text, hold = 3, offPitch = 0) { const g = gaze(); return spawn(text, 'center', { yaw: g.yaw, pitch: g.pitch + offPitch, follow: true }, hold); }
  function title(text, hold = 3.5, up = 5) { const g = gaze(); return spawn(text, 'title', { yaw: g.yaw, pitch: g.pitch + up, follow: true }, hold); }

  function update(dt) {
    const g = gaze(), xr = G.engine.inXR();
    for (let i = panels.length - 1; i >= 0; i--) {
      const P = panels[i];
      P.t += dt;
      const fadeIn = clamp(P.t / 0.3), fadeOut = clamp((P.hold + 0.3 + 0.6 - P.t) / 0.6);
      P.mesh.material.opacity = Math.min(fadeIn, fadeOut);
      if (P.follow) {
        // In a headset words trail lazily behind your head, which is easier on the eyes.
        // On a screen they keep their place in the window.
        const dy = angleDiff(g.yaw + P.offYaw, P.yaw);
        if (!xr || Math.abs(dy) > 12) P.yaw += dy * (1 - Math.exp((xr ? -2.5 : -10) * dt));
        P.pitch = damp(P.pitch, g.pitch + P.offPitch, xr ? 1.5 : 10, dt);
      }
      if (P.thing && Math.abs(angleDiff(yawPitchOf(P.thing).yaw, g.yaw)) < 12) P.hold = Math.min(P.hold, Math.max(P.t, 1.2));
      position(P);
      if (P.t > P.hold + 0.9) kill(P);
    }
  }

  function dismiss(P) { if (P && panels.includes(P)) P.hold = Math.min(P.hold, P.t); }
  function clear() { while (panels.length) kill(panels[0]); }

  return { near, whisper, notif, hint, center, title, update, clear, dismiss, spawn };
}
