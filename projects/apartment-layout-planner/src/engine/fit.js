import { bounds, epsilon, footprint, overlaps, placementProbe, wall_polygon } from './geometry.js';
import { structure } from './structure.js';
import { evaluate, front, windowBand } from './evaluate.js';

// Bare numbers are cm. Only the final unit of a pasted group can be shared.
// The editor works in millimetres. Reject finer precision instead of silently rounding a tight fit.
const metric = /^(\d+(?:[.,]\d+)?)\s*(mm|cm|m)?$/i;
function centimetres(match, unit = 'cm') {
  if (!match) return NaN;
  const n = Number(match[1].replace(',', '.')) * { m: 100, cm: 1, mm: 0.1 }[(match[2] || unit).toLowerCase()];
  const mm = Math.round(n * 10);
  return Number.isSafeInteger(mm) && Math.abs(mm - n * 10) < epsilon ? mm / 10 : NaN;
}
export function readLength(text) {
  return centimetres(String(text).trim().match(metric));
}
export function readSize(text) {
  const values = text
    .trim()
    .split(/\s*[x×*]\s*/i)
    .map((s) => s.match(metric));
  if (![2, 3].includes(values.length) || !values.every(Boolean)) return null;
  const shared = values.slice(0, -1).some((m) => m[2]) ? undefined : values.at(-1)[2];
  const sizes = values.map((m) => centimetres(m, shared));
  return sizes.every((n) => n > 0) ? sizes : null;
}

// A simple room check has an exact answer for these two orientations. The
// piece is centred along the far wall, with the whole front facing the room.
export function compareRoom(room, item) {
  return [0, 90].map((a) => {
    const w = a ? item.d : item.w,
      d = a ? item.w : item.d;
    const piece = { ...item, a, x: a ? room.w - w / 2 : room.w / 2, y: a ? room.d / 2 : d / 2 };
    const gap = {
      x: room.w - w,
      y: room.d - d,
      h: room.h - item.h,
      front: (a ? room.w - w : room.d - d) - item.clearance,
    };
    const fits = Math.min(gap.x, gap.y, gap.h) >= -epsilon;
    return { piece, gap, fits, ready: fits && gap.front >= -epsilon };
  });
}

// Work from a copy, including when revisiting a saved layout. A move must
// never change another piece or even its position in the drawing order.
export function withPiece(plan, piece) {
  const exists = plan.items.some((o) => o.id === piece.id);
  return {
    ...plan,
    items: exists ? plan.items.map((o) => (o.id === piece.id ? piece : o)) : [...plan.items, piece],
  };
}

function axis(origin, lo, hi, edges, start, end) {
  const clamp = (n) => Math.max(lo, Math.min(n, hi));
  const mid = (lo + hi) / 2;
  const values = new Set([clamp(origin), lo, hi, mid]);
  for (const [a, b] of edges) {
    for (const n of [a - end, b - start]) if (n >= lo && n <= hi) values.add(n);
  }
  // Sample between edges too. Bound the number of probes on dense plans.
  for (let i = 1; i < 12; i++) values.add(lo + ((hi - lo) * i) / 12);
  return [...values]
    .sort((a, b) => Math.abs(a - origin) - Math.abs(b - origin))
    .slice(0, 34)
    .concat([lo, hi]);
}

function filterZones(plan, item, doors) {
  const reserved = [],
    solids = [];
  if (item.type !== 'rug') {
    for (const d of doors) reserved.push(d.threshold, d.swing);
    for (const o of plan.items) {
      if (o.clearance > 0) reserved.push(front(o));
      if (o.type !== 'rug') solids.push(...footprint(o));
    }
    for (const w of plan.windows) if (item.h > w.sill) reserved.push(windowBand(plan, w));
  }
  return { reserved, solids };
}

