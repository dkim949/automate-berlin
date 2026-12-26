import { test, type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import { berlin, watchWeather, type Reading, type Status, type WeatherPlace } from '../src/weather.ts'

test('Europe/Berlin uses a 24-hour clock and both DST transitions', () => {
  const local = (utc: string) => berlin(new Date(utc))
  assert.deepEqual(local('2026-03-28T23:09:10Z'), { hour: 0, minute: 9, second: 10, time: '00:09' })
  assert.equal(local('2026-03-29T00:59:59Z').time, '01:59')
  assert.equal(local('2026-03-29T01:00:00Z').time, '03:00')
  assert.equal(local('2026-10-25T00:15:00Z').time, '02:15')
  assert.equal(local('2026-10-25T01:15:00Z').time, '02:15')
})

const initial = Date.parse('2026-06-20T12:00:00Z')
const minute = 60_000
const settle = () => new Promise(resolve => setImmediate(resolve))

function browser(t: TestContext) {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: initial })
  const win = Object.assign(new EventTarget(), { setTimeout, clearTimeout })
  const doc = Object.assign(new EventTarget(), { hidden: false })
  const storage = new Map<string, string>()
  const results: Array<[Reading | null, Status]> = []
  const responses: Array<() => Promise<Response>> = []
  const calls: string[] = []
  const close: Array<() => void> = []
  const globals = {
    window: win, document: doc,
    localStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
    },
    fetch: (url: string, opts: RequestInit) => {
      calls.push(url)
      const next = responses.shift()
      if (next) return next()
      return new Promise<Response>((_, reject) => {
        opts.signal?.addEventListener('abort', () => reject(new Error('abort')))
      })
    },
  }
  t.after(() => { for (const stop of close) stop() })
  for (const [k, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, k)
    Object.defineProperty(globalThis, k, { value, writable: true, configurable: true })
    t.after(() => old ? void Object.defineProperty(globalThis, k, old) : void Reflect.deleteProperty(globalThis, k))
  }
  function model(code: number, when: number) {
    return Response.json({
      current: { temperature_2m: 19.5, weather_code: code, time: when / 1000 },
      daily: { sunrise: [(initial - 9 * 3600000) / 1000], sunset: [(initial + 7 * 3600000) / 1000] },
    })
  }
  return {
    calls, responses, storage, results, win, globals,
    code(code: number, when = Date.now()) {
      responses.push(async () => model(code, when))
    },
    // Even an aborted request can finish parsing after a newer request.
    hold(code: number) {
      let release!: () => void
      const wait = new Promise<void>(resolve => { release = resolve })
      responses.push(async () => {
        await wait
        return model(code, Date.now())
      })
      return release
    },
    hide(hidden: boolean) {
      doc.hidden = hidden
      doc.dispatchEvent(new Event('visibilitychange'))
    },
    async advance(ms: number) {
      t.mock.timers.tick(ms)
      await settle()
    },
    start(place?: WeatherPlace) {
      const stop = watchWeather((reading, status) => results.push([reading, status]), place)
      close.push(stop)
      return stop
    },
  }
}

test('loads ICON, decodes UTC seconds, reuses the latest cache and updates only while visible', async t => {
  const b = browser(t)
  b.code(61)
  const stop = b.start()
  await settle()
  assert.match(b.calls[0]!, /^https:\/\/api\.open-meteo\.com\/v1\/dwd-icon\?/)
  assert.equal(b.results[0]?.[1], 'loading')
  assert.deepEqual(b.results.at(-1), [{
    temp: 19.5, sky: 'rain', observed: initial, fetched: initial,
    sunrise: initial - 9 * 3600000, sunset: initial + 7 * 3600000, code: 61,
  }, 'fresh'])
  stop()
  await b.advance(5 * minute)
  b.start()
  await b.advance(10 * minute - 1)
  assert.equal(b.calls.length, 1)
  b.code(73, initial + 15 * minute)
  await b.advance(1)
  assert.equal(b.results.at(-1)?.[0]?.sky, 'snow')
  b.hide(true)
  await b.advance(40 * minute)
  assert.equal(b.calls.length, 2)
  b.code(3)
  b.hide(false)
  b.win.dispatchEvent(new Event('pageshow'))
  await settle()
  assert.equal(b.calls.length, 3)
  assert.equal(b.storage.size, 1)
  assert.equal(b.results.at(-1)?.[0]?.sky, 'cloudy')
})

