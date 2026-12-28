// Every tunable number and every line of copy lives here.

export const COLORS = {
  person: '#E8A598', dream: '#F2B35B', worry: '#8F7BB0', worryInk: '#1B1726', phone: '#7FD3FF',
  seed: '#8DBF8B', blossom: '#F4C7CF', candle: '#F3E9D2', flame: '#FFB347',
  goldDark: '#D4A84B', goldLight: '#FFE08A', elsewhere: '#8A8F98', bg: '#0E1020',
};
export const LABELS = { person: 'Person', dream: 'Dream', worry: 'Worry', phone: 'Phone', seed: 'Seed', candle: 'Candle', elsewhere: 'Elsewhere' };

export const RING = { r: 1.6, y: 1.3, ySeated: 1.0, eye: 1.6, eyeSeated: 1.2 };

export const ATT = {
  enter: 12, exit: 16, confirm: 0.15, grace: 0.25, periph: 0.2, halfFovXR: 50,
  logEvery: 0.1, restPitch: 25, restTime: 3, behind: 100,
};

// Angles in degrees, clockwise from the starting direction.
export const LAYOUT = {
  tutorial: { person: 0, dream: 120, phone: 240 },
  act1: { person: 0, dream: 120, phone: 240 },
  act2: { person: 0, worry: 72, dream: 144, seed: 216, phone: 288 },
  act3: { person: 0, worry: 60, dream: 120, seed: 180, phone: 300, candle: 0 },
  quick: { person: 0, worry: 72, dream: 144, seed: 216, phone: 288 },
};

// Per-act parameters. Rates are per second.
export const ACTS = {
  tutorial: {
    key: 'tutorial', length: Infinity, light: 'act1', bed: 'morning', music: { root: 293.66, scale: 'major' },
    person: { k: 1 / 6, r: 1 / 2.5, call: null }, dream: { k: 0, tau: 2 }, phone: { pull: 0, warp: 1, start: 0, model: 'thick' },
  },
  act1: {
    key: 'act1', age: 20, open: 'Twenty. Everything is still ahead.', length: 75, light: 'act1', bed: 'morning',
    music: { root: 293.66, scale: 'major' },
    person: { k: 1 / 45, r: 1 / 5, call: [14, 20], first: 18 },
    dream: { k: 1 / 60, tau: 2.0 },
    phone: { pull: 0.03, warp: 3, start: 0.25, model: 'thick' },
  },
  act2: {
    key: 'act2', age: 40, open: 'Forty. Everything at once.', length: 75, light: 'act2', bed: 'city',
    music: { root: 261.63, scale: 'minor' },
    person: { k: 1 / 35, r: 1 / 6, call: [20, 28] },
    dream: { k: 1 / 45, tau: 2.5 },
    phone: { pull: 0.045, warp: 3, start: 0, model: 'thin' },
    worry: { start: 0.8 }, seed: { care: 1 / 25 },
  },
  act3: {
    key: 'act3', age: 70, open: "Seventy. What's left is what you look at.", length: Infinity, light: 'act3', bed: 'night',
    music: { root: 220.0, scale: 'major' },
    person: { k: 1 / 30, r: 1 / 6, call: [16, 22] },
    dream: { k: 1 / 35, tau: 2.0 },
    phone: { pull: 0.02, warp: 2, start: 0, model: 'big', special: 24 },
    worry: { carry: 0.8 }, seed: { care: 1 / 30, tree: true }, candle: { burn: 1 / 70, watched: 1 / 110 },
  },
  quick: {
    key: 'quick', open: 'A life, in two minutes.', length: 120, light: 'quick', bed: 'city', darkenLast: 15,
    music: { root: 261.63, scale: 'major' },
    person: { k: 1 / 38, r: 1 / 6, call: [16, 24], first: 14 },
    dream: { k: 1 / 45, tau: 2.0 },
    phone: { pull: 0.04, warp: 3, start: 0.25, model: 'thin' },
    worry: { start: 0.8 }, seed: { care: 1 / 25 },
  },
};

// Sky and light keyframes. u runs 0..1 through the act (act 3: by candle wax).
const S = (zenith, horizon, hemi, hemiGround, hemiI, sun, sunI) => ({ zenith, horizon, hemi, hemiGround, hemiI, sun, sunI });
const L = {
  dawn: S('#121c2e', '#56687a', '#d7e4ff', '#26262e', 1.15, '#fff2e2', 1.25),
  morning: S('#14233a', '#62786f', '#f1f3e6', '#2a2a2c', 1.25, '#fff1d8', 1.4),
  evening: S('#19172e', '#7d5140', '#ffd6ae', '#2a2226', 0.9, '#ff9f60', 1.05),
  noonCool: S('#111a28', '#4d5b6c', '#d3dfef', '#24262c', 1.05, '#e9f0ff', 1.2),
  afternoon: S('#131826', '#545e6b', '#d9dde4', '#25252a', 0.95, '#f3eee5', 1.1),
  lateDay: S('#161527', '#665356', '#e6cbb2', '#262124', 0.85, '#ffbd88', 0.9),
  dusk: S('#141128', '#663e47', '#e3b5a5', '#231c22', 0.7, '#ff8a5c', 0.6),
  blue: S('#0c0c1b', '#2a2236', '#8783ad', '#16141c', 0.34, '#6a68a0', 0.25),
  night: S('#05060c', '#0b0c16', '#4a5070', '#0a0a10', 0.05, '#000000', 0.0),
};
export const LIGHTS = {
  act1: [L.dawn, L.morning, L.evening],
  act2: [L.noonCool, L.afternoon, L.lateDay],
  act3: [L.dusk, L.blue, L.night],
  quick: [L.dawn, L.morning, L.afternoon, L.lateDay, L.dusk],
  night: [L.night, L.night],
};

