"use strict";

// Optional maintainer check. Feed one complete street response on stdin.
// This script never requests data or modifies the bundled inventory.
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const inventory = require("./inventory.js");

const response = JSON.parse(readFileSync(0, "utf8"));
assert.equal(response.crs.properties.name, "urn:ogc:def:crs:EPSG::25833");
assert.equal(response.numberMatched, response.features.length, "Partial response. Check pagination.");
for (const tree of inventory.trees) {
  const matches = response.features.filter(f => f.properties.standortnr === tree.site);
  assert.equal(matches.length, 1, "Missing or ambiguous site " + tree.site);
  const { geometry, properties: source } = matches[0];
  assert.equal(source.strname, "Fritz-Reuter-Allee");
  assert.equal(source.bezirk, "Neukölln");
  assert.equal(geometry.type, "Point");
  const [east, north] = geometry.coordinates;
  assert.deepEqual({
    site: source.standortnr,
    id: source.gisid,
    house: source.hausnr,
    name: source.art_dtsch,
    botanical: source.art_bot,
    year: Number(source.pflanzjahr),
    east: Number(east.toFixed(2)),
    north: Number(north.toFixed(2)),
  }, tree);
}
console.log(`${inventory.trees.length} bundled records matched among ${response.features.length} street records.`);
