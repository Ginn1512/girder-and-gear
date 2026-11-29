// What force looks like: a snapped beam splits into two tumbling halves with splinters (timber),
// sparks (steel) or frayed strands (rope); hard landings kick up dust; rockets trail smoke. These
// bits fly on their own simple ballistics and bounce off the rock; they never touch the build.
import { createRandom } from '../random.js';

const NAMES = { road: 'DECK', wood: 'TIMBER', steel: 'GIRDER', rope: 'ROPE', rocket: 'ROCKET', spring: 'SPRING' };

const LOOK = {
  wood: { chip: '#c88a4c', count: 14 },
  road: { chip: '#8a5a32', count: 16 },
  steel: { chip: '#ffd36b', count: 18 },
  rope: { chip: '#d9bd84', count: 8 },
  rocket: { chip: '#ff8b3d', count: 22 },
  spring: { chip: '#9fd3c7', count: 6 },
};

export function createEffects(terrain, seed = 5) {
  const rnd = createRandom(seed);
  const bits = [];
  const halves = [];
  const labels = [];
  let shake = 0;

  function burst(x, y, n, color, speed, life, size, gravity = 900) {
    for (let i = 0; i < n && bits.length < 700; i++) {
      const a = rnd.next() * Math.PI * 2, s = speed * (0.3 + rnd.next());
      bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.3, life, max: life, color, size: size * (0.5 + rnd.next()), gravity, spin: rnd.range(-12, 12), rot: rnd.next() * 6 });
    }
  }

  function snap(e) {
    const look = LOOK[e.mat] ?? LOOK.wood;
    const color = e.mat === 'steel' ? '#ffe7a0' : look.chip;
    burst(e.x, e.y, look.count, color, e.mat === 'steel' ? 380 : 240, 0.9, e.mat === 'steel' ? 2.2 : 4, e.mat === 'steel' ? 500 : 900);
    burst(e.x, e.y, 6, 'rgba(230,220,200,0.5)', 60, 1.2, 12, -40);
    const mx = e.x, my = e.y;
    for (const [sx, sy] of [[e.ax, e.ay], [e.bx, e.by]]) {
      if (halves.length > 60) halves.shift();
      halves.push({ mat: e.mat, x: (sx + mx) / 2, y: (sy + my) / 2, len: Math.hypot(mx - sx, my - sy), ang: Math.atan2(my - sy, mx - sx), vx: rnd.range(-60, 60), vy: rnd.range(-160, -40), spin: rnd.range(-6, 6), life: 2.6 });
    }
    shake = Math.min(10, shake + (e.mat === 'steel' ? 5 : 3));
    // A callout names what gave way, so a collapse reads as a chain of failures, not a blur.
    // Failures close together in space and time share one callout that counts them.
    const name = NAMES[e.mat] ?? 'PART';
    const near = labels.find((l) => l.name === name && l.max - l.life < 1 && Math.hypot(l.x - e.x, l.y - e.y) < 160);
    if (near) { near.count += 1; near.text = `${name} \u00d7${near.count} SNAPPED`; near.life = near.max; return; }
    if (labels.length > 8) labels.shift();
    labels.push({ x: e.x, y: e.y - 14, name, count: 1, text: `${name} SNAPPED`, life: 1.6, max: 1.6 });
  }

  function impact(e) {
    if (e.speed < 3) return;
    const n = Math.min(14, Math.floor(e.speed * 1.4));
    burst(e.x, e.y, n, 'rgba(196,170,140,0.55)', 40 + e.speed * 14, 0.7, 9, -60);
    if (e.kind === 'boulder' && e.speed > 6) shake = Math.min(10, shake + e.speed * 0.4);
  }

  function flame(e) {
    burst(e.x + e.dx * 14, e.y + e.dy * 14, 2, 'rgba(120,110,105,0.5)', 50, 1.0, 10, -120);
  }

  function take(events) {
    for (const e of events) {
      if (e.type === 'snap') snap(e);
      else if (e.type === 'impact') impact(e);
      else if (e.type === 'flame') flame(e);
    }
  }

  function update(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i];
      p.vy += p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
      p.life -= dt;
      if (p.life <= 0) bits.splice(i, 1);
    }
    for (let i = halves.length - 1; i >= 0; i--) {
      const h = halves[i];
      h.vy += 980 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.ang += h.spin * dt;
      const hit = terrain.nearestSurface(h.x, h.y, 5);
      if (hit) { h.x += hit.nx * hit.depth; h.y += hit.ny * hit.depth; h.vy *= -0.3; h.vx *= 0.6; h.spin *= 0.5; }
      h.life -= dt;
      if (h.life <= 0) halves.splice(i, 1);
    }
    for (let i = labels.length - 1; i >= 0; i--) {
      labels[i].life -= dt; labels[i].y -= 26 * dt;
      if (labels[i].life <= 0) labels.splice(i, 1);
    }
    shake *= Math.pow(0.02, dt);
  }

  function draw(g) {
    for (const h of halves) {
      g.save();
      g.globalAlpha = Math.min(1, h.life);
      g.translate(h.x, h.y); g.rotate(h.ang);
      g.fillStyle = (LOOK[h.mat] ?? LOOK.wood).chip;
      const w = h.mat === 'rope' ? 3 : 9;
      g.fillRect(-h.len / 2, -w / 2, h.len, w);
      g.fillStyle = '#f3d7a8';
      g.beginPath(); g.moveTo(h.len / 2, -w / 2); g.lineTo(h.len / 2 + 6, 0); g.lineTo(h.len / 2, w / 2); g.fill();
      g.restore();
    }
    for (const p of bits) {
      g.globalAlpha = Math.max(0, p.life / p.max);
      g.fillStyle = p.color;
      if (p.size > 7) { g.beginPath(); g.arc(p.x, p.y, p.size * (1.6 - p.life / p.max), 0, Math.PI * 2); g.fill(); }
      else { g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillRect(-p.size, -p.size / 3, p.size * 2, p.size / 1.5); g.restore(); }
    }
    g.globalAlpha = 1;
    g.textAlign = 'center';
    for (const l of labels) {
      const age = l.max - l.life;
      const pop = age < 0.12 ? 0.6 + age * 3.3 : 1;
      g.globalAlpha = Math.min(1, l.life / 0.4);
      g.font = `900 ${Math.round(20 * pop)}px system-ui, sans-serif`;
      g.lineWidth = 5; g.strokeStyle = 'rgba(30,10,6,0.9)'; g.strokeText(l.text, l.x, l.y);
      g.fillStyle = '#ffd23f'; g.fillText(l.text, l.x, l.y);
    }
    g.globalAlpha = 1;
  }

  return { take, update, draw, shake: () => shake, clear: () => { bits.length = 0; halves.length = 0; labels.length = 0; shake = 0; } };
}
