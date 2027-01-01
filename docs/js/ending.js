// The last card, laid out on a desk: a life of a hundred steps as a landscape, with the scenery far off and in
// front of it, as mountains, the ones you gave your steps to; the poem with its gaps; and a handful of bamboo slips to choose from. The one you take gets a red seal, and says
// one small thing you could do today.
import { END, LINES, lang, say } from './text.js';
import { icon } from './icons.js';
import { seal } from './wall.js';
import { bind } from './slips.js';
import { clamp, mulberry32 } from './util.js';
import { attentionPanel } from './attention.js';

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

// ---- the scenery itself: hills behind hills, paler the farther off, a few birds ----
function distance(c, W, H, much) {
  const k = Math.min(devicePixelRatio || 1, 2), x = c.getContext('2d'), r = mulberry32(2027); c.width = W * k; c.height = H * k; x.scale(k, k); x.lineCap = 'round';
  const N = 180, lift = 0.5 + 0.5 * clamp(much / 55), hump = (t, at, w) => Math.pow(Math.max(0, 1 - Math.pow(Math.abs((t - at) / w), 1.9)), 0.9);
  for (const [amp, tone, a, tops] of [[0.8, '108,136,150', 0.4, [[0.2, 0.17, 0.66], [0.44, 0.2, 0.86], [0.72, 0.23, 1], [0.95, 0.16, 0.6]]], [0.66, '92,124,130', 0.36, [[0.07, 0.15, 0.72], [0.31, 0.17, 0.92], [0.58, 0.16, 0.8], [0.86, 0.18, 1]]], [0.46, '84,116,108', 0.26, [[0.16, 0.2, 0.9], [0.5, 0.2, 0.7], [0.77, 0.16, 0.95], [0.99, 0.14, 0.8]]]]) {
    const q = Array.from({ length: 4 }, () => r() * 9), y = (t) => H * 0.985 - H * amp * lift * Math.max(...tops.map(([at, w, h], i) => h * hump(t, at, w) * (1 + 0.05 * Math.sin(t * 43 + q[0] + i) + 0.022 * Math.sin(t * 97 + q[1])))), P = Array.from({ length: N + 1 }, (_, i) => [(i / N) * W, y(i / N)]), top = Math.min(...P.map((p) => p[1])), g = x.createLinearGradient(0, top, 0, H);
    g.addColorStop(0, `rgba(${tone},${a + 0.16})`); g.addColorStop(0.42, `rgba(${tone},${a * 0.62})`); g.addColorStop(0.85, `rgba(${tone},0)`); x.beginPath(); x.moveTo(0, H); for (const p of P) x.lineTo(...p); x.lineTo(W, H); x.closePath(); x.globalCompositeOperation = 'destination-out'; const cut = x.createLinearGradient(0, top, 0, H); cut.addColorStop(0, 'rgba(0,0,0,0.85)'); cut.addColorStop(0.7, 'rgba(0,0,0,0)'); x.fillStyle = cut; x.fill(); x.globalCompositeOperation = 'source-over'; x.fillStyle = g; x.fill();
    for (let i = 1; i <= N; i++) { const d = clamp((H * 0.86 - P[i][1]) / (H * 0.4)); x.strokeStyle = `rgba(44,56,66,${d * (0.2 + 0.42 * Math.abs(Math.sin(i * 0.13 + q[2])))})`; x.lineWidth = 0.6 + 1.1 * Math.abs(Math.sin(i * 0.21 + q[3])); x.beginPath(); x.moveTo(...P[i - 1]); x.lineTo(...P[i]); x.stroke(); }
    for (let i = 0; i < 26; i++) { const p = P[Math.floor(r() * N)], l = H * (0.06 + 0.16 * r()), s = (r() - 0.5) * 9; if (p[1] > H * 0.7) continue; x.strokeStyle = `rgba(44,56,66,${0.08 + 0.12 * r()})`; x.lineWidth = 0.6 + r() * 0.8; x.beginPath(); x.moveTo(p[0], p[1] + r() * l * 0.5); x.quadraticCurveTo(p[0] + s * 0.3, p[1] + l * 0.6, p[0] + s, p[1] + l * 1.4); x.stroke(); }
  }
  x.strokeStyle = 'rgba(40,40,46,0.55)'; x.lineWidth = 1.1; for (let i = 0; i < 5; i++) { const a = W * (0.14 + 0.045 * i + 0.02 * r()), b = H * (0.1 + 0.035 * Math.abs(i - 1.6) + 0.03 * r()), s = 4 + 2.6 * r(); x.beginPath(); x.moveTo(a - s, b - s * 0.3); x.quadraticCurveTo(a - s * 0.4, b - s * 0.55, a, b); x.quadraticCurveTo(a + s * 0.4, b - s * 0.55, a + s, b - s * 0.25); x.stroke(); }
  x.globalCompositeOperation = 'destination-in'; const m = x.createLinearGradient(0, 0, W, 0); for (const [t, v] of [[0, 0], [0.08, 1], [0.92, 1], [1, 0]]) m.addColorStop(t, `rgba(0,0,0,${v})`); x.fillStyle = m; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
}
const DIGIT = '零一二三四五六七八九', han = (n) => (n >= 100 ? hundreds(Math.floor(n / 100), n % 100) : n < 10 ? DIGIT[n] : `${n < 20 ? '' : DIGIT[Math.floor(n / 10)]}十${n % 10 ? DIGIT[n % 10] : ''}`);
const hundreds = (h, n) => (lang.now === 'ja' ? `${h > 1 ? DIGIT[h] : ''}百${n ? han(n) : ''}` : `${DIGIT[h]}百${n ? (n < 10 ? '零' : n < 20 ? '一' : '') + han(n) : ''}`);
const ONES = 'no one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TENS = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const num = (n) => (lang.now === 'en' && n < 101 ? (n > 99 ? 'a hundred' : n < 20 ? ONES[n] : TENS[Math.floor(n / 10) - 2] + (n % 10 ? `-${ONES[n % 10]}` : '')) : lang.now === 'zh' && n === 2 ? '两' : ['zh', 'ja'].includes(lang.now) && n < 1000 ? han(n) : String(n));

