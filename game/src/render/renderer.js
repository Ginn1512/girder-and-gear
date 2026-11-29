// Puts a frame together: camera (the 1600 x 900 yard fitted to the window, with impact shake),
// cached scenery, goal marks, the build (from the blueprint while editing, from the simulation
// while testing), motion trails behind fast round parts, effects, and the editor's guides.
import { BUILD, MATERIALS, WORLD } from '../config.js';
import { drawGoalMarks, paintBackdrop } from './backdrop.js';
import { drawBeam, drawBuild } from './parts.js';

export function createRenderer(canvas) {
  const g = canvas.getContext('2d');
  let backdrop = null, backdropKey = null;
  const view = { scale: 1, ox: 0, oy: 0, dpr: 1 };
  const live = { scale: 1, tx: 0, ty: 0 };
  const trails = new Map();

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    view.dpr = dpr;
    view.scale = Math.min(w / WORLD.width, h / WORLD.height);
    view.ox = (w - WORLD.width * view.scale) / 2;
    view.oy = (h - WORLD.height * view.scale) / 2;
  }

  const toWorld = (sx, sy) => ({ x: (sx - live.tx) / live.scale, y: (sy - live.ty) / live.scale });

  function trackTrails(nodes) {
    for (const n of nodes) {
      if (n.kind !== 'boulder' && n.kind !== 'wheel') continue;
      let t = trails.get(n);
      if (!t) { t = []; trails.set(n, t); }
      const speed = Math.hypot(n.x - n.px, n.y - n.py);
      t.push({ x: n.x, y: n.y, s: speed });
      if (t.length > 26) t.shift();
    }
  }

  function drawTrails() {
    for (const [n, t] of trails) {
      if (n.lost || t.length < 2) continue;
      for (let i = 1; i < t.length; i++) {
        if (t[i].s < 1.1) continue;
        g.strokeStyle = `rgba(255,236,190,${(i / t.length) * 0.45})`;
        g.lineWidth = n.r * 0.9 * (i / t.length);
        g.lineCap = 'round';
        g.beginPath(); g.moveTo(t[i - 1].x, t[i - 1].y); g.lineTo(t[i].x, t[i].y); g.stroke();
      }
    }
  }

  function drawGrid() {
    g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= WORLD.width; x += BUILD.grid) { g.moveTo(x, 0); g.lineTo(x, WORLD.height); }
    for (let y = 0; y <= WORLD.height; y += BUILD.grid) { g.moveTo(0, y); g.lineTo(WORLD.width, y); }
    g.stroke();
  }

  function drawGuides(edit, time) {
    if (edit.plan) {
      const p = edit.plan;
      g.globalAlpha = p.ok ? 0.85 : 0.4;
      drawBeam(g, { a: p.from, b: p.to, mat: edit.tool, load: 0, rest: p.len }, { stressView: false, running: false, time });
      g.globalAlpha = 1;
      const mx = (p.from.x + p.to.x) / 2, my = (p.from.y + p.to.y) / 2 - 18;
      const label = p.ok ? `${Math.round(p.len)} px · $${p.cost}` : 'can’t build here';
      g.font = 'bold 15px system-ui, sans-serif'; g.textAlign = 'center';
      const w = g.measureText(label).width + 16;
      g.fillStyle = p.ok ? 'rgba(20,24,30,0.85)' : 'rgba(120,20,20,0.85)';
      g.fillRect(mx - w / 2, my - 15, w, 22);
      g.fillStyle = '#fff'; g.fillText(label, mx, my + 1);
      if (p.len >= MATERIALS[edit.tool].maxLength - 0.5) { g.strokeStyle = 'rgba(255,207,63,0.8)'; g.beginPath(); g.arc(p.to.x, p.to.y, 10, 0, Math.PI * 2); g.stroke(); }
    }
    if (edit.hover) {
      g.strokeStyle = edit.hoverColor ?? 'rgba(255,255,255,0.85)'; g.lineWidth = 2;
      g.beginPath(); g.arc(edit.hover.x, edit.hover.y, edit.hoverRadius ?? 12, 0, Math.PI * 2); g.stroke();
    }
  }

  /** The key to stress view, pinned to the top right of the screen. */
  function drawStressLegend(w) {
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    const x = w - 270, y = 72;
    g.fillStyle = 'rgba(22,20,26,0.86)'; g.fillRect(x, y, 256, 50);
    g.strokeStyle = 'rgba(255,207,63,0.35)'; g.strokeRect(x + 0.5, y + 0.5, 255, 49);
    g.fillStyle = '#f3ead8'; g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'left';
    g.fillText('STRESS VIEW: load on each part', x + 10, y + 17);
    const bar = g.createLinearGradient(x + 10, 0, x + 246, 0);
    bar.addColorStop(0, 'rgb(60,210,40)'); bar.addColorStop(0.5, 'rgb(255,190,40)'); bar.addColorStop(1, 'rgb(255,30,40)');
    g.fillStyle = bar; g.fillRect(x + 10, y + 25, 236, 8);
    g.fillStyle = '#b9ad98'; g.font = '11px system-ui, sans-serif';
    g.fillText('relaxed', x + 10, y + 45); g.textAlign = 'right'; g.fillText('about to snap', x + 246, y + 45);
  }

  /** frame: { level, nodes, beams, effects, running, time, stressView, edit } */
  function draw(frame) {
    if (backdropKey !== frame.level.key) { backdrop = paintBackdrop(frame.level); backdropKey = frame.level.key; trails.clear(); }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    g.fillStyle = '#121318'; g.fillRect(0, 0, w, h);
    const shake = frame.effects ? frame.effects.shake() : 0;
    const sx = shake ? Math.sin(frame.time * 91) * shake : 0, sy = shake ? Math.cos(frame.time * 77) * shake : 0;
    const cam = frame.camera ?? { x: WORLD.width / 2, y: WORLD.height / 2, zoom: 1 };
    live.scale = view.scale * cam.zoom;
    live.tx = view.ox + (WORLD.width / 2) * view.scale - cam.x * live.scale;
    live.ty = view.oy + (WORLD.height / 2) * view.scale - cam.y * live.scale;
    g.setTransform(view.dpr * live.scale, 0, 0, view.dpr * live.scale, view.dpr * (live.tx + sx), view.dpr * (live.ty + sy));
    g.drawImage(backdrop, 0, 0);
    if (!frame.running && frame.edit && frame.edit.grid) drawGrid();
    drawGoalMarks(g, frame.level, frame.time);
    if (frame.running && frame.traces) frame.traces.draw(g);
    if (frame.running) { trackTrails(frame.nodes); drawTrails(); } else trails.clear();
    drawBuild(g, frame.nodes, frame.beams, { stressView: frame.stressView, running: frame.running, time: frame.time, locked: !frame.running });
    if (frame.effects) frame.effects.draw(g);
    if (!frame.running && frame.edit) drawGuides(frame.edit, frame.time);
    if (frame.stressView) drawStressLegend(w);
  }

  return { draw, resize, toWorld, view };
}
