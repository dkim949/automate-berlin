"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { sports, compare, request_for, snapshot } = require("./partnerships.js");

test("snapshot keeps the earlier provider date separate from the source check", () => {
  assert.deepEqual(snapshot, { provider: "15.09.2025", checked: "12.12.2026" });
  assert.deepEqual(compare(["Fußball", "Turnen"]).map(s => [s.bsn, s.name]), [
    ["01G01", "Grundschule am Arkonaplatz"],
    ["01G07", "GutsMuths-Grundschule"],
    ["01G19", "Hansa-Grundschule"]
  ]);
});

test("rejects incomplete, repeated, ambiguous and out-of-scope choices", () => {
  for (const choices of [null, [], Array(2), ["Fußball"], ["Basketball", "Basketball"],
    ["Ball", "Turnen"], ["Fußball", "Tennis"], ["Basketball", "Turnen", "Handball"]]) {
    assert.throws(() => compare(choices), RangeError);
  }
});

test("all 15 school/sport pairs retain their original field or an explicit gap", () => {
  const expected = {
    "01G01": { Fußball: "schul_ver", Volleyball: "schul_ver", Turnen: "schul_ver" },
    "01G07": { Basketball: "and_proj" },
    "01G19": { Volleyball: "schul_ver", Handball: "pms" }
  };
  assert.deepEqual([...sports].sort(), ["Basketball", "Fußball", "Handball", "Turnen", "Volleyball"]);
  for (const sport of sports) {
    for (const row of compare([sport, sports.find(s => s !== sport)])) {
      const field = expected[row.bsn][sport];
      const cell = row.cells[0];
      assert.equal(cell.field, field);
      assert.equal(cell.kind, field === "and_proj" ? "project" : field ? "club" : "none");
      assert.equal(Boolean(cell.partner), Boolean(field));
    }
  }
});

test("Arkonaplatz distinguishes similar club records from school plan evidence", () => {
  const [school] = compare(["Volleyball", "Fußball"]);
  const [volleyball, football] = school.cells;
  assert.equal(football.partner, volleyball.partner);
  assert.match(football.note, /Fußball mit Viktoria/);
  assert.match(volleyball.note, /nicht aufgeführt/);
  assert.match(volleyball.question, /auch wenn sie im AG-Plan fehlt/);
  assert.match(school.profile, /14\.09\.2026/);
});

test("a school course does not establish a partner and a project stays separate", () => {
  const [, school] = compare(["Volleyball", "Basketball"]);
  const [volleyball, basketball] = school.cells;
  assert.equal(volleyball.label, "Kein Eintrag");
  assert.match(volleyball.note, /mögliche Kurswahl/);
  assert.equal(basketball.label, "Projekt");
  assert.equal(basketball.partner, "ALBA macht Schule");
  assert.match(basketball.note, /15\.07\.2022/);
  assert.match(school.profile, /Januar 2025/);
});

test("Hansa league report is not a restart and an untyped network is not basketball", () => {
  const [, , school] = compare(["Volleyball", "Basketball"]);
  const [volleyball, basketball] = school.cells;
  assert.match(volleyball.partner, /Charlottenburg/);
  assert.match(volleyball.note, /09\.07\.2024.*20\.03\.2026.*keinen Neustart/);
  assert.match(volleyball.question, /nach der Pause wieder/);
  assert.match(school.context, /BC Lions Moabit ohne Sportart/);
  assert.equal(basketball.kind, "none");
  assert.doesNotMatch(basketball.question, /Lions/);
});

test("Hansa AG list alone cannot turn football into a club entry", () => {
  const [, , school] = compare(["Handball", "Fußball"]);
  assert.match(school.cells[0].partner, /Füchse/);
  assert.equal(school.cells[1].kind, "none");
  assert.match(school.cells[1].note, /Fußball als AG/);
  assert.match(school.profile, /ohne Tagesdatum/);
});

test("all 60 ordered drafts contain two scoped questions, dates and limits", () => {
  let total = 0;
  for (const first of sports) {
    for (const second of sports) {
      if (first === second) continue;
      for (const row of compare([first, second])) {
        const draft = request_for(row);
        assert.equal(draft.questions.length, 2);
        for (const [i, sport] of [first, second].entries()) {
          assert.equal(row.cells[i].sport, sport);
          assert.ok(draft.questions[i].includes(sport === "Turnen" ? "Turn" : sport));
          assert.ok(draft.text.includes(`${i + 1}. ${draft.questions[i]}`));
        }
        assert.equal(draft.text.split("?").length, 3);
        assert.deepEqual(draft.text.match(/01G\d\d/g), [row.bsn]);
        for (const item of [row.name, row.profile, snapshot.provider, "Elternabend",
          "Teilnahme und freie Plätze sind unbestätigt"]) assert.ok(draft.text.includes(item));
        assert.doesNotMatch(draft.text, /https?:|@|kein Angebot|keine Kooperation|garantiert/i);
        total++;
      }
    }
  }
  assert.equal(total, 60);
});
