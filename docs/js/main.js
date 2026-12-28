// Wires every module together and runs the life: tutorial, three acts with fog between them, the ending.
import * as THREE from 'three';
import { ACTS, RING, TEXT, HINTS, WHISPERS, NOTIFS, TUTORIAL, ATT, QUESTIONS } from './config.js';
import { clamp, fill, hashString, mulberry32, pick, bag, TOUCH } from './util.js';
import { createEngine } from './engine.js';
import { createLook } from './look.js';
import { createAudio } from './audio.js';
import { createSfx } from './sfx.js';
import { createCaptions } from './captions.js';
import { createFx } from './fx.js';
import { createKintsugi } from './kintsugi.js';
import { createAttention } from './attention.js';
import { createWorld } from './world.js';
import { createUI } from './ui.js';
import { runEnding } from './ending.js';

const params = new URLSearchParams(location.search);
const engine = createEngine(document.getElementById('scene'));
const freshStats = () => ({
  time: {}, total: 0, rest: 0, calls: 0, answered: 0, missed: 0, lost: {}, revived: {}, seams: {}, dreamsDone: 0, dreamFlow: false,
  dreamBreaks: 0, worryStare: 0, worryMax: 0, worryAvoid: 0, worryAcks: 0, seedCurled: false, tree: null, cards: 0, putDown: 0,
  buzzes: 0, photo: false, candleWatch: 0,
});

const G = {
  engine, renderer: engine.renderer, scene: engine.scene, camera: engine.camera,
  opts: { quick: params.has('quick'), seated: false, reduceMotion: false, debug: params.has('debug') },
  answers: Object.fromEntries(QUESTIONS.map((q) => [q.key, q.def])),
  phase: 'boot', actKey: 'act1', params: ACTS.tutorial, actTime: 0, lifeTime: 0, clock: 0, M: 1, speed: params.has('demo') ? 1.5 : 1,
  links: { personMult: 1, dim: 0, phoneHeld: 0 }, dreamFocus: false, treeFocused: false, frozen: true, glow: 1,
  lightName: 'act1', lightU: 0.2, stats: freshStats(), log: [], paused: false, running: false,
  rng: mulberry32(1), seedBase: 1, hintsShown: new Set(), whisperBusy: 0, offSelect: null,
  get ringY() { return this.opts.seated ? RING.ySeated : RING.y; },
};
window.__wylw = G;
G.look = createLook(engine.camera, engine.renderer.domElement);
G.audio = createAudio(G);
G.sfx = createSfx(G);
G.captions = createCaptions(G);
G.fx = createFx(G);
G.kintsugi = createKintsugi(G);
G.attention = createAttention(G);
G.world = createWorld(G);
G.ui = createUI(G);
const W = G.world, O = W.objs;

// ---- small async toolkit, all driven by the game clock (so pausing pauses everything) ----
const tickers = [];
G.addTicker = (fn) => tickers.push(fn);
G.sleep = (s) => new Promise((r) => { const at = G.clock + s; tickers.push(() => (G.clock >= at ? (r(), true) : false)); });
G.until = (fn, timeout = Infinity) => new Promise((r) => { const at = G.clock + timeout; tickers.push(() => (fn() || G.clock >= at ? (r(), true) : false)); });
G.tween = (s, fn) => new Promise((r) => { let t = 0; tickers.push((dt) => { t += dt; const u = Math.min(1, t / s); fn(u); return u >= 1 ? (r(), true) : false; }); });

G.text = (k) => fill(TEXT[k] || k, G.answers);
let notifBag = bag(Math.random, NOTIFS);
G.nextNotif = () => notifBag();
G.hint = (id, text) => { if (G.hintsShown.has(id) || G.phase !== 'act') return null; G.hintsShown.add(id); return G.captions.hint(text || HINTS[id], 4); };
G.selectVerb = () => (engine.inXR() ? 'Pinch, or press the trigger,' : TOUCH ? 'Tap' : 'Click');
G.whisper = (thing, force) => {
  if (G.phase !== 'act' || G.dreamFocus || thing.lost || G.clock < G.whisperBusy) return;
  if (!force && thing.gazeAngle < ATT.behind) return;
  if (G.clock - thing.whisperAt < 12) return;
  if (thing.key === 'worry' && G.answers.crisis) return;
  thing.whisperAt = G.clock; G.whisperBusy = G.clock + 3.5;
  let text;
  if (thing.key === 'seed') { text = G.text('seedNeeds'); G.sfx.rustle('seed'); }
  else if (thing.key === 'person' && G.answers.memorial) { text = G.text('memory'); G.sfx.whisper('person'); }
  else { const lines = WHISPERS[thing.key]; if (!lines) return; text = fill(pick(G.rng, lines), G.answers); G.sfx.whisper(thing.key); }
  G.captions.whisper(thing, text);
};
G.setAnswers = (a) => {
  G.answers = a;
  G.seedBase = hashString(JSON.stringify(a));
  G.rng = mulberry32(G.seedBase);
  notifBag = bag(G.rng, NOTIFS);
  W.list.forEach((o) => o.applyAnswers(a));
};
G.clearAnswers = () => {
  for (const k of Object.keys(G.answers)) if (typeof G.answers[k] === 'string') G.answers[k] = '';
  W.list.forEach((o) => o.applyAnswers(G.answers));
  if (G.forget) G.forget();
};
G.onCandleOut = () => { G.candleOut = true; };

