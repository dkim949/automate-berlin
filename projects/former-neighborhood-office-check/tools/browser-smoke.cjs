"use strict";

// Optional verification only. The site and node --test do not load Playwright.
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { areas, checked_on, review_on, directory, tiergarten, listings } = require("../check.js");

async function smoke() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true });
    page.setDefaultTimeout(3000);
    const problems = [];
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") problems.push(message.text());
    });
    page.on("request", request => {
      if (!request.url().startsWith("file:")) problems.push(request.url());
    });
    await page.clock.setFixedTime(new Date(checked_on + "T12:00:00Z"));
    await page.goto(pathToFileURL(resolve(__dirname, "../index.html")).href);
    const query = page.locator("#query");
    const route = () => page.locator("#primary").getAttribute("href");
    const choose = name => page.getByRole("button", { name, exact: true }).click();

    assert.equal(await route(), tiergarten);
    for (const area of areas) {
      await choose(area.name);
      assert.equal(await page.locator("#title").innerText(), area.name);
      assert.equal(await page.locator("#end").getAttribute("datetime"), area.end);
      if (area.layer === "current") {
        assert.equal(await route(), directory + "#" + listings.get(area.id));
      } else {
        assert.equal(await route(), area.id === "QM0102" ? tiergarten : directory);
      }
      await page.locator("summary").click();
      const source = new URL(await page.locator("#references a").first().getAttribute("href"));
      assert.equal(source.searchParams.get("resourceId").split(".")[1], area.id);
    }

    await query.fill("Moabit");
    assert.equal(await route(), directory);
    await choose("Moabit West (früher)");
    assert.equal(await page.locator("#badge").innerText(), "Grenze geändert");
    assert.equal(await page.locator("#secondary").getAttribute("href"), directory);
    await query.fill("Beusselstrasse");
    assert.equal(await route(), directory + "#c3523");
    await query.fill("Teil Beusselstraße");
    assert.equal(await route(), directory);
    await query.fill("Badstraße/Pankstraße");
    assert.equal(await route(), directory);
    assert.ok(await page.locator("#period").isHidden());
    assert.ok(await page.locator("#secondary").isHidden());
    await page.locator("#clear").click();
    assert.equal(await page.locator("#choices button").count(), 10);
    await choose("Quellen & Stand");
    assert.ok(await page.locator("dialog").isVisible());
    await page.keyboard.press("Escape");
    assert.ok(await page.locator("dialog").isHidden());

    await choose("Sparrplatz");
    await page.setViewportSize({ width: 390, height: 844 });
    await choose("Gebiet wechseln");
    await choose("Badstraße");
    assert.equal(await route(), directory + "#c9898");
    for (const width of [320, 390, 768, 900, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const area of areas) {
        await query.fill(area.name);
        assert.ok(await page.evaluate(() => document.body.scrollWidth <= window.innerWidth),
          "Overflow at " + width + " for " + area.name);
      }
    }

    await query.fill("QM Badstr.");
    assert.equal(await route(), directory + "#c9898");
    await page.clock.setFixedTime(new Date(review_on + "T12:00:00Z"));
    await page.evaluate(() => window.dispatchEvent(new Event("pageshow")));
    assert.equal(await route(), directory);
    assert.equal(await page.locator("#result").getAttribute("data-state"), "check");
    await query.fill("Magdeburger Platz");
    assert.equal(await route(), directory);
    assert.equal(await page.locator("#result").getAttribute("data-state"), "former");
    assert.deepEqual(problems, []);
    console.log("Offline file smoke passed in Chromium", browser.version());
  } finally {
    await browser.close();
  }
}

smoke().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