test('eight simulated hours of 15-minute polling keep just one valid item', async t => {
  const b = browser(t)
  b.code(0)
  b.start()
  await settle()
  for (let i=1;i<32;i++) {
    b.code([0,2,63,73][i%4],initial + i*15*minute)
    await b.advance(15*minute)
    assert.equal(b.storage.size,1)
    assert.equal(b.results.at(-1)?.[0]?.observed,Date.now())
    assert.equal(b.results.at(-1)?.[1],'fresh')
  }
  await b.advance(15*minute-1)
  assert.equal(b.calls.length,32)
})

test('old model data stays stale even after a successful refresh', async t => {
  const b = browser(t)
  b.code(1, initial - 24 * minute)
  b.start()
  await settle()
  assert.equal(b.results.at(-1)?.[1], 'fresh')
  await b.advance(6 * minute)
  assert.equal(b.results.at(-1)?.[1], 'stale')
  b.code(1, initial - 24 * minute)
  await b.advance(9 * minute)
  assert.equal(b.results.at(-1)?.[1], 'stale')
  assert.equal(b.results.at(-1)?.[0]?.observed, initial - 24 * minute)
})

test('invalid data and HTTP errors never replace a good reading, reconnect triggers a retry', async t => {
  const b = browser(t)
  b.code(0)
  b.code(777)
  b.start()
  await settle()
  const original = [...b.storage.values()][0]
  await b.advance(15 * minute)
  assert.equal(b.results.at(-1)?.[1], 'stale')
  assert.equal(b.results.at(-1)?.[0]?.sky, 'clear')
  b.responses.push(async () => new Response('', { status: 502 }))
  await b.advance(minute)
  assert.equal([...b.storage.values()][0], original)
  b.code(95)
  b.win.dispatchEvent(new Event('online'))
  await settle()
  assert.equal(b.results.at(-1)?.[0]?.sky, 'rain')
  assert.equal(b.results.at(-1)?.[1], 'fresh')
})

test('storage unavailable, timeout, hidden in-flight request, resume, stop', async t => {
  const b = browser(t)
  b.globals.localStorage.getItem = () => { throw new Error('disabled') }
  b.globals.localStorage.setItem = () => { throw new Error('disabled') }
  const stop = b.start()
  await b.advance(12000)
  assert.deepEqual(b.results.at(-1), [null, 'offline'])
  await b.advance(minute)
  assert.equal(b.calls.length, 2)
  b.hide(true)
  b.code(1)
  b.hide(false)
  await settle()
  assert.equal(b.results.at(-1)?.[1], 'fresh')
  stop()
  await b.advance(30 * minute)
  b.win.dispatchEvent(new Event('online'))
  assert.equal(b.calls.length, 3)
})

const unavailable = async () => new Response(null, { status: 503 })

for (const trigger of ['timer', 'online', 'tab return']) {
  test(`a failed refresh stays stale through ${trigger} until a successful response`, async t => {
    const b = browser(t)
    b.code(61)
    b.start()
    await settle()
    b.responses.push(unavailable)
    await b.advance(15 * minute)
    assert.equal(b.results.at(-1)?.[1], 'stale')
    const afterFailure = b.results.length
    const release = b.hold(3)
    if (trigger === 'online') {
      b.win.dispatchEvent(new Event('online'))
    } else if (trigger === 'tab return') {
      b.hide(true)
      await b.advance(2 * minute)
      assert.equal(b.calls.length, 2)
      b.hide(false)
    } else {
      await b.advance(minute)
    }
    await settle()
    assert.equal(b.calls.length, 3)
    assert.equal(b.results.at(-1)?.[1], 'stale')
    assert.ok(b.results.slice(afterFailure).every(([, status]) => status === 'stale'))
    release()
    await settle()
    assert.equal(b.results.at(-1)?.[1], 'fresh')
    assert.equal(b.results.at(-1)?.[0]?.sky, 'cloudy')
  })
}

test('the previous model expires even while its replacement is pending', async t => {
  const b = browser(t)
  b.code(61, initial - 15 * minute + 5000)
  b.start()
  await settle()
  await b.advance(15 * minute)
  assert.equal(b.calls.length, 2)
  assert.equal(b.results.at(-1)?.[1], 'fresh')
  await b.advance(6000)
  assert.equal(b.results.at(-1)?.[1], 'stale')
  assert.equal(b.calls.length, 2)
})

