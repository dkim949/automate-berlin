// Read-only maintenance check. Only the two public Berlin JSON endpoints are requested.
const { execFileSync } = require("node:child_process");
const assert = require("node:assert/strict");
const directory = require("./directory.js");

/** @param {string} url @returns {object} */
function get_json(url) {
  const response = execFileSync("curl", [
    "-q", "--fail", "--silent", "--show-error", "--max-time", "15",
    "--max-filesize", "1000000", url,
  ], { encoding: "utf8" });
  return JSON.parse(response);
}

const catalog = get_json("https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindeoszoszkarte").result;
const data_url = "https://www.berlin.de/osz/osz-karte/index.php/index/all.json?q=";
assert.equal(catalog.license_id, "cc-zero");
assert.ok(catalog.resources.some(resource => resource.url === data_url));

const rows = get_json(data_url).index;
const ids = rows.map(row => row.berliner_schulnummer);
const bases = ids.map(id => id.replace(/ \(\d+\)$/, ""));
const paired = [...new Set(bases.filter((id, i) => bases.indexOf(id) !== i))];
console.log(catalog.license_id, catalog.date_updated, catalog.metadata_modified);
console.log(rows.length, "rows,", new Set(bases).size, "base IDs,", paired.length, "candidate groups");
assert.equal(new Set(ids).size, rows.length);
assert.deepEqual(paired.sort(), directory.schools.map(school => school.id).sort());

let checked = 0;
for (const school of directory.schools) {
  const entries = rows.filter((_, i) => bases[i] === school.id);
  assert.equal(entries.length, school.sites.length);
  for (const site of school.sites) {
    const row = entries.find(item => item.berliner_schulnummer === site.id);
    assert.ok(row, site.id);
    assert.ok(row.name.startsWith(school.name), site.id);
    assert.equal(new URL(row.webseite).origin, new URL(school.url).origin);
    assert.equal(row.adresse, site.street);
    assert.equal(String(row.plz), site.zip);
    assert.equal(row.ort, "Berlin");
    const codes = row.bildungsgang.split(", ").map(item =>
      item === "Doppelt qualifizierender Bildungsgang" ? "DQ" : item.split(" – ")[0]);
    assert.deepEqual(codes.sort(), [...site.codes].sort(), site.id);
    checked++;
  }
}
console.log(checked, "directory entries matched. School evidence requires manual review.");
