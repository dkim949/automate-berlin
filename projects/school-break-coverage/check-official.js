"use strict";

// Opt-in, bounded verification. No files written and no household inputs sent.
const assert = require("node:assert/strict");
const {read_csv, checked_year, plan, parse_cover} = require("./coverage.js");
const csv_url = "https://www.berlin.de/sen/bildung/service/daten/berliner-schulferien.csv";
const ics_url = "https://www.berlin.de/sen/bjf/service/kalender/ferien/schulferien_berlin.ics?ts=1793867860";

/** @param {string} url @returns {Promise<Buffer>} */
async function download(url) {
  const response = await fetch(url, {signal: AbortSignal.timeout(12000), redirect: "error"});
  assert.equal(response.status, 200);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    assert.ok(size <= 128 * 1024, "Source exceeded 128 KiB");
    chunks.push(chunk);
  }
  console.log(url, response.status, size, "bytes");
  return Buffer.concat(chunks);
}

/** @param {string} text @returns {string[]} */
function ics_pairs(text) {
  // Support only the observed all-day event format.
  const events = text.replaceAll("\r\n", "\n").split("BEGIN:VEVENT\n").slice(1);
  assert.equal(events.length, text.match(/^END:VEVENT\r?$/gm)?.length);
  return events.map(event => {
    const body = event.split("\nEND:VEVENT")[0];
    assert.doesNotMatch(body, /^(RRULE|RDATE|EXDATE|STATUS:CANCELLED)/m);
    function field(key) {
      const matches = body.split("\n").filter(line => line.startsWith(key));
      assert.equal(matches.length, 1);
      const [, y, m, d] = matches[0].match(/^[A-Z]+;VALUE=DATE:(\d{4})(\d\d)(\d\d)$/) ?? [];
      const value = [y, m, d].join("-");
      assert.equal(new Date(value).toISOString().slice(0, 10), value);
      return value;
    }
    const start = field("DTSTART");
    const exclusive = field("DTEND");
    assert.ok(start < exclusive);
    return start + "/" + new Date(Date.parse(exclusive) - 86400000).toISOString().slice(0, 10);
  }).sort();
}

/** @returns {Promise<void>} */
async function verify() {
  const csv = await download(csv_url);
  const rows = read_csv(new TextDecoder("windows-1252").decode(csv));
  const ics = await download(ics_url);
  const pairs = ics_pairs(ics.toString("utf8"));
  const expected = rows.map(row => row.start + "/" + row.end).sort();
  assert.ok(expected.length === pairs.length && pairs.every((pair, i) => pair === expected[i]),
    "Calendar dates differ. Review publisher revisions.");
  const windows = await checked_year(rows);
  const {days, weekends} = plan(windows, new Set(), new Set());
  assert.equal(windows.length, 7);
  assert.equal(days.length, 68);
  assert.equal(weekends, 22);
  const sample = windows.filter(row => ["2027-02-01", "2027-05-07"].includes(row.start));
  const scenario = plan(sample, parse_cover("01.02.2027, 03.02.2027"), parse_cover("02.02.2027, 04.02.2027"));
  assert.equal(scenario.days.length, 6);
  assert.deepEqual(scenario.days.filter(x => x.state === "open").map(x => x.date),
    ["2027-02-05", "2027-05-07"]);
  console.log(pairs.length, "CSV/ICS pairs match. 2026/27:", windows.length, "windows,",
    days.length, "weekdays,", weekends, "weekend days. Two-window synthetic household: 2/6 open.");
}

if (require.main === module) verify().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = {download, csv_url, ics_pairs};
