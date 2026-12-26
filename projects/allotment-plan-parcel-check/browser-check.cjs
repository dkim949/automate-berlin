"use strict";

// Optional maintainer smoke run. Playwright is not shipped with the app.
const test = require("node:test");
const assert = require("node:assert/strict");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright");

const entry = pathToFileURL(require.resolve("./index.html")).href;

for (const width of [1366, 390, 320]) {
  test(`offline file entry, ${width}px`, async t => {
    const browser = await chromium.launch();
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width, height: 800}});
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("requestfailed", request => errors.push(request.url()));
    page.on("request", request => {
      if (!request.url().startsWith("file:")) errors.push(request.url());
    });
    // Exercise both paths without writing the operator's clipboard.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {value: {
        async writeText(text) {
          if (window.deny) throw new Error("Denied");
          window.copied = text;
        },
      }});
    });
    await page.goto(entry);
    const search = page.getByRole("combobox");
    const number = page.locator("#number");
    const copy = page.locator("#copy-button");
    const question = page.locator("#question");
    const use_id = async id => {
      await search.fill(id);
      await search.press("Enter");
      assert.equal(await number.innerText(), "KEP " + id);
    };
    const check_width = async () => {
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    };
    await check_width();
    assert.equal(await page.locator(".garden").evaluate(img => img.naturalWidth > 0), true);
    assert.equal(await number.innerText(), "KEP 04093");
    assert.deepEqual(await page.locator(".category").allTextContents(), ["Kat. 1", "Kat. 3", "Kat. 1"]);
    assert.match(await question.innerText(), /a, b oder c/);
    await page.getByText("b", {exact: true}).click();
    assert.equal(await page.locator("tr.selected th").innerText(), "Teil b");
    assert.match(await question.innerText(), /zur Teilfläche b/);
    await copy.click();
    assert.equal(await page.evaluate(() => window.copied), await question.textContent());
    await page.evaluate(() => { window.deny = true; });
    await page.getByText("c", {exact: true}).click();
    await copy.click();
    assert.match(await page.locator("#feedback").innerText(), /manuell/);
    assert.equal(await page.evaluate(() => window.getSelection().toString()), await question.textContent());

    await search.fill("Kissingen");
    assert.equal(await page.getByRole("option").count(), 2);
    await search.press("Enter");
    assert.equal(await copy.isVisible(), false);
    await search.press("ArrowDown");
    await search.press("Enter");
    assert.equal(await number.innerText(), "KEP 03078");
    assert.equal(await page.locator("#choose").isVisible(), false);
    assert.match(await page.locator("#summary").innerText(), /nicht möglich/);
    await search.fill("nicht vorhanden 99999");
    assert.equal(await page.getByRole("option").count(), 0);
    assert.equal(await page.locator("#results").isVisible(), false);
    await search.press("Escape");
    assert.equal(await number.isVisible(), true);
    await search.fill("04096");
    await page.getByRole("option").click();
    assert.match(await page.locator("#summary").innerText(), /derselben/);
    assert.equal(await page.getByRole("radio", {name: "Unbekannt"}).isChecked(), true);

    await use_id("04083");
    assert.equal(await page.locator("#local-note").isVisible(), true);
    await use_id("04057");
    assert.equal(await page.locator("#local-note").isVisible(), false);
    assert.equal(await page.getByRole("radio", {name: "Teil b"}).count(), 0);
    assert.match(await page.locator("#parts").innerText(), /Schleusenland II/);
    await use_id("09110");
    assert.equal(await page.locator("tbody tr").count(), 5);
    await check_width();
    await use_id("04223");
    assert.match(await page.locator("#parts").innerText(), /Bahnflächen/);
    await check_width();
    await page.locator("#sources").click();
    assert.match(await page.getByRole("dialog").innerText(), /20.08.2020.*25.08.2020/);
    await page.keyboard.press("Escape");
    assert.equal(page.url(), entry);
    assert.deepEqual(errors, []);
  });
}
