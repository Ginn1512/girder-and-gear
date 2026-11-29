// Flight traces: every boulder and wheel leaves a dotted path behind it for the whole test run,
// so a player can see the arc a throw really took and aim the next one. Dots are dropped every
// few frames while the part moves fast, and the trace is cleared when a new test starts.

const SAMPLE_EVERY = 3;
const MIN_SPEED = 1.2;
const MAX_DOTS = 400;

export function createFlightTraces() {
  const paths = new Map();
  let frame = 0;

  function record(nodes) {
    frame++;
    if (frame % SAMPLE_EVERY !== 0) return;
    for (const n of nodes) {
      if (n.kind === 'joint' || n.fixed || n.lost) continue;
      if (Math.hypot(n.x - n.px, n.y - n.py) < MIN_SPEED) continue;
      let path = paths.get(n);
      if (!path) { path = []; paths.set(n, path); }
      if (path.length < MAX_DOTS) path.push(n.x, n.y);
    }
  }

  function draw(g) {
    for (const [n, path] of paths) {
      const colour = n.kind === 'boulder' ? 'rgba(255,214,120,0.85)' : 'rgba(150,220,255,0.75)';
      for (let i = 0; i < path.length; i += 2) {
        g.fillStyle = colour;
        g.beginPath(); g.arc(path[i], path[i + 1], 3.2, 0, Math.PI * 2); g.fill();
      }
    }
  }

  return { record, draw, clear: () => { paths.clear(); frame = 0; } };
}
