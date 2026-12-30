const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const assert=require('node:assert/strict')
const {anchors}=require(path.resolve('src/explore/berlin.json'))
const {water}=require(path.resolve('src/explore/context.json'))
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
 try{
 const p=await b.newPage({offline:true,viewport:{width:1280,height:720}})
 // Sample the masked ground before the passenger ship and pier obscure it.
 await p.addInitScript(()=>{
   const proto=CanvasRenderingContext2D.prototype
   const restore=proto.restore
   proto.restore=function(){
     if(this.canvas.id==='shore' && this.globalCompositeOperation==='destination-out')
       window.ground=this.getImageData(0,0,this.canvas.width,this.canvas.height)
     return restore.call(this)
   }
 })
 await p.goto(pathToFileURL(path.resolve('dist/map/explore.html')).href+'#tegel')
 await p.locator('#map[data-level=tegel]').waitFor({timeout:5000})
 const sample=await p.evaluate(({anchor,water})=>{
   const ctx=document.querySelector('#shore').getContext('2d')
   const coast=new Path2D(water)
   const {data}=window.ground
   const samples=[]
   // Trace the mapped shore independently. Probe both sides every 20 pixels.
   for(let y=62;y<482;y+=20) {
     if(y===262) continue // Center of the ramp opening
     let bank=300
     while(bank<720 && ctx.isPointInPath(coast,anchor[0]+(bank-432)/60,anchor[1]+(y-280.8)/60,'evenodd')) bank++
     if(bank===720 || bank===300) throw Error('Missing shoreline at y='+y)
     for(const x of [bank-32,bank+24]){
       const x0=anchor[0]+(x-432)/60, y0=anchor[1]+(y-280.8)/60
       const lake=ctx.isPointInPath(coast,x0,y0,'evenodd')
       let total=0,blue=0
       for(let v=y-7;v<=y+7;v++)for(let u=x-7;u<=x+7;u++){
         const q=(v*960+u)*4
         const a=data[q+3]/255
         if(data[q+1]-data[q]>20 && data[q+2]-data[q]>25)blue+=a
         total+=a
       }
       samples.push({x,y,lake,alpha:+(total/225).toFixed(2),water:+(blue/(total||1)).toFixed(2)})
     }
   }
   return samples
 },{anchor:anchors.tegel,water})
 const seen=sample.filter(s=>s.alpha>.10)
 const bad=seen.filter(s=>s.lake!==(s.water>.5))
 console.log({tested:seen.length,ignored:40-seen.length,mismatched:bad})
 assert.ok(seen.length===40 && bad.length===0)
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
