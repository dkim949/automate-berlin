"use strict";

// Maintainer only. Two fixed public requests, no resident input.
const assert = require("node:assert/strict");

const service = "https://gdi.berlin.de/services/wfs/esb";
const years = [2026, 2027];

function source_url(year) {
  return service + "?service=WFS&version=2.0.0&request=GetFeature" +
    `&typeNames=esb:esb_${year}&count=500&CQL_FILTER=bezname%3D%27Mitte%27&outputFormat=application/json`;
}

// North up. EPSG:25833 metres to a common 87000 × 78000 grid, 0.1 m per unit.
function grid_point([east, north]) {
  const x = Math.round((east - 384800) * 10);
  const y = Math.round((5825500 - north) * 10);
  assert(x >= 0 && x <= 87000 && y >= 0 && y <= 78000, "Review map extent");
  return [x, y];
}

function ring_path(ring) {
  assert.deepEqual(ring[0], ring.at(-1), "Unclosed ring");
  const points = ring.slice(0, -1).map(grid_point).map(String);
  assert(new Set(points).size >= 3, "Ring lost at 0.1 m resolution");
  return "M" + points.filter((p, i) => p !== points[i - 1]).join(" ") + "Z";
}

function extract(collection, year) {
  assert.equal(collection.type, "FeatureCollection");
  assert.equal(collection.crs.properties.name, "urn:ogc:def:crs:EPSG::25833");
  const rows = collection.features;
  assert.equal(rows.length, 36, "Review district coverage before updating");
  assert.equal(collection.numberMatched, rows.length, "Partial WFS response");
  assert.equal(collection.numberReturned, rows.length);
  const zones = {};
  for (const { id, properties, geometry } of rows) {
    const { bezname, bez, esb, esb_text } = properties;
    assert.equal(bezname, "Mitte");
    assert.equal(bez, "01");
    assert.match(esb, /^01\d\d$/);
    assert.equal(esb_text.split(" ")[0], esb.slice(2));
    assert.equal(id, `esb_${year}.${esb}`);
    assert(!Object.hasOwn(zones, esb), "Duplicate code");
    assert.equal(geometry.type, "MultiPolygon");
    const rings = geometry.coordinates.flat();
    assert(rings.length > 0, "Empty geometry");
    zones[esb] = rings.map(ring_path).join("");
  }
  return Object.fromEntries(Object.keys(zones).sort().map(key => [key, zones[key]]));
}

async function main() {
  const editions = {};
  for (const year of years) {
    const response = await fetch(source_url(year), { signal: AbortSignal.timeout(30000) });
    assert(response.ok, `WFS ${year} returned ${response.status}`);
    editions[year] = extract(await response.json(), year);
  }
  if (process.argv[2] === "--print") {
    console.log(`// Amt für Statistik Berlin-Brandenburg 2026 / Einschulbereiche
// https://datenregister.berlin.de/api/3/action/package_show?id=einschulbereiche-wfs-30e66a67
// CC BY 3.0 DE https://creativecommons.org/licenses/by/3.0/de/
// Mitte only. Codes and polygon rings transformed to a 0.1 m SVG grid.
const editions = ${JSON.stringify(editions, null, 2)};
if (typeof module !== "undefined") module.exports = editions;`);
  } else {
    const bundled = require("./editions.js");
    for (const year of years) {
      const keys = new Set([...Object.keys(editions[year]), ...Object.keys(bundled[year])]);
      const changed = [...keys].filter(key => editions[year][key] !== bundled[year][key]);
      console.log(year, "changed codes or paths:", changed);
      if (changed.length) process.exitCode = 1;
    }
  }
}

if (require.main === module) main();
module.exports = { extract };
