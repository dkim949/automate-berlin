import { berlin } from '../src/wbs70.js';
import { trial, makePlan, allPlans } from '../src/gallery.js';

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { examples } from '../src/examples.js';
import { evaluate } from '../src/engine/evaluate.js';
import { document_data, parse_project } from '../src/project.js';

test('WBS study uses schematic dimensions and never claims a wider route was verified', () => {
  for (const empty of [true, false]) {
    const plan = makePlan(berlin, empty, 70);
    const report = evaluate(plan);
    assert.deepEqual(report.violations, []);
    assert.deepEqual(report.warnings, []);
    assert.equal(report.passage.status, 'clear');
    assert.deepEqual(parse_project(document_data({ plan, versions: [] })).plan, plan);
    const wider = evaluate(makePlan(berlin, empty, 120));
    assert.notEqual(wider.passage.status, 'clear');
    assert.notEqual(wider.passage.status, 'endpoint');
  }
});
test('sample links use only whitelisted templates and options', () => {
  assert.equal(trial('#sample=missing'), null);
  for (const e of allPlans) {
    const { plan } = trial('#sample=' + e.id + '&empty=1&width=120');
    assert.equal(plan.route.width, 120);
    assert.ok(plan.items.length && plan.items.every((i) => i.locked));
    assert.equal(trial('#sample=' + e.id + '&width=9999').plan.route.width, 70);
  }
});

test('gallery covers one to four rooms with complete localized copy', () => {
  assert.deepEqual(
    examples.map((e) => e.rooms),
    [1, 2, 3, 4]
  );
  assert.equal(new Set(examples.map((e) => e.id)).size, examples.length);
  for (const e of examples) {
    for (const text of [e.title, e.description, e.prompt]) {
      assert.equal(text.length, 3);
      assert.ok(text.every((s) => typeof s === 'string' && s.trim()));
    }
  }
});

for (const example of examples) {
  test(example.id + ' opens independently and survives a project file round trip', () => {
    const plan = example.create();
    assert.equal(plan.name, '');
    assert.equal((plan.w * plan.d) / 10000, [32, 48, 68, 88][example.rooms - 1]);
    assert.ok(plan.windows.length && plan.walls.some((w) => w.door));
    assert.ok(plan.items.some((o) => o.locked) && plan.items.some((o) => !o.locked));
    const file = document_data({ plan, versions: [] });
    assert.deepEqual(parse_project(JSON.parse(JSON.stringify(file))).plan, plan);

    const other = example.create();
    const before = structuredClone(other);
    plan.items[0].x += 50;
    plan.route.start[0] += 50;
    plan.walls.find((w) => w.door).door.width += 5;
    assert.deepEqual(other, before);
  });

  test(example.id + ' allows 70 cm but the doorways block 120 cm even with no furniture', () => {
    const plan = example.create();
    assert.equal(plan.route.width, 70);
    for (const items of [plan.items, plan.items.filter((o) => o.locked), []]) {
      const room = { ...plan, items };
      const result = evaluate(room);
      assert.deepEqual(result.violations, []);
      assert.deepEqual(result.warnings, []);
      assert.equal(result.passage.status, 'clear');
      const wide = evaluate({ ...room, route: { ...room.route, width: 120 } });
      assert.equal(wide.passage.status, 'blocked');
      assert.deepEqual(wide.violations, [{ code: 'blocked', cm: 120 }]);
    }
  });
}
