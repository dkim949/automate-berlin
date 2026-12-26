"use strict";

// Optional smoke test using an existing Playwright Chromium installation.
const { chromium } = require("playwright-core");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const assert = require("node:assert/strict");

async function run() {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({
      offline: true, timezoneId: "America/New_York", viewport: { width: 1280, height: 900 }
    });
    const files = [];
    const errors = [];
    context.on("request", request => files.push(request.url()));
    const page = await context.newPage();
    page.setDefaultTimeout(3000);
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => {
      if (message.type() === "error") errors.push(message.text());
    });
    page.on("requestfailed", request => errors.push(request.url()));
    await page.clock.install({ time: new Date("2026-12-12T22:59:00Z") });
    await page.goto(pathToFileURL(join(__dirname, "index.html")).href);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    const select = (id, value) => page.selectOption("#" + id, value);
    const slot = key => page.getByRole("button", { name: "Angebot " + key, exact: true }).click();
    const verdict = async (state, count) => {
      assert.equal(await page.getAttribute("#result", "data-state"), state);
      assert.equal(await page.innerText("#count"), count + " / 3");
    };

    await verdict("unknown", 0);
    for (const [example, state] of Object.entries({
      open: "zero", discount: "discount", child: "partial", individual: "unknown",
      home: "zero", booking: "paid", conflict: "unknown"
    })) {
      await select("example", example);
      assert.match(await page.innerText("#ticket_id"), /fiktives beispiel/i);
      await verdict(state, 0);
    }
    await slot("A");
    assert.equal(await page.locator("input:checked").inputValue(), "");
    await select("activity", "berlin");
    await page.getByText("0 €", { exact: true }).click();
    await select("scope", "person");
    await select("fees", "none");
    await select("source", "confirmed");
    await verdict("unknown", 0);
    await select("coverage", "each");
    assert.equal(await page.inputValue("#source"), "");
    await select("source", "confirmed");
    await verdict("zero", 1);

    await slot("B");
    assert.equal(await page.locator("input:checked").inputValue(), "");
    await verdict("unknown", 1);
    await select("activity", "berlin");
    await page.getByText("0 €", { exact: true }).click();
    await select("scope", "household");
    await select("coverage", "whole");
    await select("fees", "none");
    await select("source", "confirmed");
    await verdict("zero", 2);
    await select("scope", "person");
    assert.equal(await page.inputValue("#coverage"), "");
    await verdict("unknown", 1);
    await select("fees", "order");
    await verdict("paid", 1);
    await slot("C");
    await select("activity", "outside");
    await verdict("excluded", 1);
    await page.click("#clear");
    await verdict("unknown", 1);

    for (const width of [320, 375, 480, 768, 940, 1280]) {
      await page.setViewportSize({ width, height: 820 });
      await select("example", "home");
      await verdict("zero", 1);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, String(width));
      if (width === 375) {
        await page.click(".jump");
        assert.ok(await page.locator("#result").evaluate(el => el.getBoundingClientRect().top < innerHeight));
      }
    }

    await slot("A");
    await verdict("zero", 1);
    await page.clock.fastForward(80000);
    await verdict("unknown", 0);
    assert.match(await page.innerText("#day"), /13\.12\.2026/);
    assert.equal(await page.inputValue("#source"), "");
    await select("source", "confirmed");
    await verdict("zero", 1);
    await page.reload();
    await verdict("unknown", 0);
    assert.equal(await page.inputValue("#activity"), "");
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(files.filter(url => !url.startsWith("file:")), []);
    console.log("Chromium", browser.version(), "offline OK. Local files:", [...new Set(files.map(url => url.split("/").pop()))]);
    console.log("7 examples, slots A/B/C, changed terms, reset, 6 viewport widths, midnight, reload. No external requests or page errors.");
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
