"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { compare, read_sessions, valid_date } = require("./compare.js");
const { checked, listings } = require("./listings.js");

const today = "2026-12-12";
const entry = id => ({ ...listings.find(row => row.id === id), checked });

// Fictional offers. Expected dates and decisions are independent of the parser.
const cases = [
  [2,     "2026-05-09", "2029-05-09", 1, "unlisted"], // entire window
  [14666, "2026-08-17", "2026-08-21", 1, "past"],
  [14669, "2027-05-03", "2027-05-07", 1, "unlisted"],
  [16337, "2027-03-29", "2027-04-02", 2, "conflict"], // listed outside bounds
  [16910, "2027-01-18", "2027-01-22", 1, "same"],
  [17495, "2027-03-15", "2027-03-19", 6, "same"],
  [17756, "2027-05-24", "2027-05-28", 1, "outside"], // same title as 16337
  [18962, "2027-02-08", "2027-09-24", 3, "unlisted"], // stitched endpoints
  [19001, "2027-04-26", "2027-04-29", 3, "unlisted"],
  [19004, "2027-06-21", "2027-06-25", 3, "same"]
];

test("dated set covers exactly ten distinct official IDs", () => {
  assert.equal(checked, today);
  assert.deepEqual(listings.map(row => row.id), cases.map(row => row[0]));
  assert.equal(new Set(listings.map(row => row.id)).size, 10);
});

for (const [id, start, end, count, status] of cases) {
  test("#" + id + " → " + status, () => {
    const row = entry(id);
    const result = compare({ ...row, start, end }, row, today);
    assert.deepEqual(result.errors, []);
    assert.equal(result.sessions.length, count);
    assert.equal(result.status, status);
    assert.deepEqual(result.fields, { title: "same", provider: "same", audience: "same" });
  });
}

const reference = entry(19004);
const offer = {
  title: reference.title, provider: reference.provider, audience: reference.audience,
  start: "2027-03-01", end: "2027-03-05"
};
const check = (ad = {}, listing = {}, now = today) =>
  compare({ ...offer, ...ad }, { ...reference, ...listing }, now);

test("two listings share provider and dates but differ in title and audience", () => {
  const result = check({}, entry(19001));
  assert.equal(result.status, "different");
  assert.equal(result.exact, 1);
  assert.deepEqual(result.fields, { title: "different", audience: "different", provider: "same" });
});

test("each identity field alone rules out agreement if missing or different", () => {
  for (const field of ["provider", "audience", "title"]) {
    assert.equal(check({ [field]: " " }).status, "incomplete");
    assert.equal(check({}, { [field]: "" }).status, "incomplete");
    assert.equal(check({ [field]: offer[field] + " II" }).status, "different");
  }
  assert.equal(check({ title: " ai  DATA\nautomation " }).status, "same");
});

test("group must agree on both sides when supplied, including case", () => {
  const group = "B-7";
  assert.equal(check({ group }).status, "incomplete");
  assert.equal(check({}, { group }).status, "incomplete");
  assert.equal(check({ group }, { group: "b-7" }).status, "different");
  assert.equal(check({ group }, { group }).status, "same");
});

test("inside or exactly equal to a recognition window without sessions is inconclusive", () => {
  const note = "weitere Termine zu dieser Veranstaltung sind noch bis 25.06.2027 möglich";
  for (const dates of ["", note, undefined]) {
    const result = check({ end: reference.end }, { dates });
    assert.equal(result.status, "no_sessions");
    assert.equal(result.exact, 0);
    assert.equal(result.inside, true);
  }
  assert.equal(check({}, { dates: note, end: "2027-07-01" }).status, "invalid");
});

test("partial overlap, crossing periods, swapping endpoints and missing dates", () => {
  assert.equal(check({ start: "2027-03-02" }).status, "unlisted");
  assert.equal(check({ end: "2027-04-30" }).status, "unlisted");
  assert.equal(check({ start: "2027-02-28" }).status, "outside");
  assert.equal(check({ start: "2027-03-06" }).status, "invalid");
  assert.equal(check({ start: "" }).status, "incomplete");
  assert.equal(check({}, { end: "2026-03-01" }).status, "invalid");
});

test("lossless handling of CRLF, typographic dash, leap and single days", () => {
  assert.equal(valid_date("2027-02-29"), false);
  assert.equal(valid_date("2028-02-29"), true);
  assert.equal(valid_date("2028-04-31"), false);
  const single = { start: "2028-02-29", end: "2028-02-29" };
  assert.equal(check(single, { ...single, dates: "29.02.2028 – 29.02.2028\r\n" }).status, "same");
  assert.deepEqual(read_sessions("29.02.2027 - 02.03.2027\n05.03.2027 - 01.03.2027").invalid, [1, 2]);
});

test("unparsed lines and duplicate rows prevent a positive result", () => {
  const pair = "01.03.2027 - 05.03.2027";
  for (const line of ["01.03.2027", "ab " + pair, pair + " abgesagt", "nach Vereinbarung"]) {
    assert.equal(check({}, { dates: pair + "\n" + line }).status, "invalid");
  }
  assert.equal(check({}, { dates: pair + "\n" + pair }).status, "conflict");
});

test("an official ID and credible as-of day are required", () => {
  for (const listing of [{ id: "" }, { id: "x" }, { checked: "" }, { checked: "2026-12-13" }, { checked: "2026-11-31" }]) {
    assert.equal(check({}, listing).status, "invalid");
  }
});

test("respect past flag, final day, calendar expiry and older snapshots", () => {
  assert.equal(check({}, { dates: "01.03.2027 - 05.03.2027 (Dieser Termin ist bereits vorbei)" }).status, "past");
  assert.equal(check({}, {}, "2027-03-05").status, "same");
  assert.equal(check({}, {}, "2027-03-06").status, "past");
  assert.equal(check({}, {}, "2030-01-01").status, "past");
});
