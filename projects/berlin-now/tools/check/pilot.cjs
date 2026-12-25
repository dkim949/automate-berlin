// From berlin-now after building: node tools/check/pilot.cjs [--probe | --mock | --weather | --scenarios | --no-filter] [--release]
// The normal run opens the real local build without mocking or intercepting traffic.
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')

async function run() {
  const checks = require('./weather.cjs')
  const noFilter = process.argv.includes('--no-filter')
  const scenarios = noFilter || process.argv.includes('--scenarios')
  const mock = scenarios || process.argv.includes('--mock') || process.env.MOCK_WEATHER === '1'
  const probe = process.argv.includes('--probe')
  const browser = await chromium.launch({
    proxy: !mock && process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY } : undefined,
    executablePath: process.env.CHROMIUM_PATH || await bundled.executablePath(),
    args: process.env.CHROMIUM_PATH ? [] : bundled.args.filter(x => /^(--in-process-gpu|--use-(gl|angle)=|--enable-unsafe-swiftshader)/.test(x)),
    headless: true,
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.setDefaultTimeout(15000)
    const errors = []
    page.on('console', m => {
      if (['error', 'warning'].includes(m.type())) console.warn('[console]', m.type(), m.text().slice(0, 360))
      if (m.type() === 'error' && !m.text().includes('Failed to load resource')) errors.push(m.text().slice(0, 360))
    })
    page.on('pageerror', e => {
      errors.push(e.message)
      console.error('[pageerror]', e.message)
    })
    page.on('requestfailed', r => console.warn('[request failed]', r.url().slice(0, 100), r.failure()))
    page.on('response', r => {
      if (r.url().includes('open-meteo.com')) console.log('[weather]', mock ? 'mock' : 'live', r.status())
    })
    if (probe) {
      await page.setContent('<!doctype html><canvas width="16" height="16"></canvas>')
      const info = await page.evaluate(() => {
        const c = document.querySelector('canvas')
        const gl = c.getContext('webgl2') || c.getContext('webgl')
        if (!gl) return null
        gl.clearColor(0, 1, 0, 1)
        gl.clear(gl.COLOR_BUFFER_BIT)
        const pixel = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        return { version: gl.getParameter(gl.VERSION), pixel: [...pixel] }
      })
      console.log('[WebGL]', browser.version(), info)
      assert.deepEqual(info?.pixel, [0, 255, 0, 255])
      return
    }
    const file = process.argv.includes('--release') ? '../../Berlin-Now.html' : '../../dist/index.html'
    const url = pathToFileURL(path.resolve(__dirname, file)).href
    if (scenarios) {
      await checks.scenarios(page, url, noFilter)
      assert.deepEqual(errors, [])
      return
    }
    if (process.argv.includes('--weather')) await checks.observeSign(page, false)
    if (mock) {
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
    }

    const canvas = page.locator('#city > canvas').first()
    const loading = page.locator('#loading')
    async function logState(label) {
      console.log(label, await page.evaluate(() => {
        const c = document.querySelector('canvas')
        const txt = id => document.getElementById(id)?.textContent?.trim().slice(0, 120)
        return { canvas: c && [c.width, c.height], state: txt('state'), weather: txt('temperature'), time: txt('clock'), loading: txt('loading') }
      }))
    }
    async function mode(value) {
      await page.locator('#weather').click()
      await page.locator('#modes button[data-mode="' + value + '"]').click()
      await page.locator('#picker').waitFor({ state: 'hidden' })
    }
    async function capture(label) {
      await page.mouse.move(600, 400)
      await page.waitForTimeout(1800)
      await logState(label)
      await page.screenshot({ path: path.join(__dirname, label + '.png') })
    }
    async function assertPressed(id, pressed) {
      await page.locator('#' + id + '[aria-pressed="' + pressed + '"]').waitFor({ state: 'attached', timeout: 5000 })
    }

    try {
      await page.goto(url)
      await loading.waitFor({ state: 'hidden', timeout: 30000 })
      await canvas.waitFor({ state: 'visible', timeout: 30000 })
      assert.ok(await canvas.evaluate(c => c.width > 0 && c.height > 0))
      assert.ok(await loading.isHidden())
      await page.waitForTimeout(1800)
      await logState('initial')
      if (process.argv.includes('--weather')) {
        await page.waitForFunction(()=>!!localStorage.getItem('berlin-now:alexanderplatz:dwd-icon:v1'),null,{timeout:13000})
        const reading = await page.evaluate(()=>JSON.parse(localStorage.getItem('berlin-now:alexanderplatz:dwd-icon:v1')))
        const age = await page.evaluate(ts => Date.now() - ts, reading.observed)
        assert.ok(age >= -15 * 60_000 && age < 30 * 60_000, 'Weather model is outside its valid window')
        const label = Math.round(reading.temp)+'°C'
        const icon = reading.sky === 'clear' ? await page.locator('#icon').getAttribute('data-kind') : reading.sky
        if (reading.sky === 'clear') assert.ok(['day','night'].includes(icon))
        await checks.checkDisplay(page, label, icon)
        console.log('Verified model value',reading.temp,'at',new Date(reading.observed).toISOString(),label)
        assert.deepEqual(errors, [])
        assert.equal(await page.locator('template#licenses').count(),1)
        assert.equal(await page.locator('script[src]').count(),0)
        const first = await page.screenshot()
        await page.waitForTimeout(1200)
        assert(!first.equals(await page.screenshot()), 'Visible animation expected')
        console.log('Standalone source, notices and animation verified')
        return
      }
      if (mock) assert.match(await page.locator('#temperature').innerText(), /18/)
      for (const preset of ['day', 'cloudy', 'night', 'rain', 'snow']) {
        await mode(preset)
        await capture(preset)
        await assertPressedMode(preset)
      }
      async function assertPressedMode(name) {
        assert.equal(await page.locator('#modes button[aria-pressed="true"]').getAttribute('data-mode'),name)
      }
      await mode('day')
      await page.locator('#study').click()
      await assertPressed('study', true)
      await capture('study')
      await canvas.click({ position: { x: 500, y: 440 } })
      await page.keyboard.press('z')
      await assertPressed('study', false)
      await page.locator('#pause').click()
      await assertPressed('pause', true)
      await canvas.click({ position: { x: 500, y: 440 } })
      await page.keyboard.press('Space')
      await assertPressed('pause', false)
      await page.locator('#weather').click()
      await page.locator('#picker').waitFor({ state: 'visible' })
      await page.keyboard.press('Escape')
      await page.locator('#picker').waitFor({ state: 'hidden' })
      await page.keyboard.press('0')
      await assertPressedMode('live')
      if (mock) {
        assert.equal(await page.locator('#temperature').innerText(),'18°C')
        assert.equal(await page.evaluate(()=>localStorage.length),1)
      }
      await page.setViewportSize({width:390,height:844})
      await page.locator('#weather').click()
      await page.locator('#picker').waitFor({ state: 'visible' })
      await page.waitForTimeout(500)
      const fits=await page.evaluate(()=>['weather','picker','tools','credit'].every(id=>{
        const r=document.getElementById(id).getBoundingClientRect()
        return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight
      }))
      assert.equal(fits,true)
      await page.screenshot({path:path.join(__dirname,'narrow.png')})
      console.log('Narrow view passed')
      assert.deepEqual(errors, [])
      console.log('Pilot smoke test passed')
    } catch (e) {
      await logState('failure').catch(() => {})
      throw e
    }
  } finally {
    await browser.close()
  }
}
run().catch(e => { console.error(e); process.exitCode = 1 })
