// The rules of play: pick a job, build on the drawing board, press Test to run the yard, watch
// it hold or fall, then keep building or take the stars. Editing and testing never mix: a test
// always starts from the blueprint, so Stop puts every part back where it was drawn.
import { PHYS, STORAGE_KEY } from './config.js';
import { LEVELS } from './levels.js';
import { createTerrain } from './physics/terrain.js';
import { createSimulation } from './physics/simulation.js';
import { createBlueprint } from './blueprint.js';
import { createGoalCheck, starsFor } from './goals.js';
import { createEffects } from './render/effects.js';
import { createFlightTraces } from './render/flight-traces.js';
import { createCamera } from './camera.js';

export function createGame({ hud, audio, storage }) {
  const s = {
    index: 0, level: null, terrain: null, board: null, tool: null, grid: true, stressView: false,
    sim: null, goal: null, effects: null, running: false, paused: false, slow: false, result: null,
    edit: { plan: null, hover: null, from: null, grid: true, tool: null }, time: 0, progress: loadProgress(),
    camera: createCamera(), cameraSnap: false, traces: createFlightTraces(),
  };

  function loadProgress() {
    try { return JSON.parse(storage?.getItem(STORAGE_KEY) ?? '{}') ?? {}; } catch { return {}; }
  }
  function saveProgress() {
    try { storage?.setItem(STORAGE_KEY, JSON.stringify(s.progress)); } catch { /* private mode: progress lives for this visit */ }
  }

  function startLevel(i) {
    s.index = (i + LEVELS.length) % LEVELS.length;
    s.level = LEVELS[s.index];
    s.terrain = createTerrain(s.level.terrain);
    s.board = createBlueprint(s.level, s.terrain);
    s.effects = createEffects(s.terrain);
    s.tool = s.level.tools[0];
    stopTest();
    hud.setJob(s.level, s.index, LEVELS.length - 1);
    hud.setTools(s.level.tools, s.tool);
    hud.showBoard(LEVELS, s.progress, false);
    refreshBudget();
  }

  function refreshBudget() { hud.setBudget(s.board.cost(), s.level); }

  /** Put a whole build on the board (sample builds, screenshot scenes). */
  function loadBuild(parts) { if (s.running) stopTest(); s.board.load(parts); refreshBudget(); }

  function pickTool(tool) {
    if (!s.level.tools.includes(tool)) return;
    s.tool = tool; s.edit.tool = tool; s.edit.plan = null; s.edit.from = null;
    hud.setActive(tool);
  }

  function startTest() {
    s.sim = createSimulation(s.board.toSpec(), s.terrain);
    s.goal = createGoalCheck(s.level, s.sim);
    s.effects.clear();
    s.traces.clear();
    s.running = true; s.paused = false; s.result = null;
    s.edit.plan = null; s.edit.from = null;
    hud.showResult(null);
    hud.setMode(true, false, s.slow);
    audio.sfx('go');
  }

  function stopTest() {
    s.sim = null; s.goal = null; s.running = false; s.paused = false; s.result = null;
    s.effects?.clear();
    hud.showResult(null);
    hud.setMode(false, false, s.slow);
  }

  function finish(outcome) {
    const cost = s.board.cost();
    const stars = starsFor(s.level, outcome.won, cost);
    if (outcome.won) {
      s.progress[s.level.key] = Math.max(s.progress[s.level.key] ?? 0, stars);
      saveProgress();
      audio.sfx('win');
    } else audio.sfx('lose');
    s.result = {
      won: outcome.won, time: outcome.time, stars, why: outcome.why ?? '', hasNext: s.index < LEVELS.length - 1,
      line: stars === 3 ? 'Under par. The foreman is impressed.' : stars === 2 ? `Within budget. Par is $${s.level.par.toLocaleString('en-US')}.` : 'Over budget, but it works.',
      stats: [['Build cost', `$${cost.toLocaleString('en-US')}`], ['Budget', `$${s.level.budget.toLocaleString('en-US')}`], ['Time', `${outcome.time.toFixed(1)} s`], ['Parts snapped', String(s.sim.stats.snapped)]],
    };
    hud.showResult(s.result);
  }

  /** Advance one fixed step of play (the loop calls this at 60 Hz). */
  function update(dt) {
    s.time += dt;
    if (s.running && s.sim && !s.paused) {
      s.sim.step(s.slow ? PHYS.step * 0.3 : PHYS.step);
      const events = s.sim.drainEvents();
      s.effects.take(events);
      s.traces.record(s.sim.nodes);
      audio.play(events);
      if (s.result === null) {
        const outcome = s.goal.check(s.slow ? PHYS.step * 0.3 : PHYS.step);
        if (outcome) finish(outcome);
      }
      // Once the job is judged the readout freezes, so it always agrees with the result card.
      if (s.result === null || s.sim.stats.time === s.result.time) hud.setReadout(s.sim, s.goal.progress(), s.level);
      s.camera.track(s.sim.nodes, s.level, s.cameraSnap);
    } else if (!s.running) s.camera.rest();
    s.effects?.update(s.slow ? dt * 0.3 : dt);
  }

  // ---- pointer and keys, in world coordinates ----
  function pointerDown(x, y, button) {
    audio.start();
    if (s.running) {
      const n = s.sim.nearestNode(x, y, 34);
      if (n && !n.fixed) s.sim.grab(n, x, y);
      return;
    }
    if (button === 2 || s.tool === 'erase') { if (s.board.erase(x, y)) { audio.sfx('erase'); refreshBudget(); } return; }
    if (s.board.isRoundTool(s.tool)) { audio.sfx(s.board.placeRound(x, y, s.tool, s.grid) ? 'place' : 'deny'); refreshBudget(); return; }
    if (s.tool === 'anchor') { audio.sfx(s.board.placeAnchor(x, y) ? 'place' : 'deny'); return; }
    s.edit.from = s.board.snap(x, y, s.grid);
    s.edit.plan = s.board.planBeam(s.edit.from, x, y, s.tool, s.grid);
  }

  function pointerMove(x, y) {
    if (s.running) { s.sim.moveGrab(x, y); return; }
    s.edit.tool = s.tool; s.edit.grid = s.grid;
    if (s.edit.from) { s.edit.plan = s.board.planBeam(s.edit.from, x, y, s.tool, s.grid); s.edit.hover = null; return; }
    const sn = s.board.snap(x, y, s.grid);
    s.edit.hover = sn.node ? sn.node : null;
    s.edit.hoverColor = s.tool === 'erase' ? 'rgba(255,90,80,0.9)' : 'rgba(255,255,255,0.85)';
  }

  function pointerUp() {
    if (s.running) { s.sim.release(); return; }
    if (s.edit.plan) {
      if (s.board.addBeam(s.edit.plan, s.tool)) { audio.sfx('place'); refreshBudget(); } else if (s.edit.plan.len > 12) audio.sfx('deny');
    }
    s.edit.plan = null; s.edit.from = null;
  }

  function key(code, ctrl) {
    audio.start();
    if (code === 'Space') return toggleTest();
    if (code === 'Escape') { if (s.edit.from) { s.edit.from = null; s.edit.plan = null; } else openBoard(); return; }
    if (code === 'KeyZ' || (ctrl && code === 'KeyZ')) return undo();
    if (code === 'KeyG') { s.grid = !s.grid; hud.toast(s.grid ? 'Grid snap on' : 'Grid snap off'); return; }
    if (code === 'Tab') return toggleStress();
    if (code === 'KeyR') return s.running ? startTest() : null;
    if (code === 'KeyP' && s.running) { s.paused = !s.paused; hud.setMode(true, s.paused, s.slow); return; }
    if (code === 'KeyS') { s.slow = !s.slow; hud.setMode(s.running, s.paused, s.slow); return; }
    if (code === 'KeyF') { s.camera.cam.follow = !s.camera.cam.follow; hud.toast(s.camera.cam.follow ? 'Camera follows the action' : 'Camera holds the whole yard'); return; }
    if (code === 'KeyM') { hud.toast(audio.toggle() ? 'Sound off' : 'Sound on'); return; }
    const digit = /^Digit([1-9])$/.exec(code);
    if (digit) { const t = s.level.tools[Number(digit[1]) - 1]; if (t) pickTool(t); }
  }

  function toggleTest() { if (s.running) stopTest(); else startTest(); }
  function toggleStress() { s.stressView = !s.stressView; hud.toast(s.stressView ? 'Stress view: every part shows its load' : 'Stress view off'); }
  function undo() { if (!s.running && s.board.undo()) { audio.sfx('erase'); refreshBudget(); } }
  function clear() { if (s.running) stopTest(); s.board.reset(); refreshBudget(); hud.toast('Board cleared'); }
  function openBoard() { if (s.running) stopTest(); hud.showBoard(LEVELS, s.progress, true); }

  /** What the renderer draws this frame. */
  function frame() {
    if (s.running) return { level: s.level, nodes: s.sim.nodes, beams: s.sim.beams, effects: s.effects, traces: s.traces, running: true, time: s.time, stressView: s.stressView, camera: s.camera.cam };
    const nodes = [...s.board.nodes.values()];
    const beams = [...s.board.beams.values()].map((b) => ({ ...b, a: s.board.nodes.get(b.a), b: s.board.nodes.get(b.b), load: 0 }));
    return { level: s.level, nodes, beams, effects: s.effects, running: false, time: s.time, stressView: false, edit: s.edit, camera: s.camera.cam };
  }

  return {
    state: s, startLevel, loadBuild, pickTool, startTest, stopTest, update, frame, pointerDown, pointerMove, pointerUp, key,
    toggleTest, toggleStress, undo, clear, openBoard,
    retry: () => startTest(),
    next: () => startLevel(s.index + 1),
    keepBuilding: () => stopTest(),
  };
}
