// The writing on the painting. It keeps the rule of the whole piece: what you look at takes on
// colour, what you look away from goes back to ink, and one word of the title will not stay.
import { UI, lang, say } from './text.js';
import { clamp, damp, lerp, mulberry32, smooth } from './util.js';

const TAU = Math.PI * 2, URL = 'https://cdn.jsdelivr.net/npm/@fontsource/', $ = (s) => document.querySelector(s);
// Each script has its own hand. [style, face, stylesheet]
const HAND = { zh: ['', 'Zhi Mang Xing', 'zhi-mang-xing@6.0.1/400'], ja: ['', 'Yuji Boku', 'yuji-boku@6.0.1/400'], ko: ['', 'East Sea Dokdo', 'east-sea-dokdo@6.0.1/400'], ar: ['', 'Aref Ruqaa', 'aref-ruqaa@6.0.0/400'], hi: ['', 'Amita', 'amita@6.0.0/400'] };
const LATIN = ['italic ', 'IM Fell Double Pica', 'im-fell-double-pica@6.0.0/latin-400-italic'], ELSE = '"Cormorant Garamond", "Ma Shan Zheng", STXingkai, KaiTi, Georgia, serif', got = {};
export const hand = (l) => HAND[l] || LATIN;
export function pen(l, text) {
  const [st, face, css] = hand(l), font = `${st}80px "${face}"`; got[css] ||= new Promise((r) => { const k = document.createElement('link'); k.rel = 'stylesheet'; k.href = `${URL}${css}.css`; k.onload = k.onerror = r; document.head.append(k); });
  return got[css].then(() => document.fonts?.load(font, text)).catch(() => 0);
}

