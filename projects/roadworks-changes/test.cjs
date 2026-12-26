const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const road = existsSync(`${__dirname}/model.js`) ? require('./model.js') : {};
test('the corrected date is not reported as construction progress', () => {
  const view = road.at?.('salvador', '2026-11-06');
  assert.equal(view?.latest?.kind, 'correction');
  assert.equal(view.latest.estimate, '2026-12-04');
  assert.equal(view.timeline.length, 2);
});
test('the later estimate is about lifting the works, not verified reopening', () => {
  const view = road.at('salvador', '2026-12-01');
  assert.deepEqual(view.timeline.map(n => n.kind), ['release-estimate','correction','initial']);
  assert.equal(view.latest.estimate, '2026-12-09');
  assert.equal(view.feed.to, '2026-12-11T17:00');
});
test('a later snapshot is never shown on an earlier publication date', () => {
  assert.equal(road.at('salvador','2026-11-26').feed, null);
  assert.equal(road.at('salvador','2026-09-30').latest, null);
});
test('the second case keeps the overall month and the segment date separate', () => {
  const v=road.at('doerpfeld', '2026-12-01');
  assert.equal(v.latest.estimate,'2027-03'); assert.equal(v.feed.to,'2026-12-31T18:00');
});
test('invalid input or an unknown section never borrows a different notice', () => {
  for(const [key,d] of [['unknown','2026-12-01'],['toString','2026-12-01'],['salvador','2026-13-40']]) assert.deepEqual(road.at(key,d).timeline,[]);
});
test('a day after the snapshot cannot create a later observation', () => {
  assert.deepEqual(road.at('salvador','2027-01-01'),road.at('salvador','2026-12-01'));
});
