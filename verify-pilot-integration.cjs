"use strict";

const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext({ offline: true, timezoneId: "Europe/Berlin",
    viewport: { width: 320, height: 640 } });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(2500);
    const errors = [], external = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => { if (!/^(file|data):/.test(r.url())) external.push(r.url()); });
    const date = new Date("2026-12-13T09:00:00Z");
    await page.clock.install({ time: date });
    const open = name => page.goto(pathToFileURL(resolve(__dirname, "projects", name, "index.html")).href);
    const read = sel => page.locator(sel).innerText();
    await page.goto(pathToFileURL(resolve(__dirname, "pilot-catalog.html")).href);
    const pilots = await page.evaluate(() =>
      Array.from(document.querySelectorAll("main ol a"), link => link.getAttribute("href")));
    assert.equal(pilots.length, 25);
    assert.equal(new Set(pilots).size, 25, "Duplicate pilot link");
    for (const href of pilots) {
      assert.match(href, /^projects\/[a-z0-9-]+\/index\.html$/);
      await page.goto(pathToFileURL(resolve(__dirname, href)).href);
      assert((await page.title()).length >= 5, href);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "Horizontal overflow: " + href);
      assert.deepEqual(errors, [], href);
    }
    console.log("25 offline page loads at 320px passed");
    await page.setViewportSize({width: 1100, height: 850});

    await open("lost-property-contact-order");
    assert(await page.evaluate(() => /Partnerbahn/.test(offices.db.de.action) && /partner railway/.test(offices.db.en.action)));

    await open("cool-space-stay-window");
    await page.locator("#date").fill("2026-12-24");
    await page.locator('[data-filter=full]').click();
    assert.match(await read("#rooms"), /Some hours are still unverified/);

    await open("after-work-market-time");
    await page.evaluate(() => {
      example = false;
      input_date.value = "2026-12-17";
      own_markets.push({name:"A", opens:"10:00", closes:"18:00", status:"dated", date:input_date.value},
        {name:"B", opens:"", closes:"", status:"unknown", date:input_date.value});
      render();
    });
    assert.match(await read("#advice"), /A passt.*bestätigte Zeiten/);

    await open("air-reading-context");
    await page.locator("#enter").click();
    await page.locator("#entry-date").fill("2026-12-13");
    await page.locator("#entry-hour").selectOption("21");
    await page.locator("#setup button").click();
    assert.match(await read("#setup-error"), /future/i);

    await open("indoor-swim-tariff-compare");
    await page.locator("#manual").click();
    await page.locator("#mitte_status").selectOption("matches");
    await page.locator("#sse_status").selectOption("matches");
    await page.locator("#mitte_day").fill("18");
    assert.equal(await page.locator("#mitte_status").inputValue(), "");
    assert.equal(await page.locator("#sse_status").inputValue(), "matches");

    await page.clock.setFixedTime(new Date("2027-01-11T22:59:50Z"));
    await open("library-return-options");
    assert(await page.locator("#quote").isVisible());
    await page.clock.setFixedTime(new Date("2027-01-11T23:00:01Z"));
    await page.clock.fastForward(11000);
    assert(await page.locator("#quote").isHidden());

    await open("allotment-plan-parcel-check");
    assert.equal(await page.evaluate(() => search_plan([...index_plan(kep_rows).values()], "04057 b Schleusenland").length), 0);
    assert.equal(await page.evaluate(() => search_plan([...index_plan(kep_rows).values()], "Kissingen 04093b").length), 1);

    for (const [name, variable, selector, expected] of [
      ["school-break-coverage", "demo", "#source_title", /Beispieldaten fehlen/],
      ["two-table-table-tennis", "observed", "#outcome", /Ortsdaten fehlen/],
      ["shared-building-solar-meeting", "buildings", "#source", /Beispieldaten fehlen/],
      ["school-sports-partnership-check", "partnerships", "#data-error", /Daten konnten nicht geladen werden/],
      ["lost-property-contact-order", "guide", "[role=alert]", /Daten konnten nicht geladen werden/],
      ["library-return-options", "returns", "[role=alert]", /Daten konnten nicht geladen werden/],
      ["former-neighborhood-office-check", "check", "[role=alert]", /Daten konnten nicht geladen werden/],
      ["neighborhood-fund-budget-examples", "examples", "[role=alert]", /Daten konnten nicht geladen werden/],
    ]) {
      const pageErrors = [];
      const broken = await context.newPage();
      broken.on("pageerror", e => pageErrors.push(e.message));
      await broken.route(new RegExp("/" + variable + "\\.js$"), route => route.abort());
      await broken.goto(pathToFileURL(resolve(__dirname, "projects", name, "index.html")).href);
      assert.match(await broken.locator(selector).innerText(), expected, name);
      assert.deepEqual(pageErrors, [], name);
      await broken.close();
    }
    await open("school-catchment-year-check");
    assert.equal(await page.evaluate(() => compare({2026: editions[2026], 2027: {...editions[2027], "0101": ""}}, "0101")), "unknown");

    await open("neighborhood-fund-budget-examples");
    assert.deepEqual(await page.evaluate(() => [comparison.money(null), comparison.difference(150000, null)]),
      ["Betrag nicht belegt", "Differenz nicht berechenbar."]);

    await open("former-neighborhood-office-check");
    assert.equal(await page.evaluate(() => lookup("Brunnenstraße (Brunnenviertel)").area?.id), "QM0106");

    await open("osz-campus-check");
    assert.equal(await page.evaluate(() => {
      const school = directory.schools.find(row => row.id === "04B05");
      return check({...school, evidence: school.evidence.map(row => ({...row, checked:"2099-12-31"}))}, "BFS");
    }), null);

    await open("streetlight-report-prep");
    assert.equal(await page.evaluate(() => clean("\u200b\u200d")), "");

    assert.deepEqual(errors, []);
    assert.deepEqual(external, []);
    console.log("20 targeted browser checks passed; no external requests in normal or targeted runs");
  } finally { await browser.close(); }
}

main().catch(e => { console.error(e); process.exitCode = 1; });
