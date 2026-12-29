// The last card, laid out on a desk: your attention as a range of mountains, the poem with its
// gaps, and a handful of bamboo slips to choose from. The one you take gets a red seal, and says
// one small thing you could do today.
import { END, LINES, lang, say } from './text.js';
import { icon } from './icons.js';
import { seal } from './wall.js';
import { clamp, mulberry32 } from './util.js';

const TAU = Math.PI * 2, STONE = { person: '#b8352a', child: '#d9762c', dream: '#c08a1e', small: '#4b8a63', world: '#1f7086', worry: '#3a3a40', phone: '#6f87a0', coin: '#a97f28', rider: '#8f4436', game: '#6d675f' }, LURES = ['phone', 'coin', 'rider', 'game'];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const sign = (k) => { const s = el('span', 'sign'); s.innerHTML = icon(k); return s; };

// ---- one mountain, as high as the time you gave: a wash of colour, an outline in ink, mist at its foot ----
function peak(c, W, H, h, hex, seed) {
  const k = Math.min(devicePixelRatio || 1, 2), x = c.getContext('2d'), r = mulberry32(seed), N = 64, cx = W / 2, w = Math.min(W * 0.47, 10 + h * 0.52 + W * 0.12), rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), col = (a, m = 0, to = 255) => `rgba(${rgb.map((v) => Math.round(v + (to - v) * m)).join(',')},${a})`; c.width = W * k; c.height = H * k; x.scale(k, k); x.lineCap = 'round';
  const f = [r() * 9, r() * 9, r() * 9], wob = (t) => 0.06 * Math.sin(t * 7 + f[0]) + 0.026 * Math.sin(t * 15 + f[1]) + 0.011 * Math.sin(t * 37 + f[2]), ridge = (ox, kh, kw) => Array.from({ length: N + 1 }, (_, i) => { const t = (i / N) * 2 - 1, e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.1)), 0.86); return [cx + ox + t * w * kw + wob(t + ox) * w * 0.3, H - Math.max(0, h * kh * e * (1 + wob(t * 1.3 + ox) * 1.4))]; });
  const fill = (P, top, stops) => { const g = x.createLinearGradient(0, top, 0, H); for (const [t, q] of stops) g.addColorStop(t, q); x.beginPath(); x.moveTo(P[0][0], H); for (const p of P) x.lineTo(...p); x.lineTo(P[N][0], H); x.closePath(); x.fillStyle = g; x.fill(); };
  if (h > H * 0.16) { const s = r() < 0.5 ? -1 : 1, B = ridge(s * w * 0.34, 0.62 + r() * 0.16, 0.7); fill(B, H - h * 0.75, [[0, col(0.42, 0.4)], [0.5, col(0.2, 0.5)], [1, col(0, 0.6)]]); }
  const P = ridge(0, 1, 1), top = Math.min(...P.map((p) => p[1])); fill(P, top, [[0, col(0.96, 0.05, 20)], [0.3, col(0.82, 0.12)], [0.62, col(0.42, 0.3)], [1, col(0, 0.5)]]);
  x.save(); x.beginPath(); x.moveTo(P[0][0], H); for (const p of P) x.lineTo(...p); x.lineTo(P[N][0], H); x.closePath(); x.clip(); for (let i = 0; i < 10 + h * 0.22; i++) { const j = Math.floor(4 + r() * (N - 8)), [a, b] = P[j], t = (j / N) * 2 - 1, d = (0.12 + r() * 0.42) * h, y0 = b + r() * h * 0.45, g = 1 - clamp((y0 - top) / (H - top)); x.strokeStyle = `rgba(28,26,32,${(0.12 + 0.3 * r()) * g})`; x.lineWidth = 0.7 + r() * 1.5; x.beginPath(); x.moveTo(a, y0); x.quadraticCurveTo(a + t * d * 0.12, y0 + d * 0.45, a + t * d * 0.42 + (r() - 0.5) * 4, y0 + d); x.stroke(); } for (let i = 0; i < 5; i++) { const a = cx + (r() - 0.5) * w * 1.3, b = top + (0.1 + r() * 0.5) * h, q = (0.1 + r() * 0.2) * w, g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, 'rgba(255,250,236,0.3)'); g.addColorStop(1, 'rgba(255,250,236,0)'); x.fillStyle = g; x.fillRect(a - q, b - q, q * 2, q * 2); } x.restore();
  for (let i = 1; i <= N; i++) { const [a, b] = P[i - 1], [d, e] = P[i], g = 1 - clamp(((b + e) / 2 - top) / Math.max(8, (H - top) * 0.86)); x.strokeStyle = `rgba(30,27,32,${0.88 * Math.pow(g, 0.7)})`; x.lineWidth = 0.7 + 1.7 * Math.abs(Math.sin(i * 0.37 + f[0])) + (i > N * 0.52 ? 0.5 : 0); x.beginPath(); x.moveTo(a, b); x.lineTo(d, e); x.stroke(); }
  for (let i = 0; i < clamp(h / 9, 2, 13); i++) { const [a, b] = P[Math.floor(N * (0.24 + r() * 0.5))]; x.fillStyle = `rgba(28,30,30,${0.45 + r() * 0.4})`; x.beginPath(); x.ellipse(a, b + 1 + r() * 4, 1.3 + r() * 1.6, 0.9 + r(), 0, 0, TAU); x.fill(); }
  const q = Math.min(H * 0.17, h * 0.5); x.globalCompositeOperation = 'destination-out'; const m = x.createLinearGradient(0, H - q, 0, H); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,0.96)'); x.fillStyle = m; x.fillRect(0, H - q, W, q); x.globalCompositeOperation = 'source-over';
}

