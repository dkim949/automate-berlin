// End-to-end checks for the live path. No application internals are exported.
const assert = require('node:assert/strict')
const path = require('node:path')
const key = 'berlin-now:alexanderplatz:dwd-icon:v1'
const minute = 60_000
const start = Date.parse('2026-06-20T20:30:00Z')

async function observeSign(page, noFilter) {
  await page.addInitScript(disable => {
    const proto = CanvasRenderingContext2D.prototype
    const draw = proto.fillText
    proto.fillText = function (message, ...args) {
      if (String(message).includes('°C')) window.sign = message
      return draw.call(this, message, ...args)
    }
    if (!disable) return
    delete proto.filter
    const paint = proto.drawImage
    proto.drawImage = function (source, ...args) {
      const result = paint.call(this, source, ...args)
      if (this.canvas.width === 1672 && source.width === 84 && source.height === 48) {
        // Sample the softened lamp pool before its sharp streaks are added.
        const { data } = this.getImageData(912, 684, 40, 40)
        const alpha = data.filter((_, i) => i % 4 === 3)
        window.reflectionLevels = new Set(alpha).size
      }
      return result
    }
  }, noFilter)
}

async function checkDisplay(page, temperature, icon) {
  await page.waitForFunction(([expected, kind]) =>
    document.querySelector('#temperature').textContent === expected &&
    document.querySelector('#icon').dataset.kind === kind &&
    window.sign === expected + ' ' + document.querySelector('#clock').textContent,
  [temperature, icon])
  const text = await page.locator('#state').textContent()
  assert.equal(text.includes('날씨 갱신 지연'), icon === 'unknown')
}

async function scenarios(page, url, noFilter) {
  let now = start, code = 61, requests = 0, fail = false
  const retry = Promise.withResolvers()
  await page.clock.setFixedTime(now)
  await observeSign(page, noFilter)
  await page.route('https://api.open-meteo.com/v1/dwd-icon**', async route => {
    requests++
    if (requests === 3) await retry.promise
    return route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      status: fail ? 503 : 200,
      json: fail ? {} : {
        current: { temperature_2m: 11.6, weather_code: code, time: now / 1000 },
        daily: { sunrise: [start / 1000 - 17 * 3600], sunset: [start / 1000 - 3600] },
      }
    })
  })
  const advance = async (ms, event = 'focus') => {
    now += ms
    await page.clock.setFixedTime(now)
    if (event) await page.evaluate(type => window.dispatchEvent(new Event(type)), event)
  }
  const store = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key)
  await page.goto(url)
  await page.locator('#loading').waitFor({ state: 'hidden', timeout: 30000 })
  await checkDisplay(page, '12°C', 'rain')
  assert.equal((await store()).sky, 'rain')
  await page.keyboard.press('Space')
  await page.locator('#pause[aria-pressed=true]').waitFor()
  if (noFilter) {
    assert.equal(await page.evaluate(() => 'filter' in CanvasRenderingContext2D.prototype), false)
    const levels = await page.evaluate(() => window.reflectionLevels)
    // An unfiltered copy or a nearest-neighbor enlargement fails this check.
    assert.ok(levels > 10, 'Expected a softly graded lamp reflection, levels=' + levels)
    console.log('Reflection opacity levels', levels)
    await page.screenshot({path: path.join(__dirname, 'rain-fallback.png')})
    console.log('Rain renders with Canvas filter disabled')
    return
  }
  fail = true
  await advance(15 * minute)
  await checkDisplay(page, '–°C', 'unknown')
  assert.equal((await store()).sky, 'rain')
  fail = false
  code = 73
  const nextRequest = page.waitForRequest('https://api.open-meteo.com/**')
  await advance(minute, 'online')
  await nextRequest
  await checkDisplay(page, '–°C', 'unknown')
  retry.resolve()
  await checkDisplay(page, '12°C', 'snow')
  assert.equal(requests, 3)
  assert.equal((await store()).sky, 'snow')
  console.log('Rain, HTTP 503, pending retry, snow recovery and sign verified')

  // Compare a static facade at the same frozen time, toggling only weather.
  // Normal polling supplies clear, then a same-time reload supplies clouds.
  code = 0
  await advance(15 * minute)
  await checkDisplay(page, '12°C', 'night')
  const clip = {x: 747, y: 38, width: 120, height: 75}
  const clear = await page.screenshot({clip})
  assert.ok(clear.equals(await page.screenshot({clip})))
  await page.screenshot({path: path.join(__dirname, 'clear-night.png')})
  code = 3
  await page.evaluate(k => localStorage.removeItem(k), key)
  await page.reload()
  await page.locator('#loading').waitFor({state: 'hidden', timeout: 30000})
  await checkDisplay(page, '12°C', 'cloudy')
  await page.keyboard.press('Space')
  await page.locator('#pause[aria-pressed=true]').waitFor()
  const cloudy = await page.screenshot({clip})
  assert.ok(!clear.equals(cloudy), 'Clouds should change the night facade')
  await page.screenshot({path: path.join(__dirname, 'cloudy-night.png')})
  console.log('Clear and cloudy night facades differ at identical Berlin time')

  // Jump the wall clock only. The UI must expire on its next clock tick.
  const calls = requests
  await advance(8 * 60 * minute, null)
  await checkDisplay(page, '–°C', 'unknown')
  assert.equal(requests, calls)
  await page.screenshot({path: path.join(__dirname, 'delayed.png')})
  assert.match(await page.locator('#state').textContent(), /2026-06-20 23:01/)
  fail = true
  await advance((72 - 8) * 60 * minute, null)
  await page.reload()
  await page.locator('#loading').waitFor({state: 'hidden', timeout: 30000})
  await checkDisplay(page, '–°C', 'unknown')
  assert.match(await page.locator('#state').textContent(), /2026-06-20 23:01/)
  assert.equal(await page.evaluate(() => localStorage.length), 1)
  console.log('8-hour silent clock jump and 3-day offline reload verified')
}

module.exports = { observeSign, checkDisplay, scenarios }
