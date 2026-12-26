const test = require('node:test');
const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const calendar = existsSync(`${__dirname}/calendar.js`) ? require('./calendar.js') : {};
test('Berlin civil days reject impossible dates without normalizing them', () => {
  assert.equal(calendar.day?.('2026-02-29'), false);
  assert.equal(calendar.day('2028-02-29'), true);
});
test('comparison times are Berlin wall times, not offsets or invalid hours', () => {
  assert.equal(calendar.minute?.('2026-12-02T18:00'), true);
  for (const s of ['', '2026-02-29T13:00', '2026-12-02T24:00', '2026-12-02T13:61', '2026-12-02T15:00Z']) assert.equal(calendar.minute(s), false);
});
