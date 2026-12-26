// Optional development check. Playwright is not needed to open the page or run node --test.
"use strict";
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const entry = pathToFileURL(join(__dirname, "..", "index.html")).href;

/** @param {import("playwright").Browser} browser @param {number} width @returns {Promise<void>} */
async function check(browser, width) {
  const context = await browser.newContext({ offline: true, viewport: { width, height: 768 } });
  const errors = [];
  context.on("request", req => {
    if (!req.url().startsWith("file:")) errors.push(req.url());
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", msg => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.goto(entry);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.ok(await page.locator(".hero img").evaluate(img => img.naturalWidth > 0));
  const cards = page.locator("article");
  const area = page.getByLabel("Projektgebiet");
  const year = page.getByLabel("Projektjahr");
  const request = page.getByLabel("Förderwunsch");
  const total = page.getByLabel("Gesamtkosten");
  const balance = page.locator("#balance");
  assert.match(await page.locator(".notice").innerText(), /2026 geschlossen.*30\.04\.2026.*2027 voraussichtlich.*12\.12\.2026/);
  assert.equal(await cards.count(), 3);
  assert.match(await cards.first().innerText(), /Tegel Süd/);
  assert.match(await cards.first().innerText(), /1\.560,00\s€/);
  assert.equal(await cards.getByText("nicht ausgewiesen").count(), 3);
  await cards.first().locator("summary").click();
  assert.match(await cards.first().innerText(), /CSV Nr. 1 .*Großes Schachspiel/);
  await area.selectOption("Reinickendorf Ost");
  assert.equal(await cards.count(), 2);
  await year.selectOption("2025");
  assert.equal(await cards.count(), 0);
  await page.getByRole("button", { name: "Alle Gebiete und Jahre zeigen" }).click();
  assert.equal(await cards.count(), 3);
  await page.locator('.hero a').click();
  await request.fill("1.500");
  await total.fill("2.200,50");
  assert.match(await balance.innerText(), /700,50\s€/);
  await page.locator("#back").click();
  assert.match(await cards.first().innerText(), /60,00\s€ darunter/);
  await total.fill("1000");
  assert.match(await balance.innerText(), /übersteigt/);
  assert.equal(await page.locator(".difference:visible").count(), 0);
  await request.fill("-50");
  assert.equal(await request.getAttribute("aria-invalid"), "true");
  await request.fill("100,00");
  assert.equal(await page.locator(".difference:visible").count(), 3);
  await year.selectOption("2025");
  for (const name of ["Natur", "Sport", "Feste", "Spiel & Lernen"]) {
    await page.getByRole("button", { name, exact: true }).click();
    assert.equal(await cards.count(), 3);
    assert.equal(await year.inputValue(), "");
    assert.ok(await page.locator(".stamp svg").evaluateAll(icons => icons.every(icon => icon.getBBox().width > 0)));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), name);
    if (name === "Natur") assert.match(await cards.nth(1).innerText(), /0,20\s€ darüber/);
  }
  await request.fill("");
  assert.equal(await page.locator(".difference:visible").count(), 0);
  await page.getByRole("link", { name: "Quellen", exact: true }).click();
  assert.match(page.url(), /#sources$/);
  assert.match(await page.locator("footer").innerText(), /CC BY 4.0/);
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`Offline file smoke passed at ${width}px`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    console.log("Chromium", browser.version());
    for (const width of [1280, 390, 320]) await check(browser, width);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
