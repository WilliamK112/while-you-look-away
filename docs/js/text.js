// Every line of copy, in English and Chinese. {name}, {dream} and {worry} are what you typed.
import { fill } from './util.js';

const saved = (() => { try { return localStorage.getItem('wylw-lang'); } catch { return null; } })();
const asked = new URLSearchParams(location.search).get('lang');
export const lang = { now: asked || saved || (/^zh/i.test(navigator.language || '') ? 'zh' : 'en') };
export function setLang(l) { lang.now = l; try { localStorage.setItem('wylw-lang', l); } catch { /* private window */ } document.documentElement.lang = l === 'zh' ? 'zh-CN' : 'en'; }
const T = (en, zh) => ({ en, zh });
export const say = (x, vars = {}) => fill(typeof x === 'string' ? x : x[lang.now] ?? x.en, vars);

export const UI = {
  eyebrow: T('A walk through one life', '走过一生的画'), title: T('While You Look Away', '看不见的时候'),
  sub: T('You are inside a painting. Wherever you look, colour comes. Wherever you don’t, it fades.', '你走在一幅水墨画里。你看哪里，哪里就有颜色；你不看的地方，会慢慢褪掉。'),
  who: T('Who walks beside you?', '谁陪你一起走？'), whoPh: T('A name', '一个名字'), whoDef: T('someone you love', '你爱的人'),
  gone: T('This person is no longer with us', '这个人已经不在了'),
  dream: T('What do you keep putting off?', '你一直拖着没做的事？'), dreamPh: T('Learn piano, call home…', '学钢琴，给家里打电话……'), dreamDef: T('The thing I keep putting off', '那件一直没做的事'),
  worry: T('What weighs on you?', '你最近在担心什么？'), worryPh: T('A few words', '几个字就好'), worryDef: T('Something I can’t stop thinking about', '一件放不下的事'),
  begin: T('Step into the painting', '走进画里'), free: T('Wander freely', '自由漫步'), about: T('about 4 minutes', '约 4 分钟'), nolimit: T('no time, all four seasons', '不限时，四季都能走'),
  private: T('Everything is optional. Nothing you type is stored or sent.', '都可以不填。你写的字不会保存，也不会发送。'),
  vr: T('Enter VR', '进入 VR'), seated: T('Seated', '坐着玩'), motion: T('Less motion', '减少晃动'), sound: T('Sound', '声音'), exit: T('Leave', '离开'),
  keys: T('W A S D to walk · mouse to look · Shift to run · click to put the phone down', 'W A S D 走路 · 鼠标看四周 · Shift 跑 · 点击放下手机'),
  keysTouch: T('Left thumb walks · right thumb looks · tap to put the phone down', '左手拇指走路 · 右手拇指看 · 点一下放下手机'),
  paused: T('Paused. Time is waiting for you.', '已暂停。时间在等你。'), resume: T('Keep walking', '继续走'), unroll: T('Unroll my scroll', '展开我的长卷'), pause: T('Pause', '暂停'), small: T('Small things', '小东西'),
  crisis: T('If you’re having thoughts of hurting yourself, you don’t have to carry it alone.', '如果你有伤害自己的念头，请不要一个人扛着。'),
  crisisSub: T('In the US, call or text 988. Elsewhere: findahelpline.com', '中国大陆可拨打 12356，美国可拨打 988，其他地区见 findahelpline.com'), cont: T('Continue', '继续'),
  loading: T('one moment', '请稍等'),
};

export const HAN = ['春', '夏', '秋', '冬'];
export const TITLES = [
  T('Twenty. Everything is still ahead.', '二十岁。一切都还在前面。'), T('Forty. Everything at once.', '四十岁。什么都赶在一起。'),
  T('Sixty. The light turns gold.', '六十岁。光变成了金色。'), T('Eighty. What’s left is what you looked at.', '八十岁。剩下的，都是你认真看过的。'),
];

