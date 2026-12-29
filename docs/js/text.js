// Every line of copy. {name}, {dream} and {worry} are what you typed.
import { FONTS, fill } from './util.js';

// Ten languages. English and Chinese live here; the others are in lang/ and are fetched when somebody wants them.
export const LANGS = {
  en: ['English', 'en'], zh: ['中文', 'zh-CN'], es: ['Español', 'es'], fr: ['Français', 'fr'], pt: ['Português', 'pt-BR'], de: ['Deutsch', 'de'], ja: ['日本語', 'ja'], ko: ['한국어', 'ko'], ar: ['العربية', 'ar'], hi: ['हिन्दी', 'hi'],
};
const saved = (() => { try { return localStorage.getItem('wylw-lang'); } catch { return null; } })(), asked = new URLSearchParams(location.search).get('lang');
// The first language you read that this piece can speak.
export const wanted = [asked, saved, ...(navigator.languages || [navigator.language || 'en']).map((l) => l.slice(0, 2).toLowerCase())].find((l) => l && LANGS[l]) || 'en';
export const lang = { now: wanted === 'zh' ? 'zh' : 'en', get rtl() { return this.now === 'ar'; } };
const packs = { en: 1, zh: 1 };
export async function setLang(l, keep = true) {
  if (!packs[l]) { const { default: P } = await import(`./lang/${l}.js`); const put = (x, y) => { for (const k of Object.keys(y)) if (typeof y[k] === 'string') { if (x[k]) x[k][l] = y[k]; } else if (x[k]) put(x[k], y[k]); }; put(ALL, P); packs[l] = 1; }
  lang.now = l; if (keep) try { localStorage.setItem('wylw-lang', l); } catch { /* private window */ } document.documentElement.lang = LANGS[l][1]; document.documentElement.dir = lang.rtl ? 'rtl' : 'ltr';
}
// Which letters to write with, on a canvas.
const own = { ja: '"Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", ', ko: '"Noto Serif KR", AppleMyungjo, Batang, ', ar: 'Amiri, "Geeza Pro", "Traditional Arabic", ', hi: '"Noto Serif Devanagari", "Kohinoor Devanagari", "Nirmala UI", ' };
export function faces() {
  const l = lang.now, zh = l === 'zh', f = zh ? FONTS.han : (own[l] || '') + FONTS.serif, slant = !zh && !own[l];
  return { zh, slant, k: { zh: 0.94, ja: 0.86, ko: 0.88, ar: 1.06, hi: 0.86 }[l] || 1, line: { ar: 1.6, hi: 1.5 }[l] || 1.34, text: (px, it) => `${it && slant ? 'italic ' : ''}${zh ? 500 : l === 'ar' ? 700 : 600} ${px}px ${f}`, title: (px) => (zh ? `${Math.round(px * 1.07)}px ${FONTS.brush}` : `600 ${Math.round(px * 0.93)}px ${f}`) };
}
const T = (en, zh) => ({ en, zh });
export const say = (x, vars = {}) => fill(typeof x === 'string' ? x : x[lang.now] ?? x.en, vars);

