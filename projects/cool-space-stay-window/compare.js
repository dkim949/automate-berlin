"use strict";

const comparison = (() => {
  const holidays = new Set([
    "2026-01-01", "2026-03-08", "2026-04-03", "2026-04-06", "2026-05-01",
    "2026-05-14", "2026-05-25", "2026-10-03", "2026-12-25", "2026-12-26",
    "2027-01-01", "2027-03-08", "2027-03-26", "2027-03-29", "2027-05-01",
    "2027-05-06", "2027-05-17", "2027-10-03", "2027-12-25", "2027-12-26"
  ]);
  const summer_breaks = [
    ["2026-07-09", "2026-08-22"], ["2027-07-01", "2027-08-14"]
  ];
  // Only closures explicitly published for both branches belong here.
  const library_exceptions = new Set([
    "2026-01-21", "2026-03-25", "2026-04-03", "2026-04-06", "2026-05-01",
    "2026-05-14", "2026-05-15", "2026-05-25", "2026-06-17", "2026-10-07", "2026-11-27",
    "2027-01-20", "2027-03-08", "2027-03-17", "2027-03-26", "2027-03-27",
    "2027-03-28", "2027-03-29", "2027-05-06", "2027-05-07", "2027-05-08",
    "2027-05-09", "2027-05-17", "2027-06-16", "2027-10-27", "2027-12-24",
    "2027-12-25", "2027-12-26", "2027-12-31"
  ]);

  /** @param {Date} now @returns {string} ISO date in Berlin, independent of host timezone. */
  function berlin_day(now) {
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Europe/Berlin", year: "numeric", month: "2-digit", day: "2-digit"
    }).format(now);
  }

  /** @param {string} date @returns {number} UTC day index for calendar arithmetic only. */
  function day_number(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
    const value = new Date(date + "T00:00:00Z");
    if (Number.isNaN(value.getTime()) || !value.toISOString().startsWith(date)) return NaN;
    return value.getTime() / 86400000;
  }

  /** @param {string} time @returns {number} Minutes after local midnight. */
  function minutes(time) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
    return Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
  }

  /** @param {string} date @returns {string} */
  function calendar(date) {
    if (!Number.isFinite(day_number(date)) || date < "2026-01-01" || date > "2027-12-31") return "unknown";
    if (holidays.has(date)) return "holiday";
    if (summer_breaks.some(([start, end]) => date >= start && date <= end)) return "summer";
    if (["12-24", "12-31"].includes(date.slice(5))) return "eve";
    return "regular";
  }

  /** @param {object} venue @param {string} date @returns {object} Dated reference only. */
  function reference(venue, date) {
    const kind = calendar(date);
    const unavailable = (note, blocked = false) => ({ hours: [], note, blocked });
    if (kind === "unknown") return unavailable("Calendar unknown");
    const day = new Date(date + "T00:00:00Z").getUTCDay();
    const library = [17, 18].includes(venue.id);
    if (venue.closed?.some(([start, end]) => date >= start && date <= end) ||
        (library && library_exceptions.has(date)) ||
        (venue.id === 9 && kind === "eve")) {
      return unavailable("Closure listed", true);
    }
    if (kind === "eve") return unavailable("Special hours unknown");
    if (venue.id === 9 && day === 1) return unavailable("Monday closure", true);
    if (kind === "holiday" && !venue.holiday) return unavailable("Holiday hours unknown");
    const regular = Object.entries(venue.weekly).find(([days]) => days.includes(String(day)));
    const range = kind === "holiday" ? venue.holiday : regular?.[1];
    if (!range) return unavailable("No hours listed");
    if (venue.id === 3 && (date < "2026-06-01" || date > "2026-08-31")) {
      return unavailable("Season unconfirmed");
    }
    const [start, end] = range.split("–");
    if (venue.id === 7 && kind === "summer") {
      return { hours: [[start, "16:00"]], note: "Summer hours" };
    }
    if (venue.id === 1 || venue.id === 2) {
      return { hours: [[start, end]], note: "Sources differ", conflict: true };
    }
    return { hours: [[start, end]], note: kind === "holiday" ? "Holiday hours" : "" };
  }

  /** @param {string[][]} hours @returns {boolean} */
  function valid_hours(hours) {
    return Array.isArray(hours) && hours.length >= 1 && hours.length <= 2 &&
      hours.every(pair => Array.isArray(pair) && pair.length === 2 && minutes(pair[0]) < minutes(pair[1]));
  }

  /** @param {string[][]} hours @param {string} start @param {string} end @returns {string} */
  function coverage(hours, start, end) {
    if (!valid_hours(hours) || !(minutes(start) < minutes(end))) return "unknown";
    let cursor = start;
    let overlaps = false;
    for (const [left, right] of [...hours].sort(([a], [b]) => a.localeCompare(b))) {
      if (left < end && right > start) overlaps = true;
      if (left <= cursor && right > cursor) cursor = right;
    }
    if (cursor >= end) return "full";
    return overlaps ? "partial" : "none";
  }

  /**
   * Only a date-specific manual check can qualify. The seven-day window includes
   * the check day and must contain both the viewing day and the planned visit.
   * @param {object} venue @param {object} plan @param {string} today
   * @param {object} [check] @returns {object}
   */
  function evaluate(venue, plan, today, check) {
    const { date, start, end } = plan;
    const ref = reference(venue, date);
    const manual = Boolean(check && check.date === date);
    const hours = manual ? check.hours : ref.hours;
    const entry = manual ? check.entry : venue.entry;
    const route = manual ? check.route : "unknown";
    const fit = !manual && ref.conflict ? "unknown" : coverage(hours, start, end);
    const result = { ref, manual, hours, entry, route, fit, match: false };
    const stop = reason => ({ ...result, reason });
    if (!manual) return stop("Reference only");
    const reviewed = day_number(check.reviewed);
    const current = day_number(today);
    const visit = day_number(date);
    if (!(reviewed <= current && current <= visit && visit < reviewed + 7)) return stop("Recheck dates");
    if (ref.blocked) return stop("Closure conflict");
    if (venue.id === 7 && calendar(date) === "summer" && end > "16:00") return stop("Summer cutoff");
    if (fit !== "full") return stop("Stay not covered");
    if (!["venue", "district", "notice"].includes(check.source) || check.confirmed !== true) {
      return stop("Check special hours");
    }
    if (venue.entry !== "yes") return stop("Entry conflict");
    if (entry !== "yes") return stop("Check entry");
    if (route !== "yes") return stop("Check indoor route");
    return { ...result, match: true, reason: "Fits your checks" };
  }

  return { berlin_day, calendar, minutes, reference, valid_hours, coverage, evaluate };
})();

if (typeof module !== "undefined") module.exports = comparison;
