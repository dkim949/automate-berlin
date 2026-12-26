// Optional external references. Nothing is downloaded unless explicitly requested.
// WBG Köpenick Nord eG, https://www.koepenick-nord.de/unsere-wohnungen.html
// Do not bundle the drawings. Only the test process requests the public PNGs.
if (process.argv.length !== 3 || process.argv[2] !== '--fetch-wbg') {
  console.log('Skipped. Pass --fetch-wbg to fetch four public WBG floorplans in memory.');
  process.exit(0);
}

const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createHash } = require('node:crypto');
const { chromium } = require('playwright');

// Manually read dimension ticks [x1, y1, x2, y2, printed cm] in source pixels.
// Calibrate on one label and read an independent perpendicular label with Measure.
const cases = [
  {
    file: 'WBS70-1Zimmer.png',
    hash: 'a05d675a26518c39490bee8884c007579dc5a6052f618365bbe0abc071fd0199',
    scale: [134.5, 259.5, 311.5, 259.5, 447],
    check: [590, 77, 590, 213.5, 345],
  },
  {
    file: 'Q3A-2Zimmer-Balkon.png',
    hash: 'fe719f44b4ecd40ca2a3052a5db16beeba729555d01bd75c988863b96d102ba6',
    scale: [419.5, 132.5, 419.5, 357, 536],
    check: [227.5, 30, 371, 30, 341],
  },
  {
    file: 'WBS70-3Zimmer-Balkon.png',
    hash: 'c020444c8ceadb8aa75bca51a082fb00951467660913670fe00caf5f483ca511',
    scale: [25.5, 279.5, 25.5, 486.5, 579],
    check: [66.5, 586.5, 193.5, 586.5, 354],
  },
  {
    file: 'WBS70-4Zimmer-Loggia.png',
    hash: '334d54964dddef3a0384cc13ec9d87ec4383d544928726ad61fa1fb664c9101c',
    scale: [495, 309, 495, 537.5, 578.5],
    check: [307.5, 23.5, 446, 23.5, 349.5],
  },
];

async function load(file, hash) {
  const response = await fetch('https://www.koepenick-nord.de/files/images/grundrisse/' + file, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, file);
  const buffer = Buffer.from(await response.arrayBuffer());
  assert.equal(
    createHash('sha256').update(buffer).digest('hex'),
    hash,
    file + ' changed. Recheck the printed lengths and pixel positions before updating the hash.'
  );
  return buffer;
}

async function checkPlan(browser, { file, hash, scale, check }) {
  const buffer = await load(file, hash);
  const page = await browser.newPage({
    locale: 'en-GB',
    viewport: { width: 2300, height: 1850 },
    offline: true,
  });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push(r.url());
  });
  page.setDefaultTimeout(5000);
  try {
    await page.goto(pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href);
    const submit = () => page.click('#dialog [type=submit]');
    await page.locator('[data-action=new]').first().click();
    // Neutral workspace, not a claim about the apartment's dimensions.
    await page.fill('#dialog [name=w]', '1600');
    await page.fill('#dialog [name=d]', '1600');
    await submit();
    await page.setInputFiles('#ref-plan-input', { name: file, mimeType: 'image/png', buffer });
    const underlay = page.locator('#underlay');
    await underlay.waitFor();
    const [w, h] = await page.locator('.ref-plan img').evaluate(async (img) => {
      await img.decode();
      return [img.naturalWidth, img.naturalHeight];
    });
    assert.deepEqual([w, h], [buffer.readUInt32BE(16), buffer.readUInt32BE(20)], file);
    async function segment([x1, y1, x2, y2]) {
      const rect = await underlay.boundingBox();
      for (const [x, y] of [
        [x1, y1],
        [x2, y2],
      ]) {
        await page.mouse.click(rect.x + (rect.width * x) / w, rect.y + (rect.height * y) / h);
      }
    }
    await page.click('[data-ref=calibrate]');
    await segment(scale);
    await page.fill('#dialog [name=length]', String(scale[4]));
    await page.uncheck('#dialog [name=resize]'); // Image margins are not room edges.
    await submit();
    await page.click('[data-action=tool][data-key=measure]');
    await segment(check);
    const actual = Number.parseFloat(await page.locator('#guide text').textContent());
    const error = Math.abs(actual - check[4]) / check[4];
    console.log(
      file,
      w + 'x' + h,
      'calibration',
      scale[4],
      'cm, check',
      actual,
      'cm vs',
      check[4],
      'cm, error',
      (error * 100).toFixed(2) + '%'
    );
    // Regression tolerance for pixel picking on these small images, not a
    // promised physical accuracy or an automated reading of the floorplan.
    assert.ok(error < 0.02, file + ' independent dimension outside 2% tolerance');
    assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('data:image/')), false);
    await page.reload();
    await page.waitForSelector('#walls', { state: 'attached' });
    assert.equal(await underlay.count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    for (const c of cases) await checkPlan(browser, c);
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
