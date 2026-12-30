import { t, onLanguage } from './locale'
import { regionFor, areaTitle } from './areas'
import type { Place } from './destinations'
import { berlin } from '../weather'

// A quiet view of the same running scene. Keep one animation clock, its pause
// setting and the optional DWD warning visible across destination changes.
export function viewing(places:Place[],travel:(p:Place)=>void){
  const button=(id:string)=>document.getElementById(id) as HTMLButtonElement
  const root=document.getElementById('atlas')!, bar=document.getElementById('viewing')!
  const start=button('ambient'),close=button('exit-view')
  const pause=button('watch-pause'),playback=button('playback')
  const title=document.getElementById('watch-label')!
  const clock=document.getElementById('watch-time') as HTMLTimeElement
  let place:Place|undefined, timeout=0, timer=0
  const tag=document.createElement('div')
  tag.id='local-time'
  tag.setAttribute('aria-hidden','true')
  const badge=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const outline=document.createElementNS('http://www.w3.org/2000/svg','path')
  outline.setAttribute('fill-rule','evenodd')
  const caption=document.createElement('span')
  badge.append(outline)
  tag.append(badge,caption)
  root.append(tag)
  function update(){
    if(!place||document.hidden)return
    const time=berlin(new Date()).time
    const name=areaTitle(regionFor(place.id))
    const preview=button('weather-button').dataset.preview
    const status=name+'  /  '+(preview||time)
    if(caption.textContent!==status)caption.textContent=status
    if(badge.dataset.area!==place.id){
      const region=regionFor(place.id)
      badge.dataset.area=place.id
      const [x,y,right,bottom]=region.bounds
      badge.setAttribute('viewBox',[x-4,y-4,right-x+8,bottom-y+8].join(' '))
      outline.setAttribute('d',region.path)
    }
    if(bar.hidden)return
    clock.hidden=!!preview
    if(clock.textContent!==time)clock.textContent=clock.dateTime=time
    title.textContent=preview?status:name
    pause.setAttribute('aria-label',playback.dataset.paused==='true'?t('Play','Abspielen','움직임 재생'):t('Pause','Pause','움직임 멈춤'))
  }
  onLanguage(update)
  document.getElementById('weather-panel')!.addEventListener('click',update)
  function wake(){
    clearTimeout(timeout)
    root.classList.remove('quiet')
    bar.classList.remove('idle')
    if(!place||document.hidden)return
    if(!bar.hidden){
      timeout=window.setTimeout(()=>bar.classList.add('idle'),2700)
      return
    }
    timeout=window.setTimeout(()=>{
      if(!place||document.hidden||!bar.hidden||playback.dataset.paused==='true'||
          document.querySelector('dialog[open], #weather-panel:not([hidden]), button:focus-visible'))return
      update()
      root.classList.add('quiet')
    },10000)
  }
  function show(on:boolean) {
    bar.hidden=!on
    root.classList.toggle('viewing',on)
    if(!on&&place)start.focus({preventScroll:true})
    if(on)document.getElementById('map')!.focus({preventScroll:true})
    if(on)update()
    wake()
  }
  function step(increment:number){
    if(!place)return
    travel(places[(places.indexOf(place)+increment+places.length)%places.length])
    wake()
  }
  start.onclick=()=>show(true)
  close.onclick=()=>show(false)
  button('before').onclick=()=>step(-1)
  button('after').onclick=()=>step(1)
  pause.onclick=()=>{playback.click();update()}
  document.addEventListener('visibilitychange',()=>{wake();update()})
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',wake)
  window.addEventListener('keydown',wake)
  root.addEventListener('wheel',wake,{passive:true})
  root.addEventListener('pointermove',wake,{passive:true})
  root.addEventListener('pointerdown',wake,{passive:true})
  root.addEventListener('focusin',wake)
  return {
    exit(){if(!bar.hidden)show(false)},
    project(target?:Place){
      if(place===target)return
      place=target
      clearInterval(timer)
      if(place)timer=window.setInterval(update,10000)
      wake()
      start.hidden=!place
      if(bar.hidden)return
      if(!place)show(false)
      else update()
    },
    handle(e:KeyboardEvent){
      if(!place)return false
      const key=e.key.toLowerCase()
      if(key==='f'){
        if(!e.repeat)show(bar.hidden)
      }else if(bar.hidden)return false
      else if(key==='escape')show(false)
      else if(key==='arrowleft'||key==='arrowright'){
        if(!e.repeat)step(key==='arrowleft'?-1:1)
      }else if(key===' '&&!(e.target instanceof HTMLButtonElement)){
        if(!e.repeat)pause.click()
      }else if(key==='/'){
        show(false)
        return false
      }else return false
      e.preventDefault()
      wake()
      return true
    },
  }
}
