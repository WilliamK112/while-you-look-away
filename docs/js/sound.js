// All sound is made here, live, with no recordings: plucked strings, a bamboo flute, bells, water,
// wind, paper. It follows your age and your pace. Only the phone is out of tune.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';

const KEY = [{ root: 293.66, sc: [0, 2, 4, 7, 9], beat: 0.4 }, { root: 329.63, sc: [0, 3, 5, 7, 10], beat: 0.29 }, { root: 246.94, sc: [0, 2, 4, 7, 9], beat: 0.5 }, { root: 220, sc: [0, 3, 5, 7, 10], beat: 0.82 }];

export function createSound(G) {
  let ctx = null, master, reverb, noiseBuf, brownBuf, fade = null, muted = false, music = null;
  const strings = new Map(), beds = {}, plains = new Map(), places = [], hoofs = [], coins = [], p = new THREE.Vector3(), f = new THREE.Vector3(), q = new THREE.Quaternion(), u = new THREE.Vector3();
  const ok = () => !!ctx && !muted, now = () => ctx.currentTime, rnd = Math.random;
  let age = 0;
  const note = (i, a = age) => { const k = KEY[a]; return k.root * Math.pow(2, k.sc[((i % 5) + 5) % 5] / 12 + Math.floor(i / 5)); };

  function init() {
    if (ctx) { ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.knee.value = 5; comp.ratio.value = 12; comp.attack.value = 0.002; comp.release.value = 0.2;
    const top = ctx.createGain(); top.gain.value = 0.88; master.connect(comp); comp.connect(top); top.connect(ctx.destination);
    const n = Math.floor(ctx.sampleRate * 3.2), ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += ((rnd() * 2 - 1) - l) * lerp(0.7, 0.12, i / n); d[i] = l * Math.pow(1 - i / n, 2.6) * Math.min(1, i / 60); } }
    reverb = ctx.createConvolver(); reverb.buffer = ir; const wet = ctx.createGain(); wet.gain.value = 0.8; reverb.connect(wet); wet.connect(master);
    const mk = (brown) => { const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < len; i++) { const w = rnd() * 2 - 1; if (brown) { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } return b; };
    noiseBuf = mk(false); brownBuf = mk(true); bakeAll(); music = { next: now() + 0.3, step: 0, at: 5, level: 0, rest: 0 };
  }
  // ---- where a sound comes from: a place in the world, or nowhere in particular ----
  // Working out a place for two ears is dear, and a herd at full gallop would ask for fifty new ones every second. So there are a
  // few of them, each lent to one sound after another; your own feet, and the herd, have theirs to themselves.
  const plain = (send = 0.3, gain = 1) => { const k = send + ':' + gain; if (plains.has(k)) return plains.get(k); const g = ctx.createGain(), s = ctx.createGain(); g.gain.value = gain; s.gain.value = send; g.connect(master); g.connect(s); s.connect(reverb); plains.set(k, g); return g; };
  function place() {
    const g = ctx.createGain(), n = ctx.createPanner(), s = ctx.createGain(); n.panningModel = 'HRTF'; n.distanceModel = 'inverse'; n.refDistance = 4; n.rolloffFactor = 0.9; g.connect(n); n.connect(master); n.connect(s); s.connect(reverb); return (g.place = { g, n, s, until: 0 });
  }
  function move(P, pos, send, gain) {
    const { g, n, s } = P; g.gain.value = gain; s.gain.value = send; if (n.positionX) { n.positionX.value = pos.x; n.positionY.value = pos.y ?? 1; n.positionZ.value = pos.z; } else n.setPosition(pos.x, pos.y ?? 1, pos.z); return g;
  }
  function at(pos, send = 0.35, gain = 1) {
    if (!pos) return plain(send, gain); const t = now(); let P = places.find((q) => q.until < t); if (!P && places.length < 16) places.push((P = place())); if (!P) P = places.reduce((a, b) => (b.until < a.until ? b : a)); P.until = t + 0.05; return move(P, pos, send, gain);
  }
  // It is taken until the last sound in it has died away; and what has sounded is taken down.
  const hold = (d, end, src, ...rest) => { if (d.place) d.place.until = Math.max(d.place.until, end); if (src) src.onended = () => { for (const x of rest) x.disconnect(); }; };
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  const low = (freq, k = 0.7) => { const x = ctx.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = freq; x.Q.value = k; return x; };
  function osc(d, type, freq, t, dur, peak, a = 0.005, filt = null, to = null) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + dur * 0.8); env(g, t, peak, a, dur); if (filt) { o.connect(filt); filt.connect(g); } else o.connect(g); g.connect(d); o.start(t); o.stop(t + a + dur + 0.05); hold(d, t + a + dur, o, g); return o; }
  function hiss(d, t, dur, peak, type, freq, k = 1, to = null, a = 0.01) { const s = ctx.createBufferSource(), x = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; x.type = type; x.Q.value = k; x.frequency.setValueAtTime(freq, t); if (to) x.frequency.exponentialRampToValueAtTime(to, t + a + dur); env(g, t, peak, a, dur); s.connect(x); x.connect(g); g.connect(d); s.start(t, rnd() * 2); s.stop(t + a + dur + 0.05); hold(d, t + a + dur, s, g); }
  // A plucked string (Karplus-Strong): a burst of noise going round a loop, losing its edge.
  function string(freq, bright = 0.5) {
    const k = Math.round(freq * 2) + ':' + bright; if (strings.has(k)) return strings.get(k);
    const sr = ctx.sampleRate, N = Math.max(8, Math.round(sr / freq)), n = Math.floor(sr * 2.8), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), r = new Float32Array(N); let l = 0;
    for (let i = 0; i < N; i++) { l += ((rnd() * 2 - 1) - l) * (0.25 + 0.7 * bright); r[i] = l; }
    const loss = 0.9985 - 0.0025 * (freq / 800), s = 0.5 - 0.25 * bright, p = loss * (1 - s), q2 = loss * s, F = Math.floor(sr * 1.5); if (!fade) { fade = new Float32Array(F); for (let i = 0; i < F; i++) fade[i] = (1 - i / F) ** 1.6; }
    for (let i = 0, j = 0; i < n; i++) { const y = r[j], x = j + 1 === N ? 0 : j + 1; d[i] = y; r[j] = p * y + q2 * r[x]; j = x; } for (let i = 0, a = n - F; i < F; i++) d[a + i] *= fade[i];
    strings.set(k, b); return b;
  }
  function pluck(d, freq, t, gain = 0.3, bright = 0.5, bendTo = 0) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = string(freq, bright); g.gain.value = gain; if (bendTo) { s.playbackRate.setValueAtTime(1, t + 0.12); s.playbackRate.linearRampToValueAtTime(bendTo, t + 0.24); } s.connect(g); g.connect(d); s.start(t); hold(d, t + 2.6, s, g); }
  function flute(d, notes, t, gain = 0.06) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain(), n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain(); o.type = 'triangle'; o2.type = 'sine'; v.frequency.value = 5.1; vg.gain.value = 5; v.connect(vg); vg.connect(o.detune); vg.connect(o2.detune);
    n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.Q.value = 2; ng.gain.value = 0.09; n.connect(nf); nf.connect(ng); ng.connect(g); o.connect(g); const o2g = ctx.createGain(); o2g.gain.value = 0.35; o2.connect(o2g); o2g.connect(g); g.connect(d); g.gain.setValueAtTime(0.0001, t); let x = t;
    for (const [i, len] of notes) { const fq = note(i) * 2; o.frequency.setTargetAtTime(fq, x, 0.03); o2.frequency.setTargetAtTime(fq * 2, x, 0.03); nf.frequency.setTargetAtTime(fq * 1.5, x, 0.03); g.gain.setTargetAtTime(gain, x, 0.06); g.gain.setTargetAtTime(gain * 0.55, x + len * 0.7, 0.12); x += len; }
    o.frequency.setValueAtTime(note(notes[0][0]) * 1.9, t); g.gain.setTargetAtTime(0.0001, x, 0.18); for (const s of [o, o2, v, n]) { s.start(t); s.stop(x + 1.2); } hold(d, x + 1.2, o, g, vg);
  }
  function bell(d, freq, t, peak, dur = 2.6) { osc(d, 'sine', freq, t, dur, peak, 0.004); osc(d, 'sine', freq * 2.76, t, dur * 0.45, peak * 0.3, 0.003); osc(d, 'sine', freq * 5.4, t, dur * 0.2, peak * 0.12, 0.002); }

  // What is heard by the dozen is made beforehand: ten hoofbeats, eight coins. No two in a row are the same.
  function bake(sec, list, i, fn) { const live = ctx, off = new OfflineAudioContext(1, Math.ceil(sec * live.sampleRate), live.sampleRate); ctx = off; fn(off.destination); ctx = live; off.startRendering().then((b) => { list[i] = b; }).catch(() => {}); }
  function bakeAll() {
    if (!window.OfflineAudioContext) return; for (let i = 0; i < 10; i++) { const r = (i + 0.5) / 10; bake(0.16, hoofs, i, (d) => { osc(d, 'sine', 120 + r * 50, 0.002, 0.07, 0.14, 0.002, null, 58); hiss(d, 0.002, 0.035, 0.09, 'bandpass', 900 + r * 900, 1.6, 600, 0.002); }); }
    for (let i = 0; i < 8; i++) { const k = i < 4 ? 1 : 0.5, f0 = 2050 * (1 + 0.28 * ((i % 4) / 3)); bake(1.1, coins, i, (d) => { for (const [r, g, l] of [[1, 0.05, 0.9], [1.53, 0.035, 0.6], [2.37, 0.022, 0.35], [3.11, 0.012, 0.2]]) osc(d, 'sine', f0 * r, 0.002, l * (0.4 + 0.6 * k), g, 0.002); hiss(d, 0.002, 0.02, 0.03, 'highpass', 5200, 1, null, 0.001); }); }
  }
  const play1 = (d, b, t, gain = 1) => { const s = ctx.createBufferSource(); s.buffer = b; if (gain === 1) s.connect(d); else { const g = ctx.createGain(); g.gain.value = gain; s.connect(g); g.connect(d); hold(d, t + b.duration, s, g); } s.start(t); };

  // ---- music: written as you go ----
  function play() {
    const M = music, t = M.next, K = KEY[age], out = M.out || (M.out = plain(0.5, 1)), quick = clamp((G.walk?.me.speed || 0) / 6), beat = K.beat * lerp(1.12, 0.86, quick), s = M.step++ % 16, L = M.level;
    M.next += beat; if (L < 0.02) return;
    if (s % 8 === 0) { pluck(out, note(s ? -3 : -5), t, 0.42 * L, 0.25); if (age === 3) pluck(out, note(-10), t + 0.02, 0.3 * L, 0.15); }
    if (age === 1 && s % 4 === 2) { osc(out, 'sine', 118, t, 0.16, 0.16 * L, 0.002, null, 62); hiss(out, t, 0.03, 0.03 * L, 'highpass', 5000); }
    const p1 = [0.62, 0.86, 0.55, 0.42][age] + 0.15 * quick; if (rnd() < (s % 2 ? p1 * 0.7 : p1)) { M.at = clamp(M.at + Math.round((rnd() - 0.5) * 4.6), 2, 13); pluck(out, note(M.at), t + rnd() * 0.012, (s % 4 ? 0.2 : 0.29) * L, 0.55, rnd() < 0.12 ? 1.0595 : 0); if (rnd() < 0.16) pluck(out, note(M.at + 2), t + 0.05, 0.13 * L, 0.5); }
    if (s === 0 && rnd() < [0.62, 0.3, 0.6, 0.4][age]) { let i = 5 + Math.floor(rnd() * 4); const n = Array.from({ length: 3 + Math.floor(rnd() * 3) }, () => { i = clamp(i + Math.round((rnd() - 0.45) * 3), 3, 11); return [i, beat * (rnd() < 0.35 ? 3 : 1.5)]; }); flute(out, n, t, 0.05 * L); }
  }

  // ---- places: layers that fade in and out ----
  function bed(k, level, ease = 1.2) {
    if (!ctx) return; let B = beds[k];
    if (!B) {
      if (level <= 0) return; const s = ctx.createBufferSource(), x = ctx.createBiquadFilter(), g = ctx.createGain(); g.gain.value = 0; s.loop = true; s.buffer = ['roll', 'hoof'].includes(k) ? brownBuf : noiseBuf;
      const set = { water: ['bandpass', 520, 0.6], wind: ['bandpass', 420, 0.9], rain: ['highpass', 1900, 0.3], city: ['bandpass', 460, 1.1], roll: ['lowpass', 190, 1.2], cicada: ['bandpass', 5200, 7], hoof: ['lowpass', 150, 1.1], rush: ['bandpass', 900, 0.5] }[k]; x.type = set[0]; x.frequency.value = set[1]; x.Q.value = set[2]; s.connect(x); x.connect(g); g.connect(master); s.start(0, rnd() * 2);
      if (['cicada', 'roll', 'hoof', 'city'].includes(k)) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.type = k === 'cicada' ? 'square' : 'sine'; l.frequency.value = { cicada: 17, roll: 2.3, hoof: 4.9, city: 3.3 }[k]; lg.gain.value = 0; l.connect(lg); lg.connect(g.gain); l.start(); g.userLfo = lg; }
      B = beds[k] = { g, x };
    }
    const v = level * { water: 0.05, wind: 0.09, rain: 0.09, city: 0.06, roll: 0.7, cicada: 0.02, hoof: 0.8, rush: 0.16 }[k]; if (Math.abs(v - (B.v ?? -1)) < 0.0004 && (v || !B.v)) return B; B.v = v; B.g.gain.setTargetAtTime(v, now(), ease); if (B.g.userLfo) B.g.userLfo.gain.setTargetAtTime(v * 0.5, now(), ease); return B;
  }
  let chirp = 2;
  function birds(dt, amount) {
    if (amount <= 0 || (chirp -= dt) > 0) return; chirp = (0.7 + rnd() * 3) / amount;
    const a = rnd() * 6.28, d = at({ x: G.walk.me.x + Math.cos(a) * 12, y: 5, z: G.walk.me.z + Math.sin(a) * 12 }, 0.5), n = 2 + Math.floor(rnd() * 5), base = 2300 + rnd() * 2000, t = now();
    for (let i = 0; i < n; i++) osc(d, 'sine', base * (1 + rnd() * 0.2), t + i * (0.09 + rnd() * 0.06), 0.08, 0.05, 0.01, null, base * (1.2 + rnd() * 0.5));
  }

  // A street full of people: a watchman's wooden clapper, a small gong, a pedlar's rattle, somewhere among the voices.
  let cry = 3;
  function street(dt, k) {
    if ((cry -= dt) > 0) return; cry = (3.5 + rnd() * 6) / k; const a = rnd() * 6.28, d = at({ x: G.walk.me.x + Math.cos(a) * 16, y: 2, z: G.walk.me.z + Math.sin(a) * 16 }, 0.6), t = now(), n = Math.floor(rnd() * 3);
    if (n === 0) for (const x of [0, 0.34, 0.51]) { osc(d, 'sine', 940, t + x, 0.07, 0.11, 0.001, null, 760); osc(d, 'triangle', 1420, t + x, 0.04, 0.05, 0.001); } else if (n === 1) for (const [r, g] of [[1, 0.07], [1.47, 0.04], [2.09, 0.03]]) osc(d, 'sine', 392 * r, t, 1.5, g, 0.003, null, 372 * r); else for (let i = 0; i < 7; i++) osc(d, 'triangle', 610 + 60 * (i % 2), t + i * 0.085, 0.05, 0.06, 0.001, null, 470);
  }
  // A herd at full gallop: each horse strikes three beats and a rest, and no two agree.
  let beatT = 0; const own = {}, feet = Array.from({ length: 7 }, () => [rnd(), 2 + rnd() * 0.25]);
  function hooves(dt, pos, k, n = 7) { if (!ok()) return; const d = (beatT += dt), hit = []; feet.slice(0, n).forEach((f) => { const u0 = f[0]; f[0] += dt * f[1]; for (const b of [0.0, 0.17, 0.31]) if (Math.floor(u0 - b) !== Math.floor(f[0] - b)) hit.push(rnd()); }); if (!hit.length || !d) return; const o = move((own[n > 1 ? 'herd' : 'horse'] ||= place()), pos, 0.35, 2.2 * k), t = now(); hit.slice(0, 3).forEach((r) => { const b = hoofs[Math.floor(r * hoofs.length)]; if (b) play1(o, b, t + r * 0.012); }); }

  const S = {
    init, note, bed, get ctx() { return ctx; }, get muted() { return muted; },
    setAge(a) { const k = clamp(Math.round(a), 0, 3); if (k !== age) { age = k; } }, setMusic(v) { if (music) music.to = v; S.want = v; },
    setMuted(m) { muted = m; if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.9, now(), 0.05); }, suspend(on) { if (ctx) (on ? ctx.suspend() : ctx.resume()).catch(() => {}); },
    update(dt, env2 = {}) {
      if (!ctx) return; const t = now(), l = ctx.listener; G.camera.getWorldPosition(p); G.camera.getWorldDirection(f); G.camera.getWorldQuaternion(q); u.set(0, 1, 0).applyQuaternion(q);
      if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upX.value = u.x; l.upY.value = u.y; l.upZ.value = u.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
      music.to ??= S.want ?? 0; music.level += (music.to - music.level) * Math.min(1, dt * 0.8); if (music.next < t - 0.5) music.next = t + 0.05; let guard = 0; while (music.next < t + 0.4 && guard++ < 6) play();
      for (const k of ['water', 'wind', 'rain', 'city', 'roll', 'cicada', 'hoof', 'rush']) if (env2[k] !== undefined) bed(k, env2[k], k === 'rush' ? 0.15 : 0.6); birds(dt, env2.birds || 0); if (env2.city > 0.2) street(dt, env2.city);
    },
    // ---- events ----
    step(kind, pos) {
      if (!ok()) return; const t = now(), d = move((own.feet ||= place()), pos, 0.15, 0.8);
      if (kind === 'water') { osc(d, 'sine', 520 + rnd() * 260, t, 0.12, 0.05, 0.003, null, 240); hiss(d, t, 0.14, 0.045, 'bandpass', 1100 + rnd() * 500, 1, 500, 0.012); if (rnd() < 0.4) osc(d, 'sine', 1300 + rnd() * 700, t + 0.06, 0.05, 0.02, 0.002, null, 700); }
      else if (kind === 'stone') { hiss(d, t, 0.05, 0.05, 'bandpass', 900, 1.4); osc(d, 'sine', 130, t, 0.06, 0.05, 0.002, null, 80); } else if (kind === 'snow') { hiss(d, t, 0.13, 0.055, 'bandpass', 2600, 0.8, 1500, 0.03); hiss(d, t + 0.05, 0.08, 0.03, 'highpass', 3600); } else hiss(d, t, 0.1, 0.04, 'bandpass', 700 + rnd() * 300, 0.9, 380, 0.012);
    },
    ripple(pos) { if (ok()) { const d = at(pos, 0.4); osc(d, 'sine', 700, now(), 0.2, 0.05, 0.004, null, 330); } },
    paper(long = 0) { if (!ok()) return; const d = plain(0.3), t = now(); for (let i = 0; i < 9 + long * 26; i++) hiss(d, t + i * 0.07 + rnd() * 0.05, 0.05 + rnd() * 0.07, 0.03 + rnd() * 0.04, 'bandpass', 1500 + rnd() * 3200, 0.9); hiss(d, t, 0.9 + long * 2, 0.05, 'lowpass', 500, 0.7, 1700, 0.4); },
    enter() { if (!ok()) return; const d = plain(0.7), t = now(); hiss(d, t, 3.4, 0.13, 'lowpass', 160, 0.8, 2600, 2.6); for (let i = 0; i < 14; i++) pluck(d, note(i - 2, 0), t + 2.4 + i * 0.075, 0.16, 0.6); osc(d, 'sine', note(-5, 0), t + 2.6, 5, 0.09, 1.2); },
    gate() { if (!ok()) return; const d = plain(0.8), t = now(); for (const [r, g, l] of [[1, 0.2, 5], [1.5, 0.08, 4], [2.02, 0.1, 3.6], [2.74, 0.05, 2.4], [3.76, 0.03, 1.6]]) osc(d, 'sine', 98 * r, t, l, g, 0.01); hiss(d, t, 0.25, 0.05, 'lowpass', 900, 0.7, 300); for (let i = 0; i < 10; i++) pluck(d, note(12 - i), t + 0.5 + i * 0.07, 0.12, 0.6); },
    find(pos) { if (!ok()) return; const d = at(pos, 0.6, 1.4), t = now(); osc(plain(0.2), 'sine', 180, t, 0.09, 0.16, 0.002, null, 90); [7, 9, 12].forEach((n, i) => { pluck(d, note(n), t + 0.05 + i * 0.09, 0.32, 0.7); bell(d, note(n) * 2, t + 0.05 + i * 0.09, 0.03, 2); }); },
    light(i = 0) { if (ok()) bell(plain(0.7), note(8 + (i % 6)), now(), 0.035, 2.4); },
    caw(pos, k = 1) { if (!ok()) return; const d = at(pos, 0.5, 1.6), t = now(), n = 1 + Math.floor(rnd() * 2.4); for (let i = 0; i < n; i++) { const x = low(1800, 2), o = osc(d, 'sawtooth', 560 + rnd() * 90, t + i * 0.3, 0.2, 0.09 * k, 0.02, x, 390); o.detune.value = rnd() * 60; hiss(d, t + i * 0.3, 0.18, 0.05 * k, 'bandpass', 1500, 2.5, 1000, 0.02); } },
    wings(pos, n = 6) { if (!ok()) return; const d = at(pos, 0.3, 1.5), t = now(); for (let i = 0; i < n; i++) hiss(d, t + i * 0.1 + rnd() * 0.02, 0.07, 0.07 * (1 - i / n / 1.4), 'bandpass', 620 + rnd() * 500, 1, 300, 0.015); },
    call(pos) { if (!ok()) return; const d = at(pos, 0.6), t = now(); [7, 8, 9, 7].forEach((n, i) => pluck(d, note(n), t + i * 0.22, 0.3, 0.6)); },
    seam(pos) { if (!ok()) return; const d = at(pos, 0.7, 1.3), t = now(); [5, 7, 9, 10, 12, 14].forEach((n, i) => { bell(d, note(n), t + i * 0.13, 0.06, 3); pluck(d, note(n), t + i * 0.13, 0.2, 0.7); }); },
    lost(pos) { if (!ok()) return; const d = at(pos, 0.8, 1.6), t = now(); [4, 2, 0].forEach((n, i) => pluck(d, note(n), t + i * 0.55, 0.34, 0.2)); },
    glide(k) { if (ok()) pluck(plain(0.5), note(5 + Math.round(k * 9)), now(), 0.16, 0.7); },
    done() { if (!ok()) return; const d = plain(0.8), t = now(); for (let i = 0; i < 22; i++) { pluck(d, note(2 + (i % 14)), t + i * 0.085, 0.24, 0.65); if (i % 3 === 0) bell(d, note(7 + i / 3), t + i * 0.085, 0.05, 3.5); } osc(d, 'sine', note(0), t, 7, 0.08, 1); },
    templeBell(pos) { if (!ok()) return; const d = at(pos, 1, 3), t = now(); for (const [r, g, l] of [[1, 0.24, 7], [1.19, 0.1, 5], [2, 0.12, 4.4], [2.51, 0.06, 3], [2.99, 0.05, 2.2], [4.1, 0.03, 1.4]]) osc(d, 'sine', 131 * r, t, l, g, 0.006); hiss(d, t, 0.1, 0.05, 'lowpass', 1200); },
    erhu(pos) { if (!ok()) return; const d = at(pos, 0.7, 1.5); let t = now() + 0.05; const x = low(2100, 1.5); x.connect(d); const o = ctx.createOscillator(), g = ctx.createGain(), v = ctx.createOscillator(), vg = ctx.createGain(); o.type = 'sawtooth'; v.frequency.value = 5.8; vg.gain.value = 14; v.connect(vg); vg.connect(o.detune); o.connect(g); g.connect(x); g.gain.setValueAtTime(0.0001, t); const t0 = t; [[5, 0.7], [7, 0.35], [8, 0.35], [9, 1.0], [8, 0.4], [7, 0.4], [5, 0.5], [4, 0.5], [5, 1.6]].forEach(([n, l]) => { o.frequency.setTargetAtTime(note(n), t, 0.05); g.gain.setTargetAtTime(0.07, t, 0.05); g.gain.setTargetAtTime(0.045, t + l * 0.8, 0.05); t += l; }); o.frequency.setValueAtTime(note(5), t0); g.gain.setTargetAtTime(0.0001, t, 0.15); o.start(t0); v.start(t0); o.stop(t + 1); v.stop(t + 1); hold(d, t + 1, o, x, vg); },
    bark(pos) { if (!ok()) return; const d = at(pos, 0.3, 1.4), t = now(); [0, 0.26].forEach((x) => { osc(d, 'sawtooth', 420, t + x, 0.1, 0.12, 0.008, low(1500, 2), 190); hiss(d, t + x, 0.08, 0.05, 'bandpass', 900, 1); }); },
    meow(pos) { if (!ok()) return; const d = at(pos, 0.4, 1.3), t = now(), x = low(2600, 4), o = osc(d, 'sawtooth', 520, t, 0.55, 0.05, 0.08, x); o.frequency.linearRampToValueAtTime(840, t + 0.2); o.frequency.linearRampToValueAtTime(430, t + 0.6); },
    hooves, neigh(pos) { if (!ok()) return; const d = at(pos, 0.7, 2.6), t = now(), x = low(3200, 3), o = osc(d, 'sawtooth', 700, t, 1.15, 0.05, 0.05, x), v = ctx.createOscillator(), g = ctx.createGain(); o.frequency.linearRampToValueAtTime(1240, t + 0.16); o.frequency.linearRampToValueAtTime(1010, t + 0.5); o.frequency.exponentialRampToValueAtTime(430, t + 1.2); v.frequency.value = 15; g.gain.value = 95; v.connect(g); g.connect(o.detune); v.start(t); v.stop(t + 1.3); hold(d, t + 1.3, v, g); hiss(d, t + 1.0, 0.35, 0.05, 'bandpass', 900, 1, 420, 0.05); },
    star() { if (!ok()) return; const d = plain(0.9), t = now(); hiss(d, t, 1.4, 0.02, 'bandpass', 7000, 3, 2500, 0.05); [14, 12, 10, 9].forEach((n, i) => bell(d, note(n) * 2, t + i * 0.1, 0.03, 2.4)); },
    // ---- the small one: a tin whistle for a laugh, and one tune that comes back three times ----
    laugh(pos, years = 4) { if (!ok()) return; const d = at(pos, 0.4, 1.2), t = now(), up = clamp(1 - years / 20), n = years > 13 ? 2 : 3; for (let i = 0; i < n; i++) { const fq = note(7 + i * 2 + (i === n - 1 ? 1 : 0)) * (1 + (up > 0.4)), s = t + i * 0.13 + rnd() * 0.015; osc(d, 'sine', fq * 0.84, s, 0.11, 0.05, 0.014, null, fq * 1.12); osc(d, 'triangle', fq * 0.42, s, 0.09, 0.02, 0.014, null, fq * 0.56); } },
    drop(pos) { if (!ok()) return; const d = at(pos, 0.9, 1.8), t = now(); osc(d, 'sine', 1150, t, 0.12, 0.12, 0.002, null, 380); osc(d, 'sine', 420, t + 0.1, 0.3, 0.12, 0.004, null, 880); osc(d, 'sine', 90, t, 0.9, 0.12, 0.004, null, 50); hiss(d, t, 0.2, 0.05, 'bandpass', 1500, 1, 500); },
    grow(pos) { if (!ok()) return; const d = at(pos, 0.6, 1.2), t = now(); for (let i = 0; i < 7; i++) pluck(d, note(4 + i), t + i * 0.045, 0.2, 0.7); hiss(d, t, 0.35, 0.03, 'bandpass', 700, 1, 2600, 0.12); },
    lullaby(how = 'box') { if (!ok()) return; const d = plain(0.75), t = now() + 0.15, tune = [[5, 1], [7, 1], [9, 1], [10, 2], [9, 1], [7, 1], [9, 1], [5, 3], [4, 1], [5, 1], [7, 1], [9, 2], [7, 1], [5, 3]]; if (how === 'flute') { flute(d, tune.map(([n, l]) => [n, l * 0.42]), t, 0.055); return; } let x = t; for (const [n, l] of tune) { bell(d, note(n) * 2, x, 0.045, 1.5); osc(d, 'triangle', note(n) * 4, x, 0.12, 0.012, 0.002); if (l > 1) bell(d, note(n - 5), x, 0.03, 2); x += l * 0.34; } },
    // ---- small things make small sounds, so you can find them with your ears ----
    breeze(pos) { if (ok()) hiss(at(pos, 0.4, 1.3), now(), 1.2, 0.07, 'bandpass', 420, 0.9, 1300, 0.5); },
    chirp(pos, n = 4) { if (!ok()) return; const d = at(pos, 0.4, 1.5), t = now(); for (let i = 0; i < n; i++) { const f0 = 3300 + rnd() * 1300; osc(d, 'sine', f0, t + i * (0.1 + rnd() * 0.05), 0.06, 0.055, 0.006, null, f0 * (1.25 + rnd() * 0.25)); } },
    croak(pos) { if (!ok()) return; const d = at(pos, 0.45, 1.8), t = now(); for (const x of [0, 0.34, 0.62]) for (let i = 0; i < 5; i++) osc(d, 'square', 236 - i * 9, t + x + i * 0.032, 0.03, 0.05, 0.003, low(1100, 5), 190); },
    plop(pos) { if (!ok()) return; const d = at(pos, 0.7, 1.9), t = now(); osc(d, 'sine', 320, t, 0.16, 0.17, 0.003, null, 940); osc(d, 'sine', 190, t, 0.12, 0.14, 0.002, null, 90); hiss(d, t + 0.02, 0.3, 0.06, 'bandpass', 1300, 1, 480); osc(d, 'sine', 880, t + 0.34, 0.1, 0.04, 0.003, null, 1500); },
    bloom(pos) { if (!ok()) return; const d = at(pos, 0.9, 1.5), t = now(); osc(d, 'sine', 240, t, 0.08, 0.1, 0.002, null, 420); [4, 7, 9, 11, 12].forEach((n, i) => { osc(d, 'sine', note(n), t + 0.15 + i * 0.28, 2.2, 0.045, 0.5); bell(d, note(n) * 2, t + 0.2 + i * 0.28, 0.02, 2.4); }); },
    piper(pos, long = true) { if (ok()) flute(at(pos, 0.75, 1.9), long ? [[9, 0.5], [10, 0.25], [12, 0.75], [10, 0.25], [9, 0.3], [7, 0.8], [9, 0.3], [7, 0.25], [5, 1.2]] : [[9, 0.28], [10, 0.22], [9, 0.5]], now() + 0.05, long ? 0.12 : 0.07); },
    yip(pos) { if (!ok()) return; const d = at(pos, 0.5, 1.5), t = now(); for (const x of [0, 0.2]) { const o = osc(d, 'triangle', 760, t + x, 0.13, 0.12, 0.012, low(3000, 2)); o.frequency.linearRampToValueAtTime(1280, t + x + 0.05); o.frequency.linearRampToValueAtTime(690, t + x + 0.15); } },
    pour(pos) { if (!ok()) return; const d = at(pos, 0.4, 1.7), t = now(); for (let i = 0; i < 22; i++) osc(d, 'sine', 620 + i * 26 + rnd() * 160, t + i * 0.055, 0.05, 0.035, 0.004, null, 900 + i * 40); hiss(d, t, 1.2, 0.02, 'bandpass', 2400, 1.5); for (let i = 0; i < 6; i++) hiss(d, t + 0.2 + rnd() * 1.6, 0.012, 0.09, 'highpass', 2600); },
    quack(pos) { if (!ok()) return; const d = at(pos, 0.45, 1.4), t = now(); [0, 0.24, 0.44].forEach((x, i) => osc(d, 'sawtooth', 430 - i * 30, t + x, 0.11, 0.055, 0.014, low(1300, 6), 300)); },
    hint(id, pos) { if (!ok()) return; const own = { nest: 'chirp', frog: 'croak', fox: 'yip', ducks: 'quack' }[id]; if (own) { S[own](pos); return; } if (id === 'buffalo') { S.piper(pos, false); return; } if (id === 'cat') { S.meow(pos); return; } if (id === 'dog') { S.bark(pos); return; } if (id === 'fisher' || id === 'wheel') { S.ripple(pos); return; } const d = at(pos, 0.5, 1.2), t = now(); if (id === 'tea' || id === 'noodles') { bell(d, 2350, t, 0.03, 0.7); bell(d, 2790, t + 0.16, 0.022, 0.6); } else if (id === 'kite') for (let i = 0; i < 6; i++) hiss(d, t + i * 0.07, 0.06, 0.07, 'bandpass', 900 + 240 * (i % 2), 1.2, 500, 0.012); else [9, 12].forEach((n, i) => pluck(d, note(n), t + i * 0.18, 0.22, 0.6)); },
    // ---- what else would like your time: metal, stone on wood, and what is left of it ----
    clink(pos, k = 1, up = rnd()) { if (!ok()) return; const b = coins[(k > 0.75 ? 0 : 4) + Math.min(3, Math.floor(clamp(up) * 4))]; if (b) play1(at(pos, 0.35, 1.5), b, now(), k); },
    stone(pos, k = 1) { if (!ok()) return; const d = at(pos, 0.35, 1.7), t = now(); osc(d, 'sine', 1180 + rnd() * 160, t, 0.045, 0.16 * k, 0.001, null, 720); osc(d, 'sine', 310, t, 0.09, 0.12 * k, 0.001, null, 190); hiss(d, t, 0.02, 0.07 * k, 'bandpass', 2600, 1.5, null, 0.001); },
    rustle(pos) { if (!ok()) return; const d = at(pos, 0.4, 1.4), t = now(); for (let i = 0; i < 16; i++) hiss(d, t + i * 0.09 + rnd() * 0.06, 0.06 + rnd() * 0.08, 0.045 * (1 - i / 22), 'bandpass', 2400 + rnd() * 2600, 1.1); },
    crumble(pos) { if (!ok()) return; const d = at(pos, 0.4, 1.7), t = now(); for (let i = 0; i < 9; i++) hiss(d, t + i * 0.035 + rnd() * 0.02, 0.05, 0.08 * (1 - i / 12), 'bandpass', 700 + rnd() * 900, 1.4); for (const [r, g] of [[1, 0.09], [2.62, 0.05], [4.3, 0.025]]) osc(d, 'sine', 520 * r, t + 0.34, 0.8, g, 0.002); osc(d, 'sine', 120, t + 0.33, 0.12, 0.14, 0.002, null, 60); },
    passed() { if (!ok()) return; const d = plain(0.8), t = now(); [12, 9, 7].forEach((n, i) => bell(d, note(n), t + i * 0.24, 0.035, 2.6)); },
    // ---- a seal comes down; a line of the poem is whole ----
    stamp(pos, k = 1) { if (!ok()) return; const d = pos ? at(pos, 0.3, 1.6) : plain(0.25), t = now(); osc(d, 'sine', 170, t, 0.16, 0.32 * k, 0.002, null, 70); osc(d, 'triangle', 640, t, 0.04, 0.09 * k, 0.001, null, 300); hiss(d, t, 0.05, 0.12 * k, 'lowpass', 1500, 0.7, null, 0.001); },
    line() { if (!ok()) return; const d = plain(0.8), t = now(); [0, 2, 4, 5, 7, 9, 11, 12].forEach((n, i) => { bell(d, note(n), t + i * 0.13, 0.04 + i * 0.004, 3.2); }); hiss(d, t, 2.2, 0.03, 'bandpass', 1400, 0.7, 4200, 0.6); },
    // ---- the phone: dry, bright, and out of key ----
    buzz(heavy) { if (!ok()) return; const d = plain(0, 1), t = now(); for (let i = 0; i < (heavy ? 4 : 2); i++) { const s = t + i * 0.21, o = ctx.createOscillator(), g = ctx.createGain(), x = low(heavy ? 720 : 950, 2); o.type = 'square'; o.frequency.value = heavy ? 152 : 178; g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.15, s + 0.01); g.gain.setValueAtTime(0.15, s + 0.13); g.gain.linearRampToValueAtTime(0.0001, s + 0.15); o.connect(x); x.connect(g); g.connect(d); o.start(s); o.stop(s + 0.17); hold(d, s + 0.17, o, g); } },
    ping() { if (!ok()) return; const d = plain(0.02), t = now(); osc(d, 'sine', 1661, t, 0.14, 0.08, 0.002); osc(d, 'sine', 2217, t + 0.08, 0.24, 0.07, 0.002); },
    tick() { if (!ok()) return; const d = plain(0), t = now(); hiss(d, t, 0.014, 0.05, 'highpass', 3500); osc(d, 'sine', 1900, t, 0.016, 0.03, 0.001); },
    flip() { if (!ok()) return; const d = plain(0.05), t = now(); osc(d, 'sine', 95, t, 0.18, 0.2, 0.003, null, 48); hiss(d, t, 0.05, 0.06, 'lowpass', 1200); },
    select() { if (!ok()) return; const d = plain(0.5), t = now(); [5, 7, 9].forEach((n, i) => pluck(d, note(n), t + i * 0.07, 0.24, 0.65)); },
  };
  return S;
}
