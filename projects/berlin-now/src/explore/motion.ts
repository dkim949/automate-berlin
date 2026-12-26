import { berlin, type Sky } from '../weather'

export type Paint = (g:CanvasRenderingContext2D, seconds:number, night:boolean, sky?:Sky)=>void

// Allocate a native-size surface only while its painting is in view. The actor
// and its ground always have the same transform, even during a camera flight.
export function cast(art:HTMLCanvasElement, paint:Paint) {
  const canvas=document.createElement('canvas')
  canvas.className='actors'
  canvas.dataset.for=art.id
  canvas.hidden=true
  art.after(canvas)
  let seconds=0
  let g:CanvasRenderingContext2D | undefined
  function draw(delta:number, night:boolean, sky?:Sky) {
    if(!g) return
    seconds+=delta
    g.clearRect(0,0,canvas.width,canvas.height)
    g.imageSmoothingEnabled=false
    paint(g,seconds,night,sky)
  }
  function project(night:boolean, sky?:Sky) {
    canvas.hidden=art.hidden
    if(art.hidden) {
      if(g) {
        canvas.width=canvas.height=0
        g=undefined
      }
      return
    }
    canvas.style.transform=art.style.transform
    canvas.style.opacity=art.style.opacity
    if(!g) {
      canvas.width=art.width
      canvas.height=art.height
      g=canvas.getContext('2d')!
      draw(0,night,sky)
    }
  }
  return {draw,project}
}

type Cast=ReturnType<typeof cast>

// No camera or cartography work on animation frames. A single time source
// controls the sky and active cast. Inactive places keep their last pose.
export function animation(reduced:MediaQueryList, casts:Cast[]) {
  const button=document.querySelector<HTMLButtonElement>('#playback')!
  const time=document.querySelector<HTMLTimeElement>('#weather-panel time')!
  const particles=document.querySelector<HTMLCanvasElement>('#precipitation')!
  const ctx=particles.getContext('2d')!
  let active:Cast|undefined
  let paused=reduced.matches, night=false, sky:Sky|undefined
  let frame=0, previous=0, next=0, elapsed=0, minute=-1
  function clock() {
    const now=Date.now(), stamp=Math.floor(now/60000)
    if(stamp===minute) return
    minute=stamp
    time.dateTime=time.textContent=berlin(new Date(now)).time
  }
  function paintWeather() {
    if(particles.hidden) return
    const rain=sky==='rain'
    const w=particles.width,h=particles.height,t=elapsed
    ctx.clearRect(0,0,w,h)
    for(let i=0;i<Math.min(850,w*h/2400);i++) {
      const depth=.45+(i*37%100)/100
      const x=((i*793.13+(rain?-140:14)*t*depth+(rain?0:12*Math.sin(t+i)))%w+w)%w
      const y=(i*167.79+(rain?730:62)*t*depth)%(h+28)-14
      const size=Math.round(depth*2)
      ctx.fillStyle=i%3?'#fffefadb':'#cce8ffbd'
      if(rain) {
        for(let j=0;j<size+1;j++) ctx.fillRect(Math.floor(x)-j,Math.floor(y)+4*j,1,4)
      } else ctx.fillRect(Math.round(x),Math.round(y),size+1,size+1)
    }
  }
  function resize() {
    particles.hidden=sky!=='rain' && sky!=='snow'
    if(particles.hidden) return
    particles.width=innerWidth
    particles.height=innerHeight
    paintWeather()
  }
  function tick(now:number) {
    if(!active || paused || document.hidden) { frame=0; return }
    if(now>=next) {
      const dt=previous?Math.min(.1,(now-previous)/1000):0
      previous=now
      next=(next && now-next<1000/24?next:now)+1000/24
      elapsed+=dt
      active.draw(dt,night,sky)
      paintWeather()
    }
    frame=requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    previous=next=frame=0
    const action=paused?'재생':'일시정지'
    button.dataset.paused=String(paused)
    button.title='사람과 교통, 강수 애니메이션 '+action+' (Space)'
    button.querySelector('span')!.textContent='움직임 '+(paused?'재생':'멈춤')
    clock()
    if(active && !paused && !document.hidden) frame=requestAnimationFrame(tick)
  }
  button.onclick=()=>{paused=!paused; sync()}
  reduced.addEventListener('change',()=>{paused=reduced.matches; sync()})
  window.addEventListener('resize',resize)
  document.addEventListener('visibilitychange',sync)
  // The model timestamp stays distinct from the current Berlin time.
  document.getElementById('weather-button')!.addEventListener('click',clock)
  window.setInterval(()=>{if(!document.hidden && !time.closest('section')!.hidden) clock()},10000)
  sync()
  return {
    conditions(dark:boolean, weather?:Sky) {
      if(night===dark && sky===weather) return
      night=dark
      sky=weather
      resize()
      for(const cast of casts) cast.draw(0,night,sky)
    },
    project(current?:Cast) {
      for(const cast of casts) cast.project(night,sky)
      if(active===current) return
      active=current
      sync()
    },
  }
}
