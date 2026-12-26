"use strict";

// Berlin WFS, Mitte only. Dates are programme dates. See sources.md for both layers.
const checked_on = "2026-12-12";
const review_on = "2027-03-12";
const areas = [
  { id: "QM0107", name: "Ackerstraße", layer: "former", start: "2005-08-22", end: "2020-12-31" },
  { id: "QM0109", name: "Badstraße", layer: "current", start: "2016-01-01", end: "2032-12-31" },
  { id: "QM0101", name: "Beusselstraße", layer: "current", start: "1999-03-30", end: "2027-12-31" },
  { id: "QM0106", name: "Brunnenstraße", aliases: ["Brunnenstraße (Brunnenviertel)"], layer: "current", start: "2005-08-22", end: "2027-12-31" },
  { id: "QM0102", name: "Magdeburger Platz", layer: "former", start: "1999-03-30", end: "2016-12-31",
    aliases: ["Magdeburger Platz / Tiergarten Süd", "Tiergarten Süd"] },
  { id: "QM0108", name: "Moabit Ost", layer: "current", start: "2009-01-01", end: "2027-12-31",
    aliases: ["Perleberger / Wilsnacker Straße (Moabit Ost)"] },
  { id: "QM0105", name: "Reinickendorfer Str. / Pankstr.", layer: "current", start: "2002-01-01", end: "2027-12-31" },
  { id: "QM0103", name: "Soldiner Straße / Wollankstraße", layer: "current", start: "1999-03-30", end: "2027-12-31" },
  { id: "QM0104", name: "Sparrplatz", layer: "former", start: "1999-03-30", end: "2016-12-31" },
  { id: "vQM0101", name: "Teil Beusselstraße", layer: "former", start: "1999-03-30", end: "2020-12-31",
    aliases: ["Beusselstraße (Teil)"] },
];

// Checked separately against the official area pages and their directory targets.
// Never infer a team from dates or by stripping the 'v' from a partial area ID.
const directory = "https://www.quartiersmanagement-berlin.de/service/adressen.html";
const listings = new Map([
  ["QM0109", "c9898"], ["QM0101", "c3523"], ["QM0106", "c3521"],
  ["QM0108", "c5157"], ["QM0105", "c3524"], ["QM0103", "c3525"],
]);
const coordination = "https://www.berlin.de/stk-mitte/unsere-stadtteilkoordinationen/";
const tiergarten = coordination + "stk-tiergarten-sued/";

function normalize_name(value) {
  return value.trim().toLowerCase().normalize("NFC")
    .replace(/ß/g, "ss").replace(/ü/g, "ue").replace(/ö/g, "oe").replace(/ä/g, "ae")
    .replace(/[\s/()–—-]+/g, " ").trim()
    .replace(/^(?:qm|quartiersmanagement) /, "")
    .replace(/str\.(?= |$)|str(?= |$)/g, "strasse");
}

function lookup(value) {
  const query = normalize_name(value);
  if (!query) return { kind: "browse", matches: areas };
  if (query === "moabit west" || query === "moabit west beusselstrasse") {
    return { kind: "split", matches: areas.filter(area => area.id === "QM0101" || area.id === "vQM0101") };
  }

  const matches = [];
  const exact = [];
  for (const area of areas) {
    const keys = [area.name, ...(area.aliases ?? [])].map(normalize_name);
    if (keys.some(key => key.includes(query))) matches.push(area);
    if (keys.includes(query)) exact.push(area);
  }
  if (exact.length === 1) return { kind: "selected", area: exact[0], matches };
  const suggest_west = "moabit west".includes(query);
  return { kind: matches.length || suggest_west ? "choose" : "unknown", matches, suggest_west };
}

function berlin_day(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin" }).format(now);
}

function valid_day(value) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

function decide(area, today, anchors = listings) {
  const fresh = valid_day(today) && checked_on <= today && today < review_on;
  const uncertain = { status: "check", href: directory, fresh };
  if (!area || !valid_day(area.start) || !valid_day(area.end) || area.start > area.end) {
    return uncertain;
  }
  if (area.layer === "former" && area.end < checked_on) {
    return {
      status: "former", fresh,
      href: fresh && area.id === "QM0102" ? tiergarten : directory,
    };
  }
  const anchor = anchors.get(area.id);
  if (fresh && area.layer === "current" && area.start <= checked_on && today <= area.end
      && /^c\d+$/.test(anchor)) {
    return { status: "listed", fresh, href: directory + "#" + anchor };
  }
  return uncertain;
}

if (typeof module !== "undefined") {
  module.exports = { areas, checked_on, review_on, listings, directory, tiergarten, berlin_day, lookup, decide };
}
