"use strict";

/** @typedef {{date: string, start: string, end: string, overnight?: boolean}} Slot */
/** @typedef {{sessions: (Slot|null)[], expected: number, checked?: string}} Course */
/** @typedef {{session: Slot, shift: Slot, start: string, end: string}} Hit */

// Servicezentrum der Berliner Volkshochschulen, Kurse der Berliner Volkshochschulen
// https://vhsit.berlin.de/VHSKURSE/OpenData/Kurse.json (guid 731337)
// CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ — selected and reformatted.
const snapshot = {
  checked: "2026-12-12",
  expected: 20, // Counted separately on the detail page. 100 UE is not a meeting count.
  sessions: parse_sessions(`
2027-01-25 08:30-12:35
2027-01-26 08:30-12:35
2027-01-27 08:30-12:35
2027-01-28 08:30-12:35
2027-02-01 08:30-12:35
2027-02-02 08:30-12:35
2027-02-03 08:30-12:35
2027-02-04 08:30-12:35
2027-02-08 08:30-12:35
2027-02-09 08:30-12:35
2027-02-10 08:30-12:35
2027-02-11 08:30-12:35
2027-02-15 08:30-12:35
2027-02-16 08:30-12:35
2027-02-17 08:30-12:35
2027-02-18 08:30-12:35
2027-02-22 08:30-12:35
2027-02-23 08:30-12:35
2027-02-24 08:30-12:35
2027-02-25 08:30-12:35`)
};

/**
 * Keep unreadable rows visible to the completeness check.
 * @param {string} text
 * @returns {(Slot|null)[]}
 */
function parse_sessions(text) {
  return text.split(/\r?\n/).filter(line => line.trim()).map(line => {
    const parts = line.trim().match(/^(?:(Mo|Di|Mi|Do|Fr|Sa|So),\s*)?(?:(\d{2})\.(\d{2})\.(\d{4})|(\d{4}-\d{2}-\d{2})),?\s+(\d\d:\d\d)\s*[-–]\s*(\d\d:\d\d)$/i);
    if (!parts) return null;
    const [, weekday, day, month, year, iso, start, end] = parts;
    const date = iso || `${year}-${month}-${day}`;
    const weekdays = ["so", "mo", "di", "mi", "do", "fr", "sa"];
    if (weekday && weekday.toLowerCase() !== weekdays[new Date(date).getUTCDay()]) return null;
    return {date, start, end};
  });
}

// Use UTC only as a calendar grid. Every input represents Berlin wall time.
function calendar_day(date) {
  if (typeof date !== "string" || !/^20\d\d-\d\d-\d\d$/.test(date)) return NaN;
  const stamp = Date.parse(date + "T00:00Z");
  if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== date) return NaN;
  return stamp / 86400000;
}

const berlin_hour = new Intl.DateTimeFormat("de-DE", {
  timeZone: "Europe/Berlin", hour: "2-digit", hourCycle: "h23"
});

function clock(day, time) {
  if (typeof time !== "string" || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return NaN;
  const [hour, minute] = time.split(":").map(Number);
  const position = day * 1440 + hour * 60 + minute;
  // At a clock change, 02:xx can have zero or two matches in CET/CEST.
  if (hour === 2) {
    const matches = [60, 120].filter(offset => Number(berlin_hour.format((position - offset) * 60000)) === hour);
    if (matches.length !== 1) return NaN;
  }
  return position;
}

function interval(slot, is_shift) {
  const day = calendar_day(slot?.date);
  if (!Number.isFinite(day) || (slot.overnight && !is_shift)) return null;
  const start = clock(day, slot.start);
  const end = clock(day + (slot.overnight === true ? 1 : 0), slot.end);
  return end > start && end - start < 1440 ? {slot, start, end} : null;
}

function hhmm(position) {
  return new Date(position * 60000).toISOString().slice(11, 16);
}

/**
 * Compare actual appointments to dated shifts. Retain known hits on incomplete input.
 * @param {Course} course
 * @param {Slot[]} shifts
 * @param {string} today Berlin calendar date, YYYY-MM-DD
 * @returns {{status: "unknown"|"conflict"|"clear", hits: Hit[], issues: string[], sessions: Slot[]}}
 */
function check(course, shifts, today) {
  const issues = [];
  if (course && "checked" in course) {
    const age = calendar_day(today) - calendar_day(course.checked);
    if (!(age >= 0 && age <= 30)) {
      issues.push("Kursstand veraltet oder Datum unklar. Bitte aktuelle VHS-Termine einfügen.");
    }
  }

  const sessions = new Map();
  const rows = Array.isArray(course?.sessions) ? course.sessions : [];
  for (const [index, row] of rows.entries()) {
    const meeting = interval(row, false);
    if (!meeting) {
      issues.push(`Kurstermin ${index + 1} ist unvollständig oder ungültig.`);
      continue;
    }
    const key = meeting.start + "/" + meeting.end;
    if (sessions.has(key)) issues.push(`Kurstermin ${index + 1} ist doppelt.`);
    sessions.set(key, meeting);
  }
  if (!Number.isInteger(course?.expected) || course.expected < 1) {
    issues.push("Die Gesamtzahl der Kurstermine fehlt.");
  } else if (sessions.size !== course.expected) {
    issues.push(`${sessions.size} eindeutige Termine gefunden, ${course.expected} erwartet. Bitte mit der VHS abgleichen.`);
  }

  const work = [];
  if (!Array.isArray(shifts) || !shifts.length) issues.push("Bitte mindestens eine Schicht eintragen.");
  else for (const [index, row] of shifts.entries()) {
    const shift = interval(row, true);
    if (shift) work.push(shift);
    else issues.push(`Schicht ${index + 1} prüfen. Datum, Uhrzeiten und Folgetag müssen eindeutig sein.`);
  }

  const ordered = [...sessions.values()].sort((a, b) => a.start - b.start);
  if (ordered.length && ordered.at(-1).slot.date < today) {
    issues.push("Alle gelisteten Kurstermine liegen in der Vergangenheit.");
  }
  const hits = [];
  for (const meeting of ordered) {
    for (const shift of work) {
      const start = Math.max(meeting.start, shift.start);
      const end = Math.min(meeting.end, shift.end);
      if (start < end) {
        hits.push({session: meeting.slot, shift: shift.slot, start: hhmm(start), end: hhmm(end)});
      }
    }
  }
  hits.sort((a, b) => (a.session.date + a.start).localeCompare(b.session.date + b.start));
  return {
    status: issues.length ? "unknown" : hits.length ? "conflict" : "clear",
    hits, issues, sessions: ordered.map(meeting => meeting.slot)
  };
}

if (typeof module !== "undefined") module.exports = {check, parse_sessions, snapshot};
