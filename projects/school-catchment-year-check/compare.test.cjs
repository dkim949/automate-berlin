"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { extract } = require("./prepare.cjs");
const { compare } = require("./compare.js");
const editions = require("./editions.js");

const codes = year => Object.keys(editions[year]);
const all_codes = [...new Set([...codes(2026), ...codes(2027)])];

test("Mitte edition counts and year-only codes match the checked WFS extracts", () => {
  for (const year of [2026, 2027]) {
    assert.equal(codes(year).length, 36);
    for (const code of codes(year)) {
      assert.match(code, /^01\d\d$/);
      assert.match(editions[year][code], /^(M\d+,\d+( \d+,\d+){2,}Z)+$/);
    }
  }
  assert.equal(all_codes.length, 51);
  const group = status => all_codes.filter(code => compare(editions, code) === status);
  assert.deepEqual(group("earlier"), [
    "0103", "0106", "0109", "0112", "0113", "0114", "0117", "0120",
    "0121", "0122", "0123", "0126", "0130", "0133", "0134"
  ]);
  assert.deepEqual(group("plan"), [
    "0137", "0138", "0139", "0140", "0141", "0142", "0143", "0144",
    "0145", "0146", "0147", "0148", "0149", "0181", "0182"
  ]);
  assert.equal(group("separate").length, 21);
  assert.equal(compare(editions, "0101"), "separate");
  assert.equal(editions[2027]["0118"].split("M").length - 1, 2);
});

test("unknown, malformed and other-district codes never resolve", () => {
  for (const code of ["", "0199", "0201", "101", "01", " 0101", "01G01", "constructor", null, 101]) {
    assert.equal(compare(editions, code), "unknown");
  }
});

test("overlap, contact, rounding and a second polygon preclude a separation claim", () => {
  const shape = "M0,0 10,0 10,10 0,10Z";
  const check = path => compare({ 2026: { "0101": shape }, 2027: { "0101": path } }, "0101");
  for (const path of [shape, "M8,3 30,5 30,9Z", "M10,0 20,0 10,8Z", "M11,0 20,0 11,8Z",
    "M50,0 80,0 80,8Z" + shape]) {
    assert.equal(check(path), "uncertain");
  }
  assert.equal(check("M0,12 20,30 10,20Z"), "separate");
});

// Synthetic service-shaped records, only for exercising preparation checks.
function collection() {
  const features = codes(2026).map(esb => ({
    id: "esb_2026." + esb,
    properties: { bez: "01", bezname: "Mitte", esb, esb_text: esb.slice(2) + " Bezirk Mitte" },
    geometry: {
      type: "MultiPolygon",
      coordinates: [[[[384800, 5825500], [384801, 5825500], [384801, 5825499], [384800, 5825500]]]]
    }
  }));
  return {
    type: "FeatureCollection", crs: { properties: { name: "urn:ogc:def:crs:EPSG::25833" } },
    numberReturned: 36, numberMatched: 36, features
  };
}

test("preparation keeps the shared scale, north up and leading zeroes", () => {
  assert.equal(extract(collection(), 2026)["0101"], "M0,0 10,0 10,10Z");
});

test("a partial, duplicate, mislabelled or malformed edition cannot replace the snapshot", () => {
  assert.throws(() => extract(collection(), 2027), /esb_2027/);
  for (const damage of [
    data => data.features.pop(),
    data => data.numberMatched++,
    data => data.features[0] = data.features[1],
    data => data.crs.properties.name = "EPSG:4326",
    data => data.features[0].properties.bezname = "Pankow",
    data => data.features[0].properties.esb_text = "99 Bezirk Mitte",
    data => data.features[0].geometry.coordinates[0][0].pop(),
    data => data.features[0].geometry.coordinates[0][0][1] = [0, 0],
    data => data.features[0].geometry.coordinates = []
  ]) {
    const data = collection();
    damage(data);
    assert.throws(() => extract(data, 2026), assert.AssertionError);
  }
});
