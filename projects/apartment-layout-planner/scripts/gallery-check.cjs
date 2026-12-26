// Exercises the generated offline file. No account, external site or private file is used.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1366, height: 840 },
      locale: 'en-GB',
      offline: true,
    });
    context.setDefaultTimeout(5000);
    const errors = [];
    context.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    context.on('page', (p) => p.on('pageerror', (err) => errors.push(err.message)));
    const main = await context.newPage();
    const url = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
    await main.goto(url);
    await main.fill('input[name=passageWidth]', '76');
    await main.press('input[name=passageWidth]', 'Enter');
    const readStorage = () => main.evaluate(() => JSON.stringify(localStorage));
    const baseline = await readStorage();
    assert.ok(baseline.includes('76'));
    await main.click('#actions [data-action=gallery]');
    const gallery = main.locator('#gallery');
    assert.equal(await gallery.locator('[data-plan]').count(), 5);
    for (const id of ['studio', 'separate-kitchen', 'family', 'shared', 'wbs70']) {
      await gallery.locator('[data-plan="' + id + '"]').click();
      await gallery.locator('[data-gallery="70"]').click();
      await gallery.locator('[data-gallery="furnished"]').click();
      const result = () => gallery.locator('.sample-result').innerText();
      assert.match(await result(), /Path found/);
      if (id === 'wbs70') {
        await gallery.locator('[data-gallery="source"]').click();
        assert.match(await gallery.locator('.credit').innerText(), /t.woelk.*Malyszkz/);
        assert.ok((await gallery.locator('.sample-canvas path').count()) >= 3);
        await gallery.locator('[data-gallery="furnished"]').click();
      }
      const full = await gallery.locator('.sample-canvas > svg > g[transform]').count();
      await gallery.locator('[data-gallery="empty"]').click();
      const fixtures = await gallery.locator('.sample-canvas > svg > g[transform]').count();
      assert.ok(fixtures > 0 && fixtures < full);
      await gallery.locator('[data-gallery="120"]').click();
      assert.doesNotMatch(await result(), /Path found/);
      if (id !== 'wbs70') assert.match(await result(), /Path blocked/);
      const pending = context.waitForEvent('page');
      await gallery.locator('.open-sample').click();
      const tab = await pending;
      await tab.waitForSelector('body.trial #walls', { state: 'attached' });
      assert.equal(await tab.locator('#pieces > g').count(), fixtures);
      assert.equal(await tab.inputValue('input[name=passageWidth]'), '120');
      await tab.fill('input[name=passageWidth]', '70');
      await tab.press('input[name=passageWidth]', 'Enter');
      assert.match(await tab.locator('.verdict').innerText(), /Path found/);
      await tab.click('[data-action=add][data-key=chair]');
      assert.equal(await tab.locator('#pieces > g').count(), fixtures + 1);
      await tab.click('[data-action=mode][data-key=orbit]');
      assert.ok(await tab.isVisible('#model'));
      await tab.click('[data-action=mode][data-key=walk]');
      await tab.keyboard.press('w');
      await tab.close();
      assert.equal(await readStorage(), baseline);
      console.log(id, full, 'items,', fixtures, 'fixed. Width switch and trial tab passed.');
    }
    await main.keyboard.press('Escape');
    assert.equal(await main.inputValue('[name=passageWidth]'), '76');
    for (const [width, lang] of [
      [320, 'de'],
      [390, 'ko'],
      [960, 'de'],
      [1240, 'de'],
      [1366, 'en'],
    ]) {
      await main.setViewportSize({ width, height: 820 });
      await main.selectOption('#lang', lang);
      await main.click('#actions [data-action=gallery]');
      assert.ok(
        await main.evaluate(() =>
          ['header', '#gallery', '#plan-preview'].every((q) => {
            const el = document.querySelector(q);
            return el.scrollWidth <= el.clientWidth + 1;
          })
        ),
        'Horizontal overflow at ' + width
      );
      await gallery.locator('[data-gallery="close"]').click();
    }
    await main.goto(url + '#examples');
    await main.reload();
    assert.ok(await main.isVisible('#gallery'));
    assert.deepEqual(errors, []);
    console.log(
      'Gallery passed. Isolated storage, direct link, responsive widths and zero external requests.'
    );
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
