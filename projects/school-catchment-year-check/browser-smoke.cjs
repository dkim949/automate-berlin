"use strict";

// Optional verification only. The browser app and node --test do not use Playwright.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright");
const editions = require("./editions.js");

async function smoke(browser) {
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 900 } });
  const errors = [];
  const external = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => {
    if (!request.url().startsWith("file:")) external.push(request.url());
  });
  const entry = pathToFileURL(join(__dirname, "index.html")).href;
  await page.clock.setFixedTime(new Date(2026, 11, 12, 12));
  await page.goto(entry);
  const selector = page.locator("#code");
  assert.equal(await selector.inputValue(), "0101");
  assert.equal(await page.locator("#base path").count(), 36);
  assert.equal(await page.locator("#stale").isVisible(), false);
  assert.equal(await page.locator("form,input,textarea").count(), 0);
  assert.match(await page.locator(".cta").getAttribute("href"), /artikel\.1419606\.php#headline_1_3$/);
  await page.locator("#next").click();
  assert.equal(await selector.inputValue(), "0102");
  await page.locator("#prev").click();
  assert.equal(await selector.inputValue(), "0101");

  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 850 });
    for (const code of new Set([...Object.keys(editions[2026]), ...Object.keys(editions[2027])])) {
      await selector.selectOption(code);
      const older = editions[2026][code];
      const plan = editions[2027][code];
      assert.equal(await page.locator("#old-zone").getAttribute("d"), older || "");
      assert.equal(await page.locator("#new-zone").getAttribute("d"), plan || "");
      assert.equal(await page.locator("#earlier").textContent(), older ? code : "nicht enthalten");
      assert.equal(await page.locator("#plan").textContent(), plan ? code : "nicht enthalten");
      assert.equal(await page.locator(".tag").innerText(), "Planung");
      assert.equal(await page.locator("#verdict").innerText(), !older ? "Nur im Plan für 2027/28" :
        !plan ? "Nur 2026/27 verzeichnet" : "Gleiche Nummer, anderes Gebiet");
      assert(await page.locator(".map").isVisible());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }
    await selector.selectOption("");
    assert.equal(await page.locator("#years").isVisible(), false);
    for (const id of ["#old-zone", "#new-zone"]) assert.equal(await page.locator(id).getAttribute("d"), "");
    await page.locator("summary").click();
    assert.equal(await page.locator("#groups button").count(), 51);
    await page.getByRole("button", { name: "ESB 37 vergleichen" }).click();
    assert.equal(await selector.inputValue(), "0137");
    await page.locator("summary").click();
    assert.equal(page.url(), entry);
  }
  await page.clock.setFixedTime(new Date(2027, 7, 1, 12));
  await page.reload();
  assert(await page.locator("#stale").isVisible());
  await page.route("**/editions.js", route => route.abort());
  await page.reload();
  assert(await selector.isDisabled());
  assert.equal(await page.locator("#verdict").innerText(), "Vergleich nicht verfügbar");
  assert.equal(await page.locator(".map").isVisible(), false);
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log("Offline Chromium", browser.version(), "· 51 codes × 2 widths · missing data and stale cases passed · 0 external requests");
}

(async () => {
  const browser = await chromium.launch();
  try {
    await smoke(browser);
  } finally {
    await browser.close();
  }
})();
