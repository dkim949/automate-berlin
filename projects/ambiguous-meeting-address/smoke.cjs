"use strict";

// Optional browser check. Only --live allows one real public WFS request.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { group_url } = require("./address.js");

async function smoke() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: {width: 390, height: 844} });
    page.setDefaultTimeout(5000);
    const errors = [];
    const requests = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (!request.url().startsWith("file:")) requests.push(request.url());
    });
    const field = id => page.locator("#" + id);
    const submit = () => page.getByRole("button", {name: "Prüfen", exact: true}).click();
    const results = page.locator(".address");
    const count = async n => assert.equal(await results.count(), n);
    const fits = async () => assert.ok(await page.evaluate(() =>
      document.documentElement.scrollWidth <= window.innerWidth));

    await page.context().setOffline(true);
    await page.goto(pathToFileURL(__dirname + "/index.html").href);
    await count(3);
    await fits();
    assert.equal(await field("postcode").inputValue(), "");
    await page.getByRole("button", {name: /Mit PLZ 12472/}).click();
    await count(1);
    assert.match(await results.innerText(), /Sonnenwerder/);
    await field("house").fill("36 a");
    assert.ok(await field("result").isHidden());
    await submit();
    await count(1);
    assert.match(await results.innerText(), /36A/);
    await field("postcode").fill("13584");
    await submit();
    await count(0);
    assert.match(await field("heading").innerText(), /PLZ passt nicht/);
    await field("street").fill("Am Moewenbogen");
    await field("house").fill("8");
    await submit();
    await count(2);
    assert.match(await field("advice").innerText(), /PLZ ist gleich/);
    await field("live").click();
    await field("example").click();
    await field("house").fill("36–38");
    await submit();
    assert.match(await field("heading").innerText(), /Eingabe prüfen/);
    assert.deepEqual(requests, []);
    console.log("PASS mobile: 3 → 1 → 36A → mismatch → 2 sharing one PLZ, invalid input, no network");

    const url = group_url(36);
    let simulated;
    let allow_live = false;
    await page.route(/^https?:/, route => {
      if (route.request().url() !== url) return route.abort();
      if (simulated) return Promise.resolve(simulated).then(response => route.fulfill({
        ...response, headers: {"Access-Control-Allow-Origin": "*"}
      }));
      if (!allow_live) return route.abort();
      allow_live = false;
      return route.continue();
    });
    await page.context().setOffline(false);
    const empty = {type: "FeatureCollection", features: [], numberMatched: 0, numberReturned: 0};
    for (const [response, kind, expected] of [
      [{json: empty}, "none", /Keine Daten/],
      [{json: {...empty, numberMatched: 1}}, "error", /unvollständig/],
      [{status: 503, body: ""}, "error", /später erneut/]
    ]) {
      await field("demo").click();
      await field("live").click();
      await field("example").click();
      simulated = response;
      await submit();
      await page.locator(`#result[data-kind="${kind}"]`).waitFor();
      await count(0);
      assert.match(await field("result").innerText(), expected);
    }
    assert.deepEqual(requests, [url, url, url]);
    console.log("PASS intercepted WFS: empty, incomplete and HTTP 503");

    // Hold a response until the resident has changed the query.
    let release;
    simulated = new Promise(resolve => { release = resolve; });
    const pending = page.waitForResponse(r => r.url() === url);
    await submit();
    await page.locator('#result[data-kind="loading"]').waitFor();
    await field("house").fill("36A");
    release({json: empty});
    await (await pending).finished();
    await field("house").blur();
    assert.ok(await field("result").isHidden());
    assert.equal(requests.length, 4);
    console.log("PASS late response discarded after editing");

    if (process.argv.includes("--live")) {
      await page.setViewportSize({width: 1200, height: 960});
      await field("house").fill("36");
      await field("street").fill("HAUPTSTR.");
      simulated = null;
      allow_live = true;
      const response = page.waitForResponse(r => r.url() === url, {timeout: 25000});
      await submit();
      const data = await (await response).json();
      assert.equal(data.numberMatched, data.numberReturned);
      await page.locator('#result[data-kind="many"]').waitFor();
      await count(6);
      await fits();
      assert.equal(await field("postcode").inputValue(), "");
      assert.match(await field("source").innerText(), /Adressen Berlin/);
      assert.match(await field("suffixes").innerText(), /36A/);
      await page.getByRole("button", {name: /Mit PLZ 10827/}).click();
      await count(1);
      assert.match(await results.innerText(), /Schöneberg · Bezirk Tempelhof-Schöneberg/);
      await field("house").fill("36a");
      await submit();
      await count(0);
      await field("postcode").fill("");
      await submit();
      await count(2);
      await page.getByRole("button", {name: /Mit PLZ 13591/}).click();
      await count(1);
      assert.match(await results.innerText(), /Staaken · Bezirk Spandau/);
      assert.match(await results.innerText(), /Hauptstraße 36A/);
      assert.deepEqual(requests, Array(5).fill(url));
      console.log("PASS live desktop: 6 → 10827 → mismatch → 2 → 13591, one group GET,", data.numberReturned, "features");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
smoke();
