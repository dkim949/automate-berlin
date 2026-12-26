const test = require("node:test");
const assert = require("node:assert/strict");
const {plan} = require("./planner.js");
const demo = require("./demo.js");
const observed = require("./observed.js");

const sample = demo.Musterhain[0];
const scenario = {
  Dahlem: [28, 34],
  Lankwitz: [64],
  Lichterfelde: [121, 163, 97, 130, 145, 190],
  Steglitz: [268, 274, 244, 241, 292],
  Zehlendorf: [340, 394, 409, 337, 358, 382],
};
for (const [area, expected] of Object.entries(scenario)) {
  test("Reviewed candidates and fallback order in " + area, () => {
    const {minimum, candidates} = plan(observed[area], 8);
    assert.equal(minimum, 2);
    assert.deepEqual(candidates.map(site => site.id), expected);
  });
}

test("8 players need two at one site, 12 need three", () => {
  assert.deepEqual(plan(demo.Musterhain, 8).candidates.map(s => s.tables), [2, 3]);
  assert.deepEqual(plan(demo.Musterhain, 12).candidates.map(s => s.tables), [3]);
  assert.equal(plan(observed.Zehlendorf, 12).candidates[0].id, 340);
  assert.equal(plan(observed.Steglitz, 12).candidates.length, 0);
});

test("Never add two one-table sites together", () => {
  const first = demo.Musterhain[2];
  const second = [23, "Erfundener Platz", ...first.slice(2)];
  assert.deepEqual(plan([first, second], 8).candidates, []);
});

test("Counts must be nonnegative integers, missing does not mean zero", () => {
  for (const value of [undefined, null, "", "2", true, 2.5, -1, Infinity, NaN]) {
    const row = [...sample];
    row[4] = value;
    const result = plan([row], 8);
    assert.equal(result.candidates.length, 0);
    assert.match(result.skipped[0], /unbekannt/);
  }
  const zero = [...sample];
  zero[4] = 0;
  assert.match(plan([zero], 8).skipped[0], /weniger/);
});

test("Reject missing identity or review, malformed rows and empty input", () => {
  for (const key of [0, 1, 2, 3, 6, 7]) {
    const row = [...sample];
    row[key] = null;
    assert.equal(plan([row], 8).candidates.length, 0);
  }
  assert.equal(plan([null, {}, []], 8).candidates.length, 0);
  assert.equal(plan(undefined, 8).candidates.length, 0);
});

test("Do not guess a group size", () => {
  for (const n of [undefined, -8, 0, "8", 4, 9, 8.5]) assert.throws(() => plan([sample], n), RangeError);
});

test("Conflicting counts, missing comparison, toddler and works are excluded", () => {
  const result = plan(demo.Beispielau, 8);
  assert.deepEqual(result.candidates, []);
  assert.match(result.skipped.join(" "), /widersprüchliche/);
  assert.match(result.skipped.join(" "), /Kleinkinder/);
  assert.match(plan(observed.Steglitz, 8).skipped.join(" "), /Teilbereich/);
  const conflict = observed.Steglitz.find(row => row[0] === 310);
  assert.match(plan([conflict], 8).skipped[0], /widersprüchliche/);
  assert.match(plan(observed.Lichterfelde, 8).skipped[0], /Hausnummer/);
  const missing = [...sample];
  missing[6] = "missing";
  assert.equal(plan([missing], 8).candidates.length, 0);
});

test("Duplicate site, reused id or contradictory duplicate cannot supply a pair", () => {
  for (const other of [sample, [22, ...sample.slice(1)], [1, "Anderer Ort", ...sample.slice(2)],
    [...sample.slice(0, 4), 1, ...sample.slice(5)]]) {
    assert.equal(plan([sample, other], 8).candidates.length, 0);
  }
});

test("Symbol is a separate dataset field, never an access decision", () => {
  assert.deepEqual(plan(observed.Dahlem, 8).candidates.map(s => s.symbol), [true, false]);
  const row = [...sample];
  row[5] = "";
  assert.equal(plan([row], 8).candidates[0].symbol, false);
});
