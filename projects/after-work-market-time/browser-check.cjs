"use strict";

// Optional separate smoke check. The app and node --test have no Playwright dependency.
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

async function check_offline() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({offline: true, locale: "de-DE", timezoneId: "Europe/Berlin"});
    page.setDefaultTimeout(4000);
    const errors = [];
    const external = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("request", request => {
      if (!request.url().startsWith("file:")) external.push(request.url());
    });
    await page.goto(new URL("index.html", pathToFileURL(__filename)).href);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert.ok(await page.locator("img").evaluate(img => img.naturalWidth > 0));
    const fits = () => page.locator(".fits h3").allTextContents();
    const badges = () => page.locator(".badge").allTextContents();
    const submit = () => page.click("button[type=submit]");
    const add = async (name, closes, status) => {
      await page.click("#add");
      await page.fill("#name", name);
      await page.fill("#opens", "12:00");
      await page.fill("#closes", closes);
      await page.selectOption("#status", status);
      await submit();
    };
    await page.fill("#date", "2026-12-17");
    assert.deepEqual(await badges(), ["✓ 45 Min. Puffer", "✓ 15 Min. Puffer", "15 Min. zu wenig"]);
    await page.click("#more");
    assert.equal(await page.inputValue("#duration"), "35");
    await page.click("#less");
    await page.click("#sources");
    await page.click("#guide button");
    await page.click("#manual");
    assert.equal(await page.locator("article").count(), 0);

    await add("A", "18:00", "regular");
    await add("B", "18:30", "dated");
    await add("C", "21:00", "unknown");
    assert.deepEqual(await fits(), ["B", "A"]);
    assert.match(await page.textContent("#advice"), /B passt\. Auch A ist eine Alternative/);
    await page.fill("#arrival", "17:30");
    assert.equal((await badges())[1], "✓ 0 Min. Puffer");
    await page.fill("#arrival", "17:31");
    assert.deepEqual(await fits(), ["B"]);
    await page.fill("#arrival", "18:30");
    assert.deepEqual(await fits(), []);
    await page.fill("#arrival", "17:15");
    await page.fill("#duration", "0");
    assert.equal(await page.isVisible("#warning"), true);
    assert.deepEqual(await fits(), []);
    await page.fill("#duration", "30");
    await page.click('[aria-label="B bearbeiten"]');
    await page.fill("#closes", "09:00");
    assert.equal(await page.inputValue("#status"), "unknown");
    await page.selectOption("#status", "regular");
    await submit();
    assert.ok(await page.textContent("#form-error"));
    await page.click("#cancel");

    await page.setViewportSize({width: 390, height: 844});
    await page.fill("#date", "2026-12-25");
    assert.deepEqual(await badges(), ["Ungeprüft", "Ungeprüft", "Ungeprüft"]);
    await page.click('[aria-label="A bearbeiten"]');
    assert.equal(await page.isDisabled('option[value="regular"]'), true);
    await page.selectOption("#status", "cancelled");
    await submit();
    assert.deepEqual(await fits(), []);
    await add("D", "19:00", "dated");
    assert.deepEqual(await fits(), ["D"]);
    await page.click("#demo");
    assert.deepEqual(await fits(), []);
    await page.click("#manual");
    assert.deepEqual(await fits(), ["D"]);
    await page.fill("#date", "2026-12-17");
    assert.deepEqual(await fits(), []);
    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({width, height: 844});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await page.reload();
    await page.click("#manual");
    assert.equal(await page.locator("article").count(), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log("Chromium", browser.version(), "offline file:// checks passed. No external requests or page errors.");
  } finally {
    await browser.close();
  }
}

check_offline().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
