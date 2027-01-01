// The page around the painting: one card at the start, a small scroll to show where you are, a
// pause, and the last card. Ordinary elements and buttons, so it works without a mouse too.
import { RIVER } from './config.js';
import { END, FINDS, HAN, LANGS, LINES, NAMES, POEM, TALK, TITLES, UI, VERSE, WORDS, lang, say, setLang, wanted } from './text.js';
import { FONTS, FRAMED, TOUCH, clamp } from './util.js';
import { mid } from './land.js';
import { icon } from './icons.js';
import { createWall, seal } from './wall.js';
import { createEnding } from './ending.js';
import { chop, wetChop, animateWetChop, createInscription, hand, letterPaper, upright } from './inscribe.js';

const $ = (s) => document.querySelector(s);
// If someone types this, the piece stops being a piece and gives a number to call.
const CRISIS = [
  /\b(suicid\w*|kill(ing)?\s+my\s*self|end(ing)?\s+(it\s+all|my\s+life)|self[-\s]?harm\w*|hurt(ing)?\s+my\s*self|want(ed)?\s+to\s+die|wanna\s+die|cut(ting)?\s+my\s*self|no\s+reason\s+to\s+live|better\s+off\s+dead)\b/i,
  /(自杀|自殺|自残|自殘|轻生|輕生|不想活|想死|结束生命|結束生命|割腕|伤害自己|傷害自己|活不下去)/,
  /\b(suic[ií]d\w*|matarme|quitarme la vida|no quiero (seguir )?vivi\w*|quiero morir\w*|autolesi\w*|hacerme daño|me tuer|en finir avec la vie|(envie|veux) (de )?mourir|automutil\w*|me faire du mal|me matar|tirar (a )?minha vida|não quero (mais )?viver|quero morrer|me machucar|suizid\w*|selbstmord\w*|umbringen|will nicht mehr leben|will sterben|selbstverletz\w*|ritzen)/i,
  /(死にたい|死のう|消えたい|自傷|リストカット|生きていたくない|자살|죽고\s?싶|자해|살기\s?싫|목숨을\s?끊|انتحار|أنتحر|انتحر|أقتل نفسي|اقتل نفسي|أريد أن أموت|اريد ان اموت|إيذاء نفسي|أؤذي نفسي|आत्महत्या|खुदकुशी|ख़ुदकुशी|मरना चाह|जान दे|जीना नहीं चाह|खुद को नुकसान|ख़ुद को नुक़सान)/,
];
// The number to call depends on where you read. All of them answer for free.
const CALL = { zh: '12356', es: '024', fr: '3114', pt: '188', de: '0800 1110111', ja: '0120-279-338', ko: '109', hi: '14416' };
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

