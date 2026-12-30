// End-to-end user paths against the single offline file. No real plans or accounts.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const base = pathToFileURL(path.resolve(__dirname, '..', 'index.html')).href;
  const key = 'automate-berlin:apartment-layout-planner:2';
  const errors = [];
  async function visit(width, height, locale, hash = '', touch = false) {
    const p = await browser.newPage({ viewport: { width, height }, locale, hasTouch: touch, offline: true });
    p.setDefaultTimeout(5000);
    p.on('pageerror', (err) => errors.push(err.message));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push(req.url());
    });
    await p.goto(base + hash);
    return p;
  }
  const stored = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key);
  const study = '#study ';
  const form = '[type=submit]';
  const fit = (name) => study + '[name=' + name + ']';
  const act = (a) => '[data-action="' + a + '"]';
  const pos = (p, x, y) =>
    p.locator('#walls').evaluate(
      (g, coords) => {
        const point = new DOMPoint(...coords).matrixTransform(g.getScreenCTM());
        return [point.x, point.y];
      },
      [x, y]
    );
  const command = (p, a) => p.click('#actions ' + act(a));
  const options = study + '.study-options button';
  const paste = (p, selector, content) =>
    p.locator(selector).evaluate((el, text) => {
      const data = new DataTransfer();
      data.setData('text/plain', text);
      el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    }, content);
  try {
    const p = await visit(1366, 800, 'en-GB', '#fit');
    const order = async () => p.locator(options + '[aria-pressed=true]').getAttribute('data-fit');
    const check = () => p.click('#right-nav [data-key=check]');
    await p.waitForSelector(study + 'form');
    await paste(p, fit('roomW'), '1,80 x 2,4 x 2,55 m');
    await paste(p, fit('w'), '210 × 92 × 83 cm');
    await p.fill(fit('clearance'), '600 mm');
    assert.equal(await order(), '1');
    assert.match(await p.locator(options).first().textContent(), /30 cm short/);
    assert.match(await p.locator('.study-result').innerText(), /28 cm/);
    await p.locator(options).first().click();
    assert.ok(await p.isDisabled(study + form));
    await p.fill(fit('h'), '256');
    assert.match(await p.locator('.study-result').innerText(), /Height 1 cm short/);
    await p.fill(fit('h'), '83');
    await p.fill(fit('clearance'), '89');
    assert.match(await p.locator('.study-result').innerText(), /1 cm short/);
    assert.ok(await p.isDisabled(study + form));
    await p.fill(fit('clearance'), 'invalid');
    assert.ok(await p.isDisabled(study + form));
    assert.ok(await p.isVisible('#study-error'));
    await p.fill(fit('clearance'), '600mm');
    await p.fill(fit('name'), '<My own sofa>');
    assert.equal(await stored(p), null);
    await p.click(study + form);
    const first = await stored(p);
    assert.equal(first.plan.items.length, 1);
    assert.equal(first.plan.items[0].name, '<My own sofa>');
    assert.equal(first.plan.items[0].a, 90);
    assert.equal(first.plan.items[0].clearance, 60);
    assert.deepEqual([first.plan.w, first.plan.d, first.plan.h], [180, 240, 255]);
    await command(p, 'undo');
    assert.equal((await stored(p)).plan.items.length, 20);
    await command(p, 'redo');
    assert.deepEqual(await stored(p), first);
    // Reuse a measured item in an independent room. HTML-like labels remain plain text.
    await p.click('#commands ' + act('save'));
    await p.fill('#dialog [name=label]', '<layout & 1>');
    await p.click('#dialog ' + form);
    const savedRoom = await stored(p);
    await command(p, 'check-fit');
    await p.click('[data-fit=room]');
    await p.selectOption(fit('type'), 'saved-0');
    assert.equal(await p.inputValue(fit('name')), '<My own sofa>');
    assert.equal(await p.inputValue(fit('clearance')), '60');
    assert.equal(await p.locator('#study my').count(), 0);
    await p.click(study + form);
    const reused = await stored(p);
    assert.deepEqual(reused.versions, savedRoom.versions);
    assert.equal(reused.plan.items[0].a, 0);
    assert.equal(reused.plan.items[0].clearance, 60);
    assert.notEqual(reused.plan.items[0].id, savedRoom.plan.items[0].id);
    await command(p, 'undo');
    assert.deepEqual(await stored(p), savedRoom);
    await command(p, 'undo');
    assert.deepEqual(await stored(p), first);
    console.log('Reusing dimensions leaves saved furniture unchanged.');
    await command(p, 'check-fit');
    assert.ok(await p.isVisible('.study-existing'));
    await p.click('[data-fit=room]');
    await p.fill(fit('roomW'), '310');
    await p.keyboard.press('Escape');
    assert.deepEqual(await stored(p), first);
    await command(p, 'check-fit');
    await p.click('[data-fit=room]');
    await p.click(study + form);
    assert.equal((await stored(p)).plan.w, 320);
    await command(p, 'undo');
    assert.deepEqual(await stored(p), first);
    await command(p, 'redo');
    console.log('Sizing, paste, exact deficits, rotation, cancel and undo passed.');

    const beforeDoor = await stored(p);
    await p.mouse.click(...(await pos(p, 160, 46)));
    const gap = p.locator('#travel [data-key=left]');
    assert.match(await gap.innerText(), /55/);
    await gap.click();
    await p.fill('#dialog [name=gap]', '5');
    await p.click('#dialog ' + form);
    assert.equal((await stored(p)).plan.items[0].x, 110);
    assert.match(await p.locator('#travel [data-key=right]').innerText(), /105/);
    await command(p, 'undo');
    assert.deepEqual(await stored(p), beforeDoor);
    console.log('Slide 55 cm to 5 cm, opposite gap and undo passed.');
    await p.click('#tools ' + act('entry'));
    await p.selectOption('#dialog [name=edge]', 'top');
    await p.fill('#dialog [name=offset]', '300');
    assert.ok(await p.isDisabled('#dialog ' + form));
    await p.fill('#dialog [name=offset]', '50');
    assert.match(await p.locator('.entry-result').innerText(), /blocked/);
    await p.click('#dialog ' + form);
    const beforeRepair = await stored(p);
    assert.equal(beforeRepair.plan.entries.length, 1);
    await check();
    const swing = p.locator('#inspector .issue').filter({ hasText: 'Door swing obstructed' });
    await swing.click();
    assert.ok(await p.isVisible('#inspector ' + act('solve')));
    await p.click('#inspector ' + act('solve'));
    await p.waitForSelector(options);
    assert.equal((await p.locator(options).count()) > 0, true);
    await p.locator(options).last().click();
    assert.deepEqual(await stored(p), beforeRepair);
    await p.click(study + form);
    const repaired = await stored(p);
    assert.equal(repaired.plan.items[0].id, beforeDoor.plan.items[0].id);
    assert.equal(repaired.plan.items.length, 1);
    assert.deepEqual(repaired.plan.entries, beforeRepair.plan.entries);
    await check();
    assert.match(await p.locator('.verdict').innerText(), /Conflicts 0/);
    await command(p, 'undo');
    assert.deepEqual(await stored(p), beforeRepair);
    await command(p, 'redo');
    assert.deepEqual(await stored(p), repaired);
    await p.click('#right-nav [data-key=layers]');
    await p.locator('#inspector [data-action=select]').filter({ hasText: 'Room door' }).click();
    await p.click('#inspector ' + act('edit-entry'));
    await p.check('#dialog [name=reverse]');
    await p.click('#dialog ' + form);
    assert.equal((await stored(p)).plan.entries[0].hinge, -1);
    await p.click('#inspector ' + act('delete'));
    assert.equal((await stored(p)).plan.entries.length, 0);
    await command(p, 'undo');
    await p.click('#modes [data-key=orbit]');
    assert.ok(await p.isVisible('#model'));
    await p.click('#modes [data-key=flat]');
    await p.goto(base);
    await p.reload();
    assert.equal(await p.locator('#analysis [data-id]').count(), 1);
    await command(p, 'check-fit');
    await p.selectOption(fit('type'), 'nightstand');
    await p.click('[data-fit=search]');
    await p.waitForSelector(options);
    await p.fill(fit('w'), '4000');
    assert.ok(await p.isDisabled(study + form));
    assert.equal(await p.locator(options).count(), 0);
    await p.click('[data-fit=search]');
    await p.waitForSelector('.study-result[data-state=review]');
    assert.ok(await p.isDisabled(study + form));
    await p.fill(fit('w'), '45');
    await p.click('[data-fit=search]');
    await p.waitForSelector(options);
    await p.click(study + form);
    const withExtra = await stored(p);
    assert.equal(withExtra.plan.items.length, 2);
    assert.equal(withExtra.plan.items[1].type, 'nightstand');
    assert.deepEqual(withExtra.plan.items[0], repaired.plan.items[0]);
    console.log('Room door, detected conflict, preview, move, history, 3D, reload and second item passed.');
    await p.close();
    const mobile = await visit(390, 844, 'de-DE', '', true);
    const tap = (q) => mobile.locator(q).tap();
    const [x, y] = await pos(mobile, 223, 76);
    const cdp = await mobile.context().newCDPSession(mobile);
    const pinch = async (cx, cy) => {
      const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      await touch('touchStart', { x: cx, y: cy, id: 1 });
      await touch('touchStart', { x: cx, y: cy, id: 1 }, { x: cx + 60, y: cy + 50, id: 2 });
      await touch('touchMove', { x: cx - 30, y: cy - 25, id: 1 }, { x: cx + 95, y: cy + 80, id: 2 });
      await touch('touchEnd');
    };
    await pinch(x, y);
    assert.ok(parseInt(await mobile.locator('#zoom-value').textContent()) > 150);
    assert.equal(await stored(mobile), null);
    await tap('#tools [data-key=wall]');
    await tap('#zoom [data-action=fit]');
    await pinch(x, y);
    assert.equal(await mobile.locator('#guide circle').count(), 0);
    assert.equal(await stored(mobile), null);
    await tap('#tools [data-key=select]');
    await tap('#zoom [data-action=fit]');
    await mobile.touchscreen.tap(x, y);
    await tap('#selection ' + act('rotate'));
    const rotated = await stored(mobile);
    assert.equal(rotated.plan.items.find((o) => o.type === 'sofa').a, 90);
    await tap('#mobile ' + act('mobile-check'));
    assert.ok(await mobile.isVisible('#inspector .verdict'));
    await tap('#right-nav .dismiss');
    await tap('#mobile ' + act('check-fit'));
    await tap('[data-fit=room]');
    await mobile.fill(fit('roomW'), '1,80 m');
    assert.match(await mobile.locator('.study-result').innerText(), /Passt/);
    await tap(study + form);
    assert.equal((await stored(mobile)).plan.items[0].a, 90);
    await tap('#tools ' + act('entry'));
    await tap('#dialog ' + form);
    assert.equal((await stored(mobile)).plan.entries.length, 1);
    console.log('Touch pinch without editing, tap selection, rotate, checks, short room and door passed.');
    await mobile.close();

    const compact = await visit(320, 568, 'ko-KR');
    for (const lang of ['ko', 'en', 'de']) {
      for (const [width, height] of [
        [320, 568],
        [360, 640],
        [375, 667],
        [390, 844],
        [391, 797],
        [414, 896],
        [460, 820],
        [461, 800],
        [600, 900],
        [680, 920],
        [681, 900],
        [760, 980],
        [761, 930],
        [768, 1024],
        [844, 390],
        [940, 715],
        [941, 735],
        [1021, 735],
        [1024, 768],
        [1111, 700],
        [1250, 800],
        [1251, 800],
        [1366, 800],
        [1391, 800],
        [1461, 900],
        [1536, 940],
        [1600, 990],
      ]) {
        await compact.setViewportSize({ width, height });
        await compact.selectOption('#lang', lang);
        const overflow = async (selectors) =>
          compact.evaluate(
            (selectors) =>
              selectors.filter((q) => {
                const el = document.querySelector(q);
                return el && el.clientWidth && el.scrollWidth > el.clientWidth + 1;
              }),
            selectors
          );
        assert.deepEqual(
          await overflow(['header', '#tools', '#mobile', '#stage', 'footer', '#right-nav', '#left-nav']),
          [],
          lang + ' editor ' + width
        );
        const parent = width > 940 ? '#actions' : '#mobile';
        await compact.click(parent + ' ' + act('check-fit'));
        assert.deepEqual(
          await overflow(['#study', '.study-inputs', '.study-options', '.study-bottom', '.study-output']),
          [],
          lang + ' check fit ' + width
        );
        await compact.click('#study [data-fit=close]');
      }
    }
    await compact.close();
    const sample = await visit(1100, 820, 'ko-KR', '#sample=studio&width=70');
    await command(sample, 'check-fit');
    await sample.selectOption(fit('type'), 'nightstand');
    await sample.click('[data-fit=search]');
    await sample.waitForSelector(options);
    const n = await sample.locator('#pieces>g').count();
    await sample.click(study + form);
    assert.equal(await sample.locator('#pieces>g').count(), n + 1);
    assert.equal(await stored(sample), null);
    console.log('81 locale and viewport combinations, isolated trial and no network traffic passed.');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    if (errors.length) console.error(errors);
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
