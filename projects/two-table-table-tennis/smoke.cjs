// Optional browser test. Uses an already installed Playwright and Chromium.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");

/** @returns {Promise<void>} */
async function smoke() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 1200, height: 900}});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    await page.goto(pathToFileURL(join(__dirname, "index.html")).href);
    const area = page.getByLabel("Ortsteil");
    const names = page.locator("article h3");
    const swap = page.getByRole("button", {name: "Tauschen"});
    const count = page.locator(".quantity a");
    const dahlem = ["Stewardstraße", "Thielpark und Triestpark"];
    assert.deepEqual(await names.allTextContents(), dahlem);
    assert.deepEqual(await count.allTextContents(), ["2 Platten laut Bezirk ↗", "2 Platten laut Bezirk ↗"]);
    assert.match(await count.last().getAttribute("href"), /artikel\.92680\.php#Dahlem$/);
    assert.match(await page.locator(".access").last().innerText(), /unklar/);
    assert.match(await page.locator("aside").innerText(), /Erwachsene/);
    if (process.argv.includes("--screenshot")) {
      await page.screenshot({path: join(__dirname, "dahlem.jpg"), type: "jpeg", quality: 82, fullPage: true});
    }
    await swap.click();
    assert.deepEqual(await names.allTextContents(), [...dahlem].reverse());
    await area.selectOption("Lankwitz");
    assert.deepEqual(await names.allTextContents(), ["Gemeindepark Lankwitz", "Kein zweiter Ort belegt"]);
    assert.equal(await swap.isVisible(), false);
    await page.setViewportSize({width: 390, height: 844});
    await area.selectOption("Steglitz");
    await page.locator("summary").click();
    assert.match(await page.locator("#excluded").innerText(), /Stadtpark Steglitz.*widersprüchliche/);
    await page.getByLabel("Plan B wählen").selectOption("268");
    assert.deepEqual(await names.allTextContents(), ["Lenbachstraße 10", "Külzer Straße 3"]);
    await area.selectOption("Lichterfelde");
    await page.getByLabel("Treffpunkt wählen").selectOption("130");
    assert.equal(await names.first().innerText(), "Johann-Baptist-Gradl-Grünanlage");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await area.selectOption("Zehlendorf");
    await page.getByText("12", {exact: true}).click();
    assert.deepEqual(await names.allTextContents(), ["Breitensteinweg", "Kein zweiter Ort belegt"]);
    assert.match(await count.innerText(), /3 Platten/);
    await area.selectOption("Dahlem");
    assert.deepEqual(await names.allTextContents(), ["Kein passender Nachweis"]);
    await page.getByText("8", {exact: true}).click();
    await page.getByRole("button", {name: "Demo testen"}).click();
    assert.deepEqual(await names.allTextContents(), ["Federballwiese", "Satzpark"]);
    assert.equal(await page.locator("a").count(), 0);
    await area.selectOption("Beispielau");
    assert.deepEqual(await names.allTextContents(), ["Kein passender Nachweis"]);
    await page.getByRole("button", {name: "Zurück zum Bezirk"}).click();
    assert.deepEqual(await names.allTextContents(), dahlem);
    assert.deepEqual(errors, []);
    console.log("PASS | offline Chromium | 5 Ortsteile, 2 synthetic areas, 8/12 players, swap and fallback, 0 HTTP requests");
  } finally {
    await browser.close();
  }
}

smoke().catch(error => { console.error(error); process.exitCode = 1; });
