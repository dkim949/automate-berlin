"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { venues } = require("./venues.js");
const { berlin_day, coverage, calendar, reference, evaluate } = require("./compare.js");

const venue = id => venues.find(item => item.id === id);
const plan = { date: "2026-12-14", start: "14:00", end: "17:00" };
const today = "2026-12-12";

// Hypothetical user inputs only. No manual evidence is bundled with the app.
function example(date, changes = {}) {
  return {
    date, reviewed: date, hours: [["13:00", "18:00"]], source: "notice",
    entry: "yes", route: "yes", confirmed: true, ...changes
  };
}

test("eight distinct WFS leads, no pre-qualified rooms", () => {
  assert.deepEqual(venues.map(v => v.id).sort((a, b) => a - b), [1, 2, 3, 7, 9, 10, 17, 18]);
  for (const room of venues) {
    const result = evaluate(room, plan, today);
    assert.equal(result.route, "unknown");
    assert.equal(result.match, false);
  }
  assert.equal(venue(10).entry, "limited");
  assert.equal(venue(1).entry, "no");
});

const intervals = [
  ["13:00", "18:00", "full"], ["13:01", "17:59", "full"],
  ["13:00", "13:01", "full"], ["17:59", "18:00", "full"],
  ["12:59", "18:00", "partial"], ["13:00", "18:01", "partial"],
  ["12:00", "19:00", "partial"], ["12:00", "13:00", "none"],
  ["18:00", "19:00", "none"], ["09:00", "10:00", "none"],
  ["18:01", "19:00", "none"], ["15:00", "15:00", "unknown"],
  ["17:00", "14:00", "unknown"], ["23:00", "01:00", "unknown"],
  ["", "17:00", "unknown"], ["14:00", "24:00", "unknown"],
  ["14:60", "16:00", "unknown"], ["9:30", "17:00", "unknown"]
];
for (const [start, end, expected] of intervals) {
  test(`13:00–18:00 vs ${start}–${end} gives ${expected}`, () => {
    const visit = { ...plan, start, end };
    const manual = evaluate(venue(7), visit, today, example(plan.date, { reviewed: today }));
    assert.equal(manual.fit, expected);
    assert.equal(manual.match, expected === "full");
    assert.equal(evaluate(venue(7), visit, today).match, false);
  });
}

test("one-minute gap prevents a full stay, touching periods cover it", () => {
  const split = [["13:00", "15:00"], ["15:01", "18:00"]];
  const compare = hours => evaluate(venue(7), plan, today, example(plan.date, { reviewed: today, hours }));
  assert.equal(compare(split).match, false);
  assert.equal(coverage(split, "15:00", "15:01"), "none");
  assert.equal(coverage(split, "15:01", "18:00"), "full");
  assert.equal(compare([["13:00", "15:00"], ["15:00", "18:00"]]).match, true);
  assert.equal(compare([["13:00", "18:00"], ["19:00", "17:00"]]).match, false);
  assert.equal(compare([]).match, false);
});

test("separate rooms cannot supply opposite halves of a visit", () => {
  for (const [id, hours] of [[7, [["14:00", "15:00"]]], [17, [["15:00", "17:00"]]]]) {
    assert.equal(evaluate(venue(id), plan, today, example(plan.date, { reviewed: today, hours })).match, false);
  }
});

test("date-specific checks expire at midnight on day eight and fail closed for bad dates", () => {
  function eligible(date, reviewed = today, now = today) {
    return evaluate(venue(7), { ...plan, date }, now, example(date, { reviewed })).match;
  }
  assert.equal(eligible("2026-12-18"), true);
  assert.equal(eligible("2026-12-19"), false);
  assert.equal(eligible("2026-12-19", today, "2026-12-19"), false);
  assert.equal(eligible("2026-12-14", "2026-12-13"), false);
  assert.equal(eligible("2026-12-14", today, "2026-12-15"), false);
  assert.equal(eligible("2026-02-29", "2026-02-29", "2026-02-29"), false);
  assert.equal(eligible(plan.date, ""), false);
  assert.equal(evaluate(venue(7), plan, today, example(today)).match, false);
});

