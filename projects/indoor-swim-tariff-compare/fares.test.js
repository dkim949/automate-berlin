"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {compare} = require("./fares.js");

// Invented amounts, independent of both BBB and the UI example.
function manual_visit() {
  return {
    day: "2026-12-12", duration: "90", mode: "manual",
    rates: {
      from: "2026-12-10", through: "2026-12-16",
      sse: {status: "matches", prices: ["5,12", "7.4", "10.11"]},
      mitte: {status: "matches", prices: ["4", "7,50", "9.51"]},
    },
  };
}

function blocked(visit, message) {
  const result = compare(visit);
  assert.deepEqual(Object.keys(result), ["error"]);
  assert.match(result.error, message);
}

// Expected [total, extra to next ticket, increase from previous] in cents.
for (const [duration, limit, sse, mitte] of [
  ["89",   90, [512, 228, null], [400, 350, null]],
  ["90",   90, [512, 228, null], [400, 350, null]],
  ["91",  150, [740, 271, 228],  [750, 201, 350]],
  ["149", 150, [740, 271, 228],  [750, 201, 350]],
  ["150", 150, [740, 271, 228],  [750, 201, 350]],
  ["151", null, [1011, null, 271], [951, null, 201]],
]) {
  for (const [pool, [price, extra, increase]] of [["sse", sse], ["mitte", mitte]]) {
    test(pool + " at " + duration + " minutes", () => {
      const result = compare({...manual_visit(), duration});
      assert.equal(result.example, false);
      assert.equal(result.limit, limit);
      assert.deepEqual(result[pool], {price, extra, increase});
      assert.equal(result.difference, Math.abs(sse[0] - mitte[0]));
    });
  }
}

test("a tie has no saving and a zero step is still a timed ticket", () => {
  const visit = manual_visit();
  visit.rates.mitte.prices = ["5.12", "5.12", "8"];
  const result = compare(visit);
  assert.equal(result.difference, 0);
  assert.equal(result.mitte.extra, 0);
  assert.equal(result.limit, 90);
});

test("whole minute limits and rejection of malformed durations", () => {
  const visit = manual_visit();
  for (const duration of ["", " ", "0", "-1", "1.5", "90.1", "90min", "1e2", "361", "0100", null, 90]) {
    blocked({...visit, duration}, /minutes/);
  }
  assert.equal(compare({...visit, duration: "1"}).limit, 90);
  assert.equal(compare({...visit, duration: "360"}).limit, null);
});

test("model start, leap day and valid calendar dates only", () => {
  const visit = {mode: "example", duration: "120"};
  for (const day of ["", "2026-02-29", "2026-4-1", "2026-04-31", "2026-00-15", null]) {
    blocked({...visit, day}, /valid visit date/);
  }
  blocked({...visit, day: "2025-05-04"}, /5 May/);
  for (const day of ["2025-05-05", "2028-02-29"]) {
    assert.equal(compare({...visit, day}).limit, 150);
  }
});

test("effective dates include both ends, reject expired, future and missing evidence", () => {
  const visit = manual_visit();
  for (const day of ["2026-12-10", "2026-12-16"]) {
    assert.equal(compare({...visit, day}).limit, 90);
  }
  for (const day of ["2026-12-09", "2026-12-17"]) {
    blocked({...visit, day}, /outside/);
  }
  for (const from of ["", "2026-02-29", "2026-12-17"]) {
    blocked({...visit, rates: {...visit.rates, from}}, /dates/);
  }
  blocked({...visit, rates: {...visit.rates, through: ""}}, /dates/);
});

test("all posted full closures override even matching inputs, without inferring other years", () => {
  const visit = manual_visit();
  visit.rates.through = "2027-12-25";
  for (const day of ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01"]) {
    for (const mode of ["example", "manual"]) blocked({...visit, day, mode}, /Mitte.*closure/);
  }
  for (const day of ["2026-12-23", "2026-12-27", "2027-01-02", "2027-12-25"]) {
    assert.equal(compare({...visit, day}).limit, 90);
  }
});

for (const id of ["sse", "mitte"]) {
  test(id + " unknown, closed, restricted or incompatible prevents comparison", () => {
    const visit = manual_visit();
    for (const status of ["", undefined, "unknown", "closed", "other", "concession"]) {
      visit.rates[id].status = status;
      blocked(visit, id === "sse" ? /SSE/ : /Mitte/);
    }
    visit.rates[id] = null;
    blocked(visit, /Check public/);
  });

  test(id + " incomplete, malformed or decreasing rates suppress both results", () => {
    const visit = manual_visit();
    for (const value of ["", "-1", "0", "0,00", "1e2", "5.101", "€2", "1,2.0", "1000", undefined, NaN]) {
      visit.rates[id].prices = ["1", "2", value];
      blocked(visit, /positive prices/);
    }
    for (const prices of [[], null, ["3", "7"], ["3", "7", "8", "9"], ["8", "7", "9"], ["3", "7", "6"]]) {
      visit.rates[id].prices = prices;
      blocked(visit, /three prices|order/);
    }
  });
}

test("example mode is labelled and never backfills manual values", () => {
  const visit = manual_visit();
  const result = compare({...visit, mode: "example", duration: "120"});
  assert.equal(result.example, true);
  assert.equal(result.difference, 200);
  assert.equal(result.sse.price, 800);
  assert.equal(result.mitte.price, 600);
  blocked({...visit, rates: undefined}, /dates/);
  blocked({...visit, mode: undefined}, /source/);
});
