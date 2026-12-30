// Run from the project directory after building the map.
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const url=pathToFileURL(path.resolve('dist/map/explore.html')).href

async function run(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {
    for(const place of Object.keys(require('../../src/explore/berlin.json').anchors)) for(const width of [1280,390]) {
      const p=await browser.newPage({viewport:{width,height:width===390?844:720},offline:true})
      p.setDefaultTimeout(4000)
      await p.goto(url+'#'+place)
      await p.waitForSelector('#map[data-level='+place+']')
      const camera=()=>p.locator('#map').evaluate(({dataset:d})=>[+d.x,+d.y,+d.scale])
      const [x,y,s]=await camera()
      const settle=target=>p.waitForFunction(t=>Math.abs(history.state.view.scale-t)<1e-8,target)
      const steps=await p.evaluate(async()=>{
        const d=document.getElementById('map').dataset
        const start=+d.scale
        const samples=[]
        document.getElementById('minus').click()
        for(let i=0;i<80;i++){
          await new Promise(resolve=>requestAnimationFrame(resolve))
          samples.push([+d.x,+d.y,+d.scale])
          if(Math.abs(+d.scale-start/1.5)<1e-8)break
        }
        return samples
      })
      assert.ok(steps.some(([, ,z])=>z<s && z>s/1.5+1e-6),'No intermediate step')
      for(let i=0;i<steps.length;i++){
        const [u,v,z]=steps[i]
        assert.ok(Math.hypot(u-x,v-y)*z<.01 && z<=(steps[i-1]?.[2]??s))
      }
      await settle(s/1.5)
      await p.evaluate(()=>{for(const id of ['plus','minus','plus'])document.getElementById(id).click()})
      await settle(s)
      const rect=await p.locator('#map').boundingBox()
      const cx=rect.x+rect.width/2,cy=rect.y+rect.height/2
      await p.mouse.move(cx,cy)
      await p.keyboard.press('-')
      await p.waitForFunction(s=>+document.getElementById('map').dataset.scale<s,s)
      await p.mouse.down()
      const [a,b,t]=await camera()
      await p.mouse.move(cx+45,cy,{steps:4})
      await p.mouse.up()
      await p.waitForTimeout(300)
      const [u,v,z]=await camera()
      assert.ok(z===t && Math.hypot((a-u)*z-45,(b-v)*z)<.1,'Drag must stop zoom')
      await p.emulateMedia({reducedMotion:'reduce'})
      const after=await p.evaluate(()=>{
        document.getElementById('minus').click()
        return +document.getElementById('map').dataset.scale
      })
      assert.ok(Math.abs(after-t/1.5)<1e-8,'Reduced motion must be immediate')
      console.log(place,width,steps.length,'frames, fixed center, repeated presses, interrupt and reduced motion passed')
      await p.close()
    }
  }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
