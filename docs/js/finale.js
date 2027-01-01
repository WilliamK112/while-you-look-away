// The whole life, unrolled. The same world once more, flat again: painted only where you looked,
// bare where you didn't.
import * as THREE from 'three';
import { RIVER } from './config.js';
import { mid } from './land.js';
import { Paint, U } from './paint.js';
import { END, HAN, LANGS, NAMES, POEM, UI, WORDS, faces, lang, say } from './text.js';
import { yearsAt } from './journey.js';
import { drawIcon, icon } from './icons.js';
import { seal } from './wall.js';
import { clamp, deg, balance, easeInOut, lerp, smooth, FONTS } from './util.js';

const EL = Math.atan2(0.45, 0.9), SE = Math.sin(EL), CE = Math.cos(EL), S0 = -16, S1 = 452, FAR = 2000, SOFT = 3.6, LEAD = 15;
// At full speed from the first moment, and a soft landing: how far it has come after t of T seconds.
const glide = (t, T) => { const v = 1 / (T - SOFT / 2); return t < T - SOFT ? v * t : 1 - (v * Math.pow(Math.max(0, T - t), 2)) / (2 * SOFT); };
const X = (() => { let a = 0; for (let s = 0; s < 420; s += 10) a += mid(s); return a / 42; })();

