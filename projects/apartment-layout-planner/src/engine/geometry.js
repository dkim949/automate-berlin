/**
 * Plan coordinates are in centimetres. X grows rightward, Y downward.
 * The room edge is the inside face of the shell. Interior walls follow
 * their centre line, with square cuts at both ends.
 *
 * @typedef {[number, number]} Point
 * @typedef {Point[]} Polygon
 * @typedef {{x1:number,y1:number,x2:number,y2:number,thickness:number}} Wall
 * @typedef {{id?:string,type:string,x:number,y:number,w:number,d:number,a?:number,flip?:boolean,hidden?:boolean}} Item
 * @typedef {{w:number,d:number,walls:Wall[],items:Item[]}} Plan
 */

export const epsilon = 1e-7;
export const rounded = new Set(['round', 'stool', 'ellipse', 'coat', 'floorlamp', 'plant']);
const seats = new Set(['chair', 'office', 'stool']);
const tables = new Set(['desk', 'dining', 'vanity', 'island']);
const unit_circle = Array.from({ length: 32 }, (_, i) => {
  const angle = (2 * Math.PI * i) / 32;
  return [Math.cos(angle), Math.sin(angle)];
});

/** @param {Point} a @param {Point} b @returns {number} Distance in cm. */
export function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

/**
 * Return the occupied convex pieces after mirroring and rotating clockwise.
 * @param {Item} o Furniture with a centre position and dimensions.
 * @returns {Polygon[]} World-space outlines.
 */
export function footprint(o) {
  const { w, d } = o;
  const angle = ((o.a || 0) * Math.PI) / 180;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const point = (x, y) => {
    if (o.flip) x = -x;
    return [o.x + x * c - y * s, o.y + x * s + y * c];
  };
  if (rounded.has(o.type)) {
    return [unit_circle.map(([u, v]) => point((w * u) / 2, (d * v) / 2))];
  }
  const rect = (width, depth) => {
    const x = -w / 2,
      y = -d / 2;
    return [point(x, y), point(x + width, y), point(x + width, y + depth), point(x, y + depth)];
  };
  // Match the seat depth and chaise width in the sectional illustration.
  if (o.type === 'sectional') return [rect(w, (d * 95) / 270), rect((w * 95) / 195, d)];
  return [rect(w, d)];
}

/** @param {Wall} wall @returns {Polygon} Four corners of a wall. */
export function wall_polygon(wall) {
  const { x1, y1, x2, y2, thickness } = wall;
  const length = Math.hypot(x2 - x1, y2 - y1);
  const k = length > epsilon ? thickness / (2 * length) : 0;
  const nx = (y1 - y2) * k,
    ny = (x2 - x1) * k;
  return [
    [x1 + nx, y1 + ny],
    [x2 + nx, y2 + ny],
    [x2 - nx, y2 - ny],
    [x1 - nx, y1 - ny],
  ];
}

// Project the moving polygon (p) and fixed polygon (q) on each edge normal.
// Translating the interval avoids rebuilding the polygon for every candidate.
function separated(axes, p, q, dx, dy) {
  for (let i = 0, j = axes.length - 1; i < axes.length; j = i++) {
    const nx = axes[i][1] - axes[j][1],
      ny = axes[j][0] - axes[i][0];
    const norm = Math.hypot(nx, ny);
    if (norm < epsilon) continue;
    let lo = Infinity,
      hi = -Infinity,
      left = Infinity,
      right = -Infinity;
    for (const point of p) {
      const v = nx * point[0] + ny * point[1];
      lo = Math.min(lo, v);
      hi = Math.max(hi, v);
    }
    for (const point of q) {
      const v = nx * point[0] + ny * point[1];
      left = Math.min(left, v);
      right = Math.max(right, v);
    }
    const offset = dx * nx + dy * ny;
    if (hi + offset <= left + epsilon * norm || right <= lo + offset + epsilon * norm) return true;
  }
  return false;
}

function has_area(p) {
  let twice_area = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    twice_area += p[j][0] * p[i][1] - p[j][1] * p[i][0];
  }
  return Math.abs(twice_area) > epsilon;
}

/** @param {Polygon} p @param {Polygon} q @returns {boolean} True if the convex interiors overlap. */
export function overlaps(p, q) {
  return has_area(p) && has_area(q) && !separated(p, p, q, 0, 0) && !separated(q, p, q, 0, 0);
}

function disc_intersects(p, x, y, radius) {
  let positive = true,
    negative = true;
  const limit = Math.max(0, radius - epsilon) ** 2;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const u = x - p[j][0],
      v = y - p[j][1];
    const dx = p[i][0] - p[j][0],
      dy = p[i][1] - p[j][1];
    const len_squared = dx * dx + dy * dy;
    if (len_squared < epsilon * epsilon) continue;
    const side = dx * v - dy * u;
    positive = positive && side > epsilon;
    negative = negative && side < -epsilon;
    const t = Math.max(0, Math.min(1, (u * dx + v * dy) / len_squared));
    if ((u - t * dx) ** 2 + (v - t * dy) ** 2 < limit) return true;
  }
  return positive || negative;
}

/**
 * Test the footprint of a person in the first-person view.
 * @param {Plan} plan @param {number} x @param {number} y
 * @param {number} radius Body radius in cm.
 * @returns {boolean} True at an occupied or out-of-bounds position.
 */
