'use strict';
const Kieztag = (() => {
  const calendar = typeof module !== 'undefined' ? require('../../pilot-assets/calendar.js') : PilotCalendar;
  const announced = '2026-11-18';
  const events = [
    {id:'vincent', date:'2026-11-26', start:'13:00', end:'18:00'},
    {id:'altenhofer', date:'2026-12-02', start:'13:00', end:'18:00'},
    {id:'ahrenshooper', date:'2026-12-09', start:'13:00', end:'18:00'}
  ];
  const yes = new Set(['mattress','furniture','wood','appliance','textile']);
  const no = new Set(['paint','battery','tire','rubble','contaminated-wood']);
  function check(item, moment) {
    if (!calendar.minute(moment)) return {eligibility:'unknown',event:null,timing:'invalid'};
    if (moment.slice(0,10) < announced) return {eligibility:'unknown',event:null,timing:'unpublished'};
    const eligibility = yes.has(item) ? 'yes' : no.has(item) ? 'no' : 'unknown';
    if (eligibility !== 'yes') return {eligibility,event:null,timing:'not-recommended'};
    const event = events.find(e => moment < `${e.date}T${e.end}`) || null;
    const timing = !event ? 'no-more' : moment >= `${event.date}T${event.start}` ? 'scheduled-now' : 'next';
    return {eligibility, event, timing};
  }
  return {check, events, announced};
})();
if (typeof module !== 'undefined') module.exports = Kieztag;