export const LINES = {
  look: T('Look around. Colour comes to wherever you look.', '看看四周。你看向哪里，哪里就有颜色。'),
  walk: T('W A S D to walk. You can go anywhere.', '按 W A S D 走路，哪里都能去。'), walkTouch: T('Drag on the left to walk, on the right to look.', '左边拖动走路，右边拖动看四周。'), walkXR: T('Left stick to walk, right stick to turn.', '左摇杆走路，右摇杆转身。'),
  person: T('{name} walks with you. Look at them now and then, or they fall behind.', '{name}陪你一起走。要常看看 TA，不然会落在后面。'),
  absent: T('{name} isn’t here any more. You can still look.', '{name}已经不在了。但你还是可以看看 TA。'),
  behind: T('{name} is falling behind.', '{name}落在后面了。'), stopped: T('{name} has stopped walking.', '{name}停下来，不走了。'), taken: T('{name} is part of the past now.', '{name}留在了过去。'),
  back: T('You came back for {name}.', '你回头来找{name}了。'), rain: T('There is room for two under it.', '一把伞，够两个人。'),
  roll: T('Time rolls up behind you. You can look back. You can’t go back.', '时间在你身后卷起来。可以回头看，不能回头走。'),
  dream: T('{dream}. Keep looking at it, and walk towards it.', '{dream}。一直看着它，朝它走过去。'), dreamFly: T('It flies off when you look away.', '你一走神，它就飞了。'),
  dreamDone: T('You reached it. {dream}.', '你走到了。{dream}。'), dreamLost: T('{dream}. It’s still out there.', '{dream}。它还在那里。'),
  worry: T('{worry}', '{worry}'), worryGrow: T('The more you look at it, the more of it there is.', '你越盯着它，它就越多。'), worryEase: T('You looked at something else, and it let go a little.', '你去看别的东西，它就松开了一点。'),
  phone: T('Your phone.', '你的手机。'), down: T('You looked down for {sec} seconds. {yr} years went by.', '你低头看了 {sec} 秒，{yr} 年过去了。'), down1: T('You looked down for a moment. A year went by.', '你低头看了一会儿，一年过去了。'), putDown: T('Click to put it down.', '点一下，放下它。'), putDownXR: T('Pull the trigger to put it down.', '扣扳机，放下它。'),
  seed: T('You planted a tree here. It only grows while you’re not watching.', '你在这里种下一棵树。你不看它的时候，它才长。'), seedGrown: T('The tree you planted.', '你种的那棵树。'),
  lamps: T('Every light on this river is something you looked at.', '江上每一盏灯，都是你认真看过的东西。'), few: T('A few lights. You looked at so many things, and so few of them for long.', '灯不多。你看过很多东西，但很少好好看。'),
  turn: T('Turn around.', '回头看看。'), shore: T('This is as far as the painting goes. Pause to unroll your scroll.', '画到这里就是尽头。按暂停，可以展开你的长卷。'), all: T('This is where you walked.', '这是你走过的路。'),
  found: T('Small things found: {n} of {m}', '发现的小东西：{n} / {m}'),
};

// What the one beside you says, if you look at them long enough.
export const TALK = [
  [T('“Race you to the bridge.”', '“看谁先到桥那边。”'), T('“You walk too fast. You always did.”', '“你走得太快了，老是这样。”')],
  [T('“Did you eat today?”', '“你今天吃饭了吗？”'), T('“You’re here, but you’re not here.”', '“你人在这里，心不在。”')],
  [T('“Do you remember the kite?”', '“还记得那只风筝吗？”'), T('“Slow down. The light is good.”', '“走慢点，这会儿的光真好。”')],
  [T('“I’m glad it was you.”', '“还好是你。”'), T('“Look. All those lights.”', '“你看，这么多灯。”')],
];
export const TALK_GONE = [
  [T('You still know the sound of that laugh.', '你还记得那个笑声。')], [T('You almost called them today.', '你今天差点拨了那个号码。')],
  [T('You are older now than they ever were.', '你现在比 TA 那时候还老了。')], [T('Nobody walks beside you the way they did.', '再没有人像 TA 那样陪你走。')],
];

