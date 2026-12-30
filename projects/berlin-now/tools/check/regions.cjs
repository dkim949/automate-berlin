// The camera and test use the same public geographic coordinates. Send real
// pointer events at projected positions, never synthetic clicks on shortcuts.
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const assert = require('node:assert/strict')
const { districts, localities, stations } = require('../../src/explore/berlin.json')
const file = process.argv.includes('--release') ? 'Berlin-Now-Map.html' : 'dist/map/explore.html'
const url = pathToFileURL(path.resolve(file)).href

async function check(browser, width, height, full) {
  const mobile = width < 600
  const p = await browser.newPage({ viewport: {width,height}, offline:true, isMobile:mobile,
    hasTouch:mobile, reducedMotion:'reduce', serviceWorkers:'block' })
  p.setDefaultTimeout(5000)
  const errors = []
  p.on('pageerror', err => errors.push(err.message))
  p.on('request', req => {if (/^https?:/.test(req.url())) errors.push('Unexpected request')})
  await p.addInitScript(() => {
    localStorage.setItem('berlin-now:language','ko')
    window.labels = {}
    const draw = CanvasRenderingContext2D.prototype.fillText
    CanvasRenderingContext2D.prototype.fillText = function (text,x,y,...args) {
      if (this.canvas.id==='cartography') window.labels[text] = [x,y]
      return draw.call(this,text,x,y,...args)
    }
  })
  const atlas = p.locator('#atlas'), map = p.locator('#map')
  const home = () => p.waitForSelector('#atlas[data-level=city] #map[data-level=city]')
  const press = async (x,y) => mobile ? p.touchscreen.tap(x,y) : p.mouse.click(x,y)
  const project = ([x,y],v) => [width/2+(x-v.x)*v.scale, height/2+(y-v.y)*v.scale]
  const camera = () => map.evaluate(el => ({...el.dataset}))
  await p.goto(url)
  await home()
  const start = await camera()
  assert.equal(await p.locator('#pins .pin:visible').count(), 12)
  const names = await p.locator('.pin span').evaluateAll(nodes => nodes.map(n => {
    const {x,y,width,height} = n.getBoundingClientRect()
    return { name:n.textContent, x,y,width,height }
  }))
  for (const [i,a] of names.entries()) {
    assert(a.x>=0 && a.y>=0 && a.x+a.width<=width+1 && a.y+a.height<=height+1, a.name)
    for (const b of names.slice(i+1)) {
      const w = Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)
      const h = Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)
      assert(w<=2||h<=2, 'Overlapping district names '+width+': '+a.name+', '+b.name+' '+w+' x '+h)
    }
  }
  const point = await p.evaluate(()=>window.labels['포츠담'])
  if (height>=560) {
    assert(point,'Missing Potsdam at '+width)
    const [x,y]=point
    assert.deepEqual(await p.evaluate(([x,y])=>Boolean(document.elementFromPoint(x,y)?.closest('#map')),point),true)
    const pixel = await map.evaluate((el,[x,y])=>{
      const c=el.querySelector('#cartography')
      const [r,g,b,a]=c.getContext('2d').getImageData(x*c.width/innerWidth,y*c.height/innerHeight,1,1).data
      return [Math.max(r,g,b)-Math.min(r,g,b),a]
    },point)
    assert(pixel[0]<16&&pixel[1]===255, 'Potsdam should remain grey')
    await p.mouse.move(x,y)
    assert.equal((await camera()).hover||'','')
    assert.equal(await p.isVisible('#highlight'),false)
    assert.equal(await map.evaluate(el=>getComputedStyle(el).cursor),'default')
    await press(x,y)
    assert.equal(p.url(),url)
    assert.equal((await camera()).level,'city')
  }
  const entries = full ? localities : districts
  for (const loc of entries) {
    const code = loc.code.slice(0,2)
    const [x,y] = project(loc.label,start)
    if (!mobile) {
      await p.mouse.move(x,y)
      assert.equal((await camera()).hover,code,'Wrong hover for '+loc.name)
      assert(await p.isVisible('#highlight'))
      assert(await p.isVisible('#cards button[data-area="'+code+'"].highlight'))
      const lit = await map.evaluate((el,[x,y])=>{
        const c = el.querySelector('#highlight')
        return c.getContext('2d').getImageData(x*c.width/innerWidth,y*c.height/innerHeight,1,1).data[3]
      },[x,y])
      assert(lit>0, 'Polygon missing under pointer at '+loc.name)
    }
    await press(x,y)
    const d=await camera()
    assert.equal(d.area,code,JSON.stringify({loc:loc.name,x,y,width,d}))
    assert.equal(stations[d.level].code.slice(0,2),code)
    assert.equal(await p.textContent('#subtitle'),districts.find(a=>a.code===code).name)
    assert.match(await p.textContent('#scene-name'),/구 전체$/)
    assert(await atlas.evaluate(el=>el.classList.contains('region-board')))
    assert.equal(await p.locator('#outline path.extent').getAttribute('d'),districts.find(a=>a.code===code).path)
    assert.equal(await p.locator('#members option').count(),localities.filter(a=>a.code.startsWith(code)).length+1)
    assert.equal(await p.locator('#locator .selected').getAttribute('data-area'),code)
    assert.equal(new URL(p.url()).hash,'#district-'+code)
    if (full&&loc.code.length===4) {
      await p.selectOption('#members',loc.code)
      assert.equal((await camera()).area,loc.code)
      assert.equal(await p.locator('#outline path.extent').getAttribute('d'),loc.path)
      assert.match(await p.textContent('#scene-name'),/동네$/)
      assert.equal(new URL(p.url()).hash,'#area-'+loc.code)
      await p.click('#reports')
      assert.equal(await p.inputValue('#scope'),loc.code)
      await p.keyboard.press('Escape')
      await p.goBack()
      await p.waitForSelector('#atlas.region-board[data-area="'+code+'"]')
      assert.equal(await p.inputValue('#members'),code)
    }
    await p.goBack()
    await home()
    assert.equal((await camera()).scale,start.scale)
  }
  await p.click('#lookup')
  await p.fill('#query','쾨페니크')
  await p.locator('#query').dispatchEvent('keydown',{key:'Enter',isComposing:true})
  assert(await p.isVisible('#finder'))
  await p.click('#results [data-code="0910"]')
  assert.equal((await camera()).area,'0910')
  await p.click('#near')
  assert.equal((await camera()).area,'09')
  await p.reload()
  await p.waitForSelector('#atlas.region-board[data-area="09"]')
  await p.click('#ambient')
  await p.waitForSelector('#atlas.viewing')
  await p.keyboard.press('ArrowRight')
  assert.equal((await camera()).area,'01')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#atlas.region-board:not(.viewing)')
  assert.equal(await p.inputValue('#members'),'01')
  for(let i=0;i<8&&(await camera()).level!=='streets';i++) await p.keyboard.press('-')
  assert.equal((await camera()).level,'streets')
  assert(!await atlas.evaluate(el=>el.classList.contains('region-board')))
  assert(!await p.isVisible('#digest'))
  await p.keyboard.press('0')
  await home()
  assert.deepEqual(errors,[])
  await p.close()
  console.log(width+'x'+height,entries.length,'geographic entries, disabled exterior, district outline, scope, history and gallery passed')
}

;(async()=>{
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundled.executablePath(),
    args:process.env.CHROMIUM_PATH?[]:bundled.args})
  try{
    const full = process.argv.includes('--all')
    for(const [w,h] of [[1440,900],[390,844],[320,568],[667,375],[768,1024],[1280,720]]) {
      await check(browser,w,h,full&&(w===1440||w===390))
    }
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
