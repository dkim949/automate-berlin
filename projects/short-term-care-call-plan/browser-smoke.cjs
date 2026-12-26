// Optional development check. Playwright and its Chromium must already be available.
const test = require('node:test');
const assert = require('node:assert/strict');
const { join } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const entry = pathToFileURL(join(__dirname, 'index.html')).href;

test('real file entry works offline with isolated checklists, navigation and printing', async t => {
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('request', request => {
    if (!request.url().startsWith('file:')) errors.push(request.url());
  });
  await page.clock.setFixedTime(new Date('2026-12-15T12:00:00Z'));
  await page.goto(entry);
  const active = page.locator('article:visible');
  const first_box = active.locator('input').first();
  const sequence = () => page.locator('.row').evaluateAll(rows => rows.map(row => row.dataset.id));
  assert.equal(await page.locator('#age').isVisible(), false);
  assert.deepEqual(await sequence(), ['01K02', '01K01', '01PSP01']);
  assert.match(await active.innerText(), /Goldenherz/);
  assert.equal(await page.locator('img').evaluate(img => img.naturalWidth > 0), true);
  await first_box.check();
  await page.click('#next');
  assert.match(await active.innerText(), /Schwyzer/);
  assert.equal(await first_box.isChecked(), false);
  await page.click('#back');
  assert.equal(await first_box.isChecked(), true);
  await page.click('#swap');
  assert.deepEqual(await sequence(), ['01K01', '01K02', '01PSP01']);
  await page.click('[data-first="PSP"]');
  assert.match(await active.innerText(), /Brückenstraße/);
  await first_box.check();
  await page.selectOption('#office', '01PSP03');
  assert.equal(await first_box.isChecked(), false);
  assert.match(await active.innerText(), /Reinickendorfer/);
  assert.match(await active.locator('.contact').getAttribute('href'), /reinickendorfer-strasse/);
  assert.doesNotMatch(await active.innerText(), /Warteliste/);
  assert.deepEqual(await sequence(), ['01PSP03', '01K01', '01K02']);

  await page.emulateMedia({ media: 'print' });
  assert.equal(await active.count(), 3);
  assert.equal(await active.locator('input:checked').count(), 1);
  assert.deepEqual(await active.locator('h2').allTextContents(), [
    'Pflegestützpunkt Reinickendorfer Straße', 'Residenz Schwyzer Straße', 'Goldenherz Kurzzeitpflege',
  ]);
  const pdf = await page.pdf({ format: 'A4' });
  assert.equal(pdf.toString('latin1').match(/\/Type \/Page\b/g)?.length, 1);
  await page.emulateMedia({ media: 'screen' });
  await page.setViewportSize({ width: 320, height: 640 });
  await page.click('[data-id="01K01"]');
  await page.click('#next');
  assert.match(await active.innerText(), /Goldenherz/);
  assert.equal(await first_box.isChecked(), true);
  assert.ok((await active.locator('h2').boundingBox()).y >= 0);
  await page.click('#next');
  assert.equal(await page.locator('#prompt').evaluate(el => el === document.activeElement), true);
  await page.click('[data-id="01PSP03"]');
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  assert.equal(await first_box.isChecked(), false);
  await page.selectOption('#office', '01PSP01');
  assert.equal(await first_box.isChecked(), true);

  await page.clock.setFixedTime(new Date('2027-03-13T12:00:00Z'));
  await page.reload();
  assert.equal(await page.locator('#age').isVisible(), true);
  assert.equal(await page.locator(':checked[type="checkbox"]').count(), 0);
  assert.deepEqual(await sequence(), ['01K02', '01K01', '01PSP01']);
  assert.deepEqual(errors, []);
  const no_script = await browser.newPage({ offline: true, javaScriptEnabled: false });
  await no_script.goto(entry);
  assert.ok(await no_script.locator('#fallback').isVisible());
  assert.ok(await no_script.locator('.directory').isVisible());
  assert.equal(await no_script.locator('#print').isVisible(), false);
});