export const UI = {
  eyebrow: T('One scroll, one life', '一卷丹青，走尽一生'), written: T('While You|Look <Away>', '看不<见>|的时候'), title: T('While You Look Away', '看不见的时候'),
  sub: T('What you look at takes on colour.\nWhat you look away from goes back to ink.', '目光所及，皆有颜色；\n目光所遗，渐成水墨。'),
  who: T('Beside me walks', '挚爱亲朋，谁与同行？'), whoPh: T('a name I love', '写下那个名字'), whoDef: T('the one you love', '所爱之人'),
  gone: T('and walks now only in memory', '斯人已逝'),
  dream: T('and one day I will', '平生夙愿，何事未成？'), dreamPh: T('learn the piano, call home…', '学琴，给家里打电话'), dreamDef: T('An old, unspoken wish', '那桩未了的心愿'),
  worry: T('though my heart still carries', '眉间心上，何忧难平？'), worryPh: T('a word or two', '三两字即可'), worryDef: T('A weight I cannot put down', '那件放不下的事'),
  begin: T('Step into the painting', '走入画中'), free: T('Wander at leisure', '信步闲游'), about: T('four minutes, four seasons', '四分钟，走完四季'), nolimit: T('no clock, no ending', '不问时辰，四季皆可'), timed: T('Let time run on', '重入光阴'),
  private: T('Leave any of it blank. What you write is never kept, and never sent.', '不填亦可。所写之字，不留存，不外传。'),
  vr: T('Enter VR', '戴上头显入画'), motion: T('Gentler motion', '画面轻缓些'), sound: T('Sound', '声音'), exit: T('Leave', '离开'),
  wall: T('What you saw, and what you walked past', '看见的，与错过的'), walkedPast: T('you walked past', '擦肩而过'), ahead: T('Still somewhere ahead of you.', '尚在前路。'), wasThere: T('It was there all along, a little to one side.', '它一直都在，只是你没有侧过头。'),
  wallHint: T('Every blank was something, while you looked elsewhere.', '空白之处，皆是你未曾看见的。'), wallAll: T('You walked past nothing at all.', '一花一木，你都不曾错过。'), backToScroll: T('Back to my scroll', '回到我的长卷'),
  keys: T('W A S D to walk · mouse to look · Shift to hurry · click to let go · Tab for your wall', 'W A S D 行走 · 鼠标顾盼 · Shift 疾行 · 轻点放手 · Tab 看那面墙'),
  keysTouch: T('Left thumb walks · right thumb looks · a tap lets go', '左手拇指行走 · 右手拇指顾盼 · 轻点放手'), keysXR: T('Point at the seal and pull the trigger, or pinch · left stick walks · right stick turns', '指向朱印，扣下扳机，或捏合两指，便可入画 · 左摇杆行走 · 右摇杆转身'),
  paused: T('Time has stopped here, and waits for you.', '光阴暂驻，等你回来。'), resume: T('Keep walking', '继续前行'), unroll: T('Unroll my scroll', '展开我的长卷'), pause: T('Pause', '驻足'),
  crisis: T('If you’re having thoughts of hurting yourself, you don’t have to carry it alone.', '如果你有伤害自己的念头，请不要一个人扛着。'),
  crisisSub: T('In the US, call or text 988. Elsewhere: findahelpline.com', '中国大陆可拨打 12356，其他地区见 findahelpline.com'), cont: T('Continue', '继续'),
  loading: T('the ink is still wet…', '墨未干，请稍候'),
};

export const HAN = ['春', '夏', '秋', '冬'];
export const TITLES = [
  T('All the time in the world.', '春风正好，来日方长。'), T('Everything in leaf, and everything wanting you.', '夏木阴阴，诸事纷纷。'),
  T('The light turns to gold, and runs a little short.', '秋光如金，一寸一寸短了。'), T('Snow on everything but what you looked at.', '大雪落定，只留下你看过的。'),
];

