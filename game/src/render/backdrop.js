// The scenery behind and under the build: a dusk sky with drifting cloud bands and two rows of
// distant ridges, the level's rock with its strata and a mossy crust, water in a gully, and the
// level's goal marks (flag, hopper, kiln line, build bay). Painted to a cached layer per level.
import { WORLD } from '../config.js';
import { createRandom } from '../random.js';
import { rockTexture } from './textures.js';

function ridge(g, rnd, baseY, amp, color) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, WORLD.height);
  let y = baseY;
  for (let x = 0; x <= WORLD.width + 40; x += 40) {
    y = baseY + Math.sin(x * 0.004 + rnd.next()) * amp + rnd.range(-amp, amp) * 0.4;
    g.lineTo(x, y);
  }
  g.lineTo(WORLD.width, WORLD.height);
  g.closePath();
  g.fill();
}

export function paintBackdrop(level) {
  const c = document.createElement('canvas');
  c.width = WORLD.width; c.height = WORLD.height;
  const g = c.getContext('2d');
  const rnd = createRandom(level.key.length * 977 + 13);
  const sky = g.createLinearGradient(0, 0, 0, WORLD.height);
  sky.addColorStop(0, '#24324f'); sky.addColorStop(0.45, '#5d5d7c'); sky.addColorStop(0.75, '#d98d62'); sky.addColorStop(1, '#f2c27d');
  g.fillStyle = sky; g.fillRect(0, 0, WORLD.width, WORLD.height);
  g.fillStyle = 'rgba(255,236,200,0.9)';
  g.beginPath(); g.arc(1220, 250, 46, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,220,170,0.18)';
  g.beginPath(); g.arc(1220, 250, 90, 0, Math.PI * 2); g.fill();
  for (let i = 0; i < 7; i++) {
    g.fillStyle = `rgba(255,214,190,${rnd.range(0.08, 0.18)})`;
    const y = rnd.range(80, 320), x = rnd.range(-100, 1500), w = rnd.range(220, 420);
    g.beginPath(); g.ellipse(x + w / 2, y, w / 2, rnd.range(8, 16), 0, 0, Math.PI * 2); g.fill();
  }
  ridge(g, rnd, 470, 50, '#6d5a78');
  ridge(g, rnd, 560, 36, '#584865');
  // Distant gantry cranes: the yard's silhouette.
  g.strokeStyle = 'rgba(52,40,62,0.9)'; g.lineWidth = 3;
  for (const x of [1460]) {
    g.beginPath(); g.moveTo(x, 600); g.lineTo(x, 380); g.lineTo(x + 120, 380); g.moveTo(x, 420); g.lineTo(x + 60, 380); g.moveTo(x + 100, 380); g.lineTo(x + 100, 430); g.stroke();
  }
  // The far wall of the cut: dark rock behind every gap, so a gully reads as deep, not as sky.
  g.fillStyle = (() => { const d = g.createLinearGradient(0, 600, 0, WORLD.height); d.addColorStop(0, '#4a3a44'); d.addColorStop(1, '#1d1619'); return d; })();
  g.beginPath(); g.moveTo(0, WORLD.height);
  for (let x = 0; x <= WORLD.width; x += 32) g.lineTo(x, 610 + Math.sin(x * 0.013) * 18 + rnd.range(0, 14));
  g.lineTo(WORLD.width, WORLD.height); g.closePath(); g.fill();
  if (level.water) {
    const w = g.createLinearGradient(0, level.water, 0, WORLD.height);
    w.addColorStop(0, 'rgba(70,130,150,0.9)'); w.addColorStop(1, 'rgba(20,40,60,1)');
    g.fillStyle = w; g.fillRect(0, level.water, WORLD.width, WORLD.height - level.water);
    g.strokeStyle = 'rgba(220,240,255,0.5)'; g.lineWidth = 2;
    for (let x = 520; x < 1080; x += 46) { g.beginPath(); g.moveTo(x, level.water + 6); g.lineTo(x + 22, level.water + 6); g.stroke(); }
  }
  paintRock(g, level);
  return c;
}

