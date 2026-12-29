// Puts the painting together and starts it.
import { createEngine, LAYER } from './engine.js';
import { createLand } from './land.js';
import { createSky } from './sky.js';
import { createWater } from './water.js';
import { createFlora } from './flora.js';
import { createTown } from './town.js';
import { createPeople } from './people.js';
import { createFauna } from './fauna.js';
import { createAir } from './air.js';
import { createRoll } from './roll.js';
import { createWalk } from './walk.js';
import { createCaptions } from './captions.js';
import { createSound } from './sound.js';
import { createCompanion } from './companion.js';
import { createDream, createLights, createPhone, createTree, createWorry } from './things.js';
import { createFinds } from './finds.js';
import { createChild } from './child.js';
import { createGather } from './gather.js';
import { createJourney } from './journey.js';
import { createFinale } from './finale.js';
import { createUI } from './ui.js';
import { Paint, U } from './paint.js';

const engine = createEngine(document.getElementById('scene')), { scene, camera } = engine;
const G = { engine, scene, camera, post: engine.post, vars: {}, clock: 0, age: 0, edge: -9999, front: 133, yaw: 0, pitch: 0, free: false, gone: false, phoneUp: false };
G.land = createLand(); G.sky = createSky(); G.water = createWater(engine.renderer); G.town = createTown(G.land); G.flora = createFlora(G.land); G.people = createPeople(G.land, G.town);
G.fauna = createFauna(G.land, G.water); G.air = createAir(); G.roll = createRoll();
scene.add(G.land.root, G.sky.mesh, engine.layerOf(G.water.mesh, LAYER.surface), G.fauna.root, G.air.root, G.roll.root); engine.setWater(G.water); engine.setSnap(true);
G.walk = createWalk(engine, G.land, G.town); G.captions = createCaptions(G); G.sound = createSound(G);
G.companion = createCompanion(G); G.dream = createDream(G); G.worry = createWorry(G); G.phone = createPhone(G); G.tree = createTree(G, G.flora); G.lights = createLights(G); G.finds = createFinds(G); G.child = createChild(G); G.gather = createGather(G);
G.journey = createJourney(G); G.finale = createFinale(G); G.ui = createUI(G);
engine.onUpdate((dt) => { if (!G.journey.paused) G.journey.update(dt); });

U.uDraw.value = 0; G.journey.lens(0);
if (new URLSearchParams(location.search).has('debug')) window.__wylw = Object.assign(G, { U, Paint });
engine.prewarm().then(() => G.ui.ready());
window.WYLW_READY = true;