export const LINES = {
  look: T('Look about you. Colour comes wherever your eyes come to rest.', '环顾四周。目光落处，便有颜色。'),
  walk: T('W A S D to walk. The whole country is open to you.', '按 W A S D 行走。山高水阔，随处可去。'), walkTouch: T('Drag on the left to walk, on the right to look about you.', '左边轻拖，便是行走；右边轻拖，便是顾盼。'), walkXR: T('The left stick walks. The right stick turns.', '左摇杆行走，右摇杆转身。'), walkHand: T('Pinch, and hold: you walk the way you face.', '两指轻捏不放，便朝你面对的方向走去。'),
  person: T('{name} walks with you. Look over now and then, or they will fall behind.', '{name}与你同行。记得时时相望，莫要走散。'),
  absent: T('{name} is no longer here. You may look, all the same.', '{name}已经远行。你仍可以，多看几眼。'),
  behind: T('{name} is falling behind.', '{name}渐渐落在了身后。'), taken: T('{name} belongs to the years behind you now.', '{name}留在了旧时光里。'),
  back: T('You turned back, and {name} was still there.', '你回过头，{name}还在那里。'), rain: T('One umbrella, and room for two.', '一伞之下，恰好两个人。'),
  roll: T('Behind you, time is being rolled up, an inch at a time.', '身后，光阴正一寸一寸卷起。'),
  dream: T('{dream}. Keep your eyes on it, and walk.', '{dream}。望着它，一步一步走过去。'), dreamFly: T('Look away, and it is off again.', '一念走神，它便飞远了。'),
  dreamDone: T('You have walked all the way to it. {dream}.', '千山万水，你走到了。{dream}。'),
  worry: T('{worry}', '{worry}'), worryGrow: T('The longer you look at a worry, the longer it grows.', '愁这东西，愈看愈长。'), worryEase: T('You looked at something else, and its grip came a little loose.', '你移开目光，它便松了一分。'),
  down: T('You looked down for {sec} seconds. Up here, {yr} years went by.', '低头不过 {sec} 秒，人间已过 {yr} 年。'), down1: T('You looked down for a moment. Up here, a year went by.', '低头不过片刻，人间已过一年。'), putDown: T('Click, and put it down.', '轻点一下，放下它。'), putDownXR: T('Pull the trigger, and put it down.', '扣下扳机，放下它。'),
  // The others that want your time, what each of them says, and what was left of it afterwards.
  coinCall: T('“A little more, and it will be enough.”', '“再添一点，便够了。”'), riderCall: T('“Hurry! Everyone else is ahead of you.”', '“快些！旁人都走到前头去了。”'), gameCall: T('“Sit down. Only one more move.”', '“坐。且看完这一局。”'),
  letGo: T('Look away, or click, and it will let you go.', '移开目光，或轻点一下，它便放你走。'), letGoXR: T('Look away, or pull the trigger, and it will let you go.', '移开目光，或扣下扳机，它便放你走。'), looked: T('You gave it one look, and it took a year.', '不过多看了一眼，一年便过去了。'),
  coinDown: T('You chased it for {sec} seconds, and {yr} years went by. In your hand it was only a leaf.', '你追了它 {sec} 秒，{yr} 年过去了。拾起来看，是一片落叶。'), riderDown: T('You rode in someone else’s dust for {sec} seconds. {yr} years went by unseen.', '你随旁人疾驰 {sec} 秒。{yr} 年的风景，一眼未看。'),
  gameDown: T('You watched for {sec} seconds. {yr} years went by, and the handle of your axe has rotted away.', '观棋 {sec} 秒，{yr} 年已过。回头看，斧柄都烂了。'), passed: T('You let it pass. The river is still here.', '你由它去了。江水还在。'),
  seed: T('You planted a tree here. It only grows while nobody is watching.', '你在此种下一棵树。它总在你不看它的时候，悄悄地长。'),
  kid: T('Somebody small is walking beside you now.', '从此，有个小小的人，跟在你身边。'), grew: T('You only looked away for a moment.', '你不过移开了片刻目光。'), bye: T('Look for as long as there is anything to see.', '孤帆远影。能多看一眼，便多看一眼。'), home: T('Somebody has come home, with somebody small by the hand.', '有人归来，手里牵着一个小小的人。'),
  lamps: T('Every light on this river is something you once stopped to look at.', '江上每一盏灯火，都是你曾认真看过的。'), few: T('So few lights. You glanced at so much, and stayed for so little of it.', '灯火寥寥。一路看过许多，看进心里的，没有几样。'),
  flower: T('One night of wind, and a thousand trees are in flower.', '东风夜放花千树。'), here: T('Everyone you ever looked at has come to see you off.', '你看过的，都来送你了。'), there: T('And there they are, when you turn, where the lantern light is low.', '蓦然回首，那人却在，灯火阑珊处。'), moon: T('Beyond them the reeds are white, and the moon is out.', '芦花深处，月色正好。'), bare: T('Only the tree has come. There was so little else you looked at.', '只有这棵树来了。别的，你都未曾细看。'), shore: T('Here the painting ends. Pause, and you may unroll your scroll.', '画到此处，便是尽头。驻足片刻，可展开你的长卷。'), all: T('Here is all your walking, on one scroll.', '此生所行，尽在卷中。'),
  // The last of it: you go in among the reeds, and it is they who can no longer see you.
  myself: T('A whole life of looking, and only now do I see myself.', '看了一生，头一回看见自己。'), road: T('All those years of road, and one look holds them.', '百年来路，一眼望尽。'), reeds: T('The reeds have gone white, and the wind is getting up.', '芦花白了，风也起了。'), slowly: T('“Go gently now.”', '“慢些走。”'), lighter: T('The lighter you grow, the more you seem to carry.', '身子越来越轻，心里却越来越满。'), fades: T('This time, the one who goes out of sight is you.', '这一回，看不见的，是你。'),
  blank: T('Colour everywhere in the painting, and one blank, in the shape of you.', '满纸丹青，唯独你，是一片留白。'),
  hold: T('For every step you take towards them, the water takes two.', '你朝他们走一步，水便带你退两步。'),
  against: T('You may look back as long as you like. You may not go back.', '来路可以回望，不可以重走。'),
  wander: T('Time lets go of your sleeve. Walk wherever you like.', '光阴松开了你的衣袖。山水之间，随意行走。'), again: T('Time takes you by the hand again.', '光阴又牵起了你的手。'),
  carried: [T('Against this river, to stand still is to be carried on.', '逆水行舟，不进则退。'), T('What is behind you is water now. It has already gone on ahead.', '逝者如斯夫，不舍昼夜。'), T('The way back is only ever as long as a look.', '归路，只有一眼那么长。')],
  city: T('When you looked up again, there was a city on the far bank.', '再抬头，对岸已是高楼万丈。'), city2: T('The old town is still there. It only looks smaller now.', '古镇还在，只是显得小了。'), fields: T('“All of this used to be rice.”', '“从前这一带，全是稻田。”'),
  found: T('Small things noticed: {n} of {m}', '一路拾得：{n} / {m}'),
};

