"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const rows = require("./kep-data.js");
const {categories, index_plan, question, search_plan, summary} = require("./plan.js");
const {extract} = require("./build-data.cjs");
const groups = index_plan(rows);
const entries = [...groups.values()];
const kissingen = groups.get("04093");

test("August 2020 snapshot preserves string IDs, coverage and distinct plan labels", () => {
  assert.equal(rows.length, 1051);
  assert.equal(groups.size, 877);
  assert.equal(entries.filter(g => g.parts.length > 1).length, 145);
  assert.equal(entries.filter(g => g.category_count > 1).length, 116);
  assert.equal(entries.filter(g => g.names.length > 1).length, 7);
  assert.equal(groups.has("01E01"), false);
  assert.ok(rows.every(row => row.length === 4 && /^\d{5}$/.test(row[0])));
  assert.deepEqual(new Set(rows.map(r => r[3])), new Set(Object.keys(categories)));
});

test("appendix pp. 22–23 examples reproduce the plan, regardless of source order", () => {
  const shuffled = index_plan([...rows].reverse());
  for (const [id, expected] of [["04093", "a1 b3 c1"], ["04083", "a3 b5 c3"], ["04096", "a2 b2"]]) {
    const group = shuffled.get(id);
    assert.deepEqual(group, groups.get(id));
    assert.equal(group.parts.map(row => row.part + row.code).join(" "), expected);
  }
  assert.equal(categories["1"], "dauerhaft gesicherte Kleingärten");
  assert.equal(categories["3"], "Kleingärten mit langfristiger Nutzungsperspektive");
  assert.match(summary(kissingen), /2 verschiedenen Kategorien/);
  assert.match(summary(groups.get("04096")), /derselben Kategorie/);
});

test("search retains same-name alternatives and matches German letters, district and exact KEP suffix", () => {
  const ids = query => search_plan(entries, query).map(g => g.id);
  assert.deepEqual(ids("  KISSINGEN  "), ["03078", "04093"]);
  assert.deepEqual(ids("Pankow kissingen"), ["03078"]);
  assert.deepEqual(ids("kuhler Grund"), ["03026", "08044", "12040"]);
  assert.deepEqual(ids("04093"), ["04093"]);
  assert.deepEqual(ids("04093B"), ["04093"]);
  assert.deepEqual(ids("04093 d"), []);
  assert.deepEqual(ids("04057b"), []);
  assert.deepEqual(ids("Parzelle 43"), []);
  assert.deepEqual(ids("<script>"), []);
  assert.ok(ids("Strasse").includes("07043"));
});

test("a single record, null, dash and unnumbered categories cannot create a split", () => {
  for (const id of ["03078", "11040", "02201", "04055"]) {
    assert.match(summary(groups.get(id)), /kein|nicht möglich/i);
    assert.doesNotMatch(question(groups.get(id)), /Teilfläche/);
  }
  assert.equal(groups.get("11040").parts[0].part, null);
  assert.equal(groups.get("03078").parts[0].part, "-");
  assert.equal(groups.get("04055").parts[0].part, "a");
  assert.equal(categories[groups.get("04223").parts[0].code], "Bahnflächen");
  assert.throws(() => question(groups.get("03078"), "-"));
});

test("keep different names under one ID and never fill missing letters", () => {
  const group = groups.get("04057");
  assert.deepEqual(group.names, ["Schleusenland I", "Schleusenland II"]);
  assert.match(question(group), /a oder c/);
  assert.match(question(group, "c"), /„Schleusenland II“/);
  assert.throws(() => question(group, "b"));
  assert.match(question(groups.get("09110")), /a, b, c, d oder e/);
});

test("a question asks for dated evidence, never promises rights or availability", () => {
  assert.match(question(kissingen), /a, b oder c/);
  assert.match(question(kissingen, "b"), /zur Teilfläche b/);
  assert.throws(() => question(kissingen, "x"));
  for (const group of entries) {
    const text = question(group);
    assert.ok(text.includes(group.id));
    assert.match(text, /KEP 2030 vom August 2020/);
    assert.match(text, /datierten Plan zeigen\?$/);
    assert.doesNotMatch(text, /garantiert|gesichert|verfügbar|Pachtdauer|Kategorie/);
  }
});

test("malformed rows and duplicates cannot silently replace a part or category", () => {
  const valid = ["04093", "Kissingen", "a", "1"];
  for (const bad of [[4093, "Kissingen", "a", "1"], ["04093", "", "a", "1"],
    ["04093", "Kissingen", "x", "1"], ["04093", "Kissingen", "a", "6"],
    ["04093", "Kissingen", "a", "toString"], ["04093", "Kissingen", "a", null]]) {
    assert.throws(() => index_plan([bad]), /KEP-Eintrag/);
  }
  for (const part of ["a", "-", null]) {
    assert.throws(() => index_plan([valid, ["04093", "Other", part, "3"]]), /eindeutig/);
  }
});

test("import rejects a partial page, unknown WFS wording and changes to coverage", () => {
  assert.throws(() => extract({numberMatched: 1065, numberReturned: 1, features: [{}]}), /Incomplete/);
  const replacement = {properties: {nr_kep: "01E01", entwicklung: "1 E Ersatzflächen"}};
  const source = {numberMatched: 1065, numberReturned: 1065, features: Array(1065).fill(replacement)};
  assert.throws(() => extract(source), /coverage/);
  source.features[0] = {properties: {nr_kep: "04093", name_der_k: "Kissingen", teil: "a", entwicklung: "1 changed"}};
  assert.throws(() => extract(source), /KEP-Eintrag/);
});
