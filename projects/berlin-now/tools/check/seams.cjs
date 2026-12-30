// Normal-motion, offline. Set SEAM_DIR to retain screenshots, --stress for ten passes.
const assert = require('node:assert/strict')
const path = require('node:path')
const { mkdirSync } = require('node:fs')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')
const bundled = require('@sparticuz/chromium')
const { anchors } = require('../../src/explore/berlin.json')

const file = process.env.MAP_FILE || (process.argv.includes('--release') ? 'Berlin-Now-Map.html' : 'dist/map/explore.html')
const url = pathToFileURL(path.resolve(__dirname, '../..', file)).href
const cycles = process.argv.includes('--stress') ? 10 : 2
const dir = process.env.SEAM_DIR
if (dir) mkdirSync(dir, {recursive:true})

// Observe the actual map projection at paint time, independently of camera data
// and CSS transforms. The last geographic path fill precedes screen-space labels.
function observe() {
  const proto = CanvasRenderingContext2D.prototype
  const fill = proto.fill
  proto.fill = function (...args) {
    if (this.canvas.id==='cartography' && args[0] instanceof Path2D && this.getTransform().a>2)
      window.paint = this.getTransform()
    return fill.apply(this,args)
  }
}

function sample({id, anchor, width, height, u, v}) {
  const base = document.querySelector('#cartography')
  const art = document.querySelector('#'+id)
  const camera = document.querySelector('#map').dataset
  const result = window.result = {frames:0, changes:0, error:0, exposed:0, covered:0, failures:[]}
  const visible = el=>el.checkVisibility({opacityProperty:true,visibilityProperty:true})
  const probe = document.createElement('canvas').getContext('2d',{willReadFrequently:true})
  probe.canvas.width=probe.canvas.height=1
  let last
  function frame() {
    const m=window.paint, s=+camera.scale, r=art.getBoundingClientRect()
    const fail=reason=>result.failures.push(reason+' at scale '+s)
    result.frames++
    if (!m || !visible(base)) return fail('missing base')
    if (!visible(art)) {
      const fx=u+(Number(camera.x)-anchor[0])/width
      const fy=v+(Number(camera.y)-anchor[1])/height
      if(s>22&&fx>0&&fx<1&&fy>0&&fy<1)return fail('missing centred illustration')
      if(document.querySelector('#atlas').classList.contains('region-board'))return fail('missing scene on board')
      if(document.querySelector('#map').dataset.level!=='streets')return fail('wrong geographic layer')
      if(base.getContext('2d').getImageData(base.width/2,base.height/2,1,1).data[3]===0)return fail('empty street')
      const position=[camera.x,camera.y,s].join(',')
      if(last!==position) {last=position; result.changes++; result.exposed++}
      return requestAnimationFrame(frame)
    }
    const b=base.getBoundingClientRect()
    const scaleX=b.width/base.width, scaleY=b.height/base.height
    const px=(m.a*anchor[0]+m.e)*scaleX+b.left
    const py=(m.d*anchor[1]+m.f)*scaleY+b.top
    const error=Math.max(Math.abs(px-r.left-u*r.width),Math.abs(py-r.top-v*r.height),
      Math.abs(r.width-width*s),Math.abs(r.height-height*s))
    result.error=Math.max(result.error,error)
    if (!(error<=1)) return fail('projection drift '+error)
    const key=[r.x,r.y,r.width].join(',')
    if (key!==last) {
      last=key
      result.changes++
      // A visible canvas may still be clear. Read an actual central map pixel.
      probe.clearRect(0,0,1,1)
      probe.drawImage(base,Math.floor(base.width/2),Math.floor(base.height/2),1,1,0,0,1,1)
      if (!probe.getImageData(0,0,1,1).data[3]) return fail('empty base pixel')
      if (r.left>0 || r.top>0 || r.right<innerWidth || r.bottom<innerHeight) {
        if (getComputedStyle(art).maskImage==='none') return fail('exposed rectangular edge')
        result.exposed++
      }
      else result.covered++
    }
    requestAnimationFrame(frame)
  }
  frame()
}