// What the one beside you says, if you look at them long enough.
export const TALK = [
  [T('“Race you to the bridge.”', '“看谁先走到桥那头。”'), T('“You walk too fast. You always did.”', '“你总是走得这样快。”')],
  [T('“Have you eaten today?”', '“今天，好好吃饭了吗？”'), T('“You’re here, and you’re miles away.”', '“人在眼前，心在天边。”')],
  [T('“Do you remember the kite?”', '“还记得那只风筝吗？”'), T('“Slow down. The light is so good just now.”', '“慢些走，这会儿的光，正好。”')],
  [T('“I’m glad it was you.”', '“这一路，幸好是你。”'), T('“Look. All those lights.”', '“你看，满江灯火。”')],
];
export const TALK_GONE = [
  [T('That laugh. You would know it anywhere.', '那一声笑，犹在耳边。')], [T('You almost called them today. You still know the number.', '今日，你差一点又拨了那个号码。')],
  [T('You are older now than they ever were.', '如今，你比当年的那个人，还要老了。')], [T('Nobody has walked beside you quite that way since.', '此后人海茫茫，再无人这样与你并肩。')],
];

// The phone is the one thing here that does not speak like a poem.
export const NOTES = [
  T('3 new messages', '3 条新消息'), T('Someone liked your photo', '有人赞了你的照片'), T('You won’t believe what just happened', '你绝对想不到刚刚发生了什么'), T('Your order is on its way', '你的快递正在派送'),
  T('Only 2 left in stock', '仅剩 2 件'), T('Your streak is about to end!', '你的连续打卡就要断了！'), T('The group chat is waiting for you', '群里有人 @你'), T('Trending near you', '附近的人都在看'), T('Are you still there?', '你还在吗？'),
];
export const FEED = [
  T('Wait for the end…', '一定要看到最后……'), T('You need to see this', '这个你必须看'), T('Nobody expected this', '谁都没想到'), T('Day 37 of trying', '坚持的第 37 天'), T('It’s 2 a.m.', '凌晨两点了'), T('Top 10 moments', '十大名场面'),
  T('Is this real?', '这是真的吗？'), T('Can’t stop watching', '根本停不下来'), T('One more', '再看一个'), T('Before you scroll…', '先别划走……'), T('Part 2 is wild', '第二集更离谱'), T('Okay, last one', '好了，最后一个'),
];

