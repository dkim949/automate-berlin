const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const waste = existsSync(`${__dirname}/model.js`) ? require('./model.js') : {};
test('a mattress gets the next announced event, with no inferred postcode', () => {
  const view = waste.check?.('mattress', '2026-12-01T12:00');
  assert.equal(view?.eligibility, 'yes');
  assert.equal(view.event.date, '2026-12-02');
  assert.equal(view.event.id, 'altenhofer');
  assert.equal(view.event.postcode, undefined);
});
test('the three event dates match the district notice, including Thursday 26 November', () => {
  assert.deepEqual(waste.events.map(e => e.date), ['2026-11-26','2026-12-02','2026-12-09']);
  assert.equal(waste.check('mattress','2026-11-25T15:00').timing,'next');
});
test('a prohibited or unspecified item never produces an invitation to travel', () => {
  for(const item of ['paint','battery','tire','rubble','contaminated-wood']) {
    const v=waste.check(item,'2026-12-01T12:00'); assert.equal(v.eligibility,'no'); assert.equal(v.event,null);
  }
  for(const item of ['other','unlisted','toString']) {
    const v=waste.check(item,'2026-12-01T12:00'); assert.equal(v.eligibility,'unknown'); assert.equal(v.event,null);
  }
});
test('opening minute is included; closing minute selects the next published event', () => {
  assert.equal(waste.check('mattress','2026-12-02T12:59').timing,'next');
  assert.equal(waste.check('mattress','2026-12-02T13:00').timing,'scheduled-now');
  assert.equal(waste.check('mattress','2026-12-02T17:59').event.id,'altenhofer');
  assert.equal(waste.check('mattress','2026-12-02T18:00').event.id,'ahrenshooper');
  assert.equal(waste.check('mattress','2026-11-25T12:00').event.id,'vincent');
});
test('exhausted, invalid, and pre-publication dates are not cancellations', () => {
  for (const [when,expected] of [['2026-12-09T18:00','no-more'],['2026-11-17T17:00','unpublished'],['2026-12-11','invalid']]) {
    const v=waste.check('furniture',when);assert.equal(v.timing,expected); assert.equal(v.event,null);
  }
});
