const test = require("node:test");
const assert = require("node:assert/strict");
const { check } = require("./check.js");
const directory = require("./directory.js");
const demo = require("./demo.js");
const school = id => directory.schools.find(item => item.id === id);
const anna = school("04B05");

test("BFS is supported by school evidence at Halemweg, independent of row order", () => {
  const result = check({ ...anna, sites: [...anna.sites].reverse() }, "BFS");
  assert.equal(result.site.id, "04B05");
  assert.equal(result.evidence.address, "Halemweg 22, 13627 Berlin");
  assert.equal(result.evidence.source, "https://www.anna-freud-osz.de/");
  assert.equal(result.evidence.checked, "2026-12-12");
  assert.equal(anna.sites[1].codes.includes("BFS"), false);
  assert.equal(check({ ...anna, evidence: [] }, "BFS"), null);
});

test("FS occurs twice, only the precise Sozialpädagogik choice resolves to the branch", () => {
  assert.ok(anna.sites.every(site => site.codes.includes("FS")));
  assert.equal(check(anna, "FS"), null);
  const result = check(anna, "FS-SP");
  assert.equal(result.site.id, "04B05 (1)");
  assert.equal(result.evidence.address, "Klixstraße 7, 10823 Berlin");
  assert.match(result.evidence.entrance, /Grunewaldstraße 77/);
  assert.equal(result.evidence.checked, "2026-12-12");
});

test("no school-only default, partial code, or absent course", () => {
  for (const course of ["", "B", "BS", "BFS 2", "FOS", "FOS 1", "other"]) {
    assert.equal(check(anna, course), null);
  }
  assert.equal(check(undefined, "BFS"), null);
});

test("no transfer from identical names or from single or duplicate directory hits", () => {
  for (const id of ["02B01", "03B04", "06B03"]) {
    assert.equal(check({ ...school(id), name: anna.name }, "BFS"), null);
  }
  assert.equal(school("06B03").sites.filter(site => site.codes.includes("BFS")).length, 1);
});

test("all supported school and course combinations have only two reviewed outcomes", () => {
  const known = [];
  for (const entry of directory.schools) {
    for (const course of Object.keys(directory.courses)) {
      if (check(entry, course)) known.push([entry.id, course]);
    }
  }
  assert.deepEqual(known, [["04B05", "BFS"], ["04B05", "FS-SP"]]);
});

test("duplicate or contradictory mappings do not pick the first match", () => {
  const [bfs, fs] = anna.evidence;
  assert.equal(check({ ...anna, evidence: [bfs, bfs] }, "BFS"), null);
  assert.equal(check({ ...anna, evidence: [bfs, { ...fs, course: "BFS" }] }, "BFS"), null);
  assert.equal(check({ ...anna, sites: [...anna.sites, anna.sites[0]] }, "BFS"), null);
});

test("a mislabeled branch record cannot send BFS visitors to the FS site", () => {
  const evidence = [{ ...anna.evidence[1], course: "BFS" }];
  assert.equal(check({ ...anna, evidence }, "BFS"), null);
});

test("missing proof, invalid dates and directory drift suppress the result", () => {
  for (const change of [{ checked: "" }, { checked: "2026-02-31" }, { source: "" },
    { source: "https://other.example" }, { note: " " }, { address: "Old" }, { site: "ZZ" }]) {
    const evidence = [{ ...anna.evidence[0], ...change }];
    assert.equal(check({ ...anna, evidence }, "BFS"), null);
  }
  const sites = [{ ...anna.sites[0], codes: [] }, anna.sites[1]];
  assert.equal(check({ ...anna, sites }, "BFS"), null);
});

test("synthetic example works offline, isolated from the real directory", () => {
  const example = demo.schools[0];
  assert.equal(check(example, "LUX", true).site.id, "X01 (1)");
  assert.equal(check(example, "LUX"), null);
  assert.equal(check(anna, "BFS", true), null);
  assert.equal(check(example, "TON", true), null);
  assert.equal(check(example, "WEB", true), null);
});
