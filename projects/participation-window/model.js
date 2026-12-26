'use strict';
const Participation = (() => {
  const calendar = typeof module !== 'undefined' ? require('../../pilot-assets/calendar.js') : PilotCalendar;
  const published='2026-11-26', start='2026-11-30', end='2026-12-30';
  function status(day) {
    if (!calendar.day(day)) return 'invalid';
    if (day < published) return 'unpublished';
    if (day < start) return 'before';
    if (day < end) return 'within';
    return day === end ? 'last-day' : 'after';
  }
  return {status, published, start, end};
})();
if (typeof module !== 'undefined') module.exports = Participation;