async function check(browser, place, touch) {
  const viewport = touch ? {width:390,height:844} : {width:1280,height:720}
  const page = await browser.newPage({offline:true,viewport,isMobile:touch,hasTouch:touch,reducedMotion:'no-preference'})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url())) errors.push(r.url().split('?')[0])})
  await page.addInitScript(observe)
  await page.goto(url+'#'+place)
  await page.waitForSelector('#map[data-level='+place+']')
  await page.keyboard.press('f')
  await page.waitForSelector('#atlas.viewing')
  await page.waitForFunction(()=>document.querySelector('#map').clientWidth===innerWidth)
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
  const spec = place==='tegel' ? {id:'lake',width:16,height:9,u:.45,v:.52}
    : place==='alexanderplatz' ? {id:'blocks',width:10.4,height:10.4*941/1672,u:.737,v:.455}
    : {id:({tempelhof:'field',charlottenburg:'palace'})[place]??'art-'+place,width:16,height:9,u:.5,v:.5}
  await page.evaluate(sample,{...spec,anchor:anchors[place]})
  const read = ()=>page.locator('#map').evaluate(({dataset:d})=>[+d.x,+d.y,+d.scale])
  const settle = ()=>page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))))
  const screenshot = label => dir && page.screenshot({path:path.join(dir,place+'-'+viewport.width+'-'+label+'.png')})
  const client = touch && await page.context().newCDPSession(page)
  const cx=viewport.width/2, cy=viewport.height/2
  const fingers = (type,...xs)=>client.send('Input.dispatchTouchEvent',{
    type,touchPoints:xs.map((x,i)=>({x,y:cy,id:i+1})),
  })
  const factor=4
  async function zoom(out, capture) {
    const sign=out?1:-1
    const span=i=>Math.round((160/factor)*factor**((out?10-i:i)/10))
    if (touch) await fingers('touchStart',cx-span(0),cx+span(0))
    let previous=(await read())[2]
    for (let i=1;i<=10;i++) {
      if(touch) await fingers('touchMove',cx-span(i),cx+span(i))
      else await page.mouse.wheel(0,sign*Math.log(factor)/.03)
      await page.waitForFunction(([s,dir])=>(s-Number(document.querySelector('#map').dataset.scale))*dir>0,[previous,sign])
      previous=(await read())[2]
      if (capture && i===5) await screenshot(out?'out':'in')
    }
    if(touch) await fingers('touchEnd')
    await settle()
  }
  async function pan(dx) {
    if(touch) await fingers('touchStart',cx)
    else {await page.mouse.move(cx,cy);await page.mouse.down()}
    for(let i=1;i<=5;i++) {
      if(touch) await fingers('touchMove',cx+dx*i/5)
      else await page.mouse.move(cx+dx*i/5,cy)
    }
    if(touch) await fingers('touchEnd')
    else {await page.mouse.up();await page.mouse.move(cx,cy)}
    await settle()
  }

  await page.mouse.move(cx,cy)
  for(let i=0;i<5 && (await read())[2]<180;i++) {
    const target=Math.min(260,(await read())[2]*1.5)
    await page.keyboard.press('+')
    await page.waitForFunction(t=>Math.abs(+document.querySelector('#map').dataset.scale-t)<1e-8,target)
  }
  const [x,y,s]=await read()
  await screenshot('close')
  for(let i=0;i<cycles;i++) {
    await zoom(true,i===0)
    const [a,b,t]=await read()
    assert.ok(t<s*.3 && Math.hypot(x-a,y-b)*t<1,'zoom-out moved the focus or stopped early')
    if(!i) await screenshot('wide')
    const dx=(i%2?-1:1)*(touch?110:320)
    await pan(dx)
    const [p,q]=await read()
    assert.ok(Math.hypot((a-p)*t-dx,(b-q)*t)<1,'pan did not track the pointer')
    if(!i) await screenshot('pan')
    await pan(-dx)
    await zoom(false,i===0)
    const [endX,endY,endScale]=await read()
    assert.ok(Math.hypot(x-endX,y-endY)*s<1 && Math.abs(endScale-s)<.1,'round trip changed the camera')
  }
  const stats=await page.evaluate(()=>window.result)
  console.log(place,viewport.width,{cycles,...stats})
  assert.deepEqual(errors.concat(stats.failures),[])
  assert.ok(stats.covered && stats.exposed && stats.changes>=cycles*20,'insufficient boundary coverage')
  await page.close()
}

async function run(){
  const browser=await chromium.launch({
    executablePath:process.env.CHROMIUM_PATH || await bundled.executablePath(),
    args:process.env.CHROMIUM_PATH ? [] : bundled.args.filter(x=>/^(--in-process-gpu|--use-(gl|angle)=|--enable-unsafe-swiftshader)/.test(x)),
  })
  try {
    for(const place of Object.keys(anchors)) for (const touch of [false,true]) await check(browser,place,touch)
  } finally {await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
