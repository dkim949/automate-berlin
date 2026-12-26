import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  blocked,
  conflict,
  distance,
  find_spot,
  footprint,
  overlaps,
  wall_polygon,
} from '../src/engine/geometry.js';

const room = (items = [], walls = []) => ({ w: 600, d: 400, items, walls });
const chair = (props = {}) => ({ type: 'chair', x: 200, y: 200, w: 50, d: 50, a: 0, ...props });
const partition = { x1: 300, y1: 0, x2: 300, y2: 210, thickness: 10 };

test('footprints rotate clockwise about the centre, after mirroring', () => {
  const o = chair({ w: 100, d: 60, a: 90, flip: true });
  const [outline] = footprint(o);
  assert.ok(distance(outline[0], [230, 250]) < 1e-8);
  assert.ok(distance(outline[2], [170, 150]) < 1e-8);
  assert.equal(footprint(chair({ type: 'ellipse' }))[0].length, 32);
});

test('separating axes allow tangency and work with opposite vertex order', () => {
  const [square] = footprint(chair());
  const [diamond] = footprint(chair({ a: 45, flip: true, x: 260 }));
  const [touching] = footprint(chair({ x: 250 }));
  assert.equal(overlaps(square, diamond), true);
  assert.equal(overlaps(diamond, square), true);
  assert.equal(overlaps(square, touching), false);
  assert.equal(
    overlaps(square, [
      [180, 180],
      [181, 181],
      [182, 182],
    ]),
    false
  );
});

test('wall centre lines end flush and preserve their thickness at any angle', () => {
  const [p, q, r] = wall_polygon({ ...partition, x1: 100, y1: 60 });
  assert.ok(Math.abs(distance(p, q) - 250) < 1e-8);
  assert.ok(Math.abs(distance(q, r) - 10) < 1e-8);
  const plan = room([], [partition]);
  assert.equal(conflict(plan, chair({ x: 270 })), '');
  assert.equal(conflict(plan, chair({ x: 270.1 })), 'wall');
  assert.equal(conflict(plan, chair({ x: 300, y: 235 })), '');
  assert.equal(conflict(plan, chair({ x: 30, a: 45 })), 'edge');
});

test('walking body can touch an edge but cannot pass through a wall end', () => {
  const plan = room([], [partition]);
  assert.equal(blocked(plan, 25, 25, 25), false);
  assert.equal(blocked(plan, 24.99, 130, 25), true);
  assert.equal(blocked(plan, 270, 130, 25), false);
  assert.equal(blocked(plan, 271, 130, 25), true);
  assert.equal(blocked(plan, 300, 235, 25), false);
  assert.equal(blocked(plan, 310, 230, 25), true);
  assert.equal(blocked(plan, 300, 200, 0), true);
});

test('rugs do not block walking, hidden and locked objects do', () => {
  const rug = chair({ type: 'rug', w: 180, d: 130 });
  const hidden = chair({ hidden: true });
  const table = chair({ type: 'dining', locked: true });
  assert.equal(blocked(room([rug]), 200, 200, 25), false);
  assert.equal(blocked(room([rug, hidden]), 200, 200, 25), true);
  assert.equal(blocked(room([table]), 200, 200, 25), true);
  assert.equal(conflict(room([table]), chair()), 'item');
  assert.equal(conflict(room([chair()]), table), 'item');
  assert.equal(conflict(room([table]), chair({ x: 235 })), '');
  assert.equal(conflict(room([chair({ x: 235 })]), table), '');
  assert.equal(conflict(room([table]), chair({ type: 'desk' })), 'item');
  assert.equal(conflict(room([chair({ id: 'a' })]), chair({ id: 'a' })), '');
  assert.equal(conflict(room([chair()]), chair()), 'item');
});

test('mirroring a sectional swaps its occupied and open sides', () => {
  const sofa = chair({ type: 'sectional', w: 200, d: 200 });
  for (const flip of [false, true]) {
    const plan = room([{ ...sofa, flip }]);
    assert.equal(blocked(plan, 250, 250, 20), flip);
    assert.equal(blocked(plan, 150, 250, 20), !flip);
    assert.equal(conflict(plan, chair({ x: 250, y: 250 })), flip ? 'item' : '');
  }
});

test('a circular footprint allows passage near the corners of its bounding box', () => {
  const plan = room([chair({ type: 'round', w: 100, d: 100 })]);
  assert.equal(blocked(plan, 250, 250, 10), false);
  assert.equal(blocked(plan, 260, 200, 10), false);
  assert.equal(blocked(plan, 259, 200, 10), true);
});

test('placement stays in bounds, respects narrow gaps and handles a full room', () => {
  const o = chair();
  assert.deepEqual(find_spot(room(), o, -20, 500), { x: 25, y: 375 });
  const gap = room([chair({ x: 112.5, w: 225, d: 400 }), chair({ x: 437.5, w: 325, d: 400 })]);
  assert.deepEqual(find_spot(gap, o, 100, 100), { x: 250, y: 100 });
  assert.equal(find_spot(room([chair({ x: 300, w: 600, d: 400 })]), o, 60, 203), null);
  assert.equal(find_spot(room(), chair({ w: 650 }), 100, 150), null);
});

test('placement on a furnished floor skips obstacles and keeps input unchanged', () => {
  const plan = room(
    Array.from({ length: 35 }, (_, i) =>
      chair({ x: 60 + (i % 7) * 64, y: 56 + Math.floor(i / 7) * 64, a: 10 })
    ),
    [partition]
  );
  const original = JSON.stringify(plan);
  const o = chair({ w: 82, d: 40, a: 32 });
  const spot = find_spot(plan, o, 196, 185);
  assert.ok(spot);
  assert.equal(conflict(plan, { ...o, ...spot }), '');
  assert.equal(JSON.stringify(plan), original);
});
