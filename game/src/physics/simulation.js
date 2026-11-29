// The running yard: a blueprint (joints, wheels, boulders and the beams between them) turned into
// Verlet bodies, stepped in fixed sub-steps. Beams are distance constraints that measure their own
// strain and snap past their material's limit; ropes only pull; springs give; rocket tubes push
// along their length while fuel lasts. Events (snaps, impacts, rocket puffs) go to `events` for
// the sound and effects layers, which never feed back into the physics.
import { MATERIALS, PARTS, PHYS, WORLD } from '../config.js';
import { collideCircles, collideCirclesWithBeams, collideTerrain } from './collide.js';

function makeNode(spec) {
  const kind = spec.kind ?? 'joint';
  const base = kind === 'wheel' ? PARTS.wheel.mass : kind === 'boulder' ? (spec.mass ?? PARTS.boulder.mass) : PARTS.jointMass;
  const r = kind === 'wheel' ? PARTS.wheel.radius : kind === 'boulder' ? (spec.r ?? PARTS.boulder.radius) : 4;
  return {
    id: spec.id, kind, x: spec.x, y: spec.y, px: spec.x, py: spec.y,
    mass: base, invMass: 0, fixed: !!spec.anchor, r,
    motor: spec.motor ?? 0, omega: 0, angle: 0, group: -1, look: spec.look ?? null,
    smashes: kind === 'boulder' && spec.look !== 'crate',
  };
}

/**
 * Joints joined by anything but rope count as one build, and a build never collides with itself.
 * Bolts belong to no build, so two structures bolted to the same rock stay separate builds.
 */
function labelGroups(nodes, beams) {
  const index = new Map(nodes.map((n, i) => [n, i]));
  const parent = nodes.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (const b of beams) {
    if (b.mat === 'rope' || b.a.fixed || b.b.fixed) continue;
    parent[find(index.get(b.a))] = find(index.get(b.b));
  }
  for (const n of nodes) n.group = n.fixed ? -2 : find(index.get(n));
  for (const b of beams) b.group = b.a.fixed ? b.b.group : b.a.group;
  // A round part hung on a rope never strikes the build that holds the rope (a wrecking ball clears its own crane).
  for (const b of beams) {
    if (b.mat !== 'rope') continue;
    if (b.a.kind !== 'joint') b.a.tether = b.b.group;
    if (b.b.kind !== 'joint') b.b.tether = b.a.group;
  }
}

