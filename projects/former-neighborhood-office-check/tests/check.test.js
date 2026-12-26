"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  areas, listings, directory, tiergarten, berlin_day, checked_on, review_on, lookup, decide,
} = require("../check.js");

const checked = "2026-12-12";
const current = lookup("Badstraße").area;
const former = lookup("Magdeburger Platz").area;

test("Mitte snapshot has ten unique records and only six directory anchors", () => {
  assert.equal(areas.length, 10);
  assert.equal(new Set(areas.map(area => area.id)).size, 10);
  assert.equal(areas.filter(area => area.layer === "former").length, 4);
  assert.equal(listings.size, 6);
  assert.equal(new Set(listings.values()).size, 6);
  assert.equal(checked_on, checked);
  assert.equal(review_on, "2027-03-12");
  for (const area of areas) {
    assert.equal(lookup(area.name).area, area);
    assert.equal(listings.has(area.id), area.layer === "current");
    assert.equal(decide(area, checked).status, area.layer === "current" ? "listed" : "former");
  }
});

test("current names route to their specific Senate contact sections", () => {
  for (const [name, anchor] of [
    ["  QM Badstr.  ", "c9898"],
    ["BEUSSELSTRASSE", "c3523"],
    ["Quartiersmanagement Brunnenstrasse", "c3521"],
    ["Moabit-Ost", "c5157"],
    ["Reinickendorfer Straße/Pankstraße", "c3524"],
    ["Soldiner Str. / Wollankstr.", "c3525"],
  ]) {
    const { area } = lookup(name);
    assert.equal(decide(area, checked).href, directory + "#" + anchor);
    assert.equal(area.end, area === current ? "2032-12-31" : "2027-12-31");
  }
});

test("a former area never routes to a QM team, even with an erroneous listing", () => {
  for (const area of areas.filter(entry => entry.layer === "former")) {
    const decision = decide(area, checked, new Map([[area.id, "c3523"]]));
    assert.equal(decision.status, "former");
    assert.equal(decision.href, area === former ? tiergarten : directory);
    assert.equal(area.end, ["QM0102", "QM0104"].includes(area.id) ? "2016-12-31" : "2020-12-31");
  }
  assert.equal(lookup("Magdeburger Platz – Tiergarten Sued").area, former);
});

test("Moabit West cannot silently resolve to the smaller current area", () => {
  for (const name of ["QM Moabit-West", "Moabit West / Beusselstraße"]) {
    const match = lookup(name);
    assert.equal(match.kind, "split");
    assert.deepEqual(match.matches.map(area => area.id), ["QM0101", "vQM0101"]);
    assert.equal(decide(match.area, checked).href, directory);
  }
  assert.equal(lookup("Moabit").suggest_west, true);
  assert.equal(lookup("Beusselstr. (Teil)").area.id, "vQM0101");
  assert.equal(decide(lookup("Teil Beusselstraße").area, checked).status, "former");
  assert.equal(decide(lookup("Beusselstraße").area, checked).status, "listed");
});

test("partial, empty, unrecognised and address-like inputs give no automatic team", () => {
  assert.equal(lookup("  ").kind, "browse");
  assert.equal(lookup("Beussel").matches.length, 2);
  assert.equal(lookup("Pankstr.").kind, "choose");
  for (const value of ["", "Moabit", "Soldiner", "Str.", "Badstraße 99", "abc", "<img>", "Badstraße/Pankstraße"]) {
    const { area } = lookup(value);
    assert.equal(area, undefined);
    assert.equal(decide(area, checked).href, directory);
  }
});

test("stale, invalid and pre-check clocks suppress all specific contact links", () => {
  for (const today of ["2026-12-11", "2027-03-12", "2027-02-29", "2033-01-01", "bad", undefined]) {
    for (const area of areas) {
      const decision = decide(area, today);
      assert.equal(decision.href, directory);
      assert.equal(decision.fresh, false);
      assert.equal(decision.status, area.layer === "former" ? "former" : "check");
    }
  }
  assert.equal(decide(current, "2027-03-11").status, "listed");
});

test("the cutoff follows Berlin civil time, including midnight and daylight saving", () => {
  assert.equal(berlin_day(new Date("2027-03-11T22:59:59Z")), "2027-03-11");
  assert.equal(berlin_day(new Date("2027-03-11T23:00:00Z")), "2027-03-12");
  assert.equal(berlin_day(new Date("2027-06-11T22:00:00Z")), "2027-06-12");
});

test("a listed end is inclusive and its passing proves neither closure nor renewal", () => {
  const short_term = { ...current, end: "2026-12-31" };
  assert.equal(decide(short_term, "2026-12-31").status, "listed");
  assert.equal(decide(short_term, "2027-01-01").status, "check");
  assert.equal(decide(short_term, "2027-01-01").href, directory);
});

test("missing verification, conflicting layers and broken dates fail closed to the directory", () => {
  for (const override of [
    { start: "2034-01-01" }, { start: "2026-12-13" }, { end: "2026-02-30" },
    { end: null }, { end: "2026-12-01" }, { layer: "former" }, { layer: "unexpected" },
  ]) {
    const decision = decide({ ...current, ...override }, checked);
    assert.equal(decision.status, "check");
    assert.equal(decision.href, directory);
  }
  for (const anchors of [new Map(), new Map([[current.id, "https://example.invalid"]])]) {
    assert.equal(decide(current, checked, anchors).href, directory);
  }
});
