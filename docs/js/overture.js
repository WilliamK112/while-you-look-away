// The first moments. A blank sheet, and a drop of ink; then the painting comes up on it. Its name is written large across
// the middle, draws slowly back to its place, and after it the rest arrives, one thing after another. A click, or any key,
// and all of it is there.
import { mid } from './land.js';
import { Paint, U } from './paint.js';
import { clamp, easeInOut, smooth } from './util.js';

const $ = (s) => document.querySelector(s), NAME = 2.3, HOLD = 0.75, BACK = 2.3, REST = 1.6;

export function createOverture(G) {
  const body = document.body, mist = $('#mist'), O = { on: body.classList.contains('opening'), o: 0, t: -1, draw: 0 }; O.o = O.on ? 1 : 0; body.classList.toggle('naming', O.on); let rush = 1, home = 99, came = false;
  // Whoever comes back from the walk has seen it: this time only in passing.
  const back = sessionStorage.getItem('wylw-back'); sessionStorage.removeItem('wylw-back'); if (back) rush = 2.4;
  const things = () => [['#landing .eyebrow'], ['#landing .side'], ['#landing .sub'], ['#landing .ln', 1], ['#btnBegin', 1], ['#keys'], ['#landing .fine:not(#keys)'], ['#corner']].flatMap(([q]) => [...document.querySelectorAll(q)]);
  function arrive() {
    if (came) return; came = true; body.classList.remove('opening'); const k = rush > 3 ? 0.45 : 1 / Math.min(rush, 1.6);
    things().forEach((e, i) => { const seal = e.id === 'btnBegin' && e.querySelector('canvas'), o = { delay: i * 150 * k, duration: 950 * k, fill: 'backwards', easing: 'cubic-bezier(0.2, 0.7, 0.25, 1)' }; e.animate?.([{ opacity: 0, translate: '0 0.5em' }, { opacity: getComputedStyle(e).opacity, translate: '0 0' }], o); seal && seal.animate?.([{ transform: 'scale(2.1) rotate(-8deg)' }, { transform: 'none' }], { ...o, duration: 420 * k, easing: 'cubic-bezier(0.5, 0, 0.9, 0.4)' }); });
  }
  O.start = () => { O.t = 0; };
  // Straight to the page, whatever was going on.
  O.cut = () => { if (!O.on) return; O.on = false; O.o = 0; mist.style.opacity = 0; G.ink.seat(0); body.classList.remove('opening', 'naming'); };
  O.update = (dt) => {
    if (!O.on || O.t < 0) return; const ink = G.ink, t0 = O.t, T = (O.t += Math.min(dt, 0.05) * rush); O.draw = clamp(T / 1.9);
    // Colour runs up the river after the lines.
    if (T > 0.3 && T < 2.5) { const s = -16 + 160 * ((T - 0.3) / 2.2); for (const x of [-70, -46, -24, -4, 16, 36, 58, 80]) Paint.mark(mid(s) + x, -s, (T - t0) * 14, 24); }
    if (T >= NAME && t0 < NAME) { if (!ink.ready && T < NAME + 9 && (O.wait = (O.wait || 0) + dt) < 3) { O.t = t0; return; } ink.begin(rush); home = NAME + ink.span + HOLD; }
    const u = easeInOut((T - home) / BACK); O.o = 1 - u; if (T >= NAME) { ink.seat(1 - u); mist.style.opacity = (smooth((T - NAME) / 0.9) * (1 - smooth(u * 1.25))).toFixed(3); }
    if (T > home + BACK - 0.55) arrive(); if (T > home + BACK + REST) { O.on = false; O.o = 0; mist.style.opacity = 0; body.classList.remove('naming'); }
  };
  // Not now? Then quickly.
  function hurry(e) {
    if (!O.on || came || O.t < 0 || !e.isTrusted || ['Shift', 'Control', 'Alt', 'Meta', 'F5', 'F12'].includes(e.key)) return; rush = 7; if (e.type !== 'pointerdown') return;
    const eat = (c) => { c.preventDefault(); c.stopPropagation(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, { capture: true }), 700);
  }
  addEventListener('pointerdown', hurry, true); addEventListener('keydown', hurry, true);
  return O;
}
