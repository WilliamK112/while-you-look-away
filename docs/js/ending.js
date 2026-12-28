// The ending: darkness, the room becomes a model on a table, the spiral of your gaze drawn on
// the tabletop, the numbers, two reflections, and one question. Never moves the camera in XR.
// On a flat screen the words are real page text beside the model (crisp, readable at any window
// size, and read out by screen readers); in a headset they are panels in the room.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { ACTS, COLORS, LABELS } from './config.js';
import { spiral, ageMarks, shares, numbers, reflections } from './summary.js';
import { smooth, easeInOut, rad, cap, wrapText, roundRect, FONTS } from './util.js';
import { glowSprite } from './aging.js';

const $ = (s) => document.querySelector(s);

function panel(G, w, drawFn, pxPerM = 1500) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  c.width = w; c.height = drawFn(ctx, w, true);
  drawFn(ctx, w, false);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(c.width / pxPerM, c.height / pxPerM),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, toneMapped: false, fog: false }));
  m.renderOrder = 900;
  return m;
}

const nameOf = (G, key) => (key === 'person' ? cap(G.answers.name) : key === 'seed' && G.stats.tree ? 'Tree' : LABELS[key]);

export async function runEnding(G) {
  const W = G.world, quick = G.opts.quick, xr = G.engine.inXR(), cam = G.camera;
  const T = quick ? { dark: 1.5, hold: 1, shrink: 2.6, spiral: 3.5 } : { dark: 3, hold: 2, shrink: 4, spiral: 6 };
  G.phase = 'ending'; G.frozen = true; G.M = 1; G.dreamFocus = false;
  document.body.classList.add('ending');
  G.attention.clear();
  G.captions.clear();
  G.audio.silenceLoops(); G.audio.setBed('night');

  // 1. Everything dims together; only the gold keeps a faint glow. Whatever hour it was, it is
  // night when the light comes back.
  await G.tween(T.dark, (t) => { W.lightBoost = W.skyK = 1 - smooth(t); G.glow = 1 - smooth(t); });
  G.lightName = 'act3'; G.lightU = 1;
  await G.sleep(T.hold);
  G.sfx.title();
  G.tween(2.5, (t) => { W.skyK = smooth(t); W.spot.intensity = 3 * smooth(t); W.lightBoost = 0.3 * smooth(t); G.glow = 0.55 * smooth(t); W.starTarget = 0.5; });
  G.captions.center(G.text('ending'), 4, -6);
  await G.sleep(2.5);

  // 2. The ring shrinks onto a small round table in front of you.
  const fy = rad(W.frameYaw), fwd = new THREE.Vector3(Math.sin(fy), 0, -Math.cos(fy)), right = new THREE.Vector3(Math.cos(fy), 0, Math.sin(fy));
  const d = xr ? 0.8 : 1.05, top = xr ? (G.opts.seated ? 0.62 : 0.92) : 0.86, S = 0.16;
  const center = W.group.position.clone().addScaledVector(fwd, d);
  const table = new THREE.Group(); table.position.set(center.x, 0, center.z); table.rotation.y = -fy;
  const tMat = new THREE.MeshStandardMaterial({ color: '#25212d', roughness: 0.8, metalness: 0, transparent: true, opacity: 0 }), legMat = tMat.clone();
  legMat.color.set('#0f0d14');
  const topMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 72), tMat); topMesh.position.y = top - 0.015;
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, top - 0.03, 16), legMat); leg.position.y = (top - 0.03) / 2;
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.02, 40), legMat); foot.position.y = 0.01;
  table.add(topMesh, leg, foot); G.scene.add(table);
  W.spot.position.copy(center).addScaledVector(fwd, -0.5).setY(top + 2.1); W.spot.target.position.set(center.x, top + 0.05, center.z);
  const p0 = W.group.position.clone(), p1 = new THREE.Vector3(center.x, top, center.z);
  W.floor.material.transparent = true;
  // Words go to the right of the model in a wide window and below it in a narrow one. The picture
  // slides over to make room; the camera still looks straight at the table, so nothing leans.
  const wide = () => window.innerWidth > 560 && window.innerWidth / window.innerHeight > 1.2;
  const eye0 = cam.position.y, mul0 = cam.userData.fovMul || 1;
  let slide = 0, lift = 0;               // lift: make room underneath for the question
  const frame = () => {
    const U = cam.userData, w = wide();
    U.shiftX = w ? 0.145 * slide : 0; U.shiftY = w ? 0.025 * slide + 0.05 * lift : 0.19 * slide - 0.05 * lift;
    U.fovMul = mul0 + ((w ? 0.67 + 0.1 * lift : 0.8) - mul0) * slide;
    G.engine.fitFov();
  };
  if (!xr) { G.look.glideTo(W.frameYaw, -42, 1.1); G.engine.onResize(() => { if (G.phase === 'ending') frame(); }); }
  await G.tween(T.shrink, (t) => {
    const k = easeInOut(t);
    W.group.scale.setScalar(1 + (S - 1) * k);
    W.group.position.lerpVectors(p0, p1, k);
    tMat.opacity = legMat.opacity = smooth(t * 1.5);
    W.floor.material.opacity = 1 - k;
    W.spot.intensity = 3 + 17 * k; W.lightBoost = 0.3 + 0.25 * k;
    if (!xr) { cam.position.y = eye0 + 0.36 * k; slide = k; frame(); }
  });
  W.floor.visible = false;

  // Small labels on the model: what each thing is, and how many gold seams it carries.
  const labels = [];
  const eyeNow = cam.getWorldPosition(new THREE.Vector3());
  for (const o of W.list) {
    if (!o.present) continue;
    const n = o.seams.length, name = nameOf(G, o.key);
    const lab = panel(G, 560, (ctx, w, measure) => {
      if (measure) return 76;
      ctx.font = `38px ${FONTS.serif}`; ctx.textBaseline = 'middle';
      const text = name.slice(0, 18), gold = n ? `✦ ${n}` : '', tw = ctx.measureText(text).width, gw = gold ? ctx.measureText(gold).width + 18 : 0;
      const bw = 24 + 18 + 14 + tw + gw + 26, x = (w - bw) / 2;
      ctx.fillStyle = 'rgba(8,9,18,0.66)'; roundRect(ctx, x, 6, bw, 64, 32); ctx.fill();
      ctx.fillStyle = COLORS[o.key]; ctx.beginPath(); ctx.arc(x + 33, 38, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f6efe3'; ctx.fillText(text, x + 56, 39);
      ctx.fillStyle = COLORS.goldLight; ctx.fillText(gold, x + 56 + tw + 18, 39);
    });
    const pw = o.focusWorld(new THREE.Vector3()); if (o.topY) pw.y = top + (o.topY + 0.3) * o.modelK * S; pw.y += 0.06;
    lab.position.copy(pw); lab.scale.setScalar(0.6); lab.material.depthTest = false; lab.lookAt(eyeNow); G.scene.add(lab); labels.push(lab);
  }
  G.forget = () => labels.forEach((l) => { l.removeFromParent(); l.material.map.dispose(); });
  if (!xr) G.addTicker(() => { labels.forEach((l) => l.quaternion.copy(cam.quaternion)); return false; });   // flat on the screen, never skewed

  // 3. The spiral, drawn on the tabletop: the centre is the start of your life here, the rim
  // is the end. Colour gathers in the direction of whatever you kept looking at.
  const r0 = 0.018, r1 = 0.312, H = 0.003, segs = spiral(G, { r0, r1 });
  const tf = new THREE.Group(); tf.position.set(center.x, top, center.z); tf.rotation.y = -fy; G.scene.add(tf);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#d8c7a8', transparent: true, opacity: 0, depthWrite: false });
  for (const r of [...ageMarks(G).map((m) => r0 + (r1 - r0) * m.f).filter((x) => x > 0.04), 0.322]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.0006, r + 0.0006, 128), ringMat);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.0015; tf.add(ring);
  }
  // Two threads that grow together: the bands of colour, and the thin line of the eye travelling.
  const c = new THREE.Color(), threads = [true, false].map((held) => {
    const pos = [], col = [], upTo = [0];
    for (const s of segs) {
      if (s[5] === held) { pos.push(s[0], H, s[1], s[2], H, s[3]); c.set(held ? COLORS[s[4]] : '#6a6e7c'); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
      upTo.push(pos.length / 6);
    }
    if (!pos.length) return null;
    const geo = new LineSegmentsGeometry(); geo.setPositions(pos); geo.setColors(col); geo.instanceCount = 0;
    const mat = new LineMaterial({ linewidth: held ? 0.0036 : 0.0013, worldUnits: true, vertexColors: true, transparent: true, toneMapped: false });
    const res = () => mat.resolution.set(window.innerWidth, window.innerHeight);
    res(); G.engine.onResize(res);
    const line = new LineSegments2(geo, mat); line.renderOrder = held ? 801 : 800; line.frustumCulled = false; tf.add(line);
    return { geo, upTo };
  }).filter(Boolean);
  const head = glowSprite('#fff4d8', 0.05, segs.length ? 0.9 : 0); tf.add(head);
  tf.visible = false; await G.engine.prewarm(); tf.visible = true;   // ready before the drawing starts
  // And you hear it: each time your eyes settled on something, that thing sounds its own note.
  const looks = new Map();
  for (let i = 0, from = -1; i < segs.length; i++) {
    if (!segs[i][5]) continue;
    if (!i || !segs[i - 1][5] || segs[i - 1][4] !== segs[i][4]) { from = i; looks.set(i, 0); }
    looks.set(from, looks.get(from) + 1);
  }
  const longest = Math.max(1, ...looks.values()), sing = G.sfx.gaze();
  let heard = 0;
  G.audio.setKey(ACTS.act1.music);
  await G.tween(T.spiral, (t) => {
    labels.forEach((l) => (l.material.opacity = smooth(t * 2)));
    ringMat.opacity = 0.22 * smooth(t * 2);
    const n = Math.floor(segs.length * easeInOut(t));
    threads.forEach((th) => (th.geo.instanceCount = th.upTo[n]));
    if (n) head.position.set(segs[n - 1][2], H + 0.004, segs[n - 1][3]);
    for (; heard < n; heard++) if (looks.has(heard)) sing(segs[heard][4], segs[heard][2] / r1, Math.sqrt(looks.get(heard) / longest));
    G.audio.loop('home', { gain: smooth(t), cutoff: 0.1 + 0.25 * t });
  });
  head.visible = false;
  G.sfx.arrive(); G.audio.loop('home', { gain: 0.8, cutoff: 0.2, ease: 2 });

  // 4. The numbers, beside the model.
  const sh = shares(G).filter((s) => Math.round(s.frac * 100) >= 1), lines = numbers(G, quick);
  if (xr) {
    const info = panel(G, 900, (ctx, w, measure) => {
      let y = 70;
      if (!measure) { ctx.fillStyle = 'rgba(10,12,24,0.7)'; roundRect(ctx, 0, 0, w, ctx.canvas.height, 34); ctx.fill(); }
      ctx.textBaseline = 'middle';
      if (!measure) { ctx.font = `600 26px ${FONTS.sans}`; ctx.fillStyle = 'rgba(239,231,218,0.65)'; ctx.fillText('WHERE YOUR ATTENTION WENT', 50, y); }
      y += 62;
      for (const s of sh) {
        if (!measure) {
          ctx.fillStyle = COLORS[s.key] || COLORS.elsewhere; roundRect(ctx, 50, y - 15, 30, 30, 8); ctx.fill();
          ctx.font = `36px ${FONTS.serif}`; ctx.fillStyle = '#f3ece0';
          ctx.fillText(nameOf(G, s.key).slice(0, 20), 100, y);
          ctx.textAlign = 'right'; ctx.fillText(`${Math.round(s.frac * 100)}%`, w - 50, y); ctx.textAlign = 'left';
          ctx.fillStyle = COLORS[s.key] || COLORS.elsewhere; ctx.globalAlpha = 0.5; ctx.fillRect(100, y + 24, (w - 150) * s.frac, 4); ctx.globalAlpha = 1;
        }
        y += 62;
      }
      y += 12;
      ctx.font = `italic 32px ${FONTS.serif}`;
      for (const l of lines) for (const row of wrapText(ctx, l, w - 100)) { if (!measure) { ctx.fillStyle = 'rgba(243,236,224,0.88)'; ctx.fillText(row, 50, y); } y += 46; }
      return y + 30;
    }, 1900);
    info.position.copy(p1).addScaledVector(right, 0.5).add(new THREE.Vector3(0, 0.36, 0));
    info.lookAt(cam.getWorldPosition(new THREE.Vector3()));
    G.scene.add(info);
    await G.tween(1.2, (t) => (info.material.opacity = smooth(t)));
  } else {
    showSummary(G, sh, lines);
    await G.sleep(1.4);
  }

  // 5. One or two reflections, descriptive, never a verdict.
  for (const r of reflections(G, quick ? 1 : 2)) {
    if (xr) G.captions.center(r, quick ? 4.5 : 5.5, 14);
    else reflect(r);
    await G.sleep(quick ? 5 : 6.3);
  }
  if (!xr) reflect('');

  // 6. The question.
  if (!xr) G.tween(1.2, (t) => { lift = easeInOut(t); frame(); });
  if (!W.objs.person.lost) G.sfx.motif(null, 2, 0.7);
  const choice = await ask(G, { center, top, right, xr });
  G.sfx.select(); G.audio.loop('home', { gain: 0.5, cutoff: 0.14, ease: 2 });
  for (const o of W.list) if (o.present && o.key !== choice) o.endAlpha = 0.35;
  await G.sleep(1.6);
  hideWords();
  if (G.engine.inXR()) await G.engine.exitXR();
  G.ui.showAction(choice);
}

