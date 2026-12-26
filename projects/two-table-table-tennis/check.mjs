// Read-only drift check for the specific Berlin.de tables reviewed in sources.md.
import assert from "node:assert/strict";
import observed from "./observed.js";
import sources from "./sources.js";
import planner from "./planner.js";

/** @param {string} url @returns {Promise<string>} */
async function read(url) {
  const response = await fetch(url, {redirect: "error", signal: AbortSignal.timeout(10000)});
  assert.equal(response.status, 200, url);
  const bytes = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    assert.ok(size <= 500000, "Response too large");
    bytes.push(chunk);
  }
  return Buffer.concat(bytes).toString("utf8");
}

/** @param {string} html @param {string} area @returns {string[][]} */
function district_rows(html, area) {
  const section = html.split('<h2 id="' + area + '"');
  assert.equal(section.length, 2, area + " section changed");
  const table = section[1].split("</table>")[0];
  const cells = [...table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(([, tr]) =>
    [...tr.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map(([, td]) =>
      td.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
  ).filter(row => row.length);
  assert.ok(cells.every(row => row.length === 3 && /^\d*$/.test(row[2])), area + " columns changed");
  return cells;
}

const catalog = JSON.parse(await read(sources.catalog)).result;
assert.equal(catalog.license_id, "cc-zero");
assert.ok(catalog.resources.some(r => r.format === "JSON" && r.url === sources.data));
assert.equal(catalog.date_updated, "2025-05-20");
assert.equal(catalog.metadata_modified.slice(0, 10), "2026-07-20");
const data = JSON.parse(await read(sources.data));
const directory = await read(sources.directory);
const playgrounds = await read(sources.playgrounds);
const works = await read(sources.works);
for (const [page, date] of [[directory, "2026-10-06"], [playgrounds, "2026-10-06"], [works, "2026-12-11"]]) {
  assert.ok(page.includes('name="dcterms.date" content="' + date + '"'), "Review updated district page " + date);
}
const notices = [...works.matchAll(/js-accordion__heading[^>]*>([\s\S]*?)<\/strong>/g)];
assert.deepEqual(notices.map(m => m[1].trim().split(/ [-–] /)[1]),
  ["Hampsteadstraße", "Harry-Breslau-Park", "Heinrich-Laehr-Park"]);
assert.ok(data.messages.success);
assert.equal(data.results.count, 138);
assert.equal(data.index.length, 138);
const by_id = new Map(data.index.map(row => [row.id, row]));
assert.equal(by_id.size, 138);
const multiple = data.index.filter(row => Number.isInteger(row.tischtennis_anzahl) && row.tischtennis_anzahl >= 2);
assert.equal(multiple.length, 26);
assert.equal(multiple.filter(row => row.spielplatzart === "Allgemeiner Spielplatz").length, 25);
assert.equal(multiple.filter(row => row.tischtennis_anzahl >= 3).length, 1);
console.log("5 GETs | CC0 | 138 playgrounds | 26 with ≥2 | 25 general | 1 with ≥3 | 3 works notices");

// A name exception is a search key only. Never assign the directory count to a JSON record.
const alias = {34: "Triestpark", 145: "Osteweg-Kolonie Schweizerland",
  187: "Stubenrauchstraße 14a", 358: "Buschgraben-Grünzug"};
const notes = {28: "barrierefreier Spielplatz", 64: "mit Wasserpumpe",
  163: "2021 neu gestaltet", 382: "2022 neu gestaltet"};
const baseline = {Dahlem: [4, 2], Lankwitz: [8, 1], Lichterfelde: [16, 7],
  Steglitz: [22, 9], Zehlendorf: [17, 8]};
const reviewed = new Set();
let pairs = 0;
for (const [area, rows] of Object.entries(observed)) {
  const list = district_rows(directory, area);
  const listed = list.filter(row => Number(row[2]) >= 2).length;
  assert.deepEqual([list.length, listed], baseline[area], area);
  for (const [id, name, hint, zip, tables, symbol, comparison, review] of rows) {
    assert.ok(!reviewed.has(id), "Duplicate " + id);
    reviewed.add(id);
    const r = by_id.get(id);
    assert.equal(r.bemerkung, notes[id] || "", "Recheck site note " + id);
    assert.equal(review === "works", id === 265, "Recheck works " + id);
    assert.deepEqual([r.ortsteil, r.name.split(" SP")[0], r.zusatzname || r.strasse, r.plz,
      r.tischtennis_anzahl, r.behindertengerecht],
      [area, name, hint, zip, tables, symbol ? "##icon:rollstuhl_klein##" : ""], "JSON " + id);
    assert.equal(r.spielplatzart, review === "toddler" ? "Kleinkinderspielplatz"
      : review === "unknown" ? "" : "Allgemeiner Spielplatz", "Type " + id);
    const matches = list.filter(([place, extra]) => place === (alias[id] || name) &&
      (name !== "Bäkepark" && id !== 34 && id !== 310 || extra === hint));
    assert.equal(matches.length, 1, "Directory identity " + id);
    const count = matches[0][2];
    const verdict = id === 187 ? "address" : tables === null || !count ? "missing"
      : Number(count) === tables ? "match" : "conflict";
    assert.equal(verdict, comparison, "Directory comparison " + id);
  }
  const {candidates} = planner.plan(rows, 8);
  if (candidates.length >= 2) pairs++;
  console.log(area, list.length, "rows |", listed, "listed ≥2 |", candidates.length,
    "candidates |", candidates.slice(0, 2).map(site => site.name).join(" / "));
}
assert.ok(multiple.every(r => !Object.hasOwn(observed, r.ortsteil) || reviewed.has(r.id)), "New site to review");
assert.equal(reviewed.size, 27);
assert.equal(pairs, 4);
console.log("27 comparisons |", pairs, "of 5 pairs by quantity only");
