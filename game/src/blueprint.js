// The player's drawing board for one level: joints, wheels, boulders, bolts and the beams between
// them, before anything moves. It snaps to bolts, joints and the grid, keeps every piece within
// its material's length, bills the build against the level's budget, and undoes.
import { BUILD, MATERIALS, PARTS } from './config.js';

const ROUND_TOOLS = new Set(['wheel', 'motor', 'boulder']);

export function createBlueprint(level, terrain) {
  const nodes = new Map();
  const beams = new Map();
  let serial = 0;
  const history = [];

  function reset() {
    nodes.clear(); beams.clear(); serial = 0; history.length = 0;
    level.anchors.forEach(([x, y], i) => nodes.set(`bolt${i}`, { id: `bolt${i}`, x, y, anchor: true, locked: true }));
    for (const p of level.prefabs) {
      for (const n of p.nodes) nodes.set(n.id, { ...n });
      for (const b of p.beams) beams.set(b.id, { ...b });
    }
  }

  const snapshot = () => JSON.stringify({ n: [...nodes.values()], b: [...beams.values()], serial });
  function remember() {
    history.push(snapshot());
    if (history.length > BUILD.undoDepth) history.shift();
  }
  function undo() {
    const last = history.pop();
    if (!last) return false;
    const s = JSON.parse(last);
    nodes.clear(); beams.clear();
    for (const n of s.n) nodes.set(n.id, n);
    for (const b of s.b) beams.set(b.id, b);
    serial = s.serial;
    return true;
  }

  function nodeNear(x, y, within = BUILD.snapRadius) {
    let best = null, bd = within;
    for (const n of nodes.values()) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  function beamNear(x, y, within = 9) {
    let best = null, bd = within;
    for (const b of beams.values()) {
      const a = nodes.get(b.a), e = nodes.get(b.b);
      const dx = e.x - a.x, dy = e.y - a.y;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      const d = Math.hypot(a.x + dx * t - x, a.y + dy * t - y);
      if (d < bd) { bd = d; best = b; }
    }
    return best;
  }

  /** Where a click lands: an existing joint or bolt if one is close, else the grid (or the raw point). */
  function snap(x, y, grid) {
    const n = nodeNear(x, y);
    if (n) return { x: n.x, y: n.y, node: n };
    if (grid) return { x: Math.round(x / BUILD.grid) * BUILD.grid, y: Math.round(y / BUILD.grid) * BUILD.grid, node: null };
    return { x, y, node: null };
  }

  function placeable(x, y) {
    if (level.buildZone) {
      const [x0, y0, x1, y1] = level.buildZone;
      if (x < x0 || x > x1 || y < y0 || y > y1) return false;
    }
    return terrain.nearestSurface(x, y, 2) === null;
  }

  /** The beam a drag from `from` toward (x, y) would make, cut to the material's longest piece. */
  function planBeam(from, x, y, mat, grid) {
    const m = MATERIALS[mat];
    let to = snap(x, y, grid);
    let dx = to.x - from.x, dy = to.y - from.y;
    let len = Math.hypot(dx, dy);
    let ok = len >= 12;
    if (len > m.maxLength) {
      if (to.node) ok = false;
      else {
        const k = m.maxLength / len;
        to = { x: from.x + dx * k, y: from.y + dy * k, node: null };
        dx = to.x - from.x; dy = to.y - from.y; len = m.maxLength;
      }
    }
    if (ok && !to.node && !placeable(to.x, to.y)) ok = false;
    if (ok && !from.node && !placeable(from.x, from.y)) ok = false;
    if (ok && from.node && to.node) {
      for (const b of beams.values()) if ((b.a === from.node.id && b.b === to.node.id) || (b.b === from.node.id && b.a === to.node.id)) ok = false;
    }
    return { from, to, len, ok, cost: Math.round(len * m.cost) };
  }

  function newNode(x, y, extra = {}) {
    const id = `j${++serial}`;
    const n = { id, x, y, ...extra };
    nodes.set(id, n);
    return n;
  }

  function addBeam(plan, mat) {
    if (!plan.ok) return false;
    remember();
    const a = plan.from.node ?? newNode(plan.from.x, plan.from.y);
    const b = plan.to.node ?? newNode(plan.to.x, plan.to.y);
    const id = `b${++serial}`;
    beams.set(id, { id, a: a.id, b: b.id, mat });
    return true;
  }

  /** A wheel, motor wheel or boulder: on a free joint it turns that joint round; elsewhere it is new. */
  function placeRound(x, y, tool, grid) {
    const s = snap(x, y, grid);
    if (s.node && (s.node.anchor || s.node.locked)) return false;
    const kind = tool === 'boulder' ? 'boulder' : 'wheel';
    const r = kind === 'wheel' ? PARTS.wheel.radius : PARTS.boulder.radius;
    if (!s.node && (!placeable(s.x, s.y) || terrain.nearestSurface(s.x, s.y, r) !== null)) return false;
    remember();
    const props = { kind, motor: tool === 'motor' ? 1 : 0 };
    if (s.node) Object.assign(s.node, props);
    else newNode(s.x, s.y, props);
    return true;
  }

  function placeAnchor(x, y) {
    if (!level.freeAnchors) return false;
    const hit = terrain.nearestSurface(x, y, 18);
    if (hit === null || nodeNear(x, y, 10)) return false;
    remember();
    const id = `bolt-p${++serial}`;
    nodes.set(id, { id, x: x + hit.nx * (hit.depth - 18), y: y + hit.ny * (hit.depth - 18), anchor: true });
    return true;
  }

  function erase(x, y) {
    const n = nodeNear(x, y, 12);
    if (n && !n.locked) {
      remember();
      nodes.delete(n.id);
      for (const b of [...beams.values()]) if (b.a === n.id || b.b === n.id) beams.delete(b.id);
      dropLooseJoints();
      return true;
    }
    const b = beamNear(x, y);
    if (b && !b.locked) {
      remember();
      beams.delete(b.id);
      dropLooseJoints();
      return true;
    }
    return false;
  }

  function dropLooseJoints() {
    const used = new Set();
    for (const b of beams.values()) { used.add(b.a); used.add(b.b); }
    for (const n of [...nodes.values()]) if (!n.locked && !n.anchor && (n.kind ?? 'joint') === 'joint' && !used.has(n.id)) nodes.delete(n.id);
  }

  function cost() {
    let total = 0;
    for (const b of beams.values()) {
      if (b.locked) continue;
      const a = nodes.get(b.a), e = nodes.get(b.b);
      total += Math.hypot(e.x - a.x, e.y - a.y) * MATERIALS[b.mat].cost;
    }
    for (const n of nodes.values()) {
      if (n.locked) continue;
      if (n.kind === 'wheel') total += PARTS.wheel.cost + (n.motor ? 60 : 0);
      if (n.kind === 'boulder') total += PARTS.boulder.cost;
    }
    return Math.round(total);
  }

  /** Load a whole build (used by the screenshot scenes and saved builds): parts in level space. */
  function load(parts) {
    reset();
    for (const n of parts.nodes) nodes.set(n.id, { ...n });
    for (const b of parts.beams) beams.set(b.id, { ...b });
  }

  reset();
  return {
    nodes, beams, reset, undo, snap, planBeam, addBeam, placeRound, placeAnchor, erase, cost, load,
    isRoundTool: (t) => ROUND_TOOLS.has(t),
    toSpec: () => ({ nodes: [...nodes.values()], beams: [...beams.values()] }),
    pieceCount: () => [...beams.values()].filter((b) => !b.locked).length,
  };
}