export const END = {
  head: T('A hundred steps, and where you looked', '一生百步，目光寄与谁'), step: T('1 step', '{n}步'), steps: T('{n} steps', '{n}步'), steps_two: T('{n} steps', '{n}步'), steps_few: T('{n} steps', '{n}步'),
  // What the hundred steps say, and then what we wanted to say all along.
  said_world: T('{w} steps for the scenery, {n} for {name}. The hills will be there next spring. The one who looked at them beside you may not.', '{w}步，予了山水；{n}步，予了{name}。青山年年都在；同看青山的人，不是。'),
  said_none: T('{w} steps for the scenery, and not one for {name}. The hills will be there next spring. The one who looked at them beside you may not.', '{w}步，予了山水；予{name}的，一步也没有。青山年年都在；同看青山的人，不是。'),
  said_gone: T('{w} steps for the scenery, {n} for {name}. The hills are still there. The one who looked at them beside you lives on in those few steps.', '{w}步，予了山水；{n}步，予了{name}。青山依旧在；同看青山的人，留在了那几步里。'),
  said_goneNone: T('{w} steps for the scenery. The hills are still there, and the one who once looked at them beside you, {name}, came along all the same.', '{w}步，予了山水。青山依旧在；曾与你同看青山的{name}，一直都在你心里。'),
  said_person: T('{n} of your steps went to {name}. The scenery can wait another year. The one beside you cannot.', '{n}步，你都予了{name}。山水可以改日再看，眼前人，不可以。'),
  said_goneMost: T('{n} of your steps went to {name}. They are a long way off now, and in every one of those steps you met again.', '{n}步，你都望着{name}。斯人虽远，目光所及，便是重逢。'),
  said_child: T('{n} steps went to watching the little one. All the growing up was done in the others.', '{n}步，你望着孩子。孩子却是在余下的那些步里，长大的。'),
  said_dream: T('{n} steps went towards one thing: {what}. Arrive or not, those steps are yours.', '{n}步，你朝着“{what}”走去。走得到，走不到，那几步都是你的。'),
  said_worry: T('{n} steps went to one worry: {what}. With every look it grew an inch.', '{n}步，你守着一桩心事：{what}。你看它一眼，它便长一寸。'),
  said_phone: T('For {n} steps your head was bowed. In those same steps the blossom opened, and fell.', '{n}步，你低着头。就在那几步里，花开过，也谢过。'),
  said_lure: T('{what}: {n} of your steps. In those same steps the blossom opened, and fell.', '{n}步，你忙着{what}。就在那几步里，花开过，也谢过。'),
  said_small: T('{n} steps stopped for small things by the road. When you think back on this life, it is mostly these that will come.', '{n}步，停在了人间小事上。日后想起这一生，想起的，多半是它们。'),
  life: T('In the end, a life is made of what you looked at.', '所谓一生，不过是你认真看过的那些。'), towers: T('While your head was bowed, {n} towers went up on the far bank.', '你低头的时候，对岸起了{n}座高楼。'),
  shares: { person: T('{name}', '{name}'), child: T('The little one', '小小的人'), dream: T('{dream}', '{dream}'), worry: T('{worry}', '{worry}'), phone: T('Your phone', '掌中手机'), coin: T('Chasing money', '逐利'), rider: T('Keeping pace with others', '争先'), game: T('One more round', '贪看棋局'), small: T('Small things', '人间小事'), world: T('The scenery', '看山看水') },
  metNear: T('{name} walked beside you all the way.', '{name}伴你，走完了全程。'), metLost: T('{name} walked with you until you were {age}.', '{name}伴你走到 {age} 岁。'), metGone: T('All the way along, you kept looking for {name}.', '一路上，你总在寻{name}的身影。'), metFar: T('{name} followed, a long way behind.', '{name}远远地，跟在你身后。'),
  sail: T('At {age} you watched the sail until there was only sky.', '{age} 岁，你望着那片帆，直到碧空尽处。'), sailed: T('At {age} the boat left. You were looking somewhere else.', '{age} 岁那年，船开走了。你的目光，在别处。'),
  phone: T('{yr} years with your head bowed. Nothing was painted here.', '有 {yr} 年，你低着头。此处，一笔未着。'), phone1: T('Head bowed, {yr} years', '低头，{yr} 年'),
  coin: T('{yr} years chasing money. Nothing was painted here.', '有 {yr} 年，你在逐利。此处，一笔未着。'), coin1: T('Chasing money, {yr} years', '逐利，{yr} 年'), rider: T('{yr} years keeping pace with others. Nothing was painted here.', '有 {yr} 年，你在争先。此处，一笔未着。'), rider1: T('Keeping pace with others, {yr} years', '争先，{yr} 年'),
  game: T('{yr} years over one more round. Nothing was painted here.', '有 {yr} 年，你在看一局下不完的棋。此处，一笔未着。'), game1: T('One more round, {yr} years', '观棋，{yr} 年'), passed: T('{n} times something called to you, and you let it pass.', '有{n}回，有声音唤你，你不曾跟去。'), passedOne: T('Once, something called to you, and you let it pass.', '有一回，有声音唤你，你不曾跟去。'),
  dream: T('At {age} you walked all the way up to it: {dream}.', '{age} 岁，你走到了它面前：{dream}。'), noDream: T('{dream}. You never did walk over to it.', '{dream}。你终究没有走过去。'),
  worry: T('{worry}: you looked, and it grew.', '{worry}：你望着它，它便生长。'), tree: T('The tree you planted at twenty, and all but forgot, has grown into a whole spring.', '二十岁种下的树，你几乎忘了。它却自己，长成了一整个春天。'),
  take: T('Draw one.', '且抽一支。'), openWall: T('See the wall', '去看那面墙'),
  alive: T('You are still here. What is still blank is yours to paint.', '你还在。余下的留白，由你落笔。'), ask: T('If these were your next ten years, what would you paint differently?', '倘若这便是往后十年，你愿改写哪一笔？'),
  choose: { person: T('More time with {name}', '多陪陪{name}'), personGone: T('Keep {name} in mind', '常念{name}'), dream: T('Set out: {dream}', '启程：{dream}'), phone: T('Look up more often', '少低头'), coin: T('Know when it is enough', '知足常乐'), rider: T('Walk at my own pace', '不与人争'), game: T('Leave after one game', '见好就收'), worry: T('Put the worry down', '放下心事'), small: T('Notice small things', '细看人间') },
  act: {
    person: T('Send {name} one line today. Perhaps:', '今日便给{name}捎句话。譬如：'), personMsg: T('You crossed my mind just now. How have you been?', '忽然想起你了。近来可好？'), personGone: T('Say their name aloud today, to someone who knew them.', '今日，找一个同样记得的人，说说旧事。'),
    dream: T('Give it ten minutes today. Not to finish. Only to begin.', '今日给它十分钟。不求做完，只求开始。'), phone: T('Tonight, let your phone sleep in another room.', '今夜，让手机睡在另一间屋里。'), coin: T('Write down one number: how much would be enough.', '写下一个数目：多少，便算够了。'),
    rider: T('Think of one thing you did that nobody saw, and that you are glad of.', '想一件无人知晓、你却暗自欢喜的事。'), game: T('Before the next game, decide when you will get up.', '下一局开始之前，先想好何时起身。'),
    worry: T('Put it on paper. Then write down one thing you can do about it this week.', '把它写在纸上。再写一件，这周便能做的事。'), small: T('On your next walk, look up five times.', '下回出门，抬头五次。'),
  },
  copy: T('Copy this line', '抄下这句话'), copied: T('Copied', '已抄下'), save: T('Keep my scroll', '带走这幅长卷'), again: T('Walk it again', '再走一遭'), free: T('Wander at leisure', '信步闲游'), done: T('What you wrote lives only on this page. Close it, and it is gone.', '你写下的字，只在这一页。合上，便散了。'),
  final: T('While you look away, it all goes on.', '你看不见的时候，一切仍在继续。'),
};

