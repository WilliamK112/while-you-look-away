# While You Look Away · 看不见的时候

![Someone in a blue robe under a red umbrella walks on a river towards a stone bridge. At the edges, where nobody is looking, the picture fades to grey ink.](docs/cover.jpg)

You step into a flat Chinese ink painting, it opens into a place you can walk through, and you walk through one life. Colour comes to whatever you look at and leaves whatever you don't.

**[Open it in your browser](https://williamk112.github.io/while-you-look-away/)**. A walk takes about four minutes. Headphones recommended.

## What happens

The river is a life: spring at twenty, summer at forty, autumn at sixty, winter at eighty. You can walk on the water, up the banks, through the village and over the bridges.

- **Someone you love** walks beside you under a red umbrella. If you never look at them, they fall behind.
- **The thing you keep putting off** is a golden paper crane. It waits up a bank or on top of a bridge, so you have to leave the road to reach it.
- **A worry** is a crow. The longer you look at it, the more of them there are.
- **Your phone** buzzes. Pick it up and the years go by.
- **A small child** joins you, runs ahead to show you things, and is taller every time you look back. One day there is a boat.
- **A tree** you planted at twenty grows only while you aren't watching.
- **Sixteen small things** are waiting along the way: a kite, a cat on a wall, two old people sharing an orange. A red ring closes round what you notice, and it goes into your scroll as a small painting.
- **Time** rolls the painting up behind you. You can look back, but you can't go back.

At the end you turn round, and everyone and everything you really looked at is standing under your tree. Then the world goes flat again: it becomes a painting with you in it, and unrolls into one long scroll, coloured only where you looked. You can save it as a picture.

The story is told in pictures first, so it can be followed without reading: a red umbrella, a golden crane, a crow, a child who grows up. The words come in English, 中文, Español, Français, Português, Deutsch, 日本語, 한국어, العربية and हिन्दी. The translations were written by an AI and have not been checked by native speakers yet; corrections are welcome in `docs/js/lang/`.

"Wander freely" leaves out the clock, the phone and the worry, so you can explore all four seasons and look for the small things.

## Controls

| | Walk | Look | Put the phone down |
|---|---|---|---|
| Computer | W A S D, Shift to run | mouse | click, or space |
| Phone or tablet | left thumb | right thumb | tap |
| VR headset | left stick, or hold the trigger | turn your head, right stick to turn further | trigger |

Esc pauses. M turns the sound off and on. The headset mode is built in but has not been tested on a real headset yet.

## Your answers

You can type a name, a thing you keep putting off and a worry, or skip all three. The piece never sends or stores what you type: it lives on the open page and is gone when you close or reload it. Your words leave the page only if you save your scroll or copy a message. If an answer suggests that someone may hurt themselves, a helpline is shown first.

## Run it yourself

There is nothing to install or build. With Node 18 or newer:

```
node server.js
```

Then open http://localhost:3001. You need an internet connection, because three.js and the fonts load from a public address (jsDelivr).

## How it is made

Plain JavaScript modules with three.js, WebXR, GLSL shaders and the Web Audio API. There are no image, 3D model or sound files: the mountains, trees, houses, people, ink, music and every sound are made by code while you watch. The one picture file, `docs/cover.jpg`, is a still for this page. The fonts are Cormorant Garamond, Noto Serif SC and Ma Shan Zheng, all under the SIL Open Font License.

`docs/` is the whole website, served as it is. `docs/js/main.js` is the way in, `docs/js/text.js` holds every line of text in English and Chinese, `docs/js/lang/` the other eight languages, and `docs/js/config.js` holds the seasons and their colours.

Made with [Claude Code](https://claude.com/claude-code), an AI coding agent.
