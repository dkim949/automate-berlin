"use strict";

// Optional: use an existing Playwright + Chromium. No saved browser data or OS clipboard writes.
const {chromium} = require("playwright");
const {pathToFileURL} = require("node:url");
const assert = require("node:assert/strict");
const {csv_url, download} = require("./check-official.js");

/** @returns {Promise<void>} */
async function smoke() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({viewport: {width: 1280, height: 1080}, timezoneId: "America/Los_Angeles"});
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", req => { if (!req.url().startsWith("file:")) errors.push(req.url()); });
    await page.context().setOffline(true);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {value: {
        writeText: async text => { window.copied = text; },
      }});
    });
    await page.goto(pathToFileURL(__dirname + "/index.html").href);
    const gaps = page.locator("#gaps li");
    assert.equal(await gaps.count(), 3);
    assert.deepEqual(await gaps.locator("strong").allTextContents(), [
      "Donnerstag, 15. April 2027", "Mittwoch, 21. April 2027", "Freitag, 30. April 2027",
    ]);
    if (process.argv.includes("--screenshot")) {
      await page.screenshot({path: __dirname + "/demo.png", fullPage: true});
    }
    await page.getByRole("button", {name: "21.04.2027 Person A zuweisen"}).click();
    assert.equal(await gaps.count(), 2);
    await page.click("#copy_button");
    const copied = await page.evaluate(() => window.copied);
    assert.match(copied, /erfundenen Daten/);
    assert.match(copied, /15\. April 2027/);
    assert.match(copied, /30\. April 2027/);
    assert.doesNotMatch(copied, /21\. April 2027/);
    await page.emulateMedia({media:"print"});
    assert.equal(await page.locator("body").innerText().then(s => s.trim()), copied.trim());
    assert.ok((await page.pdf({format: "A4"})).length > 1000);
    await page.emulateMedia({media:"screen"});
    await page.fill("#b", "31.04.2027");
    assert.ok(await page.isHidden("#result"));
    assert.ok(await page.isDisabled("#copy_button"));
    assert.ok(await page.isDisabled("#print_button"));
    await page.fill("#b", "12.04.2027 – 30.04.2027");
    assert.equal(await gaps.count(), 0);
    assert.ok(await page.isVisible("#complete"));
    await page.setViewportSize({width: 360, height: 800});
    await page.fill("#b", "");
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.evaluate(() => {navigator.clipboard.writeText = () => Promise.reject(Error("denied"));});
    await page.click("#copy_button");
    assert.equal(await page.inputValue("#fallback"), await page.textContent("#paper"));
    await page.setInputFiles("#file", {name:"bad.csv", mimeType:"text/csv", buffer:Buffer.from("bad")});
    await page.waitForSelector("#file_error");
    assert.match(await page.textContent("#source_title"), /Beispiel/);
    console.log("Chromium", browser.version(), "offline demo, assign, copy, print, invalid, complete, mobile, fallback and bad CSV OK");

    if (process.argv.includes("--official")) {
      const buffer = await download(csv_url);
      await page.setInputFiles("#file", {name:"berlin.csv", mimeType:"text/csv", buffer});
      await page.waitForSelector(".source.loaded");
      assert.equal(await page.inputValue("#a"), "");
      assert.equal(await page.inputValue("#b"), "");
      assert.equal(await gaps.count(), 68);
      assert.equal(await page.locator("#windows li").count(), 7);
      assert.equal((await page.textContent("#paper")).match(/202[67] · /g)?.length, 68);
      await page.emulateMedia({media:"print"});
      assert.ok((await page.pdf({format: "A4"})).length > 1000);
      await page.emulateMedia({media:"screen"});
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      await page.fill("#a", "01.08.2026 – 03.02.2027");
      await page.fill("#b", "03.02.2027 – 04.02.2027, 06.02.2027 – 06.05.2027, 08.05.2027 – 31.08.2027");
      assert.deepEqual(await gaps.locator("strong").allTextContents(), [
        "Freitag, 5. Februar 2027", "Freitag, 7. Mai 2027",
      ]);
      await page.getByRole("button", {name:"07.05.2027 Person B zuweisen"}).click();
      assert.equal(await gaps.count(), 1);
      await page.click("#copy_button");
      const list = await page.inputValue("#fallback");
      assert.match(list, /5\. Februar 2027/);
      assert.doesNotMatch(list, /7\. Mai 2027|Beispiel/);
      assert.equal(list, await page.textContent("#paper"));
      console.log("Official import, new household, 68 → 2 → 1 open, output OK");
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

smoke().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