// ---- flat-screen words ----
function showSummary(G, sh, lines) {
  const el = $('#summary'), list = $('#sumShares'), text = $('#sumLines');
  list.innerHTML = ''; text.innerHTML = '';
  for (const s of sh) {
    const li = document.createElement('li');
    const col = COLORS[s.key] || COLORS.elsewhere, pct = Math.round(s.frac * 100);
    li.style.setProperty('--c', col);
    li.innerHTML = '<span class="sw"></span><span class="nm"></span><span class="pct"></span><span class="bar"></span>';
    li.querySelector('.nm').textContent = nameOf(G, s.key);
    li.querySelector('.pct').textContent = `${pct}%`;
    li.querySelector('.bar').style.setProperty('--w', String(s.frac));
    list.append(li);
  }
  for (const l of lines) { const p = document.createElement('p'); p.textContent = l; text.append(p); }
  el.classList.add('show');
  document.body.classList.add('summing');
}
let reflectLater = 0;
function reflect(text) {
  const el = $('#reflect');
  clearTimeout(reflectLater);
  el.classList.remove('show');
  if (text) reflectLater = setTimeout(() => { el.textContent = text; el.classList.add('show'); }, el.textContent ? 700 : 0);
}
function hideWords() {
  $('#summary').classList.remove('show');
  reflect('');
  $('#choices').classList.remove('show');
  document.body.classList.remove('summing', 'asking');
}

