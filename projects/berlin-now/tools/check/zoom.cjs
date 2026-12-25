// Run from the project root after building: node tools/check/zoom.cjs [--release]
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')

const file = process.argv.includes('--release') ? 'Berlin-Now.html' : 'dist/index.html'
const url = pathToFileURL(path.resolve(__dirname, '../..', file)).href
const desktop = { width: 1280, height: 720 }
const mobile = { width: 390, height: 844 }
const city = { width: 1672, height: 941 }

function near(actual, expected, label) {
  assert.ok(Math.abs(actual - expected) <= 3, label + ': expected ' + expected + ', received ' + actual)
}

async function run() {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || await bundled.executablePath(),
    args: process.env.CHROMIUM_PATH ? [] : bundled.args.filter(x => /^(--in-process-gpu|--use-(gl|angle)=|--enable-unsafe-swiftshader)/.test(x)),
    headless: true,
  })
  try {
    const page = await browser.newPage({ viewport: desktop })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('https://api.open-meteo.com/v1/dwd-icon**', route => {
      const time = Math.floor(Date.now() / 1000)
      return route.fulfill({
        headers: { 'Access-Control-Allow-Origin': '*' },
        json: {
          current: { temperature_2m: 18.3, weather_code: 0, time },
          daily: { sunrise: [time - 5 * 3600], sunset: [time + 5 * 3600] },
        },
      })
    })

    const study = page.locator('#study')
    const overview = page.locator('#overview')
    const pause = page.locator('#pause')
    const capture = name => page.screenshot({path: path.join(__dirname, 'zoom-' + name + '.png')})
    const open = async address => {
      await page.goto(address)
      await page.locator('#loading').waitFor({state: 'hidden', timeout: 30000})
      await page.locator('#city > canvas').first().waitFor()
      await page.keyboard.press('1')
    }

    // Playwright considers a fully transparent element visible, so check parent opacity too.
    async function visible(selector, expected) {
      await page.waitForFunction(([selector, expected]) => {
        let el = document.querySelector(selector)
        let shown = !!el?.getClientRects().length
        for (; shown && el; el = el.parentElement) {
          const css = getComputedStyle(el)
          shown = css.visibility === 'visible' && Number(css.opacity) > 0.05
        }
        return shown === expected
      }, [selector, expected], { timeout: 5000 })
    }

    async function checkPreview() {
      await visible('#zoom-target', true)
      const target = page.locator('#zoom-target')
      const box = await target.boundingBox()
      const scale = Math.max(desktop.width / city.width, desktop.height / city.height)
      near(box.x, desktop.width / 2 + (640 - city.width / 2) * scale, 'Preview left')
      near(box.y, desktop.height / 2 + (480 - city.height / 2) * scale, 'Preview top')
      near(box.width, 768 * scale, 'Preview width')
      near(box.height, 432 * scale, 'Preview height')
      assert.equal(await target.evaluate(el => getComputedStyle(el).pointerEvents), 'none')
    }

    async function checkOverview() {
      await visible('#overview', true)
      await visible('#viewbox', true)
      await visible('#zoom-target', false)
      assert.equal(await study.getAttribute('aria-pressed'), 'true')
      const {width, height} = page.viewportSize()
      const {map, frame, button, widget} = await page.evaluate(() => {
        const overview = document.querySelector('#overview')
        const marker = document.querySelector('#viewbox')
        const image = overview.querySelector('img,canvas') || marker.offsetParent
        const rect = el => el.getBoundingClientRect().toJSON()
        return {map:rect(image), frame:rect(marker), button:rect(overview), widget:rect(document.querySelector('#weather'))}
      })
      assert.ok(button.left > width / 2 && button.top >= 0 && button.right <= width && button.bottom <= height)
      assert.ok(button.left >= widget.right || button.top >= widget.bottom, 'Overview must clear the weather badge')
      const scale = Math.max(width / 768, height / 432)
      near(frame.width, map.width * width / scale / city.width, 'Visible map width')
      near(frame.height, map.height * height / scale / city.height, 'Visible map height')
      near(frame.x + frame.width / 2, map.x + map.width * 1024 / city.width, 'Visible center X')
      near(frame.y + frame.height / 2, map.y + map.height * 696 / city.height, 'Visible center Y')
    }

    await open(url)
    await visible('#overview', false)
    await visible('#zoom-target', false)
    await study.hover()
    await checkPreview()
    await capture('preview')
    await page.mouse.move(400, 280)
    await visible('#zoom-target', false)
    await pause.click()
    await page.mouse.move(400, 280)
    assert.equal(await pause.getAttribute('aria-pressed'), 'true')
    await page.keyboard.press('Shift+Tab')
    assert.ok(await study.evaluate(el => el.matches(':focus-visible')), 'Keyboard focus reaches zoom')
    await checkPreview()
    await study.click()
    await page.mouse.move(400, 280)
    await page.waitForTimeout(1100)
    await checkOverview()
    await capture('detail')
    assert.equal(await pause.getAttribute('aria-pressed'), 'true')
    await overview.click()
    await visible('#overview', false)
    assert.equal(await study.getAttribute('aria-pressed'), 'false')
    await page.waitForTimeout(1100)
    await page.keyboard.press('z')
    await page.waitForTimeout(1100)
    await checkOverview()
    await page.keyboard.press('z')
    await visible('#overview', false)
    assert.equal(await study.getAttribute('aria-pressed'), 'false')
    console.log('Zoom preview, focus, paused toggle, overview return and Z passed')

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.setViewportSize(mobile)
    await page.goto('about:blank')
    await open(url + '#study')
    await checkOverview()
    await capture('mobile')
    await overview.click()
    await visible('#overview', false)
    await study.click()
    await checkOverview()
    assert.deepEqual(errors, [])
    console.log('Narrow view, direct entry and reduced-motion controls passed')
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