// ---- select: trigger, pinch, click, tap or space ----
function select(ev) {
  if (G.offSelect) { G.offSelect(ev); return; }
  const f = G.attention.focus;
  if (f && f.onSelect && G.phase === 'act') f.onSelect();
}
G.look.onClick(select);
engine.onSelect(() => select(null));

// ---- a faint dot 2 m ahead in the headset, so you know where you're looking ----
const dot = new THREE.Mesh(new THREE.CircleGeometry(0.007, 20), new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.4, depthTest: false, toneMapped: false }));
dot.position.z = -2; dot.renderOrder = 2000; dot.visible = false; engine.camera.add(dot);

// ---- behind the landing page: the room turns slowly, beside the words (above them on a phone) ----
W.layout('act2', { fadeIn: false });
W.list.forEach((o) => { if (o.present) o.appear = 1; });
O.seed.g = 0.62;
G.look.reset(-14, -4);
const setAside = (k) => {
  const wide = window.innerWidth > 560 && window.innerWidth / window.innerHeight > 1.2;
  Object.assign(engine.camera.userData, { shiftX: wide ? -0.2 * k : 0, shiftY: wide ? 0 : 0.29 * k });
  engine.fitFov();
};
setAside(1);
engine.onResize(() => { if (G.phase === 'boot' && !G.running) setAside(1); });

// ---- frame loop ----
engine.onUpdate((raw) => {
  if (G.paused) return;
  const dt = raw * G.speed;
  G.clock += dt;
  if (!engine.inXR()) {
    if (G.phase === 'boot') G.look.reset(G.look.yaw + raw * 3.5, -4);
    G.look.update(raw);
  }
  const acting = G.phase === 'act';
  if (acting || G.phase === 'tutorial') G.attention.update(dt, W.list, acting);
  G.M = acting && O.phone.present && O.phone.focused && !O.phone.faceDown ? G.params.phone.warp : 1;
  if (acting) { G.actTime += dt; G.lifeTime += dt * G.M; }
  G.treeFocused = G.treeFocused && O.seed.focused;
  G.links.dim = O.worry.present && G.phase !== 'ending' ? clamp((O.worry.s - 1) / 1) * 0.45 + O.worry.rum * 0.3 : 0;
  if (acting) G.lightU = G.actKey === 'act3' ? 1 - O.candle.w : clamp(G.lifeTime / G.params.length);
  if (acting && G.params.darkenLast) W.lightBoost = 1 - 0.85 * clamp((G.lifeTime - (G.params.length - G.params.darkenLast)) / G.params.darkenLast);
  for (const o of W.list) if (o.root.visible) o.update(dt);
  W.update(dt);
  G.kintsugi.update(dt);
  G.fx.update(dt);
  G.captions.update(dt);
  G.audio.update(dt);
  for (let i = tickers.length - 1; i >= 0; i--) if (tickers[i](dt)) tickers.splice(i, 1);
  if (acting) checkHints();
  dot.visible = engine.inXR() && G.running;
  if (G.opts.debug) hud();
});

let lookDown = null;
function checkHints() {
  if (G.actKey === 'act1' && G.actTime > 40 && !G.stats.dreamFlow) G.hint('dream');
  if (O.worry.present && G.stats.worryStare > 5 && O.worry.s > 1.5) G.hint('worry');
  if (G.actKey === 'act3' && G.actTime > 10 && !O.candle.everFocused) lookDown = G.hint('candle') || lookDown;
  if (lookDown && G.attention.pitch < -20) { G.captions.dismiss(lookDown); lookDown = null; }   // out of the way once you do
  if (engine.isAR()) {
    const e = new THREE.Vector3(); G.camera.getWorldPosition(e);
    if (Math.hypot(e.x - W.group.position.x, e.z - W.group.position.z) > 3 && G.clock > (G.centerAt || 0)) { G.centerAt = G.clock + 8; G.captions.hint(G.text('center'), 3); }
  }
}

