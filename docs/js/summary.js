// What the ending says: shares of attention, the numbers, two reflections,
// the spiral, and the shareable map image (no names, dreams or worries on it).
import { ACTS, COLORS, LABELS, REFLECTIONS } from './config.js';
import { cap, fill, roundRect, angleDiff, FONTS } from './util.js';

export function shares(G) {
  const t = G.stats.time, total = G.stats.total || 1;
  return Object.keys(t).filter((k) => t[k] > 0.05).map((k) => ({ key: k, frac: t[k] / total })).sort((a, b) => b.frac - a.frac);
}

export function reflections(G, n) {
  const S = G.stats, a = G.answers;
  const seams = Object.values(S.seams).reduce((x, y) => x + y, 0);
  const phone = (S.time.phone || 0) / (S.total || 1);
  const ok = {
    personLost: !a.memorial && (S.lost.person || 0) > 0,
    phone: phone >= 0.25,
    worryStare: S.worryStare > 10 || S.worryMax > 1.6,
    seedTrust: S.seedCurled && S.tree === 'sapling',
    dreamDone: S.dreamsDone > 0,
    answered: S.calls > 0 && S.answered / S.calls >= 0.8,
    worryAvoid: S.worryAvoid > 30,
    dreamLost: (S.lost.dream || 0) > 0,
    bigTree: S.tree === 'big',
    seams: seams >= 3,
    sky: S.rest > 5,
    whole: Object.keys(S.lost).length === 0 && seams === 0,
    fallback: true,
  };
  return REFLECTIONS.filter((r) => ok[r.id]).slice(0, n).map((r) => fill(r.text, a));
}

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);

function callsLine({ calls, answered }, { name, memorial }) {
  const who = cap(name), here = memorial ? 'You stayed with it' : 'You were there';
  if (!calls) return memorial ? `No memory of ${name} came up this time.` : `${who} never got to reach you.`;
  const how = !answered ? (memorial ? 'You kept moving.' : 'You were looking elsewhere.')
    : answered < calls ? `${here} ${times(answered)}.` : calls === 1 ? `${here}.` : `${here} every time.`;
  return `${who} ${memorial ? 'came to mind' : 'reached for you'} ${times(calls)}. ${how}`;
}

export function numbers(G, quick) {
  const S = G.stats, out = [callsLine(S, G.answers)];
  if (quick) return out;
  const seamParts = Object.entries(S.seams).filter(([, n]) => n > 0).map(([k, n]) => `${LABELS[k].toLowerCase()} ${n}`);
  out.push(seamParts.length ? `Gold seams: ${seamParts.join(', ')}.` : 'No gold seams.');
  out.push(S.dreamsDone > 0 ? `Your dream came true${S.dreamsDone > 1 ? ` ${times(S.dreamsDone)}` : ''}.` : (S.lost.dream ? 'Your dream was folded away.' : 'Your dream is still waiting.'));
  if (S.tree) out.push({ big: 'What you grew became a flowering tree.', small: 'What you grew became a small tree.', sapling: 'What you grew is still a thin sapling.' }[S.tree] + (G.world.objs.seed.lost ? ' Then it dried out.' : ''));
  out.push(S.cards ? `You scrolled past ${S.cards} post${S.cards === 1 ? '' : 's'}.` : 'You never once scrolled.');
  return out;
}

// Final positions in the model, so every look at a thing lands on that thing's direction.
export function finalAngles(G) {
  const m = {};
  for (const o of G.world.list) if (o.present) m[o.key] = o.angle;
  if (m.candle !== undefined) m.candle = 0;
  return m;
}

// The spiral. Distance from the centre is time; direction is what you were looking at. While you
// look at something the pen sways back and forth in its direction, so time spent on it builds up
// into a band of its colour, like growth on one side of a tree. Turning away draws a thin line.
// Returns short segments [x0, z0, x1, z1, key, held]; held = looking at something.
const SWAY = 13;
export function spiral(G, { r0 = 0.03, r1 = 1, maxPts = 2600 } = {}) {
  const log = G.log, ang = finalAngles(G), segs = [];
  if (log.length < 2) return segs;
  const step = Math.max(1, Math.floor(log.length / maxPts));
  let a0 = null, f0 = 0, key0 = null, phase = 0, x0 = 0, z0 = 0;
  for (let i = 0; i < log.length; i += step) {
    const s = log[i], f = i / (log.length - 1), held = ang[s.focus] !== undefined;
    phase = held && s.focus === key0 ? phase + 0.85 : 0;
    const a = held ? ang[s.focus] + SWAY * Math.sin(phase) : s.yaw;
    const same = held && s.focus === key0, d = a0 === null ? 0 : angleDiff(a, a0), n = a0 === null ? 1 : 1 + Math.floor(Math.abs(d) / 6);
    for (let j = 1; j <= n; j++) {
      const u = j / n, t = ((a0 ?? a) + d * u) * (Math.PI / 180), r = r0 + (r1 - r0) * (f0 + (f - f0) * u);
      const x = Math.sin(t) * r, z = -Math.cos(t) * r;
      if (a0 !== null) segs.push([x0, z0, x, z, same ? s.focus : 'elsewhere', same]);
      x0 = x; z0 = z;
    }
    a0 = a; f0 = f; key0 = s.focus;
  }
  return segs;
}

