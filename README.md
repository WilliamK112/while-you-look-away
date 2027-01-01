# While You Look Away · 看不见的时候

![Someone in a blue robe under a red umbrella walks on a river, past a red pavilion, towards a stone bridge and a low red sun. At the edges, where nobody is looking, the picture fades to grey ink.](docs/cover.jpg)

You step into a flat Chinese ink painting, it opens into a place you can walk through, and you walk through one life. Colour comes to whatever you look at and leaves whatever you don't.

**[Open it in your browser](https://williamk112.github.io/while-you-look-away/)**. A walk takes about four minutes, longer if you explore. Headphones recommended.

## What happens

The river is a life: a spring village at twenty, an old walled city in summer rain at forty, an autumn town at sixty, a frozen lake at eighty. You can walk on the water, up the banks, through the villages and over the bridges.

- **Someone you love** walks beside you under a red umbrella. If you never look at them, they fall behind.
- **The thing you keep putting off** is a golden paper crane. It waits up a bank or on top of a bridge, so you have to leave the road to reach it.
- **A worry** is a crow. The longer you look at it, the more of them there are.
- **Four things steal your years:** your phone, three gold coins that roll away, a rider who calls that everybody else is ahead, and a game of Go that never ends. Keep watching and the years go by. While you look down at the phone, a modern city grows on the far bank. The phone and that city are the only modern things in this world, on purpose.
- **A small child** joins you, runs ahead to show you things, and is taller every time you look back. One day there is a boat.
- **A tree** you planted at twenty grows only while you aren't watching.
- **Twenty-eight small things** are waiting along the way: a frog, a fox in the snow, two old people sharing an orange. A red ring closes round what you notice. You keep it as a small painting, with a seal that carries one character of a poem: *Spring has its hundred flowers, and autumn has its moon. Summer has its cool wind, and winter has its snow. If no idle worry hangs upon your heart, every season is the best season of your life.* (Wumen, Song dynasty)
- **A white wall** shows what you found, and pale sketches of what you walked past.
- **Time** rolls the painting up behind you, and the river runs one way. You can look back for as long as you like. If you walk back, every step is harder than the last, until the current carries you to where you turned round.

At the end the tree comes into flower in one night, and everyone and everything you really looked at stands up out of the paper to see you off. You walk on towards the reeds. The view drifts out behind you, and for the first time you see yourself, already turning to gold, a little more with every step. From then on there is no way back. When nothing of you is left, the view rises from the place where you went, the great roll opens by itself, and your whole life stands up again behind it. Among the people who came there is one blank, in the shape of you. Last, the walk is laid out as one long scroll, coloured only where you looked. Under it, your walk is counted as a hundred steps: so many for the scenery, so many for the person you love. It asks what you would paint differently if these were your next ten years. Draw a bamboo slip, and it gives you one small thing to do today. You can keep your scroll as a picture. An optional attention report compares your painted scroll with the same scene in full colour and displays estimated viewing and interaction time by season. It uses in-game camera direction and interaction state, not eye tracking.

The story is told in pictures first, so it can be followed without reading: a red umbrella, a golden crane, a crow, a child who grows up. The words come in English, 中文, Español, Français, Português, Deutsch, 日本語, 한국어, العربية and हिन्दी. Each line was rewritten for its language by an AI rather than translated word for word. Native speakers have not checked them yet; corrections are welcome in `docs/js/lang/`.

There is one large red seal to press on the first page. On the way you can ask time to let go of you (F, the slip in the corner, or the button on the wall). That leaves out the clock, everything that steals time, the worry and the ending, so you can explore all four seasons and look for the small things. Ask again, and time runs on.

## Controls

| | Walk | Look | Let go (of the phone, and the others) |
|---|---|---|---|
| Computer | W A S D, Shift to run | mouse | click, or space |
| Phone or tablet | left thumb | right thumb | tap |
| VR headset | left stick, or hold the trigger; with bare hands, hold a pinch | turn your head, right stick to turn further | trigger, or pinch |

You walk where you look. Only at the very end, once you see yourself from behind, does the view let go of your feet: W leads on and S leads back, whichever way you turn it. F lets time go, or takes its hand again. V puts a headset on, also in the middle of the walk. Tab or Esc pauses and shows your wall. M turns the sound off and on.

In a headset, open the page in its own browser, point at the red seal, and pull the trigger or pinch: the painting opens around you, and you walk where you face. The headset mode is built in but has not been tested on a real headset yet.

## Your answers

You can type a name, a thing you keep putting off and a worry, or skip all three. The piece never sends or stores what you type: it lives on the open page and is gone when you close or reload it. Your words leave the page only if you save your scroll or copy a message. If an answer suggests that someone may hurt themselves, a helpline is shown first, and the ending changes: nobody fades away.

## Run it yourself

There is nothing to install or build. With Node 18 or newer:

```
node server.js
```

Then open http://localhost:3001. You need an internet connection, because three.js and the fonts load from a public address (jsDelivr).

## How it is made

Plain JavaScript modules with three.js, WebXR, GLSL shaders and the Web Audio API. There are no 3D model or sound files: the mountains, trees, houses, people, ink, music and every sound are made by code while you watch. There are three picture files, all made with the piece itself: `docs/seen.jpg` holds small paintings of the things you can notice, `docs/unseen.jpg` holds the ink sketches of the same things for the wall, and `docs/cover.jpg` is a still for this page. The fonts are Cormorant Garamond, Noto Serif SC and Ma Shan Zheng, all under the SIL Open Font License.

`docs/` is the whole website, served as it is. `docs/js/main.js` is the way in, `docs/js/text.js` holds every line of text in English and Chinese, `docs/js/lang/` the other eight languages, and `docs/js/config.js` holds the seasons and their colours.

Concept and creative direction: William Kang. Implementation assisted by [Claude Code](https://claude.com/claude-code) and OpenAI Codex, including the final koi animation, ink seal, and attention report.
