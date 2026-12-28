// Every tunable number, colour and line of copy lives here.

// The river. `s` is metres along it: you start at 0 and the river opens into the lake at END.
export const RIVER = { gates: [105, 215, 325], end: 430, from: -90, to: 660 };
export const WALK = { walk: 3.4, run: 6.2, walkXR: 2.4, rush: 11, eye: 1.62, eyeSeated: 1.25 };

// Four ages, four seasons, four hours of one day. Each is a full set of pigments.
// paper + ink: what the world looks like where nobody is looking. The rest: where you are.
export const AGES = [
  {
    age: 20, title: 'Twenty. Everything is still ahead.', season: 'spring',
    paper: '#f4ebda', ink: '#2c2a2d', wash: 0.56,
    skyTop: '#7fbccb', skyHor: '#fde6d2', cloud: '#fffaf1', sun: '#e2482f', sunAz: 17, sunEl: 13, sunR: 0.05, glow: 0.4,
    lit: '#fff4e4', shade: '#8fa3c9', water: '#a9d8d2',
    hi: '#13758f', mid: '#4cb38d', low: '#ead9ae', grass: '#93bf6e', leaf: '#f6a9b8',
  },
  {
    age: 40, title: 'Forty. Everything at once.', season: 'summer',
    paper: '#eef0e6', ink: '#1f2d38', wash: 0.56,
    skyTop: '#3f93c4', skyHor: '#e2f1e4', cloud: '#ffffff', sun: '#fff0b8', sunAz: -34, sunEl: 36, sunR: 0.034, glow: 0.42,
    lit: '#ffffff', shade: '#7aa2c8', water: '#8fcac6',
    hi: '#125b6b', mid: '#369467', low: '#cfdba6', grass: '#5fa552', leaf: '#3d9158',
  },
  {
    age: 60, title: 'Sixty. The light turns gold.', season: 'autumn',
    paper: '#f3deb8', ink: '#3a221a', wash: 0.56,
    skyTop: '#8d7bb0', skyHor: '#ffcb84', cloud: '#ffb08a', sun: '#e8391f', sunAz: 4, sunEl: 8, sunR: 0.075, glow: 0.75,
    lit: '#ffe3b8', shade: '#8a6aa0', water: '#eeb47e',
    hi: '#54477f', mid: '#c2653f', low: '#efc583', grass: '#cf9c48', leaf: '#dc4526',
  },
  {
    age: 80, title: "Eighty. What's left is what you looked at.", season: 'winter',
    paper: '#121a34', ink: '#dfca90', wash: 0.2,
    skyTop: '#080f2a', skyHor: '#3a5587', cloud: '#22315f', sun: '#fff6dd', sunAz: -13, sunEl: 21, sunR: 0.042, glow: 0.3,
    lit: '#b9ccf5', shade: '#26386c', water: '#16244c',
    hi: '#f1f6ff', mid: '#8ea7d3', low: '#33497e', grass: '#c4d3ee', leaf: '#f3f7ff',
  },
];
