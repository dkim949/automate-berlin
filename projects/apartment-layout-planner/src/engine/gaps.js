import { conflict, epsilon, footprint, placementProbe } from './geometry.js';

// On each edge normal, project both bodies and the translation. The intersection
// of the resulting open intervals is exactly where their interiors overlap.
// Returning both limits also catches thin obstacles that a fixed step skips.
function contact(p, q, axis) {
  let enter = -Infinity,
    exit = Infinity;
  for (const polygon of [p, q]) {
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const dx = polygon[i][1] - polygon[j][1],
        dy = polygon[j][0] - polygon[i][0];
      const norm = Math.hypot(dx, dy);
      if (norm < epsilon) continue;
      const nx = dx / norm,
        ny = dy / norm;
      let min = Infinity,
        max = -Infinity,
        low = Infinity,
        high = -Infinity;
      for (const [x, y] of p) {
        const dot = x * nx + y * ny;
        min = Math.min(min, dot);
        max = Math.max(max, dot);
      }
      for (const [x, y] of q) {
        const dot = x * nx + y * ny;
        low = Math.min(low, dot);
        high = Math.max(high, dot);
      }
      const rate = axis === 'x' ? nx : ny;
      if (Math.abs(rate) < 1e-12) {
        if (max <= low + epsilon || high <= min + epsilon) return null;
      } else {
        const a = (low - max) / rate,
          b = (high - min) / rate;
        enter = Math.max(enter, Math.min(a, b));
        exit = Math.min(exit, Math.max(a, b));
        if (exit <= enter + epsilon) return null;
      }
    }
  }
  return { enter, exit };
}

// Distance this piece can slide along the plan axes before first contact.
// A valid centre is required. User-defined use zones and route checks are
// advisory here and are recomputed by the editor after each manual move.
export function travel(plan, item) {
  if (item.hidden) return null;
  const probe = placementProbe(plan, item);
  const gap = {
    left: item.x - probe.x1,
    right: probe.x2 - item.x,
    top: item.y - probe.y1,
    bottom: probe.y2 - item.y,
  };
  if (Math.min(...Object.values(gap)) < -epsilon || probe.hit(item.x, item.y)) return null;
  const polygons = footprint(item);
  for (const obstacle of probe.obstacles) {
    const x = item.x > obstacle.x1 + epsilon && item.x < obstacle.x2 - epsilon;
    const y = item.y > obstacle.y1 + epsilon && item.y < obstacle.y2 - epsilon;
    if (!x && !y) continue;
    const moving = obstacle.tuck === 'seat' ? [[[item.x, item.y]]] : polygons;
    const target =
      obstacle.tuck && obstacle.tuck !== 'seat' ? [[obstacle.tuck.x, obstacle.tuck.y]] : obstacle.p;
    function update(interval, negative, positive) {
      if (!interval) return;
      if (interval.enter >= -epsilon) gap[positive] = Math.min(gap[positive], interval.enter);
      if (interval.exit <= epsilon) gap[negative] = Math.min(gap[negative], -interval.exit);
    }
    for (const piece of moving) {
      if (y) update(contact(piece, target, 'x'), 'left', 'right');
      if (x) update(contact(piece, target, 'y'), 'top', 'bottom');
    }
  }
  for (const name in gap) if (gap[name] < epsilon) gap[name] = 0;
  return gap;
}
export function atGap(plan, item, edge, cm) {
  if (item.locked || !Number.isFinite(cm) || cm < 0 || !['left', 'right', 'top', 'bottom'].includes(edge))
    return null;
  const gap = travel(plan, item);
  if (!gap) return null;
  const axis = ['left', 'right'].includes(edge) ? 'x' : 'y';
  const d = (cm - gap[edge]) * (edge === 'left' || edge === 'top' ? 1 : -1);
  const [lo, hi] = axis === 'x' ? ['left', 'right'] : ['top', 'bottom'];
  if (d < -gap[lo] - epsilon || d > gap[hi] + epsilon) return null;
  const change = { [axis]: item[axis] + d };
  return conflict(plan, { ...item, ...change }) ? null : change;
}
