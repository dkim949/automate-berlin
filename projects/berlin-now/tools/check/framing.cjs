// Check the boundaries against real browser layout, including short viewports.
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const {districts,localities}=require('../../src/explore/berlin.json')
const file=pathToFileURL(path.resolve('dist/map/explore.html')).href
const sizes=[[320,568],[390,844],[430,932],[667,375],[844,390],[768,1024],[1024,630],[1280,720],[1440,900],[1920,1080]]
async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  let total=0
  try{
    for(const [width,height] of sizes){
      const p=await browser.newPage({viewport:{width,height},reducedMotion:'reduce',offline:true})
      p.setDefaultTimeout(7500)
      await p.goto(file)
      await p.waitForSelector('#map[data-level=city]')
      const errors=await p.evaluate(areas=>{
        const el=id=>document.getElementById(id)
        const map=el('map')
        const results={}
        for(const a of areas){
          // Run the same renderer as a fresh #area link, without re-reading
          // the full offline distribution for every locality.
          history.replaceState(null,'','#area-'+a.code)
          window.dispatchEvent(new PopStateEvent('popstate'))
          const {x,y,scale,level,area}=map.dataset
          const bad=new Set()
          if(area!==a.code||level!=='streets')bad.add('scope')
          const avoid=['position','coverage','lookup','wc-shortcut','reports','weather-button','controls','measure','playback','locator']
            .map(key=>[key,el(key).getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
          const line=a.path.match(/-?[\d.]+/g).map(Number)
          for(let i=0;i<line.length;i+=2){
            const u=innerWidth/2+(line[i]-x)*scale,v=innerHeight/2+(line[i+1]-y)*scale
            if(u<3||u>innerWidth-3||v<3||v>innerHeight-3)bad.add('clipped')
            for(const [key,r] of avoid)if(u>=r.left-3&&u<=r.right+3&&v>=r.top-3&&v<=r.bottom+3)bad.add(key)
          }
          for(const problem of bad)(results[problem]??=[]).push(a.code)
        }
        return results
      },[...districts,...localities])
      const count=Object.values(errors).reduce((n,a)=>n+a.length,0)
      total+=count
      console.log(width+'x'+height, '109 areas', count?Object.entries(errors).map(([k,a])=>k+'='+a.length+' ('+a.slice(0,4)+')').join(' '):'clear')
      await p.close()
    }
    assert.equal(total,0,'Every selected outline must fit outside the controls')
  }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