// Small things along the way. Nobody will tell you they are there. (Three of the Chinese lines are old poems: Yang Wanli's
// dragonfly, Bai Juyi's stove; the frog is Basho's.)
export const FINDS = {
  dandelion: T('One breath of wind, and they all set out into the world.', '风一来，它们便各奔天涯。'), butterfly: T('Did you dream of it, or did it dream of you?', '不知是你梦见了蝶，还是蝶梦见了你。'), nest: T('A thousand trips with mud in its beak, and nobody counting.', '衔泥千遍，从不计数。'),
  frog: T('One splash, and the old pond is quiet again.', '扑通一声，古池又静了。'), lotus: T('A flower does make a sound when it opens. A very small one.', '花开有声，只是极轻。'), dragonfly: T('The bud has barely opened, and already somebody is there.', '小荷才露尖尖角，早有蜻蜓立上头。'),
  fireflies: T('You held a handful of light like this, once.', '儿时，你也曾捧过这样一把光。'), buffalo: T('He is in no hurry. Neither is the buffalo.', '牧童不急，牛亦不急。'), deer: T('Your eyes met, and it did not run.', '四目相对，它没有逃。'),
  fox: T('A small fire, crossing the snow.', '一小团火，走过雪地。'), stove: T('It looks like snow tonight. Will you stay for a cup?', '晚来天欲雪，能饮一杯无？'), ducks: T('One small patch of open water. Room enough for two.', '冰只化开一小片，恰好容得下一双。'),
  kite: T('All this time, somebody has been holding the other end.', '线的那一头，一直有人牵着。'), swing: T('There was a year when you went that high.', '当年，你也荡过这样高。'), tea: T('Two cups. One of them is still warm.', '两盏茶，一盏尚温。'), cat: T('It has nowhere to be, and all day to be there.', '浮生半日，它哪儿也不去。'),
  dog: T('It has made up its mind to walk with you a while.', '它决意陪你走上一程。'), noodles: T('No feast that whole year was half as good.', '一碗热汤面，胜过那一年所有的筵席。'), music: T('Everyone else walked past. You stopped.', '人来人往，只有你停下来听。'), window: T('High up in the tower somebody leaned out, and waved. At you.', '高楼之上，有人凭栏，朝你招手。'),
  wheel: T('It turns whether or not you watch.', '你看与不看，它都在转。'), bell: T('It rang all those years. Today you looked up.', '它响了这许多年，今日，你才抬头。'), elders: T('Fifty years, and they still halve every orange.', '五十年风雨，一橘两分甜。'), geese: T('Nobody ever had to show them the way home.', '雁字回时，它们认得归路。'),
  fisher: T('Alone with the cold river, and waiting for nothing.', '独钓寒江，他什么也没有等。'), rabbit: T('Somebody made this an hour ago. You can still see their fingers.', '不知是谁堆的，手印还在。'), plum: T('Of the whole year, it chose the coldest week.', '最冷的几日，它独自开了。'), star: T('You looked up at exactly the right second.', '恰好那一瞬，你抬了头。'),
};

