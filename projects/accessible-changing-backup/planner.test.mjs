import test from "node:test";
import assert from "node:assert/strict";
import { extract } from "./check.mjs";
import planner from "./planner.js";
import demo from "./demo.js";
import mitte from "./mitte.js";

const { plan, eligible, freshness } = planner;
const [first, second] = demo.sites;

test("Mitte and both exact flags required, even for the second stop", () => {
  for (const change of [
    { bezirk: "Pankow" }, { barrierefrei: null }, { barrierefrei: "zum Teil" },
    { barrierefrei: "nein", barrierearm: "ja" }, { wickeltisch: null },
    { wickeltisch: "nein" }, { wickeltisch: "Ja" },
  ]) {
    const excluded = { ...second, ...change };
    assert(!eligible(excluded));
    assert.equal(plan([first, excluded], first.fid).backup, null);
  }
  assert(eligible(second)); // barrierearm is not required
});

test("no choice, unknown ID, excluded ID and empty list do not select a default", () => {
  for (const id of [null, 999, 4, 5]) assert.equal(plan(demo.sites, id), null);
  assert.equal(plan([], 1), null);
});

test("synthetic round trip, unknown hours and no backup despite partial neighbour", () => {
  assert.deepEqual(plan(demo.sites, 1), { first, backup: second, distance: 300 });
  assert.equal(plan(demo.sites, 2).backup, first);
  assert.equal(second.oeffnungszeiten, null);
  assert.deepEqual(plan(demo.sites, 3), { first: demo.sites[2], backup: null, distance: null });
});

test("500 m inclusive before rounding", () => {
  assert.equal(plan([first, { ...second, x: 300, y: 400 }], 1).distance, 500);
  assert.equal(plan([first, { ...second, x: 300.01, y: 400 }], 1).backup, null);
});

test("closest distinct point, deterministic tie break, no self or duplicate", () => {
  const same = [{ ...second, fid: 1 }, { ...second, x: 0, y: 0 },
    { ...second, standort: first.standort }];
  assert.equal(plan([first, ...same], 1).backup, null);
  const tie = { ...second, fid: 10, x: -240, standort: "Test 10" };
  const closer = { ...tie, fid: 11, x: 1 };
  assert.equal(plan([tie, first, second], 1).backup, second);
  assert.equal(plan([first, second, tie, closer], 1).backup, closer);
});

test("dates warn separately for old retrieval, old revision and unreliable dates", () => {
  const dates = { revision: "2025-01-31", retrieved: "2026-01-01" };
  assert.equal(freshness(dates, "2026-01-31"), "");
  assert.match(freshness({ ...dates, revision: "2025-01-30" }, "2026-01-31"), /veraltet/);
  assert.match(freshness({ ...dates, revision: "2026-01-01" }, "2026-02-01"), /veraltet/);
  for (const revision of ["2025-02-29", null, "2026-01-03"]) {
    assert.match(freshness({ ...dates, revision }, "2026-01-31"), /unklar/);
  }
  assert.match(freshness(dates, "2025-12-31"), /unklar/);
});

const metadata = { license_id: "dl-de-zero-2.0", date_updated: demo.revision };
function fixture() {
  const { x, y, ...properties } = second;
  return {
    crs: { properties: { name: "urn:ogc:def:crs:EPSG::25833" } },
    timeStamp: demo.retrieved + "T12:00:00Z", numberMatched: 1, numberReturned: 1,
    features: [{ properties: { ...properties, unrelated: "omit" },
      geometry: { type: "Point", coordinates: [390000 + x, 5820000 + y] } }],
  };
}

test("WFS extraction keeps nulls and dates, omits unrelated properties", () => {
  const result = extract(fixture(), metadata);
  assert.equal(result.revision, demo.revision);
  assert.equal(result.retrieved, demo.retrieved);
  assert.deepEqual(result.sites, [{ ...second, x: 390240, y: 5820180 }]);
});

test("reject truncated, wrong projection, invalid geometry, licence and field drift", () => {
  const data = fixture();
  assert.throws(() => extract(data, { ...metadata, license_id: "unverified" }));
  assert.throws(() => extract({ ...data, numberMatched: 601 }, metadata));
  assert.throws(() => extract({ ...data, numberReturned: 0 }, metadata));
  assert.throws(() => extract({ ...data, crs: { properties: { name: "EPSG:4326" } } }, metadata));
  data.features[0].geometry.coordinates = [13.4, 52.5];
  assert.throws(() => extract(data, metadata));
  const changed = fixture();
  delete changed.features[0].properties.barrierefrei;
  assert.throws(() => extract(changed, metadata));
});

test("dated WFS regression: two reciprocal pairs, nine singles and no Alexanderplatz 1", () => {
  const options = mitte.sites.filter(eligible);
  assert.equal(options.length, 13);
  assert.equal(plan(mitte.sites, 2), null);
  const pairs = options.map(s => plan(mitte.sites, s.fid)).filter(p => p.backup);
  assert.deepEqual(pairs.map(p => [p.first.fid, p.backup.fid, Math.round(p.distance)]), [
    [101, 941, 313], [941, 101, 313], [6217, 6218, 481], [6218, 6217, 481],
  ]);
  assert.equal(plan(mitte.sites, 790).backup, null);
});
