export type Sky = 'clear' | 'cloudy' | 'rain' | 'snow'
export type Status = 'loading' | 'fresh' | 'stale' | 'offline'

// All times here are UTC epoch milliseconds. 'observed' is the model's valid
// time, not the download time and not a weather station measurement.
export type Reading = {
  temp: number
  code: number
  sky: Sky
  sunrise: number
  sunset: number
  observed: number
  fetched: number
  wind?:{speed:number,from:number,gust?:number}
  cloud?:number
  precipitation?:number
  apparent?:number
  quarters?:Quarter[]
  outlook?: {at:number,temp:number,sky:Sky,chance?:number}[]
}

const clock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Berlin',
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

export function berlin(d: Date) {
  const stamp = clock.format(d)
  return {
    hour: Number(stamp.slice(0, 2)),
    minute: Number(stamp.slice(3, 5)),
    second: Number(stamp.slice(6, 8)),
    time: stamp.slice(0, 5),
  }
}

const MINUTE = 60_000
const REFRESH = 15 * MINUTE
const STALE = 30 * MINUTE
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' })
export function berlinDay(ms: number) {
  return calendar.format(ms)
}

// Check the model timestamp on every clock tick too. After sleep the browser's
// scheduled network timer may still have time left even though the data expired.
export function isCurrent(reading: Reading, now: number) {
  return now >= reading.fetched && now - reading.observed < STALE
}

// Fixed landmarks only. Keep the existing pilot cache for Alexanderplatz.
const stations = {
  alexanderplatz: [52.5219, 13.4132],
  tegel: [52.5864839, 13.2733066],
  charlottenburg: [52.5209, 13.2957],
  tempelhof: [52.473306, 13.401389],
} as const
export type WeatherPlace = keyof typeof stations

export type Station={id:string,coords:number[]}
type Target=WeatherPlace|Station
function endpoint(place: Target) {
  const [latitude, longitude] = typeof place==='string'?stations[place]:place.coords
  return 'https://api.open-meteo.com/v1/dwd-icon?' + new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,weather_code'+(typeof place==='string'?'':',wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,cloud_cover,apparent_temperature'),
    daily: 'sunrise,sunset',
    timezone: 'Europe/Berlin',
    forecast_days: typeof place==='string'?'1':'2',
    ...(typeof place==='string'?{}:{hourly:'temperature_2m,weather_code,precipitation_probability',minutely_15:'precipitation',forecast_minutely_15:'10'}),
    timeformat: 'unixtime',
  })
}

function skyFor(code: number): Sky | undefined {
  if (code === 0 || code === 1) return 'clear'
  if ([2, 3, 45, 48].includes(code)) return 'cloudy'
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow'
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code)) return 'rain'
}

const within=(value:number,min:number,max:number)=>Number.isFinite(value)&&value>=min&&value<=max
// ICON timestamps are the ends of the preceding 15-minute accumulation.
export type Quarter = {end:number, mm:number}
const quarter = 15 * MINUTE
export function precipitationSlots(data:{time?:number[],precipitation?:number[]}|null, observed:number):Quarter[] {
  if(!Array.isArray(data?.time)||!Array.isArray(data.precipitation))return []
  const slots:Quarter[]=[]
  for(const [i,time] of data.time.entries()){
    if(!Number.isSafeInteger(time)||time*1000<=observed)continue
    const end=time*1000,mm=data.precipitation[i]
    if(end!==observed+(slots.length+1)*quarter||!within(mm,0,500))break
    slots.push({end,mm})
    if(slots.length===9)break
  }
  return slots
}

export function weatherDetails(current:Record<string,number>) {
  const {wind_speed_10m:speed,wind_direction_10m:from,wind_gusts_10m:gust,cloud_cover:cloud,precipitation}=current
  return {
    ...(within(speed,0,500)&&within(from,0,360)?{wind:{speed,from,...(within(gust,0,500)?{gust}:{})}}:{}),
    ...(within(current.apparent_temperature,-100,100)?{apparent:current.apparent_temperature}:{}),
    ...(within(cloud,0,100)?{cloud}:{}),
    ...(within(precipitation,0,500)?{precipitation}:{}),
  }
}

