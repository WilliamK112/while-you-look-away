// Bamboo slips are held together by two cords. A cord goes round each slip and crosses itself in the
// gap before the next one, so it belongs to all of them: pull one out and the cord comes with it, and
// tugs at the slips on either side.
const NS = 'http://www.w3.org/2000/svg', W = 0.34;

export function bind(slips, tall) {
  // From the cut end with the red cap to the first cord, and from the other end to the second.
  const FROM = 1.82, TO = tall ? 2.88 : 2.44, svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'cords'); svg.setAttribute('aria-hidden', 'true');
  const path = (cls) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); svg.append(p); return p; }, layers = [0, 1].map(() => ({ rope: path('rope'), ply: path('ply'), shine: path('shine') })); slips.append(svg);
  const at = (m, n) => (tall ? [m, n] : [n, m]), num = (v) => v.toFixed(1);

  function draw() {
    const em = parseFloat(getComputedStyle(slips).fontSize), w = W * em, d = layers.map(() => ({ rope: '', ply: '', shine: '' }));
    const S = [...slips.querySelectorAll('.slip')].map((b) => { const t = new DOMMatrixReadOnly(getComputedStyle(b).transform); return tall ? { m0: b.offsetLeft + t.m41, m1: b.offsetLeft + b.offsetWidth + t.m41, n0: b.offsetTop + t.m42, n1: b.offsetTop + b.offsetHeight + t.m42 } : { m0: b.offsetTop + t.m42, m1: b.offsetTop + b.offsetHeight + t.m42, n0: b.offsetLeft + t.m41, n1: b.offsetLeft + b.offsetWidth + t.m41 }; }).sort((a, b) => a.m0 - b.m0);
    svg.style.strokeWidth = `${num(w)}px`;
    // One strand: a dark cord, and the turns of its twist laid across it.
    const lay = (o, P) => {
      o.rope += `M${P.map((p) => at(...p).map(num).join(' ')).join('L')}`; let left = w * 0.3;
      for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, e] = P[i], L = Math.hypot(c - a, e - b) || 1, x = (c - a) / L, y = (e - b) / L; for (; left < L; left += w * 0.62) { const m = a + x * left, n = b + y * left, turn = (u, v) => at(m + x * u * w - y * v * w, n + y * u * w + x * v * w).map(num).join(' '); o.ply += `M${turn(-0.26, 0.27)}L${turn(0.26, -0.27)}`; o.shine += `M${turn(-0.06, 0.02)}L${turn(0.2, -0.25)}`; } left -= L; }
    };
    for (const place of [(s) => s.n0 + FROM * em, (s) => s.n1 - TO * em]) S.forEach((s, i) => {
      const n = place(s), P = [], reach = (o, side) => { // into the gap, over to the neighbour, and out of sight behind it
        const a = side > 0 ? s.m1 : s.m0, b = side > 0 ? o.m0 : o.m1, q = place(o) + (i % 2 ? -0.13 : 0.13) * em, R = []; for (let k = 1; k <= 8; k++) { const t = k / 8, e = t * t * (3 - 2 * t); R.push([a + (b - a) * t, n + (q - n) * e]); } return R;
      };
      if (S[i - 1]) P.push(...reach(S[i - 1], -1).reverse()); else P.push([s.m0 - w * 0.18, n - w * 0.5], [s.m0 - w * 0.12, n - w * 0.16]);
      for (let k = 0; k <= 10; k++) P.push([s.m0 + (s.m1 - s.m0) * (k / 10), n + Math.sin((k / 10) * Math.PI) * 0.12 * em]);
      if (S[i + 1]) P.push(...reach(S[i + 1], 1)); else P.push([s.m1 + w * 0.12, n - w * 0.16], [s.m1 + w * 0.18, n - w * 0.5]);
      lay(d[i % 2], P);
    });
    layers.forEach((l, i) => { for (const k of ['rope', 'ply', 'shine']) l[k].setAttribute('d', d[i][k]); });
  }

  // While a slip is on its way, the cord follows it.
  let until = 0, going = false; const step = () => { draw(); if (performance.now() < until && slips.isConnected) requestAnimationFrame(step); else going = false; }, follow = () => { until = performance.now() + 700; if (!going) { going = true; requestAnimationFrame(step); } };
  slips.addEventListener('transitionrun', follow); new ResizeObserver(draw).observe(slips);
  // Take one: it comes out of the row, and the ones beside it lean after it.
  return { draw, take(b) { const all = [...slips.querySelectorAll('.slip')], i = all.indexOf(b); all.forEach((o, k) => { o.classList.toggle('on', k === i); o.classList.toggle('near', Math.abs(k - i) === 1); o.setAttribute('aria-pressed', String(k === i)); }); follow(); } };
}
