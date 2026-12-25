// Run from the project root after building the map: node tools/check/explore.cjs [--release]
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')

const file = process.argv.includes('--release') ? 'Berlin-Now-Map.html' : 'dist/map/explore.html'
const url = pathToFileURL(path.resolve(__dirname, '../..', file)).href
const places = ['alexanderplatz', 'tegel']

// Find land away from the controls, even when the decorative SVG ignores pointer events.
async function grayPoint(map) {
  return map.evaluate(el => {
    const box = el.getBoundingClientRect()
    const paths = [...el.querySelectorAll('svg path')].filter(p => !p.closest('button') && p.getScreenCTM())
    for (const fx of [0.64, 0.4, 0.55, 0.32]) {
      for (const fy of [0.65, 0.55, 0.45, 0.35]) {
        const x = box.x + box.width * fx, y = box.y + box.height * fy
        const hit = document.elementFromPoint(x, y)
        if (!el.contains(hit) || hit.closest('button,a')) continue
        if (paths.some(p => p.isPointInFill(new DOMPoint(x, y).matrixTransform(p.getScreenCTM().inverse())))) {
          return {x, y}
        }
      }
    }
  })
}

async function check(browser, mobile) {
  const viewport = mobile ? {width: 390, height: 844} : {width: 1440, height: 900}
  const page = await browser.newPage({
    viewport, isMobile: mobile, hasTouch: mobile, offline: true,
    reducedMotion: mobile ? 'reduce' : 'no-preference', serviceWorkers: 'block',
  })
  page.setDefaultTimeout(10000)
  const requests = [], errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', req => {
    if (/^https?:/.test(req.url())) requests.push(req.url().split('?')[0])
  })
  const map = page.locator('#map')
  const camera = () => map.evaluate(({dataset: d}) => [d.zoom, d.x, d.y].map(Number))
  const activate = control => mobile ? control.tap() : control.click()
  const capture = name => page.screenshot({
    path: path.join(__dirname, 'explore-' + (mobile ? 'mobile-' : 'desktop-') + name + '.png'),
    animations: 'disabled',
  })

  async function overview() {
    await page.locator('#atlas').waitFor()
    await page.locator('#scene').waitFor({state: 'hidden'})
    assert.ok(['', '#map'].includes(new URL(page.url()).hash), 'Expected the map URL')
  }

  async function scene(place) {
    await page.locator('#scene').waitFor()
    await page.waitForURL(url + '#' + place)
    // Reject a broken image, a blank canvas, or a locator shown without its scene.
    await page.waitForFunction(() => [...document.querySelectorAll('#scene img, #scene canvas')].some(art => {
      const rect = art.getBoundingClientRect()
      if (rect.width < innerWidth / 2 || rect.height < innerHeight / 2) return false
      if (art instanceof HTMLImageElement && !art.naturalWidth) return false
      const sample = document.createElement('canvas')
      sample.width = sample.height = 16
      const ctx = sample.getContext('2d')
      ctx.drawImage(art, 0, 0, 16, 16)
      return new Set(new Uint32Array(ctx.getImageData(0, 0, 16, 16).data.buffer)).size > 8
    }))
    await capture(place)
  }

  await page.goto(url)
  await overview()
  for (const selector of ['#map .pin[data-place]', '#places button[data-place]']) {
    const controls = page.locator(selector)
    assert.deepEqual(await controls.evaluateAll(els => els.map(el => el.dataset.place).sort()), places)
    for (const control of await controls.all()) {
      const box = await control.boundingBox()
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width + 1 &&
        box.y + box.height <= viewport.height + 1, 'Destination must fit on screen')
      await control.click({trial: true})
    }
  }
  await page.mouse.move(1,1)
  await capture('map')
  const start = await camera()
  assert.ok(start.every(Number.isFinite) && start[0] > 0)
  const land = await grayPoint(map)
  assert.ok(land, 'Expected a visible, inactive part of Berlin')
  if (mobile) await page.touchscreen.tap(land.x, land.y)
  else await page.mouse.click(land.x, land.y)
  await overview()
  await activate(page.locator('#plus'))
  const zoomed = await camera()
  assert.ok(zoomed[0] > start[0])
  if (!mobile) {
    const p = await grayPoint(map)
    await page.mouse.move(p.x, p.y)
    await page.mouse.down()
    await page.mouse.move(p.x + 35, p.y + 20, {steps: 6})
    await page.mouse.up()
    const dragged = await camera()
    assert.notDeepEqual(dragged.slice(1), zoomed.slice(1), 'Drag should pan the map')
    await map.press('ArrowLeft')
    assert.notDeepEqual((await camera()).slice(1), dragged.slice(1), 'Arrow keys should pan')
  }

  const saved = await camera()
  assert.equal(await page.locator('#map .districts path').count(), 97)
  assert.ok(await page.locator('.locality:visible').count() > 0 || mobile)
  await capture('zoom')
  for (const place of places) {
    const pin = mobile || place === 'alexanderplatz'
    const source = page.locator((pin ? '#map .pin' : '#places button') + '[data-place="' + place + '"]')
    if (pin) await activate(source)
    else await source.press('Enter')
    await scene(place)
    const detail = page.locator('#detail')
    const artwork = page.locator('#art > :is(img,canvas)')
    const {width: initialWidth} = await artwork.boundingBox()
    await activate(detail)
    assert.ok((await artwork.boundingBox()).width > initialWidth * 1.8)
    await page.keyboard.press('ArrowLeft')
    await activate(detail)
    assert.ok(Math.abs((await artwork.boundingBox()).width-initialWidth)<1)
    if (mobile) await page.locator(place === 'tegel' ? '#locator' : '#back').tap()
    else if (place === 'tegel') await page.keyboard.press('Escape')
    else await page.goBack()
    await overview()
    assert.deepEqual(await camera(), saved, 'Restore map scale and center')
    if (!mobile) assert.ok(await source.evaluate(el => el === document.activeElement), 'Restore focus')
  }
  await activate(page.locator('#minus'))
  assert.ok((await camera())[0] < saved[0])
  await activate(page.locator('#plus'))
  await activate(page.locator('#fit'))
  assert.deepEqual(await camera(), start, 'Fit should restore the original map')

  if (mobile) {
    // Real two-finger touch events through the Chromium test protocol.
    const client = await page.context().newCDPSession(page)
    const touch = (type, gap) => client.send('Input.dispatchTouchEvent', {
      type, touchPoints: gap ? [{x:195-gap, y:386, id:1}, {x:195+gap, y:386, id:2}] : [],
    })
    await touch('touchStart', 25)
    await touch('touchMove', 50)
    await touch('touchEnd', 0)
    assert.ok((await camera())[0] > 1.8, 'Pinch should enlarge the map')
    await activate(page.locator('#fit'))
    await client.detach()
  }

  // Reload the file itself so a previous map state cannot supply the scene.
  await page.goto('about:blank')
  await page.goto(url + '#tegel')
  await scene('tegel')
  await activate(page.locator('#back'))
  await overview()
  assert.deepEqual(requests, [], 'Static route attempted an external HTTP request')
  assert.deepEqual(errors, [], 'Browser errors')
  await page.close()
  console.log(viewport.width, 'offline map, zoom, both scenes, return and direct link passed')
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || await bundled.executablePath(),
    args: process.env.CHROMIUM_PATH ? [] : bundled.args.filter(x => /^(--in-process-gpu|--use-(gl|angle)=|--enable-unsafe-swiftshader)/.test(x)),
    headless: true,
  })
  try {
    await check(browser, false)
    await check(browser, true)
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
