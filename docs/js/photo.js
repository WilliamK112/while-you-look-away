// The photograph, painted in code: someone by the sea with the sun behind them, turning back to
// wave. It could be anyone, so it can be whoever you typed. When they are gone the same beach is
// still there, with nobody on it.
import { mulberry32, clamp, lerp } from './util.js';

const HORIZON = 0.47, SHORE = 0.655;
const SUN = [0.67, 0.395];
const FEET = [0.41, 0.875], TALL = 0.5;      // where they stand and how tall, as a share of the picture

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

function beach(w, h) {
  const c = canvas(w, h), x = c.getContext('2d'), rng = mulberry32(20);
  const sx = SUN[0] * w, sy = SUN[1] * h, hz = HORIZON * h, sh = SHORE * h;
  const V = (y0, y1, stops) => { const g = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([t, col]) => g.addColorStop(t, col)); return g; };
  const R = (cx, cy, r, stops) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, r); stops.forEach(([t, col]) => g.addColorStop(t, col)); return g; };

  // Sky, long thin clouds lit from below, and the sun just above the water.
  x.fillStyle = V(0, hz, [[0, '#7d8ca6'], [0.34, '#c3a3a2'], [0.68, '#f0b48e'], [1, '#ffdca6']]); x.fillRect(0, 0, w, hz + 2);
  for (let i = 0; i < 34; i++) {
    const cy = hz * (0.08 + 0.8 * rng()), cx = w * rng(), len = w * (0.14 + 0.34 * rng()), th = h * (0.0035 + 0.011 * rng());
    const near = 1 - Math.min(1, Math.hypot(cx - sx, cy - sy) / (w * 0.8));
    x.save(); x.translate(cx, cy); x.scale(len, th);
    x.fillStyle = R(0, 0, 1, [[0, `rgba(${255},${Math.round(lerp(176, 226, near))},${Math.round(lerp(168, 176, near))},${0.16 + 0.3 * near})`], [1, 'rgba(255,190,160,0)']]);
    x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore();
  }
  x.fillStyle = R(sx, sy, w * 0.75, [[0, 'rgba(255,246,214,0.95)'], [0.09, 'rgba(255,232,180,0.75)'], [0.32, 'rgba(255,200,140,0.32)'], [1, 'rgba(255,180,130,0)']]);
  x.fillRect(0, 0, w, hz + 2);
  x.fillStyle = '#fffaf0'; x.beginPath(); x.arc(sx, sy, w * 0.047, 0, Math.PI * 2); x.fill();

  // Sea, with the sun's path broken up by the waves.
  x.fillStyle = V(hz, sh, [[0, '#d99f85'], [0.18, '#a87a7c'], [1, '#6d566c']]); x.fillRect(0, hz, w, sh - hz + 2);
  for (let i = 0; i < 620; i++) {
    const t = rng() ** 1.5, y = hz + 1 + (sh - hz) * t, spread = w * (0.03 + 0.15 * t), off = (rng() + rng() + rng() - 1.5) * spread;
    const len = w * (0.006 + 0.05 * t) * (0.5 + rng()), a = clamp(1 - Math.abs(off) / (spread * 1.5)) * (0.4 + 0.5 * rng());
    x.fillStyle = `rgba(255,${Math.round(214 + 30 * rng())},${Math.round(150 + 50 * rng())},${a})`;
    x.fillRect(sx + off - len / 2, y, len, 0.8 + 2 * t);
  }
  for (let i = 0; i < 240; i++) {
    const t = rng(), y = hz + (sh - hz) * t;
    x.fillStyle = rng() < 0.5 ? `rgba(60,42,66,${0.1 * rng()})` : `rgba(255,206,178,${0.12 * rng()})`;
    x.fillRect(w * rng(), y, w * (0.02 + 0.1 * t), 0.7 + 1.2 * t);
  }

  // Wet sand mirrors the sky; a thin line of foam; dry sand toward you.
  x.fillStyle = V(sh, h, [[0, '#b48479'], [0.2, '#8d6667'], [0.6, '#664b55'], [1, '#463443']]); x.fillRect(0, sh, w, h - sh);
  x.fillStyle = R(sx, sh, w * 0.5, [[0, 'rgba(255,214,160,0.6)'], [0.4, 'rgba(255,190,140,0.22)'], [1, 'rgba(255,180,130,0)']]);
  x.save(); x.beginPath(); x.rect(0, sh, w, h - sh); x.clip(); x.fillRect(0, sh, w, h * 0.22); x.restore();
  for (const [dy, a, lw] of [[0, 0.75, 3.2], [0.016, 0.34, 2], [0.034, 0.2, 1.4]]) {
    x.strokeStyle = `rgba(255,240,224,${a})`; x.lineWidth = lw; x.beginPath();
    for (let i = 0; i <= 40; i++) { const u = i / 40; x.lineTo(u * w, sh + dy * h + Math.sin(u * 9 + dy * 160) * h * 0.006 + Math.sin(u * 23 + dy * 90) * h * 0.0025); }
    x.stroke();
  }
  for (let i = 0; i < 900; i++) {
    const t = rng(); x.fillStyle = rng() < 0.6 ? `rgba(40,26,38,${0.16 * rng()})` : `rgba(255,220,190,${0.1 * rng()})`;
    x.fillRect(w * rng(), sh + (h - sh) * (0.12 + 0.88 * t), 1 + 1.6 * t, 1);
  }
  // Footprints lead away from you, out to where they stand.
  for (let i = 0; i < 11; i++) {
    const t = i / 10, px = lerp(0.74, FEET[0] + 0.035, 1 - (1 - t) ** 1.7) * w, py = lerp(1.0, FEET[1] + 0.006, t) * h, k = lerp(1, 0.5, t);
    x.save(); x.translate(px + (i % 2 ? 1 : -1) * w * 0.011 * k, py); x.rotate(-0.55);
    x.fillStyle = 'rgba(36,22,34,0.5)'; x.beginPath(); x.ellipse(0, 0, w * 0.0085 * k, h * 0.011 * k, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = 'rgba(255,206,170,0.2)'; x.beginPath(); x.ellipse(w * 0.004 * k, -h * 0.002, w * 0.004 * k, h * 0.008 * k, 0, 0, Math.PI * 2); x.fill();
    x.restore();
  }
  return c;
}

