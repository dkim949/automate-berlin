"use strict";

// Optional integration check. Playwright is a development tool only.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { join } = require("node:path");
const { chromium } = require("playwright");
const { sports, compare, request_for } = require("./partnerships.js");

async function check(browser) {
  const context = await browser.newContext({ offline: true });
  const page = await context.newPage();
  const errors = [];
  const external = [];
  context.on("weberror", event => errors.push(event.error().message));
  context.on("console", line => { if (line.type() === "error") errors.push(line.text()); });
  context.on("request", r => { if (!r.url().startsWith("file:")) external.push(r.url()); });
  await page.goto(pathToFileURL(join(__dirname, "index.html")).href);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.equal(await page.locator("input").count(), 3);
  assert.equal(await page.locator("input:not([type=radio]), textarea, form").count(), 0);
  await page.click("#sources");
  assert.ok(await page.locator("dialog").isVisible());
  const opened = context.waitForEvent("page");
  await page.click("dialog a");
  const sources = await opened;
  await sources.waitForLoadState();
  assert.match(sources.url(), /^file:.*sources\.html$/);
  assert.match(await sources.textContent("main"), /01G01[\s\S]*01G07[\s\S]*01G19/);
  await sources.close();
  await page.keyboard.press("Escape");
  assert.ok(await page.locator("dialog").isHidden());

  const [first, second] = await page.locator("select").all();
  let total = 0;
  for (const [i, sport] of sports.entries()) {
    for (const other of sports.slice(i + 1)) {
      if (await second.inputValue() === sport) await second.selectOption(other);
      await first.selectOption(sport);
      await second.selectOption(other);
      assert.equal(await first.locator(`option[value="${other}"]`).count(), 0);
      for (const school of compare([sport, other])) {
        const radio = page.locator(`input[value="${school.bsn}"]`);
        await radio.check();
        const draft = request_for(school);
        assert.equal(await page.textContent("#subject"), draft.subject);
        assert.deepEqual(await page.locator("#questions li").allTextContents(), draft.questions);
        assert.equal(await page.textContent("#basis"), draft.context);
        total++;
      }
    }
  }
  assert.equal(total, 30);
  await first.selectOption("Volleyball");
  await second.selectOption("Basketball");
  assert.ok(await page.locator('input[value="01G19"]').isChecked());
  assert.match(await page.textContent("#notes"), /keinen Neustart/);
  assert.deepEqual(await page.locator(".badge").allTextContents(),
    ["Verein genannt", "Kein Eintrag", "Kein Eintrag", "Projekt", "Verein genannt", "Kein Eintrag"]);

  // Exercise both copy branches without touching the host clipboard.
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", {value: {
      writeText: async text => { window.copied = text; }
    }});
  });
  await page.click("#copy");
  assert.match(await page.evaluate(() => window.copied), /01G19[\s\S]*nach der Pause/);
  await page.evaluate(() => { navigator.clipboard.writeText = async () => { throw Error("blocked"); }; });
  await page.click("#copy");
  assert.match(await page.evaluate(() => window.getSelection().toString()), /01G19[\s\S]*nach der Pause/);
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({width, height: 850});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }
  await page.evaluate(() => { window.print = () => { window.print_called = true; }; });
  await page.click("#print");
  assert.ok(await page.evaluate(() => window.print_called));
  await page.emulateMedia({media: "print"});
  assert.ok(await page.locator(".comparison").isHidden());
  assert.ok(await page.locator(".actions").isHidden());
  assert.ok(await page.locator("#draft").isVisible());
  assert.ok(await page.locator("#notes").isVisible());
  const pdf = await page.pdf({format: "A4"});
  assert.equal(pdf.subarray(0, 5).toString(), "%PDF-");
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  console.log(`Chromium ${browser.version()} offline, file URL, ${total} drafts, 5 widths, copy stubs, print media and A4 PDF, 0 external requests or errors`);
}

(async () => {
  const browser = await chromium.launch();
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
