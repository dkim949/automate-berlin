const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const plan = existsSync(`${__dirname}/model.js`) ? require('./model.js') : {};
test('the last published date is included, without claiming the portal is live', () => {
  assert.equal(plan.status?.('2026-12-30'), 'last-day');
});
test('window uses the published inclusive range rather than the system clock', () => {
  for (const [day,state] of [['2026-11-25','unpublished'],['2026-11-29','before'],['2026-11-30','within'],['2026-12-01','within'],['2026-12-31','after'],['','invalid'],['2026-02-31','invalid']]) assert.equal(plan.status(day),state,day);
});
