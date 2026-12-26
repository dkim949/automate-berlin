"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {parse_cover, plan, read_csv, checked_year} = require("./coverage.js");
const {ics_pairs} = require("./check-official.js");
const demo = require("./demo.js");

const april = day => "2027-04-" + String(day).padStart(2, "0");
const window_row = ([first, last = first], index) => ({
  start: april(first), end: april(last), name: "Test " + index,
});
const filter_dates = (result, state) => result.days.filter(d => d.state === state).map(d => d.date);

// Hand-read results from the all-day event overlays in evidence.md.
const scenarios = [
  ["isolated day", [[9]], "", "", [9], []],
  ["split shifts", [[12, 16]], "12.04.2027 – 13.04.2027", "15.04.2027 – 16.04.2027", [14], []],
  ["overlap closes the week", [[12, 16]], "12.04.2027..14.04.2027", "14.04.2027..16.04.2027", [], [14]],
  ["weekend cover does not cover Monday", [[16, 19]], april(16), "17.04.2027 – 18.04.2027", [19], []],
  ["repeated and overlapping windows", [[23], [12, 14], [14, 16]],
    "12.04.2027..13.04.2027,13.04.2027", "14.04.2027..15.04.2027", [16, 23], []],
];

for (const [name, windows, a, b, open, both] of scenarios) {
  test("calendar comparison / " + name, () => {
    const result = plan(windows.map(window_row), parse_cover(a), parse_cover(b));
    assert.deepEqual(filter_dates(result, "open"), open.map(april));
    assert.deepEqual(filter_dates(result, "both"), both.map(april));
  });
}

test("offline example has exactly three gaps and one overlap", () => {
  const result = plan(demo.windows, parse_cover(demo.a), parse_cover(demo.b));
  assert.equal(result.days.length, 11);
  assert.equal(result.weekends, 1);
  assert.deepEqual(filter_dates(result, "open"), [15, 21, 30].map(april));
  assert.deepEqual(filter_dates(result, "both"), [april(14)]);
});

test("weekend-only window is not a weekday", () => {
  const result = plan([[17, 18], [18]].map(window_row), new Set(), new Set());
  assert.equal(result.weekends, 2);
  assert.deepEqual(result.days, []);
});

test("preserves both labels without duplicating a weekday", () => {
  const result = plan([[21], [21]].map(window_row), new Set(), new Set());
  assert.deepEqual(result.days, [{date: april(21), state: "open", names: ["Test 0", "Test 1"]}]);
});

test("multiple input separators, both endpoints and duplicates", () => {
  assert.deepEqual([...parse_cover("12.04.2027-13.04.2027,\n2027-04-14; 14.04.2027\n15.04.2027")],
    [12, 13, 14, 15].map(april));
});

test("ignored count is unique per person and includes weekends", () => {
  const result = plan([[16, 19]].map(window_row), parse_cover("15.04.2027 – 18.04.2027,17.04.2027"), new Set());
  assert.equal(result.ignored_a, 3);
  assert.equal(result.ignored_b, 0);
  assert.deepEqual(filter_dates(result, "open"), [april(19)]);
});

test("year change includes a weekday public holiday within the range", () => {
  const rows = [{start: "2026-12-31", end: "2027-01-03", name: "Test"}];
  assert.deepEqual(filter_dates(plan(rows, parse_cover("2026-12-31"), new Set()), "open"), ["2027-01-01"]);
});

test("DST weekends do not shift dates", () => {
  for (const [start, end] of [["2026-10-23", "2026-10-26"], ["2027-03-26", "2027-03-29"]]) {
    const result = plan([{start, end, name: "Test"}], new Set(), new Set());
    assert.deepEqual(filter_dates(result, "open"), [start, end]);
  }
});

test("rejects partial, reversed, impossible, timed and out-of-scope dates", () => {
  for (const text of ["2027-02-29", "31.04.2027", "2027-04-01T10:00", "12.04.2027 – ",
    "14.04.2027..12.04.2027", "31.07.2026", "01.09.2027", "01.01.2027,xx"]) {
    assert.throws(() => parse_cover(text), /Eintrag/);
  }
  assert.throws(() => plan([], new Set(), new Set()), /Keine/);
});

const header = "id;bundesland;bundesland_code;ferienart;name;datum_von;datum_bis;schuljahr;ganztaegig;quelle;quelle_url;;;";
const row = "BE-TEST;Berlin;BE;test;Frei;21.04.2027;21.04.2027;2026/2027;true;Test;;;;";

test("CSV skips semicolon padding, blank rows and BOM, retains single day", () => {
  assert.deepEqual(read_csv("\uFEFF" + header + "\r\n;;;\r\n" + row + "\r\n\n"), [
    {start: april(21), end: april(21), year: "2026/2027", name: "Frei"},
  ]);
});

test("unexpected schema, dates, state or all-day flag block import", () => {
  assert.throws(() => read_csv("bad\n" + row));
  for (const bad of [row.replace(";BE;", ";BB;"), row.replace("true", "false"),
    row.replace("21.", "22."), row.replace("21.", "31."), row.replace("21.04.2027", "")]) {
    assert.throws(() => read_csv(header + "\n" + bad));
  }
});

test("missing, shifted and wrong-year windows cannot pass the reviewed fingerprint", async () => {
  const rows = read_csv(header + "\n" + row);
  for (const data of [[], rows, Array(7).fill(rows[0]), [{...rows[0], year: "2027/2028"}]]) {
    await assert.rejects(checked_year(data), /weichen/);
  }
});

test("ICS end is exclusive and all-day only", () => {
  const ics = "BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:20270421\r\nDTEND;VALUE=DATE:20270422\r\nEND:VEVENT\r\n";
  assert.deepEqual(ics_pairs(ics), ["2027-04-21/2027-04-21"]);
  assert.throws(() => ics_pairs(ics.replace("20270422", "20270421")));
  assert.throws(() => ics_pairs(ics.replace(";VALUE=DATE:20270421", ":20270421T000000Z")));
});
