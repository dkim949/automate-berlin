import { t, onLanguage } from './locale'
import { skyLayers } from './sky'
import { effectFor, maxCover, type WeatherEffect } from './conditions'
import { foregroundSnow, surfaceWeather } from './surfaces'
import type { View } from './camera'
import type { SiteId } from './scenes'
import { berlin, type Sky } from '../weather'

export type Paint = (g:CanvasRenderingContext2D, seconds:number, night:boolean, sky?:Sky, effect?:WeatherEffect)=>void

// Allocate a native-size surface only while its painting is in view. The actor
// and its ground always have the same transform, even during a camera flight.
export function cast(art:HTMLCanvasElement, paint:Paint, id:SiteId) {
  const canvas=document.createElement('canvas')
  canvas.className='actors'
  canvas.dataset.for=art.id
  canvas.hidden=true
  art.after(canvas)
  const frost=id==='alexanderplatz'?foregroundSnow(document.getElementById('plaza-edge') as HTMLCanvasElement):undefined
  let seconds=0
  let g:CanvasRenderingContext2D | undefined
  let surface:ReturnType<typeof surfaceWeather>|undefined
  function draw(delta:number, night:boolean, sky?:Sky, depth=.55, effect?:WeatherEffect) {
    if(!g) return
    frost?.(sky==='snow'?depth:0)
    seconds+=delta
    g.clearRect(0,0,canvas.width,canvas.height)
    g.imageSmoothingEnabled=false
    if((sky==='rain'||sky==='snow')&&depth>0) {
      if(surface?.kind!==sky||surface.night!==night)surface=surfaceWeather(art,id,sky,night)
      surface.draw(g,seconds,depth,effect?.amount??1)
    } else surface=undefined
    paint(g,seconds,night,sky,effect)
  }
  function project(night:boolean, sky?:Sky, depth?:number, effect?:WeatherEffect) {
    canvas.hidden=art.hidden
    if(g)frost?.(sky==='snow'?depth??0:0)
    if(art.hidden) {
      if(g) {
        canvas.width=canvas.height=0
        g=undefined
        surface=undefined
      }
      return
    }
    canvas.style.transform=art.style.transform
    canvas.style.opacity=art.style.opacity
    canvas.classList.toggle('soft-edge',art.classList.contains('soft-edge'))
    if(!g) {
      canvas.width=art.width
      canvas.height=art.height
      g=canvas.getContext('2d')!
      draw(0,night,sky,depth,effect)
    }
  }
  return {draw,project}
}

type Cast=Pick<ReturnType<typeof cast>,'draw'|'project'>

// No camera or cartography work on animation frames. A single time source
// controls the sky and active cast. Inactive places keep their last pose.
export function animation(reduced:MediaQueryList, casts:Cast[]) {
  const button=document.querySelector<HTMLButtonElement>('#playback')!
  const time=document.querySelector<HTMLTimeElement>('#weather-panel time')!
  const particles=document.querySelector<HTMLCanvasElement>('#precipitation')!
  const layers=skyLayers(particles,document.querySelector<HTMLCanvasElement>('#haze')!)
  let effect=effectFor(undefined),depth=0,signature=''
  let active:Cast|undefined
  let paused=reduced.matches, night=false, sky:Sky|undefined
  let frame=0, previous=0, next=0, lastSky=0, minute=-1
  function clock() {
    const now=Date.now(), stamp=Math.floor(now/60000)
    if(stamp===minute) return
    minute=stamp
    time.dateTime=time.textContent=berlin(new Date(now)).time
  }
  function tick(now:number) {
    if(!active || paused || document.hidden) { frame=0; return }
    // Near drops would skip entire streak lengths at the actor frame rate.
    // The full-resolution rain layer can advance at up to 60 Hz independently.
    const falling=sky==='rain'&&effect.amount>0
    if(falling&&now-lastSky>=15){
      layers.draw(lastSky?Math.min(.08,(now-lastSky)/1000):0)
      lastSky=now
    }
    if(now>=next) {
      const dt=previous?Math.min(.1,(now-previous)/1000):0
      previous=now
      next=(next && now-next<1000/24?next:now)+1000/24
      if(sky==='snow'||sky==='rain') depth=Math.min(maxCover(effect),depth+dt*effect.amount/(sky==='snow'?16:9))
      active.draw(dt,night,sky,depth,effect)
      if(!falling)layers.draw(dt)
    }
    frame=requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    previous=next=lastSky=frame=0
    const action=paused?t('Play','Abspielen','움직임 재생'):t('Pause','Pause','움직임 멈춤')
    button.dataset.paused=String(paused)
    button.title=t('People, traffic and weather','Menschen, Verkehr und Wetter','사람과 교통, 날씨')+' / '+action+' (Space)'
    button.querySelector('span')!.textContent=action
    clock()
    if(active && !paused && !document.hidden) frame=requestAnimationFrame(tick)
  }
  button.onclick=()=>{paused=!paused; sync()}
  reduced.addEventListener('change',()=>{paused=reduced.matches; sync()})
  onLanguage(sync)
  document.addEventListener('visibilitychange',sync)
  // The model timestamp stays distinct from the current Berlin time.
  document.getElementById('weather-button')!.addEventListener('click',clock)
  window.setInterval(()=>{if(!document.hidden && !time.closest('section')!.hidden) clock()},10000)
  sync()
  return {
    conditions(dark:boolean, weather:WeatherEffect) {
      const key=JSON.stringify(weather)
      if(night===dark && signature===key)return
      if(sky!==weather.sky||!depth)depth=maxCover(weather)*(paused?.9:.1)
      depth=Math.min(maxCover(weather),depth)
      lastSky=0
      signature=key
      night=dark
      sky=weather.sky
      effect=weather
      layers.change(effect,night,!!active&&casts.includes(active))
      for(const cast of casts) cast.draw(0,night,sky,depth,effect)
      if(active&&!casts.includes(active)) active.draw(0,night,sky,depth,effect)
    },
    project(current:Cast|undefined,view:View) {
      layers.position(view)
      for(const cast of casts) cast.project(night,sky,depth,effect)
      if(active===current) return
      active=current
      layers.change(effect,night,!!active&&casts.includes(active))
      sync()
    },
  }
}
