const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { offices, copy, contact_plan, checked_on, needs_review } = require("../guide.js");

// Four single locations and all six uncertain two-place itineraries.
const examples = [
  ["Berlin pavement", ["street"], ["street"]],
  ["BVG tram", ["bvg"], ["bvg"]],
  ["S-Bahn platform", ["sbahn"], ["sbahn"]],
  ["DB train or shared concourse", ["db"], ["db"]],
  ["street to bus", ["street", "bvg"], ["bvg", "street"]],
  ["S-Bahn to pavement", ["street", "sbahn"], ["sbahn", "street"]],
  ["shared hall to square", ["street", "db"], ["db", "street"]],
  ["U-Bahn to S-Bahn", ["bvg", "sbahn"], ["sbahn", "bvg"]],
  ["DB to U-Bahn", ["db", "bvg"], ["bvg", "db"]],
  ["shared hall or S-Bahn platform", ["db", "sbahn"], ["sbahn", "db"]],
];
for (const [description, places, expected] of examples) {
  test(description, () => {
    for (const language of ["en", "de"]) {
      const plan = contact_plan(places, language);
      assert.deepEqual(plan.ids, expected);
      assert.deepEqual(contact_plan([...places].reverse(), language), plan);
      const words = copy[language];
      assert.equal(plan.notes[0], places.length === 1 ? words.today : words.multiple);
      assert.equal(plan.notes.includes(words.counters), places.includes("sbahn") && places.includes("bvg"));
      assert.equal(plan.notes.includes(words.boundary), places.includes("sbahn") && places.includes("db"));
    }
  });
}

test("unrecognised places never default to the city or DB, duplicate legs collapse", () => {
  for (const places of [[], ["airport", "other train", "__proto__", "constructor"]]) {
    assert.deepEqual(contact_plan(places, "en"), { ids: [], notes: [] });
  }
  assert.deepEqual(contact_plan(["bvg", "other", "bvg"], "de").ids, ["bvg"]);
});

test("all four plausible offices survive even when the station is ambiguous", () => {
  const { ids, notes } = contact_plan(["bvg", "db", "street", "sbahn"], "en");
  assert.deepEqual(ids, ["sbahn", "bvg", "db", "street"]);
  assert.match(notes.join(" "), /separate counters/);
  assert.match(notes.join(" "), /platform.*DB.*shared hall/);
});

test("first-week guidance is restricted to city follow-up, and reports are immediate", () => {
  assert.match(offices.street.en.action, /now/);
  assert.match(offices.street.en.follow_up, /status checks.*first week.*at least three working days.*report now/);
  assert.match(offices.street.de.follow_up, /ersten Woche.*Nachfragen.*mindestens drei Werktage.*sofort/);
  for (const id of ["bvg", "sbahn", "db"]) {
    for (const lang of ["en", "de"]) assert.equal(offices[id][lang].follow_up, undefined);
  }
  assert.match(copy.en.scope, /IDs.*theft.*immediately/);
  assert.match(copy.de.scope, /Ausweisen.*Diebstahl.*sofort/);
  assert.match(copy.en.multiple, /now.*don’t need to wait/);
  assert.match(copy.de.multiple, /jetzt.*nicht erst/);
});

test("the guide does not promise blanket online eligibility", () => {
  assert.match(offices.bvg.en.action, /umbrellas.*in person/);
  assert.match(offices.sbahn.en.action, /four weeks/);
  assert.match(offices.db.en.action, /operator list.*over €15.*sentimental.*Otherwise ask/);
  assert.match(copy.en.other, /staff directly/);
});

test("review warning handles the threshold, clock skew and invalid time", () => {
  const review = Date.parse(checked_on);
  assert.equal(needs_review(review), false);
  assert.equal(needs_review(review + 31 * 86400000 - 1), false);
  assert.equal(needs_review(review + 31 * 86400000), true);
  assert.equal(needs_review(review - 1), true);
  assert.equal(needs_review(NaN), true);
});

test("entry point uses local assets, four checkboxes and only official help page destinations", () => {
  const html = readFileSync(join(__dirname, "..", "index.html"), "utf8");
  assert.doesNotMatch(html, /<form|<textarea|<input(?! type="checkbox")/i);
  assert.match(html, /default-src 'none'.*form-action 'none'/);
  for (const [, file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
    assert.match(file, /^[a-z]+\.(?:svg|js|css)$/);
    assert.ok(readFileSync(join(__dirname, "..", file)).length);
  }
  assert.deepEqual([...html.matchAll(/<input type="checkbox" value="(\w+)"/g)].map((m) => m[1]).sort(),
    Object.keys(offices).sort());
  assert.deepEqual(Object.values(offices).map((office) => new URL(office.url).origin).sort(),
    ["https://sbahn.berlin", "https://www.bahn.de", "https://www.berlin.de", "https://www.bvg.de"]);
  for (const [, key] of html.matchAll(/data-text="(\w+)"/g)) {
    for (const language of ["en", "de"]) assert.ok(copy[language][key], key);
  }
});

test("the DB card covers international trains in both languages", () => {
  assert.match(offices.db.en.action, /international train.*partner railway/);
  assert.match(offices.db.de.action, /internationalen Zug.*Partnerbahn/);
});
