// Boot and the loop: the yard advances in fixed 1/60 s steps (catching up after a slow frame,
// dropping a long stall), and the renderer paints the current frame. ?shot=<name> stages one of
// the screenshot scenes instead (see screenshot-scenes.js) and sets window.__shotReady once it is painted.
import { PHYS } from './config.js';
import { createAudio } from './audio.js';
import { createGame } from './game.js';
import { bindInput } from './input.js';
import { createRenderer } from './render/renderer.js';
import { createHud } from './ui/hud.js';
import { stageShot } from './screenshot-scenes.js';

const canvas = document.getElementById('yard');
const renderer = createRenderer(canvas);
const audio = createAudio();
let game = null;
const hud = createHud({
  pickTool: (t) => game.pickTool(t),
  pickLevel: (i) => game.startLevel(i),
  toggleTest: () => game.toggleTest(),
  clear: () => game.clear(),
  undo: () => game.undo(),
  openBoard: () => game.openBoard(),
  toggleStress: () => game.toggleStress(),
  retry: () => game.retry(),
  next: () => game.next(),
  keepBuilding: () => game.keepBuilding(),
});
let storage = null;
try { storage = window.localStorage; } catch { storage = null; }
game = createGame({ hud, audio, storage });

renderer.resize();
window.addEventListener('resize', () => renderer.resize());
bindInput(canvas, renderer, game);

const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(shot, game, hud, () => renderer.draw(game.frame()));
  renderer.draw(game.frame());
  requestAnimationFrame(() => { renderer.draw(game.frame()); window.__shotReady = true; });
} else {
  game.startLevel(0);
  game.openBoard();
  let last = performance.now(), carry = 0;
  const loop = (now) => {
    carry += Math.min(0.25, (now - last) / 1000);
    last = now;
    while (carry >= PHYS.step) { game.update(PHYS.step); carry -= PHYS.step; }
    renderer.draw(game.frame());
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
