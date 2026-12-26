"use strict";

// Optional integration check. Run separately with Playwright and its Chromium installed.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { resolve } = require("node:path");

/** @returns {Promise<void>} */
async function verify() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ offline: true });
    const unexpected = [];
    context.on("request", request => {
      if (!request.url().startsWith("file:")) unexpected.push(request.url());
    });
    const page = await context.newPage();
    page.on("pageerror", error => unexpected.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") unexpected.push(message.text());
    });
    page.setDefaultTimeout(4000);
    const select = (field, value) => page.check('input[name="' + field + '"][value="' + value + '"]');
    const chosen = field => page.locator('input[name="' + field + '"]:checked').inputValue();
    const unknown_count = () => page.locator('input[value="unknown"]:checked').count();
    const close = () => page.keyboard.press("Escape");

    await page.goto(pathToFileURL(resolve(__dirname, "index.html")).href);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    assert.equal(await page.locator(".lead").count(), 4);
    assert.equal(await unknown_count(), 6);
    await page.click("#compare-all");
    assert.match(await page.innerText("dialog"), /Brandschutztüren/);
    assert.match(await page.innerText("dialog"), /6–14 Jahre/);
    await close();
    await page.focus('input[name="help"][value="unknown"]');
    await page.keyboard.press("ArrowLeft");
    assert.equal(await chosen("help"), "no");
    await select("help", "yes");
    await select("entrance", "yes");
    assert.equal(await chosen("approach"), "unknown");
    assert.equal(await chosen("inside"), "unknown");
    await page.click("#questions");
    assert.equal(await page.locator("dialog li").count(), 4);
    await page.click("dialog .secondary");
    assert.match(await page.innerText("#dialog-title"), /Quellen/);
    await close();
    await page.locator(".lead").nth(1).click();
    assert.equal(await unknown_count(), 6);
    await select("inside", "no");
    await page.click("#compare-all");
    const results = page.locator(".result");
    assert.equal(await results.count(), 4);
    assert.match(await results.nth(1).innerText(), /Nein · Innenräume/);
    assert.match(await results.nth(0).innerText(), /4 offen/);
    await results.first().click();
    assert.equal(await chosen("entrance"), "yes");
    for (const field of ["age", "time", "approach", "inside"]) await select(field, "yes");
    assert.match(await page.innerText(".lead[aria-pressed=true]"), /Passt laut Eingabe/);
    await page.click("#questions");
    assert.equal(await page.locator("dialog li").count(), 0);
    assert.match(await page.innerText("dialog"), /keine Buchung/);
    await close();
    await select("time", "unknown");
    assert.match(await page.innerText("#progress"), /1 von 6 offen/);
    await page.reload();
    assert.equal(await unknown_count(), 6);

    for (const width of [320, 390, 768, 841, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const lead of await page.locator(".lead").all()) {
        await lead.click();
        assert.equal(await page.innerText("#name"), await lead.locator("strong").innerText());
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "overflow at " + width);
      }
      await page.click("#sources");
      assert.equal(await page.locator("dialog a").count(), 12);
      assert.equal(await page.locator("dialog").evaluate(node => node.scrollWidth <= node.clientWidth), true);
      await close();
    }
    assert.deepEqual(unexpected, []);
    console.log("Chromium " + browser.version() + " offline · file:// · all four leads · five widths · no external page requests or errors");
  } finally {
    await browser.close();
  }
}

verify().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
