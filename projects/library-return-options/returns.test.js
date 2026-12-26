"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { branches, compare, in_review_window } = require("./returns.js");

const checked = new Date("2026-12-12T12:00:00+01:00");
const ordinary = { schiller: "2", luisenbad: "1", hansa: "1", schaeffer: "0" };

// Hand-count the books from the other three owners for each single drop.
// Each expected row is independent of the comparator and its fee constant.
const owners = ["schiller", "luisenbad", "hansa", "schaeffer"];
const cases = [
  // Counts by owner, separate stops, one-stop costs in euros in the same order.
  [[1, 0, 0, 0], 1, [0, 1, 1, 1]],
  [[0, 3, 0, 0], 1, [3, 0, 3, 3]],
  [[0, 0, 4, 0], 1, [4, 4, 0, 4]],
  [[0, 0, 0, 2], 1, [2, 2, 2, 0]],
  [[2, 1, 1, 0], 3, [2, 3, 3, 4]],
  [[1, 1, 1, 1], 4, [3, 3, 3, 3]],
  [[0, 2, 3, 1], 3, [6, 4, 3, 5]],
  [[1, 0, 0, 4], 2, [4, 5, 5, 1]],
  [[5, 2, 3, 6], 4, [11, 14, 13, 10]],
  [[30, 0, 30, 0], 2, [30, 60, 30, 60]],
];

for (const [values, stops, fees] of cases) {
  test("ordinary books by owner " + values.join("/"), () => {
    assert.deepEqual(Object.keys(branches).sort(), [...owners].sort());
    const counts = Object.fromEntries(owners.map((owner, i) => [owner, String(values[i])]));
    const prices = Object.fromEntries(owners.map((owner, i) => [owner, fees[i] * 100]));
    for (const [index, destination] of owners.entries()) {
      assert.deepEqual(compare(counts, destination, true, checked), {
        status: "ok", total: values.reduce((a, b) => a + b), stops,
        split_cents: 0, transported: fees[index], cost_cents: fees[index] * 100, prices,
      });
    }
  });
}

test("empty basket does not suggest a free stop", () => {
  const empty = { schiller: "0", luisenbad: "0", hansa: "0", schaeffer: "0" };
  assert.deepEqual(compare(empty, "hansa", true, checked), { status: "empty" });
});

test("incomplete or unrecognized owner, or unknown destination, blocks the whole quote", () => {
  const { hansa, ...incomplete } = ordinary;
  for (const counts of [incomplete, null, { ...ordinary, unknown: "3" }, { ...incomplete, zlb: hansa }]) {
    assert.deepEqual(compare(counts, "hansa", true, checked), { status: "unknown" });
  }
  for (const destination of ["", "zlb", "__proto__", null]) {
    assert.deepEqual(compare(ordinary, destination, true, checked), { status: "unknown" });
  }
});

test("exceptions or unclear eligibility override even confirmed rates", () => {
  for (const ordinary_only of [false, null, "true", undefined]) {
    assert.deepEqual(compare(ordinary, "hansa", ordinary_only, checked, true), { status: "exception" });
  }
});

test("reject empty, negative, decimal and non-numeric fields, without partial pricing", () => {
  for (const hansa of ["", " ", "-1", "2.5", "2,5", "1e1", "+2", "3 books", null, NaN, 1]) {
    assert.deepEqual(compare({ ...ordinary, hansa }, "hansa", true, checked), { status: "invalid" });
  }
});

test("reject a combined basket over 60, including excessively large pasted values", () => {
  for (const hansa of ["58", "9".repeat(400)]) {
    assert.deepEqual(compare({ ...ordinary, hansa }, "schiller", true, checked), { status: "limit" });
  }
});

test("the window uses Berlin midnight, including the first day and excluding the review day", () => {
  assert.equal(in_review_window(new Date("2026-12-11T22:59:59Z")), false);
  assert.equal(in_review_window(new Date("2026-12-11T23:00:00Z")), true);
  assert.equal(in_review_window(new Date("2027-01-11T22:59:59Z")), true);
  assert.equal(in_review_window(new Date("2027-01-11T23:00:00Z")), false);
});

test("old, future-dated or invalid evidence never yields an automatic quote", () => {
  for (const date of [new Date(0), new Date("2027-02-01"), new Date(NaN)]) {
    assert.deepEqual(compare(ordinary, "hansa", true, date), { status: "stale" });
    assert.deepEqual(compare(ordinary, "hansa", true, date, "yes"), { status: "stale" });
    assert.equal(compare(ordinary, "hansa", true, date, true).cost_cents, 300);
    assert.deepEqual(compare(ordinary, "hansa", true, date), { status: "stale" });
  }
});