export function blocked(plan, x, y, radius) {
  const r = Math.max(0, radius);
  if (x < r - epsilon || y < r - epsilon || x + r > plan.w + epsilon || y + r > plan.d + epsilon) return true;
  for (const w of plan.walls) {
    const margin = w.thickness / 2 + r;
    if (
      x < Math.min(w.x1, w.x2) - margin ||
      x > Math.max(w.x1, w.x2) + margin ||
      y < Math.min(w.y1, w.y2) - margin ||
      y > Math.max(w.y1, w.y2) + margin
    )
      continue;
    if (w.thickness > 0 && (w.x1 !== w.x2 || w.y1 !== w.y2) && disc_intersects(wall_polygon(w), x, y, r))
      return true;
  }
  for (const o of plan.items) {
    if (o.type === 'rug') continue;
    const dx = x - o.x,
      dy = y - o.y,
      reach = (o.w + o.d) / 2 + r;
    if (dx * dx + dy * dy > reach * reach) continue;
    if (rounded.has(o.type) && o.w === o.d) {
      if (dx * dx + dy * dy < (r + o.w / 2 - epsilon) ** 2) return true;
    } else if (footprint(o).some((p) => disc_intersects(p, x, y, r))) return true;
  }
  return false;
}

export function bounds(p) {
  const xs = p.map((v) => v[0]),
    ys = p.map((v) => v[1]);
  return { x1: Math.min(...xs), x2: Math.max(...xs), y1: Math.min(...ys), y2: Math.max(...ys) };
}

export function placementProbe(plan, o) {
  const shape = footprint({ ...o, x: 0, y: 0 });
  const rect = bounds(shape.flat());
  const obstacles = [];
  function add(p, reason, tuck = null) {
    const b = bounds(p);
    // Broad-phase interval for the centre of the moving piece.
    obstacles.push({
      p,
      reason,
      tuck,
      x1: b.x1 - rect.x2,
      x2: b.x2 - rect.x1,
      y1: b.y1 - rect.y2,
      y2: b.y2 - rect.y1,
    });
  }
  for (const wall of plan.walls) {
    const p = wall_polygon(wall);
    if (has_area(p)) add(p, 'wall');
  }
  for (const other of plan.items) {
    if (o.type === 'rug' || other.type === 'rug' || o === other || (o.id != null && o.id === other.id))
      continue;
    // A chair can tuck in until its centre enters the table footprint.
    let tuck = null;
    if (seats.has(o.type) && tables.has(other.type)) tuck = 'seat';
    if (tables.has(o.type) && seats.has(other.type)) tuck = other;
    for (const p of footprint(other)) add(p, 'item', tuck);
  }
  function hit(x, y) {
    for (const b of obstacles) {
      if (x <= b.x1 + epsilon || x >= b.x2 - epsilon || y <= b.y1 + epsilon || y >= b.y2 - epsilon) continue;
      if (b.tuck) {
        const inside =
          b.tuck === 'seat'
            ? disc_intersects(b.p, x, y, 0)
            : shape.some((p) => disc_intersects(p, b.tuck.x - x, b.tuck.y - y, 0));
        if (inside) return b.reason;
        continue;
      }
      for (const p of shape) {
        if (!separated(p, p, b.p, x, y) && !separated(b.p, p, b.p, x, y)) return b.reason;
      }
    }
    return '';
  }
  return { x1: -rect.x1, x2: plan.w - rect.x2, y1: -rect.y1, y2: plan.d - rect.y2, obstacles, hit };
}

/** @param {Plan} plan @param {Item} o @returns {'edge'|'wall'|'item'|''} First reason for a conflict. */
export function conflict(plan, o) {
  const probe = placementProbe(plan, o);
  if (
    o.x < probe.x1 - epsilon ||
    o.x > probe.x2 + epsilon ||
    o.y < probe.y1 - epsilon ||
    o.y > probe.y2 + epsilon
  )
    return 'edge';
  return probe.hit(o.x, o.y);
}

/**
 * Search from the requested centre outwards. Include obstacle edges to fit
 * tight gaps and a bounded sampling grid for angled or curved shapes.
 * @param {Plan} plan @param {Item} o @param {number} x @param {number} y
 * @returns {{x:number,y:number}|null} Collision-free position or null.
 */
export function find_spot(plan, o, x, y) {
  const probe = placementProbe(plan, o);
  if (probe.x1 > probe.x2 + epsilon || probe.y1 > probe.y2 + epsilon) return null;
  const cx = Math.max(probe.x1, Math.min(x, probe.x2));
  const cy = Math.max(probe.y1, Math.min(y, probe.y2));
  if (!probe.hit(cx, cy)) return { x: cx, y: cy };
  function axis(center, a, b) {
    const min = probe[a],
      max = probe[b];
    const values = new Set([center, min, max]);
    for (const obstacle of probe.obstacles) {
      for (const v of [obstacle[a], obstacle[b]]) if (v >= min && v <= max) values.add(v);
    }
    const step = Math.max(2, Math.ceil((max - min) / 120));
    for (let v = center + step; v < max; v += step) values.add(v);
    for (let v = center - step; v > min; v -= step) values.add(v);
    return [...values].sort((a, b) => Math.abs(a - center) - Math.abs(b - center));
  }
  const xs = axis(cx, 'x1', 'x2'),
    ys = axis(cy, 'y1', 'y2');
  let best = null,
    score = Infinity;
  for (const row of ys) {
    const dy = (y - row) ** 2;
    if (dy >= score) break;
    for (const col of xs) {
      const d = dy + (x - col) ** 2;
      if (d >= score) break;
      if (!probe.hit(col, row)) {
        best = { x: col, y: row };
        score = d;
        break;
      }
    }
  }
  return best;
}
