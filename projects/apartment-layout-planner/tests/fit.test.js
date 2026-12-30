import test from 'node:test';
import assert from 'node:assert/strict';
import { compareRoom, readLength, readSize, suggestPositions, withPiece } from '../src/engine/fit.js';
import { evaluate } from '../src/engine/evaluate.js';
import { empty, item_for, demo, parse_project, document_data } from '../src/project.js';

function piece(w, d, x = 130, y = 140, extra = {}) {
  return { ...item_for('wardrobe', x, y), w, d, ...extra };
}
test('reads German decimal commas, unit suffixes and pasted dimensions without losing mm', () => {
  assert.equal(readLength(' 2,35 m '), 235);
  assert.equal(readLength('2.16M'), 216);
  assert.equal(readLength('2,5'), 2.5);
  assert.equal(readLength(' 605 mm '), 60.5);
  assert.equal(readLength(0), 0);
  assert.deepEqual(readSize('2,35 × 0,655 × 2,06 m'), [235, 65.5, 206]);
  assert.deepEqual(readSize('180cm x 750 mm X 0.79m'), [180, 75, 79]);
  assert.deepEqual(readSize('140*200'), [140, 200]);
  for (const s of ['0', '200x', '23x -1', '20x0', '20x2x3x5', '1x2e5', '1x2.121 cm'])
    assert.equal(readSize(s), null);
  for (const s of [
    '',
    '.',
    '-1',
    '1,2.4',
    '1,333 cm',
    '1.1mm',
    'one',
    '1e3',
    '1.000,00',
    '2 m2',
    '0,00001 cm',
  ])
    assert.ok(Number.isNaN(readLength(s)));
});

test('one-room fit distinguishes missing centimetres, front space and ceiling in both directions', () => {
  const room = empty(180, 240, 240);
  const item = piece(210, 92, 0, 0, { clearance: 60 });
  const [normal, turned] = compareRoom(room, item);
  assert.equal(normal.fits, false);
  assert.equal(normal.gap.x, -30);
  assert.equal(turned.ready, true);
  assert.equal(turned.gap.front, 28);
  assert.deepEqual([turned.piece.x, turned.piece.y, turned.piece.a], [134, 120, 90]);
  assert.ok(evaluate(withPiece(room, turned.piece)).feasible);
  const [tight] = compareRoom(room, piece(180, 201, 0, 0, { clearance: 40 }));
  assert.equal(tight.fits, true);
  assert.equal(tight.ready, false);
  assert.equal(tight.gap.front, -1);
  assert.equal(compareRoom(room, piece(180, 239, 0, 0, { h: 241 }))[0].fits, false);
  assert.equal(compareRoom(room, piece(180, 240, 0, 0, { h: 240 }))[0].ready, true);
});

test('simple rectangular room results agree with the shared evaluator, including fractional dimensions', () => {
  for (const w of [149.9, 200, 200.1, 279, 280, 280.1])
    for (const d of [160, 180, 200, 280])
      for (const clearance of [0, 20, 20.1, 70]) {
        const plan = empty(200, 280);
        for (const result of compareRoom(plan, piece(w, d, 0, 0, { clearance }))) {
          const report = evaluate(withPiece(plan, result.piece));
          assert.equal(result.fits, report.violations.length === 0);
          assert.equal(result.ready, result.fits && !report.warnings.length);
        }
      }
});

test('existing plan suggestions are deterministic, rotatable and do not mutate history', async () => {
  const p = empty(200, 300);
  const item = piece(250, 110, 100, 150, { clearance: 90 });
  const before = structuredClone([p, item]);
  const result = await suggestPositions(p, item);
  assert.ok(result.length > 0 && result.length <= 3);
  assert.deepEqual(await suggestPositions(p, item), result);
  for (const { piece, report } of result) {
    assert.equal(piece.a % 180, 90);
    assert.deepEqual(report.warnings, []);
    assert.deepEqual(report.violations, []);
    assert.deepEqual(evaluate(withPiece(p, piece)), report);
  }
  assert.deepEqual([p, item], before);
  assert.deepEqual(await suggestPositions(p, { ...item, clearance: 90.1 }), []);
  assert.deepEqual(await suggestPositions(p, { ...item, h: 261 }), []);
});

test('repairs keep the selected id, orientation when possible, and all other objects', async () => {
  const p = empty(400, 310);
  const fixed = piece(80, 60, 40, 30, { locked: true, hidden: true });
  const o = piece(120, 60, 60, 30, { clearance: 60 });
  p.items = [fixed, o];
  const before = structuredClone(p);
  assert.ok(evaluate(p).violations.length);
  const choices = await suggestPositions(p, o);
  assert.ok(choices.length);
  const best = choices[0].piece;
  assert.equal(best.id, o.id);
  assert.equal(best.a, 0);
  const applied = withPiece(p, best);
  assert.deepEqual(applied.items, [fixed, best]);
  assert.deepEqual(evaluate(applied).violations, []);
  assert.deepEqual(p, before);
  assert.deepEqual(await suggestPositions(p, { ...fixed, locked: false, hidden: false }), []);
  assert.deepEqual(await suggestPositions(p, { ...o, locked: true }), []);
  assert.deepEqual(await suggestPositions(p, { ...o, hidden: true }), []);
});

test('window bands, other use areas and real door swing are not treated as empty floor', async () => {
  const p = empty(500, 350);
  p.walls = [
    {
      id: 'door',
      x1: 250,
      y1: 0,
      x2: 250,
      y2: 350,
      thickness: 12,
      door: { offset: 95, width: 90, side: 1, hinge: 1 },
    },
  ];
  p.windows = [{ id: 'window', edge: 'top', offset: 0, width: 500, sill: 80 }];
  const search = piece(45, 40, 210, 120);
  p.items = [piece(210, 50, 105, 325, { clearance: 55, a: 180 }), search];
  assert.ok(evaluate(p).violations.some((i) => i.code === 'swing'));
  const options = await suggestPositions(p, search);
  assert.ok(options.length);
  for (const { piece, report } of options) {
    assert.deepEqual(report.violations, []);
    assert.deepEqual(report.warnings, []);
    assert.deepEqual(evaluate(withPiece(p, piece)), report);
  }
});

test('a configured path must actually be found, including in an already blocked plan', async () => {
  const p = empty(200, 300);
  p.route = { start: [100, 40], end: [100, 260], width: 80 };
  assert.equal(evaluate(p).passage.status, 'clear');
  const obstacle = piece(195, 125, 100, 150);
  assert.deepEqual(await suggestPositions(p, obstacle), []);
  p.route.width = 100;
  assert.deepEqual(await suggestPositions(p, piece(40, 40)), []);
  const q = demo(),
    o = piece(48, 45, 445, 305);
  const results = await suggestPositions(q, o);
  assert.ok(results.length);
  for (const r of results) {
    assert.equal(r.report.passage.status, 'clear');
    assert.deepEqual(r.report.violations, []);
    const updated = withPiece(q, r.piece);
    assert.deepEqual(parse_project(document_data({ plan: updated, versions: [] })).plan, updated);
  }
});

test('bounded proposals handle cancellation and already existing unrelated problems', async () => {
  const p = empty(640, 450);
  p.items = [piece(40, 20, 20, 10, { h: 270 })];
  assert.deepEqual(await suggestPositions(p, piece(80, 40), () => false), []);
  const results = await suggestPositions(p, piece(80, 40));
  assert.ok(results.length);
  assert.deepEqual(
    results[0].report.violations.map((o) => o.code),
    ['height']
  );
  assert.deepEqual(await suggestPositions(p, piece(800, 800)), []);
});
