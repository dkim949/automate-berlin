"use strict";

const radius_m = 500;

/** @param {object} site @returns {boolean} */
function eligible(site) {
  return site.bezirk === "Mitte" && site.barrierefrei === "ja" && site.wickeltisch === "ja";
}

/** @param {object[]} sites @param {number|null} fid @returns {object|null} */
function plan(sites, fid) {
  const first = sites.find(site => site.fid === fid && eligible(site));
  if (!first) return null;

  let backup = null;
  let distance = null;
  for (const other of sites) {
    if (!eligible(other) || other.fid === fid || other.standort === first.standort) continue;
    const metres = Math.hypot(first.x - other.x, first.y - other.y);
    // Compare before rounding. A second record at the same point isn't a fallback.
    if (!(metres > 0 && metres <= radius_m)) continue;
    if (!backup || metres < distance || (metres === distance && other.fid < backup.fid)) {
      backup = other;
      distance = metres;
    }
  }
  return { first, backup, distance };
}

/** @param {string} value @returns {number} UTC midnight in milliseconds, or NaN. */
function day(value) {
  const time = Date.parse(value + "T00:00:00Z");
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN;
}

/** @param {object} data @returns {string} Last calendar day before the local age warning. */
function review_date(data) {
  const revision = day(data.revision);
  const retrieved = day(data.retrieved);
  if (!(revision <= retrieved)) return "";
  const due = Math.min(retrieved + 30 * 86400000, revision + 365 * 86400000);
  return new Date(due).toISOString().slice(0, 10);
}

/** @param {object} data @param {string} today @returns {string} */
function freshness(data, today) {
  const due = review_date(data);
  if (!due || !(day(data.retrieved) <= day(today))) return "Datum unklar. Quelle erneut prüfen.";
  return today > due ? "Daten veraltet. Vor der Nutzung neu prüfen." : "";
}

if (typeof module !== "undefined") module.exports = { eligible, plan, day, review_date, freshness, radius_m };
