"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { berlin_day, check_offer, shortlist } = require("./check.js");

const day = "2026-12-12";
const open = {
  activity: "berlin", price: "zero", fees: "none", scope: "everyone",
  source: "confirmed", checked_day: day
};

const cases = [
  ["explicitly free admission for everyone", {}, "zero"],
  ["conditions checked per person", { scope: "person", coverage: "each" }, "zero"],
  ["household terms explicitly cover everyone", { scope: "household", coverage: "whole" }, "zero"],
  ["one person's proof is insufficient", { scope: "person" }, "unknown"],
  ["no assumed household coverage", { scope: "household" }, "unknown"],
  ["person confirmation cannot cover household", { scope: "household", coverage: "each" }, "unknown"],
  ["household confirmation cannot cover person", { scope: "person", coverage: "whole" }, "unknown"],
  ["party exceeds household coverage", { scope: "household", coverage: "partial" }, "partial"],
  ["only children get in free", { scope: "children" }, "partial"],
  ["partial coverage contradicts universal price", { coverage: "partial" }, "partial"],
  ["discount with no zero final price", { price: "discount" }, "discount"],
  ["someone pays", { price: "paid" }, "paid"],
  ["booking fee despite free tickets", { fees: "order" }, "paid"],
  ["individual mandatory fee", { fees: "person" }, "paid"],
  ["outside Berlin", { activity: "outside" }, "excluded"],
  ["free service unrelated to admission", { activity: "other" }, "excluded"],
  ["directory alone", { source: "directory" }, "unknown"],
  ["provider contradicts listing", { source: "conflict" }, "unknown"],
  ["invalid for visit", { source: "expired" }, "unknown"],
  ["yesterday's confirmation", { checked_day: "2026-12-11" }, "unknown"],
  ["future confirmation", { checked_day: "2026-12-13" }, "unknown"]
];
for (const [name, change, expected] of cases) {
  test(name, () => {
    const result = check_offer({ ...open, ...change }, day);
    assert.equal(result.state, expected);
    assert.ok(result.action.length > 0);
  });
}

test("missing and unfamiliar inputs never yield zero", () => {
  for (const key of Object.keys(open)) {
    for (const value of ["", null, undefined, "unrecognized"]) {
      assert.notEqual(check_offer({ ...open, [key]: value }, day).state, "zero", key);
    }
  }
  assert.equal(check_offer({}, day).state, "unknown");
  assert.notEqual(check_offer({ ...open, checked_day: undefined }, undefined).state, "zero");
});

test("only explicit combinations enter the shortlist", () => {
  let total = 0;
  let admitted = 0;
  for (const activity of ["berlin", "outside", "other", ""])
  for (const price of ["zero", "discount", "paid", ""])
  for (const fees of ["none", "order", "person", ""])
  for (const source of ["confirmed", "conflict", "expired", ""])
  for (const scope of ["everyone", "person", "household", "children", ""])
  for (const coverage of ["", "partial", "each", "whole"]) {
    const offer = { ...open, activity, price, fees, source, scope, coverage };
    const accepted = shortlist({ A: offer }, day).length;
    total++;
    admitted += accepted;
    if (accepted) {
      assert.deepEqual({ activity, price, fees, source }, {
        activity: "berlin", price: "zero", fees: "none", source: "confirmed"
      });
      assert.ok(["everyone/", "person/each", "household/whole"].includes(scope + "/" + coverage));
    }
  }
  assert.equal(total, 5120);
  assert.equal(admitted, 3);
});

test("ignore demo, preserve slot order, expire on the next Berlin date", () => {
  const offers = { C: open, demo: open, B: { ...open, fees: "order" }, A: open };
  assert.deepEqual(shortlist(offers, day), ["A", "C"]);
  assert.deepEqual(shortlist(offers, "2026-12-13"), []);
});

test("Berlin date rolls over at local midnight in summer and winter", () => {
  assert.equal(berlin_day(new Date("2026-12-11T22:59:59Z")), "2026-12-11");
  assert.equal(berlin_day(new Date("2026-12-11T23:00:00Z")), day);
  assert.equal(berlin_day(new Date("2026-06-11T21:59:59Z")), "2026-06-11");
  assert.equal(berlin_day(new Date("2026-06-11T22:00:00Z")), "2026-06-12");
});

test("a conflicting or expired source cannot confirm a fee", () => {
  for (const source of ["conflict", "expired"]) {
    assert.equal(check_offer({ activity: "berlin", price: "paid", fees: "order", source }, "2026-12-12").state, "unknown");
  }
});