// Propose only a small set. Geometric probes are cheap, route evaluation
// can be expensive. Always run the full evaluator on finalists.
function proposals(layout, item, moving, unchanged) {
  const { physical: plan, doors } = layout;
  const { reserved, solids } = filterZones(plan, item, doors);
  solids.push(...plan.walls.map(wall_polygon));
  const xEdges = [],
    yEdges = [];
  for (const poly of reserved.concat(solids)) {
    const b = bounds(poly);
    xEdges.push([b.x1, b.x2]);
    yEdges.push([b.y1, b.y2]);
  }
  const out = [];
  for (const delta of [0, 90, 270, 180]) {
    const a = (item.a + delta) % 360;
    const o = { ...item, a, x: 0, y: 0 };
    const probe = placementProbe(plan, o);
    const base = footprint(o).flat();
    const extent = bounds(o.clearance ? [...base, ...front(o)] : base);
    let { x1, x2, y1, y2 } = extent;
    if (x2 - x1 > plan.w + epsilon || y2 - y1 > plan.d + epsilon) continue;
    const xs = axis(item.x, -x1, plan.w - x2, xEdges, x1, x2);
    const ys = axis(item.y, -y1, plan.d - y2, yEdges, y1, y2);
    const rad = (a * Math.PI) / 180;
    for (const x of new Set(xs))
      for (const y of new Set(ys)) {
        const distance = Math.hypot(x - item.x, y - item.y);
        if (unchanged && !delta && distance < epsilon) continue;
        if (probe.hit(x, y)) continue;
        // For a new piece prefer its back near an outer wall. For a repair
        // minimise displacement. These are preferences, never safety rules.
        const back =
          Math.max(0, Math.sin(rad)) * (plan.w - x - x2) +
          Math.max(0, -Math.sin(rad)) * (x + x1) +
          Math.max(0, Math.cos(rad)) * (y + y1) +
          Math.max(0, -Math.cos(rad)) * (plan.d - y - y2);
        const score =
          (moving ? distance : back * 1.5 + distance * 0.3) + (delta ? (delta === 180 ? 35 : 22) : 0);
        out.push({ x, y, a, score });
      }
  }
  out.sort((a, b) => a.score - b.score);
  return { out, reserved, solids };
}

const fingerprint = (issue) => JSON.stringify([issue.code, issue.id, issue.blocker]);
const problems = (report) => [...report.violations, ...report.warnings];

export async function suggestPositions(plan, item, pause = () => true) {
  const old = plan.items.find((o) => o.id === item.id);
  if (
    old?.locked ||
    old?.hidden ||
    item.locked ||
    item.hidden ||
    (!old && plan.items.length >= 240) ||
    item.h > plan.h
  )
    return [];
  const rest = { ...plan, items: plan.items.filter((o) => o.id !== item.id) };
  const baseline = evaluate({ ...rest, route: null });
  const prior = new Set(problems(baseline).map(fingerprint));
  const layout = structure(rest);
  const unchanged = old && ['a', 'w', 'd', 'h', 'clearance', 'type'].every((k) => old[k] === item[k]);
  const { out, reserved, solids } = proposals(layout, item, !!old, unchanged);
  const answers = [];
  let checks = 0,
    scanned = 0;
  for (const { x, y, a } of out) {
    if (++scanned % 128 === 0 && !(await pause())) return [];
    const piece = { ...item, x, y, a };
    const close = (p) =>
      Math.hypot(p.x - x, p.y - y) < Math.min(80, Math.max(25, item.d / 2)) && p.a % 180 === a % 180;
    if (answers.some((s) => close(s.piece))) continue;
    if (footprint(piece).some((poly) => reserved.some((area) => overlaps(poly, area)))) continue;
    if (piece.clearance) {
      const space = front(piece);
      if (solids.some((poly) => overlaps(space, poly))) continue;
    }
    if (checks++ === 16) break;
    if (!(await pause())) return [];
    const next = withPiece(plan, piece);
    const report = evaluate(next);
    if (report.passage && report.passage.status !== 'clear') continue;
    if (
      problems(report).some((i) => i.id === piece.id || i.blocker === piece.id || !prior.has(fingerprint(i)))
    )
      continue;
    answers.push({ piece, report });
    if (answers.length === 3) break;
  }
  return answers;
}
