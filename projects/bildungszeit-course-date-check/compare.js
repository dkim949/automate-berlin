"use strict";

function valid_date(value) {
  if (!/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(value);
}

function valid_range({ start, end }) {
  return valid_date(start) && valid_date(end) && start <= end;
}

function from_german(value) {
  return value.split(".").reverse().join("-");
}

// Only entire, explicit rows are dates. Never build a session from listing bounds.
function read_sessions(dates) {
  const sessions = [];
  const invalid = [];
  let possible_until = "";
  dates.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    const note = /^weitere Termine zu dieser Veranstaltung sind noch bis (\d{2}\.\d{2}\.\d{4}) möglich$/i.exec(line);
    if (note && !possible_until && valid_date(from_german(note[1]))) {
      possible_until = from_german(note[1]);
      return;
    }
    const pair = /^(\d{2}\.\d{2}\.\d{4})\s*[-–—]\s*(\d{2}\.\d{2}\.\d{4})( \(Dieser Termin ist bereits vorbei\))?$/.exec(line);
    if (pair) {
      const session = { start: from_german(pair[1]), end: from_german(pair[2]), past: !!pair[3] };
      if (valid_range(session)) {
        sessions.push(session);
        return;
      }
    }
    invalid.push(index + 1);
  });
  return { sessions, invalid, possible_until };
}

function normalize(value = "") {
  return value.normalize("NFC").trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * Compare one advertised block against one dated entry, using Berlin calendar days.
 * @param {object} offer
 * @param {object} entry
 * @param {string} today ISO calendar date
 * @returns {object} Independent field checks and one conservative summary.
 */
function compare(offer, entry, today) {
  const fields = {};
  for (const key of ["title", "provider", "audience", "group"]) {
    const a = key === "group" ? offer.group?.trim() : normalize(offer[key]);
    const b = key === "group" ? entry.group?.trim() : normalize(entry[key]);
    if (key === "group" && !a && !b) continue;
    fields[key] = !a || !b ? "missing" : a === b ? "same" : "different";
  }

  const { sessions, invalid, possible_until } = read_sessions(entry.dates ?? "");
  const errors = [];
  if (!/^[1-9]\d*$/.test(entry.id)) errors.push("Die numerische Eintrags-ID aus der Berliner Detailseite fehlt oder ist ungültig.");
  if (!valid_date(entry.checked) || entry.checked > today) errors.push("Abrufdatum der Berliner Liste fehlt, ist ungültig oder liegt in der Zukunft.");
  if (!valid_range(entry)) errors.push("Beginn und Ende des Berliner Zeitraums prüfen.");
  if (invalid.length) errors.push("Terminliste prüfen, Zeile " + invalid.join(", ") + ". Erwartet wird TT.MM.JJJJ – TT.MM.JJJJ.");
  if (possible_until && possible_until !== entry.end) errors.push("Der Hinweis auf weitere Termine widerspricht dem Ende des Zeitraums.");
  if (offer.start && offer.end && !valid_range(offer)) errors.push("Kursdaten prüfen. Das Ende darf nicht vor dem Beginn liegen.");

  const ready = valid_range(offer);
  const inside = ready && valid_range(entry) && offer.start >= entry.start && offer.end <= entry.end;
  const exact = sessions.filter(s => s.start === offer.start && s.end === offer.end);
  const past = ready && (offer.end < today || exact.some(s => s.past));
  let status;
  if (errors.length) status = "invalid";
  else if (!ready) status = "incomplete";
  else if (exact.length > 1 || (exact.length && !inside)) status = "conflict";
  else if (!inside) status = "outside";
  else if (!exact.length) status = sessions.length ? "unlisted" : "no_sessions";
  else if (past) status = "past";
  else if (Object.values(fields).includes("different")) status = "different";
  else if (Object.values(fields).includes("missing")) status = "incomplete";
  else status = "same";

  return { fields, sessions, errors, ready, inside, exact: exact.length, past, status, possible_until };
}

if (typeof module !== "undefined") module.exports = { compare, read_sessions, valid_date };
