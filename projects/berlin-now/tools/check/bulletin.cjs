// Browser fixtures for civic notices. All requests are intercepted locally.
const { chromium }=require('playwright-core')
const bundled=require('@sparticuz/chromium')
const assert=require('node:assert/strict')
const path=require('node:path')
const { stations }=require('../../src/explore/berlin.json')
const origin='http://127.0.0.1:8123'
const start=Date.parse('2026-12-29T11:00:00Z')
const minute=60000

async function check(browser,width){
  const mobile=width<600
  const p=await browser.newPage({viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile,
    reducedMotion:'reduce',serviceWorkers:'block'})
  const errors=[],calls=[]
  let bad=new Set(), retract=false,advertised=start
  p.setDefaultTimeout(7500)
  p.on('pageerror',err=>errors.push(err.message))
  await p.addInitScript(()=>localStorage.setItem('berlin-now:language','ko'))
  await p.clock.install({time:new Date(start)})
  await p.route('**/*',async r=>{
    const url=new URL(r.request().url())
    const headers={'access-control-allow-origin':'*','last-modified':new Date(advertised).toUTCString()}
    if(url.origin===origin&&url.pathname==='/')return r.fulfill({path:path.resolve('dist/map/explore.html')})
    const key=url.hostname==='www.dwd.de'?'dwd':url.hostname==='api.viz.berlin.de'?'road':
        url.origin===origin?url.pathname.split('/').at(-1):''
    if(!['dwd','police','city','road'].includes(key)){errors.push(url.hostname);return r.abort()}
    calls.push(key)
    assert.equal(r.request().headers().referer,undefined)
    if(bad.has(key))return r.fulfill({status:503,headers})
    if(key==='dwd'){
      const warn={event:'Muster',headline:'Testhinweis',level:3,start:start-minute,end:start+40*minute,
        description:'Testbeschreibung',instruction:'Beispiel'}
      const future={...warn,event:'Future',headline:'Stronger',level:4,start:start+10*minute}
      const advance={...warn,event:'Advance',headline:'Advance',level:5}
      const json={time:advertised,warnings:{111000000:retract?[]:[future,warn]},vorabInformation:{111000000:retract?[]:[advance]}}
      return r.fulfill({body:'warnWetter.loadWarnings('+JSON.stringify(json)+');',headers})
    }
    if(key==='road'){
      const [lat,lon]=stations.alexanderplatz.coords
      const geometry={type:'GeometryCollection',geometries:[
        {type:'Point',coordinates:[lon,lat]},
        {type:'LineString',coordinates:[[lon-.001,lat],[lon,lat],[lon+.004,lat+.001]]},
      ]}
      const properties={id:'test1',objectState:'new',severity:'Vollsperrung',street:'Teststraße',
        tstore:'2026-12-01T10:00:00Z',validity:{from:'2026-12-28T15:00',to:'2027-01-02T03:00'}}
      return r.fulfill({headers,json:{type:'FeatureCollection',features:[{properties,geometry}]}})
    }
    const items=(key==='police'?['Mitte','berlinweit','bezirksübergreifend','','Spandau']:['Mitte','']).map((area,i)=>({
      area,title:'Test '+key+' '+i+' <i>text</i>',time:advertised-(i+1)*minute,
      source:key==='city'?(area?'Bezirksamt Mitte':'Senatsverwaltung'):'Polizei Berlin',
      link:'https://www.berlin.de/'+(key==='city'?'ba-mitte':'polizei')+'/pressemitteilung.'+(i+1)+'.php',
    }))
    return r.fulfill({headers,json:{checked:advertised,items}})
  })
  const outcome=async(key,state)=>p.waitForSelector('#digest [data-feed="'+key+'"][data-status="'+state+'"]',{state:'attached'})
  const source=key=>p.click('#filters [data-source="'+key+'"]')
  const rows=key=>p.locator('#story-list article[data-source="'+key+'"]')
  const update=async()=>{
    await p.click('#refresh')
    await p.waitForFunction(()=>!document.getElementById('refresh').disabled)
  }
  await p.goto(origin+'/')
  await p.waitForSelector('#atlas[data-level=city]')
  assert.equal(calls.length,0)
  await p.click('#cards [data-area="01"]')
  await p.click('#edition')
  assert.equal(await p.inputValue('#scope'),'01')
  await p.click('#connect')
  for(const id of ['police','dwd','city','road'])await outcome(id,'ready')
  assert.equal(await p.locator('#story-list article').count(),8)
  assert.equal(await rows('dwd').first().locator('h3').textContent(),'Testhinweis')
  assert.match(await rows('dwd').last().textContent(),/예비/)
  assert.match(await p.textContent('#reports'),/발효 중 1건 .*예정 1건 .*예비 1건/)
  assert.match(await p.textContent('#digest [data-feed=dwd]'),/발효 중 1건/)
  assert.equal(await p.locator('#story-list article').first().getAttribute('data-source'),'dwd')
  assert.equal(await p.locator('#story-list article i').count(),0)
  assert.match(await rows('police').first().textContent(),/<i>text<\/i>/)
  assert.equal(await rows('police').count(),2)
  assert.equal(await rows('city').count(),2)
  await p.selectOption('#scope','0501')
  assert.equal(await rows('city').count(),1)
  assert.match(await rows('city').first().textContent(),/시 기관 발표/)
  assert.equal(await rows('police').count(),2)
  assert.equal(await rows('road').count(),0)
  await p.selectOption('#scope','0101')
  await source('police')
  assert.equal(await rows('police').locator('button').count(),1)
  await p.click('#story-list .scope-all')
  assert.equal(await rows('police').count(),5)
  await p.selectOption('#scope','01')
  await rows('police').locator('button').click()
  await p.waitForSelector('#map[data-area="01"][data-level=streets]')
  assert(await p.isVisible('#event-card'))
  assert(!await p.isVisible('#route'))
  assert.equal(await p.locator('#outline path.extent').getAttribute('data-area'),'01')
  await p.click('#event-open')
  assert.equal(await p.inputValue('#scope'),'01')
  await p.keyboard.press('Escape')
  await p.click('#event-dismiss')
  await p.goBack()
  await p.waitForSelector('#atlas.region-board[data-area="01"]')
  assert.match(await p.textContent('#digest [data-feed=road] em'),/2027\/01\/02/)
  assert.match(await p.textContent('#digest [data-feed=road] time'),/기준/)
  assert.equal(await p.getAttribute('#digest [data-feed=road]','data-local'),'true')
  assert.equal(await p.getAttribute('#digest [data-feed=dwd]','data-local'),'false')
  await p.click('#digest [data-feed=road]')
  await rows('road').locator('button').click()
  await p.waitForSelector('#route:visible')
  assert.equal(await p.locator('#map').getAttribute('data-area'),'0101')
  const colored=await p.locator('#route').evaluate(c=>{
    const raw=c.getContext('2d').getImageData(0,0,c.width,c.height).data
    let count=0
    for(let i=3;i<raw.length;i+=4) if (raw[i]>128) count++
    return count
  })
  assert(colored>200)
  await p.click('#event-dismiss')
  await p.goBack()
  await p.waitForSelector('#atlas.region-board[data-area="01"]')
  await p.click('#ambient')
  await p.clock.fastForward(11000)
  assert(await p.isVisible('#reports[data-state=warning]'))
  await p.keyboard.press('Escape')
  await p.click('#reports')
  bad=new Set(['dwd','police'])
  await update()
  await outcome('dwd','stale')
  assert.equal(await rows('police').count(),2)
  assert.match(await rows('police').first().textContent(),/갱신 실패/)
  assert.equal(await rows('city').count(),2)
  assert.match(await rows('dwd').first().textContent(),/갱신 실패/)
  assert.match(await p.textContent('#reports'),/갱신 실패/)
  await p.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))})
  const hiddenCount=calls.length
  await p.clock.fastForward(16*minute)
  assert.equal(calls.length,hiddenCount)
  advertised=start+16*minute
  await p.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))})
  await outcome('dwd','error')
  await outcome('police','error')
  assert.equal(await rows('dwd').count(),0)
  assert.equal(await rows('police').count(),0)
  assert(!await p.isVisible('#reports[data-state=warning]'))
  assert.doesNotMatch(await p.textContent('#digest [data-feed=dwd]'),/특보 없음/)
  bad.clear()
  retract=true
  await update()
  await outcome('dwd','ready')
  assert.equal(await rows('dwd').count(),0)
  assert.match(await p.textContent('#digest [data-feed=dwd]'),/특보 없음/)
  await p.click('#connect')
  await outcome('dwd','off')
  const offCount=calls.length
  await p.clock.fastForward(20*minute)
  assert.equal(calls.length,offCount)
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width,'scope, release metadata, route, visible warning, partial failure, expiry, recovery and opt-out passed')
}

;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundled.executablePath(),
    args:process.env.CHROMIUM_PATH?[]:bundled.args})
  try{for(const width of [1440,390])await check(b,width)}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
