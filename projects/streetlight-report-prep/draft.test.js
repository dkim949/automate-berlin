"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { prepare, sample } = require("./draft.js");

// Public street and number. The landmark, fault and confirmation are fictional.
const example = {
  street: "Rudower Straße",
  district: "Buckow",
  detail: "am fiktiven Beispielplatz",
  source: "pole",
  number: "148",
  fault: "dark",
  confirmed: true,
};

test("the public extract has six distinct short numbers and IDs", () => {
  assert.deepEqual(sample.map(row => row.kurznummer), [148, 149, 150, 151, 152, 153]);
  assert.equal(new Set(sample.map(row => row.leuchtstelle)).size, 6);
  for (const row of sample) {
    const draft = prepare({ ...example, number: String(row.kurznummer) });
    assert.equal(draft.check.state, "candidate");
    assert.equal(draft.check.record, row);
    assert.deepEqual(draft.pending, []);
  }
});

test("even a single match requires visual confirmation", () => {
  const draft = prepare({ ...example, confirmed: false });
  assert.equal(draft.check.record.leuchtstelle, "03809-2110148-00");
  assert.equal(draft.number, "");
  assert.deepEqual(draft.pending, ["Bestätigung"]);
});

test("compare digits numerically but retain the observed leading zero", () => {
  const draft = prepare({
    ...example, street: "  RUDOWER   STRASSE ", district: "buckow", number: " 0148 ",
  });
  assert.equal(draft.check.record.kurznummer, 148);
  assert.equal(draft.number, "0148");
  assert.equal(draft.fault, "Die Laterne bleibt bei Dunkelheit aus.");
  assert.equal(draft.location, "RUDOWER STRASSE, am fiktiven Beispielplatz, Berlin-buckow");
});

test("cabinet and uncertain readings cannot reuse even a matching number", () => {
  for (const source of ["cabinet", "unsure"]) {
    const draft = prepare({ ...example, source });
    assert.equal(draft.check.state, source);
    assert.equal(draft.check.record, undefined);
    assert.equal(draft.number, "");
    assert.deepEqual(draft.pending, []);
    assert.deepEqual(prepare({ ...example, source, confirmed: false }).pending, ["Bestätigung"]);
  }
});

test("manual location-only route works outside the sample with an empty inventory", () => {
  const draft = prepare({ ...example, street: "Beispielweg", district: "Testort", number: "", source: "unsure" }, []);
  assert.equal(draft.number, "");
  assert.equal(draft.location, "Beispielweg, am fiktiven Beispielplatz, Berlin-Testort");
  assert.deepEqual(draft.pending, []);
});

test("no fuzzy street, district or nearest-number matches", () => {
  for (const change of [{ street: "Rudower Str." }, { district: "Rudow" }, { number: "147" }, { number: "154" }]) {
    const draft = prepare({ ...example, ...change });
    assert.equal(draft.check.state, "missing");
    assert.equal(draft.number, "");
    assert.deepEqual(draft.pending, []);
  }
});

test("reject suffixes, long IDs, numeric coercion and partial parses", () => {
  for (const number of ["148a", "01480", "00148", "03809-2110148-00", "1.48e2", "148.0", "1 48", "+148", "0x94"]) {
    const draft = prepare({ ...example, number });
    assert.equal(draft.check.state, "invalid");
    assert.equal(draft.number, "");
  }
});

test("synthetic collisions, including mixed object types, have no winner", () => {
  const pole = sample[0];
  for (const duplicate of [
    { ...pole, leuchtstelle: "synthetic" },
    { ...pole, leuchtentyp: "Oberirdischer Schaltkasten", symbolnr: 1101 },
  ]) {
    const draft = prepare(example, [pole, duplicate]);
    assert.equal(draft.check.state, "ambiguous");
    assert.equal(draft.check.record, undefined);
    assert.equal(draft.number, "");
  }
});

test("require the observed type and symbol together, plus an inventory ID", () => {
  for (const change of [
    { leuchtentyp: "Oberirdischer Schaltkasten", symbolnr: 1101 },
    { leuchtentyp: "Oberirdischer Schaltkasten" },
    { symbolnr: 1101 }, { symbolnr: "1005" }, { leuchtentyp: null }, { leuchtstelle: "" },
  ]) {
    const draft = prepare(example, [{ ...sample[0], ...change }]);
    assert.equal(draft.check.state, "unsupported");
    assert.equal(draft.number, "");
  }
});

test("missing required details and arbitrary fault codes keep the draft incomplete", () => {
  for (const field of ["street", "district", "detail", "number", "source", "fault"]) {
    const draft = prepare({ ...example, [field]: "   " });
    assert.ok(draft.pending.length, field);
  }
  assert.deepEqual(prepare({ ...example, fault: "unknown" }).pending, ["Störung"]);
  assert.equal(prepare({ ...example, source: "" }).number, "");
});
