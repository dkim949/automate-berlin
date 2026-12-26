// Optional local smoke check. No dev server, package installation or internet required.
const assert = require("node:assert/strict");
const { join } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { checked_on } = require("../guide.js");

const entry = pathToFileURL(join(__dirname, "..", "index.html")).href;
const hosts = ["www.berlin.de", "www.bvg.de", "sbahn.berlin", "www.bahn.de"];

async function check_page(browser, width, language) {
  const page = await browser.newPage({ offline: true, viewport: { width, height: 800 } });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (request) => {
    if (!request.url().startsWith("file:")) errors.push(request.url());
  });
  page.on("requestfailed", (request) => errors.push(request.url()));
  await page.clock.setFixedTime(new Date(checked_on));
  await page.goto(entry);
  assert.equal(await page.isVisible("#stale"), false);
  assert.ok(await page.evaluate(() => [...document.images].every((img) => img.naturalWidth > 0)));
  await page.click("button[lang=" + language + "]");
  assert.equal(await page.getAttribute("html", "lang"), language);
  const choices = page.getByRole("checkbox");
  assert.equal(await choices.count(), 4);
  for (let mask = 0; mask < 16; mask++) {
    for (let i = 0; i < 4; i++) await choices.nth(i).setChecked(Boolean(mask & (1 << i)));
    const expected = hosts.filter((_, i) => mask & (1 << i)).sort();
    const actual = await page.locator("#list a").evaluateAll((links) => links.map((a) => a.hostname));
    assert.deepEqual(actual.sort(), expected, "office set for mask " + mask);
    assert.equal(await page.isVisible("#blank"), mask === 0);
    assert.equal(await page.isVisible("#follow-up"), Boolean(mask & 1));
    assert.equal(await page.isVisible("#reset"), mask !== 0);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
  }
  await page.click("#reset");
  assert.equal(await page.locator("input:checked").count(), 0);
  await page.keyboard.press("Space");
  assert.equal(await page.isVisible("#follow-up"), true);
  await page.click("#reset");
  await page.click("#example");
  await page.click(language === "de" ? "button[lang=en]" : "button[lang=de]");
  assert.deepEqual(await page.locator("#list h3").allTextContents(), ["S-Bahn Berlin", "Zentrales Fundbüro Berlin"]);
  assert.equal(await page.locator("input:checked").count(), 2);
  await page.click("#help summary");
  await page.click("footer summary");
  assert.equal(await page.locator("#sources a:visible").count(), 4);
  assert.equal(await page.locator("a[target=_blank]:not([rel~=noreferrer])").count(), 0);
  await page.clock.setFixedTime(new Date(Date.parse(checked_on) + 32 * 86400000));
  await page.reload();
  assert.ok(await page.isVisible("#stale"));
  assert.equal(await page.isVisible("#blank"), true);
  assert.deepEqual(errors, []);
  await page.close();
  console.log(width, language, "OK, 16 selections, reset, keyboard, example, language, sources, stale, offline");
}

async function run() {
  const browser = await chromium.launch();
  try {
    console.log("Chromium", browser.version());
    for (const [width, language] of [[1280, "en"], [390, "de"], [320, "en"]]) {
      await check_page(browser, width, language);
    }
  } finally {
    await browser.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
