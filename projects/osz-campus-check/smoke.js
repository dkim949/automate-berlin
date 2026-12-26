// Optional local browser check. No dev server, network or school navigation.
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

/** @returns {Promise<void>} */
async function smoke() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 920 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", request => {
      if (/^https?:/.test(request.url())) errors.push(request.url());
    });
    page.setDefaultTimeout(3000);
    await page.goto(pathToFileURL(__dirname + "/index.html").href);
    const course = page.getByRole("combobox", { name: "Bildungsgang" });
    const school = page.getByRole("combobox", { name: "Schule" });
    const selected = page.locator(".selected h3");
    const link = page.locator("#verify");
    const capture = async path => {
      if (process.argv.includes("--screenshots")) await page.screenshot({ path, fullPage: true });
    };
    const no_destination = async () => {
      assert.equal(await selected.count(), 0);
      assert.equal(await page.locator("#state").innerText(), "STANDORT UNBEKANNT");
      assert.equal(await page.locator("#entrance").isVisible(), false);
    };

    await course.selectOption("BS");
    await no_destination();
    assert.match(await page.locator("#note").innerText(), /fehlt in beiden/);
    await course.selectOption("BFS");
    assert.equal(await selected.innerText(), "Halemweg 22");
    assert.match(await page.locator("article").last().innerText(), /BFS nicht gelistet · Ungeklärt/);
    assert.equal(await link.getAttribute("href"), "https://www.anna-freud-osz.de/");
    assert.match(await page.locator("#state").innerText(), /12\.12\.2026/);
    await capture("preview.png");

    await course.selectOption("FS");
    await no_destination();
    assert.match(await page.locator("#note").innerText(), /Beide Einträge/);
    await page.setViewportSize({ width: 375, height: 812 });
    await course.selectOption({ label: "FS – Sozialpädagogik" });
    assert.equal(await selected.innerText(), "Klixstraße 7");
    assert.match(await page.locator("#entrance").innerText(), /Grunewaldstraße 77/);
    await capture("branch.png");
    await page.emulateMedia({ media: "print" });
    assert.match(await page.locator("#print_title").innerText(), /Anna-Freud-Schule · FS – Sozialpädagogik/);
    assert.equal(await link.isVisible(), true);
    await page.emulateMedia({ media: "screen" });
    await page.setViewportSize({ width: 320, height: 720 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await school.selectOption("02B01");
    assert.equal(await course.inputValue(), "");
    assert.equal(await selected.count(), 0);
    await course.selectOption("BFS");
    await no_destination();
    assert.equal(await link.getAttribute("href"), "https://www.august-sander-schule.de/");

    await school.selectOption("06B03");
    await course.selectOption("BFS");
    await no_destination();
    assert.match(await page.locator("#note").innerText(), /einzelner Eintrag/);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));

    await page.locator("#toggle").click();
    assert.equal(await page.locator("#fiction").isVisible(), true);
    assert.equal(await selected.innerText(), "Wolkenbogen 8");
    assert.equal(await link.isVisible(), false);
    await course.selectOption("TON");
    await no_destination();
    await page.locator("#toggle").click();
    assert.equal(await selected.innerText(), "Halemweg 22");
    assert.deepEqual(errors, []);
    console.log("Passed: 6 Berlin cases, school reset, print CSS, mobile width, 2 demo cases, return. No HTTP(S) or page errors.");
  } finally {
    await browser.close();
  }
}

smoke().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
