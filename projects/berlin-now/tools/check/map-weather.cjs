// Run after building. Only --live contacts Open-Meteo.
const assert=require('node:assert/strict')
const { chromium }=require('playwright-core')
const { pathToFileURL }=require('node:url')
const path=require('node:path')
const url=pathToFileURL(path.resolve('dist/map/explore.html')).href
const live=process.argv.includes('--live')
const {districts,stations}=require('../../src/explore/berlin.json')
const preset=[[61,'rain'],[73,'snow'],[3,'cloudy'],[0,'clear']]
const places=Object.keys(stations).slice(0,live?4:12).map((id,i)=>{
  const area=districts.find(a=>stations[id].code.startsWith(a.code))
  return [id,...area.coords,...preset[i%4]]
})

async function check(browser,width) {
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},
    reducedMotion:'reduce',isMobile:width===390,hasTouch:width===390})
  page.setDefaultTimeout(7500)
  const errors=[], requests=[], responses=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',req=>{
    if(req.url().startsWith('http')) requests.push(new URL(req.url()))
  })
  let failure=false
  if(!live) {
    await page.route('https://**/*',async route=>{
      const latitude=Number(new URL(route.request().url()).searchParams.get('latitude'))
      const code=places.find(p=>p[1]===latitude)?.[3]
      const now=Math.floor(Date.now()/1000)
      if(failure) return route.fulfill({status:503})
      await route.fulfill({json:{
        current:{temperature_2m:14.5-code/5,time:now,weather_code:code},
        daily:{sunrise:[now-3600],sunset:[now+3600]},
      }})
    })
  } else {
    page.on('response',async r=>{
      if(!r.url().startsWith('https://api.open-meteo.com/')) return
      console.log('DWD ICON',r.status())
      if(r.ok()) responses.push((await r.json()).current)
    })
    page.on('requestfailed',r=>console.log(r.failure()?.errorText))
  }
  await page.addInitScript(()=>localStorage.setItem('berlin-now:language','ko'))
  await page.goto(url)
  const button=page.locator('#weather-button')
  const label=page.locator('#weather-label')
  const choose=async mode=>{
    await button.click()
    await page.locator('[data-mode='+mode+']').click()
  }
  const sky=()=>page.locator('#land').getAttribute('data-sky')
  const falling=()=>page.locator('#precipitation').isVisible()
  const capture=async name=>{
    if(process.env.WEATHER_DIR) await page.screenshot({path:path.join(process.env.WEATHER_DIR,width+'-'+name+'.png')})
  }
  await page.waitForSelector('#map[data-level=city]')
  await button.click()
  await capture('panel')
  await page.keyboard.press('Escape')
  assert.equal(await button.getAttribute('aria-expanded'),'false')
  if(!live) {
    for(const mode of ['clear','rain','snow','cloudy','night','off']){
      await choose(mode)
      assert.equal(await falling(),mode==='rain'||mode==='snow')
      assert.equal(await sky(),['night','off'].includes(mode)?'':mode)
      assert.equal(await page.locator('#land.night').count(),Number(mode==='night'))
    }
  }
  await choose('auto')
  assert.equal(requests.length,0)
  for(const [i,[id,lat,lon,,effect]] of places.entries()){
    if(i>0&&i%4===0)await page.click('#next')
    await page.locator('#cards [data-place='+id+']').click()
    await page.waitForSelector('#map[data-level='+id+']')
    await page.waitForFunction(()=>document.querySelector('#weather-label').textContent.includes('°C'),null,{timeout:16000})
    const link=requests[i]
    assert.equal(link.origin+link.pathname,'https://api.open-meteo.com/v1/dwd-icon')
    assert.equal(+link.searchParams.get('latitude'),lat)
    assert.equal(+link.searchParams.get('longitude'),lon)
    if(live){
      await page.waitForTimeout(100)
      const sample=responses[i]
      assert.ok(Date.now()-sample.time*1000<1800000)
      assert.equal(parseInt(await label.innerText()),Math.round(sample.temperature_2m))
    } else {
      assert.equal(await sky(),effect)
      assert.equal(await falling(),i%4<2)
      if(i%4<2)assert.ok(await page.locator('#precipitation').evaluate(c=>{
        const ctx=c.getContext('2d')
        return new Uint32Array(ctx.getImageData(0,0,c.width,c.height).data.buffer).some(v=>v)
      }))
    }
    if(!live) {
      await choose('night')
      await page.keyboard.press('ArrowRight')
      await page.keyboard.press('+')
      const anchored=await page.evaluate(()=>{
        const layer=document.querySelector('#lights')
        const id={charlottenburg:'palace',tempelhof:'field',tegel:'lake',alexanderplatz:'blocks'}[layer.dataset.site]??'art-'+layer.dataset.site
        const art=document.getElementById(id)
        return layer.checkVisibility() && layer.style.transform===art.style.transform &&
          layer.width===art.width && layer.height===art.height
      })
      assert.ok(anchored,'Night lights must stay anchored while panning and zooming')
      await choose('auto')
      await page.waitForSelector('#land[data-sky='+effect+']')
    }
    await capture(id)
    console.log(id,await label.innerText())
    await button.click()
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('#map').getAttribute('data-level'),id)
    await page.keyboard.press('Escape')
    await page.waitForSelector('#atlas[data-level=city]')
    assert.equal(await sky(),'')
    assert.equal(await falling(),false)
    assert.ok(!(await label.innerText()).includes('°C'))
  }
  assert.equal(requests.length,places.length)
  if(!live) {
    await page.click('#prev')
    await page.click('#prev')
    await page.locator('#cards [data-place=alexanderplatz]').click()
    await page.waitForSelector('#land[data-sky=rain]')
    assert.equal(requests.length,places.length,'Revisit should reuse the right local cache')
    await choose('night')
    await capture('night')
    await choose('off')
    await page.evaluate(()=>localStorage.removeItem('berlin-now:area-01:dwd-icon:v1'))
    failure=true
    await choose('auto')
    await page.getByText('날씨 미확인',{exact:true}).waitFor()
    assert.equal(await sky(),'')
    assert.equal(await falling(),false)
    failure=false
    await page.evaluate(()=>window.dispatchEvent(new Event('online')))
    await page.waitForSelector('#land[data-sky=rain]')
    await choose('off')
    assert.equal(await falling(),false)
  }
  assert.deepEqual(errors,[])
  await page.close()
  console.log(width,live?'live model checks passed':'mock model, previews, cache, failure and reconnection passed')
}

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {
    await check(browser,1440)
    if(!live) await check(browser,390)
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