// ---- ink on paper: it creeps into the fibres, pools at the edge of a stroke, and runs dry ----
const R = (() => { const r = mulberry32(5), a = new Float32Array(65536); for (let i = 0; i < 65536; i++) a[i] = r(); return a; })();
function vn(x, y) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = R[((j & 255) << 8) | (i & 255)], b = R[((j & 255) << 8) | ((i + 1) & 255)], c = R[(((j + 1) & 255) << 8) | (i & 255)], d = R[(((j + 1) & 255) << 8) | ((i + 1) & 255)]; return (a + (b - a) * s) * (1 - t) + (c + (d - c) * s) * t; }
const step = (a, b, x) => { const t = x < a ? 0 : x > b ? 1 : (x - a) / (b - a); return t * t * (3 - 2 * t); };
function soft(A, w, h, r) { const o = new Float32Array(A.length), n = r * 2 + 1; for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { s += x + r < w ? A[y * w + x + r] : 0; if (x - r - 1 >= 0) s -= A[y * w + x - r - 1]; if (x >= 0) o[y * w + x] = s / n; } } const p = new Float32Array(A.length); for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { s += y + r < h ? o[(y + r) * w + x] : 0; if (y - r - 1 >= 0) s -= o[(y - r - 1) * w + x]; if (y >= 0) p[y * w + x] = s / n; } } return p; }
const PIGMENT = [[0, 30, 88, 128], [0.3, 38, 132, 124], [0.56, 196, 148, 48], [0.8, 204, 84, 44], [1, 178, 44, 58]];
function pigment(u) { let i = 1; while (i < PIGMENT.length - 1 && u > PIGMENT[i][0]) i++; const a = PIGMENT[i - 1], b = PIGMENT[i], t = clamp((u - a[0]) / (b[0] - a[0])); return [1, 2, 3].map((k) => a[k] + (b[k] - a[k]) * t); }
// One letter becomes two pictures: the same strokes in ink, and in the colours of ground stone.
function* soak(c, em, { dry = 0.2, seed = 0, lean = 0.3, hue = () => 0 }) {
  const w = c.width, h = c.height, D = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, A = new Float32Array(w * h), o = [0, 1].map(() => { const k = document.createElement('canvas'); k.width = w; k.height = h; return k; }), I = o.map((k) => k.getContext('2d').createImageData(w, h)), at = []; for (let i = 0; i < A.length; i++) A[i] = D[i * 4 + 3] / 255; yield; const B = soft(A, w, h, Math.max(1, Math.round(em * 0.011)));
  for (let y = 0, i = 0; y < h; y++) { if (y % 16 === 0) yield; for (let x = 0; x < w; x++, i++) {
    const b = B[i]; if (b < 0.04) continue; const X = x / em, Y = y / em, fine = vn(X * 95 + seed, Y * 95), mid = vn(X * 21 + seed, Y * 21 + 7), a = step(0.34, 0.6, b + (fine - 0.5) * 0.3 + (mid - 0.5) * 0.26); if (a < 0.01) continue;
    const big = vn(X * 3.4 + seed * 1.7, Y * 3.4), bend = (big - 0.5) * 0.16, streak = 0.6 * vn((X + Y * lean + bend) * 58 + seed, (Y - X * lean) * 4.2) + 0.4 * vn((X + Y * lean + bend) * 23 + seed * 2, (Y - X * lean) * 2.6 + 9), rim = 1 - step(0.62, 0.98, b), q = step(1 - dry, 1.34 - dry, big * 0.62 + mid * 0.38 + 0.2), d = clamp((0.8 + 0.14 * big + 0.1 * rim) * (1 - q * step(0.5, 0.68, streak + (fine - 0.5) * 0.3) * 0.72)), j = i * 4, [r, g, l] = hue(X, Y), m = 1 + (fine - 0.5) * 0.24 - rim * 0.16;
    I[0].data[j] = 27 + (1 - d) * 40; I[0].data[j + 1] = 25 + (1 - d) * 38; I[0].data[j + 2] = 31 + (1 - d) * 40; I[0].data[j + 3] = 255 * a * d; I[1].data[j] = r * m; I[1].data[j + 1] = g * m; I[1].data[j + 2] = l * m; I[1].data[j + 3] = 255 * a * Math.min(1, d * 1.06); if (a > 0.8 && (x * 7 + y * 13) % 97 === 0) at.push([X, Y]);
  } }
  o.forEach((k, i) => k.getContext('2d').putImageData(I[i], 0, 0)); return { ink: o[0], hue: o[1], at };
}
// A seal cut in stone and used for many years. `open` leaves the words red on paper.
export function chop(c, text, open = false, q = 1) {
  const em = 128 * q, w = Math.round(em * 1.3), h = Math.round(em * (0.34 + text.length * 0.94)), x = c.getContext('2d'); c.width = w; c.height = h; x.fillStyle = x.strokeStyle = '#000'; x.lineJoin = 'round'; const box = (d) => { d *= q; x.beginPath(); x.moveTo(d + 5 * q, d); x.lineTo(w - d - 3 * q, d + 2 * q); x.lineTo(w - d, h - d - 6 * q); x.lineTo(d + 2 * q, h - d); x.closePath(); };
  if (open) { x.lineWidth = 8 * q; box(8); x.stroke(); } else { box(4); x.fill(); x.globalCompositeOperation = 'destination-out'; x.lineWidth = 3 * q; box(13); x.stroke(); }
  x.font = `${em * 0.94}px "Ma Shan Zheng", STXingkai, KaiTi, cursive`; x.textAlign = 'center'; x.textBaseline = 'middle'; [...text].forEach((ch, i) => { x.fillText(ch, w / 2, em * (0.68 + i * 0.93)); if (open) { x.lineWidth = 1.5 * q; x.strokeText(ch, w / 2, em * (0.68 + i * 0.93)); } }); x.globalCompositeOperation = 'source-over';
  const I = x.getImageData(0, 0, w, h), D = I.data, s = text.charCodeAt(0) % 50; for (let y = 0, i = 0; y < h; y++) for (let a = 0; a < w; a++, i += 4) { const f = vn((a / q) * 0.34 + s, (y / q) * 0.34), m = vn((a / q) * 0.07 + s, (y / q) * 0.07 + 3), e = Math.min(a, y, w - a, h - y) / em, worn = step(0.2, 0.36, f * 0.45 + m * 0.62 - 0.1 * step(0.12, 0, e)); D[i] = 190 + 18 * m; D[i + 1] = 40 + 16 * f; D[i + 2] = 28 + 10 * f; D[i + 3] *= worn * (0.86 + 0.14 * m); } x.putImageData(I, 0, 0);
}