export const QUESTIONS = [
  { key: 'name', q: "Who is someone you'd like to talk to more?", ph: 'A name', def: 'someone you miss', max: 24 },
  { key: 'dream', q: "What's something you keep meaning to do?", ph: 'Learn piano, write a book...', def: 'The thing I keep putting off', max: 40 },
  { key: 'worry', q: "What's been on your mind lately?", ph: 'A few words is enough', def: "Something I can't stop thinking about", max: 40 },
  { key: 'seed', q: 'What are you helping to grow?', ph: 'A child, a skill, a garden, a project', def: "Something I'm growing", max: 40 },
  { key: 'distraction', q: 'What do you reach for when you’re bored?', ph: 'My phone', def: 'My phone', max: 40 },
];

export const CRISIS = [
  /\b(suicid\w*|kill(ing)?\s+my\s*self|end(ing)?\s+(it\s+all|my\s+life)|self[-\s]?harm\w*|hurt(ing)?\s+my\s*self|want(ed)?\s+to\s+die|wanna\s+die|cut(ting)?\s+my\s*self|no\s+reason\s+to\s+live|better\s+off\s+dead)\b/i,
  /(自杀|自殺|自残|自殘|轻生|輕生|不想活|想死|结束生命|結束生命|割腕|伤害自己|傷害自己|活不下去)/,
];

export const TUTORIAL = ['Look at {name}.', 'Now look away.', 'It fades while you look away.', 'Look back.', "That's all you need to know. For now."];

export const TEXT = {
  call: '{name} is thinking of you.', memory: 'A memory of {name}.',
  realized: 'You did it.', next: "What's next?",
  ghost: '{name} is still a name you remember.', revived: "It's never too late. It's just never the same.",
  seedNeeds: '{seed} needs you.', center: 'Come back to the center.',
  ending: 'This is where your attention went.', question: 'If this were the next ten years, which line would you change?',
  photo: '{name} sent you a photo.', transition1: 'Twenty years later', transition2: 'Thirty years later',
};

export const HINTS = {
  scroll: 'Time flies when you scroll.', dream: 'Some things need your full attention.',
  worry: 'Some things grow the more you look at them.', seed: "Some things only grow when you're not watching.",
  candle: 'Look down.',
};

export const WHISPERS = {
  person: ['{name}: “Hey... it’s been a while.”', '{name}: “Are you still there?”'],
  dream: ['{dream}: “Remember me?”', '{dream}: “Someday...”'],
  worry: ['{worry}: “We still need to talk.”', '{worry}: “I’m still here.”'],
};

export const NOTIFS = [
  '3 new messages', 'Someone liked your photo', 'You have a memory from 5 years ago', "You won't believe what just happened",
  'Your order is on its way', 'Only 2 left in stock', '12 people viewed your profile', 'A new episode is available',
  'Your streak is about to end!', 'The group chat is waiting for you', 'Trending near you', "Don't miss out",
];

export const REFLECTIONS = [
  { id: 'personLost', text: '{name} faded while you were looking elsewhere. Not all at once. A little, every time.' },
  { id: 'phone', text: 'Most of your time went to the thing that asked for it the loudest.' },
  { id: 'worryStare', text: 'The more you looked at it, the bigger it got.' },
  { id: 'seedTrust', text: 'Some things grow only when you trust them.' },
  { id: 'dreamDone', text: "You finished something you started. That took attention you couldn't split." },
  { id: 'answered', text: 'When {name} reached for you, you were there.' },
  { id: 'worryAvoid', text: 'You looked away from it. It followed you anyway.' },
  { id: 'dreamLost', text: '“Someday” kept getting quieter.' },
  { id: 'bigTree', text: 'You let it grow. Now it gives you shade.' },
  { id: 'seams', text: 'Restored, not new. And maybe more beautiful for it.' },
  { id: 'sky', text: "You found the sky. Doing nothing wasn't nothing." },
  { id: 'whole', text: 'You kept everything whole. What did it cost you?' },
  { id: 'fallback', text: "You gave a little of yourself to everything. That's most of what a life is." },
];
