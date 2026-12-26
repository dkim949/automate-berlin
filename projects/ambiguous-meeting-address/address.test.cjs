"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parse_query, compare, group_url, read_collection, load_addresses } = require("./address.js");
const rows = require("./demo.js");

const street = "Wolkenbrückstraße";
const plain = [0, 1, 2];
// Expected indices identify distinct fixture points, including two with the same PLZ.
for (const [name, road, house, plz, indices] of [
  ["plain number excludes all suffixes", street, "36", "", plain],
  ["capital sharp S", "WOLKENBRÜCKSTRAẞE", "36", "", plain],
  ["ASCII transliteration", "Wolkenbrueckstrasse", "36", "", plain],
  ["decomposed umlaut", street.normalize("NFD"), "36", "", plain],
  ["abbreviation with punctuation", "Wolkenbrückstr.", "36", "", plain],
  ["spaced abbreviation", "  Wolkenbrück   Str ", "36", "", plain],
  ["padded number", street, " 036 ", "", plain],
  ["known postcode narrows plain matches", street, "36", " 12472 ", [1]],
  ["unmatched postcode never falls back", street, "36", "11111", []],
  ["lowercase suffix", street, "36a", "", [3, 4]],
  ["separated suffix and postcode", street, "36 A", "10218", [3]],
  ["suffix B is distinct from A", street, "36b", "", [5]],
  ["suffix and postcode conflict", street, "36B", "10218", []],
  ["unknown suffix never falls back", street, "36Z", "", []],
  ["missing suffix never matches a suffixed point", street, "37", "", []],
  ["suffix required for 37A", street, "37a", "", [6]],
  ["last two digits alone cannot match", street, "136", "", []],
  ["street prefix cannot match", "Wolkenbrück", "36", "", []],
  ["umlaut cannot simply disappear", "Wolkenbruckstrasse", "36", "", []],
  ["same postcode can remain ambiguous", "am   moewenbogen", "8", "13584", [7, 8]],
]) {
  test(name, () => {
    const result = compare(rows, parse_query(road, house, plz));
    assert.deepEqual(result.matches, indices.map(i => rows[i]));
  });
}

for (const [name, road, house, plz] of [
  ["blank street", " ", "36", ""],
  ["missing number", street, "", ""],
  ["zero", street, "0", ""],
  ["number range", street, "36–38", ""],
  ["subdivision", street, "36/1", ""],
  ["double suffix", street, "36ab", ""],
  ["short postcode", street, "36", "1247"],
  ["nonnumeric postcode", street, "36", "1247Z"],
]) {
  test("reject " + name, () => assert.throws(() => parse_query(road, house, plz)));
}

test("alternatives stay separate and respect the selected postcode", () => {
  assert.deepEqual(compare(rows, parse_query(street, "36", "10218")), {
    matches: [rows[0]], before_postcode: 3, alternatives: ["36A"]
  });
  assert.deepEqual(compare(rows, parse_query(street, "37", "")).alternatives, ["37A"]);
});

test("German spelling collisions keep both original names for inspection", () => {
  const alias = { ...rows[0], street: "Wolkenbrueckstrasse" };
  const result = compare([rows[0], alias], parse_query(street, "36", "10218"));
  assert.deepEqual(result.matches, [rows[0], alias]);
});

test("hundreds share an ending group without including house zero", () => {
  const filter = new URL(group_url(100)).searchParams.get("CQL_FILTER");
  assert.equal(filter, "hnr IN (100,200,300,400,500,600,700,800,900)");
  for (const invalid of [0, 1000, -1, 1.1, "36"]) assert.throws(() => group_url(invalid));
});

const point = {
  type: "Feature", id: "synthetic.1",
  properties: { str_name: street, hnr: 36, hnr_zusatz: null, plz: "10218",
    bez_name: "Nordbogen", ort_name: "Birkenkai" }
};
const collection = (...features) => ({
  type: "FeatureCollection", numberMatched: features.length, numberReturned: features.length, features
});

for (const [name, data] of [
  ["invalid envelope", { features: [] }],
  ["truncated page", { ...collection(point), numberMatched: 2 }],
  ["wrong return count", { ...collection(point), numberReturned: 0 }],
  ["inconsistent total", { ...collection(point), totalFeatures: 2 }],
  ["unknown total", { ...collection(point), numberMatched: "unknown" }],
  ["next page", { ...collection(point), links: [{ rel: "next" }] }],
  ["invalid link list", { ...collection(point), links: "next" }],
  ["duplicate point", collection(point, point)],
]) {
  test("reject WFS " + name, () => assert.throws(() => read_collection(data, 36)));
}

for (const [field, value] of Object.entries({
  hnr: 37, hnr_zusatz: undefined, str_name: "", plz: "1234", bez_name: null, ort_name: " "
})) {
  test("reject invalid WFS " + field + " even beside a valid match", () => {
    const broken = { ...point, id: "synthetic.2", properties: { ...point.properties, [field]: value } };
    assert.throws(() => read_collection(collection(point, broken), 36));
  });
}

test("only the shared number group leaves the browser and exact numbers are filtered locally", async () => {
  const query = parse_query(street, "36a", "10218");
  const extra = { ...point, id: "synthetic.2", properties: { ...point.properties, hnr: 136 } };
  const suffix = { ...point, id: "synthetic.3", properties: { ...point.properties, hnr_zusatz: "a" } };
  const calls = [];
  const result = await load_addresses(query.number, async (url, options) => {
    calls.push({ url, options });
    return { ok: true, json: async () => collection(point, extra, suffix) };
  });
  assert.deepEqual(result, [rows[0], rows[3]]);
  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  assert.equal(url, group_url(936));
  assert.equal(new URL(url).searchParams.get("CQL_FILTER"), "hnr IN (36,136,236,336,436,536,636,736,836,936)");
  assert.ok(!decodeURIComponent(url).includes(query.street) && !url.includes(query.postcode));
  assert.equal(options.body, undefined);
  assert.equal(options.credentials, "omit");
  assert.equal(options.cache, "no-store");
  assert.equal(options.referrerPolicy, "no-referrer");
  assert.equal(options.redirect, "error");
  assert.ok(options.signal instanceof AbortSignal);
});

test("a complete empty response is distinct from failure", async () => {
  assert.deepEqual(await load_addresses(36, async () => ({ ok: true, json: collection })), []);
});

for (const [name, request] of [
  ["HTTP failure", async () => ({ ok: false, json: collection })],
  ["XML exception", async () => ({ ok: true, json: () => JSON.parse("<Exception/>") })],
  ["timeout", async () => { throw new Error("timeout"); }],
]) {
  test(name + " cannot become an empty result", async () => {
    await assert.rejects(load_addresses(36, request), /Adressdienst/);
  });
}
