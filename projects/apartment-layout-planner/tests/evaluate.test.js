import test from 'node:test';
import assert from 'node:assert/strict';
import { demo, empty, item_for, parse_project, document_data } from '../src/project.js';
import { evaluate } from '../src/engine/evaluate.js';
import { opening, validDoor } from '../src/engine/structure.js';

const box = (x, y, w = 20, d = 20) => ({ ...item_for('rectangle', x, y), w, d });
const file = (plan) => document_data({ plan, versions: [{ label: 'A', plan: structuredClone(plan) }] });
const wall = (hinge = 1, side = 1) => ({
  id: 'partition',
  x1: 0,
  y1: 200,
  x2: 500,
  y2: 200,
  thickness: 10,
  door: { offset: 200, width: 100, hinge, side },
});

test('sample & versions preserve references and analysis across save/load', () => {
  const p = demo();
  const original = structuredClone(p);
  const result = evaluate(p);
  assert.deepEqual(p, original);
  assert.equal(result.feasible, true);
  assert.equal(result.passage.status, 'clear');
  assert.deepEqual(result.warnings, []);
  const loaded = parse_project(JSON.parse(JSON.stringify(file(p))));
  assert.deepEqual(loaded.plan, p);
  assert.deepEqual(loaded.versions[0].plan, p);
  assert.deepEqual(evaluate(loaded.versions[0].plan), result);
});

test('every hinge/side combination swings on the correct wall face', () => {
  for (const hinge of [1, -1])
    for (const side of [1, -1]) {
      const p = empty(500, 400);
      const w = wall(hinge, side);
      p.walls.push(w);
      const door = opening(w);
      assert.deepEqual(door.pivot, [hinge === 1 ? 200 : 300, 200 + side * 5]);
      const o = box(door.pivot[0] + hinge * 43, 200 + side * 55);
      p.items.push(o);
      const hit = evaluate(p).violations;
      assert.deepEqual(hit, [{ code: 'swing', id: w.id, blocker: o.id }]);
      o.y = 200 - side * 55;
      assert.equal(evaluate(p).feasible, true);
    }
});

test('door contact, threshold intrusion, shell bounds and invalid openings', () => {
  const p = empty(500, 400);
  const w = wall();
  p.walls.push(w);
  const o = box(220, 315);
  p.items.push(o);
  assert.equal(evaluate(p).feasible, true);
  o.x = 206;
  o.y = 314.9;
  assert.ok(evaluate(p).violations.some((i) => i.code === 'swing'));
  o.x = 250;
  o.y = 200;
  o.d = 2;
  assert.ok(evaluate(p).violations.some((i) => i.code === 'swing'));
  p.items = [];
  w.y1 = w.y2 = 350;
  assert.equal(evaluate(p).feasible, false);
  w.door.offset = 400.1;
  assert.equal(validDoor(w), false);
  assert.throws(() => parse_project(file(p)));
});

test('display visibility does not remove a physical obstacle', () => {
  const p = empty();
  const a = box(100, 100),
    b = box(120, 100);
  b.hidden = true;
  p.items.push(a, b);
  assert.equal(evaluate(p).feasible, true);
  b.x -= 0.1;
  const r = evaluate(p);
  assert.equal(r.hiddenCount, 1);
  assert.ok(r.violations.some((i) => i.id === a.id && i.code === 'item'));
  assert.equal(r.feasible, false);
});

test('rotated access zones warn without changing feasibility, hard conflicts remain', () => {
  const p = empty();
  const a = box(100, 100),
    b = box(40, 100);
  Object.assign(a, { a: 90, clearance: 50 });
  p.items.push(a, b);
  assert.deepEqual(evaluate(p).warnings, [{ code: 'front', id: a.id, cm: 50, blocker: b.id }]);
  assert.equal(evaluate(p).feasible, true);
  b.h = p.h + 1;
  assert.equal(evaluate(p).feasible, false);
  assert.equal(evaluate(p).violations[0].code, 'height');
  b.x = 30;
  assert.deepEqual(evaluate(p).warnings, []);
});

test('only tall furniture in a window strip triggers a warning', () => {
  const p = empty(),
    o = box(100, 10);
  p.windows.push({ id: 'win', edge: 'top', width: 60, offset: 70, sill: 80 });
  p.items.push(o);
  o.h = 80;
  assert.deepEqual(evaluate(p).warnings, []);
  o.h = 80.1;
  assert.equal(evaluate(p).warnings[0].code, 'window');
  assert.equal(evaluate(p).feasible, true);
});

test('reject unsafe or duplicate IDs and invalid project extensions before rendering', () => {
  for (const mutate of [
    (p) => (p.walls[0].id = p.items[0].id),
    (p) => (p.items[0].id = '" style="display:none'),
    (p) => (p.walls[0].door.side = 0),
    (p) => (p.items[0].clearance = -1),
    (p) => (p.route.start = [-1, 0]),
    (p) => (p.route.end = p.route.start),
    (p) => (p.route.width = 0),
    (p) => (p.windows[0].edge = 'unknown'),
    (p) => (p.windows[0].offset = p.w),
  ]) {
    const p = demo();
    mutate(p);
    assert.throws(() => parse_project(file(p)));
  }
});

test('a blocked swing closes a route even if the body could pass the open leaf', () => {
  const p = empty(600, 400);
  p.walls.push({
    ...wall(),
    x1: 300,
    x2: 300,
    y1: 0,
    y2: 400,
    door: { offset: 150, width: 100, hinge: 1, side: 1 },
  });
  p.route = { start: [80, 215], end: [480, 215], width: 50 };
  assert.equal(evaluate(p).passage.status, 'clear');
  p.items.push(box(225, 185));
  const result = evaluate(p);
  assert.ok(result.violations.some((i) => i.code === 'swing'));
  assert.equal(result.passage.status, 'blocked');
  p.route = { start: [80, 215], end: [160, 215], width: 50 };
  assert.equal(evaluate(p).passage.status, 'clear');
});