export const NOTES = [
  T('3 new messages', '3 条新消息'), T('Someone liked your photo', '有人赞了你的照片'), T('You won’t believe what just happened', '你绝对想不到刚刚发生了什么'), T('Your order is on its way', '你的快递正在派送'),
  T('Only 2 left in stock', '仅剩 2 件'), T('Your streak is about to end!', '你的连续打卡就要断了！'), T('The group chat is waiting for you', '群里有人 @你'), T('Trending near you', '附近的人都在看'), T('Are you still there?', '你还在吗？'),
];
export const FEED = [
  T('Wait for the end…', '一定要看到最后……'), T('You need to see this', '这个你必须看'), T('Nobody expected this', '谁都没想到'), T('Day 37 of trying', '坚持的第 37 天'), T('It’s 2 a.m.', '凌晨两点了'), T('Top 10 moments', '十大名场面'),
  T('Is this real?', '这是真的吗？'), T('Can’t stop watching', '根本停不下来'), T('One more', '再看一个'), T('Before you scroll…', '先别划走……'), T('Part 2 is wild', '第二集更离谱'), T('Okay, last one', '好了，最后一个'),
];

export const END = {
  head: T('This is where your attention went.', '这一生，你看了什么。'),
  shares: { person: T('{name}', '{name}'), dream: T('{dream}', '{dream}'), worry: T('{worry}', '{worry}'), phone: T('Your phone', '手机'), small: T('Small things', '路上的小东西'), world: T('Just looking', '看看风景') },
  metNear: T('{name} walked beside you all the way.', '{name}一路陪你走到了最后。'), metLost: T('{name} walked with you until {age}.', '{name}陪你走到 {age} 岁。'), metGone: T('You kept looking for {name}.', '你一直在看{name}。'), metFar: T('{name} followed a long way behind.', '{name}远远地跟在后面。'),
  phone: T('{yr} years on your phone. Nothing is painted here.', '有 {yr} 年在看手机。这里什么都没画上。'), dream: T('At {age} you reached it: {dream}.', '{age} 岁，你走到了它面前：{dream}。'), noDream: T('{dream}. You never walked up to it.', '{dream}。你一直没走过去。'),
  worry: T('{worry}: you looked, and it grew.', '{worry}：你盯着它，它就长大。'), tree: T('You planted a tree at twenty and mostly forgot it. It did fine.', '二十岁种的那棵树，你几乎忘了它。它自己长得很好。'),
  ask: T('If this were the next ten years, which would you change?', '如果这是接下来的十年，你想改哪一样？'),
  choose: { person: T('More time with {name}', '多陪{name}'), personGone: T('Remember {name}', '多想想{name}'), dream: T('Start: {dream}', '去做：{dream}'), phone: T('Less phone', '少看手机'), worry: T('Let the worry go', '放下担心'), small: T('Notice more', '多看看周围') },
  act: {
    person: T('Send {name} one line today. For example:', '今天就给{name}发一句话。比如：'), personMsg: T('I was just thinking of you. How are you?', '刚刚想到你了，最近怎么样？'), personGone: T('Say their name out loud today, to someone who knew them.', '今天，跟一个认识 TA 的人聊聊 TA。'),
    dream: T('Give it ten minutes today. Not to finish it. To start.', '今天给它十分钟。不用做完，先开始。'), phone: T('Tonight, leave your phone in another room.', '今晚，把手机放在另一个房间。'),
    worry: T('Write it down, then write one thing you can do about it this week.', '把它写下来，再写一件这周能做的事。'), small: T('On your next walk, look up five times.', '下次出门，抬头看五次。'),
  },
  copy: T('Copy the message', '复制这句话'), copied: T('Copied', '已复制'), save: T('Save your scroll', '保存你的长卷'), again: T('Walk again', '再走一次'), free: T('Wander freely', '自由漫步'), done: T('What you typed lives only on this page. Close it and it’s gone.', '你写的字只留在这一页，关掉就没了。'),
  final: T('While you look away, it all keeps going.', '你看不见的时候，一切都还在继续。'),
};

