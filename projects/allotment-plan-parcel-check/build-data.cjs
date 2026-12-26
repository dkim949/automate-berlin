"use strict";

const {readFileSync} = require("node:fs");
const {categories, index_plan} = require("./plan.js");

const codes = new Map(Object.entries(categories).map(([code, label]) =>
  [code === "B" ? label : code + " " + label, code]));

/**
 * Import only a reviewed, complete WFS response for this edition.
 * @param {{features: object[], numberMatched: number, numberReturned: number}} source
 * @returns {Array<[string, string, string|null, string]>}
 */
function extract(source) {
  if (source.numberMatched !== 1065 || source.numberReturned !== source.numberMatched ||
      source.features.length !== source.numberMatched) {
    throw new Error("Incomplete or changed WFS response");
  }
  const rows = [];
  for (const {properties} of source.features) {
    const {nr_kep, name_der_k, teil, entwicklung} = properties;
    if (/^\d{2}E\d{2}$/.test(nr_kep) && entwicklung === "1 E Ersatzflächen") continue;
    rows.push([nr_kep, name_der_k, teil, codes.get(entwicklung)]);
  }
  const groups = index_plan(rows);
  if (groups.size !== 877 || rows.length !== 1051 ||
      [...groups.values()].filter(group => group.parts.length > 1).length !== 145) {
    throw new Error("Changed KEP coverage");
  }
  return rows.sort((a, b) => a[0].localeCompare(b[0]) || a[2].localeCompare(b[2]));
}

if (require.main === module) {
  const rows = extract(JSON.parse(readFileSync(0, "utf8")));
  console.log("// Berlin KEP 2030, August 2020. DL-DE-Zero 2.0. See README.md.");
  console.log("// [nr_kep, name_der_k, teil, category key] from build-data.cjs");
  console.log("const kep_rows = [");
  for (const row of rows) console.log("  " + JSON.stringify(row) + ",");
  console.log("];\nif (typeof module !== \"undefined\") module.exports = kep_rows;");
}
module.exports = {extract};