// What a long look at the scenery is called when it comes back as a light on the river. The hills are Guo Xi's, a
// painter of a thousand years ago: in spring they smile, in summer they drip, in autumn they dress up, in winter they sleep.
export const VIEWS = {
  cherry: T('Cherry blossom like low cloud', '樱花如云'), willow: T('Willows in the mist', '堤上烟柳'), pavilion: T('The pavilion on the water', '临水亭台'), moon: T('The moon bridge', '一弯拱桥'),
  city: T('Roofs behind roofs behind roofs', '千檐万瓦'), lotus: T('Lotus, all the way to the sky', '接天莲叶'), towers: T('Towers nobody saw being built', '不知何时盖起的高楼'), viaduct: T('A rainbow of stone', '长虹卧波'), horses: T('White horses, crossing', '白驹过隙'), market: T('The stalls and their smoke', '人间烟火'),
  village: T('A village under the hill', '山脚人家'), maple: T('Maples, red with frost', '霜叶红时'), pagoda: T('The far pagoda', '远处塔影'), covered: T('The bridge of wind and rain', '风雨廊桥'), pines: T('Snow on the pines', '松上积雪'),
  tree: T('The tree you planted', '你亲手种下的树'), roll: T('The years behind you', '身后的那些年'), birds: T('Birds, all going up at once', '一行飞鸟'),
  sun: [T('The morning sun', '朝阳初上'), T('High noon', '日正当空'), T('The last of the sun', '夕阳西下'), T('The moon', '明月在天')],
  sky: [T('A clear spring sky', '春日晴空'), T('Summer clouds like mountains', '夏云如峰'), T('A sky full of evening', '晚霞满天'), T('Stars, all of them', '满天星斗')],
  hills: [T('Spring hills, smiling', '春山如笑'), T('Summer hills, dripping green', '夏山如滴'), T('Autumn hills, in their finest', '秋山如妆'), T('Winter hills, asleep', '冬山如睡')],
  river: [T('The river at twenty', '二十岁的江水'), T('The river at forty', '四十岁的江水'), T('The river at sixty', '六十岁的江水'), T('The river by night', '寒江夜色')],
};