// Where each age began, as a share of the whole life: [{ f, age }].
export function ageMarks(G) {
  const out = [], n = G.log.length - 1;
  G.log.forEach((s, i) => { const age = ACTS[s.act]?.age; if (age && (!i || G.log[i - 1].act !== s.act)) out.push({ f: i / n, age }); });
  return out;
}

// The shareable picture: spiral, legend, title. Nothing the player typed.
export function mapCanvas(G) {
  const W = 1400, H = 1600, c = document.createElement('canvas'), ctx = c.getContext('2d');
  c.width = W; c.height = H;
  const g = ctx.createRadialGradient(W / 2, H * 0.45, 50, W / 2, H * 0.45, W * 0.8);
  g.addColorStop(0, '#1a1c34'); g.addColorStop(1, '#0b0c18');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#f5eee2'; ctx.textAlign = 'center';
  ctx.font = `64px ${FONTS.serif}`; ctx.fillText('While You Look Away', W / 2, 120);
  ctx.font = `italic 30px ${FONTS.serif}`; ctx.fillStyle = 'rgba(245,238,226,0.7)';
  ctx.fillText('Where my attention went', W / 2, 172);
  const cx = W / 2, cy = 720, R = 500, r0 = 0.04;
  // A faint ring for each age, like the rings on the floor; the ages sit where nothing was.
  ctx.lineWidth = 2; ctx.font = `26px ${FONTS.serif}`; ctx.textBaseline = 'middle';
  const rings = ageMarks(G).map((m) => ({ r: (r0 + (1 - r0) * m.f) * R, age: m.age })).filter((m) => m.r > R * 0.1);
  for (const m of [...rings, { r: R * 1.03 }]) {
    ctx.strokeStyle = 'rgba(216,199,168,0.2)'; ctx.beginPath(); ctx.arc(cx, cy, m.r, 0, Math.PI * 2); ctx.stroke();
    if (m.age) { const t = (240 * Math.PI) / 180; ctx.fillStyle = 'rgba(216,199,168,0.75)'; ctx.fillText(m.age, cx + Math.sin(t) * (m.r + 24), cy - Math.cos(t) * (m.r + 24)); }
  }
  const at = finalAngles(G);
  for (const k of Object.keys(at)) {
    const t = ((at[k] + (k === 'candle' ? 3 : 0)) * Math.PI) / 180;
    ctx.fillStyle = COLORS[k]; ctx.beginPath(); ctx.arc(cx + Math.sin(t) * R * 1.03, cy - Math.cos(t) * R * 1.03, 9, 0, Math.PI * 2); ctx.fill();
  }
  // One stroke per unbroken stretch: thin where the eye was travelling, wide where it stayed.
  const segs = spiral(G, { r0, r1: 1, maxPts: 5000 });
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const held of [false, true]) {
    for (let i = 0; i < segs.length; i++) {
      if (segs[i][5] !== held) continue;
      const key = segs[i][4];
      ctx.beginPath(); ctx.moveTo(cx + segs[i][0] * R, cy + segs[i][1] * R);
      for (; i < segs.length && segs[i][5] === held && segs[i][4] === key; i++) ctx.lineTo(cx + segs[i][2] * R, cy + segs[i][3] * R);
      i--;
      ctx.strokeStyle = held ? COLORS[key] : 'rgba(160,166,180,0.42)'; ctx.lineWidth = held ? 6 : 1.8;
      ctx.shadowColor = held ? COLORS[key] : 'transparent'; ctx.shadowBlur = held ? 14 : 0;
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0; ctx.textBaseline = 'alphabetic';
  const sh = shares(G).filter((s) => Math.round(s.frac * 100) >= 1);
  let x = 140, y = 1372;
  ctx.textAlign = 'left'; ctx.font = `30px ${FONTS.sans}`;
  sh.forEach((s, i) => {
    if (i === 4) { x = 140; y += 70; }
    ctx.fillStyle = COLORS[s.key] || COLORS.elsewhere; roundRect(ctx, x, y - 22, 30, 30, 8); ctx.fill();
    ctx.fillStyle = '#efe7da'; ctx.fillText(`${LABELS[s.key]} ${Math.round(s.frac * 100)}%`, x + 44, y);
    x += 290;
  });
  ctx.fillStyle = 'rgba(239,231,218,0.5)'; ctx.font = `24px ${FONTS.sans}`; ctx.textAlign = 'center';
  ctx.fillText('Center: the beginning.  Edge: the end.  Direction: what I was looking at.', W / 2, H - 60);
  return c;
}

export function saveMap(href) {
  const a = document.createElement('a');
  a.download = 'while-you-look-away-map.png';
  a.href = href;
  document.body.appendChild(a); a.click(); a.remove();
}

