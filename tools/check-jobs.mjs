// Proves every job can be done: runs each sample build on its level in Node (no browser), with
// the real simulation and goal checks, and fails if one does not finish the job or goes over
// budget; also checks that the bare road deck really does drop the Mule into Rustgully.
//   node tools/check-jobs.mjs
import { createGame } from '../game/src/game.js';
import { LEVELS } from '../game/src/levels.js';
import * as samples from '../game/src/sample-builds.js';

const quiet = new Proxy({}, { get: () => () => {} });
const audio = { start() {}, play() {}, sfx() {}, toggle() {} };
const cases = [
  ['gully', 'gullyTruss', true],
  ['gully', 'gullyBareDeck', false],
  ['lob', 'lobRocketStone', true],
  ['rover', 'cinderRover', true],
  ['wreck', 'kilnWreckingBall', true],
];

let failed = 0;
for (const [key, sample, shouldWin] of cases) {
  const game = createGame({ hud: quiet, audio, storage: null });
  game.startLevel(LEVELS.findIndex((l) => l.key === key));
  game.loadBuild(samples[sample]());
  const cost = game.state.board.cost();
  game.startTest();
  for (let f = 0; f < 60 * 40 && game.state.result === null; f++) game.update(1 / 60);
  const r = game.state.result;
  const ok = r !== null && r.won === shouldWin && (!shouldWin || cost <= game.state.level.budget);
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${key.padEnd(6)} ${sample.padEnd(17)} cost $${cost} ${r ? (r.won ? `won ${r.stars}* in ${game.state.sim.stats.time.toFixed(1)} s` : `lost: ${r.why}`) : 'no result'}`);
}
process.exitCode = failed ? 1 : 0;
