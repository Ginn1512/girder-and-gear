// Solid ground as closed polygons (cliffs, hills, ledges). Each polygon keeps its bounding box so
// a point far away skips it. `nearestSurface` answers: is this point inside the rock (or within
// `radius` of it), and if so which way is out and how far.

export function createTerrain(polygons) {
  const solids = polygons.map((points) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const [x, y] of points) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
    return { points, minX, minY, maxX, maxY };
  });
  return { solids, nearestSurface: (x, y, radius) => nearestSurface(solids, x, y, radius), surfaceHeight: (x) => surfaceHeight(solids, x) };
}

function insidePolygon(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function closestOnPolygon(points, x, y) {
  let best = Infinity, bx = 0, by = 0;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j];
    const [cx, cy] = points[i];
    const dx = cx - ax, dy = cy - ay;
    const len2 = dx * dx + dy * dy || 1;
    let t = ((x - ax) * dx + (y - ay) * dy) / len2;
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const px = ax + dx * t, py = ay + dy * t;
    const d2 = (x - px) * (x - px) + (y - py) * (y - py);
    if (d2 < best) { best = d2; bx = px; by = py; }
  }
  return { x: bx, y: by, dist: Math.sqrt(best) };
}

/** The deepest contact of a circle at (x, y) with any solid, or null: normal points out of the rock. */
function nearestSurface(solids, x, y, radius) {
  let hit = null;
  for (const s of solids) {
    if (x < s.minX - radius || x > s.maxX + radius || y < s.minY - radius || y > s.maxY + radius) continue;
    const inside = insidePolygon(s.points, x, y);
    const c = closestOnPolygon(s.points, x, y);
    if (!inside && c.dist >= radius) continue;
    let nx, ny;
    if (c.dist < 1e-6) { nx = 0; ny = -1; } else if (inside) { nx = (c.x - x) / c.dist; ny = (c.y - y) / c.dist; } else { nx = (x - c.x) / c.dist; ny = (y - c.y) / c.dist; }
    const depth = inside ? c.dist + radius : radius - c.dist;
    if (hit === null || depth > hit.depth) hit = { nx, ny, depth };
  }
  return hit;
}

/** The highest rock surface straight below the sky at column x (for placing parts and drawing). */
function surfaceHeight(solids, x) {
  let top = Infinity;
  for (const s of solids) {
    if (x < s.minX || x > s.maxX) continue;
    for (let y = s.minY; y <= s.maxY; y += 2) {
      if (insidePolygon(s.points, x, y)) { top = Math.min(top, y); break; }
    }
  }
  return top;
}
