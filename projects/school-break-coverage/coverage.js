"use strict";

// All keys are Gregorian dates. UTC is used only for arithmetic, never for local time.
const coverage = (() => {
  /** @typedef {{start:string, end:string, name:string}} WindowRow */
  const day_ms = 86400000;
  const school_year = "2026/2027";
  const date_hash = "53992e26ab3bca5171669420377a99eb0fd345be926f470c519bfe5980961beb";

  /** @param {string} value @returns {string} */
  function iso_date(value) {
    const key = value.trim().replace(/^(\d\d)\.(\d\d)\.(\d{4})$/, "$3-$2-$1");
    const time = Date.parse(key + "T00:00:00Z");
    if (!/^\d{4}-\d\d-\d\d$/.test(key) || !Number.isFinite(time) ||
        new Date(time).toISOString().slice(0, 10) !== key) {
      throw Error("Ungültiges Datum. Bitte TT.MM.JJJJ verwenden.");
    }
    return key;
  }

  /** @param {string} start @param {string} end @returns {string[]} */
  function dates(start, end) {
    const first = iso_date(start);
    const last = iso_date(end);
    if (first > last) throw Error("Das Ende liegt vor dem Beginn.");
    if (first < "2026-08-01" || last > "2027-08-31") {
      throw Error("Bitte nur Daten von August 2026 bis August 2027 eingeben.");
    }
    const result = [];
    for (let t = Date.parse(first); t <= Date.parse(last); t += day_ms) {
      result.push(new Date(t).toISOString().slice(0, 10));
    }
    return result;
  }

  /** @param {string} text @returns {Set<string>} */
  function parse_cover(text) {
    const days = new Set();
    if (!text.trim()) return days;
    const entries = text.trim().split(/[,;]\s*|\n+/);
    for (const [i, entry] of entries.entries()) {
      if (!entry.trim() && i === entries.length - 1) continue;
      const parts = entry.trim().split(/\.\.|–|\s+-\s+|(?<=\.\d{4})-/);
      try {
        if (parts.length > 2) throw Error("Bitte nur einen Zeitraum pro Eintrag.");
        for (const day of dates(parts[0], parts[1] ?? parts[0])) days.add(day);
      } catch (error) {
        throw Error("Eintrag " + (i + 1) + " · " + error.message);
      }
    }
    return days;
  }

  /** @param {WindowRow[]} windows @param {Set<string>} a @param {Set<string>} b
   *  @returns {{days: Array<{date:string, names:string[], state:string}>, weekends:number,
   *  ignored_a:number, ignored_b:number}} */
  function plan(windows, a, b) {
    if (!windows.length) throw Error("Keine Ferienzeiträume vorhanden.");
    const labels = new Map();
    for (const row of windows) {
      for (const date of dates(row.start, row.end)) {
        if (!labels.has(date)) labels.set(date, new Set());
        labels.get(date).add(row.name);
      }
    }
    const days = [];
    let weekends = 0;
    for (const date of [...labels.keys()].sort()) {
      const weekday = new Date(date).getUTCDay();
      if (weekday === 0 || weekday === 6) {
        weekends++;
        continue;
      }
      const state = a.has(date) ? (b.has(date) ? "both" : "a") : (b.has(date) ? "b" : "open");
      days.push({date, names: [...labels.get(date)], state});
    }
    const ignored = set => set.size - days.filter(day => set.has(day.date)).length;
    return {days, weekends, ignored_a: ignored(a), ignored_b: ignored(b)};
  }

  // This is a narrow reader for the publisher's unquoted layout. Ignore padded columns.
  /** @param {string} text @returns {Array<WindowRow & {year:string}>} */
  function read_csv(text) {
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
    const header = "id;bundesland;bundesland_code;ferienart;name;datum_von;datum_bis;schuljahr;ganztaegig";
    if (lines.shift().split(";").slice(0, 9).join(";") !== header) {
      throw Error("Bitte die unveränderte Berlin-CSV auswählen.");
    }
    const rows = [];
    for (const [i, line] of lines.entries()) {
      if (/^[;\s]*$/.test(line)) continue;
      const [id, , code, , name, start, end, year, full] = line.split(";").map(s => s.trim());
      if (!id.startsWith("BE-") || code !== "BE" || !name || full !== "true" ||
          !/^\d{4}\/\d{4}$/.test(year) || !/^\d\d\.\d\d\.\d{4}$/.test(start) ||
          !/^\d\d\.\d\d\.\d{4}$/.test(end) || iso_date(start) > iso_date(end)) {
        throw Error("Unbekanntes CSV-Format in Zeile " + (i + 2) + ".");
      }
      rows.push({name, start: iso_date(start), end: iso_date(end), year});
    }
    return rows;
  }

  /** @param {Array<WindowRow & {year:string}>} rows @returns {Promise<WindowRow[]>} */
  async function checked_year(rows) {
    const selected = rows.filter(row => row.year === school_year);
    const pairs = selected.map(row => row.start + "/" + row.end).sort().join("\n");
    if (!globalThis.crypto?.subtle) throw Error("Für den Datenabgleich ist ein sicherer Browserkontext nötig.");
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(pairs));
    const hex = Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2, "0")).join("");
    if (hex !== date_hash) {
      throw Error("Die Termine 2026/27 fehlen oder weichen vom geprüften Stand ab. Bitte mit Berlin.de abgleichen.");
    }
    return selected;
  }

  return {parse_cover, plan, read_csv, checked_year};
})();

if (typeof module !== "undefined") module.exports = coverage;
