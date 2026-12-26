"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { stations, make_week, parse_value, compare_station, compare_snapshot } = require("./comparison");
const snapshot = require("./snapshot");

const winter = make_week("2026-12-12", 15);
const station = stations[0];

function reading(day, value, overrides = {}) {
  return {
    id: "174", type: "Traffic", period: "1h", unit: "µg/m³", pollutant: "NO₂",
    timestamp: `2026-12-${day}T15:00+01:00`, value, ...overrides,
  };
}

test("15:00 snapshot preserves both columns, excludes the target and skips Wedding's blank", () => {
  const { results: [traffic, background] } = compare_snapshot(snapshot, 15);
  assert.deepEqual(traffic.values, [29, 29, 27, 26, 27, 36, 26]);
  assert.deepEqual(background.values, [14, null, 20, 27, 24, 23, 17]);
  assert.deepEqual([traffic.count, traffic.mean, traffic.difference], [6, 29, -3]);
  assert.deepEqual([background.count, background.mean, background.difference], [5, 21.6, -4.6]);
});

test("each of the 23 supported hours covers exactly seven dates at two sites", () => {
  let total = 0;
  let gaps = 0;
  for (let hour = 0; hour <= 22; hour++) {
    const { week, results } = compare_snapshot(snapshot, hour);
    assert.deepEqual(week.dates, winter.dates);
    assert.equal(week.offset, "+01:00");
    assert.equal(results.length, 2);
    for (const result of results) {
      assert.equal(result.values.length, 7);
      total += result.values.length;
      gaps += result.values.filter(value => value === null).length;
    }
  }
  assert.equal(total, 322);
  assert.equal(gaps, 1);
  assert.deepEqual(compare_snapshot(snapshot, 22).results.map(row => row.target), [15, 21]);
  assert.throws(() => compare_snapshot(snapshot, 23), /Invalid reading/);
});

test("zero counts, omitted intervals and explicit nulls stay missing, input order is immaterial", () => {
  const result = compare_station(station, winter, [
    reading("12", 0), reading("11", null), reading("09", 0), reading("07", 2.2),
  ]);
  assert.deepEqual(result.values, [null, 2.2, null, 0, null, null, 0]);
  assert.deepEqual([result.count, result.mean, result.difference], [2, 1.1, -1.1]);
});

test("no delta for a missing target, no earlier values or an empty series", () => {
  for (const rows of [[reading("11", 33)], [reading("12", 7)], []]) {
    const result = compare_station(station, winter, rows);
    assert.equal(result.difference, null);
    if (!result.count) assert.equal(result.mean, null);
  }
});

test("a second station or a different class never contributes, even for an empty row", () => {
  for (const change of [{ id: "010" }, { id: "117" }, { type: "Urban background" }, { type: "" }]) {
    assert.throws(() => compare_station(station, winter, [reading("11", null, change)]), /Station/);
  }
  assert.throws(() => compare_station({ ...station, type: "Urban background" }, winter, []), /mismatched/);
  const duplicate = { ...snapshot, stations: [snapshot.stations[0], snapshot.stations[0]] };
  assert.throws(() => compare_snapshot(duplicate, 15), /column/);
});

test("other pollutants, periods and units stop the comparison", () => {
  for (const change of [{ unit: "mg/m³" }, { unit: "ppb" }, { unit: "" }, { pollutant: "NO" },
    { period: "24h" }, { period: undefined }]) {
    assert.throws(() => compare_station(station, winter, [reading("11", 7, change)]), /hourly NO₂/);
  }
  assert.throws(() => compare_snapshot({ ...snapshot, unit: "mg/m³" }, 15), /hourly/);
});

test("wrong hour, missing or incorrect offset, equivalent UTC instant and out-of-week dates fail", () => {
  for (const timestamp of ["2026-12-12T14:00+01:00", "2026-12-12T15:30+01:00",
    "2026-12-12T15:00", "2026-12-12T15:00+02:00", "2026-12-12T14:00Z",
    "2026-12-05T15:00+01:00", "2026-12-13T15:00+01:00"]) {
    assert.throws(() => compare_station(station, winter, [reading("11", 10, { timestamp })]), /offset/);
  }
  assert.throws(() => compare_snapshot({ ...snapshot, offset: "+02:00" }, 15), /offset/);
  assert.throws(() => compare_station(station, winter, [reading("12", null), reading("12", 0)]), /once/);
});

test("Berlin spring gap and autumn fold stop on target or earlier date", () => {
  for (const day of ["2026-03-29", "2026-03-31"]) assert.throws(() => make_week(day, 2), /zero times/);
  for (const day of ["2026-10-25", "2026-10-30"]) assert.throws(() => make_week(day, 2), /twice/);
  for (const day of ["2026-03-31", "2026-10-27"]) assert.throws(() => make_week(day, 10), /offset changes/);
  assert.equal(make_week("2026-04-04", 10).offset, "+02:00");
  assert.equal(make_week("2026-10-31", 10).offset, "+01:00");
});

test("calendar dates work across new year, midnight and leap day", () => {
  assert.equal(make_week("2026-01-03", 0).dates[0], "2025-12-28");
  assert.equal(make_week("2024-03-01", 23).dates[5], "2024-02-29");
  for (const day of ["2026-02-29", "2026-04-31", "2026-13-01", "03-12-2026", ""]) {
    assert.throws(() => make_week(day, 15), /valid date/);
  }
  for (const hour of [NaN, -1, 24, 10.1, "15"]) assert.throws(() => make_week(snapshot.date, hour));
});

test("manual input allows decimals in either convention and never coerces junk to zero", () => {
  assert.deepEqual(["  ", "0", "0.1", " 12,7 ", "999.9"].map(parse_value), [null, 0, 0.1, 12.7, 999.9]);
  for (const bad of ["−3", "-1", "9 ppb", "1.25", "1e2", "0x12", "NaN", "1,000", "1000", "<img>"]) {
    assert.throws(() => parse_value(bad));
  }
  for (const bad of [false, undefined, "", NaN, Infinity, -1, 1000, 2.19]) {
    assert.throws(() => compare_station(station, winter, [reading("12", bad)]), /Invalid reading/);
  }
});

test("manual same-day readings cannot be from a future Berlin hour", () => {
  const {validate_manual_week, make_week} = require("./comparison.js");
  const now = new Date("2026-12-13T09:00:00Z");
  assert.doesNotThrow(() => validate_manual_week(make_week("2026-12-13", 10), "2026-12-13", now));
  assert.throws(() => validate_manual_week(make_week("2026-12-13", 21), "2026-12-13", now), /future/);
});