// Reject malformed model responses and corrupted or future-dated cache entries.
function valid(data: Reading, now: number): boolean {
  return Number.isFinite(data?.temp) && Math.abs(data.temp) < 70
    && Number.isInteger(data.code) && !!data.sky && data.sky === skyFor(data.code)
    && [data.fetched, data.observed, data.sunrise, data.sunset].every(Number.isSafeInteger)
    && data.fetched <= now && data.fetched > 0
    && data.observed > 0 && data.observed <= data.fetched + REFRESH
    && (data.wind===undefined||!!data.wind&&within(data.wind.speed,0,500)&&within(data.wind.from,0,360)
      &&(data.wind.gust===undefined||within(data.wind.gust,0,500)))
    && (data.cloud===undefined||within(data.cloud,0,100))
    && (data.precipitation===undefined||within(data.precipitation,0,500))
    && (data.apparent===undefined||within(data.apparent,-100,100))
    && (data.quarters===undefined||(Array.isArray(data.quarters)&&data.quarters.length<=9&&data.quarters.every(
      (q,i)=>q?.end===data.observed+(i+1)*quarter&&within(q.mm,0,500))))
    && (!data.outlook || (Array.isArray(data.outlook) && data.outlook.length <= 8 && data.outlook.every(
      h=>Number.isSafeInteger(h.at)&&h.at>data.observed&&h.at-data.observed<=9*3600000&&
        Number.isFinite(h.temp)&&Math.abs(h.temp)<70&&(h.chance===undefined||within(h.chance,0,100))&&['clear','cloudy','rain','snow'].includes(h.sky))))
    && data.sunrise < data.sunset
    && Math.abs(data.sunrise - data.observed) < 24 * 60 * MINUTE
    && Math.abs(data.sunset - data.observed) < 24 * 60 * MINUTE
}

function cached(key: string): Reading | null {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    return valid(data, Date.now()) ? data : null
  } catch {
    return null // Storage can be disabled or unavailable.
  }
}

async function download(place: Target, signal: AbortSignal): Promise<Reading> {
  const response = await fetch(endpoint(place), { signal, cache: 'no-store', referrerPolicy: 'no-referrer' })
  if (!response.ok) throw new Error('DWD ICON HTTP ' + response.status)
  const { current, daily, hourly, minutely_15, minutely_15_units, hourly_units } = await response.json()
  const sky = skyFor(current.weather_code)
  if (!sky) throw new Error('Unknown weather code')
  const ms = (value: number) => Number.isFinite(value) ? value * 1000 : NaN
  const outlook:NonNullable<Reading['outlook']>=[]
  if(Array.isArray(hourly?.time)) {
    for(let i=0;i<hourly.time.length && outlook.length<8;i++){
      const at=ms(hourly.time[i]), temp=hourly.temperature_2m?.[i], sky=skyFor(hourly.weather_code?.[i])
      const chance=hourly_units?.precipitation_probability==='%'?hourly.precipitation_probability?.[i]:undefined
      if(at>ms(current.time)&&at-ms(current.time)<=9*3600000&&Number.isFinite(temp)&&sky) outlook.push({at,temp,sky,...(within(chance,0,100)?{chance}:{})})
    }
  }
  const quarters=minutely_15_units?.precipitation==='mm'&&minutely_15_units?.time==='unixtime'
    ?precipitationSlots(minutely_15,ms(current.time)):[]
  const data = {
    ...(quarters.length?{quarters}:{}),
    ...(typeof place==='string'?{}:weatherDetails(current)),
    ...(outlook.length?{outlook}:{}),
    temp: current.temperature_2m, code: current.weather_code, sky,
    observed: ms(current.time), fetched: Date.now(),
    sunrise: ms(daily.sunrise[0]), sunset: ms(daily.sunset[0]),
  }
  if (!valid(data, data.fetched)) throw new Error('Invalid DWD ICON response')
  return data
}