// Small things along the way. Nobody will tell you they are there.
export const FINDS = {
  kite: T('Somebody is holding the other end.', '线的那一头，有人牵着。'), swing: T('You used to go that high.', '你也荡过那么高。'), tea: T('Two cups. One is still warm.', '两杯茶，有一杯还热着。'), cat: T('It has nowhere to be.', '它哪儿也不急着去。'),
  dog: T('It has decided to walk with you.', '它决定陪你走一段。'), noodles: T('The best meal of that whole year.', '那一年最好吃的一顿。'), music: T('Everyone else walked past.', '别人都走过去了。'), window: T('Somebody else is working late, too.', '也有人和你一样，还没下班。'),
  wheel: T('It turns whether or not you watch.', '你看不看，它都在转。'), bell: T('It rang all those years. You just looked up.', '它响了这么多年，你第一次抬头。'), elders: T('Fifty years, and one orange.', '五十年了，分吃一个橘子。'), geese: T('They know where home is.', '它们知道家在哪里。'),
  fisher: T('He isn’t waiting for anything.', '他什么也没在等。'), rabbit: T('Somebody made this an hour ago.', '不知是谁刚堆好的。'), plum: T('It flowers in the coldest week.', '它偏在最冷的时候开。'), star: T('You looked up at the right second.', '你刚好在那一秒抬头。'),
};

// What a long look at the scenery is called when it comes back as a light on the river.
export const VIEWS = {
  cherry: T('Cherry blossom', '樱花'), willow: T('The willows', '岸边的柳树'), pavilion: T('The pavilion on the water', '水边的亭子'), moon: T('The moon bridge', '那座拱桥'),
  city: T('Windows still lit', '还亮着灯的窗'), lotus: T('Lotus', '荷花'), viaduct: T('The long bridge', '高高的铁路桥'), train: T('A train going somewhere', '一列开过去的火车'), market: T('The stalls', '路边的小摊'),
  village: T('The village', '山脚下的村子'), maple: T('Red maples', '红了的枫树'), pagoda: T('The pagoda', '远处的塔'), covered: T('The covered bridge', '那座风雨桥'), pines: T('Snow on the pines', '松树上的雪'),
  tree: T('The tree you planted', '你种的那棵树'), roll: T('What was behind you', '身后的那些年'), birds: T('Birds going up', '飞起来的鸟'),
  sun: [T('The morning sun', '早上的太阳'), T('Noon', '正午'), T('The last of the sun', '落日'), T('The moon', '月亮')],
  sky: [T('A spring sky', '春天的天'), T('Summer clouds', '夏天的云'), T('Evening light', '傍晚的光'), T('Stars', '星星')],
  hills: [T('Blue hills', '青山'), T('Hills after rain', '雨后的山'), T('Hills at dusk', '黄昏的山'), T('Hills under snow', '雪山')],
  river: [T('The river, twenty', '二十岁的江水'), T('The river, forty', '四十岁的江水'), T('The river, sixty', '六十岁的江水'), T('Dark water', '夜里的江水')],
};

// The same small things, as a name on a lamp or a note on the scroll.
export const NAMES = {
  kite: T('A kite', '一只风筝'), swing: T('A swing', '一架秋千'), tea: T('Two cups of tea', '两杯茶'), cat: T('A cat on a wall', '墙上的猫'), dog: T('A dog', '一条狗'), noodles: T('A bowl of noodles', '一碗面'),
  music: T('Someone playing', '有人在拉琴'), window: T('One lit window', '一扇亮着的窗'), wheel: T('The water wheel', '水车'), bell: T('A temple bell', '一口钟'), elders: T('One orange, two people', '两个人，一个橘子'), geese: T('Geese going home', '南飞的雁'),
  fisher: T('A man fishing', '钓鱼的人'), rabbit: T('A snow rabbit', '一只雪兔'), plum: T('Plum blossom', '梅花'), star: T('A shooting star', '一颗流星'),
};