export function createEnding(G, { save, leave, wallOpen }) {
  const btn = (text, fn, cls = 'ghost') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => fn(b); return b; }, T = (k, v) => say(END[k], { ...G.vars, ...v });
  // ---- where it went ----
  function range() {
    const S = G.journey.share, sum = Object.values(S).reduce((a, b) => a + b, 0) || 1, R = Object.entries(S).map(([k, v]) => [k, Math.round((v / sum) * 100)]).filter(([k, v]) => v > 0 || k === 'person').sort((a, b) => b[1] - a[1]), keep = R.slice(0, 7); if (!keep.some(([k]) => k === 'person')) keep[6] = R.find(([k]) => k === 'person');
    // the highest in the middle, then one to the right, one to the left
    const row = []; keep.forEach((q, i) => (i % 2 ? row.push(q) : row.unshift(q))); const max = Math.max(1, ...keep.map((q) => q[1])), ol = el('ul', 'range'); ol.style.setProperty('--n', row.length);
    row.forEach(([k, v], i) => { const li = el('li'), c = el('canvas'), box = el('span', 'peak'); box.append(c); box.style.setProperty('--i', Math.abs(i - (row.length - 1) / 2)); li.style.zIndex = 20 - Math.round((v / max) * 10); li.append(box, el('b', 'pct', `${v}%`), el('span', 'who', say(END.shares[k], G.vars))); li.lastChild.prepend(sign(k)); li.draw = () => { const r = li.getBoundingClientRect(), H = box.getBoundingClientRect().height, W = r.width * 1.7; c.style.width = `${W}px`; c.style.height = `${H}px`; peak(c, W, H, Math.max(H * 0.05, (v / max) * H * 0.9), STONE[k], 7 + k.length * 31 + k.charCodeAt(0)); }; ol.append(li); });
    ol.draw = () => ol.querySelectorAll('li').forEach((l) => l.draw()); return ol;
  }
  // ---- what you would like to change ----
  function deed(paper, k) {
    paper.textContent = ''; const gone = k === 'person' && G.gone, write = k === 'person' && !gone; paper.className = `fortune on${write ? ' flat' : ''}`; paper.append(el('p', '', say(gone ? END.act.personGone : END.act[k], G.vars)));
    if (write) { const t = el('textarea'); t.value = say(END.act.personMsg, G.vars); t.setAttribute('aria-label', say(END.copy)); paper.append(t, btn(say(END.copy), (b) => { navigator.clipboard?.writeText(t.value).then(() => { b.textContent = say(END.copied); }, () => { t.select(); document.execCommand?.('copy'); b.textContent = say(END.copied); }); }, 'plain')); }
  }
  function choose() {
    const S = G.journey.share, lure = LURES.reduce((a, b) => (S[b] > S[a] ? b : a)), tall = ['zh', 'ja', 'ko'].includes(lang.now), box = el('div', 'choose'), slips = el('div', 'slips'), paper = el('div', 'fortune', ''); paper.append(el('p', 'faint', T('take'))); paper.setAttribute('aria-live', 'polite');
    for (const k of ['person', 'dream', lure, 'worry', 'small']) { const text = say(END.choose[k === 'person' && G.gone ? 'personGone' : k], G.vars), [head, rest] = k === 'dream' && tall ? text.split(/(?<=[：:])\s*/) : [text], b = btn('', () => { slips.querySelectorAll('button').forEach((o) => { o.classList.toggle('on', o === b); o.setAttribute('aria-pressed', String(o === b)); }); deed(paper, k); G.finale.trim(); G.sound.stamp(null, 0.8); }, `slip${text.length > (tall ? 6 : 8) ? ' long' : ''}`); b.append(el('span', '', rest && text.length > 6 && rest.length < 9 ? `${head}\n${rest}` : text), seal('愿')); b.setAttribute('aria-label', text); b.setAttribute('aria-pressed', 'false'); slips.append(b); } box.append(slips, paper); return box;
  }
  // However long the wish is, it has to fit on its slip.
  const snug = (box) => box.querySelectorAll('.slip').forEach((b) => { const t = b.firstChild; t.style.fontSize = ''; if (!box.classList.contains('tall')) return; for (let k = b.classList.contains('long') ? 0.86 : 1; k > 0.42 && t.getBoundingClientRect().width > b.clientWidth * 0.95; k -= 0.05) t.style.fontSize = `${k}em`; });
  return () => {
    const box = document.getElementById('end'), n = G.finds.count, m = G.finds.total, A = el('div', 'half'), B = el('div', 'mid'), C = el('div', 'half'), tall = ['zh', 'ja', 'ko'].includes(lang.now); box.textContent = ''; box.classList.toggle('tall', tall); box.append(A, B, C); const mountains = range();
    A.append(el('h2', '', T('head')), mountains); if (G.journey.passed) A.append(el('p', 'fine', T(G.journey.passed === 1 ? 'passedOne' : 'passed', { n: G.journey.passed })));
    const w = btn('', () => wallOpen(), 'toWall'); w.append(G.wall.poem(), el('span', 'cap', say(LINES.found, { n, m })), el('span', 'go', T('openWall'))); B.append(w);
    const foot = el('div', 'actions'); foot.append(btn(say(END.save), save, 'primary'), btn(say(END.again), leave), btn(say(END.free), () => { sessionStorage.setItem('wylw-free', '1'); leave(); })); C.append(el('p', 'q', T('ask')), choose(), foot, el('p', 'fine', `${T('final')} ${T('done')}`));
    return () => { mountains.draw(); snug(box); };
  };
}