function ask(G, { center, top, right, xr }) {
  return new Promise((resolve) => {
    const q = xr ? G.captions.center(G.text('question'), 9999, 16) : null;
    const targets = [];
    for (const o of G.world.list) {
      if (!o.present) continue;
      const s = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
      o.focusWorld(s.position); s.userData.key = o.key; G.scene.add(s); targets.push(s);
    }
    const none = panel(G, 560, (ctx, w, m) => {
      if (m) return 110;
      ctx.fillStyle = 'rgba(242,230,208,0.14)'; roundRect(ctx, 4, 4, w - 8, 102, 51); ctx.fill();
      ctx.strokeStyle = 'rgba(242,230,208,0.5)'; ctx.lineWidth = 3; roundRect(ctx, 4, 4, w - 8, 102, 51); ctx.stroke();
      ctx.fillStyle = '#f3ece0'; ctx.font = `38px ${FONTS.serif}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText("None. I'd keep it.", w / 2, 56);
    });
    none.position.set(center.x, top + 0.1, center.z).addScaledVector(right, -0.5);
    none.lookAt(G.camera.getWorldPosition(new THREE.Vector3())); none.material.opacity = 1; none.userData.key = 'none';
    if (xr) { G.scene.add(none); targets.push(none); }
    const ring = glowSprite('#FFE08A', 0.16, 0); G.scene.add(ring);
    const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), o3 = new THREE.Vector3(), d3 = new THREE.Vector3();
    let hover = null, chipHover = null, dwell = 0, done = false, mouse = null;

    // Flat screen: the question and one button per line, coloured like the line on the table.
    const box = $('#choices'), row = $('#choiceRow');
    if (!xr) {
      $('#choicesQ').textContent = G.text('question');
      row.innerHTML = '';
      const keys = G.world.list.filter((o) => o.present).map((o) => o.key);
      for (const k of [...keys, 'none']) {
        const b = document.createElement('button');
        b.type = 'button';
        if (k !== 'none') { const dot = document.createElement('span'); dot.className = 'dot'; dot.style.background = COLORS[k]; b.append(dot); }
        b.append(document.createTextNode(k === 'none' ? "None. I'd keep it." : nameOf(G, k)));
        if (k === 'none') b.classList.add('none');
        b.onclick = () => finish(k);
        b.onmouseenter = b.onfocus = () => { chipHover = targets.find((t) => t.userData.key === k) || null; };
        b.onmouseleave = b.onblur = () => { chipHover = null; };
        row.append(b);
      }
      box.classList.add('show');
      document.body.classList.add('asking');
    }
    const pick = (src) => {
      if (src && src.x !== undefined) { v2.set((src.x / window.innerWidth) * 2 - 1, -(src.y / window.innerHeight) * 2 + 1); ray.setFromCamera(v2, G.camera); }
      else { G.camera.getWorldPosition(o3); G.camera.getWorldDirection(d3); ray.set(o3, d3); }
      const hit = ray.intersectObjects(targets, false)[0];
      return hit ? hit.object : null;
    };
    const finish = (key) => {
      if (done) return; done = true;
      box.classList.remove('show'); document.body.classList.remove('asking');
      if (q) G.captions.dismiss(q);
      targets.forEach((t) => G.scene.remove(t)); G.scene.remove(none);
      G.offSelect = null; window.removeEventListener('pointermove', onMove);
      const t = targets.find((x) => x.userData.key === key);
      if (t && key !== 'none') ring.position.copy(t.position);
      ring.material.opacity = key === 'none' ? 0 : 0.9;
      resolve(key);
    };
    const onMove = (ev) => { mouse = { x: ev.clientX, y: ev.clientY }; };
    window.addEventListener('pointermove', onMove);
    G.offSelect = (ev) => { const h = pick(ev && ev.x !== undefined ? ev : null) || hover; if (h) finish(h.userData.key); };
    G.addTicker((dt) => {
      if (done) return true;
      const h = chipHover || pick(xr || !mouse ? null : mouse);
      if (h !== hover) { hover = h; dwell = 0; }
      if (hover && hover.userData.key !== 'none') {
        dwell += dt;
        ring.position.copy(hover.position); ring.material.opacity = 0.75;
        if (xr && dwell > 2) finish(hover.userData.key);
      } else {
        if (hover && xr) { dwell += dt; if (dwell > 2) finish('none'); }
        ring.material.opacity = 0;
      }
      return false;
    });
  });
}
