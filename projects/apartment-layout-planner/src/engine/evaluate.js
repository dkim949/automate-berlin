import { conflict, epsilon, footprint, overlaps, wall_polygon } from './geometry.js';
import { structure, walkingPlan } from './structure.js';
import { route } from './routing.js';

// Furniture fronts point along local +Y. Use-space may overlap other
// use-space, but never solid furniture, a wall or an open door leaf.
export function front(item) {
  const offset = (item.d + item.clearance) / 2;
  const rad = (item.a * Math.PI) / 180;
  return footprint({
    type: 'rectangle',
    w: item.w,
    d: item.clearance,
    a: item.a,
    x: item.x - offset * Math.sin(rad),
    y: item.y + offset * Math.cos(rad),
  })[0];
}

export function windowBand(plan, win, depth = 14) {
  const { w, d } = plan;
  const { edge, width, offset } = win;
  const x = edge === 'right' ? w - depth : 0;
  const y = edge === 'bottom' ? d - depth : 0;
  const horizontal = edge === 'top' || edge === 'bottom';
  const left = horizontal ? offset : x,
    top = horizontal ? y : offset;
  const right = left + (horizontal ? width : depth),
    bottom = top + (horizontal ? depth : width);
  return [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ];
}

const outside = (plan, poly) =>
  poly.some(([x, y]) => x < -epsilon || y < -epsilon || x > plan.w + epsilon || y > plan.d + epsilon);

// This is the single evaluation entry point for both user edits and future
// candidates. Never let a preference cancel a physical conflict.
export function evaluate(plan) {
  const layout = structure(plan);
  const { physical, solid, doors } = layout;
  const violations = [],
    warnings = [];
  const furniture = physical.items
    .filter((o) => o.type !== 'rug')
    .map((o) => ({ id: o.id, height: o.h, shapes: footprint(o) }));
  const barriers = solid.map((w) => ({ id: w.id, shapes: [wall_polygon(w)] }));
  const obstacles = [...barriers, ...furniture];
  const intersects = (shape, obstacle) => obstacle.shapes.some((poly) => overlaps(shape, poly));

  for (const door of doors) {
    const hit = obstacles.find(
      (o) => o.id !== door.id && (intersects(door.swing, o) || intersects(door.threshold, o))
    );
    const other = doors.find((o) => o !== door && overlaps(door.swing, wall_polygon(o.leaf)));
    if (hit || other || outside(plan, door.swing))
      violations.push({ code: 'swing', id: door.id, blocker: hit?.id ?? other?.id });
  }
  for (const door of doors) obstacles.push({ id: door.id, shapes: [wall_polygon(door.leaf)] });

  for (const o of physical.items) {
    const code = conflict(physical, o);
    if (code) violations.push({ code, id: o.id });
    if (o.h > plan.h) violations.push({ code: 'height', id: o.id, cm: o.h - plan.h });
    if (o.clearance > 0) {
      const area = front(o);
      const hit = obstacles.find((b) => b.id !== o.id && intersects(area, b));
      if (hit || outside(plan, area))
        warnings.push({ code: 'front', id: o.id, cm: o.clearance, blocker: hit?.id });
    }
  }

  for (const win of plan.windows || []) {
    const band = windowBand(plan, win);
    const hit = furniture.find((o) => o.height > win.sill && intersects(band, o));
    if (hit) warnings.push({ code: 'window', id: win.id, blocker: hit.id, cm: win.sill });
  }

  const passage = plan.route ? route(walkingPlan(layout, violations)) : null;
  if (passage && passage.status !== 'clear') {
    const issue = { code: passage.status, cm: plan.route.width };
    (passage.status === 'uncertain' ? warnings : violations).push(issue);
  }
  return {
    violations,
    warnings,
    passage,
    feasible: violations.length ? false : passage?.status === 'uncertain' ? null : true,
    hiddenCount: plan.items.filter((o) => o.hidden).length,
  };
}
