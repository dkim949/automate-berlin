import test from 'node:test';
import assert from 'node:assert/strict';
import { atGap, travel } from '../src/engine/gaps.js';
import { conflict } from '../src/engine/geometry.js';
const box = (x, y, w = 100, d = 60, extra = {}) => ({ x, y, w, d, a: 0, type: 'rectangle', ...extra });
const room = (items = [], walls = []) => ({ w: 500, d: 400, items, walls });

test('direct wall gaps stop at a 1 cm wall and ignore a tangential edge', () => {
  const item = box(200, 100, 100, 60, { id: 'a' });
  const p = room(
    [item, box(75, 160, 50, 60), box(450, 100)],
    [{ x1: 300, y1: 0, x2: 300, y2: 200, thickness: 1 }]
  );
  assert.deepEqual(travel(p, item), { left: 150, top: 70, right: 49.5, bottom: 270 });
  assert.deepEqual(atGap(p, item, 'right', 5), { x: 244.5 });
  assert.deepEqual(atGap(p, item, 'left', 0), { x: 50 });
  assert.equal(atGap(p, item, 'left', 200), null);
  assert.equal(atGap(p, item, 'bottom', -1), null);
  assert.equal(atGap(p, { ...item, locked: true }, 'left', 5), null);
  assert.equal(travel(p, { ...item, x: 0 }), null);
});
test('hidden objects count and chair tuck matches point against table', () => {
  const chair = box(90, 200, 50, 50, { id: 'a', type: 'chair' });
  const table = box(200, 200, 130, 80, { id: 'b', type: 'desk', hidden: true });
  assert.equal(travel(room([chair, table]), chair).right, 45);
  table.hidden = false;
  assert.equal(travel(room([chair, table]), table).left, 45);
  assert.equal(travel(room([box(200, 200, 100, 100, { type: 'rug' })]), chair).right, 385);
});
test('rotated, mirrored, curved and composite travel limits agree with conflict at contact and just past it', () => {
  const p = room(
    [
      box(95, 180, 60, 220, { a: 18 }),
      box(425, 220, 50, 250, { type: 'ellipse', a: 9 }),
      box(260, 315, 200, 50, { type: 'sectional', flip: true }),
    ],
    [{ x1: 160, y1: 55, x2: 380, y2: 110, thickness: 7 }]
  );
  for (const type of ['rectangle', 'ellipse', 'sectional'])
    for (const a of [0, 30, 45, 91, 180, 265])
      for (const flip of [true, false]) {
        const item = box(250, 193, 85, 54, { id: 'o', a, type, flip });
        const movement = travel(p, item);
        assert.ok(movement);
        for (const [dir, axis, sign] of [
          ['left', 'x', -1],
          ['right', 'x', 1],
          ['top', 'y', -1],
          ['bottom', 'y', 1],
        ]) {
          const delta = atGap(p, item, dir, 0);
          assert.ok(delta);
          assert.equal(conflict(p, { ...item, ...delta }), '');
          assert.ok(conflict(p, { ...item, [axis]: item[axis] + sign * (movement[dir] + 0.01) }));
          const moved = { ...item, ...atGap(p, item, dir, 5) };
          assert.ok(Math.abs(travel(p, moved)[dir] - 5) < 1e-6);
        }
      }
});