function paintRock(g, level) {
  const pattern = g.createPattern(rockTexture(level.key.charCodeAt(0) * 31), 'repeat');
  for (const poly of level.terrain) {
    g.save();
    g.beginPath();
    poly.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.closePath();
    g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 18; g.shadowOffsetY = 6;
    g.fillStyle = pattern; g.fill();
    g.shadowColor = 'transparent';
    g.clip();
    const shade = g.createLinearGradient(0, 400, 0, WORLD.height);
    shade.addColorStop(0, 'rgba(255,220,170,0.08)'); shade.addColorStop(1, 'rgba(10,6,4,0.55)');
    g.fillStyle = shade; g.fillRect(0, 0, WORLD.width, WORLD.height);
    g.restore();
    // The crust: a mossy lip along the upward-facing edges.
    g.lineCap = 'round';
    for (let i = 0; i < poly.length; i++) {
      const [ax, ay] = poly[i];
      const [bx, by] = poly[(i + 1) % poly.length];
      if (bx <= ax) continue;
      g.strokeStyle = '#4f6b34'; g.lineWidth = 7;
      g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      g.strokeStyle = '#86a457'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(ax, ay - 2); g.lineTo(bx, by - 2); g.stroke();
    }
  }
}

/** Goal marks drawn over the scenery and under the build; `t` waves the flag. */
export function drawGoalMarks(g, level, t) {
  const goal = level.goal;
  if (goal.flag) {
    const [x, y] = goal.flag;
    g.strokeStyle = '#2a2a2e'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 110); g.stroke();
    g.fillStyle = '#ffcf3f';
    g.beginPath(); g.moveTo(x, y - 110);
    for (let i = 0; i <= 6; i++) g.lineTo(x + i * 10, y - 110 + Math.sin(t * 5 + i * 0.9) * 4);
    for (let i = 6; i >= 0; i--) g.lineTo(x + i * 10, y - 74 + Math.sin(t * 5 + i * 0.9) * 4);
    g.closePath(); g.fill();
    g.fillStyle = '#1d1d22';
    for (let i = 0; i < 6; i += 2) g.fillRect(x + i * 10 + 2, y - 106 + Math.sin(t * 5 + i * 0.9) * 4, 9, 9);
    g.strokeStyle = 'rgba(255,207,63,0.35)'; g.setLineDash([8, 8]); g.lineWidth = 2;
    g.beginPath(); g.moveTo(goal.x, y - 160); g.lineTo(goal.x, y + 10); g.stroke(); g.setLineDash([]);
  }
  if (goal.type === 'inside') {
    const [x0, y0, x1, y1] = goal.box;
    g.fillStyle = 'rgba(255,207,63,0.16)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = 'rgba(255,207,63,0.8)'; g.setLineDash([10, 6]); g.lineWidth = 2;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    g.fillStyle = '#ffcf3f'; g.font = 'bold 20px system-ui, sans-serif'; g.textAlign = 'center';
    g.fillText('HOPPER', (x0 + x1) / 2, y0 - 12);
  }
  if (goal.type === 'below') {
    const [x0, y, x1] = goal.line;
    g.strokeStyle = 'rgba(255,72,60,0.9)'; g.setLineDash([14, 8]); g.lineWidth = 3;
    g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.setLineDash([]);
    // Right-aligned at the far end of the line, clear of the tower that stands over its middle.
    g.fillStyle = '#ff5a4a'; g.font = 'bold 18px system-ui, sans-serif'; g.textAlign = 'right';
    g.fillText('CAP BELOW THIS LINE', x1, y - 10);
  }
  if (level.buildZone) {
    const [x0, y0, x1, y1] = level.buildZone;
    g.fillStyle = 'rgba(120,200,255,0.10)'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.strokeStyle = 'rgba(120,200,255,0.7)'; g.setLineDash([8, 6]); g.lineWidth = 2;
    g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
    g.fillStyle = 'rgba(160,220,255,0.95)'; g.font = 'bold 16px system-ui, sans-serif'; g.textAlign = 'left';
    g.fillText('BUILD BAY', x0 + 8, y0 + 20);
  }
}