export function createEnding(G, { save, leave, wallOpen }) {
  const btn = (text, fn, cls = 'ghost') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => fn(b); return b; }, T = (k, v) => say(END[k], { ...G.vars, ...v });
  // ---- where it went: a hundred steps in all ----
  const brief = (t) => { const m = /[\u3000-\u9fff\uac00-\ud7a3]/.test(t) ? 10 : 24; return t.length > m ? `${t.slice(0, m - 1).trimEnd()}…` : t; };
  const steps = (n) => T(n === 1 ? 'step' : lang.now === 'ar' && n === 2 ? 'steps_two' : lang.now === 'ar' && n % 100 > 2 && n % 100 < 11 ? 'steps_few' : 'steps', { n: lang.now === 'en' ? n : num(n) });
  function hundred() {
    const S = G.journey.share, sum = Object.values(S).reduce((q, v) => q + v, 0); if (!sum) return Object.fromEntries(Object.keys(S).map(k => [k, 0])); const R = Object.entries(S).map(([k, v]) => [k, Math.floor((v / sum) * 100), ((v / sum) * 100) % 1]); let left = 100 - R.reduce((q, v) => q + v[1], 0); for (const q of [...R].sort((p, o) => o[2] - p[2])) if (left-- > 0) q[1]++; return Object.fromEntries(R.map(([k, v]) => [k, v]));
  }
  function range(N) {
    const R = Object.entries(N).filter(([k, v]) => k !== 'world' && (v > 0 || k === 'person')).sort((p, q) => q[1] - p[1]), keep = R.slice(0, 6); if (!keep.some(([k]) => k === 'person')) keep[5] = R.find(([k]) => k === 'person');
    // the highest in the middle, then one to the right, one to the left
    const row = []; keep.forEach((q, i) => (i % 2 ? row.push(q) : row.unshift(q))); const max = Math.max(1, ...keep.map((q) => q[1])), ol = el('ul', 'range'), sky = el('canvas', 'sky'), view = el('li', 'view'); ol.style.setProperty('--n', row.length); view.append(el('span', 'who', say(END.shares.world)), el('b', 'pct', steps(N.world))); view.firstChild.prepend(sign('world')); ol.append(sky, view);
    row.forEach(([k, v], i) => { const li = el('li'), c = el('canvas'), box = el('span', 'peak'); box.append(c); box.style.setProperty('--i', Math.abs(i - (row.length - 1) / 2)); li.style.zIndex = 20 - Math.round((v / max) * 10); li.append(box, el('span', 'who', brief(say(END.shares[k], G.vars))), el('b', 'pct', steps(v))); li.children[1].prepend(sign(k)); li.draw = () => { const r = li.getBoundingClientRect(), H = box.getBoundingClientRect().height, W = Math.min(r.width * 1.75, H * 1.9); c.style.width = `${W}px`; c.style.height = `${H}px`; peak(c, W, H, Math.max(H * 0.05, Math.pow(v / max, 0.8) * H * 0.62), STONE[k], 7 + k.length * 31 + k.charCodeAt(0)); }; ol.append(li); });
    ol.draw = () => { const r = ol.getBoundingClientRect(), H = ol.querySelector('.peak').getBoundingClientRect().height; sky.style.width = `${r.width}px`; sky.style.height = `${H}px`; distance(sky, r.width, H, N.world); ol.querySelectorAll('li').forEach((l) => l.draw?.()); }; return ol;
  }
  // And what it comes to. One thing about these hundred steps, and one that is true of all of them.
  function thought(N) {
    const top = Object.keys(N).filter((k) => k !== 'world' && k !== 'person').reduce((p, k) => (N[k] > N[p] ? k : p)), kind = N.person >= N.world || N.person >= 34 ? (G.gone ? 'goneMost' : 'person') : N[top] >= 14 && N[top] > N.person ? (LURES.includes(top) ? (top === 'phone' ? 'phone' : 'lure') : top) : G.gone ? (N.person ? 'gone' : 'goneNone') : N.person ? 'world' : 'none', w = el('div', 'thought');
    w.append(el('p', '', T(`said_${kind}`, { n: num(['person', 'goneMost', 'world', 'gone'].includes(kind) ? N.person : N[top]), w: num(N.world), what: say(END.shares[top], G.vars) }))); w.append(el('p', 'all', T('life')));
    const small = []; if (G.journey.passed) small.push(T(G.journey.passed === 1 ? 'passedOne' : 'passed', { n: num(G.journey.passed) })); if (G.towers.count > 2) small.push(T('towers', { n: num(G.towers.count) })); if (small.length) w.append(el('p', 'fine', small.join(' '))); return w;
  }
  // ---- what you would like to change ----
  function deed(paper, k) {
    paper.textContent = ''; const gone = k === 'person' && G.gone, write = k === 'person' && !gone; paper.className = `fortune on${write ? ' flat' : ''}`; paper.append(el('p', '', say(gone ? END.act.personGone : END.act[k], G.vars)));
    if (write) { const t = el('textarea'); t.value = say(END.act.personMsg, G.vars); t.setAttribute('aria-label', say(END.copy)); paper.append(t, btn(say(END.copy), (b) => { navigator.clipboard?.writeText(t.value).then(() => { b.textContent = say(END.copied); }, () => { t.select(); document.execCommand?.('copy'); b.textContent = say(END.copied); }); }, 'plain')); }
  }
  function choose() {
    const S = G.journey.share, lure = LURES.reduce((a, b) => (S[b] > S[a] ? b : a)), tall = ['zh', 'ja', 'ko'].includes(lang.now), box = el('div', 'choose'), slips = el('div', 'slips'), paper = el('div', 'fortune', ''); paper.append(el('p', 'faint', T('take'))); paper.setAttribute('aria-live', 'polite'); let cords;
    for (const k of ['person', 'dream', lure, 'worry', 'small']) { const text = say(END.choose[k === 'person' && G.gone ? 'personGone' : k], G.vars), [head, rest] = k === 'dream' && tall ? text.split(/(?<=[：:])\s*/) : [text], b = btn('', () => { cords.take(b); deed(paper, k); G.finale.trim(); G.sound.stamp(null, 0.8); }, `slip${text.length > (tall ? 6 : 8) ? ' long' : ''}`); b.append(el('span', '', rest && text.length > 6 && rest.length < 9 ? `${head}\n${rest}` : text), seal('愿')); b.setAttribute('aria-label', text); b.setAttribute('aria-pressed', 'false'); slips.append(b); } cords = bind(slips, tall); box.append(slips, paper); box.draw = cords.draw; return box;
  }
  // However long the wish is, it has to fit on its slip.
  const snug = (box) => box.querySelectorAll('.slip').forEach((b) => { const t = b.firstChild; t.style.fontSize = ''; if (!box.classList.contains('tall')) return; for (let k = b.classList.contains('long') ? 0.86 : 1; k > 0.42 && t.getBoundingClientRect().width > b.clientWidth * 0.95; k -= 0.05) t.style.fontSize = `${k}em`; });
  // Whatever the language and the window, the whole page is there to be read.
  const whole = (box) => { box.style.fontSize = ''; if (getComputedStyle(box).gridTemplateColumns.split(' ').length < 2) return; const em = parseFloat(getComputedStyle(box).fontSize); for (let k = 0.98; k > 0.78 && box.scrollHeight > box.clientHeight + 1; k -= 0.02) box.style.fontSize = `${em * k}px`; };
  return () => {
    const box = document.getElementById('end'), n = G.finds.count, m = G.finds.total, A = el('div', 'half'), B = el('div', 'mid'), C = el('div', 'half'), tall = ['zh', 'ja', 'ko'].includes(lang.now); box.textContent = ''; box.classList.toggle('tall', tall); box.append(A, B, C); const N = hundred(), mountains = range(N);
    A.append(el('h2', '', T('head')), mountains, thought(N), attentionPanel(G));
    const w = btn('', () => wallOpen(), 'toWall'); w.append(G.wall.poem(), el('span', 'cap', say(LINES.found, { n, m })), el('span', 'go', T('openWall'))); B.append(w);
    const foot = el('div', 'actions'); foot.append(btn(say(END.save), save, 'primary'), btn(say(END.again), leave), btn(say(END.free), () => { sessionStorage.setItem('wylw-free', '1'); leave(); })); C.append(el('p', 'alive', T('alive')), el('p', 'q', T('ask')), choose(), foot, el('p', 'fine', `${T('final')} ${T('done')}`));
    return () => { whole(box); mountains.draw(); snug(box); box.querySelector('.choose').draw(); };
  };
}
