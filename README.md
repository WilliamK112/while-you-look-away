# While You Look Away

![A framed photograph of someone waving at a sunset, on a stone pedestal in a dark room](docs/cover.jpg)

An interactive 3D piece about attention. What you look at stands still; what you look away from ages.

**[Open it in your browser](https://williamk112.github.io/while-you-look-away/)**. It takes about six minutes, or three in the quick version. Headphones recommended.

You stand in a dark room among six things: a photograph of someone you'd like to talk to more, a lantern for something you keep putting off, a worry, a phone, a seed and, at your feet, a candle. You can never face all of them at once. Over three acts, at twenty, forty and seventy, you choose. What fades can come back, but only with a seam of gold. At the end your own gaze is drawn as a map of that life and played back as a few seconds of music.

## Controls

| | Look around | Choose |
|---|---|---|
| Computer | drag, or arrow keys | click, or space |
| Phone | move the phone, or drag | tap |
| VR or AR headset | turn your head and body | trigger, or pinch |

M turns the sound off and on. The headset mode is built in but has not been tested on a real headset yet.

## Your answers

The full version asks five short questions and the quick version one. You can skip any of them. The piece never sends or stores what you type, and clears it at the end. Your words leave the page only if you take them with you, for example in a calendar reminder you choose to save. If an answer suggests that someone may hurt themselves, a helpline is shown first.

## Run it yourself

There is nothing to install or build. With Node 18 or newer:

```
node server.js
```

Then open http://localhost:3001. You need an internet connection, because three.js loads from a public address (jsDelivr).

## How it is made

Plain JavaScript modules with three.js, WebXR, GLSL shaders and the Web Audio API. The piece loads no image, 3D model or sound files: the photograph, the lantern, the tree, the gold seams and every sound are made by code while you watch.

`docs/` is the whole website, served as it is. `docs/js/main.js` is the way in, and most of the timing and text is in `docs/js/config.js`.

Made with [Claude Code](https://claude.com/claude-code), an AI coding agent.
