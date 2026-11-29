// Toolbar icons, drawn with the same part painters as the yard so the buttons show the real
// materials: a short plank of each beam, a wheel, a boulder, a bolt, an eraser.
import { drawBeam, drawBoulder, drawJoint, drawWheel } from '../render/parts.js';

export function paintIcon(tool) {
  const c = document.createElement('canvas');
  c.width = 88; c.height = 88;
  const g = c.getContext('2d');
  g.scale(2, 2);
  const opts = { stressView: false, running: tool === 'rocket', time: 0.3 };
  if (['road', 'wood', 'steel', 'rope', 'spring', 'rocket'].includes(tool)) {
    const a = { x: 8, y: 34 }, b = { x: 36, y: 10 };
    drawBeam(g, { a, b, mat: tool, load: 0, rest: tool === 'rope' ? 44 : 37, fuel: 1 }, opts);
    if (tool !== 'rocket') { drawJoint(g, a); drawJoint(g, b); }
  } else if (tool === 'wheel' || tool === 'motor') drawWheel(g, { x: 22, y: 22, r: 15, angle: 0.4, motor: tool === 'motor' ? 1 : 0 });
  else if (tool === 'boulder') drawBoulder(g, { x: 22, y: 22, r: 15, angle: 0.3 });
  else if (tool === 'anchor') drawJoint(g, { x: 22, y: 22, anchor: true });
  else if (tool === 'erase') {
    g.translate(22, 22); g.rotate(-0.6);
    g.fillStyle = '#e36a6a'; g.fillRect(-14, -8, 18, 16);
    g.fillStyle = '#efe6d8'; g.fillRect(4, -8, 10, 16);
    g.strokeStyle = '#2a2a2a'; g.lineWidth = 1.5; g.strokeRect(-14, -8, 28, 16);
  }
  return c;
}