test('reconnection restarts backoff at one minute after a long outage', async t => {
  const b = browser(t)
  for (let i = 0; i < 6; i++) b.responses.push(unavailable)
  b.start()
  await settle()
  for (const delay of [1, 2, 4, 8]) await b.advance(delay * minute)
  assert.equal(b.calls.length, 5)
  b.win.dispatchEvent(new Event('online'))
  await settle()
  assert.equal(b.calls.length, 6)
  assert.equal(b.results.at(-1)?.[1], 'offline')
  b.code(3)
  await b.advance(minute - 1)
  assert.equal(b.calls.length, 6)
  await b.advance(1)
  assert.equal(b.calls.length, 7)
  assert.equal(b.results.at(-1)?.[1], 'fresh')
})

test('online replaces a hung request and ignores its late response', async t => {
  const b = browser(t)
  const release = b.hold(61)
  b.start()
  await settle()
  b.code(3)
  b.win.dispatchEvent(new Event('online'))
  await settle()
  assert.equal(b.calls.length, 2)
  assert.equal(b.results.at(-1)?.[0]?.sky, 'cloudy')
  const stored = [...b.storage.values()]
  const delivered = b.results.length
  release()
  await settle()
  assert.equal(b.results.length, delivered)
  await b.advance(12_000)
  assert.equal(b.results.at(-1)?.[1], 'fresh')
  assert.deepEqual([...b.storage.values()], stored)
  assert.equal(b.calls.length, 2)
})

test('a clock jump during sleep invalidates the old model without a resume event', async t => {
  const b = browser(t)
  b.code(61)
  b.start()
  await settle()
  const timerTime = Date.now.bind(Date)
  t.mock.method(Date, 'now', () => timerTime() + 8 * 60 * minute)
  await b.advance(minute)
  assert.equal(b.results.at(-1)?.[1], 'stale')
  assert.equal(b.calls.length, 2)
})

test('reloading after a failed refresh does not revive unconfirmed rain', async t => {
  const b = browser(t)
  b.code(61)
  const stop = b.start()
  await settle()
  b.responses.push(unavailable)
  await b.advance(15 * minute)
  assert.equal(b.results.at(-1)?.[1], 'stale')
  stop()
  const resume = b.hold(1)
  const before = b.results.length
  b.start()
  await settle()
  assert.equal(b.calls.length, 3)
  assert.deepEqual(b.results.slice(before).map(([, status]) => status), ['stale'])
  resume()
  await settle()
  assert.equal(b.results.at(-1)?.[1], 'fresh')
})

test('setting the system clock back cannot extend a retry beyond the backoff cap', async t => {
  const b = browser(t)
  b.responses.push(unavailable)
  b.start()
  await settle()
  const timerTime = Date.now.bind(Date)
  t.mock.method(Date, 'now', () => timerTime() - 60 * minute)
  b.code(3)
  await b.advance(minute)
  assert.equal(b.calls.length, 2)
  assert.equal(b.results.at(-1)?.[1], 'fresh')
})

test('switching landmarks cannot apply a late response to the next scene', async t => {
  const b = browser(t)
  const release = b.hold(61)
  const stop = b.start('charlottenburg')
  await settle()
  stop()
  b.code(73)
  b.start('tempelhof')
  await settle()
  release()
  await settle()
  assert.equal(b.storage.size, 1)
  assert.equal(b.results.at(-1)?.[0]?.sky, 'snow')
  assert.equal(new URL(b.calls[0]!).searchParams.get('latitude'), '52.5209')
  assert.equal(new URL(b.calls[1]!).searchParams.get('longitude'), '13.401389')
})

test('the default pilot and the lake warm their caches independently', async t => {
  const b = browser(t)
  b.code(0)
  const stop = b.start()
  await settle()
  stop()
  b.code(61)
  const leave = b.start('tegel')
  await settle()
  leave()
  assert.equal(b.results.at(-1)?.[0]?.sky, 'rain')
  b.start('alexanderplatz')
  await settle()
  assert.equal(b.results.at(-1)?.[0]?.sky, 'clear')
  assert.equal(b.calls.length, 2)
  assert.equal(b.storage.size, 2)
})
