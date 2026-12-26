"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {compare, read_row} = require("./compare.js");
const buildings = require("./buildings.js");

const select = (...ids) => ids.map(id => buildings.find(row => row.id === id));
const sample = select(33617, 33555, 32313);

test("dated extract keeps only public comparison fields and distinct calculator points", () => {
  assert.equal(buildings.length, 24);
  assert.equal(new Set(buildings.map(b => b.id)).size, 24);
  assert.equal(new Set(buildings.map(b => b.point)).size, 24);
  for (const row of buildings) {
    assert.deepEqual(Object.keys(row).sort(), ["area", "id", "modules", "point", "shade"]);
    assert.match(row.point, /^52\.\d+, 13\.\d+$/);
    assert.equal(row.shade.length, 3);
    assert.equal(row.area * 10, Math.round(row.area * 10));
    assert.deepEqual(row.shade.map(x => Math.round(x * 100) / 100), row.shade);
  }
  assert.deepEqual(sample.map(b => [b.area, b.modules, b.shade]), [
    [556.5, 208, [0.84, 0.08, 0.08]],
    [548.7, 217, [0.76, 0.10, 0.14]],
    [409.7, 148, [0.52, 0.14, 0.34]],
  ]);
});

test("five public triples include flipped leaders, lower-rank reversals and agreement", () => {
  const cases = [
    // IDs, number of strict reversals, module ranks in descending area order
    [[33617, 33555, 32313], 1, [2, 1, 3]],
    [[33800, 31964, 33312], 3, [3, 2, 1]],
    [[33151, 31552, 34805], 1, [1, 3, 2]],
    [[33203, 33400, 34761], 0, [1, 2, 3]],
    [[34987, 32671, 32401], 0, [1, 2, 3]],
  ];
  for (const [ids, count, order] of cases) {
    const {ranks, pairs} = compare(select(...ids));
    assert.deepEqual(ranks.map(r => r.area), [1, 2, 3]);
    assert.deepEqual(ranks.map(r => r.modules), order);
    assert.equal(pairs.filter(p => p.reversal).length, count);
  }
});

test("differences are oriented from larger to smaller area, even after swapping inputs", () => {
  const [a, b, c] = sample;
  assert.deepEqual(compare([c, b, a]).pairs.filter(p => p.reversal), [
    {a: 2, b: 1, area: 7.8, modules: -9, reversal: true},
  ]);
});

test("all triples in the snapshot agree with an independent ordering check", () => {
  let total = 0, reversals = 0, split_leaders = 0;
  for (let i = 0; i < buildings.length; i++) {
    for (let j = i + 1; j < buildings.length; j++) {
      for (let k = j + 1; k < buildings.length; k++) {
        const triple = [buildings[i], buildings[j], buildings[k]];
        const by_area = [...triple].sort((a, b) => b.area - a.area);
        const by_modules = [...triple].sort((a, b) => b.modules - a.modules);
        const {pairs, ranks} = compare(triple);
        assert.equal(pairs.length, 3);
        assert.deepEqual(ranks, triple.map(row => ({
          area: by_area.indexOf(row) + 1,
          modules: by_modules.indexOf(row) + 1,
        })));
        const flipped = pairs.some(p => p.reversal);
        assert.equal(flipped, by_area.some((row, i) => row !== by_modules[i]));
        total++;
        if (flipped) reversals++;
        if (by_area[0] !== by_modules[0]) split_leaders++;
      }
    }
  }
  assert.deepEqual([total, reversals, split_leaders], [2024, 108, 41]);
});

test("manual input accepts decimal comma or point, unknown shade stays unknown", () => {
  const a = read_row([" 1 ", "136,9", "41", "64", "34", "2"]);
  const b = read_row(["2", "121.6", "47", "", "", ""]);
  const c = read_row(["3", "0", "0"]);
  assert.deepEqual(a.shade, [0.64, 0.34, 0.02]);
  assert.equal(b.shade, null);
  assert.deepEqual(compare([a, b, c]).pairs[0], {a: 0, b: 1, area: 15.3, modules: -6, reversal: true});
});

test("ties share competition ranks, zeroes do not create a reversal", () => {
  const rows = [
    {id: 1, area: 40, modules: 8},
    {id: 2, area: 40, modules: 6},
    {id: 3, area: 30, modules: 6},
  ];
  const result = compare(rows);
  assert.deepEqual(result.ranks, [{area: 1, modules: 1}, {area: 1, modules: 2}, {area: 3, modules: 2}]);
  assert.ok(result.pairs.every(p => !p.reversal));
  const empty = rows.map(row => ({...row, area: 0, modules: 0}));
  assert.ok(compare(empty).pairs.every(p => !p.reversal && !p.area && !p.modules));
});

test("missing, duplicate and incoherent rows stop the comparison", () => {
  const [a, b] = sample;
  assert.throws(() => compare([a, b]), /Drei/);
  assert.throws(() => compare([a, b, a]), /doppelt/);
  for (const invalid of [{id: null}, {area: null}, {area: -1}, {area: Infinity},
    {area: 0}, {modules: NaN}, {modules: 2.5}, {modules: -1}, {modules: null},
    {shade: [1, 0]}, {shade: [null, 1, 0]}, {shade: [0.5, 0.6, -0.1]}, {shade: [0, 0, 0]}]) {
    assert.throws(() => compare([{...a, ...invalid}, ...sample.slice(1)]));
  }
});

test("manual parsing rejects addresses, malformed numbers and incomplete shading", () => {
  for (const fields of [
    ["Straße", "1", "1"], ["", "1", "1"], ["01", "1", "1"], ["1", "", "1"],
    ["1", "4", ""], ["1", "1e2", "1"], ["1", "1.200", "5"], ["1", "-1", "1"],
    ["1", "1", "2.5"], ["1", "2", "1", "50", "", "50"], ["1", "2", "1", "1", "0.5", "0"],
  ]) assert.throws(() => read_row(fields));
});
