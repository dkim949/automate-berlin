"use strict";

// One fixed public example. Never read a user address or write the response.
const assert = require("node:assert/strict");
const { wfs_url, read_collection, compare, parse_query } = require("./address.js");

async function check_public_example() {
  const url = wfs_url + "&count=24&CQL_FILTER=str_name%3D%27Hauptstra%C3%9Fe%27%20AND%20hnr%3D36&outputFormat=application/json";
  const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "error" });
  assert.equal(response.status, 200);
  const data = await response.json();
  const addresses = read_collection(data, 36);
  assert.equal(addresses.length, data.numberMatched);
  assert.ok(addresses.every(row => row.street === "Hauptstraße"));

  const plain = compare(addresses, parse_query("Hauptstr.", "36", "")).matches;
  const suffix_a = compare(addresses, parse_query("Hauptstrasse", "36 A", "")).matches;
  const summary = {
    total: addresses.length,
    plain: plain.length,
    postcodes: new Set(plain.map(row => row.postcode)).size,
    with_a: suffix_a.length
  };
  console.log(data.timeStamp, summary);
  // A change needs review. The browser does not assume these counts.
  assert.deepEqual(summary, {total: 13, plain: 6, postcodes: 6, with_a: 2});
}
check_public_example();