// The figure, 1 unit tall, feet at the origin, y up: long coat blown by the wind, one arm raised.
function figure(x) {
  const path = (pts) => { x.beginPath(); pts.forEach((p, i) => (i === 0 ? x.moveTo(p[0], p[1]) : p.length === 2 ? x.lineTo(p[0], p[1]) : x.bezierCurveTo(...p))); x.closePath(); x.fill(); };
  // legs
  path([[-0.055, 0.42], [-0.062, 0.2, -0.066, 0.1, -0.066, 0.02], [-0.094, 0.0], [-0.03, 0.0], [-0.024, 0.14, -0.012, 0.3, 0.002, 0.42]]);
  path([[0.004, 0.42], [0.022, 0.26, 0.03, 0.12, 0.034, 0.02], [0.03, 0.0], [0.092, 0.0], [0.07, 0.02], [0.074, 0.16, 0.076, 0.3, 0.072, 0.42]]);
  // coat, its hem lifting to the left
  path([[-0.03, 0.85], [-0.07, 0.845, -0.1, 0.83, -0.106, 0.79], [-0.108, 0.68, -0.088, 0.6, -0.098, 0.52], [-0.112, 0.44, -0.146, 0.39, -0.182, 0.352],
    [-0.12, 0.338, -0.04, 0.326, 0.0, 0.33], [0.05, 0.326, 0.088, 0.334, 0.112, 0.346], [0.104, 0.46, 0.082, 0.56, 0.09, 0.66], [0.098, 0.72, 0.106, 0.76, 0.104, 0.8],
    [0.098, 0.835, 0.066, 0.85, 0.03, 0.852]]);
  // left arm, hanging
  path([[-0.084, 0.828], [-0.124, 0.8, -0.136, 0.7, -0.146, 0.6], [-0.15, 0.54, -0.142, 0.49, -0.136, 0.452], [-0.132, 0.436, -0.11, 0.436, -0.108, 0.456], [-0.106, 0.52, -0.092, 0.62, -0.076, 0.72]]);
  // right arm, raised to wave
  path([[0.062, 0.838], [0.1, 0.85, 0.142, 0.856, 0.166, 0.884], [0.18, 0.93, 0.182, 0.97, 0.186, 1.008], [0.17, 1.034, 0.176, 1.066, 0.196, 1.072], [0.218, 1.07, 0.228, 1.036, 0.212, 1.006],
    [0.216, 0.95, 0.216, 0.9, 0.2, 0.856], [0.172, 0.808, 0.126, 0.782, 0.084, 0.766]]);
  // neck and scarf, its end in the wind
  path([[-0.03, 0.9], [-0.034, 0.872, -0.044, 0.858, -0.052, 0.846], [0.05, 0.846], [0.042, 0.86, 0.034, 0.875, 0.03, 0.9]]);
  path([[-0.036, 0.862], [-0.1, 0.872, -0.14, 0.846, -0.196, 0.862], [-0.186, 0.842, -0.19, 0.832, -0.2, 0.822], [-0.14, 0.814, -0.092, 0.838, -0.03, 0.83]]);
  // head, hair lifted a little by the same wind
  path([[0.046, 0.932], [0.048, 0.976, 0.028, 1.002, -0.006, 1.0], [-0.044, 0.998, -0.066, 0.97, -0.07, 0.938], [-0.074, 0.922, -0.08, 0.912, -0.088, 0.9],
    [-0.066, 0.902, -0.052, 0.892, -0.04, 0.884], [-0.02, 0.868, 0.022, 0.87, 0.034, 0.892], [0.042, 0.904, 0.046, 0.918, 0.046, 0.932]]);
}

