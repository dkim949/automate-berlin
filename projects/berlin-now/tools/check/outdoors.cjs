// Browser checks against a fixed loopback origin. Intercept every request.
const {chromium}=require('playwright-core')
const bundled=require('@sparticuz/chromium')
const assert=require('node:assert/strict')
const path=require('node:path')
const snapshot=require('../../src/explore/toilets.json')
// The original ALKIS geometries put these two pins outside the published district.
const eligible=snapshot.places.filter(p=>![5002,6103].includes(p.id))
const origin='http://127.0.0.1:8123'
const url=origin+'/#area-0106'
const clock=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Berlin'})
const minute=60000

async function inspect(browser,width,height,lang){
  const mobile=width<=760
  const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'})
  p.setDefaultTimeout(10000)
  const errors=[],calls=[]
  const click=selector=>mobile?p.tap(selector):p.click(selector)
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(lang=>localStorage.setItem('berlin-now:language',lang),lang)
  await p.route('**/*',async r=>{
    const loc=new URL(r.request().url())
    const now=Date.now(),start=Math.floor(now/900000)*900
    if(loc.origin===origin&&loc.pathname==='/')return r.fulfill({path:path.resolve('dist/map/explore.html')})
    calls.push(loc.pathname)
    if(loc.hostname==='api.open-meteo.com'){
      assert.equal(loc.searchParams.get('minutely_15'),'precipitation')
      return r.fulfill({json:{
        current:{temperature_2m:8,time:start,weather_code:3,apparent_temperature:4.2},
        minutely_15_units:{time:'unixtime',precipitation:'mm'},
        minutely_15:{time:Array.from({length:10},(_,i)=>start+i*900),precipitation:[5,0,.2,0,0,.3,0,0,0,0]},
        hourly_units:{precipitation_probability:'%'},
        hourly:{time:[start+3600,start+7200],temperature_2m:[7,6],weather_code:[3,3],precipitation_probability:[0,null]},
        daily:{sunrise:[start-1200],sunset:[start+1800]},
      }})
    }
    const ok=loc.origin===origin
    if(ok&&loc.pathname==='/api/stations')return r.fulfill({json:{rows:[
      {name:'010 Wedding',lat:'52.54',lng:'13.35',code:'mc010',stationgroups:['background']}]}})
    if(ok&&loc.pathname==='/api/air')return r.fulfill({json:{checked:now,rows:[
      {station:'mc010',datetime:new Date(now-60*minute).toISOString(),grade:lang==='de'?'U':4}]}})
    if(ok&&loc.pathname==='/api/pollen')return lang==='en'?r.fulfill({status:503}):r.fulfill({json:{
      issued:clock.format(now)+' 00:00 Uhr',pollen:{Birke:{today:'3',tomorrow:'0'},Erle:{today:'1',tomorrow:'2'}}}})
    errors.push(loc.hostname+loc.pathname)
    return r.abort()
  })
  await p.goto(url)
  await p.waitForSelector('#wc-shortcut')
  await click('#wc-shortcut')
  assert.equal(await p.inputValue('#wc-area'),'0106')
  await p.selectOption('#wc-area','')
  assert.match(await p.innerText('#results h3'),new RegExp('^'+eligible.length+'[^0-9]'))
  await click('[data-filter=free]')
  await click('[data-filter=access]')
  const expected=eligible.filter(p=>p.fee===0&&p.access==='ja')
  assert.match(await p.innerText('#results h3'),new RegExp('^'+expected.length+'[^0-9]'))
  await p.fill('#query','ZZZZZZZ')
  assert.equal(await p.locator('#results button').count(),0)
  await click('[data-filter=free]')
  await click('[data-filter=access]')
  const entry=snapshot.places.find(p=>p.name.includes('Alexanderplatz')&&p.fee>0)
  await p.fill('#query','Alexanderplatz')
  await click('[data-wc="'+entry.id+'"]')
  await p.waitForSelector('#wc-sign')
  assert.equal(await p.textContent('#wc-name'),entry.name)
  const route=await p.getAttribute('#wc-route','href')
  assert.equal(new URL(route).searchParams.get('destination'),[...entry.coords].reverse().join(','))
  assert.ok(p.url().endsWith('#wc-'+entry.id))
  const marker=await p.locator('#wc-sign').boundingBox()
  assert.ok(Math.abs(marker.x+marker.width/2-width/2)<1)
  const card=await p.locator('#wc-card').boundingBox()
  assert.ok(card.y>marker.y+marker.height||card.x+card.width<marker.x)
  await p.goBack()
  await p.waitForSelector('#atlas[data-area="0106"]')
  await p.goForward()
  await p.waitForSelector('#wc-sign')
  await p.reload()
  await p.waitForSelector('#wc-sign')
  await click('#wc-close')
  assert.ok(await p.isHidden('#wc-sign'))
  await click('#reports')
  assert.equal(await p.getAttribute('#events','href'),'https://www.berlin.de/land/kalender/?b=6')
  await p.selectOption('#scope','10')
  assert.equal(await p.getAttribute('#events','href'),'https://www.berlin.de/land/kalender/?b=1')
  await p.selectOption('#scope','')
  assert.equal(await p.getAttribute('#events','href'),'https://www.berlin.de/land/kalender/')
  await p.keyboard.press('Escape')
  assert.deepEqual(calls,[])
  await click('#weather-button')
  await click('[data-mode=auto]')
  await p.waitForFunction(()=>document.querySelector('#weather-label').textContent.includes('°C'))
  assert.deepEqual(calls,['/v1/dwd-icon'])
  await click('#weather-button')
  await p.waitForFunction(()=>document.querySelector('#air-info').textContent.includes('Wedding'))
  await p.waitForFunction(()=>document.querySelector('#pollen-info').textContent.match(/Birke|자작나무|No current reading/))
  if(lang!=='en'){
    await click('#species summary')
    assert.equal(await p.locator('#species tr').count(),9)
    await click('#species summary')
  }
  assert.equal(await p.getAttribute('#air-info','data-grade'),lang==='de'?'':'4')
  assert.equal(await p.locator('#rain-grid button').count(),8)
  await click('#rain-grid li:nth-child(2) button')
  assert.match(await p.innerText('#rain-grid div'),/0[,.]2 mm/)
  assert.match(await p.innerText('#rain-grid strong'),/0[,.]5 mm/)
  assert.deepEqual(await p.locator('#outlook li span').allTextContents(),['0%'])
  assert.match(await p.innerText('#daylight-info'),/4°C/)
  assert.equal(await p.locator('#weather-panel').evaluate(el=>el.scrollWidth>el.clientWidth),false)
  await p.keyboard.press('Escape')
  await p.selectOption('#language',lang==='en'?'ko':'en')
  await click('#weather-button')
  assert.deepEqual(calls.sort(),['/api/air','/api/pollen','/api/stations','/v1/dwd-icon'])
  await click('[data-mode=rain]')
  await click('#weather-button')
  assert.ok(await p.isHidden('#rain-grid'))
  assert.ok(await p.isHidden('#outdoor-info'))
  assert.deepEqual(errors,[])
  console.log(width,lang,'WC filter, exact destination, Back, district links, 15-minute totals, air and pollen isolation passed')
  await p.close()
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundled.executablePath(),args:process.env.CHROMIUM_PATH?[]:bundled.args})
 try{for(const dims of [[1440,900,'en'],[390,844,'ko'],[320,568,'de'],[667,375,'ko']])await inspect(b,...dims)}
 finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
