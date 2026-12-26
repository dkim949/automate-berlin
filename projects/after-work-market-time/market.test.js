"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {clock, day_kind, evaluate_market, compare_markets} = require("./market.js");

const date = "2026-12-17";
const plan = {date, arrival: "17:20", duration: 30};
const market = {name: "A", date, opens: "12:00", closes: "18:00", status: "regular"};

// Synthetic intervals with hand-calculated expectations in minutes.
for (const [closes, arrival, duration, state, available, spare] of [
  ["18:00", "17:29", 30, "fits", 31, 1],
  ["18:00", "17:30", 30, "fits", 30, 0],
  ["18:00", "17:31", 30, "short", 29, -1],
  ["18:00", "17:59", 1, "fits", 1, 0],
  ["18:00", "17:59", 2, "short", 1, -1],
  ["18:00", "18:00", 1, "ended", 0, -1],
  ["18:00", "18:01", 20, "ended", 0, -20],
  ["13:05", "12:19", 45, "fits", 46, 1],
  ["13:05", "12:20", 45, "fits", 45, 0],
  ["13:05", "12:21", 45, "short", 44, -1],
  ["23:59", "23:00", 60, "short", 59, -1],
  ["12:01", "12:00", 1, "fits", 1, 0],
]) {
  test(`arrive ${arrival}, need ${duration} min, close ${closes} → ${state}`, () => {
    const result = evaluate_market({date, arrival, duration}, {...market, closes});
    assert.deepEqual([result.state, result.available, result.spare], [state, available, spare]);
  });
}

test("waiting cannot make a short session fit", () => {
  const early = {...plan, arrival: "11:00"};
  const exact = evaluate_market(early, {...market, closes: "12:30"});
  assert.deepEqual([exact.wait, exact.spare, clock(exact.latest)], [60, 0, "12:00"]);
  const short = evaluate_market(early, {...market, closes: "12:29"});
  assert.deepEqual([short.state, short.available, short.latest], ["short", 29, undefined]);
});

test("reject malformed inputs, reversed hours and overnight intervals", () => {
  for (const change of [{arrival: ""}, {arrival: "17:60"}, {arrival: "24:00"},
    {date: "2026-02-29"}, {date: ""}, {duration: 0}, {duration: 1.5}, {duration: 1441}]) {
    assert.equal(evaluate_market({...plan, ...change}, market).state, "invalid");
  }
  for (const change of [{opens: ""}, {closes: "12:00"}, {closes: "01:00"}, {closes: "18:60"}]) {
    assert.equal(evaluate_market(plan, {...market, ...change}).state, "invalid");
  }
});

test("unchecked, stale and cancelled entries have no computed time", () => {
  for (const change of [{status: "unknown"}, {status: ""}, {status: undefined},
    {status: "dated", date: "2026-12-16"}, {date: "2026-12-18"}, {status: "cancelled"}]) {
    const entry = {...market, ...change};
    const state = change.status === "cancelled" ? "cancelled" : "unknown";
    assert.deepEqual(evaluate_market(plan, entry), {market: entry, state});
  }
});

test("holidays, exceptional days and uncovered years need date-specific hours", () => {
  const cases = {
    holiday: ["2026-01-01", "2026-03-08", "2026-04-03", "2026-04-06", "2026-05-01",
      "2026-05-14", "2026-05-25", "2026-10-03", "2026-12-25", "2026-12-26",
      "2027-01-01", "2027-03-08", "2027-03-26", "2027-03-29", "2027-05-01",
      "2027-05-06", "2027-05-17", "2027-10-03", "2027-12-25", "2027-12-26"],
    special: ["2026-12-24", "2026-12-31", "2027-12-24", "2027-12-31"],
    uncovered: ["2025-06-05", "2028-07-06"],
  };
  for (const [kind, dates] of Object.entries(cases)) {
    for (const date of dates) {
      assert.equal(day_kind(date), kind, date);
      const visit = {...plan, date};
      const entry = {...market, date};
      assert.equal(evaluate_market(visit, entry).state, "unknown", date);
      assert.equal(evaluate_market(visit, {...entry, status: "dated"}).state, "fits", date);
      assert.equal(evaluate_market(visit, {...entry, status: "cancelled"}).state, "cancelled", date);
    }
  }
});

test("rank by spare time, preserve ties and offer only fitting alternatives", () => {
  const entries = [
    {...market, name: "unverified", status: "unknown", closes: "19:00"},
    {...market, name: "too late", closes: "17:49"},
    market,
    {...market, name: "B"},
    {...market, name: "C", closes: "18:20"},
  ];
  const fits = arrival => compare_markets({...plan, arrival}, entries)
    .filter(result => result.state === "fits").map(result => result.market.name);
  assert.deepEqual(fits("17:20"), ["C", "A", "B"]);
  assert.deepEqual(fits("17:31"), ["C"]);
  assert.deepEqual(fits("17:51"), []);
});
