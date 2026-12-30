// Compare the actual composited weather pixels in all 12 offline scenes.
require('tsx/cjs')
const {terrain}=require('../../src/explore/terrain.ts')
const {chromium}=require('playwright-core')
const bundled=require('@sparticuz/chromium')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const url=pathToFileURL(path.resolve('dist/map/explore.html')).href

async function inspect(browser,site){
  const p=await browser.newPage({viewport:{width:980,height:600},offline:true})
  const errors=[]
  p.on('pageerror',err=>errors.push(err.message))
  p.on('request',req=>{if(/^https?:/.test(req.url()))errors.push('Unexpected request')})
  await p.addInitScript(()=>{
    let tick=0,id=0
    const frames=new Map()
    window.requestAnimationFrame=f=>{frames.set(++id,f);return id}
    window.cancelAnimationFrame=i=>frames.delete(i)
    window.steps=(n,dt=100)=>{
      for(let j=0;j<n;j++){
        const queue=Array.from(frames.values())
        frames.clear()
        tick+=dt
        for(const f of queue)f(tick)
      }
    }
    const proto=CanvasRenderingContext2D.prototype,clear=proto.clearRect
    window.framesDrawn={precipitation:0,haze:0,actors:0,cartography:0}
    proto.clearRect=function(...args){
      const name=this.canvas.id||this.canvas.className
      if(Object.hasOwn(framesDrawn,name))framesDrawn[name]++
      return clear.apply(this,args)
    }
  })
  await p.goto(url+'#'+site)
  await p.waitForFunction(site=>document.querySelector('#map').dataset.level===site,site,{polling:50})
  const result=await p.evaluate(({pools,roofs})=>{
    const ground=document.querySelector('.actors:not([hidden])')
    const ctx=ground.getContext('2d')
    const layer=id=>document.getElementById(id)
    const weather=type=>document.querySelector('[data-mode="'+type+'"]').click()
    const sample=(kind)=>{
      if(kind==='rain'){
        let wet=0,total=0
        for(const [x,y,rx,ry] of pools){
          const {data}=ctx.getImageData(x-rx,y-ry,rx*2,ry*2)
          for(let k=3;k<data.length;k+=4){total++;if(data[k]>=145)wet++}
        }
        return wet/total
      }
      const {width:w,height:h}=ground
      const {data}=ctx.getImageData(0,0,w,h)
      const roof=new Path2D(roofs)
      let count=0,snow=0
      for(let y=8;y<h;y+=12)for(let x=8;x<w;x+=12){
        if(!ctx.isPointInPath(roof,x,y,'evenodd'))continue
        count++
        const k=(y*w+x)*4
        if(data[k]>145&&data[k+3]>95)snow++
      }
      return snow/count
    }
    const hash=id=>{
      const c=layer(id)
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      let value=0
      for(let i=3;i<data.length;i+=28)value=(value*31+data[i])|0
      return value
    }
    const cartography=framesDrawn.cartography
    const frames={}
    for(const mode of ['rain','snow']){
      weather(mode)
      steps(1)
      const start=sample(mode),drops=hash('precipitation')
      const frost=layer('plaza-frost')
      const coverage=frost?Number(frost.style.opacity):0
      const a={...framesDrawn}
      steps(15,1000/60)
      const rate={actors:framesDrawn.actors-a.actors,sky:framesDrawn.precipitation-a.precipitation}
      steps(mode==='rain'?93:161)
      const finish=sample(mode)
      const moving=hash('precipitation')!==drops
      layer('playback').click()
      const still=hash('precipitation')
      steps(10)
      const paused=hash('precipitation')===still&&sample(mode)===finish
      layer('playback').click()
      frames[mode]={start,finish,moving,paused,rate,
        branches:frost&&!frost.hidden&&frost.style.transform===layer('plaza-edge').style.transform&&Number(frost.style.opacity)>coverage}
    }
    for(const mode of ['cloudy','fog','wind','storm']){
      weather(mode)
      const first=hash('haze')
      const particles=layer('precipitation').hidden?null:hash('precipitation')
      steps(17)
      frames[mode]={bank:first!==hash('haze'),falling:particles!==null&&particles!==hash('precipitation')}
    }
    weather('off')
    frames.stopped=layer('precipitation').hidden&&layer('haze').hidden&&!document.querySelector('#plaza-frost:not([hidden])')
    frames.baseMaps=framesDrawn.cartography-cartography
    return frames
  },terrain[site])
  assert.deepEqual(errors,[])
  const label=site+' '+JSON.stringify(result)
  for(const mode of ['rain','snow']){
    const {start,finish,moving,paused,rate}=result[mode]
    assert(finish>start+.12&&moving&&paused,label)
    if(mode==='rain')assert(rate.sky>rate.actors&&rate.actors>0,label)
  }
  for(const mode of ['cloudy','fog','wind','storm']){
    assert.equal(result[mode].bank,true,label)
    assert.equal(result[mode].falling,mode==='wind'||mode==='storm',label)
  }
  if(site==='alexanderplatz')assert(result.snow.branches,label)
  assert(result.stopped&&result.baseMaps===0,label)
  const growth=mode=>[result[mode].start,result[mode].finish].map(f=>Math.round(f*100)).join(' to ')
  console.log(site,'pool occupancy %',growth('rain'),'snow on roofs %',growth('snow'),'and weather motion passed')
  await p.close()
}
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||await bundled.executablePath(),
    args:process.env.CHROMIUM_PATH?[]:bundled.args})
  try{for(const site of Object.keys(terrain))await inspect(b,site)}
  finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
