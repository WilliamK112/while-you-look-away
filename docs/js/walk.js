// Walking. You can go anywhere: on the river as if it were a sheet of paper, up the banks, through
// the village, over the bridges, into the pavilion. Mouse and keys, touch, or a headset's sticks.
import * as THREE from 'three';
import { WALK, RIVER } from './config.js';
import { mid, half, groundAt, inWall, way } from './land.js';
import { steady } from './mouse.js';
import { clamp, rad, deg, damp, angleDiff, easeInOut, lerp, smooth, TOUCH } from './util.js';

export function createWalk(engine, land, town) {
  const { camera, rig } = engine, canvas = engine.renderer.domElement;
  const me = { x: 0, y: 0, z: 0, s: 0, vx: 0, vz: 0, speed: 0, yaw: 0, pitch: 0, water: true, deck: null, walked: 0, step: 0, out: 0, way: 0, road: null };
  let on = false, locked = false, drag = null, stick = null, ride = null, script = null, wantLock = false, bobOn = true, lift = 0;
  const keys = new Set(), clicks = [], steps = [], lockFns = [];
  const typing = () => { const t = document.activeElement; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA'); };
  let owedX = 0, owedY = 0;                           // turned by the hand, not yet by the view: it follows within a tenth of a second
  const turn = (dx, dy, k) => { if (script) return; owedX += dx * k; owedY += dy * k; };
  const follow = (dt) => { const g = 1 - Math.exp(-36 * dt); me.yaw += owedX * g; me.pitch = clamp(me.pitch - owedY * g, -80, 80); owedX -= owedX * g; owedY -= owedY * g; };

  // ---- mouse: captured while you walk; if the browser won't allow that, drag instead ----
  // raw: the mouse's own movement. Chrome then leaves the hidden cursor alone, so the view can't leap.
  let parts = null, since = 0, raw = false;
  document.addEventListener('pointermove', (e) => { parts = locked && e.getCoalescedEvents ? e.getCoalescedEvents() : null; }, true);
  document.addEventListener('mousemove', (e) => { const p = parts; parts = null; if (!on || !locked || performance.now() - since < 120) return; const [dx, dy] = raw ? [e.movementX, e.movementY] : steady(e.movementX, e.movementY, p); turn(clamp(dx, -400, 400), clamp(dy, -400, 400), 0.1 * (camera.fov / 60)); });
  document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === canvas; since = performance.now(); if (was !== locked) lockFns.forEach((fn) => fn(locked)); });
  const ask = (o) => { try { return canvas.requestPointerLock(o) || null; } catch { return null; } };   // refused? dragging works too
  function lock() {
    wantLock = true; if (TOUCH || engine.inXR() || locked || !canvas.requestPointerLock) return;
    raw = true; const p = ask({ unadjustedMovement: true }); if (!p) { raw = false; return; }             // an older browser ignores the wish
    p.catch((e) => { raw = false; if (e && e.name === 'NotSupportedError') ask()?.catch(() => {}); });
  }
  function unlock() { wantLock = false; if (document.pointerLockElement) document.exitPointerLock(); }
  canvas.addEventListener('pointerdown', (e) => {
    if (!on) return;
    if (e.pointerType === 'touch' && !stick && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.3) { stick = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0, moved: 0 }; return; }
    canvas.setPointerCapture?.(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (stick && e.pointerId === stick.id) { stick.dx = clamp((e.clientX - stick.x) / 60, -1, 1); stick.dy = clamp((e.clientY - stick.y) / 60, -1, 1); stick.moved += 1; return; }
    if (!drag || e.pointerId !== drag.id || locked) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy);
    turn(-dx, -dy, 0.2 * (camera.fov / 60));
  });
  const end = (e) => {
    if (stick && e.pointerId === stick.id) { const tap = stick.moved < 3; stick = null; if (tap && on) clicks.forEach((fn) => fn()); return; }
    if (!drag || e.pointerId !== drag.id) return; const tap = drag.moved < 7; drag = null;
    if (tap && on) { if (wantLock && !locked && !TOUCH) lock(); clicks.forEach((fn) => fn()); }
  };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
  // Physical keys, so it also works while a Chinese or French keyboard is on.
  const USED = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);
  addEventListener('keydown', (e) => { if (!on || typing() || e.ctrlKey || e.metaKey || e.altKey) return; if (USED.has(e.code)) { keys.add(e.code); e.preventDefault(); } if (e.code === 'Space' && !e.repeat) { e.preventDefault(); clicks.forEach((fn) => fn()); } });
  addEventListener('keyup', (e) => keys.delete(e.code)); addEventListener('blur', () => keys.clear());

  // ---- where you can stand ----
  const cells = new Map(), CELL = 8, plots = new Map(); let known = -1;
  function index() {                                   // again whenever something new has been set down
    known = land.walls.length + land.solids.length; cells.clear(); plots.clear();
    for (const w of land.walls) { const r = Math.hypot(w[2], w[3]) + 0.6; for (let i = Math.floor((w[0] - r) / CELL); i <= (w[0] + r) / CELL; i++) for (let j = Math.floor((w[1] - r) / CELL); j <= (w[1] + r) / CELL; j++) { const k = i + ':' + j; if (!plots.has(k)) plots.set(k, []); plots.get(k).push(w); } }
    for (const c of land.solids) { const r = c[2] + 0.6; for (let i = Math.floor((c[0] - r) / CELL); i <= (c[0] + r) / CELL; i++) for (let j = Math.floor((c[1] - r) / CELL); j <= (c[1] + r) / CELL; j++) { const k = i + ':' + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(c); } }
  }
  function floorAt(x, z, y) {
    let best = Math.max(0, groundAt(x, z)), deck = null; const s = -z;
    for (const f of town.floors) if (Math.abs(s - f.s) < f.r) { const h = f.fn(x, z); if (h !== null && h <= y + 0.85 && h > best) { best = h; deck = f; } }
    return [best, deck];
  }
  let edge = -20, limit = 474; const BACK = -20.1;    // the weir at the beginning
  // Nobody goes through a wall, a trunk, a boat or the fence: not you, and not the ones who walk with you.
  // gap: how much room somebody needs, more under an umbrella.
  function fit(x, z, y, gap = 0.42) {
    if (known !== land.walls.length + land.solids.length) index();
    const wall = (w) => { if (w[5] !== undefined && y > w[5]) return; const p = inWall(w, x, z, gap); if (p) [x, z] = p; }, post = ([cx, cz, r, h]) => { if (h !== undefined && y > h) return; const dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz), R = r + gap; if (d < R && d > 0.001) { x = cx + (dx / d) * R; z = cz + (dz / d) * R; } }, { walls, posts } = land.guests;
    for (let i = 0; i < 2; i++) {
      [x, z] = land.inside(x, z, gap); const key = Math.floor(x / CELL) + ':' + Math.floor(z / CELL), list = cells.get(key), near = plots.get(key);
      if (near) near.forEach(wall); walls.forEach(wall);
      if (list) list.forEach(post); posts.forEach(post);
      if (y < 0.9) for (const b of town.hulls) { if (!b.o.visible) continue; const q = b.o.position, dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > (Math.max(b.l, b.w) + 2) ** 2) continue; const p = inWall([q.x, q.z, b.l, b.w, b.o.rotation.y], x, z, gap); if (p) [x, z] = p; }
    }
    return [x, z];
  }
  // Is there room to walk straight from one place to another?
  const clear = (x0, z0, x1, z1, y, gap = 0.36) => { const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.7)); for (let i = 1; i <= n; i++) { const x = lerp(x0, x1, i / n), z = lerp(z0, z1, i / n), p = fit(x, z, y, gap); if (Math.hypot(p[0] - x, p[1] - z) > 0.12) return false; } return true; };
  // Somebody else takes a step: not through things, and not over an edge.
  function stepTo(q, x, z, gap = 0.45) {
    [x, z] = fit(x, z, q.y, gap); const ok = (a, b) => floorAt(a, b, q.y)[0] > q.y - 1.2;
    if (!ok(x, z)) { const a = fit(x, q.z, q.y, gap), b = fit(q.x, z, q.y, gap); if (ok(...a)) [x, z] = a; else if (ok(...b)) [x, z] = b; else return false; } q.x = x; q.z = z; return true;
  }
  // Squeezed between others and a wall? Then sideways, to the nearest place with room.
  function room(q, others, r, gap, dt) {
    const near = (x, z) => others.some((o) => o !== q && Math.hypot(o.x - x, o.z - z) < r); if (!near(q.x, q.z)) return; const h = q.y;
    for (const k of [0.25, 0.5, 0.8, 1.1, 1.5]) for (let i = 0; i < 14; i++) { const a = i * 2.4, x = q.x + Math.cos(a) * k, z = q.z + Math.sin(a) * k, p = fit(x, z, h, gap); if (Math.hypot(p[0] - x, p[1] - z) > 0.03 || near(x, z) || Math.abs(floorAt(x, z, h)[0] - h) > 0.6) continue; const m = Math.min(1, (6 * dt) / k); q.x += (x - q.x) * m; q.z += (z - q.z) * m; return; }
  }
  // Where to go next on the way to (x, z): straight there if nothing stands between, else along the way you came yourself.
  const trail = [];
  function guide(q, x, z) {
    const g = q.way || (q.way = { n: 0, ok: true, x, z }); if (g.n-- > 0) return g.ok ? [x, z] : [g.x, g.z]; g.n = 8; if ((g.ok = clear(q.x, q.z, x, z, q.y))) return [x, z]; Object.assign(g, { x, z });
    for (let i = trail.length - 1; i >= 0; i--) { const p = trail[i]; if (clear(q.x, q.z, p[0], p[1], q.y)) { g.x = p[0]; g.z = p[1]; break; } } return [g.x, g.z];
  }
  // A free place on the way you came, so many metres back.
  const behind = (d) => { let k = trail.length - 1, x = me.x, z = me.z; for (; k > 0 && d > 0; k--) { d -= Math.hypot(trail[k][0] - x, trail[k][1] - z); [x, z] = trail[k]; } return trail[Math.max(0, k)] || [me.x, me.z, me.y]; };
  const place = (x, z) => fit(x, -clamp(-z, Math.max(edge, BACK), limit), me.y);
  function setPos(x, z, y = null) { [me.x, me.z] = [x, z]; me.s = -z; const f = floorAt(x, z, y ?? 0.3); me.y = f[0]; me.deck = f[1]; me.vx = me.vz = 0; apart = false; trail.length = 0; Object.assign(tide, { far: -z, k: 0, strain: 0, path: null }); }
  // On a stair you climb: slower, one step and then the next.
  const onSteps = () => { const s = me.deck && me.deck.steps; return !!s && (s === true || s(me.x, me.z)); }; let lastH = 0, risers = 0;

  // The river runs one way. The first steps back are easy; then each one costs more, and between two of them
  // you slide; and whoever still won't turn round is carried to where they turned, along the way they came.
  const EASY = 3.5, tide = { on: false, far: -20, reach: 17, k: 0, strain: 0, ph: 0, path: null, L: 0, t: 0, T: 1, carried: 0, trying: false };
  function against(dt, tx, tz) {
    const b = Math.max(0, tide.far - me.s), u = (tide.k = clamp((b - EASY) / (tide.reach - EASY))), w = smooth(0.5 + 0.5 * Math.sin((tide.ph += dt * 2.7))); tide.trying = tz > 0.2;
    if (tide.trying) { tz = tz * (1 - smooth(u)) - u * u * (0.15 + 6 * w * w); tx *= lerp(1, 0.55, u); } else if (u > 0.35) tz -= (u - 0.35) * (0.5 + 1.1 * w);
    tide.strain = tide.trying && u > 0.5 ? tide.strain + dt : Math.max(0, tide.strain - dt * 0.6); if (tide.strain > 3.8) carry(); return [tx, tz];
  }
  function carry() {
    let best = 0; trail.forEach((p, i) => { if (p[1] < trail[best][1]) best = i; }); tide.strain = 0; if (!trail.length || -trail[best][1] < me.s + 2.5) return;
    const path = [[me.x, me.z, me.y, 0]]; let i = trail.length, L = 0;
    while (i > best) { const a = path[path.length - 1]; let j = best; while (j < i - 1 && !(Math.abs(trail[j][2] - a[2]) < 0.4 && clear(a[0], a[1], trail[j][0], trail[j][1], a[2]))) j++; const p = trail[j]; L += Math.hypot(p[0] - a[0], p[1] - a[1]); path.push([p[0], p[1], p[2], L]); i = j; }
    Object.assign(tide, { path, L, t: 0, T: engine.inXR() ? Math.max(2, L / 1.7) : clamp(L / 5, 1.8, 3.8), carried: tide.carried + 1 }); me.vx = me.vz = 0;
  }
  function carried(dt, xr) {
    const P = tide.path, u = clamp((tide.t += dt) / tide.T), d = (xr ? u : easeInOut(u)) * tide.L; let i = 1; while (i < P.length - 1 && P[i][3] < d) i++;
    const a = P[i - 1], b = P[i], m = clamp((d - a[3]) / Math.max(0.01, b[3] - a[3])), q = xr ? 1 : 1 - Math.exp(-10 * dt); me.x += (lerp(a[0], b[0], m) - me.x) * q; me.z += (lerp(a[1], b[1], m) - me.z) * q; me.s = -me.z;
    const g = floorAt(me.x, me.z, Math.max(me.y, lerp(a[2], b[2], m))); me.y = damp(me.y, g[0] + (xr || !bobOn ? 0 : 0.28 * Math.sin(Math.PI * u)), 8, dt); me.deck = g[1]; me.water = g[0] < 0.03 && !g[1]; me.speed = damp(me.speed, 0, 6, dt);
    tide.k = clamp((tide.far - me.s - EASY) / (tide.reach - EASY)); if (u >= 1) { tide.path = null; me.vz = -0.5; }
  }

  // Behind your own eyes you walk where you look. Once you see yourself from outside, the view turns freely and your feet
  // don't mind it: W leads on, S leads back, A and D to either side; and if something stands there, they go round it.
  let veer = 0, veerTo = 0, look0 = 0, jam = 0, gain = 0, route = null, routeT = 0, apart = false, held = null; const was0 = [0, 0];
  const turnTo = (x, z) => angleDiff(deg(Math.atan2(x - me.x, me.z - z)), deg(me.way));
  // One step from a place at this height: can you take it, and how high do you stand then?
  const stride = (x, z, y, gap = 0.4) => { const g = fit(x, z, y, gap); if (Math.hypot(g[0] - x, g[1] - z) > 0.1) return null; const h = floorAt(x, z, y)[0]; return Math.abs(h - y) > 0.62 ? null : h; };
  const open = (x1, z1) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - me.x, z1 - me.z) / 0.45)); let y = me.y; for (let i = 1; i <= n; i++) if ((y = stride(lerp(me.x, x1, i / n), lerp(me.z, z1, i / n), y)) === null) return false; return true; };
  // Closed in on? The nearest way round, step by step, to a place a little further on.
  function detour() {
    const S = 0.6, R = 18, c = Math.cos(me.way), n = Math.sin(me.way), id = (i, j) => (i + 50) * 100 + j + 50, seen = new Map([[id(0, 0), null]]), q = [[0, 0, me.y]], at = (i, j) => [me.x + (c * i + n * j) * S, me.z + (n * i - c * j) * S];
    for (const [i, j, y] of q) {
      if (j >= 9) { const L = []; for (let p = [i, j]; p; p = seen.get(id(...p))) L.unshift(at(...p)); return L; }
      for (const [a, b] of [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [0, -1]]) { const p = [i + a, j + b]; if (Math.abs(p[0]) > R || Math.abs(p[1]) > R || seen.has(id(...p))) continue; const h = stride(...at(...p), y, 0.44); if (h === null) continue; seen.set(id(...p), [i, j]); q.push([...p, h]); }
    }
    return null;
  }
  function onward(dt, my, mx) {
    const off = angleDiff(deg(me.road ? me.road() : way(me.x, me.s)), deg(me.way)), keysNow = mx || my ? Math.round(Math.atan2(mx, my) / 0.785) : null;
    // Whoever was walking backwards, or sideways, just then goes on as they were until they let go of the key.
    if (!apart) { apart = true; veer = veerTo = jam = 0; route = null; gain = 9; was0[0] = me.x; was0[1] = me.z; held = Math.abs(off) > (Math.abs(my) < Math.abs(mx) ? 45 : 90) ? keysNow : null; } if (held !== keysNow) held = null;
    if (held === null) me.way += rad(off) * (1 - Math.exp(-lerp(1.5, 5, me.out) * dt)); const c = Math.cos(me.way), n = Math.sin(me.way);
    gain += (((me.x - was0[0]) * n - (me.z - was0[1]) * c) / Math.max(dt, 0.001) - gain) * (1 - Math.exp(-4 * dt)); was0[0] = me.x; was0[1] = me.z;
    if (Math.abs(my) < 0.5 || Math.abs(mx) > 0.35 || ride) { veerTo = jam = 0; route = null; }
    else {
      jam = my > 0 && gain < 0.7 && !route ? jam + dt : 0; if (jam > 0.6) { route = detour(); routeT = 5; jam = route ? 0 : -3; }
      if ((look0 -= dt) < 0) {
        look0 = 0.1; const free = (a, d) => { const q = me.way + a + (my < 0 ? Math.PI : 0); return clear(me.x, me.z, me.x + Math.sin(q) * d, me.z - Math.cos(q) * d, me.y); }, first = Math.sign(veerTo) || 1;
        if (route) { let k = 0; for (let i = 1; i < Math.min(9, route.length); i++) if (open(...route[i])) k = i; route.splice(0, k); if (Math.hypot(route[0][0] - me.x, route[0][1] - me.z) < 0.8) route.shift(); if (route.length && (routeT -= 0.1) > 0) veerTo = rad(turnTo(...route[0])); else route = null; }
        else if (free(0, 2.6)) veerTo = 0; else { let to = null; for (let i = 1; i <= 7 && to === null; i++) for (const e of [first, -first]) if (free(e * i * 0.22, i > 5 ? 1.5 : 2.4)) { to = e * i * 0.22; break; } veerTo = to ?? veerTo; }
      }
    }
    veer += (veerTo - veer) * (1 - Math.exp(-(route ? 14 : 9) * dt)); return me.way + veer;
  }

  const f = new THREE.Vector3(), l = new THREE.Vector3();
  function update(dt) {
    const xr = engine.inXR(); let mx = 0, my = 0, run = 1;
    if (script) { owedX = owedY = 0; me.yaw = damp(me.yaw, script.yaw, script.rate, dt); me.pitch = damp(me.pitch, script.pitch, script.rate, dt); } else follow(dt);
    if (tide.path) { carried(dt, xr); apply(xr); return; }
    if (on && !ride && !me.still) {
      const K = (a, b) => (keys.has(a) || keys.has(b) ? 1 : 0);
      my = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown'); mx = K('KeyD', '') - K('KeyA', '');
      if (!script) me.yaw += (K('ArrowRight', '') - K('ArrowLeft', '')) * 85 * dt;
      if (keys.has('ShiftLeft') || keys.has('ShiftRight')) run = WALK.run / WALK.walk;
      if (stick) { mx += stick.dx; my -= stick.dy; }
      if (xr) { const q = engine.sticks(dt); mx += q.x; my += q.y; }
    }
    const n = Math.hypot(mx, my); if (n > 1) { mx /= n; my /= n; }
    let head; if (xr) { camera.getWorldDirection(f); head = me.way = Math.atan2(f.x, -f.z); } else if (me.out > 0.001) head = onward(dt, my, mx); else { head = me.way = rad(me.yaw); apart = false; }
    const stair = onSteps(), v = Math.min((me.slow ?? 1) * (xr ? WALK.walkXR : WALK.walk) * run, (me.cap ?? 99) * (run > 1 ? 1.35 : 1)) * (my < 0 ? 0.75 : 1) * (stair ? 0.74 : 1), c = Math.cos(head), sn = Math.sin(head);
    let tx = (sn * my + c * mx) * v, tz = (-c * my + sn * mx) * v; const k = 1 - Math.exp(-7 * dt); if (tide.on && !ride) [tx, tz] = against(dt, tx, tz); if (me.drift && !ride) { tx += me.drift[0]; tz += me.drift[1]; }
    me.vx += (tx - me.vx) * k; me.vz += (tz - me.vz) * k;
    let x = me.x + me.vx * dt, z = me.z + me.vz * dt;
    if (ride) {                                       // eyes on the phone: your feet follow the river by themselves
      const s = Math.min(ride.max, me.s + ride.v * dt); ride.v = damp(ride.v, ride.to, 2.2, dt); z = -s; x = damp(me.x, mid(s) + ride.off, 1.4, dt); if (ride.off === null) ride.off = 0;
    }
    if (-z < edge + 5) { const p = (edge + 5 + z) * Math.min(1, dt * 3); z -= p; x = damp(x, mid(-z) + clamp(x - mid(-z), -half(-z) - 8, half(-z) + 8), 1, dt); }
    [x, z] = place(x, z);
    const [h, deck] = floorAt(x, z, me.y);
    if (h < me.y - 1.3 && !ride) { me.vx *= 0.2; me.vz *= 0.2; } else {
      const dx = x - me.x, dz = z - me.z, d = Math.hypot(dx, dz); me.x = x; me.z = z; me.s = -z; me.deck = deck; me.y = damp(me.y, h, stair ? 19 : h > me.y ? 14 : 9, dt); me.speed = damp(me.speed, d / Math.max(dt, 0.001), 8, dt);
      me.water = h < 0.03 && !deck; me.step += d; if (!ride) me.walked += d;
      if (!trail.length || Math.hypot(trail[trail.length - 1][0] - x, trail[trail.length - 1][1] - z) > 0.6) { trail.push([x, z, me.y]); if (trail.length > 70) trail.shift(); }
      if (Math.abs(h - lastH) > 0.05) { if (stair && Math.abs(h - lastH) < 0.45) risers++; lastH = h; }
      if (stair ? risers >= (me.speed > 3.4 ? 3 : 2) || me.step > 1.1 : me.step > (me.speed > 5 ? 1.15 : 0.78)) { risers = 0; me.step = 0; lift = -lift || 1; const side = 0.13 * Math.sign(lift); steps.forEach((fn) => fn(me.water ? 'water' : deck && !deck.snow ? 'stone' : me.s > 330 ? 'snow' : 'grass', me.x + Math.cos(head) * side, me.z + Math.sin(head) * side, me.speed)); }
    }
    if (me.s > tide.far) tide.far = me.s; apply(xr);
  }
  let bobT = 0, bob = 0, lastT = 0; const was = new THREE.Vector3(), real = new THREE.Vector3();
  function apply(xr) {
    // In a headset the steps you really take, and leaning, move you as well.
    if (xr) { real.copy(camera.position).sub(was); real.y = 0; was.copy(camera.position); if (real.length() < 0.5) { real.applyQuaternion(rig.quaternion); me.x += real.x; me.z += real.z; me.s = -me.z; }
      rig.position.y = me.y; rig.updateMatrixWorld(true); l.copy(camera.position).applyQuaternion(rig.quaternion); rig.position.x = me.x - l.x; rig.position.z = me.z - l.z; return; }
    const now = performance.now() / 1000, dt = Math.min(0.1, now - lastT); lastT = now;
    bobT += me.speed * dt * 4.0; bob = damp(bob, bobOn && !ride ? clamp(me.speed / 3.5) : 0, 6, dt);
    rig.position.set(me.x, me.y, me.z); rig.rotation.set(0, 0, 0);
    camera.position.set(Math.cos(rad(me.yaw)) * Math.sin(bobT * 0.5) * 0.014 * bob, (camera.userData.eye || WALK.eye) + Math.abs(Math.sin(bobT * 0.5)) * 0.032 * bob, Math.sin(rad(me.yaw)) * Math.sin(bobT * 0.5) * 0.014 * bob);
    camera.rotation.set(rad(me.pitch), rad(-me.yaw), 0, 'YXZ');
    // out: how far the view has stepped back out of you. Your hand still turns it, now round the one who walks there.
    if (me.out > 0.001) { const o = me.out, y = rad(me.yaw), p = rad(clamp(me.pitch, -55, 32)), c = Math.cos(y), n = Math.sin(y), d = (me.back ?? 5) * o, l = 1.05 * o * clamp(camera.aspect - 0.45, 0.15, 1), k = Math.cos(p) * d; camera.position.multiplyScalar(1 - o); camera.position.x += -n * k + c * l; camera.position.z += c * k + n * l; camera.position.y = Math.max(0.95 - me.y, lerp(WALK.eye, me.high ?? 1.5, o) - Math.sin(p) * d);
      // Not through the trunk of the tree.
      if (me.trunk) { const X = me.x + camera.position.x - me.trunk[0], Z = me.z + camera.position.z - me.trunk[2], q = Math.hypot(X, Z) || 1, need = 0.75 * me.trunk[3] + 0.5; if (q < need) { camera.position.x += (X / q) * (need - q); camera.position.z += (Z / q) * (need - q); } } }
  }
  // The feet stand still and only the eyes go on looking about.
  function gaze(dt) { follow(dt); const K = (a) => (keys.has(a) ? 1 : 0); me.yaw += (K('ArrowRight') - K('ArrowLeft')) * 85 * dt; me.speed = 0; me.vx = me.vz = 0; }
  return {
    me, update, apply, gaze, lock, unlock, setPos, floorAt, fit, clear, stepTo, room, guide, behind, keys, tide,
    get locked() { return locked; }, get on() { return on; }, get riding() { return !!ride; },
    setOn: (v) => { on = v; if (!v) { keys.clear(); drag = stick = null; me.vx = me.vz = 0; } },
    setEdge: (v) => { edge = v; }, setLimit: (v) => { limit = v; },
    // The river takes you along at v metres a second, no further than max.
    ride: (v, max = 9999) => { ride = v ? { v: Math.max(me.speed, 1), to: v, max, off: clamp(me.x - mid(me.s), -5, 5) } : null; if (!v) me.vx = me.vz = 0; },
    glide: (y, p, rate = 1.4) => { script = y === null ? null : { yaw: me.yaw + angleDiff(y, me.yaw), pitch: p, rate }; },
    look: (y, p) => { me.yaw = y; me.pitch = p; owedX = owedY = 0; },
    setBob: (v) => { bobOn = v; },
    onClick: (fn) => clicks.push(fn), onStep: (fn) => steps.push(fn), onLock: (fn) => lockFns.push(fn),
  };
}