// ---- the life ----
G.start = (mode) => {
  if (mode === 'screen') { run(); return; }
  engine.enterXR(mode, document.getElementById('ui')).then(run).catch((err) => {
    console.warn(err);
    document.getElementById('readyHint').textContent = 'Could not enter immersive mode here. You can start on screen.';
  });
};

async function run() {
  if (G.running) return;
  G.running = true;
  G.audio.init();
  G.ui.hideAll();
  document.body.classList.remove('menu');
  document.body.classList.add('playing');
  G.camera.userData.eye = G.opts.seated ? RING.eyeSeated : RING.eye;
  if (engine.inXR()) {
    G.look.setEnabled(false); engine.setSnap(G.opts.seated);
    if (engine.isAR()) W.setAR(true);
    document.body.classList.add('xr');
  } else { G.camera.position.y = G.camera.userData.eye; G.look.reset(0, -3); }
  W.list.forEach((o) => { o.hide(); o.appear = 0; o.root.visible = false; });
  W.lightBoost = 1; W.age = 0; O.seed.g = G.opts.debug && params.has('grow') ? +params.get('grow') : 0.05;
  setAside(0);
  await G.sleep(0.6);
  if (engine.inXR()) W.align(); else W.unalign();
  const startAt = params.get('act');
  if (!startAt) await tutorial();
  if (G.opts.quick) await act('quick');
  else {
    if (!startAt || startAt === '1') { await act('act1'); await transition('transition1', 'act2'); }
    else settle('act2');
    if (startAt !== '3') { await act('act2'); await transition('transition2', 'act3'); }
    else settle('act3');
    await act('act3');
  }
  await runEnding(G);
}

async function tutorial() {
  const p = O.person;
  G.phase = 'tutorial'; G.actKey = 'tutorial'; G.params = ACTS.tutorial; G.lightName = 'act1'; G.lightU = 0.05; G.frozen = false;
  G.audio.setKey(ACTS.act1.music); G.audio.setBed('morning');
  p.place(0, RING.r, G.ringY); p.show(); p.v = 1; p.tutorialLock = true; p.beginAct(ACTS.tutorial);
  await G.sleep(1.8);
  const say = (i, hold) => G.captions.center(fill(TUTORIAL[i], G.answers), hold, -17);
  const turn = engine.inXR() ? 'Turn your head, or turn around.' : TOUCH ? (G.look.gyro ? 'Move your phone, or drag, to turn.' : 'Drag to turn around.') : 'Drag to turn around, or use the arrow keys.';
  let c = say(0, 999), t0 = G.clock;
  await G.until(() => p.focused && p.dwell > 1.2 && G.clock - t0 > 2.6, 16);
  G.captions.dismiss(c); c = say(1, 999); t0 = G.clock;
  let nudged = false;
  await G.until(() => {
    if (!nudged && G.clock - t0 > 7 && p.inView) { nudged = true; G.captions.hint(turn, 5); }
    return !p.inView && p.v < 0.8;
  }, 40);
  G.captions.dismiss(c);
  const sawFade = !p.inView;
  c = say(2, 2.8);
  await G.sleep(3.2);
  if (sawFade) {
    c = say(3, 999); t0 = G.clock;
    await G.until(() => p.focused && p.v > 0.92 && G.clock - t0 > 1.5, 20);
    G.captions.dismiss(c);
    await G.sleep(0.6);
  }
  say(4, 3.4);
  await G.sleep(3.8);
  p.tutorialLock = false; p.damaged = false; p.deep = false; p.v = 1; p.updateState();
}

async function act(key) {
  const P = ACTS[key];
  G.params = P; G.actKey = key; G.actTime = 0; G.lifeTime = 0; G.lightName = P.light; G.lightU = 0; G.candleOut = false;
  G.audio.setKey(P.music); G.audio.setBed(P.bed);
  W.layout(key);
  for (const o of W.list) if (o.present) o.beginAct(P, key);
  G.phase = 'act'; G.frozen = false;
  G.captions.title(P.open, 4.2, 15); G.sfx.title();   // clear of whatever is in front of you
  await G.until(() => G.forceEnd || (key === 'act3' ? G.candleOut : G.lifeTime >= P.length));
  if (G.forceEnd && key === 'act3' && !G.candleOut) { O.candle.w = 0; await G.until(() => G.candleOut); }
  G.forceEnd = false;
  G.phase = 'between'; G.frozen = true; G.M = 1; G.dreamFocus = false; G.treeFocused = false;
  G.attention.clear();
}

