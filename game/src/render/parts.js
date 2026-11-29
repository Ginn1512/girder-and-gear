// Drawing the build itself: each material has its own look (planked road deck, grained timber,
// riveted steel, woven rope that sags when slack, coiled springs, finned rocket tubes), and every
// beam blushes from amber to red as its load nears its breaking point. Wheels spin their treads,
// boulders roll their cracks, bolts sit on hex plates.
import { PARTS } from '../config.js';
import { roadTexture, ropeTexture, steelTexture, woodTexture } from './textures.js';

let tex = null;
function textures(g) {
  if (tex) return tex;
  tex = {
    road: g.createPattern(roadTexture(), 'repeat'),
    wood: g.createPattern(woodTexture(7), 'repeat'),
    steel: g.createPattern(steelTexture(), 'repeat'),
    rope: g.createPattern(ropeTexture(), 'repeat'),
  };
  return tex;
}

const WIDTH = { road: 14, wood: 10, steel: 12, rope: 4, spring: 10, rocket: 16 };

/** amber → red as a part nears its limit; null while it is relaxed. */
export function stressColor(load, always, peak = 1) {
  if (!always && load < 0.45) return null;
  const k = Math.max(0, Math.min(1, always ? load / Math.max(0.2, peak) : (load - 0.45) / 0.55));
  const r = 60 + 195 * Math.min(1, k * 1.6);
  const gr = always ? 210 - 180 * Math.max(0, k - 0.35) / 0.65 : 200 - 190 * k;
  return `rgba(${r | 0},${gr | 0},40,${always ? 0.62 : 0.25 + 0.6 * k})`;
}

function beamFrame(g, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len = Math.hypot(dx, dy);
  g.translate(a.x, a.y);
  g.rotate(Math.atan2(dy, dx));
  return len;
}

function drawSpring(g, len) {
  g.strokeStyle = '#2f3b44'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(0, 0);
  const coils = 9;
  for (let i = 1; i < coils * 2; i++) g.lineTo((len * i) / (coils * 2), i % 2 ? -7 : 7);
  g.lineTo(len, 0); g.stroke();
  g.strokeStyle = '#9fd3c7'; g.lineWidth = 2.4; g.stroke();
}

/** A rocket's exhaust: drawn after round parts, behind whatever sits at the tube's tail. */
function drawFlame(g, beam, t) {
  const { a, b } = beam;
  g.save();
  beamFrame(g, a, b);
  const back = a.r > 6 ? a.r : 0;
  const flick = 0.8 + Math.sin(t * 60) * 0.2;
  g.translate(-back, 0);
  const flame = g.createLinearGradient(0, 0, -70 * flick, 0);
  flame.addColorStop(0, 'rgba(255,250,210,1)'); flame.addColorStop(0.35, 'rgba(255,170,40,0.95)'); flame.addColorStop(1, 'rgba(255,60,20,0)');
  g.fillStyle = flame;
  g.shadowColor = 'rgba(255,140,40,0.9)'; g.shadowBlur = 18;
  g.beginPath(); g.moveTo(4, -9); g.quadraticCurveTo(-76 * flick, 0, 4, 9); g.closePath(); g.fill();
  g.restore();
}

function drawRocket(g, len) {
  const body = g.createLinearGradient(0, -8, 0, 8);
  body.addColorStop(0, '#f4f1ea'); body.addColorStop(0.5, '#c9c3b6'); body.addColorStop(1, '#7c776d');
  g.fillStyle = body; g.fillRect(4, -7, len - 14, 14);
  g.fillStyle = '#d2452f';
  g.beginPath(); g.moveTo(len - 10, -7); g.lineTo(len + 2, 0); g.lineTo(len - 10, 7); g.closePath(); g.fill();
  g.fillRect(10, -7, 6, 14);
  g.beginPath(); g.moveTo(6, -7); g.lineTo(-2, -13); g.lineTo(14, -7); g.fill();
  g.beginPath(); g.moveTo(6, 7); g.lineTo(-2, 13); g.lineTo(14, 7); g.fill();
  g.fillStyle = '#3a3a3a'; g.fillRect(0, -5, 5, 10);
}

export function drawBeam(g, beam, opts) {
  const { a, b } = beam;
  const mat = beam.mat;
  g.save();
  const len = beamFrame(g, a, b);
  const w = WIDTH[mat];
  const T = textures(g);
  if (mat === 'rope') {
    const slack = Math.max(0, (beam.rest ?? len) - len);
    const sag = Math.min(40, Math.sqrt(slack * len) * 0.6);
    g.strokeStyle = T.rope; g.lineWidth = w;
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len / 2, sag * 2, len, 0); g.stroke();
  } else if (mat === 'spring') drawSpring(g, len);
  else if (mat === 'rocket') drawRocket(g, len);
  else {
    g.fillStyle = 'rgba(0,0,0,0.28)';
    g.fillRect(-2, -w / 2 + 3, len + 4, w);
    g.fillStyle = T[mat];
    g.fillRect(-2, -w / 2, len + 4, w);
    g.strokeStyle = 'rgba(20,14,10,0.55)'; g.lineWidth = 1;
    g.strokeRect(-2, -w / 2, len + 4, w);
  }
  const tint = stressColor(beam.load ?? 0, opts.stressView, opts.peak);
  if (tint && mat !== 'rocket' && !beam.unbreakable) {
    g.fillStyle = tint;
    g.fillRect(-1, -w / 2 - 1, len + 2, w + 2);
    if ((beam.load ?? 0) > 0.8) { g.shadowColor = 'rgba(255,60,20,0.9)'; g.shadowBlur = 12; g.fillRect(len * 0.25, -1, len * 0.5, 2); }
  }
  if (opts.locked && beam.locked && mat === 'steel') {
    g.fillStyle = 'rgba(255,207,63,0.22)'; g.fillRect(0, -w / 2, len, w);
  }
  g.restore();
}

