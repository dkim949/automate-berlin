// Optional offline UI test. Uses an existing Playwright installation and Chrome.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const errors = [];
  try {
    const p = await browser.newPage({
      viewport: { width: 1400, height: 880 },
      locale: 'en-GB',
      offline: true,
    });
    p.setDefaultTimeout(4500);
    p.on('pageerror', (err) => errors.push(err.message));
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    const button = (a, k) =>
      p.locator('[data-action="' + a + '"]' + (k ? '[data-key="' + k + '"]' : '')).first();
    const click = (a, k) => button(a, k).click();
    const change = async (name, value) => {
      const field = p.locator('#inspector [name="' + name + '"]');
      await field.fill(String(value));
      await field.press('Enter');
    };
    const position = (x, y) =>
      p.locator('#walls').evaluate(
        (g, pt) => {
          const { x, y } = new DOMPoint(...pt).matrixTransform(g.getScreenCTM());
          return [x, y];
        },
        [x, y]
      );
    const pick = async (x, y) => p.mouse.click(...(await position(x, y)));
    const download = async (action) => {
      await click('files');
      const [file] = await Promise.all([p.waitForEvent('download'), click(action)]);
      const chunks = [];
      for await (const bytes of await file.createReadStream()) chunks.push(bytes);
      return Buffer.concat(chunks);
    };
    const submit = () => p.click('#dialog [type=submit]');
    const check = () => click('panel', 'check');
    const verdict = () => p.locator('.verdict').first().innerText();
    await p.goto(pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href);
    assert.match(await verdict(), /Path found/);
    await change('passageWidth', 120);
    assert.doesNotMatch(await verdict(), /Path found/);
    await click('undo');
    assert.match(await verdict(), /70 cm/);

    // Drive real pointer events, select the wardrobe and increase its clearance.
    await pick(735, 353);
    await change('clearance', 60);
    await check();
    assert.match(await verdict(), /Notes 1/);
    await click('save');
    await submit();
    await click('mode', 'orbit');
    assert.ok(await p.isVisible('#model'));
    await click('mode', 'walk');
    await p.keyboard.press('w');
    await click('mode', 'flat');
    await click('new');
    await submit();
    const bytes = await p.evaluate(() => {
      const canvas = document.createElement('canvas');
      canvas.width = 620;
      canvas.height = 460;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#aaeedd';
      ctx.fillRect(0, 0, 620, 460);
      return canvas.toDataURL().split(',')[1];
    });
    const fake = { name: 'synthetic.png', mimeType: 'image/png', buffer: Buffer.from(bytes, 'base64') };
    await p.setInputFiles('#ref-plan-input', fake);
    await p.click('[data-ref=calibrate]');
    await pick(50, 50);
    await pick(250, 50);
    await p.fill('#dialog [name=length]', '200');
    await submit();
    await p.setInputFiles('#ref-photo-input', fake);
    await p.waitForSelector('.ref-photo');
    await click('tool', 'wall');
    await pick(310, 0);
    await pick(310, 460);
    await click('add-door');
    await change('doorWidth', 100);
    await click('hinge');
    await click('side');
    await click('tool', 'window');
    await pick(60, 4);
    await pick(180, 4);
    await change('sill', 95);
    await click('tool', 'route');
    await pick(100, 230);
    await pick(520, 230);
    assert.match(await verdict(), /Path found/);
    await click('show', 'catalog');
    await click('add', 'chair');
    await change('x', 345);
    await change('y', 245);
    await check();
    assert.match(await p.locator('#inspector').innerText(), /Door swing obstructed/);
    await p.mouse.move(...(await position(345, 245)));
    await p.mouse.down();
    await p.mouse.move(...(await position(115, 100)), { steps: 8 });
    await p.mouse.up();
    await check();
    assert.match(await verdict(), /Conflicts 0/);
    await click('panel', 'versions');
    assert.equal(await p.locator('.verdict').count(), 2);
    const plain = await download('export');
    const saved = JSON.parse(plain);
    assert.doesNotMatch(plain.toString(), /data:image/);
    assert.equal(saved.plan.walls[0].door.width, 100);
    assert.equal(saved.plan.windows[0].sill, 95);
    assert.ok(saved.plan.items[0].x < 140);
    assert.equal(saved.versions[0].plan.route.width, 70);
    const bundled = JSON.parse(await download('images'));
    assert.equal(bundled.photos.length, 1);
    assert.ok(bundled.underlay.image.startsWith('data:image/'));
    await p.reload();
    assert.equal(await p.locator('#underlay').count(), 0);
    assert.match(await verdict(), /Path found/);
    await click('panel', 'versions');
    await click('restore', '0');
    await check();
    assert.match(await verdict(), /Notes 1/);
    await p.setInputFiles('#import', { name: 'example.json', mimeType: 'application/json', buffer: plain });
    await p.waitForFunction(() => document.querySelectorAll('#pieces > g').length === 1);
    await check();
    assert.match(await verdict(), /Path found/);
    await click('mode', 'orbit');
    const png = await download('png');
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
    await p.evaluate(() => {
      window.print = () => {
        window.printTest = true;
      };
    });
    await click('files');
    await click('print');
    await p.waitForFunction(() => window.printTest);
    await p.emulateMedia({ media: 'print' });
    const pdf = await p.pdf({ preferCSSPageSize: true });
    assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length, 1);
    await p.evaluate(() => window.dispatchEvent(new Event('afterprint')));
    await p.emulateMedia({ media: 'screen' });
    for (const [width, locale] of [
      [390, 'de'],
      [1024, 'en'],
      [1440, 'ko'],
    ]) {
      await p.setViewportSize({ width, height: 820 });
      await p.selectOption('#lang', locale);
      assert.ok(
        await p.evaluate(() =>
          ['header', '#tools'].every((q) => {
            const el = document.querySelector(q);
            return el.scrollWidth <= el.clientWidth + 1;
          })
        ),
        'toolbar width ' + width
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      'Offline Chrome passed: edit, images, scale, doors, route, collision, 3D, versions, JSON, PNG, single-page print, three locales.'
    );
  } finally {
    if (errors.length) console.log(errors);
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