function person(w, h) {
  const c = canvas(w, h), x = c.getContext('2d'), fx = FEET[0] * w, fy = FEET[1] * h, H = TALL * h;
  const at = (dx, dy, sy = -1, shear = 0, k = 1) => x.setTransform(H * k, 0, shear * H, sy * H, fx + dx, fy + dy);
  // Long shadow toward you, away from the sun.
  const g = x.createLinearGradient(0, fy, 0, h * 1.02); g.addColorStop(0, 'rgba(38,22,36,0.62)'); g.addColorStop(1, 'rgba(38,22,36,0.1)');
  x.fillStyle = g; at(0, -2, 0.62, -0.62, 1.04); figure(x);
  // A rim of sun on the side that faces it, then the figure itself, not quite black.
  x.fillStyle = '#ffd9a0'; at(w * 0.0052, -h * 0.0022); figure(x);
  x.fillStyle = '#f09a6a'; at(w * 0.0026, -h * 0.0008); figure(x);
  x.setTransform(1, 0, 0, 1, 0, 0);
  const b = x.createLinearGradient(0, fy - H, 0, fy); b.addColorStop(0, '#4b2f3d'); b.addColorStop(0.5, '#3c2636'); b.addColorStop(1, '#2c1c2b');
  x.fillStyle = b; at(0, 0); figure(x);
  x.setTransform(1, 0, 0, 1, 0, 0);
  return c;
}

let parts = null;
function layers(w, h) {
  if (!parts || parts.w !== w || parts.h !== h) parts = { w, h, beach: beach(w, h), person: person(w, h) };
  return parts;
}

// mode: clear | blur (hard to make out) | blank (nobody there) | ghost (a pale trace of them)
export function paintPhoto(ctx, x, y, w, h, mode, sepia) {
  const L = layers(w, h), tmp = canvas(w, h), t = tmp.getContext('2d');
  t.drawImage(L.beach, 0, 0);
  if (mode !== 'blank') { t.globalAlpha = mode === 'ghost' ? 0.2 : 1; t.drawImage(L.person, 0, 0); t.globalAlpha = 1; }
  // Old film: lifted blacks, a warm leak in one corner, darker edges.
  t.globalCompositeOperation = 'screen'; t.fillStyle = 'rgba(64,40,48,0.42)'; t.fillRect(0, 0, w, h);
  const leak = t.createRadialGradient(w * 0.02, h * 0.04, 0, w * 0.02, h * 0.04, w * 0.6);
  leak.addColorStop(0, 'rgba(255,170,110,0.34)'); leak.addColorStop(1, 'rgba(255,150,100,0)');
  t.fillStyle = leak; t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'multiply';
  const edge = t.createRadialGradient(w / 2, h * 0.46, w * 0.36, w / 2, h / 2, w * 0.86);
  edge.addColorStop(0, '#ffffff'); edge.addColorStop(1, '#a98f92'); t.fillStyle = edge; t.fillRect(0, 0, w, h);
  t.globalCompositeOperation = 'source-over';
  if (sepia || mode === 'blank' || mode === 'ghost') {
    t.globalCompositeOperation = 'color'; t.fillStyle = mode === 'ghost' ? '#93a0b8' : '#b09a7c'; t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = 'source-over';
  }
  if (mode === 'blank' || mode === 'ghost') { t.fillStyle = mode === 'ghost' ? 'rgba(217,221,232,0.5)' : 'rgba(228,221,210,0.5)'; t.fillRect(0, 0, w, h); }
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  if (mode === 'blur') {               // out of focus by shrinking and stretching: works in every browser
    const a = canvas(Math.round(w / 8), Math.round(h / 8)), ax = a.getContext('2d'), b = canvas(Math.round(w / 22), Math.round(h / 22)), bx = b.getContext('2d');
    ax.imageSmoothingQuality = bx.imageSmoothingQuality = 'high';
    ax.drawImage(tmp, 0, 0, a.width, a.height); bx.drawImage(a, 0, 0, b.width, b.height);
    ax.drawImage(b, 0, 0, a.width, a.height);
    ctx.drawImage(a, x, y, w, h);
  } else ctx.drawImage(tmp, x, y);
  ctx.restore();
}