// Entrance seal only: pigment travels outward through paper fibres, never moving the canvas.
const sealWashes = new WeakMap();
export function wetChop(c, text, open = false, q = 2) {
  const source = document.createElement('canvas'); chop(source, text, open, q);
  const w = source.width, h = source.height, pad = Math.round(12 * q);
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.drawImage(source, pad, pad, w - 2 * pad, h - 2 * pad);
  const src = x.getImageData(0, 0, w, h).data, A = new Float32Array(w * h);
  for (let k = 0; k < A.length; k++) A[k] = src[4*k+3] / 255;
  const b1 = soft(A, w, h, Math.round(1.5*q)), b2 = soft(A, w, h, 4*q);
  const b3 = soft(A, w, h, 8*q), b4 = soft(A, w, h, 12*q);
  const N = 10, frames = Array.from({length:N}, () => x.createImageData(w,h));
  const seed = text.charCodeAt(0) % 50;
  for (let y=0,k=0; y<h; y++) for (let a=0; a<w; a++,k++) {
    if (b4[k]<0.001 && A[k]<0.001) continue;
    const X=a/q,Y=y/q;
    const fibre=vn(X*.77+Y*.19+seed,Y*.15), thread=vn(X*.19+seed,Y*.92+X*.16);
    const grain=vn(X*.53+seed,Y*.57), pool=vn(X*.059+3,Y*.075+seed);
    const reach=clamp(.68+.52*pool+.34*fibre-.20*thread), paper=.73+.22*fibre+.13*grain;
    const tone=clamp(pool*.55+grain*.18+fibre*.27), j=k*4;
    const near=Math.max(0,b1[k]-A[k]*.66), mid=Math.max(0,b2[k]-b1[k]*.57);
    const far=Math.max(0,b3[k]-b2[k]*.64), trail=Math.max(0,b4[k]-b3[k]*.68);
    for(let n=0;n<N;n++){
      const t=n/(N-1), wet=Math.sqrt(t), core=A[k]*(.65+.32*smooth(t*2.2));
      const feather=(near*.62*smooth(wet*3)+mid*.66*smooth((wet-.16)*2.4)
        +far*.52*smooth((wet-.36)*2)+trail*.29*smooth((wet-.60)*2.5))*reach*paper;
      const rim=Math.min(.18,feather*(.26+.42*thread));
      const alpha=clamp(core+feather*(1-core)+rim*(1-core)), dense=clamp(core+feather*.32);
      const d=frames[n].data;
      d[j]=195-39*dense+13*tone; d[j+1]=51-19*dense+12*tone;
      d[j+2]=39-13*dense+9*tone; d[j+3]=Math.round(255*alpha);
    }
  }
  const old=sealWashes.get(c);
  if(old?.raf) cancelAnimationFrame(old.raf);
  if(old?.timer) clearTimeout(old.timer);
  sealWashes.set(c,{frames,raf:0,timer:0,active:false});
  x.putImageData(frames[N-1],0,0);
}
export function animateWetChop(c,delay=0){
  const s=sealWashes.get(c); if(!s||s.active) return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||$('#optCalm')?.checked) return;
  const x=c.getContext('2d'); s.active=true;
  s.timer=setTimeout(()=>{
    const start=performance.now(); let last=-1;
    function tick(now){
      const t=clamp((now-start)/1180),n=Math.min(s.frames.length-1,Math.floor(t*s.frames.length));
      if(n!==last){x.putImageData(s.frames[n],0,0);last=n;}
      if(t<1)s.raf=requestAnimationFrame(tick);else{s.active=false;s.raf=0;}
    } tick(start);
  },delay);
}

