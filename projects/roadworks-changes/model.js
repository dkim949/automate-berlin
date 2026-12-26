'use strict';
const Roadworks = (() => {
  const base = 'https://www.berlin.de/ba-treptow-koepenick/aktuelles/pressemitteilungen/2026/pressemitteilung.';
  const calendar = typeof module !== 'undefined' ? require('../../pilot-assets/calendar.js') : PilotCalendar;
  const observed = '2026-12-01';
  const streets = {salvador: [
    {date:'2026-10-01', kind:'initial', estimate:'2026-11-04', url:base+'1720331.php'},
    {date:'2026-11-06', kind:'correction', estimate:'2026-12-04', url:base+'1735689.php'},
    {date:'2026-11-26', kind:'release-estimate', estimate:'2026-12-09', url:base+'1744347.php'}
  ], doerpfeld: [
    {date:'2026-11-16', kind:'whole-project', estimate:'2027-03', url:base+'1739597.php'}
  ]};
  // Source-snapshot validity is not a district forecast or a verified reopening.
  const feed = {salvador:{id:'1057/2026', to:'2026-12-11T17:00'}, doerpfeld:{id:'1262/2026',to:'2026-12-31T18:00'}};
  function at(key, day) {
    if (!Object.hasOwn(streets,key) || !calendar.day(day)) return {latest:null,timeline:[],feed:null};
    const cut = day < observed ? day : observed;
    const timeline = streets[key].filter(n => n.date <= cut).reverse();
    return {latest:timeline[0] || null, timeline, feed:cut===observed ? feed[key] : null};
  }
  return {at, observed};
})();
if (typeof module !== 'undefined') module.exports = Roadworks;
