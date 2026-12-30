import test from 'node:test';
import assert from 'node:assert/strict';
import { structure, validEntry, walkingPlan } from '../src/engine/structure.js';
import { evaluate } from '../src/engine/evaluate.js';
import { suggestPositions, withPiece } from '../src/engine/fit.js';
import { empty, item_for, fits, document_data, parse_project } from '../src/project.js';

function door(edge = 'bottom', hinge = 1) {
  return { edge, hinge, offset: 50, width: 90, id: 'entry' };
}
test('inward door pivots sit on the interior boundary of all four sides with either hinge', () => {
  for (const hinge of [-1, 1])
    for (const edge of ['left', 'right', 'bottom', 'top']) {
      const p = empty(400, 310);
      const e = door(edge, hinge);
      p.entries = [e];
      const layout = structure(p);
      assert.equal(layout.solid.length, 0);
      const d = layout.doors[0];
      const t = hinge === 1 ? 50 : 140;
      const pivots = { left: [0, t], right: [400, t], bottom: [t, 310], top: [t, 0] };
      assert.deepEqual(d.pivot, pivots[edge]);
      assert.equal(evaluate(p).feasible, true);
      const pos = { top: [95, 45], bottom: [95, 265], left: [45, 95], right: [355, 95] };
      const box = { ...item_for('rectangle', ...pos[edge]), w: 20, d: 20 };
      p.items.push(box);
      const report = evaluate(p);
      assert.deepEqual(report.violations, [{ code: 'swing', id: e.id, blocker: box.id }]);
      assert.deepEqual(walkingPlan(layout, report.violations).walls, [d.closed]);
    }
});
test('entry cannot overlap another opening, leave the wall or use an invalid hinge', () => {
  const p = empty(420, 340);
  p.entries = [door()];
  const check = (patch) => validEntry(p, { ...door(), id: 'other', offset: 140, ...patch });
  assert.equal(check({}), true);
  assert.equal(check({ offset: 139.9 }), false);
  assert.equal(check({ offset: 139.9, edge: 'left' }), true);
  assert.equal(check({ edge: 'top', width: 281 }), false);
  assert.equal(check({ edge: 'center' }), false);
  assert.equal(check({ hinge: 0 }), false);
  assert.equal(check({ width: 301 }), false);
  assert.equal(check({ offset: -2 }), false);
  p.windows = [{ edge: 'bottom', id: 'w', offset: 230, width: 80, sill: 90 }];
  assert.ok(check({}));
  assert.equal(check({ offset: 141 }), false);
  assert.equal(fits(305, 340, p), false);
  p.windows = [];
  assert.equal(fits(139.9, 340, p), false);
  p.entries[0].offset = 330;
  assert.equal(fits(419, 340, p), false);
});
test('opening changes survive export, parsing and snapshots. Invalid entries are rejected', () => {
  const plan = empty();
  plan.entries = [door('right', -1)];
  const file = () => document_data({ plan, versions: [{ label: 'Saved', plan }] });
  const read = parse_project(JSON.parse(JSON.stringify(file())));
  assert.deepEqual(read.plan, plan);
  assert.deepEqual(read.versions[0].plan, plan);
  for (const patch of [
    { width: null },
    { offset: '50' },
    { edge: 'left2' },
    { hinge: '1' },
    { width: 15 },
    { hinge: 2 },
    { id: '<html>' },
  ]) {
    plan.entries = [{ ...door(), ...patch }];
    assert.throws(() => parse_project(file()));
  }
  plan.entries = [door(), { ...door(), id: 'other' }];
  assert.throws(() => parse_project(file()));
  plan.entries = [door(), door('top')];
  assert.throws(() => parse_project(file()));
  plan.entries = [door()];
  plan.windows = [{ id: 'win', width: 40, sill: 80, offset: 30, edge: 'bottom' }];
  assert.throws(() => parse_project(file()));
});
test('new positions for a sofa blocking a room door keep the swing clear', async () => {
  const p = empty(320, 260);
  p.entries = [door('top')];
  const sofa = item_for('sofa', 160, 46);
  p.items.push(sofa);
  assert.ok(evaluate(p).violations.some((i) => i.code === 'swing'));
  const choices = await suggestPositions(p, sofa);
  assert.ok(choices.length);
  for (const choice of choices) assert.deepEqual(evaluate(withPiece(p, choice.piece)).violations, []);
});
