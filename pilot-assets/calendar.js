'use strict';
// ISO civil dates avoid converting a Berlin appointment into the viewer's time zone.
const PilotCalendar = (() => {
  function day(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(value + 'T12:00:00Z');
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }
  function minute(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(value) && day(value.slice(0, 10));
  }
  return { day, minute };
})();
if (typeof module !== 'undefined') module.exports = PilotCalendar;
