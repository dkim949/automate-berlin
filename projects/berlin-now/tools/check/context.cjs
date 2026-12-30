// Public metadata is simulated in this test. No network request can escape.
const {chromium}=require('playwright-core')
const bundled=require('@sparticuz/chromium')
const path=require('node:path')
const assert=require('node:assert/strict')
const {localities}=require('../../src/explore/berlin.json')
const origin='http://127.0.0.1:8123'
const url=origin+'/?live=1'
const key='a'.repeat(64), nextKey='b'.repeat(64)
const text={en:'New cycle route',de:'Neuer Radweg',ko:'새 자전거 도로'}
const [lat,lon]=localities.find(row=>row.code==='0106').coords

async function inspect(browser,width,height){
  const mobile=width<=480
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,
    reducedMotion:'reduce',serviceWorkers:'block'})
  p.setDefaultTimeout(7500)
  const errors=[],calls=[],jobs=[]
  let release,requested,hold=true,withdraw=false,revise=false
  const started=new Promise(resolve=>{requested=resolve})
  const pending=new Promise(resolve=>{release=resolve})
  p.on('pageerror',err=>errors.push(err.message))
  await p.route('**/*',async r=>{
    const loc=new URL(r.request().url()),id=loc.pathname.split('/').at(-1)
    if(loc.origin===origin&&loc.pathname==='/')return r.fulfill({path:path.resolve('dist/map/explore.html')})
    const now=Date.now(),time=Math.floor(now/1000)
    if(loc.hostname==='api.open-meteo.com'){
      return r.fulfill({json:{current:{temperature_2m:5,time,weather_code:3},
        daily:{sunrise:[time-3600],sunset:[time+3600]}}})
    }
    if(loc.origin!==origin||!['police','road','city','dwd','translate'].includes(id)){
      errors.push(loc.hostname+loc.pathname)
      return r.abort()
    }
    if(id==='translate'){
      const req=r.request().postDataJSON()
      assert.deepEqual(Object.keys(req).sort(),['ids','language'])
      assert(['en','ko'].includes(req.language))
      assert(req.ids.length<=4&&req.ids.every(k=>k===key||k===nextKey))
      assert.equal(req.ids.length,new Set(req.ids).size)
      jobs.push(req)
      requested()
      if(hold&&req.language==='en')await pending
      if(req.language==='ko'&&jobs.filter(j=>j.language==='ko').length===1)return r.fulfill({status:503})
      const translations=Object.fromEntries(req.ids.map(k=>[k,k===nextKey?null:text[req.language]]))
      return r.fulfill({json:{translations}}).catch(()=>{})
    }
    calls.push(id)
    if(id==='dwd')return r.fulfill({json:{time:now,warnings:{},vorabInformation:{}}})
    if(id==='road'){
      const items=Array.from({length:7},(_,i)=>{
        const x=lon+(i-3)*.0004,y=lat+.002+i*.00012
        return {properties:{id:'r'+i,objectState:'new',severity:'Vollsperrung',street:'Straße '+i,
          section:'zwischen A und B',content:'Leitungsarbeiten, Vollsperrung für den Kfz-Verkehr',validity:{from:'2020-04-04T15:00',to:null},
          tstore:new Date(now-300000-i*1000).toISOString()},
          geometry:{type:'GeometryCollection',geometries:[
            {type:'Point',coordinates:[x,y]},{type:'LineString',coordinates:[[x-.001,y],[x,y],[x+.002,y+.001]]},
          ]}}
      })
      return r.fulfill({headers:{'last-modified':new Date(now-5000).toUTCString()},
        json:{type:'FeatureCollection',features:withdraw?[]:items}})
    }
    const items=id==='city'?[{source:'Testamt',title:'Berlin',area:'',time:now-5000,
      link:'https://www.berlin.de/stadt/pressemitteilung.25.php'}]:[
      {source:'Polizei Berlin',title:revise?'Korrektur':text.de,titleKey:revise?nextKey:key,area:'Mitte',
        time:now-60000,link:'https://www.berlin.de/polizei/pressemitteilung.678.php'},
      {source:'Polizei Berlin',title:'Berlinweit',area:'berlinweit',time:now-2000,
        link:'https://www.berlin.de/polizei/pressemitteilung.679.php'},
    ]
    return r.fulfill({json:{checked:now,items:withdraw?[]:items}})
  })
  const visit=async code=>{
    await p.goto(url+'#area-'+code)
    await p.waitForSelector('#map[data-level=streets][data-area="'+code+'"]')
    await p.waitForFunction(()=>document.querySelectorAll('#digest [data-status=ready]').length===4)
    assert.equal(await p.locator('#land :is(.painting,#blocks,#shore,.actors):visible').count(),0)
  }
  const visibleTitle=mobile?'#teaser':'#area-stories [data-source=police] b'
  const translated=value=>p.waitForFunction(([selector,value])=>document.querySelector(selector)?.textContent===value,[visibleTitle,value])
  const open=()=>p.click('#reports')
  const close=()=>p.keyboard.press('Escape')
  const language=lang=>p.selectOption('#language',lang)
  await visit('0106')
  assert.equal(await p.locator('html').getAttribute('lang'),'en')
  assert.deepEqual(await p.locator('#language option').allTextContents(),['English','Deutsch','한국어'])
  await p.waitForSelector(visibleTitle+'[data-translation=Translating]')
  await started
  assert.equal(jobs.filter(j=>j.language==='en').length,1)
  await language('de')
  await translated(text.de)
  assert.equal(await p.locator(visibleTitle).getAttribute('data-translation'),null)
  hold=false
  release()
  await language('ko')
  await translated(text.ko)
  assert.match(await p.innerText('#reports'),mobile?/미테 구/:/교통 7건/)
  if(mobile){
    assert.match(await p.textContent('#reports time'),/발표/)
    assert.equal(await p.isVisible('#playback em'),true)
  }
  const labels=p.locator('#road-labels button')
  await labels.first().waitFor()
  const n=await labels.count()
  assert(n>0&&n<=(mobile?2:4))
  const overlap=await p.evaluate(()=>{
    const others=[...document.querySelectorAll('#position,#coverage,#weather,#locator,#lookup,#wc-shortcut,#reports,#controls,#measure')].map(e=>e.getBoundingClientRect())
    for(const node of document.querySelectorAll('.road-label')){
      const r=node.getBoundingClientRect()
      if(r.left<0||r.top<0||r.right>innerWidth||r.bottom>innerHeight)return true
      for(const b of others){
        if(b.width&&b.height&&r.left<b.right&&b.left<r.right&&r.top<b.bottom&&b.top<r.bottom)return true
      }
      others.push(r)
    }
    return false
  })
  assert(!overlap)
  assert.match(await labels.first().textContent(),/자동차 통제/)
  const id=await labels.first().getAttribute('data-item')
  if(mobile)await labels.first().tap()
  else await labels.first().click()
  await p.waitForSelector('#bulletin[open]')
  assert.equal(await p.inputValue('#scope'),'0106')
  assert.equal(await p.locator('article:focus').getAttribute('data-id'),id)
  assert.equal(await p.locator('#story-list article').count(),7)
  const road=await p.locator('#story-list article:focus').innerText()
  assert.match(road,/자동차 통제/)
  assert.match(road,/자동차 전면 통제/)
  assert.match(road,/A에서 B 사이/)
  await close()
  await open()
  assert.equal(await p.inputValue('#news-language'),'ko')
  assert.equal(await p.locator('#story-list article').first().getAttribute('data-source'),'road')
  const districtReport=p.locator('#story-list article[data-source=police]').first()
  if(mobile){
    assert.equal(await p.inputValue('#scope'),'0106')
    assert.equal(await p.locator('article:focus h3').textContent(),text.ko)
    assert.equal(await p.locator('#filters [data-source=all]').getAttribute('aria-pressed'),'true')
  }
  assert.equal(await districtReport.locator('h3').textContent(),text.ko)
  assert.match(await districtReport.textContent(),/미테 구/)
  assert.equal(await districtReport.locator('.original p').textContent(),text.de)
  assert.equal(await p.locator('#story-list .scope-group').count(),1)
  await p.selectOption('#news-language','en')
  await districtReport.scrollIntoViewIfNeeded()
  await p.waitForFunction(t=>document.querySelector('#story-list article[data-source=police] h3')?.textContent===t,text.en)
  assert.equal(await p.inputValue('#language'),'en')
  await p.selectOption('#news-language','ko')
  assert.equal(await districtReport.locator('h3').textContent(),text.ko)
  assert.equal(jobs.filter(j=>j.language==='ko').length,2,'one retry on 503, then use the cache')
  assert.equal(calls.length,4,'language switches must not request the indexes again')
  await close()
  await p.keyboard.press('0')
  await p.waitForSelector('#atlas[data-level=city]')
  assert.equal(await p.locator('.pin[data-area="01"]').getAttribute('data-updates'),'8')
  assert.equal(await p.locator('.pin[data-updates]').count(),1)
  await p.waitForSelector('#reports.has-preview')
  assert.match(await p.textContent('#reports'),/미테 구/)
  assert.match(await p.textContent('#reports time'),/발표/)
  await open()
  assert.equal(await p.inputValue('#scope'),'')
  assert.equal(await p.locator('article:focus h3').textContent(),text.ko)
  await close()
  if(!mobile){
    await p.locator('.pin[data-area="01"]').focus()
    await p.waitForSelector('#reports.has-preview')
    assert.match(await p.textContent('#reports'),/미테 구/)
  }
  await p.goto('about:blank')
  await visit('0102')
  assert.equal(await p.inputValue('#language'),'ko')
  await translated(text.ko)
  assert.equal(await labels.count(),0)
  assert.equal(await p.locator('#area-stories [data-source=road]').count(),0)
  assert.equal(await p.locator('#area-stories [data-source=police]').getAttribute('data-scope'),'01')
  await open()
  assert.equal(await p.locator('#story-list article').first().getAttribute('data-source'),'police')
  revise=true
  await p.click('#refresh')
  await p.waitForFunction(()=>document.querySelector('#story-list article h3')?.dataset.translation==='독일어 원문')
  assert.equal(await p.textContent('#story-list article:first-of-type h3'),'Korrektur')
  withdraw=true
  await p.click('#refresh')
  await p.waitForFunction(()=>!document.getElementById('refresh').disabled&&!document.querySelector('#story-list article'))
  assert.equal(await p.locator('.pin[data-updates]').count(),0)
  await p.click('#connect')
  await close()
  assert.equal(await p.locator('#area-stories:visible,#road-updates:visible,.road-label:visible').count(),0)
  assert.deepEqual(errors,[])
  console.log(width,'localized visible news, release scope, deduplication, corrections, withdrawal, road labels and map framing passed')
  await p.close()
}
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundled.executablePath(),args:process.env.CHROMIUM_PATH?[]:bundled.args})
  try{for(const dims of [[1674,962],[390,844],[320,568]])await inspect(b,...dims)}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
