"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const examples = require("../examples.js");
const { select, parse_cents, plan, difference, money } = require("../compare.js");

test("version 28 extract keeps three distinct records per theme and original awards in cents", () => {
  const expected = {
    play: [[1, 2025, 156000], [26, 2024, 180000], [35, 2024, 184437]],
    nature: [[2, 2025, 18240], [34, 2024, 9980], [36, 2024, 110043]],
    sport: [[5, 2025, 195200], [31, 2024, 200000], [33, 2024, 200000]],
    events: [[14, 2025, 200000], [8, 2025, 190400], [39, 2024, 193700]],
  };
  assert.equal(examples.length, 12);
  assert.equal(new Set(examples.map(row => row.record)).size, 12);
  for (const [theme, records] of Object.entries(expected)) {
    assert.deepEqual(select(examples, theme).map(row => [row.record, row.year, row.award_cents]), records);
  }
  for (const row of examples) {
    assert.ok(row.original && row.title && row.purpose && row.areas.length);
    assert.deepEqual(Object.keys(row).sort(),
      ["areas", "award_cents", "icon", "original", "purpose", "record", "theme", "title", "year"]);
  }
});

test("a multi-area grant matches each area once, in full", () => {
  const math = select(examples, "play", "Reinickendorf West", "2024")[0];
  assert.equal(math.record, 26);
  assert.deepEqual(math.areas, ["Reinickendorf West", "Reinickendorf Ost", "Märkisches Viertel"]);
  for (const area of math.areas) {
    const matches = select(examples, "play", area, "2024").filter(row => row.record === 26);
    assert.equal(matches.length, 1);
    assert.equal(matches[0].award_cents, 180000);
  }
});

test("exact areas, unknown themes and incompatible filters never fall back to unrelated awards", () => {
  assert.deepEqual(select(examples, "play", "Tegel"), []);
  assert.deepEqual(select(examples, "events", "Tegelort"), []);
  assert.deepEqual(select(examples, "play", "Tegel Süd", "2024"), []);
  assert.deepEqual(select(examples, "play", "", "2026"), []);
  assert.deepEqual(select(examples, "unknown"), []);
});

test("the same source title in two years is not one project or a combined award", () => {
  const rows = select(examples, "nature").filter(row => row.original === "Naturschutz-im-Kiez");
  assert.deepEqual(rows.map(row => [row.areas[0], row.year, row.award_cents]),
    [["Waidmannslust", 2025, 18240], ["Reinickendorf Ost", 2024, 110043]]);
});

test("German currency amounts preserve cents and use unambiguous grouping", () => {
  assert.equal(money(156000), "1.560,00\u00a0€");
  assert.equal(money(9980), "99,80\u00a0€");
  assert.equal(parse_cents(" 1.560,00 "), 156000);
  assert.equal(parse_cents("1560"), 156000);
  assert.equal(parse_cents("0,01"), 1);
  assert.equal(parse_cents("99,8"), 9980);
  assert.equal(parse_cents("99.999.999,99"), 9999999999);
});

test("invalid inputs do not silently become zero or a partial number", () => {
  for (const text of ["", " ", "0", "0,00", "-1", "+50", "1.5", "1.2.3", "12,345", "1,560.00",
    "1.000,00 €", "1e3", "Infinity", "=42", "100000000", "<script>"]) {
    assert.equal(parse_cents(text), null, text);
  }
});

test("no total or grant is inferred and over-budget requests suppress comparison", () => {
  assert.deepEqual(plan("", ""), {});
  assert.deepEqual(plan("20", ""), {});
  assert.deepEqual(plan("", "100"), { requested: 10000 });
  assert.deepEqual(plan("1.000", "1000,01"), { error: "excess", field: "request" });
  assert.equal(plan("bad", "15").field, "total");
  assert.equal(plan("10", "-5").field, "request");
  assert.equal(plan("bad", "15").requested, undefined);
});

test("the remaining cost uses only the group's own figures", () => {
  assert.deepEqual(plan("0,30", "0,10"), { requested: 10, remaining: 20 });
  assert.deepEqual(plan("1.560", "1560,00"), { requested: 156000, remaining: 0 });
  assert.deepEqual(plan("2.750", "2.300"), { requested: 230000, remaining: 45000 });
});

test("the comparison is signed from the perspective of the group's request", () => {
  assert.equal(difference(156000, 156000), "Euer Wunsch entspricht diesem Betrag.");
  assert.equal(difference(156001, 156000), "Euer Wunsch liegt 0,01\u00a0€ darüber.");
  assert.equal(difference(150000, 184437), "Euer Wunsch liegt 344,37\u00a0€ darunter.");
});
