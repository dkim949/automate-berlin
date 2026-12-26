// Run from the project root after building the map: node tools/check/explore.cjs [--release]
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')

const file = process.argv.includes('--release') ? 'Berlin-Now-Map.html' : 'dist/map/explore.html'
const url = pathToFileURL(path.resolve(__dirname, '../..', file)).href
const places = ['alexanderplatz', 'charlottenburg', 'tegel', 'tempelhof']

const { localities } = require('../../src/explore/berlin.json')
const captures = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'berlin-now-explore-'))

// Pick a painted part of the map away from the destination controls.
async function grayPoint(map) {
  return map.evaluate(el => {
    const canvas = el.querySelector('#cartography')
    const ctx = canvas.getContext('2d')
    for (const fx of [0.64, 0.4, 0.55, 0.32]) {
      for (const fy of [0.55, 0.45, 0.35, 0.65]) {
        const x = innerWidth * fx, y = innerHeight * fy
        const hit = document.elementFromPoint(x, y)
        if (!el.contains(hit) || hit.closest('button,a')) continue
        if (ctx.getImageData(fx * canvas.width, fy * canvas.height, 1, 1).data[3]) return {x, y}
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
    path: path.join(captures, 'explore-' + (mobile ? 'mobile-' : 'desktop-') + name + '.png'),
    animations: 'disabled',
  })

  // The camera is persisted only when a shortcut flight or a detail zoom ends.
  // Wait for that rendered pose instead of sleeping for the animation duration.
  async function settled(level, min = 0, max = Infinity) {
    await page.waitForFunction(([level, min, max]) => {
      const d = document.querySelector('#map').dataset
      const pose = history.state?.view
      return d.level === level && +d.scale >= min && +d.scale <= max &&
        pose?.scale === +d.scale && pose.x === +d.x && pose.y === +d.y &&
        (level === 'city' ? ['', '#map'].includes(location.hash) : location.hash === '#' + level)
    }, [level, min, max])
  }

  async function scene(place) {
    await settled(place)
    const art = page.locator({tegel:'#lake',alexanderplatz:'#blocks',charlottenburg:'#palace',tempelhof:'#field'}[place])
    assert.ok(await art.evaluate(canvas => {
      const rect = canvas.getBoundingClientRect()
      if (!canvas.checkVisibility({opacityProperty:true}) ||
          rect.width < innerWidth / 2 || rect.height < innerHeight * .4) return false
      const sample = document.createElement('canvas')
      sample.width = sample.height = 16
      const ctx = sample.getContext('2d')
      ctx.drawImage(canvas, 0, 0, 16, 16)
      return new Set(new Uint32Array(ctx.getImageData(0, 0, 16, 16).data.buffer)).size > 8
    }), 'Expected a visible, nonempty painting for '+place)
    await capture(place)
    return art
  }

  await page.addInitScript(() => {
    window.mapLabels = new Set()
    const proto = CanvasRenderingContext2D.prototype
    const draw = proto.fillText
    proto.fillText = function (text, ...args) {
      if (this.canvas.id === 'cartography') window.mapLabels.add(text)
      return draw.call(this, text, ...args)
    }
  })
  await page.goto(url)
  await settled('city')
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
  const fitScale = Number(await map.getAttribute('data-scale'))
  assert.ok(start.every(Number.isFinite) && start[0] > 0)
  assert.equal(localities.length, 97)
  assert.ok(await map.evaluate((el, labels) => {
    const {x,y,scale} = el.dataset
    const canvas = el.querySelector('#cartography')
    const ctx = canvas.getContext('2d')
    return labels.every(([cx,cy]) => {
      const px = canvas.width * (.5+(cx-x)*scale/innerWidth)
      const py = canvas.height * (.5+(cy-y)*scale/innerHeight)
      return ctx.getImageData(px, py, 1, 1).data[3] > 0
    })
  }, localities.map(l => l.label)), 'All 97 locality centers are painted')
  const land = await grayPoint(map)
  assert.ok(land, 'Expected a visible, inactive part of Berlin')
  if (mobile) await page.touchscreen.tap(land.x, land.y)
  else await page.mouse.click(land.x, land.y)
  await settled('city')
  await activate(page.locator('#plus'))
  await page.waitForFunction(z=>Math.abs(+document.querySelector('#map').dataset.zoom-z)<1e-7,start[0]*1.5)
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
  if (!mobile) assert.ok(await page.evaluate(() => window.mapLabels.size > 0))
  await capture('zoom')
  for (const place of places) {
    const pin = place === 'alexanderplatz'
    const source = page.locator((pin ? '#map .pin' : '#places button') + '[data-place="' + place + '"]')
    if (pin || mobile) await activate(source)
    else await source.press('Enter')
    const artwork = await scene(place)
    const detail = page.locator('#detail')
    const scale = Number(await map.getAttribute('data-scale'))
    const {width: initialWidth} = await artwork.boundingBox()
    await activate(detail)
    const expected=Math.min(260,scale*2)
    await settled(place,expected-.001,expected+.001)
    assert.ok((await artwork.boundingBox()).width >= initialWidth * expected / scale - 1)
    await page.keyboard.press('ArrowLeft')
    await activate(detail)
    await settled(place, scale-.001, scale+.001)
    assert.ok(Math.abs((await artwork.boundingBox()).width-initialWidth)<1)
    if (pin) {
      await page.goBack()
      await settled('city')
      assert.deepEqual(await camera(), saved)
      assert.ok(await source.evaluate(el => el === document.activeElement), 'Back restores pin focus')
      await page.goForward()
      await settled(place)
      assert.ok(await map.evaluate(el => el === document.activeElement))
      await activate(page.locator('#back'))
    } else {
      await page.keyboard.down('Escape')
      await settled('city')
      await page.keyboard.down('Escape')
      await page.keyboard.up('Escape')
    }
    await settled('city')
    assert.deepEqual(await camera(), saved, 'Restore map scale and center')
    assert.ok(await source.evaluate(el => el === document.activeElement), 'Restore focus')
  }
  await activate(page.locator('#minus'))
  await settled('city',fitScale,fitScale)
  assert.ok((await camera())[0] < saved[0])
  await activate(page.locator('#plus'))
  await activate(page.locator('#fit'))
  await settled('city',fitScale,fitScale)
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
    await activate(page.locator('#locator'))
    await settled('city')
    assert.deepEqual(await camera(), start, 'Locator resets to city fit')
    await client.detach()
  }

  // Reload the file itself so a previous map state cannot supply the scene.
  for(const place of places) {
    await page.goto('about:blank')
    await page.goto(url + '#'+place)
    await scene(place)
    await activate(page.locator('#back'))
    await settled('city')
  }
  assert.deepEqual(requests, [], 'Static route attempted an external HTTP request')
  assert.deepEqual(errors, [], 'Browser errors')
  await page.close()
  console.log(viewport.width, 'offline map, zoom, four scenes, return and direct link passed')
}

async function run() {
  console.log('Screenshots', captures)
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
