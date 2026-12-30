import { epsilon, wall_polygon } from './geometry.js';

export const length = (w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);

export function validDoor(wall) {
  const d = wall.door;
  return (
    !!d &&
    Number.isFinite(d.offset) &&
    d.offset >= 0 &&
    Number.isFinite(d.width) &&
    d.width >= 20 &&
    d.width <= 300 &&
    d.width + d.offset <= length(wall) + epsilon &&
    [1, -1].includes(d.side) &&
    [1, -1].includes(d.hinge)
  );
}

// Offsets run from the first wall endpoint. Hinge 1 means the earlier jamb.
// Side 1 opens to the right when walking from the first endpoint to the second.
export function opening(wall) {
  const { x1, y1, x2, y2, thickness, id, door } = wall;
  const { offset, width, side, hinge } = door;
  const span = length(wall);
  const ux = (x2 - x1) / span,
    uy = (y2 - y1) / span;
  const point = (along, out = 0) => [x1 + ux * along - uy * out, y1 + uy * along + ux * out];
  const line = ([x1, y1], [x2, y2], thickness) => ({ id, x1, y1, x2, y2, thickness });
  const parts = [];
  if (offset > epsilon) parts.push(line([x1, y1], point(offset), thickness));
  if (span - offset - width > epsilon) parts.push(line(point(offset + width), [x2, y2], thickness));

  const jamb = hinge === 1 ? offset : offset + width;
  const face = (side * thickness) / 2;
  const pivot = point(jamb, face);
  const leaf = {
    ...line(point(jamb + hinge * 1.5, face), point(jamb + hinge * 1.5, face + side * width), 3),
    leaf: true,
  };
  // Circumscribed quarter circle. With 64 segments and width <= 3 m
  // radial overestimate stays under 0.03 cm.
  const n = 64,
    delta = Math.PI / (2 * n);
  const swing = [pivot, point(jamb + hinge * width, face)];
  for (let k = 0; k < n; k++) {
    const angle = (k + 0.5) * delta;
    const r = width / Math.cos(delta / 2);
    swing.push(point(jamb + hinge * r * Math.cos(angle), face + side * r * Math.sin(angle)));
  }
  swing.push(point(jamb, face + side * width));
  const closed = { ...line(point(offset), point(offset + width), thickness), leaf: true };
  const threshold = wall_polygon(closed);
  return { id, pivot, parts, swing, leaf, closed, threshold };
}

// Place a virtual 10 cm perimeter wall outside the room so its inner face
// is exactly at 0, w or d. Offsets always run from the left or top.
export function entryWall(plan, entry) {
  const { edge, width, offset, hinge, id } = entry;
  const horizontal = edge === 'top' || edge === 'bottom';
  const x1 = horizontal ? 0 : edge === 'left' ? -5 : plan.w + 5;
  const y1 = horizontal ? (edge === 'top' ? -5 : plan.d + 5) : 0;
  return {
    id,
    x1,
    y1,
    x2: horizontal ? plan.w : x1,
    y2: horizontal ? y1 : plan.d,
    thickness: 10,
    door: { width, offset, hinge, side: edge === 'top' || edge === 'right' ? 1 : -1 },
  };
}

export function validEntry(plan, entry) {
  if (
    !entry ||
    !['left', 'right', 'bottom', 'top'].includes(entry.edge) ||
    !validDoor(entryWall(plan, entry))
  )
    return false;
  return [...(plan.entries || []), ...plan.windows].every(
    (other) =>
      other.id === entry.id ||
      other.edge !== entry.edge ||
      entry.offset + entry.width <= other.offset + epsilon ||
      other.offset + other.width <= entry.offset + epsilon
  );
}

// Rendering, walking, validation and future candidate generation use the same cuts.
// Hidden is solely a display property. A piece has to be removed to free its space.
export function structure(plan) {
  const doors = plan.walls.filter((w) => w.door).map(opening);
  const solid = plan.walls.filter((w) => !w.door).concat(doors.flatMap((d) => d.parts));
  for (const entry of plan.entries || []) {
    const door = opening(entryWall(plan, entry));
    doors.push({ ...door, perimeter: true, parts: [] });
  }
  const walls = solid.concat(doors.map((d) => d.leaf));
  return { doors, solid, physical: { ...plan, walls } };
}

// Use a blocked door as a closed barrier. Another route may still exist.
export function walkingPlan({ physical, doors, solid }, violations) {
  const shut = new Set(violations.filter((i) => i.code === 'swing').map((i) => i.id));
  if (!shut.size) return physical;
  return { ...physical, walls: solid.concat(doors.map((d) => (shut.has(d.id) ? d.closed : d.leaf))) };
}
