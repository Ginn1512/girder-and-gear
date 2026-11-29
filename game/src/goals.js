// Judging a test run: each level's goal is checked every step against the live simulation, and a
// finished job earns up to three stars (done, within budget, at or under par).

export function createGoalCheck(level, sim) {
  const goal = level.goal;
  let held = 0;
  let result = null;

  function check(dt) {
    if (result !== null || goal.type === 'none') return result;
    const t = sim.stats.time;
    if (goal.type === 'reach') {
      const n = sim.byId.get(goal.who);
      if (n && n.x >= goal.x && !n.lost) result = { won: true, time: t };
      else if (!n || n.lost) result = { won: false, time: t, why: 'The cargo fell into the gully.' };
    } else if (goal.type === 'reach-any') {
      const rolling = sim.nodes.filter((n) => !n.fixed && !n.lost);
      if (rolling.some((n) => n.x >= goal.x)) result = { won: true, time: t };
    } else if (goal.type === 'inside') {
      const n = sim.byId.get(goal.who);
      const [x0, y0, x1, y1] = goal.box;
      if (n && n.x > x0 && n.x < x1 && n.y > y0 && n.y < y1) held += dt; else held = 0;
      if (held >= goal.hold) result = { won: true, time: t };
    } else if (goal.type === 'below') {
      const n = sim.byId.get(goal.who);
      if (n && (n.y > goal.y || n.lost)) result = { won: true, time: t };
    }
    if (result === null && t >= level.timeLimit) result = { won: false, time: t, why: 'Out of time.' };
    return result;
  }

  return { check, progress: () => progress(level, sim) };
}

/** How close the run is, 0..1, for the HUD's goal bar. */
function progress(level, sim) {
  const goal = level.goal;
  if (goal.type === 'reach' || goal.type === 'reach-any') {
    const xs = goal.type === 'reach' ? [sim.byId.get(goal.who)?.x ?? 0] : sim.nodes.filter((n) => !n.fixed).map((n) => n.x);
    const best = Math.max(0, ...xs);
    return Math.max(0, Math.min(1, best / goal.x));
  }
  if (goal.type === 'below') {
    const n = sim.byId.get(goal.who);
    return n ? Math.max(0, Math.min(1, 1 - (goal.y - n.y) / 360)) : 1;
  }
  if (goal.type === 'inside') {
    const n = sim.byId.get(goal.who);
    const cx = (goal.box[0] + goal.box[2]) / 2;
    return n ? Math.max(0, Math.min(1, n.x / cx)) : 0;
  }
  return 0;
}

export function starsFor(level, won, cost) {
  if (!won) return 0;
  let stars = 1;
  if (cost <= level.budget) stars += 1;
  if (cost <= level.par) stars += 1;
  return stars;
}
