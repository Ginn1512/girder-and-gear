// Contacts, solved as position corrections (Verlet style): parts against rock, round parts
// (wheels, boulders) against solid beams of other builds, and round parts against each other.
// A wheel's grip turns its spin into push: the slip at the contact patch is shared between the
// hub's motion and its spin, limited by friction times how hard it is pressed.
import { PHYS } from '../config.js';

/** Remove part of the sliding at a contact. A wheel trades slip for spin; anything else just drags. */
function contactFriction(node, nx, ny, depth, relVx, relVy, h, onImpact) {
  const tx = -ny, ty = nx;
  const vt = relVx * tx + relVy * ty;
  const vn = relVx * nx + relVy * ny;
  if (onImpact && vn < -2.2) onImpact(node, -vn, nx, ny);
  if (node.kind === 'wheel') {
    const slip = vt - node.omega * h * node.r;
    const limit = PHYS.tireGrip * depth * 3;
    const s = slip > limit ? limit : slip < -limit ? -limit : slip;
    node.px += tx * (s / 3);
    node.py += ty * (s / 3);
    node.omega += (2 * s) / (3 * node.r * h);
    return;
  }
  const f = Math.min(1, PHYS.groundFriction * (depth * 4 + 0.1));
  node.px += tx * vt * f;
  node.py += ty * vt * f;
  if (node.kind === 'boulder') node.omega = vt / (node.r * h);
}

export function collideTerrain(nodes, terrain, h, onImpact) {
  for (const n of nodes) {
    if (n.fixed) continue;
    const hit = terrain.nearestSurface(n.x, n.y, n.r);
    if (hit === null) continue;
    n.x += hit.nx * hit.depth;
    n.y += hit.ny * hit.depth;
    contactFriction(n, hit.nx, hit.ny, hit.depth, n.x - n.px, n.y - n.py, h, onImpact);
  }
}

/** Wheels and boulders ride on (and smash into) solid beams that belong to another build. */
export function collideCirclesWithBeams(circles, beams, h, onImpact) {
  for (const c of circles) {
    for (const b of beams) {
      if (b.broken || !b.solid || b.group === c.group) continue;
      if (b.mat !== 'road' && !c.smashes) continue;
      if (b.group === c.tether) continue;
      const a = b.a, e = b.b;
      const reach = c.r + b.thickness;
      if (c.x < Math.min(a.x, e.x) - reach || c.x > Math.max(a.x, e.x) + reach) continue;
      if (c.y < Math.min(a.y, e.y) - reach || c.y > Math.max(a.y, e.y) + reach) continue;
      const dx = e.x - a.x, dy = e.y - a.y;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((c.x - a.x) * dx + (c.y - a.y) * dy) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const qx = a.x + dx * t, qy = a.y + dy * t;
      let nx = c.x - qx, ny = c.y - qy;
      const dist = Math.hypot(nx, ny);
      if (dist >= reach || dist < 1e-6) continue;
      nx /= dist; ny /= dist;
      const depth = reach - dist;
      const wa = a.fixed ? 0 : a.invMass * (1 - t) * (1 - t);
      const wb = e.fixed ? 0 : e.invMass * t * t;
      const sum = c.invMass + wa + wb;
      if (sum <= 0) continue;
      const k = depth / sum;
      c.x += nx * k * c.invMass; c.y += ny * k * c.invMass;
      if (!a.fixed) { a.x -= nx * k * a.invMass * (1 - t); a.y -= ny * k * a.invMass * (1 - t); }
      if (!e.fixed) { e.x -= nx * k * e.invMass * t; e.y -= ny * k * e.invMass * t; }
      const svx = (a.x - a.px) * (1 - t) + (e.x - e.px) * t;
      const svy = (a.y - a.py) * (1 - t) + (e.y - e.py) * t;
      b.contactLoad += depth * (1 / (c.invMass || 1));
      contactFriction(c, nx, ny, depth * c.invMass / sum, c.x - c.px - svx, c.y - c.py - svy, h, onImpact);
    }
  }
}

export function collideCircles(circles, onImpact) {
  for (let i = 0; i < circles.length; i++) {
    const p = circles[i];
    for (let j = i + 1; j < circles.length; j++) {
      const q = circles[j];
      if (p.group === q.group && p.group !== -1) continue;
      const dx = q.x - p.x, dy = q.y - p.y;
      const reach = p.r + q.r;
      if (Math.abs(dx) > reach || Math.abs(dy) > reach) continue;
      const dist = Math.hypot(dx, dy);
      if (dist >= reach || dist < 1e-6) continue;
      const sum = p.invMass + q.invMass;
      if (sum <= 0) continue;
      const nx = dx / dist, ny = dy / dist;
      const depth = reach - dist;
      const rvn = (q.x - q.px - (p.x - p.px)) * nx + (q.y - q.py - (p.y - p.py)) * ny;
      if (onImpact && rvn < -3) onImpact(q, -rvn, nx, ny);
      p.x -= nx * depth * (p.invMass / sum); p.y -= ny * depth * (p.invMass / sum);
      q.x += nx * depth * (q.invMass / sum); q.y += ny * depth * (q.invMass / sum);
    }
  }
}