export function drawJoint(g, n) {
  if (n.anchor || n.fixed) {
    g.fillStyle = '#2b2f36';
    g.beginPath();
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; g.lineTo(n.x + Math.cos(a) * 11, n.y + Math.sin(a) * 11); }
    g.closePath(); g.fill();
    g.fillStyle = '#e1b33c';
    g.beginPath(); g.arc(n.x, n.y, 6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#7a5c14'; g.fillRect(n.x - 4, n.y - 1, 8, 2);
    return;
  }
  g.fillStyle = '#1f252b'; g.beginPath(); g.arc(n.x, n.y, 5.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#c8d0d8'; g.beginPath(); g.arc(n.x - 1, n.y - 1, 3, 0, Math.PI * 2); g.fill();
}

export function drawWheel(g, part) {
  // A wheel still on the drawing board has no radius of its own yet: give it the yard's standard one.
  const n = part.r ? part : { ...part, r: PARTS.wheel.radius };
  g.save();
  g.translate(n.x, n.y);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(2, n.r - 2, n.r * 0.9, 5, 0, 0, Math.PI * 2); g.fill();
  g.rotate(n.angle ?? 0);
  g.fillStyle = '#1c1d20'; g.beginPath(); g.arc(0, 0, n.r, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#3b3d42'; g.lineWidth = 4;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * (n.r - 4), Math.sin(a) * (n.r - 4)); g.lineTo(Math.cos(a) * n.r, Math.sin(a) * n.r); g.stroke(); }
  g.fillStyle = n.motor ? '#e8742a' : '#9aa3ad';
  g.beginPath(); g.arc(0, 0, n.r * 0.55, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * n.r * 0.5, Math.sin(a) * n.r * 0.5); g.stroke(); }
  g.fillStyle = '#20242a'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill();
  if (n.motor) { g.fillStyle = '#ffe28a'; g.beginPath(); g.moveTo(-2, -9); g.lineTo(3, -2); g.lineTo(0, -2); g.lineTo(2, 7); g.lineTo(-3, 0); g.lineTo(0, 0); g.closePath(); g.fill(); }
  g.restore();
}

export function drawBoulder(g, part) {
  const n = part.r ? part : { ...part, r: part.look === 'crate' ? 17 : PARTS.boulder.radius };
  g.save();
  g.translate(n.x, n.y);
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(3, n.r - 1, n.r, 5, 0, 0, Math.PI * 2); g.fill();
  g.rotate(n.angle ?? 0);
  if (n.look === 'crate') {
    const s = n.r * 1.7;
    g.fillStyle = '#c48a4a'; g.fillRect(-s / 2, -s / 2, s, s);
    g.strokeStyle = '#6b4120'; g.lineWidth = 3; g.strokeRect(-s / 2, -s / 2, s, s);
    g.beginPath(); g.moveTo(-s / 2, -s / 2); g.lineTo(s / 2, s / 2); g.moveTo(s / 2, -s / 2); g.lineTo(-s / 2, s / 2); g.stroke();
    g.fillStyle = '#2b2b2b'; g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('ORE', 0, 4);
    g.restore();
    return;
  }
  const grad = g.createRadialGradient(-n.r * 0.35, -n.r * 0.4, 2, 0, 0, n.r);
  grad.addColorStop(0, '#b9aa98'); grad.addColorStop(1, '#5f5246');
  g.fillStyle = grad;
  g.beginPath();
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; const k = 0.86 + ((i * 37) % 10) / 70; g.lineTo(Math.cos(a) * n.r * k, Math.sin(a) * n.r * k); }
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(40,30,22,0.6)'; g.lineWidth = 1.6;
  g.beginPath(); g.moveTo(-n.r * 0.7, -n.r * 0.35); g.lineTo(-n.r * 0.25, -n.r * 0.2); g.lineTo(-n.r * 0.3, n.r * 0.25); g.stroke();
  g.beginPath(); g.moveTo(n.r * 0.2, n.r * 0.7); g.lineTo(n.r * 0.35, n.r * 0.35); g.lineTo(n.r * 0.65, n.r * 0.3); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.arc(-n.r * 0.3, -n.r * 0.35, n.r * 0.25, 0, Math.PI * 2); g.fill();
  g.restore();
}

/** Everything in a build, back to front: ropes and springs, solid beams, rockets, joints, round parts. */
export function drawBuild(g, nodes, beams, opts) {
  const order = ['rope', 'spring', 'wood', 'steel', 'road', 'rocket'];
  if (opts.stressView) { opts.peak = 0; for (const b of beams) if (!b.broken && !b.unbreakable) opts.peak = Math.max(opts.peak, b.load ?? 0); }
  for (const mat of order) for (const b of beams) if (!b.broken && b.mat === mat) drawBeam(g, b, opts);
  for (const n of nodes) if ((n.kind ?? 'joint') === 'joint' && !n.lost) drawJoint(g, n);
  for (const n of nodes) {
    if (n.lost) continue;
    if (n.kind === 'wheel') drawWheel(g, n);
    else if (n.kind === 'boulder') drawBoulder(g, n);
  }
  if (opts.running) for (const b of beams) if (!b.broken && b.mat === 'rocket' && b.fuel > 0) drawFlame(g, b, opts.time);
}
