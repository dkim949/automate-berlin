"use strict";

// Optional integration check. Run explicitly with an existing Playwright installation.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright");

async function run() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({ offline: true, locale: "de-DE", timezoneId: "Europe/Berlin" });
    const page = await context.newPage();
    const errors = [];
    const requests = [];
    context.on("request", request => requests.push(request.url()));
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.clock.setFixedTime(new Date("2026-12-12T12:00:00Z"));
    await page.goto(pathToFileURL(join(__dirname, "index.html")).href);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    const verdict = () => page.locator("#verdict").innerText();
    assert.equal(await verdict(), "Termin nicht aufgeführt");
    assert.match(await page.locator("#stamp").innerText(), /Beispielangebot.*14669.*12\.12\.2026/);
    await page.click("#help");
    assert.equal(await page.locator("dialog").isVisible(), true);
    await page.keyboard.press("Escape");
    assert.equal(await page.locator("dialog").isVisible(), false);

    const ids = await page.locator("#listing option").evaluateAll(options => options.map(o => o.value));
    assert.equal(ids.length, 10);
    for (const id of ids) {
      await page.selectOption("#listing", id);
      assert.ok((await page.locator("#source").getAttribute("href")).endsWith("/detail/" + id));
      assert.ok(await page.locator("#sessions li").count());
    }
    await page.click("#reset-offer");
    assert.equal(await verdict(), "Angaben fehlen");
    assert.equal(await page.locator("#example").isVisible(), false);
    await page.selectOption("#listing", "19004");
    for (const key of ["title", "provider", "audience"]) {
      await page.fill("#ad-" + key, await page.locator("#ref-" + key).innerText());
    }
    await page.fill("#ad-start", "2027-03-01");
    await page.fill("#ad-end", "2027-03-05");
    assert.equal(await verdict(), "Angaben stimmen im Eintrag überein");
    await page.selectOption("#listing", "19001");
    assert.equal(await verdict(), "Kursangaben weichen ab");
    await page.fill("#ad-end", "2027-04-30");
    assert.equal(await verdict(), "Termin nicht aufgeführt");

    await page.click("#custom");
    assert.equal(await verdict(), "Eingaben prüfen");
    for (const key of ["title", "provider", "audience"]) {
      await page.fill("#manual-" + key, "Test " + key);
      await page.fill("#ad-" + key, "Test " + key);
    }
    await page.fill("#ref-id", "999999");
    await page.fill("#ref-checked", "2026-12-12");
    await page.fill("#ref-start", "2027-01-01");
    await page.fill("#ref-end", "2027-12-31");
    assert.equal(await verdict(), "Kein konkreter Termin im Eintrag");
    await page.fill("#ref-dates", "01.03.2027 - 30.04.2027");
    await page.click("summary");
    await page.fill("#ad-group", "A");
    assert.equal(await verdict(), "Angaben fehlen");
    await page.fill("#entry-group", "B");
    assert.equal(await verdict(), "Kursangaben weichen ab");
    await page.fill("#entry-group", "A");
    assert.equal(await verdict(), "Angaben stimmen im Eintrag überein");
    await page.fill("#ref-dates", "01.03.2027 - 30.04.2027\nxx");
    assert.equal(await verdict(), "Eingaben prüfen");
    await page.click(".primary");
    assert.ok(page.url().endsWith("#result"));

    for (const width of [320, 390, 768, 1280]) {
      await page.setViewportSize({ width, height: 844 });
      for (const panel of ["#sample", "#manual"]) {
        await page.click("#custom");
        assert.equal(await page.locator(panel).isVisible(), true);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, "overflow at " + width);
      }
    }
    await page.click("#demo");
    assert.equal(await verdict(), "Termin nicht aufgeführt");
    assert.deepEqual(errors, []);
    assert.deepEqual(requests.filter(url => !url.startsWith("file:")), []);
    console.log("Chromium", browser.version(), "offline · 10 listings · manual entry · 4 widths ·",
      requests.length, "local requests · 0 external requests · 0 page/console errors");
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
