// The page around the painting: one card at the start, a small scroll to show where you are, a
// pause, and the last card. Ordinary elements and buttons, so it works without a mouse too.
import { RIVER } from './config.js';
import { END, HAN, LINES, UI, lang, say, setLang } from './text.js';
import { FONTS, FRAMED, TOUCH, clamp } from './util.js';
import { mid } from './land.js';

const $ = (s) => document.querySelector(s);
// If someone types this, the piece stops being a piece and gives a number to call.
const CRISIS = [
  /\b(suicid\w*|kill(ing)?\s+my\s*self|end(ing)?\s+(it\s+all|my\s+life)|self[-\s]?harm\w*|hurt(ing)?\s+my\s*self|want(ed)?\s+to\s+die|wanna\s+die|cut(ting)?\s+my\s*self|no\s+reason\s+to\s+live|better\s+off\s+dead)\b/i,
  /(自杀|自殺|自残|自殘|轻生|輕生|不想活|想死|结束生命|結束生命|割腕|伤害自己|傷害自己|活不下去)/,
];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const COLORS = { person: '#c5301f', dream: '#d49a26', small: '#4f9468', world: '#1b7b95', worry: '#2c2a2d', phone: '#7f9ab5' };

export function createUI(G) {
  const cards = ['landing', 'crisis', 'paused', 'end'], body = document.body, inputs = { name: $('#inName'), dream: $('#inDream'), worry: $('#inWorry') };
  const show = (id) => cards.forEach((c) => $('#' + c).classList.toggle('show', c === id));
  function words() {
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = say(UI[e.dataset.t]); }); document.querySelectorAll('[data-ph]').forEach((e) => { e.placeholder = say(UI[e.dataset.ph]); });
    $('#btnLang').textContent = lang.now === 'zh' ? 'English' : '中文'; $('#keys').textContent = say(TOUCH ? UI.keysTouch : UI.keys); document.title = say(UI.title); body.dataset.lang = lang.now; mute(G.sound.muted);
  }
  const fonts = () => { const all = JSON.stringify([UI, LINES, END]) + '见春夏秋冬', f = document.fonts; if (!f) return; const zh = lang.now === 'zh'; f.load(`40px "Ma Shan Zheng"`, '见春夏秋冬看不见的时候'); if (zh) f.load(`500 40px "Noto Serif SC"`, all); for (const s of ['600', 'italic 600', '500']) f.load(`${s} 40px "Cormorant Garamond"`, 'aA“”’'); };
  $('#btnLang').onclick = () => { setLang(lang.now === 'zh' ? 'en' : 'zh'); words(); fonts(); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#optCalm').checked = true;

  // ---- begin ----
  let how = null;
  function answers() {
    const raw = Object.fromEntries(Object.entries(inputs).map(([k, e]) => [k, e.value.trim().slice(0, 60)])), bad = (t) => CRISIS.some((re) => re.test(t)), flag = Object.values(raw).some(bad), def = { name: UI.whoDef, dream: UI.dreamDef, worry: UI.worryDef };
    G.typed = {}; for (const k of Object.keys(raw)) { const t = bad(raw[k]) ? '' : raw[k]; G.typed[k] = !!t; G.vars[k] = t || say(def[k]); } G.gone = $('#inGone').checked && G.typed.name; G.calm = $('#optCalm').checked; for (const e of Object.values(inputs)) e.value = ''; return flag;
  }
  function go(o) {
    how = o; const flag = answers(); G.sound.init(); if (flag) { show('crisis'); return; } start();
  }
  function start() {
    show(null); body.classList.remove('menu'); body.classList.add('playing'); document.activeElement?.blur?.();
    if (how.vr) { G.engine.enterXR('immersive-vr').then(() => G.journey.begin(how)).catch(() => { G.walk.lock(); G.journey.begin(how); }); return; }
    G.walk.lock(); G.journey.begin(how);
  }
  $('#btnBegin').onclick = () => go({}); $('#btnFree').onclick = () => go({ free: true }); $('#btnVR').onclick = () => go({ vr: true }); $('#btnCrisis').onclick = start;
  for (const e of Object.values(inputs)) e.addEventListener('keydown', (k) => { if (k.key === 'Enter' && !k.isComposing) go({}); });
  G.engine.supports('immersive-vr').then((v) => { $('#btnVR').hidden = !v; });

  // ---- sound, pause, leave ----
  function mute(m) { $('#btnSound').textContent = (m ? '○ ' : '● ') + say(UI.sound); $('#btnSound').setAttribute('aria-pressed', String(!m)); }
  $('#btnSound').onclick = () => { G.sound.setMuted(!G.sound.muted); mute(G.sound.muted); };
  const leave = () => location.reload(); $('#btnLeave').onclick = leave; $('#btnQuit').onclick = leave;
  function pause() { if (!body.classList.contains('playing') || G.journey.paused || !['walk', 'lake'].includes(G.journey.state) || G.engine.inXR()) return; G.journey.paused = true; G.sound.suspend(true); $('#count').textContent = say(LINES.found, { n: G.finds.count, m: G.finds.total }); show('paused'); body.classList.add('halt'); }
  $('#btnResume').onclick = () => { show(null); body.classList.remove('halt'); G.sound.suspend(false); G.journey.paused = false; G.walk.lock(); };
  $('#btnUnroll').onclick = () => { show(null); body.classList.remove('halt'); G.sound.suspend(false); G.journey.paused = false; G.journey.finish(); }; $('#btnPause').onclick = pause;
  G.walk.onLock((on) => { if (!on) pause(); }); addEventListener('keydown', (e) => { if (e.code === 'Escape' && !G.walk.locked) pause(); if (e.code === 'KeyM' && body.classList.contains('playing')) $('#btnSound').click(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (body.classList.contains('playing')) pause(); else G.sound.suspend(true); } else if (!G.journey.paused) G.sound.suspend(false); });
  G.engine.onSessionEnd(() => { if (['walk', 'lake'].includes(G.journey.state)) { G.walk.setPos(G.walk.me.x, G.walk.me.z, G.walk.me.y); G.walk.look(G.yaw, 0); pause(); G.journey.paused = true; show('paused'); body.classList.add('halt'); } });

  // ---- where you are: the scroll again, the size of a finger ----
  const hud = $('#hud'), x = hud.getContext('2d'); let hk = 0, hudOn = false, next = 0, pop = 0, W = 0, H = 0;
  const fit = () => { const k = Math.min(devicePixelRatio || 1, 2), r = hud.getBoundingClientRect(); W = r.width; H = r.height; hud.width = W * k; hud.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); }; addEventListener('resize', fit);
  function drawHud() {
    if (!W) fit(); const s0 = -6, s1 = 456, pad = H * 0.5, X = (s) => pad + clamp((s - s0) / (s1 - s0)) * (W - pad * 2), me = G.walk.me, night = G.age > 2.5, ink = night ? '#ecd9a4' : '#2c2a2d', halo = night ? 'rgba(14,20,44,0.8)' : 'rgba(249,243,230,0.85)', edge = G.free ? s0 : Math.max(s0, G.edge), y = (s) => H * 0.62 - mid(s) * H * 0.0055;
    x.clearRect(0, 0, W, H); x.lineCap = 'round'; const line = (a, b, w, c, al) => { x.beginPath(); for (let s = a; s <= b; s += 6) x.lineTo(X(s), y(s)); x.lineWidth = w; x.strokeStyle = c; x.globalAlpha = al; x.stroke(); x.globalAlpha = 1; };
    line(edge, s1, H * 0.2, halo, 0.75); line(edge, s1, 1.6, ink, 0.5); line(edge, Math.max(edge, me.s), 3, ink, 0.9);
    x.textAlign = 'center'; x.textBaseline = 'middle'; HAN.forEach((h, i) => { const a = i ? RIVER.gates[i - 1] : 0, b = i < 3 ? RIVER.gates[i] : RIVER.end, m = (a + b) / 2; if (m < edge) return; x.font = `${H * 0.36}px ${FONTS.brush}`; x.shadowColor = halo; x.shadowBlur = 6; x.fillStyle = ink; x.globalAlpha = me.s >= a - 6 && me.s < b ? 1 : 0.4; x.fillText(h, X(m), H * 0.24); x.shadowBlur = 0; x.globalAlpha = 1; });
    for (const f of G.finds.list) if (f.found && !f.quiet && f.s > edge) { x.fillStyle = '#c5301f'; x.fillRect(X(f.s) - 2.5, y(f.s) - 9, 5, 5); }
    const C = G.companion; if (C.state === 'with') { x.beginPath(); x.arc(X(C.s), y(C.s), H * 0.085, 0, 7); x.fillStyle = '#d6301f'; x.globalAlpha = G.gone ? 0.35 : 0.35 + 0.65 * C.vit; x.fill(); x.globalAlpha = 1; } if (G.dream.state === 'wait' || G.dream.state === 'fly') { const g = -G.dream.at.z; x.save(); x.translate(X(g), y(g) - H * 0.1); x.rotate(0.785); x.fillStyle = '#dd9f24'; x.fillRect(-3.4, -3.4, 6.8, 6.8); x.restore(); }
    x.beginPath(); x.arc(X(me.s), y(me.s), H * 0.115, 0, 7); x.fillStyle = halo; x.fill(); x.beginPath(); x.arc(X(me.s), y(me.s), H * 0.08, 0, 7); x.fillStyle = ink; x.fill();
    if (!G.free) { const e = X(edge); x.beginPath(); x.ellipse(e, H * 0.6, H * 0.09, H * 0.3, 0, 0, 7); x.fillStyle = night ? '#26325c' : '#e4d5b4'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = ink; x.stroke(); x.beginPath(); x.moveTo(e, H * 0.24); x.lineTo(e, H * 0.96); x.globalAlpha = 0.45; x.stroke(); x.globalAlpha = 1; }
    if (pop > 0) { x.globalAlpha = Math.min(1, pop); x.fillStyle = '#c5301f'; x.font = `600 ${H * 0.3}px ${FONTS.serif}`; x.textAlign = 'right'; x.fillText(`${G.finds.count} / ${G.finds.total}`, W - 2, H * 0.24); x.globalAlpha = 1; }
  }

  // ---- the last card ----
  const T = (k) => say(END[k], G.vars), btn = (text, fn, cls = 'ghost') => { const b = el('button', cls, text); b.type = 'button'; b.onclick = () => fn(b); return b; };
  function ending() {
    const S = G.journey.share, sum = Object.values(S).reduce((a, b) => a + b, 0) || 1, rows = Object.entries(S).map(([k, v]) => [k, Math.round((v / sum) * 100)]).filter(([k, v]) => v > 0 || k === 'person' || k === 'phone').sort((a, b) => b[1] - a[1]), max = Math.max(...rows.map((r) => r[1]), 1), box = $('#end'); box.textContent = '';
    const L = el('div', 'half'), R = el('div', 'half'); box.append(L, R); L.append(el('h2', '', T('head'))); const ol = el('ol', 'shares');
    for (const [k, v] of rows) { const li = el('li'), b = el('i'); b.style.width = `${Math.max(1.2, (v / max) * 100)}%`; b.style.background = COLORS[k]; const bar = el('span', 'bar'); bar.append(b); li.append(el('span', 'who', say(END.shares[k], G.vars)), bar, el('span', 'pct', `${v}%`)); ol.append(li); } L.append(ol); if (G.finds.count) L.append(el('p', 'fine', say(LINES.found, { n: G.finds.count, m: G.finds.total })));
    R.append(el('p', 'q', T('ask'))); const chips = el('div', 'chips'), act = el('div', 'act'); for (const k of ['person', 'dream', 'phone', 'worry', 'small']) chips.append(btn(say(END.choose[k === 'person' && G.gone ? 'personGone' : k], G.vars), (b) => { chips.querySelectorAll('button').forEach((o) => o.classList.toggle('on', o === b)); deed(act, k); G.finale.trim(); G.sound.select(); }, 'chip')); R.append(chips, act);
    const foot = el('div', 'actions'); foot.append(btn(say(END.save), save, 'primary'), btn(say(END.again), leave), btn(say(END.free), () => { sessionStorage.setItem('wylw-free', '1'); leave(); })); R.append(foot, el('p', 'fine', T('final')), el('p', 'fine', T('done'))); show('end'); body.classList.add('ended'); G.engine.setIdle(true);
  }
  function deed(box, k) {
    box.textContent = ''; const gone = k === 'person' && G.gone; box.append(el('p', '', say(gone ? END.act.personGone : END.act[k], G.vars)));
    if (k === 'person' && !gone) { const t = el('textarea'); t.value = say(END.act.personMsg, G.vars); t.setAttribute('aria-label', say(END.copy)); box.append(t, btn(say(END.copy), (b) => { navigator.clipboard?.writeText(t.value).then(() => { b.textContent = say(END.copied); }, () => { t.select(); document.execCommand?.('copy'); b.textContent = say(END.copied); }); })); }
  }
  function save(b) { const old = b.textContent; b.textContent = say(UI.loading); setTimeout(() => { G.finale.picture().toBlob((blob) => { b.textContent = old; const u = URL.createObjectURL(blob); if (FRAMED) { const w = open(u, '_blank'); if (w) return; } const a = el('a'); a.href = u; a.download = 'while-you-look-away.jpg'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }, 'image/jpeg', 0.93); }, 60); }
  $('#scene').addEventListener('click', () => { if (body.classList.contains('scroll') && !body.classList.contains('ended')) G.finale.skip(); });

  body.classList.toggle('touch', TOUCH); words(); fonts();
  return {
    show, words, ending, pause, found() { pop = 5; }, hud(on) { hudOn = on; hud.classList.toggle('on', on); }, playing(on) { this.hud(on && !G.engine.inXR()); },
    tick(dt) { pop = Math.max(0, pop - dt); if (hudOn && (next -= dt) < 0) { next = 0.05; drawHud(); } $('#reticle').classList.toggle('hot', !!(G.finds.looking || G.companion.looked || G.dream.looked)); },
    ready() { if (sessionStorage.getItem('wylw-free')) { sessionStorage.removeItem('wylw-free'); $('#btnFree').focus(); } body.classList.add('live'); },
  };
}
