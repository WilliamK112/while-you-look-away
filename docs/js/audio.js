// The audio graph: HRTF voices per object, a shared room reverb, a limiter,
// ambient beds per act, two continuous loops, and the "your head is the mixing desk" mix.
import * as THREE from 'three';
import { clamp } from './util.js';

const SCALES = { major: [0, 2, 4, 7, 9], minor: [0, 3, 5, 7, 10] };

export function createAudio(G) {
  const A = { ctx: null, muted: false };
  let master, reverb, noiseBuf, brownBuf;
  const voices = {}, loops = {};
  let bed = null, key = { root: 293.66, steps: SCALES.major };
  const p = new THREE.Vector3(), f = new THREE.Vector3(), u = new THREE.Vector3(), q = new THREE.Quaternion();

  function init() {
    if (A.ctx) { A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = (A.ctx = new AC());
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -9; comp.knee.value = 4; comp.ratio.value = 14; comp.attack.value = 0.002; comp.release.value = 0.2;
    const ceiling = ctx.createGain(); ceiling.gain.value = 0.89;
    master.connect(comp); comp.connect(ceiling); ceiling.connect(ctx.destination);
    reverb = ctx.createConvolver();
    reverb.buffer = impulse(2.5, 2.4);
    const wet = ctx.createGain(); wet.gain.value = 0.55;
    reverb.connect(wet); wet.connect(master);
    noiseBuf = makeNoise(false); brownBuf = makeNoise(true);
  }

  function impulse(seconds, decay) {
    const ctx = A.ctx, len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * (i < 40 ? i / 40 : 1);
    }
    return buf;
  }

  function makeNoise(brown) {
    const ctx = A.ctx, len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
    }
    return buf;
  }

  // One spatial voice per object: input -> attention mix -> HRTF panner -> master (+ reverb send).
  function voice(k) {
    if (!A.ctx) return null;
    if (voices[k]) return voices[k];
    const ctx = A.ctx;
    const input = ctx.createGain(), mix = ctx.createGain(), send = ctx.createGain();
    const panner = ctx.createPanner();
    panner.panningModel = 'HRTF'; panner.distanceModel = 'inverse';
    panner.refDistance = 1; panner.maxDistance = 40; panner.rolloffFactor = 0.7;
    send.gain.value = 0.35;
    input.connect(mix); mix.connect(panner); panner.connect(master); panner.connect(send); send.connect(reverb);
    return (voices[k] = { input, mix, panner, send });
  }

  // Where a sound should go: an object's voice, or the plain (non-spatial) master with some reverb.
  function dest(k) {
    if (!A.ctx) return null;
    if (k && G.world && G.world.objs[k]) return voice(k).input;
    if (!voices._plain) {
      const g = A.ctx.createGain(), s = A.ctx.createGain();
      s.gain.value = 0.3; g.connect(master); g.connect(s); s.connect(reverb);
      voices._plain = { input: g };
    }
    return voices._plain.input;
  }

  function setKey(music) { key = { root: music.root, steps: SCALES[music.scale] || SCALES.major }; }
  const note = (i) => key.root * Math.pow(2, key.steps[((i % 5) + 5) % 5] / 12 + Math.floor(i / 5));

  // Continuous loops: the dream's pad, the worry's drone, and the warm open chord under the ending.
  function loop(k, prm) {
    if (!A.ctx) return;
    const ctx = A.ctx, t = ctx.currentTime;
    let L = loops[k];
    if (!L) {
      L = loops[k] = { out: ctx.createGain(), oscs: [] };
      L.out.gain.value = 0;
      if (k !== 'worry') {
        L.degs = k === 'dream' ? [0, 3, 6] : [0, 3, 7];
        L.filter = ctx.createBiquadFilter(); L.filter.type = 'lowpass'; L.filter.Q.value = 0.7;
        L.degs.forEach((deg, i) => {
          const o = ctx.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth';
          o.frequency.value = note(deg) / 2; o.detune.value = (i - 1) * 6;
          const g = ctx.createGain(); g.gain.value = i === 0 ? 0.5 : 0.12;
          o.connect(g); g.connect(L.filter); o.start(); L.oscs.push(o);
        });
        L.filter.connect(L.out);
      } else {
        const base = key.root / 4;
        L.a = ctx.createOscillator(); L.a.type = 'sine'; L.a.frequency.value = base;
        L.b = ctx.createOscillator(); L.b.type = 'sine'; L.b.frequency.value = base;
        L.c = ctx.createOscillator(); L.c.type = 'triangle'; L.c.frequency.value = base / 2;
        const gc = ctx.createGain(); gc.gain.value = 0.35;
        [L.a, L.b].forEach((o) => { o.connect(L.out); o.start(); });
        L.c.connect(gc); gc.connect(L.out); L.c.start();
        L.base = base;
      }
      L.out.connect(dest(k));
    }
    if (k !== 'worry') {
      L.out.gain.setTargetAtTime(clamp(prm.gain) * 0.1, t, prm.ease ?? 0.3);
      L.filter.frequency.setTargetAtTime(250 + 2200 * clamp(prm.cutoff), t, 0.3);
      L.degs.forEach((deg, i) => L.oscs[i].frequency.setTargetAtTime(note(deg) / 2, t, 1.5));
    } else {
      L.out.gain.setTargetAtTime(clamp(prm.gain) * 0.22, t, 0.3);
      L.b.frequency.setTargetAtTime(L.base + 0.4 + 4.5 * clamp(prm.beat), t, 0.4);
    }
  }

  // Ambient beds: morning air and birds, distant city, quiet night and crickets.
  function setBed(name) {
    if (!A.ctx || (bed && bed.name === name)) return;
    const ctx = A.ctx, t = ctx.currentTime;
    if (bed) { const old = bed; old.gain.gain.setTargetAtTime(0, t, 0.8); setTimeout(() => old.srcs.forEach((s) => s.stop()), 4000); }
    if (!name) { bed = null; return; }
    const gain = ctx.createGain(); gain.gain.value = 0; gain.connect(master);
    const src = ctx.createBufferSource(); src.buffer = name === 'city' ? brownBuf : noiseBuf; src.loop = true;
    const filt = ctx.createBiquadFilter();
    if (name === 'morning') { filt.type = 'bandpass'; filt.frequency.value = 1800; filt.Q.value = 0.4; }
    else if (name === 'city') { filt.type = 'lowpass'; filt.frequency.value = 320; }
    else { filt.type = 'lowpass'; filt.frequency.value = 700; }
    src.connect(filt); filt.connect(gain); src.start();
    const level = { morning: 0.035, city: 0.11, night: 0.025, ending: 0.02 }[name] ?? 0.03;
    gain.gain.setTargetAtTime(level, t, 1.5);
    bed = { name, gain, srcs: [src], next: 1 + Math.random() * 2 };
  }

  function bedEvents(dt) {
    if (!bed || !A.ctx) return;
    if ((bed.next -= dt) > 0) return;
    const ctx = A.ctx, t = ctx.currentTime, r = Math.random;
    if (bed.name === 'morning') {
      bed.next = 1.5 + r() * 4;
      const n = 2 + Math.floor(r() * 4), base = 2600 + r() * 1800, pan = ctx.createStereoPanner(); pan.pan.value = r() * 2 - 1; pan.connect(bed.gain);
      for (let i = 0; i < n; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * (0.09 + r() * 0.05);
        o.frequency.setValueAtTime(base, s); o.frequency.exponentialRampToValueAtTime(base * (1.2 + r() * 0.5), s + 0.06);
        g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.5, s + 0.01); g.gain.exponentialRampToValueAtTime(0.001, s + 0.08);
        o.connect(g); g.connect(pan); o.start(s); o.stop(s + 0.1);
      }
    } else if (bed.name === 'night') {
      bed.next = 0.8 + r() * 2.2;
      const pan = ctx.createStereoPanner(); pan.pan.value = r() * 2 - 1; pan.connect(bed.gain);
      for (let i = 0; i < 3; i++) {
        const o = ctx.createOscillator(), g = ctx.createGain(), s = t + i * 0.07;
        o.frequency.value = 4300 + r() * 200; g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(0.35, s + 0.005); g.gain.exponentialRampToValueAtTime(0.001, s + 0.04);
        o.connect(g); g.connect(pan); o.start(s); o.stop(s + 0.05);
      }
    } else if (bed.name === 'city') {
      bed.next = 5 + r() * 8;
      const src = ctx.createBufferSource(), f2 = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf; f2.type = 'bandpass'; f2.Q.value = 1.2;
      f2.frequency.setValueAtTime(300, t); f2.frequency.exponentialRampToValueAtTime(1400, t + 1.4); f2.frequency.exponentialRampToValueAtTime(250, t + 3);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.18, t + 1.4); g.gain.linearRampToValueAtTime(0, t + 3);
      src.connect(f2); f2.connect(g); g.connect(bed.gain); src.start(t); src.stop(t + 3.1);
    } else bed.next = 5;
  }

  function mix() {
    const t = A.ctx.currentTime;
    for (const k of Object.keys(voices)) {
      const o = G.world && G.world.objs[k];
      if (!o) continue;
      let g = o.focused ? 2.0 : o.inView ? 1.0 : 0.63;
      if (G.dreamFocus && k !== 'dream') g *= 0.5;
      voices[k].mix.gain.setTargetAtTime(g, t, 0.1);
      o.focusWorld(p);
      const P = voices[k].panner;
      if (P.positionX) { P.positionX.setTargetAtTime(p.x, t, 0.03); P.positionY.setTargetAtTime(p.y, t, 0.03); P.positionZ.setTargetAtTime(p.z, t, 0.03); }
      else P.setPosition(p.x, p.y, p.z);
    }
  }

  function update(dt) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime, L = A.ctx.listener;
    G.camera.getWorldPosition(p); G.camera.getWorldDirection(f); G.camera.getWorldQuaternion(q);
    u.set(0, 1, 0).applyQuaternion(q);
    if (L.positionX) {
      L.positionX.setTargetAtTime(p.x, t, 0.02); L.positionY.setTargetAtTime(p.y, t, 0.02); L.positionZ.setTargetAtTime(p.z, t, 0.02);
      L.forwardX.setTargetAtTime(f.x, t, 0.02); L.forwardY.setTargetAtTime(f.y, t, 0.02); L.forwardZ.setTargetAtTime(f.z, t, 0.02);
      L.upX.setTargetAtTime(u.x, t, 0.02); L.upY.setTargetAtTime(u.y, t, 0.02); L.upZ.setTargetAtTime(u.z, t, 0.02);
    } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
    mix();
    bedEvents(dt);
  }

  function setMuted(m) {
    A.muted = m;
    if (A.ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, A.ctx.currentTime, 0.05);
  }
  function suspend(on) { if (A.ctx) (on ? A.ctx.suspend() : A.ctx.resume()).catch(() => {}); }
  function silenceLoops() { if (!A.ctx) return; for (const k of Object.keys(loops)) loops[k].out.gain.setTargetAtTime(0, A.ctx.currentTime, 0.5); }

  return {
    init, voice, dest, loop, setBed, setKey, note, update, setMuted, suspend, silenceLoops,
    get ctx() { return A.ctx; }, get muted() { return A.muted; },
    get noise() { return noiseBuf; }, get reverb() { return reverb; }, get master() { return master; },
  };
}
