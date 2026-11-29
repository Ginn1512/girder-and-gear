// The test camera: while a build runs it eases toward the moving parts (and the job's target),
// zooming in up to 1.6x when the action is compact and back out when it spreads. While building
// it rests on the whole yard. Press F to stop following.
import { WORLD } from './config.js';

export function createCamera() {
  const cam = { x: WORLD.width / 2, y: WORLD.height / 2, zoom: 1, follow: true };

  function rest() { cam.x = WORLD.width / 2; cam.y = WORLD.height / 2; cam.zoom = 1; }

  function clampCentre() {
    const hw = WORLD.width / 2 / cam.zoom, hh = WORLD.height / 2 / cam.zoom;
    cam.x = Math.max(hw, Math.min(WORLD.width - hw, cam.x));
    cam.y = Math.max(hh, Math.min(WORLD.height - hh, cam.y));
  }

  /** Ease toward the moving parts; `snap` jumps straight there (screenshot scenes). */
  function track(nodes, level, snap = false) {
    if (!cam.follow) { rest(); return; }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, moving = 0;
    for (const n of nodes) {
      if (n.fixed || n.lost) continue;
      const fast = Math.hypot(n.x - n.px, n.y - n.py) > 0.15 || n.kind !== 'joint';
      if (!fast) continue;
      moving++;
      x0 = Math.min(x0, n.x); x1 = Math.max(x1, n.x); y0 = Math.min(y0, n.y); y1 = Math.max(y1, n.y);
    }
    let tx = WORLD.width / 2, ty = WORLD.height / 2, tz = 1;
    if (moving > 0) {
      const pad = 260;
      const w = x1 - x0 + pad * 2, h = y1 - y0 + pad * 1.4;
      tz = Math.max(1, Math.min(1.6, Math.min(WORLD.width / w, WORLD.height / h)));
      tx = (x0 + x1) / 2; ty = (y0 + y1) / 2 - 20;
    }
    const k = snap ? 1 : 0.05;
    cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.zoom += (tz - cam.zoom) * k;
    clampCentre();
  }

  return { cam, rest, track };
}
