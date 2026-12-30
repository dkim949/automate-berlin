const assert=require('node:assert/strict')
const {chromium}=require("playwright-core")
const url=require("node:url").pathToFileURL(require("node:path").resolve(__dirname, "../..", process.argv.includes("--release")?"Berlin-Now-Map.html":"dist/map/explore.html")).href
const {tegel}=require('../../src/explore/berlin.json').anchors
// An illustrated district label is not a map coordinate. Anchor this check
// to the actual pier, even when the district label is somewhere else.
const pier=page=>page.locator('#map').evaluate(({dataset:d,clientWidth:w,clientHeight:h},[x,y])=>
  [Math.round(w/2+(x-d.x)*d.scale),Math.round(h/2+(y-d.y)*d.scale)],tegel)
async function main(){
const chrome = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true})
try {
 for(const [w,h] of [[1440,900],[1576,864]]){
  const page=await chrome.newPage({offline:true,viewport:{width:w,height:h}})
  await page.addInitScript(()=>{window.wt=[];document.addEventListener("wheel",e=>wt.push(performance.now()),true)})
  let reference
  for (const pause of [0,300,550,850,5000]) {
   await page.goto("about:blank")
   await page.goto(url)
   await page.waitForSelector('#map[data-level=city]')
   const [px,py]=await pier(page)
   await page.mouse.move(px,py)
   await page.waitForTimeout(170)
   for(let i=1;i<=10;i++){
     await page.mouse.wheel(0,-200)
     await page.waitForFunction(n=>window.wt.length>=n,i,{timeout:3000})
     if(i===3 && pause)await page.waitForTimeout(pause)
   }
   await page.waitForTimeout(200)
   const result=await page.evaluate(()=>{
     const d=document.querySelector('#map').dataset
     return [Math.round(wt[3]-wt[2]),d.level,+d.x,+d.y,document.getElementById('scene-name').innerText,document.getElementById('subtitle').innerText,document.getElementById('lake').checkVisibility()]
   })
   assert.equal(result[1],'tegel')
   assert.ok(result[6])
   reference ??=result
   assert.ok(Math.hypot(result[2]-reference[2],result[3]-reference[3])*260<=1)
   console.log(w,pause,'pier reached')
  }
  await page.goto("about:blank");await page.goto(url)
  await page.waitForSelector('#map[data-level=city]')
  let [ax,ay]=await pier(page)
  const wheel=async(n)=>{await page.mouse.wheel(0,-200);await page.waitForFunction(n=>window.wt.length>=n,n)}
  for(let n=1;n<=3;n++){await page.mouse.move(ax,ay);await wheel(n)}
  for(let n=4;n<=5;n++){ax+=3;await page.mouse.move(ax,ay);await wheel(n)}
  ax+=3;await page.mouse.move(ax,ay)
  const cam=()=>page.locator('#map').evaluate(m=>[+m.dataset.x,+m.dataset.y,+m.dataset.scale])
  const [x0,y0,s0]=await cam()
  await wheel(6)
  const [x1,y1,s1]=await cam()
  assert.ok(Math.hypot((x0+(ax-w/2)/s0-x1)*s1+w/2-ax,(y0+(ay-h/2)/s0-y1)*s1+h/2-ay)<1,"Release after 9 px")
  await page.close()
 }
}finally{await chrome.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
