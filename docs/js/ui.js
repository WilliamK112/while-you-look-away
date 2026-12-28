// The 2D page around the experience: landing, five questions, safety, entering, the action card
// and the end card. Standard elements and real buttons, so screen readers can use them.
import { QUESTIONS, CRISIS } from './config.js';
import { cap, fill, FRAMED, TOUCH } from './util.js';
import { mapCanvas, saveMap } from './summary.js';

const $ = (s) => document.querySelector(s);
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) { if (k === 'on') el.addEventListener('click', v); else if (k === 'text') el.textContent = v; else el.setAttribute(k, v); }
  kids.forEach((c) => el.append(c));
  return el;
}

export function createUI(G) {
  const cards = ['landing', 'questions', 'crisis', 'ready', 'action', 'endcard', 'paused'];
  const show = (id) => { cards.forEach((c) => $('#' + c).classList.toggle('show', c === id)); const f = $('#' + id)?.querySelector('input,button:not([hidden])'); if (f && id !== 'landing') setTimeout(() => f.focus(), 50); };
  const hideAll = () => cards.forEach((c) => $('#' + c).classList.remove('show'));
  const draft = { name: '', memorial: false, dream: '', worry: '', seed: '', distraction: '' };
  let qi = 0, qList = QUESTIONS;

  if (TOUCH) $('#hint').textContent = $('#readyHint').textContent = `${FRAMED ? 'Drag' : 'Move your phone'} to look around. Tap to choose.`;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) $('#optMotion').checked = true;

  async function begin(quick) {
    G.audio.init();
    G.opts.quick = quick; G.opts.seated = $('#optSeated').checked; G.opts.reduceMotion = $('#optMotion').checked;
    G.look.enableGyro();
    qList = quick ? QUESTIONS.slice(0, 1) : QUESTIONS;
    qi = 0; showQ();
    show('questions');
  }
  $('#btnBegin').onclick = () => begin(false);
  $('#btnQuick').onclick = () => begin(true);

  function showQ() {
    const q = qList[qi];
    $('#qStep').textContent = `${qi + 1} / ${qList.length}`;
    $('#qText').textContent = q.q;
    const inp = $('#qInput');
    inp.placeholder = q.ph; inp.maxLength = q.max; inp.value = draft[q.key] || '';
    $('#qMemorialRow').style.display = q.key === 'name' ? '' : 'none';
    $('#qMemorial').checked = draft.memorial;
    $('#qBack').style.visibility = qi ? 'visible' : 'hidden';
    $('#qNext').textContent = qi === qList.length - 1 ? 'Done' : 'Next';
    setTimeout(() => inp.focus(), 60);
  }
  const store = () => { const q = qList[qi]; draft[q.key] = $('#qInput').value.trim().slice(0, q.max); if (q.key === 'name') draft.memorial = $('#qMemorial').checked; };
  const next = () => { store(); if (qi < qList.length - 1) { qi++; showQ(); } else finish(); };
  $('#qNext').onclick = next;
  $('#qSkip').onclick = () => { $('#qInput').value = ''; next(); };
  $('#qBack').onclick = () => { store(); if (qi > 0) { qi--; showQ(); } };
  $('#qInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); next(); } });

  function finish() {
    const a = { memorial: draft.memorial, crisis: false };
    for (const q of QUESTIONS) a[q.key] = (draft[q.key] || '').slice(0, q.max) || q.def;
    const hit = (t) => CRISIS.some((re) => re.test(t));
    const flagged = QUESTIONS.some((q) => draft[q.key] && hit(draft[q.key]));
    if (flagged) {
      a.crisis = true;
      for (const q of QUESTIONS) if (draft[q.key] && hit(draft[q.key])) a[q.key] = q.def;
    }
    G.setAnswers(a);
    if (flagged) show('crisis'); else ready();
  }
  $('#btnCrisisOk').onclick = () => ready();

  async function ready() {
    show('ready');
    const [vr, ar] = await Promise.all([G.engine.supports('immersive-vr'), G.engine.supports('immersive-ar')]);
    $('#btnVR').hidden = !vr; $('#btnAR').hidden = !ar;
    $('#readySub').textContent = vr || ar
      ? 'Stand where you can turn all the way around. Things will be waiting behind you.'
      : "You'll need to turn all the way around. Things will be waiting behind you.";
  }
  $('#btnVR').onclick = () => G.start('immersive-vr');
  $('#btnAR').onclick = () => G.start('immersive-ar');
  $('#btnScreen').onclick = () => G.start('screen');

  $('#btnMute').onclick = toggleMute;
  function toggleMute() {
    const m = !G.audio.muted;
    G.audio.setMuted(m);
    $('#btnMute').textContent = m ? 'Unmute' : 'Mute';
    $('#btnMute').setAttribute('aria-pressed', String(m));
  }
  window.addEventListener('keydown', (e) => {
    const t = document.activeElement;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    if (e.key === 'm' || e.key === 'M') toggleMute();
  });
  $('#btnExit').onclick = () => location.reload();
  $('#btnResume').onclick = () => G.resume('screen');
  $('#btnReVR').onclick = () => G.resume('immersive-vr');
  $('#btnAgain').onclick = () => location.reload();
  let map = '';
  $('#btnSave').onclick = () => saveMap(map);

  // The last step: one small thing you could do today. The piece itself never sends anything.
  const typed = (key) => G.answers[key] !== QUESTIONS.find((q) => q.key === key).def;
  function showAction(choice) {
    document.body.classList.remove('playing');
    const a = G.answers, el = $('#action');
    el.innerHTML = '';
    const done = h('p', { class: 'done', role: 'status' });
    const row = (...btns) => h('div', { class: 'actions' }, ...btns);
    const btn = (text, on, cls = 'ghost') => h('button', { class: cls, on, text });
    const end = () => showEnd();
    let body;
    if (choice === 'person' && a.memorial) {
      const ta = h('textarea', { 'aria-label': 'A memory', placeholder: 'One memory...' });
      const keep = FRAMED ? btn('Copy it', () => copy(ta, done, 'Copied. Paste it somewhere you will find it again.'), 'primary')
        : btn('Save as a file', () => download(`memory-of-${slug(a.name)}.txt`, ta.value || '', 'text/plain'), 'primary');
      body = [h('h2', { text: fill('Write down one memory of {name}.', a) }), ta, row(keep, btn('Done', () => { ta.value = ''; end(); })), done];
    } else if (choice === 'person') {
      const ta = h('textarea', { 'aria-label': 'Message draft' });
      ta.value = `Hey${typed('name') ? ' ' + cap(a.name) : ''}, I was thinking about you today. How have you been?`;
      const btns = [btn('Copy message', () => copy(ta, done, 'Copied. Whether you send it is up to you.'), 'primary')];
      if (TOUCH && !FRAMED) btns.push(btn('Open in Messages', () => { location.href = 'sms:?&body=' + encodeURIComponent(ta.value); }));
      body = [h('h2', { text: 'A message you could send today.' }), ta, row(...btns, btn('Not now', end)), h('p', { class: 'note', text: 'Nothing is sent from here.' }), done];
    } else if (choice === 'dream') {
      const when = h('input', { type: 'datetime-local', 'aria-label': 'When' }); when.value = nextSaturday10();
      const plan = () => `25 minutes: ${a.dream}, ${new Date(when.value || nextSaturday10()).toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
      const add = FRAMED ? btn('Copy the plan', () => copy({ value: plan() }, done, 'Copied. Paste it into your calendar.'), 'primary')
        : btn('Add to calendar', () => { download('25-minutes.ics', ics(a.dream, when.value), 'text/calendar'); done.textContent = 'Saved a calendar file. Open it to add the time.'; }, 'primary');
      body = [h('h2', { text: fill(`Give ${typed('dream') ? '“{dream}”' : 'the thing you keep putting off'} 25 minutes this week.`, a) }), when, row(add, btn('Not now', end)), done];
    } else if (choice === 'worry') {
      const ta = h('textarea', { 'aria-label': 'Write it down', placeholder: 'Just write. Nothing is saved.' });
      const count = h('div', { class: 'count', 'aria-live': 'off', text: '2:00' });
      let left = 120;
      const timer = setInterval(() => {
        left--; count.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
        if (left <= 0) { clearInterval(timer); ta.value = ''; ta.disabled = true; done.textContent = "Time's up. It's gone from here. You can close the page."; }
      }, 1000);
      body = [h('h2', { text: 'Write it down for two minutes. Then close the page.' }), count, ta, row(btn('Done', () => { clearInterval(timer); ta.value = ''; end(); })), done];
    } else {
      const lines = {
        phone: ['Tonight, leave your phone in another room for one hour.', "I'll try"],
        seed: [fill(`Check on ${typed('seed') ? '“{seed}”' : 'what you are growing'} once today. Then let it be.`, a), 'Okay'],
        candle: ['Your body is the one thing you carry everywhere. One walk this week.', 'Okay'],
        none: ['Then keep going. Come back in a year and see if the map still looks like this.', 'Okay'],
      }[choice] || ['Then keep going.', 'Okay'];
      body = [h('h2', { text: lines[0] }), row(btn(lines[1], end, 'primary'))];
    }
    el.append(...body);
    show('action');
  }

  function showEnd() {
    map = mapCanvas(G).toDataURL('image/png');
    $('#mapImg').src = map;
    $('#btnSave').hidden = FRAMED;
    $('#endNote').textContent = (FRAMED ? `${TOUCH ? 'Press and hold' : 'Right-click'} the picture to save it. ` : '') + 'Everything you typed has been cleared.';
    // "Cleared" means everywhere: the answers, the drafts, the cards and the things in the room.
    G.clearAnswers();
    Object.assign(draft, { name: '', memorial: false, dream: '', worry: '', seed: '', distraction: '' });
    for (const id of ['#action', '#sumShares', '#sumLines', '#reflect']) $(id).textContent = '';
    $('#qInput').value = '';
    document.body.classList.add('ended');
    show('endcard');
    G.audio.loop('home', { gain: 0, cutoff: 0.1, ease: 3 });   // only the night goes on
  }

  async function copy(field, note, said) {
    try { await navigator.clipboard.writeText(field.value); note.textContent = said; }
    catch { field.select && field.select(); note.textContent = field.select ? 'Select the text and copy it.' : `Select this and copy it: ${field.value}`; }
  }

  function download(name, text, type) {
    const url = URL.createObjectURL(new Blob([text], { type }));
    const link = h('a', { href: url, download: name });
    document.body.append(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'them';
  function nextSaturday10() {
    const d = new Date(); d.setDate(d.getDate() + ((6 - d.getDay() + 7) % 7 || 7)); d.setHours(10, 0, 0, 0);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T10:00`;
  }
  function ics(dream, local) {
    const esc = (s) => s.replace(/[\\,;]/g, (m) => '\\' + m).replace(/\n/g, '\\n');
    const start = (local || nextSaturday10()).replace(/[-:]/g, '').slice(0, 13) + '00';
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//While You Look Away//EN', 'BEGIN:VEVENT',
      `UID:${Date.now()}-${Math.floor(Math.random() * 1e6)}@while-you-look-away`, `DTSTAMP:${stamp}`, `DTSTART:${start}`, 'DURATION:PT25M',
      `SUMMARY:${esc('25 minutes: ' + dream)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }

  return { show, hideAll, showAction, showEnd, begin, finish, ready, draft };
}