export function createFinale(G) {
  const { engine, camera, post, sky, water, land, captions, sound } = G, rig = engine.rig, box = document.getElementById('notes'), F = { on: false, t: 0, notes: [], done: false, veil: null, seen: 0, cut: null };
  // Look at the strip side on: `sc` is the place in the middle, `W` how many metres fit across, and
  // the painted band lies between y0 and y1 of the window with the river at its foot.
  function view(sc, W, aspect, y0, y1, low = -15) {
    const H = W / aspect, band = (y1 - y0) * H, vy = low + band / 2 - ((y0 + y1) / 2 - 0.5) * H; rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.view && camera.clearViewOffset();
    camera.position.set(X - SE * vy + CE * FAR, CE * vy + SE * FAR, -sc); camera.up.set(0, 1, 0); camera.lookAt(X - SE * vy, CE * vy, -sc); camera.aspect = aspect; camera.fov = deg(2 * Math.atan(H / 2 / FAR)); camera.near = FAR - 0.894 * 80; camera.far = FAR + 420; camera.updateProjectionMatrix(); rig.updateMatrixWorld(true);
    F.sc = sc; F.W = W;
  }
  function scene(on) {
    sky.mesh.visible = !on; G.roll.root.visible = false; engine.renderer.setClearColor(U.uPaper.value, 0); land.near.children.forEach((o) => { if (['peaks', 'city'].includes(o.name)) o.layers.set(on ? 9 : 0); }); for (const k of ['petals', 'leaves', 'snow', 'rain', 'fireflies']) G.air[k].set(0);
    for (const o of [G.companion.root, G.dream.group, G.phone.root]) o.visible = false; G.child.hide(); G.finds.hide(); G.finds.all(); G.tree.plant(); G.lights.reset(); G.fauna.crows.set(0); G.fauna.cranes.set(0); water.setMirror(!on); post.uni.uZ0.value = FAR - 40; post.uni.uZ1.value = 66; post.uni.uSoft.value = 0; post.uni.uMargin.value = 1; post.uni.uRush.value = post.uni.uDim.value = 0;
  }
  const wide = () => innerWidth / innerHeight > 1.15, PAN = () => (wide() ? [0.2, 0.83] : [0.3, 0.72]), LAST = () => (wide() ? [0.665, 1.05] : [0.8, 1.05]), across = () => clamp((innerWidth / innerHeight) * 71, 46, 165);

  function collect() {
    const J = G.journey, V = G.vars, n = [], C = G.companion, add = (s, x, o = {}) => n.push({ s, text: say(x, { ...V, ...o.v }), ...o });
    for (const m of J.marks) if (m.kind === 'small') add(m.s, NAMES[m.id], { pic: G.finds.list.find((f) => f.id === m.id)?.pic || G.wall.painting(m.id), ch: WORDS[m.id].ch, gold: G.verse.has(WORDS[m.id].i) === 7 });
    let most = null; for (const m of J.marks) if (m.kind === 'phone' && m.s1 - m.s0 > 8.3) { if (!most || m.yr > most.yr) most = m; }
    for (const m of J.marks) if (m.kind === 'phone' && m.s1 - m.s0 > 8.3) add(m.s, END[m === most ? m.by : m.by + '1'], { cls: 'phone', ic: m.by, v: { yr: m.yr } });
    const lost = J.marks.find((m) => m.kind === 'lost'), d = J.marks.find((m) => m.kind === 'dream');
    if (G.gone) add(300, END.metGone, { cls: 'person', ic: 'person' }); else if (lost) add(C.lostAge ? lost.s - 20 : lost.s, END.metLost, { cls: 'person', ic: 'person', v: { age: Math.round(C.lostAge || yearsAt(lost.s)) } }); else add(388, C.vit > 0.4 ? END.metNear : END.metFar, { cls: 'person', ic: 'person' });
    const sail = J.marks.find((m) => m.kind === 'sail'); if (sail) add(sail.s, sail.seen > 5 ? END.sail : END.sailed, { cls: 'child', ic: 'sail', v: { age: sail.years } });
    if (d) add(d.s, END.dream, { cls: 'dream', ic: 'dream', v: { age: d.years } }); else add(330, END.noDream, { cls: 'dream', ic: 'dream' }); if (G.worry.look > 5) add(84, END.worry, { cls: 'worry', ic: 'worry' }); add(13, END.tree, { ic: 'tree' });
    return n.sort((a, b) => a.s - b.s);
  }
  // Everything you saw has its own small painting there, with the word it gave you stamped on it.
  const framed = (q) => { const b = document.createElement('span'), c = document.createElement('canvas'); b.className = 'keep'; c.width = c.height = 256; c.getContext('2d').drawImage(q.pic, 0, 0); b.append(c, seal(q.ch, q.gold ? 'gold' : '')); return b; };
  function label() {
    box.textContent = ''; F.notes = collect(); const rows = wide() ? ['up', 'down'] : ['up', 'down', 'up2'], end = {}, m = across() / innerWidth; for (const r of rows) end[r] = -1e9;
    for (const q of F.notes) {
      const e = document.createElement('p'), tx = document.createElement('span'); tx.className = 'say'; tx.textContent = q.text; e.className = `note ${q.cls || ''} ${q.pic ? 'pic' : ''}`;
      if (q.pic) e.append(framed(q)); else if (q.ch) e.append(seal(q.ch, q.gold ? 'gold' : '')); else if (q.ic) { const s = document.createElement('span'); s.className = 'sign'; s.innerHTML = icon(q.ic); e.append(s); }
      e.append(tx); box.append(e); q.el = e; q.row = rows.find((r) => q.s > end[r]) || rows.reduce((a, r) => (end[r] < end[a] ? r : a)); q.s = Math.max(q.s, end[q.row]); e.classList.add(q.row); end[q.row] = q.s + e.offsetWidth * m + 1.5;
    }
    [0, ...RIVER.gates].forEach((s, i) => { const e = document.createElement('p'); e.className = 'note age'; e.innerHTML = `<b>${HAN[i]}</b>${20 + i * 20}`; const ln = document.createElement('span'); ln.className = 'ln'; POEM[i].ids.forEach((id, k) => ln.append(seal(POEM[i].line[k], G.finds.list.find((f) => f.id === id).found ? (G.verse.has(i) === 7 ? 'gold' : '') : 'miss'))); e.append(ln); box.append(e); F.notes.push({ s: s + 3, el: e, age: true }); });
    F.record = F.notes.map((q) => ({ ...q }));
  }
  function place(k) { for (const q of F.notes) { const x = ((q.s - F.sc) / F.W + 0.5) * innerWidth, on = q.age || q.stay ? 1 : smooth((innerWidth * 0.9 - x) / (innerWidth * 0.16)) * k; q.el.style.transform = `translate(${x.toFixed(1)}px,0)`; q.el.style.opacity = on.toFixed(3); } }

  // The last painting, kept for the picture you can take with you.
  F.keep = (cv, f) => { const x0 = clamp(f.x), x1 = clamp(f.z), y0 = clamp(f.y), y1 = clamp(f.w), x = x0 * cv.width, w = (x1 - x0) * cv.width, y = (1 - y1) * cv.height, h = (y1 - y0) * cv.height, c = document.createElement('canvas'); c.height = 1180; c.width = Math.round((1180 * w) / h); c.getContext('2d').drawImage(cv, x, y, w, h, 0, 0, c.width, c.height); F.last = c; };
  // What you saw last stays in front while the scroll is laid out behind it, and dissolves when that is already moving.
  F.cover = (cv) => { F.veil?.remove(); const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d', { alpha: false }).drawImage(cv, 0, 0); c.className = 'veil'; c.setAttribute('aria-hidden', 'true'); document.getElementById('scene').after(c); F.veil = c; };
  F.start = () => {
    G.homeward.rest();
    if (engine.inXR()) { captions.center(say(END.head), 6); U.uDraw.value = 1; F.xr = 7; return; }
    F.on = true; F.t = 0; F.done = false; F.seen = 0; F.cut = null; F.under = !!F.veil; captions.clear(); document.querySelectorAll('.shot').forEach((e) => e.remove()); document.body.classList.add('scroll'); G.walk.unlock(); Paint.mood(0); Paint.sendMap(); U.uScroll.value = 1; U.uRoll.value = -9999; U.uFront.value = 9999; U.uStain.value = 0; U.uNight.value = 0; U.uDraw.value = 0; U.uAll.value = 0; U.uFog.value = 0.0036; U.uMist.value = 1; scene(true); land.show(-1e9, 1e9); label(); sound.setAge(2); sound.setMusic(0.9);
  };
  // Render the identical scroll twice, without changing the recorded attention map.
  // The second image is a full-colour reference, not a claim about a second playthrough.
  F.attentionImages = () => {
    const old = U.uAll.value, r = engine.renderer, src = r.domElement, frame = post.uni.uFrame.value;
    const shot = (all) => {
      U.uAll.value = all; engine.draw();
      const y = Math.max(0, Math.round((1 - clamp(frame.w)) * src.height)), h = Math.max(1, Math.min(src.height - y, Math.round((clamp(frame.w) - clamp(frame.y)) * src.height)));
      const c = document.createElement('canvas'); c.width = Math.min(1400, src.width); c.height = Math.round(c.width * h / src.width);
      c.getContext('2d').drawImage(src, 0, y, src.width, h, 0, 0, c.width, c.height); return c;
    };
    try { return [shot(0), shot(1)]; } finally { U.uAll.value = old; engine.draw(); }
  };
  F.skip = () => { if (F.on && F.cut === null) F.cut = F.t; };
  F.update = (dt, t) => {
    if (F.xr) { F.xr -= dt; G.captions.update(dt); if (F.xr <= 0) { F.xr = 0; engine.exitXR().then(() => setTimeout(F.start, 200)); } return; } if (!F.on) return;
    F.t += dt; if (F.veil) { if (++F.seen < 4) F.t = 0; else { const v = F.veil; F.veil = null; v.classList.add('off'); setTimeout(() => v.remove(), 1500); } }
    F.T = G.quick ? 5 : 23; const a = innerWidth / innerHeight, W = across(), P = PAN(), Q = LAST(), u = glide(F.t, F.T), z = easeInOut((F.t - Math.min(F.T - 1.5, F.cut ?? 1e9)) / 2.6), W2 = (S1 - S0) * 1.02;
    U.uDraw.value = F.under ? 1 : Math.min(1, 0.12 + F.t / 0.9); view(lerp(lerp(S0 + W / 2 - LEAD, S1 - W / 2, u), (S0 + S1) / 2, z), lerp(W, W2, z), a, lerp(P[0], Q[0], z), lerp(P[1], Q[1], z)); post.uni.uFrame.value.set(lerp(-0.1, 0.012, z), lerp(P[0], Q[0], z), lerp(1.1, 0.988, z), lerp(P[1], Q[1], z));
    document.documentElement.style.setProperty('--top', `${(1 - lerp(P[1], Q[1], z)) * 100}vh`); document.documentElement.style.setProperty('--bot', `${lerp(P[0], Q[0], z) * 100}vh`); place(1 - smooth(z * 3)); const wd = W * 0.75, c = F.sc; if (z <= 0) land.show(c - wd, c + wd); else land.show(-1e9, 1e9);
    G.town.update(dt, t); G.people.update(dt, t, F.sc - W, F.sc + W); sound.update(dt, { water: 0.4, wind: 0.2, rain: 0, city: 0, cicada: 0, roll: 0, hoof: 0, birds: 0.3, rush: 0 });
    if (z >= 1 && !F.done) { F.done = true; G.ui.ending(); F.legend(); }
  };

  // Under the finished scroll, as many of the notes as there is room for.
  F.legend = () => {
    const em = parseFloat(getComputedStyle(document.body).fontSize), y0 = innerHeight * (1 - LAST()[0]) + em * 2.7, room = document.getElementById('end').getBoundingClientRect().top - y0, rowH = em * 3.2, rows = Array.from({ length: clamp(Math.floor((room + em * 0.3) / rowH), 0, 3) }, () => []), gap = em * 1.2, L = F.notes.filter((n) => !n.age); for (const q of L) q.s0 ??= q.s;
    for (const q of L.sort((a, b) => !!a.pic - !!b.pic || a.s0 - b.s0)) { // long lines first, small pictures round them
      q.stay = true; const pic = !!q.pic; q.el.style.display = ''; q.el.className = `note legend ${q.cls || ''} ${pic ? 'pic' : ''}`; const w = q.el.offsetWidth, x = clamp(((q.s0 - F.sc) / F.W + 0.5) * innerWidth, em, innerWidth - w - em), far = innerWidth * (pic ? 0.34 : 0.04), n = clamp(Math.ceil((q.el.offsetHeight - em * 0.6) / rowH), 1, Math.max(1, rows.length));
      let k = -1, X = 1e9; for (let i = 0; i + n <= rows.length; i++) { const there = rows.slice(i, i + n).flat().sort((a, b) => a[0] - b[0]); let at = x; for (const [a, b] of there) if (at < b + gap && at + w + gap > a) at = b + gap; if (at < X - 1 && at - x < far && at + w < innerWidth - em) { k = i; X = at; } } if (k < 0) { q.el.style.display = 'none'; continue; } for (let i = k; i < k + n; i++) rows[i].push([X, X + w]); q.el.style.top = `${y0 + k * rowH}px`; q.s = F.sc + (X / innerWidth - 0.5) * F.W;
    }
    F.trim();
  };
  // The card grows when you choose something: notes it would cover step aside.
  F.trim = () => { const y = document.getElementById('end').getBoundingClientRect().top; for (const q of F.notes) if (q.stay || q.age) q.el.style.visibility = q.el.getBoundingClientRect().bottom > y ? 'hidden' : 'visible'; };

  // The scroll as a picture you can keep: the painting you walked out of, then the whole way in tiles,
  // side by side, with what you saw under it.
  F.picture = () => {
    const r = engine.renderer, pr = r.getPixelRatio(), size = r.getSize(new THREE.Vector2()), tw = 980, n = 5, W = (S1 - S0) / n, H = 66, th = Math.round((tw * H) / W), M = 90, top = 250, step = 168, c = document.createElement('canvas'), x = c.getContext('2d'), F0 = faces(), rows = [-1e9, -1e9, -1e9], put = [], old = post.uni.uFrame.value.clone(), sc = F.sc, sw = F.W, P = F.last;
    x.font = F0.text(42); for (const q of F.record) if (!q.age) {
      let room = 520, l = balance(x, q.text, room); while (l.length > 3 && room < 1400) l = balance(x, q.text, (room += 80));
      const side = q.pic ? 150 : q.ic ? 74 : 0, wd = side + Math.max(...l.map((y) => x.measureText(y).width)), at = Math.min(((q.s - S0) / (S1 - S0)) * tw * n, tw * n - wd); let k = rows.findIndex((v) => v < at - 30); if (k < 0) k = rows.push(-1e9) - 1; rows[k] = at + wd; put.push({ q, l, side, wd, at, k });
    }
    const high = th + top + 136 + rows.length * step, ph = Math.min(high - M * 1.4, 1180), pw = P ? Math.round((P.width / P.height) * ph) : 0, L = P ? M * 0.7 + pw + M * 0.5 : M;
    c.width = L + tw * n + M; c.height = high; x.fillStyle = '#f4ebda'; x.fillRect(0, 0, c.width, c.height); if (P) {
      x.drawImage(P, M * 0.7, M * 0.7, pw, ph); const y0 = M * 0.7 + ph, room = high - y0 - M * 0.5; let z = 104, l; do { x.font = F0.title(z -= 4); l = balance(x, say(END.life), pw * 0.94); } while (z > 34 && (l.length * z * 1.32 > room || Math.max(...l.map((v) => x.measureText(v).width)) > pw));
      x.direction = lang.rtl ? 'rtl' : 'ltr'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#c5301f'; l.forEach((v, i) => x.fillText(v, M * 0.7 + pw / 2, y0 + room / 2 + M * 0.12 + (i - (l.length - 1) / 2) * z * 1.32));
    } land.show(-1e9, 1e9); r.setPixelRatio(1); r.setSize(tw, th, false); post.resize(tw, th, 4); post.uni.uFrame.value.set(-0.3, -0.3, 1.3, 1.3);
    for (let i = 0; i < n; i++) { view(S0 + (i + 0.5) * W, W, tw / th, 0, 1); engine.draw(); x.drawImage(r.domElement, L + i * tw, top); }
    r.setPixelRatio(pr); r.setSize(size.x, size.y, false); engine.refit(); post.uni.uFrame.value.copy(old); F.sc = sc; F.W = sw;
    const px = (s) => L + ((s - S0) / (S1 - S0)) * tw * n; x.direction = lang.rtl ? 'rtl' : 'ltr'; x.textBaseline = 'middle'; x.fillStyle = '#2c2a2d'; x.textAlign = 'left'; x.font = F0.title(112); x.fillText(say(UI.title), L, 130); const w = x.measureText(say(UI.title)).width; x.fillStyle = '#c5301f'; x.fillRect(L + w + 40, 92, 72, 72); x.fillStyle = '#fbf1de'; x.font = `58px ${FONTS.brush}`; x.textAlign = 'center'; x.fillText('见', L + w + 76, 131);
    // Each hangs by its thread from the place where you saw it; threads pass behind what hangs above.
    x.font = F0.text(42); x.textAlign = 'left'; for (const o of put) { o.X = L + o.at; o.y = top + th + 178 + o.k * step; x.strokeStyle = 'rgba(44,42,45,0.4)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(o.X - 10, top + th - 14); x.lineTo(o.X - 10, o.y + (o.q.pic ? 50 : 20)); x.stroke(); }
    for (const { q, l, side, wd, X, y } of put) {
      const tall = q.pic ? 72 : l.length * 26 + 8; x.fillStyle = '#f4ebda'; x.fillRect(X - 4, y - tall, wd + 14, tall * 2);
      if (q.pic) { x.drawImage(q.pic, X, y - 68, 136, 136); x.fillStyle = q.gold ? '#e2a93c' : '#c5301f'; x.fillRect(X + 90, y + 24, 40, 40); x.save(); x.direction = 'ltr'; x.fillStyle = q.gold ? '#8a2414' : '#fbf1de'; x.textAlign = 'center'; x.font = `33px ${FONTS.brush}`; x.fillText(q.ch, X + 110, y + 46); x.restore(); x.font = F0.text(42); } else if (q.ic) drawIcon(x, q.ic, X, y, 58);
      x.fillStyle = { phone: '#54728f', dream: '#a87412', person: '#c5301f', child: '#c4601a' }[q.cls] || '#2c2a2d'; l.forEach((v, j) => x.fillText(v, X + side, y + (j - (l.length - 1) / 2) * 50));
    }
    x.direction = 'ltr'; [0, ...RIVER.gates].forEach((s, i) => { x.fillStyle = '#f4ebda'; x.fillRect(px(s) + 2, top + th + 20, 150, 74); x.fillStyle = '#2c2a2d'; x.textAlign = 'left'; x.font = `64px ${FONTS.brush}`; x.fillText(HAN[i], px(s) + 10, top + th + 56); x.font = `46px ${FONTS.brush}`; x.fillText(String(20 + i * 20), px(s) + 84, top + th + 58);
      POEM[i].ids.forEach((id, k) => { const a = px(s) + 172 + k * 56, b = top + th + 32, on = G.finds.list.find((f) => f.id === id).found, all = G.verse.has(i) === 7; if (!on) { x.lineWidth = 2; x.strokeStyle = 'rgba(44,42,45,0.4)'; x.strokeRect(a + 2, b + 2, 44, 44); return; } x.fillStyle = all ? '#e2a93c' : '#c5301f'; x.fillRect(a, b, 48, 48); x.fillStyle = all ? '#8a2414' : '#fbf1de'; x.textAlign = 'center'; x.font = `40px ${FONTS.brush}`; x.fillText(POEM[i].line[k], a + 24, b + 26); }); });
    x.direction = lang.rtl ? 'rtl' : 'ltr'; x.textAlign = 'right'; x.fillStyle = '#6d655c'; x.font = F0.text(44, true); x.fillText(new Date().toLocaleDateString(LANGS[lang.now][1], { year: 'numeric', month: 'long', day: 'numeric' }), c.width - M, 134); return c;
  };
  return F;
}
