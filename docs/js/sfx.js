// Every event sound, synthesized live (no audio files). Pentatonic and warm, except the phone:
// dry, bright and out of key, as if it doesn't belong in the room.

export function createSfx(G) {
  const A = G.audio;
  const ok = () => !!A.ctx && !A.muted;
  const now = () => A.ctx.currentTime;

  function env(g, t, peak, attack, decay) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  }
  function osc(dest, type, freq, t, dur, peak, attack = 0.005, filter = null) {
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    env(g, t, peak, attack, dur);
    if (filter) { o.connect(filter); filter.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + attack + dur + 0.05);
    return o;
  }
  function lowpass(freq, q = 0.7) { const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq; f.Q.value = q; return f; }
  function noise(dest, t, dur, peak, type, freq, q = 1, freqEnd = null, attack = 0.01) {
    const s = A.ctx.createBufferSource(), f = A.ctx.createBiquadFilter(), g = A.ctx.createGain();
    s.buffer = A.noise; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    if (freqEnd) f.frequency.exponentialRampToValueAtTime(freqEnd, t + attack + dur);
    env(g, t, peak, attack, dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t, Math.random()); s.stop(t + attack + dur + 0.05);
  }
  // Music-box tine: fundamental, a soft octave and a short metallic ping.
  function tine(dest, freq, t, peak, decay = 1.6, bright = 1) {
    const f = lowpass(900 + 6000 * bright);
    f.connect(dest);
    osc(f, 'sine', freq, t, decay, peak, 0.003);
    osc(f, 'sine', freq * 2, t, decay * 0.5, peak * 0.22, 0.003);
    osc(f, 'sine', freq * 5.4, t, decay * 0.12, peak * 0.12 * bright, 0.002);
  }
  function bell(dest, freq, t, peak, decay = 2.5) {
    osc(dest, 'sine', freq, t, decay, peak, 0.004);
    osc(dest, 'sine', freq * 2.76, t, decay * 0.45, peak * 0.3, 0.003);
    osc(dest, 'sine', freq * 5.4, t, decay * 0.2, peak * 0.12, 0.002);
  }
  const N = (i) => A.note(i);
  const D = (k) => A.dest(k);
  const phoneDry = () => { const v = A.voice('phone'); if (v) v.send.gain.value = 0; return D('phone'); };

  const api = {
    motif(k, gain, bright) {
      if (!ok()) return;
      const t = now() + 0.05, d = D(k);
      [7, 8, 9, 8, 7].forEach((n, i) => tine(d, N(n), t + i * 0.36, 0.05 * gain, 1.4, bright));
    },
    callStart(k) {
      if (!ok()) return { stop() {} };
      const t = now() + 0.02, d = A.ctx.createGain(); d.connect(D(k));
      [5, 7, 8, 10].forEach((n, i) => tine(d, N(n), t + i * 0.42, 0.16, 1.5));
      [8, 10, 8, 10].forEach((n, i) => tine(d, N(n), t + 2.1 + i * 0.45, 0.07, 1.0));
      return { stop() { const s = now(); d.gain.setValueAtTime(d.gain.value, s); d.gain.exponentialRampToValueAtTime(0.0001, s + 0.12); } };
    },
    callResolve(k) {
      if (!ok()) return;
      const t = now() + 0.03, d = D(k);
      [9, 8, 7, 5].forEach((n, i) => tine(d, N(n), t + i * 0.34, 0.16, i === 3 ? 2.6 : 1.4));
      bell(d, N(10), t + 1.36, 0.05, 3);
    },
    lost(k) {
      if (!ok()) return;
      const t = now(), d = D(k);
      tine(d, N(4), t, 0.1, 2.2, 0.3); tine(d, N(2), t + 0.6, 0.08, 3, 0.2);
      noise(d, t, 2.2, 0.05, 'lowpass', 900, 0.7, 200, 0.4);
    },
    seam(k, type) {
      if (!ok()) return;
      const t = now(), d = D(k);
      if (type === 'rebirth') { bell(d, N(10), t, 0.16, 3.5); bell(d, N(12), t + 0.25, 0.12, 3.5); bell(d, N(14), t + 0.5, 0.08, 4); }
      else bell(d, N(type === 'deep' ? 9 : 12), t, 0.15, type === 'deep' ? 3.4 : 2.6);
    },
    appear(k) { if (ok()) bell(D(k), N(11), now() + 0.1, 0.04, 2.4); },
    arp(k, p) {
      if (!ok()) return;
      const i = 5 + Math.floor(p * 8) + Math.floor(Math.random() * 3);
      const d = D(k); osc(d, 'triangle', N(i), now(), 0.9, 0.035, 0.01, lowpass(2400)); osc(d, 'sine', N(i) * 2, now(), 0.6, 0.012);
    },
    milestone(k, layer) { if (!ok()) return; const t = now(), d = D(k); [0, 2, 3].forEach((n, i) => bell(d, N(10 + n + layer), t + i * 0.12, 0.08, 2.8)); },
    realize(k) {
      if (!ok()) return;
      const t = now(), d = D(k);
      for (let i = 0; i < 9; i++) bell(d, N(5 + i), t + i * 0.16, 0.08, 2.6);
      osc(D(null), 'sine', N(0), t, 6, 0.05, 1.2);
    },
    snap(k) {
      if (!ok()) return;
      const t = now(), d = D(k), o = osc(d, 'triangle', 240, t, 0.25, 0.08, 0.002, lowpass(1800));
      o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
      noise(d, t, 0.04, 0.05, 'highpass', 2500);
    },
    sigh(k) {
      if (!ok()) return;
      const t = now(), d = D(k);
      noise(d, t, 1.5, 0.12, 'bandpass', 900, 1.1, 380, 0.45);
      const o = osc(d, 'sine', 220, t, 1.6, 0.04, 0.4); o.frequency.exponentialRampToValueAtTime(150, t + 1.8);
    },
    buzz(k, heavy) {
      if (!ok()) return;
      const t = now(), d = phoneDry(), n = heavy ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const s = t + i * 0.19;
        const o = A.ctx.createOscillator(), g = A.ctx.createGain(), f = lowpass(heavy ? 700 : 950, 2);
        o.type = 'square'; o.frequency.value = heavy ? 150 : 178;
        g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(heavy ? 0.2 : 0.09, s + 0.01);
        g.gain.setValueAtTime(heavy ? 0.2 : 0.09, s + 0.12); g.gain.linearRampToValueAtTime(0.0001, s + 0.14);
        o.connect(f); f.connect(g); g.connect(d); o.start(s); o.stop(s + 0.16);
      }
    },
    tick(k) { if (!ok()) return; const t = now(), d = phoneDry(); noise(d, t, 0.012, 0.05, 'highpass', 3500); osc(d, 'sine', 1900, t, 0.015, 0.02, 0.001); },
    like(k) { if (!ok()) return; const t = now(), d = phoneDry(); osc(d, 'sine', 1661, t, 0.12, 0.07, 0.002); osc(d, 'sine', 2217, t + 0.07, 0.2, 0.06, 0.002); },
    flip(k) {
      if (!ok()) return;
      const t = now(), d = phoneDry(), o = osc(d, 'sine', 95, t, 0.18, 0.18, 0.003);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.15);
      noise(d, t, 0.05, 0.06, 'lowpass', 1200);
    },
    drop(k) {
      if (!ok()) return;
      const t = now(), d = D(k);
      [0, 0.11].forEach((dt, i) => { const o = osc(d, 'sine', 1500 - i * 300, t + dt, 0.12, 0.06 - i * 0.025, 0.002); o.frequency.exponentialRampToValueAtTime(480, t + dt + 0.07); });
    },
    creak(k) {
      if (!ok()) return;
      const t = now(), d = D(k), f = A.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.Q.value = 9; f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(900, t + 0.7);
      const o = osc(d, 'sawtooth', 88, t, 0.75, 0.05, 0.05, f);
      o.frequency.linearRampToValueAtTime(70, t + 0.7);
    },
    chime(k) { if (!ok()) return; const t = now(), d = D(k); for (let i = 0; i < 3; i++) bell(d, N(10 + Math.floor(Math.random() * 6)), t + i * (0.12 + Math.random() * 0.2), 0.022, 2.2); },
    rustle(k) { if (!ok()) return; const t = now(), d = D(k); for (let i = 0; i < 5; i++) noise(d, t + i * 0.11 + Math.random() * 0.05, 0.07, 0.035, 'bandpass', 2600 + Math.random() * 1600, 0.9); },
    heartbeat(k) {
      if (!ok()) return;
      const t = now(), d = D(k);
      [[0, 0.22], [0.26, 0.13]].forEach(([dt, g]) => { const o = osc(d, 'sine', 72, t + dt, 0.16, g, 0.006); o.frequency.exponentialRampToValueAtTime(42, t + dt + 0.12); });
    },
    crackle(k) { if (!ok()) return; noise(D(k), now(), 0.006 + Math.random() * 0.01, 0.015 + Math.random() * 0.03, 'bandpass', 2000 + Math.random() * 2500, 1.4); },
    blowout(k) {
      if (!ok()) return;
      const t = now(), d = D(k);
      noise(d, t, 1.3, 0.14, 'bandpass', 1300, 0.8, 260, 0.18);
    },
    whisper(k) {
      if (!ok()) return;
      const t = now(), d = D(k), lp = lowpass(2200);
      lp.connect(d);
      noise(lp, t, 0.9, 0.08, 'bandpass', 620, 3, 520, 0.35);
      noise(lp, t + 0.05, 0.8, 0.05, 'bandpass', 1500, 4, 1250, 0.3);
      noise(lp, t + 0.02, 0.5, 0.03, 'highpass', 4000, 0.7, null, 0.25);
    },
    transition() {
      if (!ok()) return;
      const t = now(), d = D(null);
      noise(d, t, 3.6, 0.12, 'lowpass', 180, 0.8, 1400, 1.6);
      osc(d, 'sine', N(-5), t, 5, 0.06, 1.8);
    },
    title() { if (!ok()) return; const t = now(), d = D(null); bell(d, N(0), t, 0.09, 5); bell(d, N(2), t + 0.05, 0.05, 5); },
    // The life, heard while it is drawn: one short note per look, in the voice of what you looked at.
    // The person's notes, in order, are the tune they call you with. The phone is never in tune.
    gaze() {
      const tune = { person: [7, 8, 9, 8, 7], dream: [5, 6, 8, 10, 11], seed: [10, 12, 11, 13], candle: [0, 2, 3], worry: [-5, -4, -5, -3] }, turn = {};
      let next = 0;
      return (k, side, weight) => {
        if (!ok() || now() < next) return;
        const t = now(), p = A.ctx.createStereoPanner(), w = 0.45 + 0.55 * weight;
        next = t + 0.09;
        p.pan.value = Math.max(-0.85, Math.min(0.85, side)); p.connect(D(null));
        const i = (turn[k] = (turn[k] ?? -1) + 1), f = tune[k] ? N(tune[k][i % tune[k].length]) : 0;
        if (k === 'person') tine(p, f, t, 0.15 * w, 1.6);
        else if (k === 'dream') { osc(p, 'triangle', f, t, 1.2, 0.09 * w, 0.008, lowpass(2600)); osc(p, 'sine', f * 2, t, 0.7, 0.025 * w); }
        else if (k === 'seed') bell(p, f, t, 0.05 * w, 2);
        else if (k === 'candle') osc(p, 'sine', f, t, 1.5, 0.11 * w, 0.03);
        else if (k === 'worry') osc(p, 'triangle', f, t, 1.3, 0.13 * w, 0.02, lowpass(520));
        else if (k === 'phone') osc(p, 'square', 1661, t, 0.05, 0.022, 0.001, lowpass(3000));
      };
    },
    arrive() { if (!ok()) return; const t = now(), d = D(null); [5, 8, 10, 12].forEach((n, i) => bell(d, N(n), t + i * 0.17, 0.09, 3.6)); },
    select() { if (!ok()) return; const t = now(), d = D(null); [5, 7, 8].forEach((n, i) => bell(d, N(n + 5), t + i * 0.08, 0.07, 2.4)); },
  };
  return api;
}
