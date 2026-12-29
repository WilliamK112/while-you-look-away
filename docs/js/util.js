// Small math, randomness and text helpers shared by every module.

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, x) => clamp((x - a) / (b - a));
export const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeInOut = (t) => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const rad = (d) => (d * Math.PI) / 180;
export const deg = (r) => (r * 180) / Math.PI;

// Frame-rate independent exponential approach.
export const damp = (cur, target, lambda, dt) => lerp(cur, target, 1 - Math.exp(-lambda * dt));

// Signed smallest difference a - b in degrees, in (-180, 180].
export function angleDiff(a, b) {
  let d = (a - b) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}
export const wrap360 = (a) => ((a % 360) + 360) % 360;

export function hashString(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const between = (rng, [lo, hi]) => lo + (hi - lo) * rng();
export const pick = (rng, arr) => arr[Math.floor(rng() * arr.length) % arr.length];

// Shuffle-bag: returns items in random order without repeats until all are used.
export function bag(rng, items) {
  let pool = [];
  return () => {
    if (!pool.length) pool = items.slice().sort(() => rng() - 0.5);
    return pool.pop();
  };
}

export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
// "{name} is here." with name "someone" gives "Someone is here."; mid-sentence it stays as typed.
// Korean says 이 after a closed syllable and 가 after an open one: written (이)가 in the texts.
const shut = (c) => (c >= '가' && c <= '힣' ? (c.charCodeAt(0) - 0xac00) % 28 > 0 : /[013678bcdfghjklmnpqrstvwxz]/i.test(c)), josa = (s) => (s.includes(')') ? s.replace(/(.)\((은|이|을)\)(는|가|를)/g, (_, c, a, b) => c + (shut(c) ? a : b)) : s);
export const fill = (s, vars) => josa(s.replace(/\{(\w+)\}/g, (_, k, at) => { const v = String(vars[k] ?? ''); return at === 0 || /[.!?]\s$/.test(s.slice(0, at)) ? cap(v) : v; }));

const CJK = /[　-鿿＀-￯]/;
// Word wrap that also breaks between Chinese and Japanese characters.
export function wrapText(ctx, text, maxWidth) {
  const tokens = [];
  let word = '';
  for (const ch of String(text)) {
    if (CJK.test(ch)) { if (word) tokens.push(word); tokens.push(ch); word = ''; }
    else if (ch === ' ') { if (word) tokens.push(word); tokens.push(' '); word = ''; }
    else word += ch;
  }
  if (word) tokens.push(word);
  const lines = [];
  let line = '';
  for (const t of tokens) {
    const next = line + t;
    if (ctx.measureText(next).width > maxWidth && line.trim()) {
      lines.push(line.trim());
      line = t === ' ' ? '' : t;
    } else line = next;
  }
  if (line.trim()) lines.push(line.trim());
  return lines.length ? lines : [''];
}

// The same, but the lines come out about equally long, and Chinese breaks after punctuation if it can.
export function balance(ctx, text, max) {
  const n = wrapText(ctx, text, max).length; if (n < 2) return [text];
  const parts = String(text).match(/[^，。！？；：、]+[，。！？；：、”’」』]*/g); if (CJK.test(text) && parts && parts.length > 1) { const all = ctx.measureText(text).width; let best = null; for (let i = 1; i < parts.length; i++) { const a = parts.slice(0, i).join(''), b = parts.slice(i).join(''), w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width); if (w <= max && (!best || w < best[0])) best = [w, a, b]; } if (best && best[0] < all * 0.82) return [best[1], best[2]]; }
  let lo = max * 0.4, hi = max; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (wrapText(ctx, text, m).length <= n) hi = m; else lo = m; } return wrapText(ctx, text, hi);
}

// Largest font size (px) at which `text` fits in maxWidth, down to minPx.
export function fitFont(ctx, text, font, maxPx, minPx, maxWidth) {
  let px = maxPx;
  while (px > minPx) {
    ctx.font = font.replace('{px}', px);
    if (ctx.measureText(text).width <= maxWidth) break;
    px -= 2;
  }
  ctx.font = font.replace('{px}', px);
  return px;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Cheap 1D value noise for flicker, sway and drift.
export function noise1(x) {
  const i = Math.floor(x), f = x - i;
  const h = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const u = f * f * (3 - 2 * f);
  return lerp(h(i), h(i + 1), u) * 2 - 1;
}

// Inside someone else's page (an embed or a gallery) downloads, message links and motion sensors
// are usually blocked, so the piece offers "copy" and "save the picture" instead.
export const FRAMED = (() => { try { return window.self !== window.top; } catch { return true; } })();
export const TOUCH = matchMedia('(pointer: coarse)').matches;

export const FONTS = {
  serif: '"Cormorant Garamond", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif',
  han: '"Noto Serif SC", "Songti SC", "STSong", "SimSun", "Noto Serif CJK SC", serif',
  brush: '"Ma Shan Zheng", "STXingkai", "STKaiti", KaiTi, "Kaiti SC", cursive',
  sans: 'system-ui, -apple-system, "Segoe UI", "PingFang SC", "Microsoft YaHei", Roboto, sans-serif',
};
