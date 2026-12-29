// Every small thing you notice is one word of a poem: four lines, one for each season. Your words hang on the
// wall and are stamped into the scroll at the end; where you walked past, there is an empty square.
import { POEM, VERSE, WORDS, say } from './text.js';

export function createVerse(G) {
  const V = { on: false, wait: 0, done: 0 };
  V.has = (i) => POEM[i].ids.filter((id) => G.finds.list.find((f) => f.id === id)?.found).length;
  V.reset = () => { V.wait = 0; };
  // Something was noticed: its word is yours from now on. The seventh word finishes the line.
  V.found = (f) => { const w = WORDS[f.id], all = V.has(w.i) === 7; G.ui.verse(w.i, f.id, all); if (all) { V.done = w.i; V.wait = 4.2; } return all; };
  V.update = (dt) => { if (V.on && V.wait > 0 && (V.wait -= dt) <= 0) { G.sound.line(); G.gust = 1; G.captions.center(say(VERSE[V.done]), 5.4, { key: 'verse' }); } };
  return V;
}
