// The screenshot scenes behind ?shot=<name>. Each loads a sample build into a real job, runs the
// real simulation forward for a fixed time (or until something it waits for happens), and stops
// on that frame, so every screenshot is the game's own code at a moment a player would see.
import { LEVELS } from './levels.js';
import { cinderRover, gullyTruss, kilnWreckingBall, lobRocketStone } from './samples.js';

const STEP = 1 / 60;
const levelIndex = (key) => LEVELS.findIndex((l) => l.key === key);

function run(game, seconds, paint, until = null, after = 14) {
  game.state.cameraSnap = true;
  const frames = Math.round(seconds / STEP);
  for (let f = 0; f < frames; f++) {
    game.update(STEP);
    if (frames - f <= 26) paint();
    if (until && until(game.state)) {
      for (let k = 0; k < after; k++) { game.update(STEP); if (after - k <= 26) paint(); }
      return;
    }
  }
}

const SCENES = {
  /** Old Kiln: the wrecking ball has just gone through the tower, which is coming apart. */
  collapse(game, hud, paint) {
    game.startLevel(levelIndex('wreck'));
    game.loadBuild(kilnWreckingBall());
    game.pickTool('rope');
    game.startTest();
    run(game, 6, paint, (s) => s.sim.stats.snapped >= 2, Number(new URLSearchParams(window.location.search).get('after') ?? 40));
    hud.showResult(null);
  },
  /** Rustgully: the Mule halfway over a Warren truss, stress view on. */
  bridge(game, hud, paint) {
    game.startLevel(levelIndex('gully'));
    game.loadBuild(gullyTruss());
    game.pickTool('wood');
    game.state.stressView = true;
    game.startTest();
    run(game, 3.6, paint);
  },
  /** Quarry Lob: the rocket stone at the top of its arc, clearing the wall. */
  flight(game, hud, paint) {
    game.startLevel(levelIndex('lob'));
    game.loadBuild(lobRocketStone());
    game.pickTool('rocket');
    game.state.camera.cam.follow = false;
    game.startTest();
    run(game, 0.84, paint);
  },
  /** Rustgully, done: the crate is at the flag and the job card shows the stars. */
  result(game, hud, paint) {
    game.startLevel(levelIndex('gully'));
    game.loadBuild(gullyTruss());
    game.startTest();
    run(game, 12, paint, (s) => s.result !== null);
  },
  /** Cinder Ridge in the editor: the rover drawn in the build bay, a beam being placed. */
  build(game, hud, paint) {
    game.startLevel(levelIndex('rover'));
    game.loadBuild(cinderRover());
    game.pickTool('steel');
    game.pointerDown(270, 566, 0);
    game.pointerMove(330, 500);
    paint();
  },
};

export function stageShot(name, game, hud, paint) {
  (SCENES[name] ?? SCENES.collapse)(game, hud, paint);
}

export const SHOT_NAMES = Object.keys(SCENES);
