// From the project root: node tools/check/continuous.cjs [--release] [--stress]
const assert = require('node:assert/strict')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')
const { anchors } = require('../../src/explore/berlin.json')

const file = process.argv.includes('--release') ? 'Berlin-Now-Map.html' : 'dist/map/explore.html'
const url = pathToFileURL(path.resolve(__dirname, '../..', file)).href
const attempts = process.argv.includes('--stress') ? 50 : 1

async function check(browser, mode) {
  const touch = mode === 'touch'
  const viewport = touch ? {width: 390, height: 844} : {width: 1440, height: 900}
  const page = await browser.newPage({
    viewport, isMobile: touch, hasTouch: touch, offline: true,
    reducedMotion: 'reduce', serviceWorkers: 'block',
  })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url().split('?')[0]) })
  const client = touch && await page.context().newCDPSession(page)
  const map = page.locator('#map')
  const camera = () => map.evaluate(({dataset: d}) => ({
    x:+d.x, y:+d.y, scale:+d.scale, zoom:+d.zoom, level:d.level,
  }))
  const key = name => page.keyboard.press(name)
  const settle = () => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))))
  const {width:w, height:h} = viewport
  function fingers(type, ...points) {
    return client.send('Input.dispatchTouchEvent', {
      type, touchPoints:points.map(([x,y],id) => ({x:Math.round(x), y:Math.round(y), id:id+1})),
    })
  }
  async function pinch(a, b, c, d) {
    await fingers('touchStart',a,b)
    await fingers('touchMove',c,d)
    await fingers('touchEnd')
  }
  async function drag(x, y, dx, dy) {
    if (touch) {
      await fingers('touchStart',[x,y])
      await fingers('touchMove',[x+dx,y+dy])
      await fingers('touchEnd')
    } else {
      await page.mouse.move(x,y)
      await page.mouse.down()
      await page.mouse.move(x+dx,y+dy,{steps:4})
      await page.mouse.up()
    }
  }
  async function zoom(inward) {
    if (touch) {
      const [a,b] = inward ? [30,60] : [60,30]
      await pinch([w/2-a,h/2],[w/2+a,h/2],[w/2-b,h/2],[w/2+b,h/2])
    } else if (mode === 'wheel') {
      await page.mouse.move(w/2,h/2)
      await page.mouse.wheel(0,inward ? -200 : 200)
    } else await key(inward ? '+' : '-')
    await settle()
  }

  // Re-evaluate the distance after each gesture. Drive only user-facing inputs.
  async function panTo([x,y]) {
    for(let i=0;i<32;i++) {
      const c=await camera()
      const dx=(c.x-x)*c.scale, dy=(c.y-y)*c.scale
      if (mode === 'keyboard') {
        if (Math.abs(dx)>w/10) await key(dx>0?'ArrowLeft':'ArrowRight')
        else if (Math.abs(dy)>h/10) await key(dy>0?'ArrowUp':'ArrowDown')
        else return
      } else {
        if (Math.hypot(dx,dy) < (touch ? 8 : 2)) return
        const steps = Math.ceil(Math.max(Math.abs(dx)/(w*.38),Math.abs(dy)/(h*.34)))
        const mx = dx/steps, my = dy/steps
        await drag(w/2-mx/2,h/2-my/2,mx,my)
      }
      await settle()
    }
    assert.fail(mode+' could not pan to '+[x,y]+': '+JSON.stringify(await camera()))
  }

  await page.goto(url+'#alexanderplatz')
  await page.locator('#map[data-level]').waitFor()
  await page.evaluate(() => {
    window.placeActivations = 0
    document.addEventListener('click', e => {
      if(e.target.closest('[data-place]')) window.placeActivations++
    }, true)
  })
  assert.equal((await camera()).level,'alexanderplatz')
  // Pointer continuity is measured on the full map, including the moment
  // the immersive view returns to the streets. Keyboard starts in the inset.
  if(mode!=='keyboard'){
    await key('f')
    await page.waitForSelector('#atlas.viewing')
    await settle()
  }
  if (mode==='wheel') {
    const start=await camera()
    const canvas=await page.locator('#land canvas#blocks').elementHandle()
    // TV tower, station, world clock. Measure the bitmap position independently
    // of the camera's reported center. Its footprint spans 10.4 units with the original PNG aspect ratio.
    let maxError = 0
    for (const point of [[482.40,373.65],[484.88,371.81],[488.19,372.98]]) {
      await panTo(point)
      const now=await camera()
      assert.equal(now.level,'alexanderplatz')
      assert.equal(now.zoom,start.zoom)
      assert.ok(await canvas.evaluate(el=>el.isConnected && el.checkVisibility({opacityProperty:true})),
        'Same block canvas must stay visible across the seam')
      const r = await canvas.boundingBox()
      const x = r.x + r.width * (.737+(point[0]-anchors.alexanderplatz[0])/10.4)
      const y = r.y + r.height * (.455+(point[1]-anchors.alexanderplatz[1])/(10.4*941/1672))
      const error = Math.hypot(x-w/2,y-h/2)
      assert.ok(error<=2, 'Landmark '+point+' offset by '+error+' px')
      maxError = Math.max(maxError,error)
    }
    console.log('Largest block placement error in CSS px:',maxError)
  }
  if(mode==='wheel') {
    // The cursor must keep pointing at the same ground point, including
    // while the painting and street layers take turns filling the viewport.
    const cursor={x:w*.47,y:h*.56}
    const start=await camera()
    const anchor=[start.x+(cursor.x-w/2)/start.scale,start.y+(cursor.y-h/2)/start.scale]
    let worst=0
    await page.mouse.move(cursor.x,cursor.y)
    for(const delta of [150,150,150,150,-150,-150,-150,-150]){
      await page.mouse.wheel(0,delta)
      await settle()
      const c=await camera()
      const error=Math.hypot((anchor[0]-c.x)*c.scale+w/2-cursor.x,(anchor[1]-c.y)*c.scale+h/2-cursor.y)
      worst=Math.max(worst,error)
    }
    assert.ok(worst<=2,'Wheel anchor drift: '+worst)
    console.log('Wheel cursor anchor drift in CSS px:',worst)
  }
  for(let i=0;i<22 && (await camera()).scale>6;i++) await zoom(false)
  const streets=await camera()
  assert.ok(streets.scale<=6 && streets.level!=='alexanderplatz', 'Could not leave plaza by zooming out')
  for(let i=0;i<22;i++) {
    await panTo(anchors.tegel)
    if((await camera()).level==='tegel') break
    await zoom(true)
  }
  assert.equal((await camera()).level,'tegel',mode+' did not reach Tegel')
  for(let i=0;i<22 && (await camera()).scale>6;i++) await zoom(false)
  assert.equal((await camera()).level,'streets')
  for(let i=0;i<22;i++) {
    await panTo(anchors.alexanderplatz)
    if((await camera()).level==='alexanderplatz') break
    await zoom(true)
  }
  assert.equal((await camera()).level,'alexanderplatz',mode+' did not return to the plaza')
  console.log(mode, 'plaza → streets → Tegel → streets → plaza without place controls')

  if (mode==='wheel') {
    for (const [id,[gx,gy]] of Object.entries(anchors)) {
      await key('0')
      const start=await camera()
      const x=w/2+(gx-start.x)*start.scale
      const y=h/2+(gy-start.y)*start.scale
      await page.mouse.move(Math.round(x),Math.round(y))
      for(let step=0;step<9;step++){
        await page.mouse.wheel(0,-200)
        await settle()
      }
      assert.equal((await camera()).level,id,'Zooming at the geographic coordinate should enter its painting: '+id)
    }
    console.log('Wheel directly over all 12 geographic artwork coordinates passed')
  }
  if (mode!=='keyboard') {
    for(let i=0;i<attempts;i++) {
      await key('0')
      await key('+')
      await settle()
      const pin=await page.locator('.pin[data-place="tegel"]').boundingBox()
      assert.ok(pin, 'Area name should remain visible at the first zoom step')
      const x=pin.x+pin.width/2, y=pin.y+pin.height*.7
      assert(await page.evaluate(([x,y])=>!!document.elementFromPoint(x,y)?.closest('#map'),[x,y]))
      const before=await camera()
      if (touch) await pinch([x,y],[x+65,y],[x,y],[x+130,y])
      else await drag(x,y,42,0)
      await settle()
      const after=await camera()
      assert.notEqual(after.level,'tegel','Gesture on a district label opened a scene')
      if (touch) assert.ok(after.zoom>1.5*before.zoom,'Pinch on district name failed to zoom')
      else {
        assert.equal(after.zoom,before.zoom)
        assert.ok(after.x<before.x,'Drag on district name failed to pan')
      }
    }
    console.log(attempts,touch?'pinches over a district name passed':'drags over a district name passed')
  }
  if (touch) {
    await key('0')
    for(let i=0;i<5;i++) await key('+')
    await drag(145,380,100,70)
    await settle()
    const a=await camera()
    await page.setViewportSize({width:h,height:w})
    await settle()
    const b=await camera()
    const error=Math.hypot(a.x-b.x,a.y-b.y)*b.scale
    assert.ok(error<=1,'Rotation shifted the center by '+error+' px')
    console.log('Rotation center error in CSS px:',error)
  }
  if (mode==='keyboard') {
    await key('0')
    await page.locator('.pin[data-place="tegel"]').focus()
    for(let i=0;i<15;i++) await key('+')
    assert.ok(await map.evaluate(el=>document.activeElement===el),'Offscreen district name must yield focus')
    assert.ok(await page.locator('#directions').isVisible())
    await key('0')
    await page.evaluate(()=>location.hash='tegel')
    await page.waitForFunction(()=>document.querySelector('#map').dataset.level==='tegel')
    await key('Escape')
    await page.waitForFunction(()=>document.activeElement?.dataset.place==='tegel')
    assert.ok(await page.locator('#cards [data-place="tegel"]').evaluate(el=>el===document.activeElement))
    console.log('Keyboard focus after leaving a district name and changing the hash passed')
  }
  assert.equal(await page.evaluate(()=>window.placeActivations),0)
  assert.deepEqual(errors,[])
  await page.close()
}

async function run() {
  const browser=await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || await bundled.executablePath(),
    args: process.env.CHROMIUM_PATH ? [] : bundled.args.filter(x => /^(--in-process-gpu|--use-(gl|angle)=|--enable-unsafe-swiftshader)/.test(x)),
    headless: true,
  })
  try {
    for(const mode of ['wheel','keyboard','touch']) await check(browser,mode)
  } finally { await browser.close() }
}
run().catch(error=>{console.error(error);process.exitCode=1})