export function createUI(G) {
  const cards = ['landing', 'crisis', 'paused', 'end'], body = document.body, inputs = { name: $('#inName'), dream: $('#inDream'), worry: $('#inWorry') };
  G.wall = createWall(G); const show = (id) => cards.forEach((c) => $('#' + c).classList.toggle('show', c === id));
  const ink = (G.ink = createInscription()), root = document.documentElement; root.style.setProperty('--fleck', letterPaper());
  const stamps = () => document.querySelectorAll('canvas[data-seal]').forEach((c) => (c.closest('#btnBegin') ? wetChop : chop)(c, c.dataset.seal, 'open' in c.dataset, c.closest('#btnBegin') ? 2 : 1)); stamps(); document.fonts?.load('90px "Ma Shan Zheng"', '入画漫游').then(stamps).catch(() => 0);
  let tall = false;                                // upright verses on a painting carry no stops
  addEventListener('resize', () => { if (tall !== upright() && $('#landing').classList.contains('show')) words(); });
  function words() {
    document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = say(UI[e.dataset.t]); }); tall = upright(); if (tall) $('#landing').querySelectorAll('.eyebrow, .sub, .ln span[data-t], .chop small').forEach((e) => { e.textContent = e.textContent.replace(/[。？；]/g, '').replace(/[，、]/g, '\u2002'); }); document.querySelectorAll('[data-i]').forEach((e) => { e.innerHTML = icon(e.dataset.i); }); document.querySelectorAll('[data-ph]').forEach((e) => { e.placeholder = say(UI[e.dataset.ph]); });
    $('#selLang').value = lang.now; $('#lines').innerHTML = [...new Set([CALL[lang.now], '988'])].filter(Boolean).map((n) => `<a href="tel:${n.replace(/\D/g, '')}" dir="ltr">${n}</a> · `).join('') + '<a href="https://findahelpline.com" target="_blank" rel="noopener">findahelpline.com</a>'; $('#keys').textContent = say(vr && worn ? UI.keysXR : TOUCH ? UI.keysTouch : UI.keys); document.title = say(UI.title); body.dataset.lang = lang.now; root.style.setProperty('--hand', `"${lang.now === 'ko' ? 'Noto Serif KR' : hand(lang.now)[1]}"`); if ($('#landing').classList.contains('show')) ink.write(); mute(G.sound.muted);
  }
  // Each script brings its own letters, and only when it is wanted.
  const SCRIPT = { zh: ['Noto Serif SC', 'noto-serif-sc', [400, 500]], ja: ['Noto Serif JP', 'noto-serif-jp', [400, 600]], ko: ['Noto Serif KR', 'noto-serif-kr', [400, 600]], ar: ['Amiri', 'amiri', [400, 700]], hi: ['Noto Serif Devanagari', 'noto-serif-devanagari', [400, 600]] }, got = new Set(['zh']);
  function fonts() {
    const f = document.fonts, l = lang.now, S = SCRIPT[l]; if (S && !got.has(l)) { got.add(l); for (const w of S[2]) { const k = document.createElement('link'); k.rel = 'stylesheet'; k.href = `https://cdn.jsdelivr.net/npm/@fontsource/${S[1]}@6.0.0/${w}.css`; k.onload = fonts; document.head.append(k); } } if (!f) return;
    f.load(`40px "Ma Shan Zheng"`, '见春夏秋冬看不见的时候愿0123456789' + POEM.map((p) => p.line).join('') + (l === 'zh' ? [UI.title, UI.wall, END.head, END.ask, ...Object.values(END.choose)].map((q) => q.zh).join('') : '')); for (const s of ['600', 'italic 600', '500']) f.load(`${s} 40px "Cormorant Garamond"`, 'aAéß“”’'); if (!S) return;
    const all = JSON.stringify([UI, LINES, END, ...TITLES, FINDS, NAMES, TALK, ...VERSE].map(function pick(x) { return typeof x === 'string' ? '' : x[l] ?? (x.en ? x.en : Object.values(x).map(pick).join('')); })); for (const w of S[2]) f.load(`${w} 40px "${S[0]}"`, all);
  }
  for (const [k, [name]] of Object.entries(LANGS)) { const o = el('option', '', name); o.value = k; o.lang = k; $('#selLang').append(o); }
  const speak = (l, keep) => setLang(l, keep).catch(() => setLang('en', false)).then(() => { words(); fonts(); }); $('#selLang').onchange = (e) => speak(e.target.value, true);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#optCalm').checked = true;

  // ---- begin ----
  let how = null;
  function answers() {
    const raw = Object.fromEntries(Object.entries(inputs).map(([k, e]) => [k, e.value.trim().slice(0, 60)])), bad = (t) => CRISIS.some((re) => re.test(t)), flag = Object.values(raw).some(bad), def = { name: UI.whoDef, dream: UI.dreamDef, worry: UI.worryDef };
    G.typed = {}; for (const k of Object.keys(raw)) { const t = bad(raw[k]) ? '' : raw[k]; G.typed[k] = !!t; G.vars[k] = t ? (k === 'name' ? t : t[0].toUpperCase() + t.slice(1)) : say(def[k]); } G.gone = $('#inGone').checked && G.typed.name; G.calm = $('#optCalm').checked; for (const e of Object.values(inputs)) e.value = ''; return flag;
  }
  // In a headset's own browser the one seal leads straight into the headset. (Safari knows immersive-vr only on a headset; Chrome says so itself.)
  let vr = false, worn = /OculusBrowser|Quest|Pico|Wolvic|VIVE/i.test(navigator.userAgent) || /Apple/.test(navigator.vendor); const shape = navigator.userAgentData?.getHighEntropyValues?.(['formFactors']).then((v) => { if (v.formFactors?.includes('XR')) worn = true; }).catch(() => 0);
  function go(o) {
    how = o.free === undefined ? { ...o, free: roaming, vr: vr && worn } : o; G.overture.cut(); const flag = (G.gentle = answers()); G.sound.init(); if (flag) { show('crisis'); return; } start();
  }
  function start() {
    ink.leave(); show(null); body.classList.remove('menu'); body.classList.add('playing'); document.activeElement?.blur?.();
    if (how.vr) { G.engine.enterXR('immersive-vr').then(() => G.journey.begin(how)).catch(() => { G.walk.lock(); G.journey.begin(how); }); return; }
    G.walk.lock(); G.journey.begin(how);
  }
  const begin = $('#btnBegin'); const wetBegin = () => animateWetChop(begin.querySelector('canvas')); begin.addEventListener('pointerenter', wetBegin); begin.addEventListener('focus', wetBegin); begin.onclick = () => go({}); $('#btnCrisis').onclick = start;
  // From the last page straight to a walk without a clock: then the seal says so.
  let roaming = !!sessionStorage.getItem('wylw-free'); sessionStorage.removeItem('wylw-free'); if (roaming) { const b = $('#btnBegin'), s = b.querySelector('canvas'); s.dataset.seal = '漫游'; b.querySelector('b').dataset.t = 'free'; b.querySelector('small').dataset.t = 'nolimit'; stamps(); }
  for (const e of Object.values(inputs)) e.addEventListener('keydown', (k) => { if (k.key === 'Enter' && !k.isComposing) go({}); });
  Promise.all([G.engine.supports('immersive-vr'), shape]).then(([v]) => { vr = v; $('#btnVR').hidden = $('#offVR').hidden = !v; if (v && worn) words(); });
  // ---- on the way: to go without a clock, or to put the headset on ----
  let slip = 0; const offer = (on) => { clearTimeout(slip); $('#offer').classList.toggle('on', !!on && !G.engine.inXR() && G.journey.state === 'walk'); if (on) slip = setTimeout(() => offer(false), typeof on === 'number' ? on : 22000); };
  const label = () => { for (const q of ['#btnFree b', '#offFree b']) { $(q).dataset.t = G.free ? 'timed' : 'free'; $(q).textContent = say(G.free ? UI.timed : UI.free); } $('#offFree small').hidden = G.free; };
  function roam() { if (!G.journey.roam(!G.free)) return; label(); offer(5200); }
  function headset() { if (!vr || G.engine.inXR() || !['walk', 'lake'].includes(G.journey.state)) return; const on = () => { show(null); body.classList.remove('halt'); G.sound.suspend(false); G.journey.paused = false; }; G.engine.enterXR('immersive-vr').then(() => { on(); offer(false); G.walk.unlock(); G.ui.hud(false); }).catch(() => {}); }
  $('#offFree').onclick = roam; $('#offVR').onclick = headset; $('#btnVR').onclick = headset; $('#btnFree').onclick = () => { $('#btnResume').click(); roam(); };
  addEventListener('keydown', (e) => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || !body.classList.contains('playing') || G.journey.paused || G.journey.state !== 'walk') return; if (e.code === 'KeyF') roam(); if (e.code === 'KeyV') headset(); });

  // ---- sound, pause, leave ----
  function mute(m) { $('#btnSound').textContent = (m ? '○ ' : '● ') + say(UI.sound); $('#btnSound').setAttribute('aria-pressed', String(!m)); }
  $('#btnSound').onclick = () => { G.sound.setMuted(!G.sound.muted); mute(G.sound.muted); };
  const leave = () => { sessionStorage.setItem('wylw-back', '1'); location.reload(); }; $('#btnLeave').onclick = leave; $('#btnQuit').onclick = leave;
  function pause() { if (!body.classList.contains('playing') || G.journey.paused || !['walk', 'lake'].includes(G.journey.state) || G.engine.inXR()) return; G.journey.paused = true; G.sound.suspend(true); G.wall.clear(); G.wall.open(); $('#btnFree').hidden = G.journey.state !== 'walk'; show('paused'); body.classList.add('halt'); }
  $('#btnResume').onclick = () => { show(null); body.classList.remove('halt'); G.sound.suspend(false); G.journey.paused = false; G.walk.lock(); };
  $('#btnUnroll').onclick = () => { show(null); body.classList.remove('halt'); G.sound.suspend(false); G.journey.paused = false; G.journey.finish(); }; $('#btnPause').onclick = pause; $('#btnBack').onclick = () => { body.classList.remove('gallery'); show('end'); };
  G.walk.onLock((on) => { if (!on) pause(); }); addEventListener('keydown', (e) => { if (e.code === 'Escape' && !G.walk.locked) pause(); if (e.code === 'KeyM' && body.classList.contains('playing')) $('#btnSound').click(); if (e.code === 'Tab' && body.classList.contains('playing') && !G.journey.paused && ['walk', 'lake'].includes(G.journey.state)) { e.preventDefault(); if (G.walk.locked) G.walk.unlock(); pause(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (body.classList.contains('playing')) pause(); else G.sound.suspend(true); } else if (!G.journey.paused) G.sound.suspend(false); });
  G.engine.onSessionEnd(() => { if (['walk', 'lake'].includes(G.journey.state)) { G.walk.setPos(G.walk.me.x, G.walk.me.z, G.walk.me.y); G.walk.look(G.yaw, 0); G.captions.clear(); G.ui.hud(true); pause(); G.journey.paused = true; G.wall.open(); show('paused'); body.classList.add('halt'); } });

  // ---- where you are: the scroll again, the size of a finger ----
  const hud = $('#hud'), x = hud.getContext('2d'); let hudOn = false, next = 0, W = 0, H = 0;
  const fit = () => { const k = Math.min(devicePixelRatio || 1, 2), r = hud.getBoundingClientRect(); W = r.width; H = r.height; hud.width = W * k; hud.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); }; addEventListener('resize', fit);
  // What you saw, as a small painting with your seal on it, goes to its place in the poem.
  function collect(f) {
    if (G.calm || !hudOn || !hud.animate) return; const h = innerHeight * 0.425, box = el('div', 'shot'), c = el('canvas'), g = c.getContext('2d'), to = (G.wall.cell?.isConnected ? G.wall.cell : hud).getBoundingClientRect(); c.width = c.height = 320; g.shadowColor = 'rgba(20,16,24,0.4)'; g.shadowBlur = 20; g.shadowOffsetY = 4; g.drawImage(f.pic, 32, 32); box.append(c, seal(WORDS[f.id].ch)); box.style.width = box.style.height = `${h}px`; body.append(box);
    const x1 = to.left + to.width / 2 - innerWidth / 2, y1 = to.top + to.height / 2 - innerHeight / 2, T = 'translate(-50%,-50%)';
    box.animate([{ transform: `${T} scale(1.5)`, opacity: 0 }, { transform: `${T} scale(1) rotate(-3deg)`, opacity: 1, offset: 0.22 }, { transform: `${T} translate(${x1 * 0.12}px,${y1 * 0.1}px) scale(0.94) rotate(-2deg)`, opacity: 1, offset: 0.58 }, { transform: `${T} translate(${x1}px,${y1}px) scale(0.08) rotate(6deg)`, opacity: 0.9 }], { duration: 2300, delay: 1100, easing: 'cubic-bezier(0.5,0,0.3,1)', fill: 'backwards' }).onfinish = () => box.remove(); setTimeout(() => box.isConnected && !G.journey.paused && G.sound.stamp(null, 0.45), 2050);
  }
  function drawHud() {
    if (!W) fit(); const s0 = -6, s1 = 456, pad = H * 0.5, X = (s) => pad + clamp((s - s0) / (s1 - s0)) * (W - pad * 2), me = G.walk.me, night = G.age > 2.5, ink = night ? '#ecd9a4' : '#2c2a2d', halo = night ? 'rgba(14,20,44,0.8)' : 'rgba(249,243,230,0.85)', edge = G.free ? s0 : Math.max(s0, G.edge), y = (s) => H * 0.62 - mid(s) * H * 0.0055;
    x.clearRect(0, 0, W, H); x.lineCap = 'round'; const line = (a, b, w, c, al) => { x.beginPath(); for (let s = a; s <= b; s += 6) x.lineTo(X(s), y(s)); x.lineWidth = w; x.strokeStyle = c; x.globalAlpha = al; x.stroke(); x.globalAlpha = 1; };
    line(edge, s1, H * 0.2, halo, 0.75); line(edge, s1, 1.6, ink, 0.5); line(edge, Math.max(edge, me.s), 3, ink, 0.9);
    x.textAlign = 'center'; x.textBaseline = 'middle'; HAN.forEach((h, i) => { const a = i ? RIVER.gates[i - 1] : 0, b = i < 3 ? RIVER.gates[i] : RIVER.end, m = (a + b) / 2; if (m < edge) return; x.font = `${H * 0.36}px ${FONTS.brush}`; x.shadowColor = halo; x.shadowBlur = 6; x.fillStyle = ink; x.globalAlpha = me.s >= a - 6 && me.s < b ? 1 : 0.4; x.fillText(h, X(m), H * 0.24); x.shadowBlur = 0; x.globalAlpha = 1; });
    for (const f of G.finds.list) if (f.found && !f.quiet && f.s > edge) { x.fillStyle = '#c5301f'; x.fillRect(X(f.s) - 2.5, y(f.s) - 9, 5, 5); }
    const C = G.companion; if (C.state === 'with') { x.beginPath(); x.arc(X(C.s), y(C.s), H * 0.085, 0, 7); x.fillStyle = '#d6301f'; x.globalAlpha = G.gone ? 0.35 : 0.35 + 0.65 * C.vit; x.fill(); x.globalAlpha = 1; } const K = G.child; if (['first', 'with', 'board', 'sail', 'back', 'home'].includes(K.state)) { x.beginPath(); x.arc(X(-K.k.z), y(-K.k.z), H * 0.07, 0, 7); x.fillStyle = '#ee7a2b'; x.fill(); } if (G.dream.state === 'wait' || G.dream.state === 'fly') { const g = -G.dream.at.z; x.save(); x.translate(X(g), y(g) - H * 0.1); x.rotate(0.785); x.fillStyle = '#dd9f24'; x.fillRect(-3.4, -3.4, 6.8, 6.8); x.restore(); }
    x.beginPath(); x.arc(X(me.s), y(me.s), H * 0.115, 0, 7); x.fillStyle = halo; x.fill(); x.beginPath(); x.arc(X(me.s), y(me.s), H * 0.08, 0, 7); x.fillStyle = ink; x.fill();
    if (!G.free) { const e = X(edge); x.beginPath(); x.ellipse(e, H * 0.6, H * 0.09, H * 0.3, 0, 0, 7); x.fillStyle = night ? '#26325c' : '#e4d5b4'; x.fill(); x.lineWidth = 1.4; x.strokeStyle = ink; x.stroke(); x.beginPath(); x.moveTo(e, H * 0.24); x.lineTo(e, H * 0.96); x.globalAlpha = 0.45; x.stroke(); x.globalAlpha = 1; }
  }

  // ---- the last card ----
  function save(b) { const old = b.textContent; b.textContent = say(UI.loading); setTimeout(() => { G.finale.picture().toBlob((blob) => { b.textContent = old; const u = URL.createObjectURL(blob); if (FRAMED) { const w = open(u, '_blank'); if (w) return; } const a = el('a'); a.href = u; a.download = 'while-you-look-away.jpg'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); }, 'image/jpeg', 0.93); }, 60); }
  const last = createEnding(G, { save, leave, wallOpen: () => { G.wall.open(true); body.classList.add('gallery'); show('paused'); } });
  // Lettering may still be on its way, and windows change their size: set the last page out again when they do.
  let again = null; const settle = () => { if (again && $('#end').classList.contains('show')) again(); }; addEventListener('resize', () => { settle(); setTimeout(settle, 250); });
  function ending() { const draw = last(); show('end'); body.classList.add('ended'); draw(); again = () => { draw(); if (G.finale.done) G.finale.legend(); }; G.engine.setIdle(true); document.fonts?.ready.then(settle); setTimeout(settle, 700); }
  $('#scene').addEventListener('click', () => { if (body.classList.contains('scroll') && !body.classList.contains('ended')) G.finale.skip(); });

  body.classList.toggle('touch', TOUCH); words(); speak(wanted, false);
  return {
    show, words, ending, pause, flat: (on) => body.classList.toggle('flat', on), verse: G.wall.verse, collect, hud(on) { hudOn = on; hud.classList.toggle('on', on); if (!on) { G.wall.clear(); offer(false); } }, playing(on) { this.hud(on && !G.engine.inXR()); label(); if (on) setTimeout(() => offer(true), 5200); else offer(false); }, go, offer,
    tick(dt) { if (hudOn && (next -= dt) < 0) { next = 0.05; drawHud(); } $('#reticle').classList.toggle('hot', !!(G.finds.looking || G.companion.looked || G.child.looked || G.dream.looked)); },
    ready() { body.classList.add('live'); G.overture.start(); },
  };
}
