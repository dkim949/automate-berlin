import { epsilon, footprint, rounded, wall_polygon } from './geometry.js';

// The moving body is a disc. A link sweeps a capsule, including both endpoints.
function distance2(p, a, b) {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const u = p[0] - a[0],
    v = p[1] - a[1];
  const t = Math.max(0, Math.min(1, (u * x + v * y) / (x * x + y * y || 1)));
  return (u - t * x) ** 2 + (v - t * y) ** 2;
}

function side(a, b, p) {
  return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
}

function hits(a, b, { polygon, limit }) {
  if (polygon.length === 1) return distance2(polygon[0], a, b) < limit;
  let positive = false,
    negative = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const p = polygon[j],
      q = polygon[i];
    const left = side(p, q, a);
    positive ||= left > 0;
    negative ||= left < 0;
    // The closest pair is an endpoint and an edge, unless the segments cross.
    if (
      distance2(a, p, q) < limit ||
      distance2(b, p, q) < limit ||
      distance2(p, a, b) < limit ||
      (left * side(p, q, b) < 0 && side(a, b, p) * side(a, b, q) < 0)
    )
      return true;
  }
  return !(positive && negative); // a is inside the convex piece
}

function obstacles(plan, radius) {
  const result = [];
  function add(polygon, r = radius) {
    const xs = polygon.map((p) => p[0]),
      ys = polygon.map((p) => p[1]);
    const lo = [Math.min(...xs) - r, Math.min(...ys) - r];
    const hi = [Math.max(...xs) + r, Math.max(...ys) + r];
    const box =
      polygon.length === 4 &&
      polygon.every((p, i) => {
        const q = polygon[(i + 1) % 4];
        return p[0] === q[0] || p[1] === q[1];
      });
    result.push({ polygon, limit: (r - epsilon) ** 2, lo, hi, box });
  }
  for (const wall of plan.walls) {
    if (wall.thickness > 0 && (wall.x1 !== wall.x2 || wall.y1 !== wall.y2)) add(wall_polygon(wall));
  }
  for (const item of plan.items) {
    if (item.type === 'rug') continue;
    if (!rounded.has(item.type)) {
      for (const polygon of footprint(item)) add(polygon);
    } else if (item.w === item.d) {
      add([[item.x, item.y]], radius + item.w / 2);
    } else {
      // Intersect consecutive unit-circle tangents before the affine ellipse
      // transform. A polygon through the sampled vertices cuts inside the curve.
      const [outline] = footprint(item);
      const k = 1 / (2 * Math.cos(Math.PI / outline.length) ** 2);
      add(
        outline.map(([x, y], i) => {
          const [u, v] = outline[(i + 1) % outline.length];
          return [item.x + (x + u - 2 * item.x) * k, item.y + (y + v - 2 * item.y) * k];
        })
      );
    }
  }
  return result;
}

// A cross section between the endpoints covered by overlapping forbidden
// intervals proves a barrier. Use only actual box spans, never rounded corners.
function barrier(boxes, axis, span, r, start, end) {
  const other = 1 - axis;
  const from = Math.min(start[axis], end[axis]),
    to = Math.max(start[axis], end[axis]);
  boxes.sort((a, b) => a.lo[other] - b.lo[other]);
  // Check jambs too: the fully opened leaf often starts exactly at the
  // wall face. Testing only the wall centre would miss the reduced aperture.
  const cuts = new Set(
    boxes.flatMap(({ lo, hi }) => [lo[axis] + r, (lo[axis] + hi[axis]) / 2, hi[axis] - r])
  );
  for (const cut of cuts) {
    if (cut <= from || cut >= to) continue;
    let covered = r;
    for (const { lo, hi } of boxes) {
      if (lo[other] >= covered - 2 * epsilon) break;
      if (cut >= lo[axis] + r && cut <= hi[axis] - r) covered = Math.max(covered, hi[other]);
      if (covered > span - r + epsilon) return true;
    }
  }
  return false;
}

/**
 * Find one walkable centre line for a given width in cm. Input walls already
 * describe the door openings and open leaves. Visibility never changes physics.
 * A grid miss alone cannot prove that the endpoints are disconnected.
 */
export function route(plan) {
  const { start, end, width } = plan.route;
  const r = width / 2;
  const fail = (status, step = 0) => ({ status, step, path: [] });
  const inside = ([x, y]) =>
    x >= r - epsilon && y >= r - epsilon && x <= plan.w - r + epsilon && y <= plan.d - r + epsilon;
  if (!(r > epsilon) || !inside(start) || !inside(end)) return fail('endpoint');
  const shapes = obstacles(plan, r);
  function clear(a, b) {
    const x0 = Math.min(a[0], b[0]),
      x1 = Math.max(a[0], b[0]);
    const y0 = Math.min(a[1], b[1]),
      y1 = Math.max(a[1], b[1]);
    for (const shape of shapes) {
      if (x1 < shape.lo[0] || y1 < shape.lo[1] || x0 > shape.hi[0] || y0 > shape.hi[1]) continue;
      if (hits(a, b, shape)) return false;
    }
    return true;
  }
  if (!clear(start, start) || !clear(end, end)) return fail('endpoint');
  if (clear(start, end)) return { status: 'clear', path: [start, end], step: 0 };
  const boxes = shapes.filter((shape) => shape.box);
  if (barrier(boxes, 0, plan.d, r, start, end) || barrier(boxes, 1, plan.w, r, start, end))
    return fail('blocked');

  // Include exact endpoint and tangent coordinates to find snug passages.
  // Limit both uniform samples and extra coordinates for large projects.
  const step = Math.max(5, Math.ceil(Math.max(plan.w, plan.d) / 140));
  function samples(axis, span) {
    const values = new Set([start[axis], end[axis], r, span - r]);
    for (let v = r + step; v < span - r; v += step) values.add(v);
    for (const { lo, hi } of shapes) {
      if (values.size >= 192) break;
      for (const v of [lo[axis], hi[axis]]) if (v > r && v < span - r) values.add(v);
    }
    return [...values].sort((a, b) => a - b);
  }
  const xs = samples(0, plan.w),
    ys = samples(1, plan.d);
  const cols = xs.length,
    count = cols * ys.length;
  const index = ([x, y]) => ys.indexOf(y) * cols + xs.indexOf(x);
  const point = (i) => [xs[i % cols], ys[Math.floor(i / cols)]];
  const first = index(start),
    last = index(end);
  const queue = new Int32Array(count),
    prev = new Int32Array(count).fill(-1);
  queue[0] = prev[first] = first;
  let tail = 1;
  for (let head = 0; head < tail && prev[last] < 0; head++) {
    const i = queue[head],
      p = point(i);
    for (const j of [i - cols, i + cols, i - 1, i + 1]) {
      if (j < 0 || j >= count || prev[j] >= 0) continue;
      const q = point(j);
      if (p[0] !== q[0] && p[1] !== q[1]) continue; // row wrap
      if (!clear(p, q)) continue;
      prev[j] = i;
      queue[tail++] = j;
    }
  }
  if (prev[last] < 0) return fail('uncertain', step);
  // Remove grid steps only when the entire shortcut is also clear.
  const path = [end];
  let anchor = end;
  for (let i = last; i !== first; i = prev[i]) {
    if (!clear(anchor, point(prev[i]))) {
      anchor = point(i);
      path.push(anchor);
    }
  }
  path.push(start);
  return { status: 'clear', step, path: path.reverse() };
}
