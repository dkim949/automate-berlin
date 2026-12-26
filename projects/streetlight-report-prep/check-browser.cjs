"use strict";

// Optional integration check. Use an existing Playwright + Chromium installation.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright");

async function check_page(browser, width) {
  const context = await browser.newContext({ offline: true, viewport: { width, height: 850 } });
  const errors = [];
  const external = [];
  context.on("request", request => {
    if (!request.url().startsWith("file:")) external.push(request.url());
  });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => {
    if (message.type() === "error") errors.push(message.text());
  });
  const url = pathToFileURL(join(__dirname, "index.html")).href;
  await page.goto(url);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.isDisabled("#select_text"), true);
  assert.equal(await page.locator("form").count(), 0);

  const selected_text = async () => {
    await page.click("#select_text");
    return page.evaluate(() => window.getSelection().toString());
  };
  await page.fill("#street", "Rudower Straße");
  await page.fill("#district", "Buckow");
  await page.fill("#detail", "am fiktiven Beispielplatz");
  await page.check('[value="pole"]');
  await page.locator("#number").pressSequentially("0148");
  await page.selectOption("#fault", "dark");
  assert.match(await page.innerText("#match"), /Möglicher Treffer.*148/);
  assert.equal(await page.isDisabled("#select_text"), true);
  assert.doesNotMatch(await page.innerText("#paper"), /148/);
  await page.check("#confirmed");
  if (width <= 880) await page.click("#jump");
  const text = await selected_text();
  assert.match(text, /Rudower Straße, am fiktiven Beispielplatz, Berlin-Buckow/);
  assert.match(text, /Nummer am Lichtmast\s+0148/);
  assert.doesNotMatch(text, /03809|ungeprüft/);
  assert.match(text, /Dunkelheit/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);

  for (const [field, value] of [
    ["#number", "149"], ["#detail", "Test <b>Nord</b>"], ["#street", "Beispielweg"], ["#district", "Testort"],
  ]) {
    await page.fill(field, value);
    assert.equal(await page.isChecked("#confirmed"), false);
    assert.equal(await page.isDisabled("#select_text"), true);
    await page.check("#confirmed");
  }
  assert.match(await page.innerText("#match"), /Kein Treffer/);
  const manual = await selected_text();
  assert.match(manual, /Test <b>Nord<\/b>/);
  assert.doesNotMatch(manual, /Nummer|149/);

  await page.fill("#street", "Rudower Straße");
  await page.fill("#district", "Buckow");
  await page.check("#confirmed");
  assert.match(await selected_text(), /149/);
  for (const source of ["cabinet", "unsure"]) {
    await page.check(`[value="${source}"]`);
    assert.equal(await page.isHidden("#number"), true);
    assert.equal(await page.inputValue("#number"), "");
    assert.equal(await page.isDisabled("#select_text"), true);
    await page.check("#confirmed");
    assert.doesNotMatch(await selected_text(), /Nummer|149/);
  }
  const link = page.locator("a");
  assert.equal(await link.getAttribute("href"), "https://service.berlin.de/dienstleistung/326527/");
  assert.match(await link.getAttribute("rel"), /noreferrer/);
  assert.equal(page.url(), url);

  await page.click("#reset");
  assert.equal(await page.locator("input:checked").count(), 0);
  assert.equal(await page.isDisabled("#select_text"), true);
  for (const field of ["street", "district", "detail", "number", "fault"]) {
    assert.equal(await page.inputValue("#" + field), "");
  }
  await page.fill("#street", "Beispielweg");
  await page.reload();
  assert.equal(await page.inputValue("#street"), "");
  await context.close();
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(`PASS ${width}px · file:// offline · 0 non-file requests · 0 browser errors`);
}

async function run() {
  const browser = await chromium.launch({ args: ["--disable-background-networking"] });
  try {
    console.log("Chromium", browser.version());
    for (const width of [1366, 393, 320]) await check_page(browser, width);
  } finally {
    await browser.close();
  }
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
