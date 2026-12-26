import { writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
import planner from "./planner.js";

const catalogue = "https://datenregister.berlin.de/api/3/action/package_show?id=offentliche-toiletten-wfs-ad2c0c24";
const wfs = "https://gdi.berlin.de/services/wfs/toiletten?service=WFS&version=2.0.0&request=GetFeature&typeNames=toiletten:toiletten&count=600&outputFormat=application/json";
const file = new URL("./mitte.js", import.meta.url);

/** @param {string} url @returns {Promise<object>} */
async function get_json(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(15000), redirect: "error" });
  if (!response.ok) throw new Error(`HTTP ${response.status} · ${url}`);
  return response.json();
}

/** @param {object} collection @param {object} metadata @returns {object} */
export function extract(collection, metadata) {
  assert.equal(metadata.license_id, "dl-de-zero-2.0", "Review licence before reuse");
  const revision = metadata.date_updated;
  const retrieved = collection.timeStamp.slice(0, 10);
  assert(planner.day(revision) <= planner.day(retrieved), "Dates missing or inconsistent");
  assert.equal(collection.crs.properties.name, "urn:ogc:def:crs:EPSG::25833");
  const rows = collection.features;
  assert(rows.length > 0 && rows.length <= 600);
  assert.equal(collection.numberMatched, rows.length, "Incomplete WFS page");
  assert.equal(collection.numberReturned, rows.length);
  const sites = [];
  const ids = new Set();
  for (const { properties: p, geometry } of rows) {
    assert(typeof p.bezirk === "string" && p.bezirk.trim());
    for (const key of ["barrierefrei", "barrierearm", "wickeltisch"]) {
      assert(["ja", "nein", "zum Teil", null].includes(p[key]), `Unexpected field: ${key}`);
    }
    if (p.bezirk !== "Mitte" || p.wickeltisch !== "ja") continue;
    const { fid, bezirk, standort, barrierefrei, barrierearm, wickeltisch,
            oeffnungszeiten, nutzungsentgelt, zahlungsart } = p;
    assert(Number.isSafeInteger(fid) && fid > 0 && !ids.has(fid), "Bad or duplicate fid");
    ids.add(fid);
    assert(typeof standort === "string" && standort.trim());
    assert(oeffnungszeiten === null || typeof oeffnungszeiten === "string");
    assert(zahlungsart === null || typeof zahlungsart === "string");
    assert(nutzungsentgelt === null || (Number.isFinite(nutzungsentgelt) && nutzungsentgelt >= 0));
    assert.equal(geometry.type, "Point");
    const [x, y] = geometry.coordinates;
    assert(Number.isFinite(x) && Number.isFinite(y) && x > 350000 && x < 430000 &&
      y > 5790000 && y < 5850000, "Invalid metre coordinates");
    sites.push({ fid, bezirk, standort, barrierefrei, barrierearm, wickeltisch,
      oeffnungszeiten, nutzungsentgelt, zahlungsart, x, y });
  }
  assert(sites.length, "No Mitte rows with changing tables. Check schema.");
  sites.sort((a, b) => a.fid - b.fid);
  return { revision, retrieved, sites };
}

/** Compare every decision with a separate scan of the original WFS features.
 * @param {object[]} rows @param {object[]} sites @returns {void} */
function compare(rows, sites) {
  const both = rows.filter(({properties: p}) => p.wickeltisch === "ja" && p.barrierefrei === "ja");
  const local = both.filter(row => row.properties.bezirk === "Mitte");
  const ids = local.map(row => row.properties.fid).sort((a, b) => a - b);
  assert.deepEqual(sites.filter(planner.eligible).map(site => site.fid), ids);
  let paired = 0;
  for (const a of local) {
    const [x, y] = a.geometry.coordinates;
    const distances = local.map(b => {
      const [u, v] = b.geometry.coordinates;
      return { fid: b.properties.fid, squared: (x - u) ** 2 + (y - v) ** 2 };
    }).filter(b => b.fid !== a.properties.fid && b.squared <= 500 ** 2);
    distances.sort((a, b) => a.squared - b.squared || a.fid - b.fid);
    const expected = distances[0];
    const { backup, distance } = planner.plan(sites, a.properties.fid);
    assert.equal(backup?.fid, expected?.fid);
    if (backup) {
      assert(Math.abs(distance - Math.sqrt(expected.squared)) < 0.000001);
      console.log(`${a.properties.fid} -> ${backup.fid}  ${distance.toFixed(2)} m`);
      paired++;
    }
  }
  console.log(`Berlin ${rows.length}, both ${both.length}. Mitte changing ${sites.length}, both ${local.length}, with backup ${paired}, without ${local.length - paired}.`);
  for (const site of sites.filter(s => !planner.eligible(s))) {
    console.log(`Excluded ${site.fid} · ${site.standort} · barrierefrei=${site.barrierefrei}, barrierearm=${site.barrierearm}`);
  }
}

/** @returns {Promise<void>} */
async function main() {
  const mode = process.argv[2];
  assert(!mode || mode === "--write", "Usage: node check.mjs [--write]");
  const metadata = (await get_json(catalogue)).result;
  const collection = await get_json(wfs);
  const data = extract(collection, metadata);
  console.log(`Revision ${data.revision}, metadata ${metadata.metadata_modified}, WFS ${collection.timeStamp}`);
  compare(collection.features, data.sites);
  const content = "// Generated by check.mjs · Berlin WFS · DL-DE Zero 2.0\nconst mitte = " +
    JSON.stringify(data, null, 2) + ';\nif (typeof module !== "undefined") module.exports = mitte;\n';
  if (mode === "--write") {
    writeFileSync(file, content);
    console.log("Wrote mitte.js");
  } else {
    // Re-reading an unchanged layer tomorrow does not change the bundled retrieval date.
    const { default: saved } = await import("./mitte.js");
    assert(planner.day(saved.revision) <= planner.day(saved.retrieved) &&
      planner.day(saved.retrieved) <= planner.day(data.retrieved), "Invalid snapshot dates");
    assert.deepEqual(saved, { ...data, retrieved: saved.retrieved },
      "Saved revision or fields differ. Review before refreshing.");
    console.log(`All retained fields match mitte.js (retrieved ${saved.retrieved}).`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error("Check failed.", error.message);
    process.exitCode = 1;
  });
}
