// Run from the project directory after building, with CHROMIUM_PATH set.
const assert=require('node:assert/strict')
const { chromium }=require('playwright-core')
const { pathToFileURL }=require('node:url')
const path=require('node:path')
const file=process.argv.includes('--release')?'Berlin-Now-Map.html':'dist/map/explore.html'
const url=pathToFileURL(path.resolve(file)).href
const { stations }=require('../../src/explore/berlin.json')
const sites=Object.fromEntries(Object.keys(stations).map(id=>[id,'art-'+id]))
Object.assign(sites,{alexanderplatz:'blocks',tegel:'lake',charlottenburg:'palace',tempelhof:'field'})

async function inspect(browser,width,site,art) {
  const page=await browser.newPage({offline:true,viewport:{width,height:width===390?844:900},
    reducedMotion:'reduce',isMobile:width===390,hasTouch:width===390})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  page.on('request',req=>{if(/^https?:/.test(req.url())) errors.push('External request')})
  await page.addInitScript(()=>{
    const p=CanvasRenderingContext2D.prototype
    const clear=p.clearRect
    window.counts={map:0,actors:0}
    p.clearRect=function(...args){
      if(this.canvas.id==='cartography') counts.map++
      if(this.canvas.classList.contains('actors')) counts.actors++
      return clear.apply(this,args)
    }
  })
  await page.goto(url+'#'+site)
  const actors=page.locator('.actors[data-for='+art+']')
  const toggle=page.locator('#playback')
  await actors.waitFor()
  const checkProjection=()=>actors.evaluate(c=>{
    const ground=document.getElementById(c.dataset.for)
    return c.width===ground.width && c.height===ground.height &&
      c.style.transform===ground.style.transform && c.style.opacity===ground.style.opacity
  })
  const sample=()=>actors.evaluate(c=>{
    if(!c.width) return {hash:0,...window.counts}
    const g=c.getContext('2d')
    const data=new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer)
    let hash=0
    // Compare spatial occupancy. GPU and CPU readbacks can round RGB
    // differently on semitransparent pixels without an animation frame.
    for(let i=0;i<data.length;i+=7) if(data[i]>>>24===255) hash=Math.imul(hash^i,16777619)
    return {hash,...window.counts}
  })
  assert.ok(await checkProjection())
  const still=await sample()
  assert.notEqual(still.hash,0,'Reduced motion still needs a populated scene')
  await page.waitForTimeout(140)
  assert.deepEqual(await sample(),still,'No work at rest')
  await page.locator('#map').focus()
  await page.keyboard.press('Space')
  await page.waitForFunction(n=>window.counts.actors>=n+4,still.actors)
  const moving=await sample()
  assert.notEqual(still.hash,moving.hash)
  assert.equal(still.map,moving.map,'Actors must not repaint the city')
  await page.locator('#weather-button').click()
  await page.locator('[data-mode=rain]').click()
  const rain=()=>page.locator('#precipitation').evaluate(c=>c.toDataURL().slice(-8000))
  const first=await rain()
  await page.waitForTimeout(180)
  assert.notEqual(await rain(),first)
  if(width===390) await toggle.tap()
  else await toggle.click()
  const paused=await sample(),drops=await rain()
  await page.waitForTimeout(190)
  assert.deepEqual(await sample(),paused)
  assert.equal(await rain(),drops)
  await page.keyboard.press('ArrowRight')
  assert.ok(await checkProjection())
  assert.equal((await sample()).hash,paused.hash)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForFunction(n=>window.counts.actors>n,paused.actors)
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  const hidden=await sample()
  await page.waitForTimeout(180)
  assert.deepEqual(await sample(),hidden)
  await page.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await page.waitForFunction(n=>window.counts.actors>n,hidden.actors)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>document.querySelector('#playback').dataset.paused==='true')
  const after=await sample()
  await page.waitForTimeout(160)
  assert.deepEqual(await sample(),after)
  await page.keyboard.press('0')
  await page.waitForSelector('#map[data-level=city]')
  assert.ok(await toggle.isHidden())
  assert.equal(await page.locator('.actors:visible').count(),0)
  const city=await sample()
  await page.waitForTimeout(140)
  assert.deepEqual(await sample(),city)
  assert.deepEqual(errors,[])
  console.log(site,width,'still, motion, projection, rain, pause, visibility, overview passed')
  await page.close()
}

// Step a full tram cycle with controlled frame times. Inspect the actual
// pixels painted by the release to catch residual or doubled carriages.
async function rails(browser){
  const page=await browser.newPage({viewport:{width:1440,height:900},offline:true})
  await page.addInitScript(()=>{
    window.clashes=[]
    const proto=CanvasRenderingContext2D.prototype, draw=proto.drawImage
    proto.drawImage=function(image,...args) {
      if(this.canvas.dataset.for==='blocks' && args.length===8 && args[2]===28 && args[3]===30) {
        const {e:x,f:y}=this.getTransform()
        if(((x-1100)/79)**2+((y-356)/51)**2<1 ||
           (x>1029 && x<1098 && y>501 && y<614) ||
           (x>1160 && x<1247 && y>580 && y<705))
          clashes.push([x,y])
      }
      return draw.call(this,image,...args)
    }
    const queue=new Map()
    let id=0,ms=0
    window.requestAnimationFrame=f=>{queue.set(++id,f);return id}
    window.cancelAnimationFrame=i=>queue.delete(i)
    window.step=()=>{
      const frame=[...queue.values()]
      queue.clear()
      ms+=100
      for(const f of frame) f(ms)
    }
  })
  await page.goto(url+'#alexanderplatz')
  await page.waitForFunction(()=>document.querySelector('#map').dataset.level==='alexanderplatz',null,{polling:50})
  const result=await page.evaluate(()=>{
    const ground=document.querySelector('#blocks').getContext('2d')
    const layer=document.querySelector('.actors[data-for=blocks]').getContext('2d')
    const train=[928,716,150,178],tram=[1222,434,134,140]
    function count(ctx,area){
      const {data}=ctx.getImageData(...area)
      let n=0
      // Only the rail corridor. The café parasols in the corners of
      // both bounding boxes use the very same yellow as the rolling stock.
      for(let i=0;i<data.length;i+=4) {
        const x=area[0]+i/4%area[2],y=area[1]+Math.floor(i/4/area[2])
        if(area===tram ? Math.abs(y+.91*x-1684)>28 : Math.abs(x-.85*y-311)>29) continue
        if(data[i]>211 && data[i+1]>144 && data[i+2]<65 && data[i+3]>175)n++
      }
      return n
    }
    const empty=[count(ground,train),count(ground,tram)]
    const samples=[]
    for(let i=0;i<=180;i++){
      window.step()
      if(i%5===0) samples.push([count(layer,train),count(layer,tram)])
    }
    return {empty,samples,clashes:window.clashes}
  })
  assert.deepEqual(result.clashes.slice(0,5),[])
  for(const i of [0,1]){
    const values=result.samples.map(s=>s[i])
    console.log(i?'tram':'train','static paint',result.empty[i],'moving range',Math.min(...values),Math.max(...values))
    assert.ok(result.empty[i]<40 && Math.min(...values)<40 && Math.max(...values)>500)
    assert.ok(values.some(n=>n>80 && n<Math.max(...values)*.85))
  }
  await page.close()
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{
    await rails(browser)
    for(const width of [1440,390]) for(const [id,art] of Object.entries(sites)) await inspect(browser,width,id,art)
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