export function watchWeather(cb: (reading: Reading | null, status: Status) => void,
  place: Target = 'alexanderplatz'): () => void {
  const key = `berlin-now:${typeof place==="string"?place:place.id}:dwd-icon:v1`
  let latest = cached(key)
  let stopped = false
  let pending: AbortController | null = null
  let timer: number | undefined
  let retry = MINUTE
  // A reload cannot tell whether an overdue refresh previously failed.
  // Validate that cache before showing its weather again.
  const started = Date.now()
  let retryAt = latest && started - latest.fetched >= REFRESH ? started : 0

  // A retry remains a failure until a replacement has passed validation.
  function emit() {
    if (!latest) return cb(null, retryAt ? 'offline' : 'loading')
    cb(latest, !retryAt && isCurrent(latest, Date.now()) ? 'fresh' : 'stale')
  }

  function schedule() {
    window.clearTimeout(timer)
    if (stopped || document.hidden) return
    const now = Date.now()
    const expiry = latest && !retryAt ? latest.observed + STALE : 0
    if (pending) {
      // The request has its own timeout. Expiration must not wait for either.
      if (expiry > now) timer = window.setTimeout(emit, expiry - now)
      return
    }
    const due = retryAt || (latest ? latest.fetched + REFRESH : now)
    // Reconcile wall time after silent sleep without increasing the fetch rate.
    const next = Math.min(due, now + MINUTE, expiry > now ? expiry : Infinity)
    timer = window.setTimeout(sync, Math.max(0, next - now))
  }

  async function sync() {
    if (stopped || document.hidden || pending) return
    window.clearTimeout(timer)
    const saved = cached(key)
    if (saved && (!latest || (saved.fetched > latest.fetched && saved.observed >= latest.observed))) {
      latest = saved
      retryAt = 0
      retry = MINUTE
    }
    const now = Date.now()
    // A wall-clock correction must not turn a bounded delay into hours.
    if (retryAt - now > REFRESH) retryAt = now
    if (retryAt > now || (!retryAt && latest && now >= latest.fetched && now - latest.fetched < REFRESH)) {
      emit()
      schedule()
      return
    }
    if (latest) emit()
    const request = new AbortController()
    pending = request
    schedule()
    const timeout = window.setTimeout(() => request.abort(), 12_000)
    try {
      const reading = await download(place, request.signal)
      if (request !== pending) return
      if (latest && latest.observed > reading.observed) throw new Error('Regressive weather sample')
      latest = reading
      retryAt = 0
      retry = MINUTE
      try { localStorage.setItem(key, JSON.stringify(latest)) } catch { /* use memory only */ }
    } catch {
      if (request !== pending) return
      retryAt = Date.now() + retry
      retry = Math.min(REFRESH, retry * 2)
    } finally {
      window.clearTimeout(timeout)
      if (request === pending) {
        pending = null
        schedule()
        emit()
      }
    }
  }

  function pause() {
    window.clearTimeout(timer)
    pending?.abort()
    pending = null
  }
  function visibility() {
    if (document.hidden) pause()
    else void sync()
  }
  function online() {
    // Supersede any stalled request. Its result cannot update the new one.
    pause()
    retry = MINUTE
    if (retryAt) retryAt = Date.now()
    void sync()
  }

  document.addEventListener('visibilitychange', visibility)
  window.addEventListener('pageshow', visibility)
  window.addEventListener('focus', visibility)
  window.addEventListener('online', online)
  if (!latest || document.hidden) emit()
  void sync()

  return () => {
    stopped = true
    pause()
    document.removeEventListener('visibilitychange', visibility)
    window.removeEventListener('pageshow', visibility)
    window.removeEventListener('focus', visibility)
    window.removeEventListener('online', online)
  }
}