// Letter paper with flecks of gold, for the answers.
export function letterPaper() { const c = document.createElement('canvas'), x = c.getContext('2d'), r = mulberry32(31); c.width = c.height = 240; for (let i = 0; i < 90; i++) { const a = r() * 240, b = r() * 240, q = 0.7 + r() * r() * 3.4; x.fillStyle = `rgba(${200 + r() * 26},${146 + r() * 26},${48 + r() * 22},${0.35 + r() * 0.5})`; x.beginPath(); x.moveTo(a + q, b); for (let k = 1; k < 5; k++) { const t = (k / 5) * TAU; x.lineTo(a + Math.cos(t) * q * (0.6 + r() * 0.7), b + Math.sin(t) * q * (0.6 + r() * 0.7)); } x.fill(); } return `url(${c.toDataURL()})`; }

export const upright = () => ['zh', 'ja'].includes(lang.now) && innerWidth / innerHeight > 1.15 && innerHeight > 480;

export function createInscription() {
  const cv = $('#ink'), x = cv.getContext('2d'), page = $('#landing'), still = () => $('#optCalm').checked, P = { x: -1e5, y: 0, t: -99 }, dust = []; let L = [], em = 100, up = false, W = 0, H = 0, t = 0, last = 0, stay = 1, run = 0, on = true, gone = 0, rect = { left: 0, top: 0 }; const B = { on: document.body.classList.contains('opening'), go: false, z: 1, x: 0, y: 0, now: 1, tx: 0, ty: 0, pace: 1 };
  addEventListener('pointermove', (e) => { P.x = e.clientX; P.y = e.clientY; P.t = performance.now() / 1000; });
  // At the opening the name stands large in the middle of the picture (k = 1), and draws back to its place (k = 0).
  function seat(k) {
    if (!B.on) return; if (k <= 0) { B.on = false; B.now = 1; B.tx = B.ty = 0; cv.style.transform = ''; if (W) size(1); return; }
    const z = (B.now = Math.exp(Math.log(B.z) * k)); B.tx = lerp(rect.left + B.x, innerWidth / 2, k) - rect.left - z * B.x; B.ty = lerp(rect.top + B.y, innerHeight * 0.475, k) - rect.top - z * B.y; cv.style.transform = `translate(${B.tx}px, ${B.ty}px) scale(${z})`;
  }
  const sharp = () => Math.min(devicePixelRatio || 1, 2), size = (z) => { const k = sharp() * z; cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); };
  // ---- where every letter stands ----
  function place() {
    const l = lang.now, [st, face] = hand(l), joined = l === 'ar' || l === 'hi', rtl = l === 'ar', font = (p) => `${st}${p}px "${face}", ${ELSE}`, rows = say(UI.written).split('|').map((raw) => { let away = false, s = ''; const m = []; for (const ch of raw) { if (ch === '<') away = true; else if (ch === '>') away = false; else { m.push(away); s += ch; } } return { s, m }; });
    cv.style.transform = ''; rect = cv.getBoundingClientRect(); W = rect.width; H = rect.height; if (!W || !H) return; size(1); up = upright(); L = []; const r = mulberry32(l.charCodeAt(0) * 7 + l.charCodeAt(1));
    if (up) {                                        // columns from the right, big and small as the hand moves
      const S = l === 'zh' ? [[1.16, 0.8, 1.04], [0.7, 0.98, 1.1]] : rows.map((q) => [...q.s].map(() => 0.9 + r() * 0.24)), low = l === 'zh' ? 0.62 : 0.8, tall = Math.max(...S.map((q, j) => q.reduce((a, b) => a + b, 0) + j * low)), wide = rows.length * 1.16; em = Math.min(H / (tall + 0.16), W / wide);
      rows.forEach((q, j) => { let y = em * (0.06 + j * low); [...q.s].forEach((ch, i) => { const z = S[j][i] ?? 1; L.push({ ch, px: em * z, cx: W - em * (0.6 + j * 1.14) + em * (r() - 0.5) * 0.12, cy: y + em * z * 0.5, rot: (r() - 0.5) * 0.06, away: q.m[i] }); y += em * z; }); });
    } else {
      x.font = font(100); const wd = (s) => x.measureText(s).width / 100, IN = [0, 0.52, 1.5], lh = { ar: 1.1, hi: 1.24, ko: 0.98 }[l] || 0.92, most = Math.max(...rows.map((q, j) => wd(q.s) + (IN[j] || 0))) + 0.3; em = Math.min(H / (rows.length * lh + 0.3), Math.min(W * 0.9, page.querySelector('.sub').getBoundingClientRect().width * 0.96) / most);
      rows.forEach((q, j) => { const base = em * (0.82 + j * lh), x0 = em * (0.1 + (IN[j] || 0)), cut = joined ? q.s.split(/(?<=\s)/) : [...q.s]; let n = 0; cut.forEach((ch) => { const a = wd(q.s.slice(0, n)), b = wd(q.s.slice(0, n + ch.length)); if (ch.trim()) L.push({ ch: ch.trim(), px: em, x: rtl ? W - x0 - b * em : x0 + a * em, w: (b - a) * em, y: base, rot: 0, away: q.m[n] }); n += ch.length; }); });
    }
    let n = 0, far = 0; const rush = up || joined ? 0.24 : 0.085; L.forEach((g, i) => { g.i = i; g.t0 = 0.25 + i * rush; g.dur = up || joined ? 0.5 : 0.34; g.k = 0; g.n = g.away ? n++ : 0; if (g.away) far++; g.font = font; }); L.far = far; L.end = 0.6 + L.length * rush;
    if (B.on && L.length) { const e = L.map((g) => (up ? [g.cx - g.px * 0.5, g.cy - g.px * 0.5, g.cx + g.px * 0.5, g.cy + g.px * 0.5] : [g.x, g.y - g.px * 0.76, g.x + g.w, g.y + g.px * 0.22])), at = (n, f) => f(...e.map((q) => q[n])), a = at(0, Math.min), b = at(1, Math.min), c = at(2, Math.max), d = at(3, Math.max); B.x = (a + c) / 2; B.y = (b + d) / 2; B.z = clamp(Math.min((innerWidth * (innerWidth > innerHeight ? 0.6 : 0.88)) / (c - a), (innerHeight * (up ? 0.86 : 0.62)) / (d - b)), 1, 2.8); size(B.z); seat(1); }
  }
  // The ink of a letter is worked out a few lines at a time, so that nothing stops meanwhile; when the brush is already there, all at once.
  function wet(g) { g.job ||= wetting(g); while (!g.job.next().done); }
  function* wetting(g) {
    const q = Math.min(sharp() * (B.on ? B.z : 1), Math.max(250, B.on ? 300 : 0) / g.px), p = g.px * q, pad = 0.34 * p, w = up ? p : g.w * q, c = document.createElement('canvas'), y = c.getContext('2d', { willReadFrequently: true }); c.width = Math.ceil(w + pad * 2); c.height = Math.ceil(p * 1.5); y.font = g.font(p); y.fillStyle = '#000'; if (up) { y.textAlign = 'center'; y.textBaseline = 'middle'; y.fillText(g.ch, c.width / 2, c.height / 2); } else { y.direction = lang.rtl ? 'rtl' : 'ltr'; y.textAlign = 'left'; y.fillText(g.ch, pad, p * 1.02); }
    const ox = up ? g.cx : g.x, oy = up ? g.cy : g.y, hue = (X, Y) => pigment(clamp(up ? (oy + Y * g.px) / H * 0.9 : (ox + X * g.px) / W * 0.94 + (oy / H - 0.5) * 0.18)); Object.assign(g, yield* soak(c, p, { seed: 11 + g.i * 5.3, dry: 0.1 + 0.34 * (g.i / Math.max(1, L.length - 1)), lean: up ? 0.12 : 0.32, hue }), { q, iw: c.width / q, ih: c.height / q, job: null }); g.dx = up ? -g.iw / 2 : -pad / q; g.dy = up ? -g.ih / 2 : -g.px * 1.02;
  }
  function draw(g, pic, a, p) {
    if (a < 0.004) return; if (p >= 1) { x.globalAlpha = a; x.drawImage(pic, g.dx, g.dy, g.iw, g.ih); return; } const N = 12, by = up; for (let i = 0; i < N; i++) { const v = clamp(p * (N + 4) - i, 0, 4) / 4; if (v <= 0) break; x.globalAlpha = a * v; const z = i / N; if (by) x.drawImage(pic, 0, pic.height * z, pic.width, pic.height / N, g.dx, g.dy + g.ih * z, g.iw, g.ih / N + 0.4); else x.drawImage(pic, pic.width * z, 0, pic.width / N, pic.height, g.dx + g.iw * z, g.dy, g.iw / N + 0.4, g.ih); }
  }
  function frame(now) {
    run = on ? requestAnimationFrame(frame) : 0; const dt = Math.min(0.08, (now - last) / 1000); if (dt < (B.on ? 0.012 : 0.024)) return; last = now; if (B.on && !B.go) return; if (!L.length || !page.classList.contains('show')) { if (!gone) return; } t += dt * (B.on ? B.pace : 1); const calm = still(), s = now / 1000, T = calm ? 99 : t;
    // Nobody is looking: a glance passes over the words from time to time, by itself.
    let gx = (P.x - rect.left - B.tx) / B.now, gy = (P.y - rect.top - B.ty) / B.now; if (B.on) { const u = clamp((T - L.end + 0.5) / 1.7) * 1.5 - 0.25; gx = up ? W * 0.5 : u * W; gy = up ? u * H : H * 0.45; } else if (s - P.t > 4) { const c = (s % 9) / 9, u = calm ? -1 : c * 2.1 - 0.35; gx = up ? W * (u < 0.5 ? 0.76 : 0.24) : u * W * 1.05; gy = up ? ((u < 0.5 ? u : u - 0.5) * 2.1) * H : H * (0.3 + 0.36 * u); }
    if (gone) gone += dt; const word = L.filter((g) => g.away), near = word.some((g) => Math.hypot(gx - (up ? g.cx : g.x + g.w / 2), gy - (up ? g.cy : g.y - g.px * 0.3)) < g.px * 1.05); stay = (B.on || T < L.end + 1.8) && !calm ? 1 : damp(stay, near && !gone ? 1 : 0, near ? 3.2 : 0.62, dt); x.clearRect(0, 0, W, H);
    let made = 0; for (const g of L) {
      const p = clamp((T - g.t0) / g.dur); if (p <= 0) continue; if (!g.ink) { if (made++ > (calm ? 99 : 0)) break; wet(g); }
      const mx = up ? g.cx : g.x + g.w / 2, my = up ? g.cy : g.y - g.px * 0.3, d = Math.hypot(gx - mx, gy - my) / em; g.k = damp(g.k, gone ? 0 : 1 - smooth((d - 0.35) / 1.15), g.k < 0.5 ? 5 : 1.9, dt); let a = lerp(0.8, 1, g.k), ox = 0, oy = 0, ro = g.rot;
      if (g.away && !calm) { const m = smooth(1 - stay), w = Math.sin(s * 0.9 + g.n * 0.8); a *= lerp(1, up ? 0.3 : 0.36, m); ox = (lang.rtl ? -1 : 1) * m * em * (0.03 + 0.045 * g.n) + w * em * 0.012; oy = -m * em * (0.02 + 0.042 * g.n) + Math.cos(s * 0.7 + g.n) * em * 0.014; ro += m * (0.03 + 0.022 * g.n) * (g.n % 2 ? 1 : -0.6); if (p >= 1 && g.at.length && dust.length < 260) { for (let n = (dt * (24 + 640 * m * stay)) / L.far; n > Math.random(); n--) mote(g, ox, oy); } } else if (g.away) a = lerp(0.42, 1, g.k);
      if (gone) { a *= 1 - smooth((gone - 0.02 * g.i) / 0.6); if (g.at?.length && gone < 0.7 && dust.length < 420) for (let i = 0; i < 3; i++) mote(g, ox, oy, 2.4); }
      x.save(); x.translate((up ? g.cx : g.x) + ox, (up ? g.cy : g.y) + oy); x.rotate(ro); draw(g, g.ink, a * (1 - 0.9 * g.k), p); draw(g, g.hue, a * g.k, p); x.restore();
    }
    x.globalAlpha = 1; for (let i = dust.length - 1; i >= 0; i--) { const q = dust[i]; q.t += dt; if (q.t > q.life) { dust.splice(i, 1); continue; } const u = q.t / q.life; q.x += (q.vx + Math.sin(s * 1.3 + q.f) * 9) * dt; q.y += (q.vy + Math.cos(s * 1.1 + q.f * 2) * 8) * dt; x.globalAlpha = Math.min(1, u * 8) * (1 - u) * (0.75 + 0.25 * Math.sin(s * 5 + q.f)); x.fillStyle = q.c; x.beginPath(); x.arc(q.x, q.y, q.r * (1 - 0.4 * u), 0, TAU); x.fill(); } x.globalAlpha = 1;
  }
  function mote(g, ox, oy, k = 1) { const [a, b] = g.at[Math.floor(Math.random() * g.at.length)], z = Math.random(); dust.push({ x: (up ? g.cx : g.x) + ox + g.dx + a * g.px, y: (up ? g.cy : g.y) + oy + g.dy + b * g.px, vx: (lang.rtl ? -1 : 1) * (12 + 26 * z) * k, vy: (-9 - 13 * Math.random()) * k, t: 0, life: 2 + 2.8 * Math.random(), r: 0.75 + 1.7 * z * z, f: Math.random() * 9, c: ['#c8922c', '#dcae4c', '#a8701c'][Math.floor(z * 3)] }); }
  const again = () => { place(); if (!run && on) { last = performance.now(); run = requestAnimationFrame(frame); } }; let late = 0; addEventListener('resize', () => { clearTimeout(late); late = setTimeout(() => { if (!on) return; page.classList.toggle('upright', upright()); place(); t = 99; }, 160); });
  return {
    // Write it, in the language of the reader, as soon as that hand is here.
    write() { page.classList.toggle('upright', upright()); const l = lang.now, text = say(UI.written) + say(UI.title); let done = false; const go = () => { if (done || l !== lang.now) return; done = true; t = 0; stay = 1; again(); if (B.on && L.length) { B.ready = true; const M = L, soon = () => { const t1 = performance.now(); while (performance.now() - t1 < 5) { const g = M.find((q) => !q.ink); if (!g || M !== L) return; g.job ||= wetting(g); g.job.next(); } setTimeout(soon, 9); }; soon(); } }; pen(l, text).then(go); setTimeout(go, 2600); },
    leave() { gone = 0.001; setTimeout(() => { on = false; }, 1600); },
    get letters() { return L; }, get ready() { return !!B.ready; }, get span() { return L.end || 2; }, seat,
    // Now write it, at this pace.
    begin(pace = 1) { B.go = true; B.pace = pace; t = 0; last = performance.now(); },
  };
}
