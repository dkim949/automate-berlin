"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { providers, sites } = require("../sites.js");
const { group_sites, build_plan, example_ids } = require("../plan.js");

const groups = group_sites(sites, providers);
const all_ids = sites.map(site => site.e_nr);
const plan_for = (ids, topic = "settling") => build_plan(groups, ids, topic);

test("Mitte extract keeps the nine WFS site and operator IDs as strings", () => {
  assert.deepEqual(Object.fromEntries(groups.map(group => [
    group.t_nr, group.sites.map(site => site.e_nr).sort(),
  ])), {
    "1224": ["01010010", "01010170", "01010450", "01010460"],
    "1227": ["01010030", "01010280"],
    "0120": ["01010150", "01010200", "01010250"],
  });
  assert.equal(new Set(sites.map(site => site.url)).size, 9);
  for (const site of sites) {
    assert.match(site.address, / · 101\d{2}$/);
    assert.deepEqual(Object.keys(site).sort(), ["address", "e_nr", "name", "t_nr", "url"]);
    for (const url of [site.url, providers[site.t_nr].policy_url]) {
      assert.match(url, /^https:\/\/[^?#@]+$/);
    }
  }
});

// Compare a single repeated policy topic against asking it once per site.
for (const [name, ids, expected_groups] of [
  ["one site", ["01010010"], 1],
  ["neighbours on Sebastianstraße", ["01010450", "01010460"], 1],
  ["two different providers", ["01010150", "01010030"], 2],
  ["default example", example_ids, 2],
  ["entire sample", all_ids, 3],
]) {
  test(name + " keeps both local questions at every site", () => {
    const plan = plan_for(ids);
    assert.equal(plan.length, expected_groups);
    assert.equal(new Set(plan.map(group => group.policy.key)).size, expected_groups);
    const listed = plan.flatMap(group => group.sites);
    assert.deepEqual(listed.map(site => site.e_nr).sort(), [...ids].sort());
    for (const group of plan) {
      assert.match(group.policy.text, /Eingewöhnung/);
      for (const site of group.sites) {
        assert.equal(site.t_nr, group.t_nr);
        assert.equal(site.questions.length, 2);
        assert.match(site.questions[0].text, /Platz frei\?$/);
        assert.match(site.questions[1].text, /melde ich mein Kind hier an\?$/);
      }
    }
  });
}

test("all 512 subsets preserve membership, separate task keys and stable order", () => {
  for (let mask = 0; mask < 2 ** sites.length; mask++) {
    const ids = all_ids.filter((id, i) => mask & (1 << i));
    const plan = plan_for([...ids].reverse());
    const listed = plan.flatMap(group => group.sites);
    assert.deepEqual(listed.map(site => site.e_nr), ids);
    const provider_ids = new Set(sites.filter(site => ids.includes(site.e_nr)).map(site => site.t_nr));
    assert.deepEqual(plan.map(group => group.t_nr), [...provider_ids]);
    const keys = plan.map(group => group.policy.key)
      .concat(listed.flatMap(site => site.questions.map(question => question.key)));
    assert.equal(new Set(keys).size, provider_ids.size + 2 * ids.length);
  }
});

test("empty, repeated and invalid selections do not invent, duplicate or silently drop a site", () => {
  assert.deepEqual(plan_for([]), []);
  assert.deepEqual(plan_for([...example_ids, ...example_ids]), plan_for(example_ids));
  assert.throws(() => plan_for([...example_ids, "99999999"]), /Unbekannte Kita/);
  assert.throws(() => plan_for([1010010]), /Unbekannte Kita/);
  assert.throws(() => plan_for(example_ids, "toString"), /Thema/);
});

test("group only by ID even with identical labels, addresses and interleaved providers", () => {
  const mock = { "0120": { name: "A" }, "120": { name: "A" } };
  const rows = ["0120", "120", "0120"].map((t_nr, i) => ({
    ...sites[0], e_nr: "0" + i, t_nr,
  }));
  const plan = build_plan(group_sites(rows, mock), ["00", "01", "02"], "meals");
  assert.deepEqual(plan.map(group => group.sites.map(site => site.e_nr)), [["00", "02"], ["01"]]);
});

test("duplicate IDs and unresolved providers block an ambiguous sheet", () => {
  assert.throws(() => group_sites([...sites, { ...sites[0], t_nr: "0120" }], providers), /Kita-Nummer/);
  for (const e_nr of ["", " ", null, 1010010]) {
    assert.throws(() => group_sites([{ ...sites[0], e_nr }], providers), /Kita-Nummer/);
  }
  for (const t_nr of ["", " ", "toString", null, 1224, "120"]) {
    assert.throws(() => group_sites([{ ...sites[0], t_nr }], providers), /Träger/);
  }
});

test("changing topic or provider scope invalidates only the affected policy keys", () => {
  const [gfj, froebel] = plan_for(example_ids);
  const [expanded, unchanged] = plan_for([...example_ids, "01010010"]);
  assert.notEqual(expanded.policy.key, gfj.policy.key);
  assert.deepEqual(unchanged, froebel);
  assert.deepEqual(expanded.sites.slice(1), gfj.sites);
  for (const topic of ["meals", "parents"]) {
    const [changed] = plan_for(example_ids, topic);
    assert.notEqual(changed.policy.text, gfj.policy.text);
    assert.notEqual(changed.policy.key, gfj.policy.key);
    assert.deepEqual(changed.sites, gfj.sites);
  }
});
