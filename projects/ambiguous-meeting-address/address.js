"use strict";

/**
 * @typedef {{street: string, number: number, suffix: string, postcode: string}} Query
 * @typedef {Query & {district: string, locality: string}} Address
 */

const wfs_url = "https://gdi.berlin.de/services/wfs/adressen_berlin" +
  "?service=WFS&version=2.0.0&request=GetFeature&typeNames=adressen_berlin:adressen_berlin";
const limit = 15000;

/** @param {string} value @returns {string} */
function street_key(value) {
  return value.normalize("NFC").trim().toLowerCase()
    .replace(/ß/g, "ss").replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue")
    .replace(/[’‘]/g, "'").replace(/\s*[-‐‑–]\s*/g, "-").replace(/\s+/g, " ")
    .replace(/str\.?(?= |$)/g, "strasse").replace(/ strasse$/, "strasse");
}

/**
 * @param {string} street
 * @param {string} house
 * @param {string} postcode
 * @returns {Query}
 */
function parse_query(street, house, postcode) {
  street = street.normalize("NFC").trim().replace(/\s+/g, " ");
  postcode = postcode.trim();
  if (!/\p{L}/u.test(street) || street.length > 120) {
    throw new Error("Bitte gib die Straße ohne Hausnummer ein.");
  }
  const parts = /^(\d{1,3})\s*([a-zA-Z]?)$/.exec(house.trim());
  if (!parts || Number(parts[1]) === 0) {
    throw new Error("Bitte eine Hausnummer von 1 bis 999 mit höchstens einem Buchstaben eingeben, z. B. 36A.");
  }
  if (postcode && !/^\d{5}$/.test(postcode)) {
    throw new Error("Die PLZ muss fünf Ziffern haben. Du kannst sie auch weglassen.");
  }
  return { street, number: Number(parts[1]), suffix: parts[2].toUpperCase(), postcode };
}

/**
 * Keep every spelling and every distinct address point, even within a postcode.
 * @param {Address[]} rows
 * @param {Query} query
 * @returns {{matches: Address[], alternatives: string[], before_postcode: number}}
 */
function compare(rows, query) {
  const key = street_key(query.street);
  const base = rows.filter(row => row.number === query.number && street_key(row.street) === key);
  const exact = base.filter(row => row.suffix === query.suffix);
  const in_area = row => !query.postcode || row.postcode === query.postcode;
  const matches = exact.filter(in_area).sort((a, b) =>
    a.postcode.localeCompare(b.postcode) || a.locality.localeCompare(b.locality, "de"));
  const other_numbers = base.filter(row => in_area(row) && row.suffix !== query.suffix)
    .map(row => row.number + row.suffix);
  return { matches, alternatives: [...new Set(other_numbers)].sort(), before_postcode: exact.length };
}

/**
 * Only the last two digits determine the request. All text stays in the browser.
 * @param {number} number
 * @returns {string}
 */
function group_url(number) {
  if (!Number.isInteger(number) || number < 1 || number > 999) throw new RangeError();
  const group = Array.from({length: 10}, (_, i) => i * 100 + number % 100).filter(Boolean);
  return wfs_url + `&count=${limit}&CQL_FILTER=hnr%20IN%20(${group.join(",")})` +
    "&propertyName=str_name,hnr,hnr_zusatz,plz,bez_name,ort_name&outputFormat=application/json";
}

/**
 * A partial set could turn an ambiguous street into a single apparent match.
 * @param {object} data
 * @param {number} number
 * @returns {Address[]}
 */
function read_collection(data, number) {
  const invalid = "Unerwartete WFS-Daten. Die Adresse lässt sich gerade nicht prüfen.";
  if (data?.type !== "FeatureCollection" || !Array.isArray(data.features) ||
      (data.links !== undefined && !Array.isArray(data.links))) throw new Error(invalid);
  const size = data.features.length;
  if (size > limit || data.numberMatched !== size || data.numberReturned !== size ||
      (data.totalFeatures !== undefined && data.totalFeatures !== size) ||
      data.links?.some(link => !link || link.rel === "next")) {
    throw new Error("Die WFS-Antwort ist unvollständig. Bitte keine Adresse daraus übernehmen.");
  }

  const seen = new Set();
  return data.features.map(feature => {
    const row = feature?.properties;
    if (feature?.type !== "Feature" || !feature.id || seen.has(feature.id) || !row ||
        !Number.isInteger(row.hnr) || row.hnr < 1 || row.hnr > 999 || row.hnr % 100 !== number % 100 ||
        typeof row.str_name !== "string" || !row.str_name.trim()) throw new Error(invalid);
    seen.add(feature.id);
    return row;
  }).filter(row => row.hnr === number).map(row => {
    const { str_name, hnr, hnr_zusatz, plz, bez_name, ort_name } = row;
    if (!(hnr_zusatz === null || (typeof hnr_zusatz === "string" && /^[a-zA-Z]$/.test(hnr_zusatz))) ||
        typeof plz !== "string" || !/^\d{5}$/.test(plz) ||
        [bez_name, ort_name].some(name => typeof name !== "string" || !name.trim())) {
      throw new Error(invalid);
    }
    return { street: str_name, number: hnr, suffix: hnr_zusatz?.toUpperCase() ?? "",
      postcode: plz, district: bez_name, locality: ort_name };
  });
}

/**
 * @param {number} number
 * @param {typeof fetch} [request]
 * @returns {Promise<Address[]>}
 */
async function load_addresses(number, request = fetch) {
  const url = group_url(number);
  let data;
  try {
    const response = await request(url, {
      signal: AbortSignal.timeout(20000), credentials: "omit", cache: "no-store",
      referrerPolicy: "no-referrer", redirect: "error"
    });
    if (!response.ok) throw new Error();
    data = await response.json();
  } catch {
    throw new Error("Der Berliner Adressdienst antwortet nicht wie erwartet. Bitte später erneut prüfen.");
  }
  return read_collection(data, number);
}

if (typeof module !== "undefined") {
  module.exports = { wfs_url, street_key, parse_query, compare, group_url, read_collection, load_addresses };
}
