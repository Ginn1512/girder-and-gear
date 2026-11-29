// Procedural textures painted once into small canvases: layered quarry rock, timber grain, a
// riveted girder strip and woven rope. No image files: every pixel comes from this code.
import { createRandom } from '../random.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function rockTexture(seed, tint = [122, 98, 78]) {
  const c = canvas(256, 256);
  const g = c.getContext('2d');
  const rnd = createRandom(seed);
  const [r0, g0, b0] = tint;
  for (let y = 0; y < 256; y += 2) {
    const band = Math.sin(y * 0.09 + Math.sin(y * 0.021) * 3) * 0.5 + 0.5;
    const k = 0.78 + band * 0.22;
    g.fillStyle = `rgb(${(r0 * k) | 0},${(g0 * k) | 0},${(b0 * k) | 0})`;
    g.fillRect(0, y, 256, 2);
  }
  for (let i = 0; i < 900; i++) {
    const x = rnd.next() * 256, y = rnd.next() * 256, s = rnd.range(1, 3.5);
    const l = rnd.next() < 0.5 ? 0 : 255;
    g.fillStyle = `rgba(${l},${l},${l},${rnd.range(0.04, 0.14)})`;
    g.fillRect(x, y, s, s);
  }
  g.strokeStyle = 'rgba(40,28,20,0.25)';
  g.lineWidth = 1;
  for (let i = 0; i < 14; i++) {
    let x = rnd.next() * 256, y = rnd.next() * 256;
    g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 5; k++) { x += rnd.range(-14, 14); y += rnd.range(4, 16); g.lineTo(x, y); }
    g.stroke();
  }
  return c;
}

export function woodTexture(seed) {
  const c = canvas(160, 12);
  const g = c.getContext('2d');
  const rnd = createRandom(seed);
  g.fillStyle = '#b4763e';
  g.fillRect(0, 0, 160, 12);
  for (let y = 0; y < 12; y++) {
    const shade = 0.75 + 0.25 * Math.sin(y * 1.7 + rnd.next());
    g.fillStyle = `rgba(92,50,20,${(1 - shade) * 0.9})`;
    g.fillRect(0, y, 160, 1);
  }
  g.strokeStyle = 'rgba(70,36,14,0.45)';
  for (let i = 0; i < 7; i++) {
    const y = rnd.range(1, 11);
    g.beginPath(); g.moveTo(0, y);
    for (let x = 0; x <= 160; x += 10) g.lineTo(x, y + Math.sin(x * 0.07 + i) * 1.3);
    g.stroke();
  }
  for (let i = 0; i < 3; i++) {
    g.fillStyle = 'rgba(80,40,16,0.5)';
    g.beginPath(); g.ellipse(rnd.range(10, 150), rnd.range(3, 9), 4, 1.8, 0, 0, Math.PI * 2); g.fill();
  }
  return c;
}

export function roadTexture() {
  const c = canvas(48, 16);
  const g = c.getContext('2d');
  for (let x = 0; x < 48; x += 12) {
    g.fillStyle = x % 24 === 0 ? '#8a5a32' : '#7d5130';
    g.fillRect(x, 0, 11, 16);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(x + 11, 0, 1, 16);
    g.fillStyle = 'rgba(255,230,190,0.15)';
    g.fillRect(x, 0, 11, 2);
  }
  g.fillStyle = '#54585e';
  g.fillRect(0, 12, 48, 4);
  return c;
}

export function steelTexture() {
  const c = canvas(40, 14);
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 14);
  grad.addColorStop(0, '#cfd6dd'); grad.addColorStop(0.45, '#8c97a3'); grad.addColorStop(1, '#4b5561');
  g.fillStyle = grad; g.fillRect(0, 0, 40, 14);
  g.fillStyle = 'rgba(20,26,32,0.55)';
  g.fillRect(0, 6, 40, 2);
  for (const x of [8, 28]) {
    g.fillStyle = '#39414a'; g.beginPath(); g.arc(x, 3.2, 1.6, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#39414a'; g.beginPath(); g.arc(x, 10.8, 1.6, 0, Math.PI * 2); g.fill();
  }
  return c;
}

export function ropeTexture() {
  const c = canvas(12, 6);
  const g = c.getContext('2d');
  g.fillStyle = '#c9a86a'; g.fillRect(0, 0, 12, 6);
  g.strokeStyle = '#7a6138'; g.lineWidth = 1.6;
  for (let x = -6; x < 18; x += 6) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x + 6, 0); g.stroke(); }
  return c;
}
