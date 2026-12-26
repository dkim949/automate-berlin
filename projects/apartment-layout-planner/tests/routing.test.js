import { test } from 'node:test';
import assert from 'node:assert/strict';
import { route } from '../src/engine/routing.js';
import { structure } from '../src/engine/structure.js';
import { blocked } from '../src/engine/geometry.js';

const wall = (x1, y1, x2, y2, thickness = 10) => ({ x1, y1, x2, y2, thickness });
const room = (items = [], walls = []) => ({
  w: 600,
  d: 400,
  items,
  walls,
  route: { start: [60, 200], end: [540, 200], width: 70 },
});
const box = { type: 'wardrobe', x: 300, y: 200, w: 100, d: 80, a: 0 };

function assertDetour(plan) {
  const snapshot = structuredClone(plan);
  const { status, path, step } = route(plan);
  assert.equal(status, 'clear');
  assert.ok(path.length > 2);
  assert.ok(step > 0);
  assert.deepEqual(path[0], plan.route.start);
  assert.deepEqual(path.at(-1), plan.route.end);
  for (let i = 1; i < path.length; i++) {
    const [x, y] = path[i - 1],
      [u, v] = path[i];
    for (let j = 0; j <= 100; j++) {
      const t = j / 100;
      assert.equal(blocked(plan, x + t * (u - x), y + t * (v - y), plan.route.width / 2), false);
    }
  }
  assert.deepEqual(plan, snapshot);
}

test('direct path fits exact opening, 1 mm narrower closes the only passage', () => {
  const plan = room([], [wall(300, 0, 300, 165), wall(300, 235, 300, 400)]);
  assert.deepEqual(route(plan), { status: 'clear', step: 0, path: [plan.route.start, plan.route.end] });
  plan.walls[0].y2 += 0.1;
  assert.equal(route(plan).status, 'blocked');
});

test('a corner-to-corner shortcut across a bent route never clips a wall end', () => {
  assertDetour(room([], [wall(210, 0, 210, 300), wall(390, 100, 390, 400)]));
  assertDetour(room([{ ...box, a: 31, flip: true, w: 187 }]));
});

test('thin angled divider with no provable axis-aligned cut reports uncertainty', () => {
  const result = route(room([], [wall(275, 0, 325, 400, 1)]));
  assert.equal(result.status, 'uncertain');
  assert.ok(result.step > 0);
  assert.deepEqual(result.path, []);
});

test('neither endpoint can be inside an obstacle or too close to the room edge', () => {
  const plan = room([box]);
  plan.route.start = [300, 200];
  assert.equal(route(plan).status, 'endpoint');
  plan.route.start = [35, 200];
  plan.route.end = [565.1, 200];
  assert.equal(route(plan).status, 'endpoint');
  plan.route.end = [565, 200];
  assertDetour(plan);
});

test('rug permits walking, hidden furniture still closes a route, locked furniture stays physical', () => {
  const plan = room([{ ...box, type: 'rug', d: 400 }]);
  assert.equal(route(plan).step, 0);
  plan.items.push({ ...box, hidden: true, d: 400 });
  assert.equal(route(plan).status, 'blocked');
  plan.items[1] = { ...box, locked: true, w: 600 };
  plan.route.start = [60, 60];
  plan.route.end = [60, 340];
  assert.equal(route(plan).status, 'blocked');
});

test('tangent circular obstacle is passable, moving it 1 mm requires a detour', () => {
  const plan = room([{ ...box, type: 'round', d: 100, y: 115, a: 31 }]);
  assert.equal(route(plan).step, 0);
  plan.items[0].y += 0.1;
  assertDetour(plan);
  plan.items[0] = { ...box, type: 'ellipse', a: 70, d: 56 };
  assertDetour(plan);
});

test('an open door leaf or a thin wall blocks a segment even with free endpoints', () => {
  const plan = room([], [wall(300, 0, 300, 400, 1)]);
  assert.equal(route(plan).status, 'blocked');
  plan.walls[0].y2 = 245;
  assertDetour(plan);
});

test('fully open door leaves count towards the usable width at the jamb', () => {
  const door = { offset: 162, width: 73, side: 1, hinge: 1 };
  const plan = room([], [{ ...wall(300, 0, 300, 400), door }]);
  assert.equal(route(structure(plan).physical).status, 'clear');
  door.width -= 0.1;
  assert.equal(route(structure(plan).physical).status, 'blocked');
});