// The same small things, as a name on a lamp or a note on the scroll.
export const NAMES = {
  dandelion: T('Dandelion seeds', '风里蒲公英'), butterfly: T('Two butterflies', '一双蝴蝶'), nest: T('A swallow’s nest', '檐下燕巢'), frog: T('A frog in the pond', '池中青蛙'), lotus: T('A lotus, opening', '初开的荷'), dragonfly: T('A dragonfly at rest', '荷上蜻蜓'),
  fireflies: T('Fireflies', '点点流萤'), buffalo: T('A boy on a buffalo', '牛背牧童'), deer: T('A deer in the trees', '林间小鹿'), fox: T('A fox in the snow', '雪中赤狐'), stove: T('A little clay stove', '红泥小火炉'), ducks: T('A pair of ducks', '一双鸳鸯'),
  kite: T('A kite on its string', '一线纸鸢'), swing: T('A swing', '一架秋千'), tea: T('Two cups of tea', '两盏清茶'), cat: T('A cat on a wall', '墙头闲猫'), dog: T('A dog for company', '同行的狗'), noodles: T('Hot noodles', '一碗热汤面'),
  music: T('A street musician', '街边琴声'), window: T('A wave from a tower', '楼上招手人'), wheel: T('The old water wheel', '咿呀水车'), bell: T('The pagoda bell', '塔上古钟'), elders: T('One orange, two people', '分橘的老人'), geese: T('Geese going home', '南飞的雁'),
  fisher: T('A man fishing', '寒江钓者'), rabbit: T('A snow rabbit', '一只雪兔'), plum: T('Plum blossom', '雪里梅花'), star: T('A shooting star', '一颗流星'),
};

// What you notice, word by word: a poem by Wumen Huikai, eight hundred years old. The small things in
// walking order, seven to a line.
export const POEM = [
  { line: '春有百花秋有月', ids: ['dandelion', 'kite', 'swing', 'butterfly', 'tea', 'cat', 'nest'] },
  { line: '夏有凉风冬有雪', ids: ['frog', 'dog', 'lotus', 'noodles', 'window', 'dragonfly', 'music'] },
  { line: '若无闲事挂心头', ids: ['fireflies', 'wheel', 'buffalo', 'geese', 'bell', 'elders', 'deer'] },
  { line: '便是人间好时节', ids: ['fox', 'rabbit', 'stove', 'plum', 'star', 'fisher', 'ducks'] },
];
export const WORDS = Object.fromEntries(POEM.flatMap((p, i) => p.ids.map((id, k) => [id, { i, k, ch: p.line[k] }])));
export const VERSE = [
  T('Spring has its hundred flowers, and autumn has its moon.', '春有百花秋有月'),
  T('Summer has its cool wind, and winter has its snow.', '夏有凉风冬有雪'),
  T('If no idle worry hangs upon your heart,', '若无闲事挂心头'),
  T('every season is the best season of your life.', '便是人间好时节'),
];
export const ALL = { UI, TITLES, LINES, TALK, TALK_GONE, NOTES, FEED, END, FINDS, VIEWS, NAMES, VERSE };
