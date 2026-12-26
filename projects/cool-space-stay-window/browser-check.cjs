"use strict";

// Optional integration check. Playwright is a developer tool, never loaded by index.html.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

async function exercise(browser, width, height) {
  const context = await browser.newContext({
    offline: true, timezoneId: "America/Los_Angeles", locale: "en-GB", viewport: { width, height }
  });
  const errors = [];
  const requests = [];
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  context.on("request", request => requests.push(request.url()));
  await page.clock.setFixedTime(new Date("2026-12-11T23:15:00Z"));
  await page.goto(pathToFileURL(__dirname + "/index.html").href);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.inputValue("#date"), "2026-12-14");
  assert.equal(await page.locator("article").count(), 8);
  assert.equal(await page.locator(".matched").count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.click("#about");
  assert.equal(await page.isVisible("#sources"), true);
  await page.keyboard.press("Escape");
  await page.click('[data-filter="full"]');
  assert.equal(await page.locator("article").count(), 3);
  await page.click('[data-filter="all"]');
  await page.fill("#date", "2027-07-12");
  assert.match(await page.innerText("#room_7"), /13:00–16:00/);
  assert.match(await page.innerText("#room_7"), /Partial/);
  await page.fill("#date", "2026-12-25");
  assert.match(await page.innerText("#room_7"), /Closure listed/);
  assert.match(await page.innerText("#room_9"), /Holiday hours/);
  await page.fill("#end", "14:00");
  assert.equal(await page.isVisible("#results"), false);
  assert.equal(await page.isVisible("#error"), true);
  await page.fill("#end", "17:00");
  await page.fill("#date", "2026-12-14");

  // Imaginary notice only. Exercise a gap, then an unknown route, then positive input.
  const field = name => page.locator('[name="' + name + '"]');
  await page.click('[data-id="7"]');
  assert.ok(await page.locator("#review").evaluate(dialog => dialog.scrollWidth <= dialog.clientWidth));
  assert.equal(await field("reviewed").inputValue(), "2026-12-12");
  await field("source").selectOption("notice");
  await field("open").fill("13:00");
  await field("close").fill("15:00");
  await field("split").check();
  await field("reopen").fill("14:59");
  await field("reclose").fill("18:00");
  await field("entry").selectOption("yes");
  await field("confirmed").check();
  await page.click(".primary");
  assert.equal(await page.isVisible("#manual_error"), true);
  await field("reopen").fill("15:01");
  await page.click(".primary");
  assert.match(await page.innerText("#room_7"), /Stay not covered/);
  await page.click('[data-id="7"]');
  await field("reopen").fill("15:00");
  await page.click(".primary");
  assert.match(await page.innerText("#room_7"), /Check indoor route/);
  await page.click('[data-id="7"]');
  await field("route").selectOption("yes");
  await page.click(".primary");
  assert.equal(await page.locator(".matched").count(), 1);
  await page.click('[data-filter="checked"]');
  assert.equal(await page.locator("article").count(), 1);
  await page.fill("#date", "2026-12-15");
  assert.equal(await page.locator("article").count(), 0);
  await page.fill("#date", "2026-12-14");
  await page.fill("#end", "18:01");
  assert.equal(await page.locator(".matched").count(), 0);
  await page.fill("#end", "18:00");
  assert.equal(await page.locator(".matched").count(), 1);
  await page.reload();
  assert.equal(await page.locator(".matched").count(), 0);
  assert.equal(await page.locator('[data-filter="checked"] span').innerText(), "0");
  assert.deepEqual(errors, []);
  assert.deepEqual(requests.filter(url => !url.startsWith("file:")), []);
  console.log(width + "×" + height, "offline checks passed,", requests.length, "local requests including reload, no external requests or page errors");
  await context.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    console.log("Chromium", browser.version());
    await exercise(browser, 1280, 900);
    await exercise(browser, 390, 844);
  } finally {
    await browser.close();
  }
})();
