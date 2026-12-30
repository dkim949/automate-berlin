// Opt-in network smoke test. Pass --live and optionally the URL from briefing.py.
const { chromium }=require('playwright-core')
const { pathToFileURL }=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const local=process.argv.find(s=>s.startsWith('http:'))
const file=pathToFileURL(path.resolve('dist/map/explore.html')).href
const flag=process.argv.includes('--live')
if(local&&!/^http:\/\/127\.0\.0\.1:\d+\/\?live=1$/.test(local)) throw Error('Expected only the local map URL')
if(!flag) throw Error('Pass --live to request the public feeds')

async function previews(browser){
  const cases=[['rain','12','tegel'],['snow','04','charlottenburg'],['wind','07','tempelhof'],
    ['cloudy','04','charlottenburg'],['fog','01','alexanderplatz'],['storm','01','alexanderplatz'],
    ['clear','12','tegel'],['night','04','charlottenburg']]
  const page=await browser.newPage({viewport:{width:1280,height:760},reducedMotion:'reduce'})
  page.setDefaultTimeout(11000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin===new URL(local).origin&&url.pathname==='/')return route.continue()
    errors.push(url.pathname)
    return route.abort()
  })
  for(const [mode,code,site] of cases){
    if(mode==='cloudy')await page.setViewportSize({width:390,height:844})
    await page.goto(new URL('/?preview='+mode+'#district-'+code,local).href)
    await page.waitForSelector('#map[data-level="'+site+'"]')
    assert.equal(await page.getAttribute('[data-mode="'+mode+'"]','aria-pressed'),'true')
    assert.match(await page.textContent('#weather-label'),/Preview/)
    assert.equal(await page.locator('#digest [data-status=ready]').count(),0)
    assert.equal(await page.locator('#playback').getAttribute('data-paused'),'true')
    await page.click('#weather-button')
    await page.click('[data-mode=off]')
    assert.equal(new URL(page.url()).search,'')
    assert.equal(new URL(page.url()).hash,'#district-'+code)
  }
  assert.deepEqual(errors,[])
  console.log(cases.length,'preview links opened without feed requests')
  await page.close()
}
async function test(browser,url,standalone){
  const page=await browser.newPage({viewport:{width:1366,height:840},reducedMotion:'reduce'})
  page.setDefaultTimeout(23000)
  const expected=standalone?['www.dwd.de','api.viz.berlin.de','api.open-meteo.com']:['api.open-meteo.com']
  const localPaths=new Set()
  const requests=[],failures=[],errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',req=>{
    if(req.url().startsWith('http')){
      const u=new URL(req.url())
      requests.push(u.hostname)
      if(!standalone&&u.origin===new URL(local).origin)localPaths.add(u.pathname)
      if(!expected.includes(u.hostname)&&(!local||u.origin!==new URL(local).origin))errors.push(u.hostname)
    }
  })
  page.on('response',res=>{
    if(res.url().startsWith('http')){
      const u=new URL(res.url())
      console.log(standalone?'file':'local',u.hostname,u.pathname,res.status())
    }
  })
  page.on('requestfailed',req=>{
    if (req.url().startsWith('http')) failures.push([new URL(req.url()).hostname,req.failure()?.errorText])
  })
  await page.goto(url)
  await page.waitForSelector('#atlas[data-level=city]')
  if(standalone){
    assert.equal(requests.length,0)
    await page.click('#reports')
    await page.click('#connect')
    await page.keyboard.press('Escape')
    await page.click('#cards [data-area="01"]')
    await page.click('#weather-button')
    await page.click('[data-mode=auto]')
  }
  await page.waitForFunction(()=>[...document.querySelectorAll('#digest [data-status]')].every(node=>!['off','loading'].includes(node.dataset.status))&&
    document.getElementById('weather-label').textContent.includes('°C'))
  const status=await page.locator('#digest [data-feed]').evaluateAll(nodes=>Object.fromEntries(nodes.map(el=>[el.dataset.feed,el.dataset.status])))
  const wx=await page.textContent('#weather-label')
  const outlook=await page.locator('#outlook li').count()
  console.log({status,wx,outlook,failures})
  await page.click('#reports')
  console.log('Sources',await page.locator('#availability span').allTextContents())
  for(const key of ['dwd','road','city','police']){
    await page.click('#filters [data-source="'+key+'"]')
    const rows=page.locator('#story-list article')
    const n=await rows.count()
    console.log(key,'visible items in first batch',n)
    assert.equal(await page.locator('#story-list article a[rel=noreferrer]').count(),n)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(status,{dwd:'ready',road:'ready',city:standalone?'local':'ready',police:standalone?'local':'ready'})
  assert.match(wx,/°C/)
  assert.equal(outlook,6)
  assert(expected.every(host=>requests.includes(host)))
  if(!standalone)for(const source of ['police','road','city','dwd'])assert(localPaths.has('/api/'+source))
  await page.close()
}
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  const results=[]
  try{
    if(local)await previews(b).catch(e=>results.push(e))
    if(local)await test(b,local,false).catch(e=>results.push(e))
    await test(b,file,true).catch(e=>results.push(e))
    if(results.length)throw new AggregateError(results)
  }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
