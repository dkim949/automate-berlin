// Optional offline browser check. Requires local Playwright, Chromium and Poppler.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { sites, revision, retrieved } = require("./mitte.js");
const { eligible, review_date } = require("./planner.js");
const save = process.argv.includes("--save");

/** @param {import("playwright").Page} page @param {string} [path] @returns {Promise<string>} */
async function print_text(page, path) {
  const pdf = await page.pdf({ preferCSSPageSize: true, tagged: true, path: save ? path : undefined });
  const read = (tool, args) => execFileSync(tool, args, { input: pdf, encoding: "utf8" });
  const info = read("pdfinfo", ["-"]);
  assert.match(info, /Pages:\s+1\b/);
  assert.match(info, /Page size:.*A4/);
  const text = read("pdftotext", ["-", "-"]).replace(/\s+/g, " ");
  assert.match(text, /Keine Live-Daten/);
  assert.match(text, /keine Garantie/);
  assert.match(text, /www.berlin.de/);
  assert.doesNotMatch(text, /Welche WCs zählen|Karte drucken|Einzelstopp drucken/);
  return text;
}

/** @returns {Promise<void>} */
async function run() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 840 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("request", r => { if (!r.url().startsWith("file:")) errors.push(r.url()); });
    await page.goto(pathToFileURL("index.html").href);
    const select = page.getByLabel("Geplanter Stopp", { exact: true });
    const print = page.locator("#print");
    const example = page.getByLabel("Demo");
    const fit = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
    const options = await select.locator("option").evaluateAll(nodes => nodes.map(n => n.value));
    assert.equal(options.length, 14);
    assert(!options.includes("2"));
    await page.locator("summary").click();
    assert.match(await page.locator("#excluded").innerText(), /Alexanderplatz 1.*barrierefrei: nein.*barrierearm/);
    await page.locator("summary").click();

    // Exercise every start, including both reverse directions and the nine single stops.
    const expected = new Map([[101, 941], [941, 101], [6217, 6218], [6218, 6217]]);
    for (const site of sites.filter(eligible)) {
      await select.selectOption(String(site.fid));
      assert.equal(await page.locator("#first").innerText(), site.standort);
      const other = sites.find(row => row.fid === expected.get(site.fid));
      assert.equal(await page.locator("#second").innerText(), other?.standort ?? "Kein Ersatz im Umkreis");
    }
    await select.selectOption("6217");
    if (save) await page.screenshot({ path: "preview.png", fullPage: true });
    await page.evaluate(() => { window.print = () => { window.print_called = true; }; });
    await print.click();
    assert(await page.evaluate(() => window.print_called));
    const singer = await print_text(page, "singer.pdf");
    assert.match(singer, /Singer Straße.*481 m Luftlinie.*keine Wegstrecke.*Weydemeyerstraße/);
    assert.match(singer, /0,00 €/);
    assert(singer.includes(revision) && singer.includes(retrieved) && singer.includes(review_date({ revision, retrieved })));

    await page.setViewportSize({ width: 375, height: 720 });
    await select.selectOption("101");
    assert(await fit());
    if (save) await page.screenshot({ path: "mobile.png", fullPage: true });
    const stralsunder = await print_text(page, "stralsunder.pdf");
    assert.match(stralsunder, /Stralsunder Str.*313 m Luftlinie.*Swinemünder Str/);
    assert.match(stralsunder, /0,50 €.*Karte\/App/);
    assert.match(stralsunder, /Euro-Toilettenschlüssel kostenlos/);
    await select.selectOption("790");
    assert.match(await print.innerText(), /Einzelstopp/);
    const single = await print_text(page);
    assert.match(single, /Dubliner Str.*Kein Ersatz.*500 m Luftlinie/);
    assert.doesNotMatch(single, /Stralsunder|Swinemünder|Edinburger/);
    await select.selectOption("");
    assert(await print.isDisabled());
    const none = await print_text(page);
    assert.match(none, /Kein Stopp gewählt/);
    assert.doesNotMatch(none, /Dubliner|Swinemünder/);

    await page.setViewportSize({ width: 320, height: 640 });
    await example.check();
    assert(await fit());
    const sample = await print_text(page);
    assert.match(sample, /Demo.*Beispielplatz A.*300 m Luftlinie.*Musterbogen B/);
    assert.match(sample, /Zeiten: unbekannt.*Preis: unbekannt.*Daten veraltet/);
    assert.doesNotMatch(sample, /Berlin WFS|Dubliner/);
    await select.selectOption("3");
    assert.match(await page.locator("#second").innerText(), /Kein Ersatz/);
    await example.uncheck();
    assert(await page.locator("#demo_label").isHidden());
    assert.match(await page.locator("#source").innerText(), /Berlin WFS/);
    assert.deepEqual(errors, []);
    console.log(`Chromium ${browser.version()}: 13 official choices, cleared choice, 2 demo choices, 5 one-page A4 PDFs, no external requests.`);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
