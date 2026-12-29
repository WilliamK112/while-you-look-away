// A white wall under a roof of dark tiles, with a round picture on it for every small thing along
// the river. What you saw hangs there as you saw it, with its word of the poem stamped on it in
// red. What you walked past is a hollow in the plaster, and in it a drawing without any colour.
import { FINDS, HAN, NAMES, POEM, UI, VERSE, WORDS, lang, say } from './text.js';
import { mulberry32 } from './util.js';

const TAU = Math.PI * 2, $ = (s) => document.querySelector(s), ORDER = POEM.flatMap((p) => p.ids);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const seal = (ch, how = '') => { const s = el('b', `seal ${how}`, how.includes('miss') ? '' : ch); s.setAttribute('aria-hidden', 'true'); s.lang = 'zh'; return s; };

// ---- the wall itself: plaster, rain, the shadow of some bamboo, and the tiles on top ----
function paint(c, W, H) {
  const k = Math.min(devicePixelRatio || 1, 1.5), x = c.getContext('2d'), r = mulberry32(12), u = H / 100; c.width = W * k; c.height = H * k; x.scale(k, k);
  let g = x.createLinearGradient(0, 0, 0, H); for (const [t, q] of [[0, '#dcd5c5'], [0.16, '#f1eadb'], [0.5, '#f8f2e5'], [0.84, '#efe7d6'], [1, '#d8d0bf']]) g.addColorStop(t, q); x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 70; i++) { const a = r() * W, b = r() * H, q = (6 + r() * 30) * u; g = x.createRadialGradient(a, b, 0, a, b, q); const dark = r() < 0.5; g.addColorStop(0, dark ? `rgba(122,118,98,${0.03 + r() * 0.05})` : `rgba(255,253,246,${0.1 + r() * 0.16})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(a - q, b - q, q * 2, q * 2); }
  for (let i = 0; i < W / u / 1.4; i++) { const a = r() * W, h = (3 + r() * r() * 30) * u, w = (0.2 + r() * 1.5) * u; g = x.createLinearGradient(0, 8 * u, 0, 9 * u + h); g.addColorStop(0, `rgba(84,90,90,${0.05 + r() * 0.12})`); g.addColorStop(1, 'rgba(84,90,90,0)'); x.fillStyle = g; x.fillRect(a, 8 * u, w, h + u); }
  x.lineWidth = 0.12 * u; x.strokeStyle = 'rgba(88,82,72,0.3)'; for (let i = 0; i < 4; i++) { let a = r() * W, b = (20 + r() * 60) * u, q = r() * TAU; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 16; j++) { q += (r() - 0.5) * 1.1; a += Math.cos(q) * u * 1.1; b += Math.abs(Math.sin(q)) * u * 0.9; x.lineTo(a, b); } x.stroke(); }
  // bamboo that stands somewhere behind you
  x.save(); x.filter = `blur(${0.34 * u}px)`; const leaf = (a, b, q, l) => { x.save(); x.translate(a, b); x.rotate(q); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(l * 0.35, l * 0.11, l, 0); x.quadraticCurveTo(l * 0.35, -l * 0.1, 0, 0); x.fill(); x.restore(); };
  for (const [a0, side] of [[0.015, 1], [0.985, -1], [0.93, -1]]) { x.fillStyle = x.strokeStyle = `rgba(66,82,72,${a0 > 0.95 || a0 < 0.05 ? 0.15 : 0.1})`; for (let i = 0; i < 2; i++) { const a = a0 * W + side * i * 5 * u, lean = side * (3 + i * 5) * u; for (let j = 0; j < 9; j++) { x.lineWidth = (0.75 - j * 0.05) * u; x.beginPath(); const P = (q) => [a + lean * (q / 9) ** 2 * 2.2, H * (1.02 - q * 0.108)]; x.moveTo(...P(j + 0.04)); x.lineTo(...P(j + 0.96)); x.stroke(); if (j > 2) for (let l = 0; l < 7; l++) { const [p, q] = P(j + r()), dir = (r() < 0.6 ? side : -side) * (0.25 + r() * 0.75); leaf(p, q, Math.PI / 2 - dir, (5 + r() * 7) * u); } } } } x.restore();
  // grey bricks along the foot
  const f = 5.2 * u; x.fillStyle = '#8b8b84'; x.fillRect(0, H - f, W, f); for (let j = 0; j < 3; j++) for (let a = -(j % 2) * 3.4 * u; a < W; a += 6.8 * u) { const v = 118 + r() * 34; x.fillStyle = `rgb(${v},${v + 1},${v - 6})`; x.fillRect(a + 0.12 * u, H - f + j * (f / 3) + 0.14 * u, 6.56 * u, f / 3 - 0.26 * u); } g = x.createLinearGradient(0, H - f - 3 * u, 0, H - f); g.addColorStop(0, 'rgba(96,104,84,0)'); g.addColorStop(1, 'rgba(96,104,84,0.24)'); x.fillStyle = g; x.fillRect(0, H - f - 3 * u, W, 3 * u);
  // the tiles: a gutter, a round one, a gutter, a round one, each ending in a flower
  const p = W / Math.round(W / (4.4 * u)), y1 = 5.4 * u; g = x.createLinearGradient(0, 7 * u, 0, 12.5 * u); g.addColorStop(0, 'rgba(40,38,44,0.5)'); g.addColorStop(1, 'rgba(40,38,44,0)'); x.fillStyle = g; x.fillRect(0, 7 * u, W, 6 * u); x.fillStyle = '#e9e2d2'; x.fillRect(0, y1, W, 2.5 * u); x.strokeStyle = 'rgba(60,56,54,0.5)'; x.lineWidth = 0.14 * u; x.strokeRect(-2, y1 + 1.7 * u, W + 4, 0.8 * u); x.fillStyle = '#2f343b'; x.fillRect(0, 0, W, y1);
  for (let i = -1; i <= W / p + 1; i++) {
    const a = i * p; for (let j = 0; j < 4; j++) { g = x.createLinearGradient(0, j * 1.4 * u, 0, (j + 1) * 1.4 * u); g.addColorStop(0, '#262a31'); g.addColorStop(1, '#4b525b'); x.fillStyle = g; x.beginPath(); x.ellipse(a, j * 1.4 * u + 0.5 * u, p * 0.3, 1.0 * u, 0, 0, Math.PI); x.fill(); }
    x.beginPath(); x.moveTo(a - p * 0.29, y1 - 0.5 * u); x.quadraticCurveTo(a, y1 + 0.5 * u, a + p * 0.29, y1 - 0.5 * u); x.quadraticCurveTo(a + p * 0.24, y1 + 1.5 * u, a, y1 + 2.7 * u); x.quadraticCurveTo(a - p * 0.24, y1 + 1.5 * u, a - p * 0.29, y1 - 0.5 * u); g = x.createLinearGradient(0, y1, 0, y1 + 2.7 * u); g.addColorStop(0, '#6a717a'); g.addColorStop(1, '#474d56'); x.fillStyle = g; x.fill(); x.strokeStyle = '#24272d'; x.lineWidth = 0.16 * u; x.stroke(); x.strokeStyle = '#8d949b'; x.lineWidth = 0.13 * u; x.beginPath(); x.arc(a, y1 + 0.95 * u, 0.52 * u, 0.4, 5.4); x.stroke();
    const b = a + p / 2; g = x.createLinearGradient(b - p * 0.25, 0, b + p * 0.25, 0); for (const [t, q] of [[0, '#23262c'], [0.3, '#59616b'], [0.5, '#7b838d'], [0.72, '#4a515a'], [1, '#1f2228']]) g.addColorStop(t, q); x.fillStyle = g; x.fillRect(b - p * 0.245, 0, p * 0.49, y1); x.strokeStyle = 'rgba(20,22,26,0.7)'; x.lineWidth = 0.14 * u; for (let j = 1; j < 4; j++) { x.beginPath(); x.ellipse(b, j * 1.4 * u, p * 0.245, 0.34 * u, 0, 0, Math.PI); x.stroke(); }
    x.beginPath(); x.arc(b, y1 + 0.35 * u, p * 0.3, 0, TAU); g = x.createRadialGradient(b - p * 0.08, y1 - 0.1 * u, 0, b, y1 + 0.35 * u, p * 0.32); g.addColorStop(0, '#8b929a'); g.addColorStop(1, '#434952'); x.fillStyle = g; x.fill(); x.strokeStyle = '#1e2126'; x.lineWidth = 0.2 * u; x.stroke(); x.beginPath(); x.arc(b, y1 + 0.35 * u, p * 0.225, 0, TAU); x.strokeStyle = '#2b2f36'; x.lineWidth = 0.12 * u; x.stroke(); x.fillStyle = '#a4abb2'; for (let j = 0; j < 6; j++) { const q = (j / 6) * TAU; x.beginPath(); x.ellipse(b + Math.cos(q) * p * 0.12, y1 + 0.35 * u + Math.sin(q) * p * 0.12, p * 0.075, p * 0.042, q, 0, TAU); x.fill(); } x.beginPath(); x.arc(b, y1 + 0.35 * u, p * 0.045, 0, TAU); x.fill();
  }
  x.fillStyle = '#1f2228'; x.fillRect(0, 0, W, 0.9 * u); x.fillStyle = '#7b838d'; x.fillRect(0, 0.9 * u, W, 0.16 * u);
}

export function createWall(G) {
  const row = $('#verse'), wall = $('#wall'), back = $('#plaster'), tell = $('#tell'); let hide = 0, size = '';
  const find = (id) => G.finds.list.find((f) => f.id === id), sheet = new Image(), load = () => { if (!sheet.src) sheet.src = './seen.jpg'; }, W = { load };
  // A painting of a thing, for when you have no picture of your own: something was in the way, or you wear a headset, where none is taken.
  W.painting = (id) => { if (!sheet.naturalWidth) return null; const n = ORDER.indexOf(id), w = sheet.naturalWidth / 7, h = sheet.naturalHeight / 4, c = el('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(sheet, (n % 7) * w, Math.floor(n / 7) * h, w, h, 0, 0, 256, 256); return G.finds.torn(c, find(id).s); };
  // ---- under your eyes for a moment: the line you are on, with the word you just found ----
  W.verse = (i, id, all) => {
    load(); if (G.engine.inXR()) return; clearTimeout(hide); row.textContent = ''; const P = POEM[i]; row.className = all ? 'on all' : 'on';
    P.ids.forEach((d, k) => { const f = find(d), s = seal(P.line[k], f.found ? (d === id ? 'new' : '') : 'miss'); s.style.setProperty('--k', k); if (d === id) W.cell = s; row.append(s); }); hide = setTimeout(() => row.classList.remove('on'), all ? 9500 : 6600);
  };
  W.clear = () => { clearTimeout(hide); row.classList.remove('on'); };
  // Where the row of words begins, from the top of the window (0..1): what is written on the picture keeps above it. 0: it isn't there.
  let rim = 0; Object.defineProperty(W, 'rim', { get: () => (row.classList.contains('on') ? (rim ||= row.offsetTop / innerHeight) : (rim = 0)) });
  // ---- the wall ----
  const plaster = () => { const k = `${innerWidth}x${innerHeight}`; if (k === size) return; size = k; paint(back, innerWidth, innerHeight); };
  const words = (id, how) => { tell.textContent = ''; tell.append(el('b', '', how === 'next' ? '？' : say(NAMES[id])), el('span', '', how === 'got' ? say(FINDS[id], G.vars) : how === 'miss' ? say(UI.wasThere) : say(UI.ahead))); };
  function badge(id, ended) {
    const f = find(id), w = WORDS[id], how = f.found ? 'got' : ended || (!G.free && f.s < G.walk.me.s - 6) ? 'miss' : 'next', b = el('button', `badge ${how}`), d = el('span', 'disc'); b.type = 'button'; b.setAttribute('aria-label', how === 'next' ? say(UI.ahead) : `${say(NAMES[id])}${how === 'miss' ? ` · ${say(UI.walkedPast)}` : ''}`);
    const pic = how === 'got' && (f.pic || W.painting(id)); if (pic) { const c = el('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(pic, 22, 22, 212, 212, 0, 0, 200, 200); d.append(c); } else if (how !== 'next') { const n = ORDER.indexOf(id), i = el('i'); i.style.backgroundPosition = `${((n % 7) / 6) * 100}% ${(Math.floor(n / 7) / 3) * 100}%`; if (how === 'got') i.className = 'seen'; d.append(i); } else d.append(el('em', '', '？'));
    if (how === 'got') d.append(seal(w.ch, G.verse.has(w.i) === 7 ? 'gold' : '')); const t = el('span', 'nm', how === 'next' ? '' : say(NAMES[id])); if (how === 'miss') t.append(el('small', '', say(UI.walkedPast))); b.append(d, t); b.onclick = b.onfocus = b.onmouseenter = () => { wall.querySelectorAll('.at').forEach((e) => e.classList.remove('at')); b.classList.add('at'); words(id, how); }; return b;
  }
  W.open = (ended = false) => {
    plaster(); wall.textContent = tell.textContent = ''; const n = G.finds.count, m = G.finds.total; $('#tally').textContent = `${n} / ${m}`;
    POEM.forEach((P, i) => { const c = el('section', `season${G.verse.has(i) === 7 ? ' whole' : ''}`), top = el('div', 'head'), h = el('h3', '', HAN[i]); h.lang = 'zh'; top.append(h); if (lang.now !== 'zh') top.append(el('p', '', G.verse.has(i) ? say(VERSE[i]) : '…')); c.append(top); P.ids.forEach((id) => c.append(badge(id, ended))); wall.append(c); }); words2(n, m);
  };
  const words2 = (n, m) => { tell.append(el('span', '', say(n === m ? UI.wallAll : UI.wallHint))); };
  addEventListener('resize', () => { if ($('#paused').classList.contains('show')) plaster(); });
  // The poem on the last card, small: four lines from the right, as it would be written.
  W.poem = () => { const o = el('span', 'poem'); o.lang = 'zh'; POEM.forEach((P, i) => { const c = el('span', 'line'), all = G.verse.has(i) === 7; P.ids.forEach((id, k) => { const s = seal(P.line[k], find(id).found ? (all ? 'gold' : '') : 'miss'); s.title = say(NAMES[id]); c.append(s); }); o.append(c); }); return o; };
  return W;
}
