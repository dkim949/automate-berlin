"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { answer, assess, checks, leads } = require("./checklist.js");

const fields = ["help", "age", "time", "approach", "entrance", "inside"];
const confirmed = Object.fromEntries(fields.map(id => [id, "yes"]));

test("an unfilled checklist has six open questions and no rejection", () => {
  const result = assess();
  assert.equal(result.status, "pending");
  assert.deepEqual(result.open.map(item => item.id), fields);
  assert.deepEqual(result.blockers, []);
});

test("unknown, missing and unrecognised values never certify or reject a place", () => {
  for (const value of ["unknown", "Ja", "ja", "Nein", " ", null, undefined, true, 1, [], {}]) {
    assert.equal(answer(value), "unknown");
    const result = assess({ ...confirmed, entrance: value });
    assert.equal(result.status, "pending");
    assert.deepEqual(result.open.map(item => item.id), ["entrance"]);
  }
});

test("entrance tells us nothing about approach, room, eligibility or time", () => {
  const { open } = assess({ help: "yes", entrance: "yes" });
  assert.deepEqual(open.map(item => item.id), ["age", "time", "approach", "inside"]);
});

test("venue hours, volunteer shifts and age or grade hints are not personal answers", () => {
  const { open } = assess({ ...confirmed, time: "unknown", age: "unknown",
    opening_hours: "yes", volunteer_shift: "yes", grade_hint: "yes" });
  assert.deepEqual(open.map(item => item.id), ["age", "time"]);
});

test("several barriers and remaining questions are visible together", () => {
  const result = assess({ ...confirmed, age: "no", inside: "no", time: "unknown" });
  assert.equal(result.status, "blocked");
  assert.deepEqual(result.blockers.map(item => item.id), ["age", "inside"]);
  assert.deepEqual(result.open.map(item => item.id), ["time"]);
});

test("all 729 combinations require six explicit yes answers, and any no blocks", () => {
  const statuses = { complete: 0, pending: 0, blocked: 0 };
  for (let n = 0; n < 3 ** fields.length; n++) {
    const values = fields.map((_, i) => ["yes", "no", "unknown"][Math.floor(n / 3 ** i) % 3]);
    const answers = Object.fromEntries(fields.map((id, i) => [id, values[i]]));
    const { status, open, blockers } = assess(Object.freeze(answers));
    assert.equal(status, values.includes("no") ? "blocked" : values.includes("unknown") ? "pending" : "complete");
    assert.equal(open.length, values.filter(value => value === "unknown").length);
    assert.equal(blockers.length, values.filter(value => value === "no").length);
    statuses[status]++;
  }
  assert.deepEqual(statuses, { complete: 1, pending: 63, blocked: 665 });
});

test("each lead offers distinct public provider and district links without preset answers", () => {
  assert.equal(leads.length, 4);
  assert.equal(new Set(leads.map(lead => lead.name)).size, leads.length);
  for (const lead of leads) {
    const urls = lead.sources.map(([, url]) => new URL(url));
    assert.ok(urls.every(url => url.protocol === "https:"));
    assert.ok(urls.some(url => url.hostname === "www.berlin.de"));
    assert.ok(urls.some(url => !url.hostname.endsWith(".berlin.de")));
    assert.equal(assess(lead).open.length, checks.length);
    assert.ok(lead.access && lead.note);
  }
});