test("entry and indoor route each require explicit evidence", () => {
  for (const field of ["entry", "route"]) {
    for (const value of ["unknown", "limited", "no", undefined]) {
      const check = example(plan.date, { reviewed: today, [field]: value });
      assert.equal(evaluate(venue(7), plan, today, check).match, false);
    }
  }
  for (const id of [1, 10]) {
    assert.equal(evaluate(venue(id), plan, today, example(plan.date, { reviewed: today })).match, false);
  }
});

test("manual checks require a source and date-specific cooling and special hours review", () => {
  for (const changes of [{ source: "" }, { source: "other" }, { confirmed: false }, { confirmed: "yes" }]) {
    const check = example(plan.date, { reviewed: today, ...changes });
    assert.equal(evaluate(venue(7), plan, today, check).match, false);
  }
});

test("summer school holidays shorten Wassertor even at the edges", () => {
  for (const date of ["2026-07-09", "2026-08-21", "2027-07-01", "2027-08-13"]) {
    const room = venue(7);
    assert.equal(reference(room, date).hours[0][1], "16:00");
    assert.equal(evaluate(room, { ...plan, date, end: "16:00" }, date, example(date)).match, true);
    assert.equal(evaluate(room, { ...plan, date, end: "16:01" }, date, example(date)).match, false);
  }
  assert.equal(calendar("2026-08-22"), "summer");
  assert.equal(calendar("2027-08-14"), "summer");
  assert.deepEqual(reference(venue(7), "2026-08-24").hours, [["13:00", "18:00"]]);
  assert.deepEqual(reference(venue(7), "2027-06-30").hours, [["10:00", "18:00"]]);
});

test("holiday rules precede weekdays and explicit exceptions take priority", () => {
  assert.equal(reference(venue(17), "2027-05-01").note, "Closure listed");
  assert.equal(reference(venue(18), "2027-05-01").note, "Holiday hours unknown");
  assert.equal(reference(venue(7), "2026-04-03").note, "Holiday hours unknown");
  assert.deepEqual(reference(venue(9), "2026-12-25").hours, [["10:00", "19:00"]]);
  assert.equal(reference(venue(9), "2027-03-08").blocked, true);
  assert.equal(reference(venue(9), "2026-12-31").blocked, true);
  assert.deepEqual(reference(venue(2), "2026-05-01").hours, [["10:00", "20:00"]]);
  assert.equal(evaluate(venue(2), plan, today).fit, "unknown");
  assert.equal(reference(venue(1), plan.date).conflict, true);
});

test("special closures override even a hypothetical positive check", () => {
  for (const [id, date] of [[7, "2026-12-28"], [7, "2027-01-03"], [17, "2027-01-02"],
    [17, "2026-11-27"], [18, "2026-10-28"], [18, "2027-12-29"], [9, "2026-12-24"]]) {
    const result = evaluate(venue(id), { ...plan, date }, date, example(date));
    assert.equal(result.match, false);
    assert.equal(result.ref.blocked, true);
  }
});

test("summer-only evidence and unknown years do not inherit regular hours", () => {
  assert.deepEqual(reference(venue(3), "2026-06-01").hours, [["14:00", "18:00"]]);
  assert.deepEqual(reference(venue(3), "2026-06-05").hours, []);
  assert.deepEqual(reference(venue(3), "2027-06-01").hours, []);
  assert.equal(calendar("2028-07-03"), "unknown");
  for (const room of venues) assert.deepEqual(reference(room, "2028-07-03").hours, []);
});

test("different library hours on Wednesday", () => {
  const wed = { ...plan, date: "2026-12-16" };
  assert.equal(evaluate(venue(17), wed, today).fit, "full");
  assert.equal(evaluate(venue(18), wed, today).fit, "none");
});

test("Berlin calendar day uses winter and summer offsets independently of host", () => {
  assert.equal(berlin_day(new Date("2026-12-11T23:10Z")), "2026-12-12");
  assert.equal(berlin_day(new Date("2026-07-08T22:10Z")), "2026-07-09");
});
