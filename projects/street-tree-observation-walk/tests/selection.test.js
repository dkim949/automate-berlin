"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const inventory = require("../inventory.js");
const { distance, species, select_three } = require("../selection.js");

const [south, middle, corner] = inventory.sections;
const sites_of = trees => trees.map(tree => tree.site);
const choose = (section, ...missing) => select_three(inventory, section.sites, new Set(missing));

test("the snapshot has 14 unique records and five known candidates per section", () => {
  assert.equal(inventory.trees.length, 14);
  assert.equal(new Set(inventory.trees.map(t => t.id)).size, 14);
  assert.equal(new Set(sites_of(inventory.trees)).size, 14);
  const used = new Set();
  for (const { sites } of inventory.sections) {
    assert.equal(new Set(sites).size, 5);
    for (const site of sites) used.add(site);
  }
  assert.deepEqual(used, new Set(sites_of(inventory.trees)));
});

test("observed reference sites match the exercise key in north-to-south order", () => {
  const trees = choose(south);
  assert.deepEqual(trees.map(t => [t.site, t.house, t.botanical, t.year]), [
    ["89", "gü.105", "Acer pseudoplatanus", 1935],
    ["93", "gü.111/113", "Carpinus betulus 'Fastigiata'", 1975],
    ["96a", "gü.117", "Acer negundo", 2001],
  ]);
  assert.equal(Math.round(distance(trees[0], trees[2])), 79);
  assert.deepEqual(sites_of(choose(middle)), ["86d", "88b", "89"]);
  assert.deepEqual(sites_of(choose(corner)), ["1a", "1d", "145"]);
});

test("every possible omission set gives a nearby distinct triple or abstains", () => {
  for (const section of inventory.sections) {
    for (let mask = 0; mask < 32; mask++) {
      const omitted = section.sites.filter((_, i) => mask & (1 << i));
      const trees = choose(section, ...omitted);
      if (omitted.length >= 2) assert.deepEqual(trees, []);
      if (!trees.length) continue;
      assert.equal(trees.length, 3);
      assert.equal(new Set(trees.map(t => species(t.botanical))).size, 3);
      assert.equal(new Set(trees.map(t => t.year)).size, 3);
      for (const [i, tree] of trees.entries()) {
        assert.ok(!omitted.includes(tree.site));
        for (const other of trees.slice(i + 1)) {
          assert.ok(tree.north >= other.north);
          const gap = Math.hypot(tree.east - other.east, tree.north - other.north);
          assert.ok(gap >= 10 && gap <= 80);
        }
      }
    }
  }
});

test("losing a maple can swap sites, losing the only box elder can end the exercise", () => {
  assert.deepEqual(sites_of(choose(south, "89")), ["90", "93", "96a"]);
  assert.deepEqual(sites_of(choose(south, "93")), ["89", "94", "96a"]);
  assert.deepEqual(choose(south, "96a"), []);
  assert.deepEqual(choose(middle, "86d"), []);
  assert.deepEqual(sites_of(choose(middle, "89", "93")), ["86d", "87", "88b"]);
});

test("two failed labels stop even when three other usable trees exist", () => {
  assert.equal(select_three(inventory, corner.sites.slice(0, 3)).length, 3);
  assert.deepEqual(choose(corner, "1b", "1e"), []);
});

test("a cultivar does not count as a second species", () => {
  assert.equal(species("Carpinus betulus 'Fastigiata'"), "Carpinus betulus");
  const trees = choose(south);
  const replacement = { ...trees[2], botanical: "Carpinus betulus" };
  assert.deepEqual(select_three({ ...inventory, trees: [trees[0], trees[1], replacement] }, south.sites), []);
});

test("reject missing, ambiguous, malformed and future records without guessing", () => {
  const [a, b, c] = choose(south);
  const run = trees => select_three({ ...inventory, trees }, south.sites);
  assert.deepEqual(run([a, b]), []);
  assert.deepEqual(run([a, b, c, { ...c, year: 2004 }]), []);
  for (const bad of [
    { id: a.id }, { id: null }, { site: b.site }, { house: " " }, { name: null },
    { botanical: "Acer sp." }, { botanical: null }, { botanical: "Acer" },
    { year: b.year }, { year: "2001" }, { year: 0 }, { year: 2027 }, { year: null },
    { east: NaN }, { north: null }, { east: 0 }, { north: b.north, east: b.east },
  ]) assert.deepEqual(run([a, b, { ...c, ...bad }]), [], JSON.stringify(bad));
});

test("10 and 80 metres are inclusive, and the bound applies to every pair", () => {
  const run = (mid, end) => {
    const trees = choose(south).map((t, i) => ({ ...t, north: 0, east: [0, mid, end][i] }));
    return select_three({ ...inventory, trees }, south.sites);
  };
  assert.equal(run(10, 80).length, 3);
  assert.deepEqual(run(9.99, 80), []);
  assert.deepEqual(run(40, 80.01), []);
});

test("bad first candidate falls back deterministically without changing source order", () => {
  const trees = inventory.trees.slice().reverse().filter(t => t.site !== "89");
  const copy = structuredClone(trees);
  assert.deepEqual(sites_of(select_three({ ...inventory, trees }, south.sites)), ["90", "93", "96a"]);
  assert.deepEqual(trees, copy);
});
