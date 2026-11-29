// The screenshot scenes behind ?shot=<name>. Each loads a sample build into a real job, runs the
// real simulation forward for a fixed time (or until something it waits for happens), and stops
// on that frame, so every screenshot is the game's own code at a moment a player would see.
import { LEVELS } from './levels.js';
import { cinderRover, gullyBareDeck, gullyTruss, kilnWreckingBall, lobRocketStone } from './sample-builds.js';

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
    // Frame the crane, the ball's whole drop-and-swing trace and the breaking tower together.
    game.state.camera.cam.follow = false;
    Object.assign(game.state.camera.cam, { x: 975, y: 420, zoom: 1.28 });
  },
  /** Rustgully, the cheap way: a bare deck gives under the Mule, stress view on, parts snapping. */
  failure(game, hud, paint) {
    game.startLevel(levelIndex('gully'));
    game.loadBuild(gullyBareDeck());
    game.pickTool('road');
    game.state.stressView = true;
    game.startTest();
    const q = new URLSearchParams(window.location.search);
    run(game, 8, paint, (s) => s.sim.stats.snapped >= 1, Number(q.get('after') ?? 34));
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
  /** Rustgully, done: a lean Warren truss held, the crate is at the flag, the job card shows three stars. */
  result(game, hud, paint) {
    game.startLevel(levelIndex('gully'));
    game.loadBuild(gullyTruss(84));
    game.startTest();
    run(game, 12, paint, (s) => s.result !== null, 6);
    // Pull back so the finished truss and the truck at the flag share the frame under the job card.
    game.state.camera.cam.follow = false;
    Object.assign(game.state.camera.cam, { x: 930, y: 500, zoom: 1.22 });
  },
  /** Rustgully in the editor: the truss half drawn, the next steel girder being dragged into place. */
  build(game, hud, paint) {
    game.startLevel(levelIndex('gully'));
    game.loadBuild(gullyTruss());
    for (const [x, y] of [[886, 502], [911, 556], [959, 556], [1007, 556], [1056, 556], [983, 502], [1113, 565]]) game.state.board.erase(x, y);
    game.loadBuild(game.state.board.toSpec());
    game.pickTool('steel');
    Object.assign(game.state.camera.cam, { x: 790, y: 500, zoom: 1.4 });
    game.pointerDown(838.3, 502, 0);
    game.pointerMove(940, 500);
    paint();
  },
  /** Cinder Ridge in the editor, zoomed on the build bay: a sprung three-axle rover, a brace being placed. */
  roverBuild(game, hud, paint) {
    game.startLevel(levelIndex('rover'));
    game.loadBuild(cinderRover());
    game.pickTool('steel');
    Object.assign(game.state.camera.cam, { x: 400, y: 500, zoom: 2 });
    game.pointerDown(210, 560, 0);
    game.pointerMove(250, 480);
    paint();
  },
  /** Quarry Lob, done: the stone sits in the hopper, its dotted flight trace arcing over the wall. */
  lobResult(game, hud, paint) {
    game.startLevel(levelIndex('lob'));
    game.loadBuild(lobRocketStone());
    game.pickTool('rocket');
    game.state.camera.cam.follow = false;
    game.startTest();
    run(game, 14, paint, (s) => s.result !== null, 10);
  },
};

export function stageShot(name, game, hud, paint) {
  (SCENES[name] ?? SCENES.collapse)(game, hud, paint);
}

export const SHOT_NAMES = Object.keys(SCENES);