export function createSimulation(blueprint, terrain) {
  const byId = new Map();
  const nodes = blueprint.nodes.map((spec) => {
    const n = makeNode(spec);
    byId.set(spec.id, n);
    return n;
  });
  const beams = [];
  for (const spec of blueprint.beams) {
    const a = byId.get(spec.a), b = byId.get(spec.b);
    if (!a || !b) continue;
    const mat = MATERIALS[spec.mat];
    const rest = Math.hypot(b.x - a.x, b.y - a.y);
    const share = (mat.density * rest) / 2;
    a.mass += share; b.mass += share;
    beams.push({
      id: spec.id, a, b, mat: spec.mat, rest, strain: 0, load: 0, broken: false,
      solid: mat.solid, thickness: mat.thickness, stiffness: mat.stiffness,
      breakStrain: spec.unbreakable ? Infinity : mat.breakStrain * (spec.brittle ?? 1), compressStrain: spec.unbreakable ? Infinity : mat.compressStrain * (spec.brittle ?? 1),
      fuel: spec.mat === 'rocket' ? PARTS.rocket.fuel : 0, contactLoad: 0, group: -1, unbreakable: !!spec.unbreakable,
    });
  }
  for (const n of nodes) n.invMass = n.fixed ? 0 : 1 / n.mass;
  labelGroups(nodes, beams);
  const circles = nodes.filter((n) => n.kind !== 'joint');
  const events = [];
  const stats = { time: 0, snapped: 0, maxLoad: 0 };
  let grabbed = null;

  const onImpact = (node, speed, nx, ny) => {
    if (events.length < 64) events.push({ type: 'impact', x: node.x - nx * node.r, y: node.y - ny * node.r, speed, kind: node.kind });
  };

  function integrate(h) {
    const g = PHYS.gravity * h * h;
    for (const n of nodes) {
      if (n.fixed) continue;
      const vx = (n.x - n.px) * PHYS.airDamping;
      const vy = (n.y - n.py) * PHYS.airDamping;
      n.px = n.x; n.py = n.y;
      n.x += vx; n.y += vy + g;
      if (n.kind === 'wheel') {
        if (n.motor !== 0) {
          const target = n.motor * PARTS.wheel.motorSpeed;
          const dw = PARTS.wheel.motorAccel * h;
          n.omega += Math.max(-dw, Math.min(dw, target - n.omega));
        } else n.omega *= 0.998;
      } else if (n.kind === 'boulder') n.omega *= 0.995;
      n.angle += n.omega * h;
    }
  }

  function fireRockets(h) {
    for (const b of beams) {
      if (b.mat !== 'rocket' || b.broken || b.fuel <= 0) continue;
      b.fuel -= h;
      const dx = b.b.x - b.a.x, dy = b.b.y - b.a.y;
      const len = Math.hypot(dx, dy) || 1;
      const push = (PARTS.rocket.thrust * h * h) / len;
      for (const n of [b.a, b.b]) {
        if (n.fixed) continue;
        n.x += dx * push * n.invMass * 0.5;
        n.y += dy * push * n.invMass * 0.5;
      }
      if (events.length < 64 && Math.floor(b.fuel * 30) !== Math.floor((b.fuel + h) * 30)) {
        events.push({ type: 'flame', x: b.a.x, y: b.a.y, dx: -dx / len, dy: -dy / len });
      }
    }
  }

  function solveBeams() {
    for (const b of beams) {
      if (b.broken) continue;
      const a = b.a, e = b.b;
      const dx = e.x - a.x, dy = e.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1e-6;
      if (b.mat === 'rope' && d <= b.rest) continue;
      const w = a.invMass + e.invMass;
      if (w === 0) continue;
      const k = ((d - b.rest) / (d * w)) * b.stiffness;
      a.x += dx * k * a.invMass; a.y += dy * k * a.invMass;
      e.x -= dx * k * e.invMass; e.y -= dy * k * e.invMass;
    }
  }

  function measureAndSnap() {
    for (const b of beams) {
      if (b.broken) continue;
      const d = Math.hypot(b.b.x - b.a.x, b.b.y - b.a.y);
      const strain = (d - b.rest) / b.rest;
      b.strain = strain;
      const limit = strain >= 0 ? b.breakStrain : b.compressStrain;
      const load = Math.abs(strain) / limit;
      b.load = b.load * 0.8 + load * 0.2;
      if (b.load > stats.maxLoad) stats.maxLoad = b.load;
      if (b.load >= 1) {
        b.broken = true;
        stats.snapped += 1;
        events.push({ type: 'snap', mat: b.mat, x: (b.a.x + b.b.x) / 2, y: (b.a.y + b.b.y) / 2, ax: b.a.x, ay: b.a.y, bx: b.b.x, by: b.b.y });
      }
      b.contactLoad = 0;
    }
  }

  function dragGrabbed() {
    if (grabbed === null || grabbed.node.fixed) return;
    const n = grabbed.node;
    n.x += (grabbed.x - n.x) * 0.25;
    n.y += (grabbed.y - n.y) * 0.25;
  }

  function step(dt = PHYS.step) {
    const h = dt / PHYS.substeps;
    for (let s = 0; s < PHYS.substeps; s++) {
      integrate(h);
      fireRockets(h);
      dragGrabbed();
      for (let i = 0; i < PHYS.iterations; i++) {
        solveBeams();
        if (i % 3 === 2) collideTerrain(nodes, terrain, h, null);
      }
      collideCirclesWithBeams(circles, beams, h, s === 0 ? onImpact : null);
      collideCircles(circles, s === 0 ? onImpact : null);
      collideTerrain(nodes, terrain, h, s === 0 ? onImpact : null);
      measureAndSnap();
    }
    stats.time += dt;
    for (const n of nodes) {
      if (!n.fixed && n.y > PHYS.fallLimit) { n.fixed = true; n.invMass = 0; n.lost = true; }
      if (n.x < 0) { n.x = 0; n.px = n.x; } else if (n.x > WORLD.width) { n.x = WORLD.width; n.px = n.x; }
    }
  }

  return {
    nodes, beams, circles, events, stats, byId,
    step,
    grab(node, x, y) { grabbed = node ? { node, x, y } : null; },
    moveGrab(x, y) { if (grabbed) { grabbed.x = x; grabbed.y = y; } },
    release() { grabbed = null; },
    nearestNode(x, y, within) {
      let best = null, bd = within;
      for (const n of nodes) {
        if (n.lost) continue;
        const d = Math.hypot(n.x - x, n.y - y) - (n.r > 4 ? n.r : 0);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    },
    drainEvents() { return events.splice(0, events.length); },
  };
}