// Fog rises, the decades pass (settled by rule, not animated), the fog clears on a new arrangement.
async function transition(textKey, next) {
  G.phase = 'transition';
  G.captions.clear();
  W.fogTarget = 30; G.sfx.transition();
  await G.sleep(1.7);
  G.captions.title(G.text(textKey), 3);
  settle(next);
  W.layout(next);
  await G.sleep(3.6);
  W.fogTarget = 1;
  await G.sleep(1.6);
}

function settle(next) {
  for (const o of W.list) {
    if (!o.present) continue;
    if (o.usesVitality) {
      if (o.lost) o.makeGhost();
      else if (!o.ghost) { o.v = Math.max(0.15, o.v - 0.1); if (o.v < 0.5) o.damaged = true; o.updateState(); }
    }
    o.settle(next);
  }
}

// ---- pausing: headset off, tab hidden, or immersive session ended mid-life ----
G.pause = () => {
  if (G.paused || !G.running || G.phase === 'ending' || G.phase === 'done') return;
  G.paused = true; G.audio.suspend(true);
  document.getElementById('btnReVR').hidden = !G.xrMode;
  document.body.classList.remove('playing');
  G.ui.show('paused');
};
G.resume = (mode) => {
  const go = () => {
    G.paused = false; G.audio.suspend(false); G.ui.hideAll(); document.body.classList.add('playing');
    if (engine.inXR()) { G.look.setEnabled(false); if (mode !== 'screen') W.align(); } else { G.look.setEnabled(true); W.unalign(); G.camera.position.y = G.camera.userData.eye || 1.6; }
  };
  if (mode === 'screen') go(); else engine.enterXR(mode, document.getElementById('ui')).then(go).catch(() => go());
};
engine.onSessionStart((m) => { G.xrMode = m; });
engine.onSessionEnd(() => { G.look.setEnabled(true); W.setAR(false); document.body.classList.remove('xr'); if (G.phase !== 'ending') G.pause(); });
engine.onVisibility((v) => { if (v === 'visible') { if (G.paused && engine.inXR()) G.resume('screen'); } else G.pause(); });
engine.onReset(() => W.align());
document.addEventListener('visibilitychange', () => { if (document.hidden && !engine.inXR()) G.pause(); });

// ---- debug: ?debug=1 shows state; F = 4x speed, N = end this act ----
const dbg = document.getElementById('debug');
if (G.opts.debug) dbg.hidden = false;
window.addEventListener('keydown', (e) => {
  if (!G.opts.debug || document.activeElement?.tagName === 'INPUT') return;
  if (e.key === 'f' || e.key === 'F') G.speed = G.speed === 4 ? 1 : 4;
  if (e.key === 'n' || e.key === 'N') G.forceEnd = true;
});
if (G.opts.debug) {
  window.__sim = async (seconds, { dt = 1 / 30, render = true } = {}) => {
    if (G.paused) { G.paused = false; G.ui.hideAll(); document.body.classList.add('playing'); }
    const n = Math.max(1, Math.round(seconds / dt));
    for (let i = 0; i < n; i++) {
      engine.step(dt, render && i === n - 1);
      for (let k = 0; k < 8; k++) await null;
    }
  };
  window.__live = () => engine.setManual(false);
}
function hud() {
  const f = (x) => (x ?? 0).toFixed(2), a = G.attention;
  const rows = W.list.filter((o) => o.present).map((o) => `${o.key.padEnd(7)} v ${f(o.v)} ${o.state.padEnd(6)} a ${f(o.a)} ${o.focused ? 'FOCUS ' + f(o.dwell) : ''}`);
  dbg.textContent = [
    `${G.phase} ${G.actKey}  t ${f(G.actTime)}  life ${f(G.lifeTime)}  M ${G.M}  x${G.speed}`,
    `yaw ${f(a.yaw)} pitch ${f(a.pitch)} focus ${a.focus ? a.focus.key : '-'} rest ${a.resting}`,
    ...rows,
    `worry s ${f(O.worry.s)} phone P ${f(O.phone.P)} seed g ${f(O.seed.g)} c ${f(O.seed.c)} candle w ${f(O.candle.w)}`,
    `log ${G.log.length}  calls ${G.stats.calls}/${G.stats.answered}  cards ${G.stats.cards}`,
  ].join('\n');
}

// ---- ready: the room fades in, and a tap made while this was still loading counts ----
window.WYLW_READY = true;
engine.prewarm().then(() => document.body.classList.add('live'));
if (window.WYLW_TAP) window.WYLW_TAP.click();

if (params.has('skip')) {
  G.opts.quick = params.has('quick');
  G.setAnswers({ ...G.answers, memorial: false, crisis: false });
  if (params.has('auto')) G.start('screen'); else G.ui.ready();
}
