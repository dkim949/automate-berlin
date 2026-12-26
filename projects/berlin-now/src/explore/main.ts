import './style.css'
import city from './berlin.json'
import { brand, landmark } from './landmarks'
import plazaURL from './plaza-c.png?inline'
import { drawPlaza, margin } from './plaza'
import { drawTegel } from './tegel'
import { cartography, metersPerUnit } from './cartography'
import { clamp, constrain, fit, flight, limit, mix, move, project, type Point, type View } from './camera'
import { drawField } from './field'
import { drawPalace } from './palace'
import { animation, cast } from './motion'
import { animatePlaza } from './plaza-life'
import { atmosphere } from './atmosphere'
import { gestures } from './viewport'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const map=get('map'), atlas=get('atlas')
const plus=get<HTMLButtonElement>('plus'), minus=get<HTMLButtonElement>('minus')
const back=get<HTMLButtonElement>('back'), locator=get<HTMLButtonElement>('locator')
const detail=get<HTMLButtonElement>('detail'), measure=get('measure')
const blocks=get<HTMLCanvasElement>('blocks'), lake=get<HTMLCanvasElement>('lake')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const size={width:map.clientWidth,height:map.clientHeight}
const geography=cartography(get<HTMLCanvasElement>('cartography'))
// Decode before creating the card and restoring a deep link.
const plaza=new Image()
plaza.src=plazaURL
await plaza.decode()
const edge=get<HTMLCanvasElement>('plaza-edge')
drawPlaza(blocks,edge,plaza)
const paintLake=drawTegel(lake)
const palace=get<HTMLCanvasElement>('palace'), field=get<HTMLCanvasElement>('field')
const paintPalace=drawPalace(palace)
const paintField=drawField(field)
const paintPlaza=animatePlaza(blocks,plaza)
const playback=get<HTMLButtonElement>('playback')
get('brand').querySelector('h1')!.innerHTML=brand()
if (navigator.maxTouchPoints || matchMedia('(pointer:coarse)').matches) get('zoomTip').textContent='두 손가락으로 확대'

const places = [
  {id:'alexanderplatz',name:'Alexanderplatz',caption:'알렉산더플라츠', art:blocks,paint:paintPlaza,
    width:10.4,height:10.4*941/1672,origin:[.737,.455],detail:[487.10,371.55],close:'역 앞 광장'},
  {id:'tegel',name:'Tegel',caption:'테겔 호수', art:lake,paint:paintLake,
    width:16,height:9,origin:[.45,.52],detail:[284.47,209.46],close:'선착장'},
  {id:'charlottenburg',name:'Charlottenburg',caption:'샤를로텐부르크 궁전',art:palace,paint:paintPalace,
    width:16,height:19,origin:[.5,.5],detail:city.anchors.charlottenburg,close:'궁전'},
  {id:'tempelhof',name:'Tempelhofer Feld',caption:'템펠호퍼 펠트',art:field,paint:paintField,
    width:16,height:19,origin:[.5,.5],detail:[city.anchors.tempelhof[0],city.anchors.tempelhof[1]+1.33],close:'활주로'},
] as const
type Place=typeof places[number]
function destination(p:Place):View {
  const [x,y]=city.anchors[p.id]
  const scale=clamp(Math.max(size.width/p.width,size.height/p.height)*1.23,74,175)
  if(p.id==='alexanderplatz') {
    // Tall screens open on the station, tram and clock. The tower is a pan
    // west. Keep the same ground point under the camera during manual zoom.
    if(size.width<size.height*.86) {
      return {x:x-1.11,y:y+.36,scale:clamp(size.height/p.height*.98,85,165)}
    }
    const framed=Math.min(175,size.width/6.65,Math.max(size.width/p.width,size.height/p.height)*1.045)
    const west=clamp(3.96-size.width/(2*framed),0,.64)
    return {x:x-.237*p.width-west,y:y+.045*p.height,scale:framed}
  }
  if(p.art===palace || p.art===field) {
    // Preserve the vertical extent of the dome and kites on wide screens.
    const scale=Math.min(175,size.width/6.95,Math.max(size.height/7.95,Math.min(size.width/13,size.height/6.9)))
    return {x,y,scale}
  }
  // Keep the entire vessel and the start of the pier in a narrow viewport.
  return {x,y,scale:Math.min(scale,Math.max(46,size.width/6.25))}
}

function placeControls(p:Place) {
  const pin = document.createElement('button')
  pin.className='pin'
  pin.dataset.place=p.id
  pin.setAttribute('aria-label',p.caption+' 둘러보기')
  const label=document.createElement('span')
  label.textContent=p.name
  pin.append(landmark(p.id),label)
  const stem=document.createElement('span')
  stem.className='stem'
  get('pins').append(stem,pin)
  const card=document.createElement('button')
  card.dataset.place=p.id
  card.innerHTML=`<span class="photo"></span>
    <span class="text"><strong lang="de">${p.name}</strong><span>${p.caption}</span></span>
    <svg aria-hidden="true"><use href="#arrow"/></svg>`
  const thumbnail=document.createElement('canvas')
  thumbnail.width=480
  thumbnail.height=270
  thumbnail.setAttribute('aria-hidden','true')
  const ctx=thumbnail.getContext('2d')!
  if(p.art===blocks) ctx.drawImage(plaza,0,0,480,270)
  else {
    ctx.save()
    if(p.art===lake) {ctx.scale(480/576,270/324);ctx.translate(-145,-115)}
    else {ctx.scale(.625,.625);ctx.translate(-96,-354)}
    ctx.drawImage(p.art,0,0)
    p.paint(ctx,0,false)
    ctx.restore()
  }
  card.firstElementChild!.append(thumbnail)
  get('cards').append(card)
  for(const control of [pin,card]) {
    control.onclick=()=>openPlace(p,control===card?'card':'pin')
    for(const event of ['pointerenter','focus','pointerleave','blur']){
      control.addEventListener(event,()=>{
        const on=(event==='pointerenter' && matchMedia('(hover:hover)').matches) ||
          (event==='focus' && control.matches(':focus-visible'))
        pin.classList.toggle('highlight',on)
        card.classList.toggle('highlight',on)
      })
    }
  }
  const bearing=document.createElement('span')
  bearing.innerHTML=`<svg viewBox="0 0 20 20"><use href="#arrow"/></svg>${p.name}`
  const arrow=bearing.querySelector('svg')!
  get('directions').append(bearing)
  return {p,pin,stem,card,bearing,arrow,cast:cast(p.art,p.paint)}
}

const entries=places.map(placeControls)
const motion=animation(reduced,entries.map(e=>e.cast))
const reflectWeather=atmosphere(motion.conditions)
locator.innerHTML=`<svg viewBox="0 0 ${city.width} ${city.height}" aria-hidden="true">
  <path d="${city.outline}" fill="#b9c3c6" stroke="#394a58" stroke-width="16" fill-rule="evenodd"/>
  ${Object.values(city.anchors).map(([x,y])=>`<circle cx="${x}" cy="${y}" r="32" fill="#ffcd35" stroke="#1b2a38" stroke-width="14"/>`).join('')}
  <rect id="region" stroke="#1f2c40" stroke-width="16" fill="#ffdf6977"/>
</svg>`
const region=locator.querySelector('rect')!

// The paintings stay fixed to the same plane. Scrolling changes only the
// projection. The detail level describes what is visible, never a page swap.
let camera=fit(size,city)
let active: Place | undefined
let frame=0, syncTimer=0
let zoomTarget:View|undefined
let lastTitle=''
let shortcut=false
let returnTo:string|undefined
function focusMap() { map.focus({preventScroll:true}) }
function hide(el:HTMLElement,value:boolean) {
  if(value===el.hidden) return
  if(value && el.contains(document.activeElement)) focusMap()
  el.hidden=value
}

function layers(view:View) {
  const {scale:s}=view, w=size.width,h=size.height
  let next:Place|undefined
  let offscreen=false
  for(const {p,pin,stem,bearing,arrow} of entries) {
    const [x,y]=city.anchors[p.id], pt=project(view,size,x,y)
    const width=p.width*s, height=p.height*s
    const left=pt.x-p.origin[0]*width, top=pt.y-p.origin[1]*height
    const extra=p.art===blocks ? margin*width/blocks.width : 0
    const visible = s>1.5 && left<w+extra && top<h+extra && left+width+extra>0 && top+height+extra>0
    const alpha=mix(s,1.5,6)
    p.art.hidden=!visible
    if(p.art===blocks) edge.hidden=!visible
    if(visible) {
      p.art.style.transform=`translate(${left}px,${top}px) scale(${width/p.art.width},${height/p.art.height})`
      p.art.style.opacity=String(alpha)
      if(p.art===blocks) {
        edge.style.transform=p.art.style.transform+' translate(-'+margin+'px,-'+margin+'px)'
        edge.style.opacity=String(alpha)
      }
      const inset=active===p ? 0 : .04
      if(s>=(active===p?22:30) && w/2>left+inset*width && w/2<left+(1-inset)*width &&
         h/2>top+inset*height && h/2<top+(1-inset)*height) next=p
    }
    const compact=s>3
    pin.classList.toggle('compact',compact)
    // Fan out close pins at city scale. Stems retain the precise ground
    // point for both display and wheel zoom on narrow touch screens.
    const spread=1-mix(s,.35,1.02)
    const dx=p.art===blocks?64*spread:p.art===palace?-47*spread:
      p.art===lake?19*spread:0
    const dy=p.art===field?Math.max(0,Math.min(72,123-116*s)):
      p.art===lake?-14*spread:0
    const pinX=pt.x+dx
    const pinY=pt.y+dy-(compact?height*p.origin[1]:0)
    pin.style.left=pinX+'px'
    pin.style.top=pinY+'px'
    hide(pin,s>=30 || pt.x<0 || pt.x>w || pinY<8 || pinY>h+(compact?44:78))
    stem.hidden=pin.hidden || Math.hypot(dx,dy)<4
    if(!stem.hidden) {
      stem.style.left=pt.x+'px'
      stem.style.top=pt.y+'px'
      stem.style.width=Math.hypot(dx,dy)+'px'
      stem.style.transform='rotate('+Math.atan2(dy,dx)+'rad)'
    }
    // Once a marker leaves the viewport, keep the heading available even
    // over a gray area with sparse street data. The label cannot capture input.
    bearing.hidden=visible || !pin.hidden
    if(!bearing.hidden){
      offscreen=true
      arrow.style.transform='rotate('+Math.atan2(y-view.y,x-view.x)+'rad)'
    }
  }
  active=next
  reflectWeather(active)
  motion.project(entries.find(e=>e.p===active)?.cast)
  hide(playback,!active)
  if(active) get('lights').style.transform=active.art.style.transform
  get('directions').hidden=!offscreen || !!active || s<=fit(size,city).scale*1.66
  // A bounding box cannot prove coverage for transparent shores and roofs.
  // Reproject the base on the same frame, even when zoomed into a painting.
  geography.draw(view,size)
}

function render(view:View) {
  camera=view
  const {x,y,scale:s}=view
  const zoom=s/fit(size,city).scale
  layers(view)
  const overview=zoom<=1.66
  const level=active?.id || (overview?'city':'streets')
  Object.assign(map.dataset,{x,y,scale:s,zoom,level})
  atlas.dataset.level=level
  atlas.style.setProperty('--rest',String(1-mix(zoom,1.5,1.68)))
  for(const key of ['brand','places','legend','tip','compass']) hide(get(key),!overview)
  for(const key of ['position','locator']) hide(get(key),overview)
  hide(measure,overview || !!active)
  hide(get('scale'),!!active)
  hide(detail,!active)
  if(active) {
    const near=s>destination(active).scale*1.35
    const name=near?'주변 보기':active.close+' 확대'
    if (detail.dataset.name!==name) {
      detail.dataset.name=name
      detail.innerHTML=`<svg aria-hidden="true"><use href="#zoom-${near?'minus':'plus'}"/></svg>${name}`
    }
  }
  if(!overview){
    const rw=Math.max(60,size.width/s),rh=Math.max(52,size.height/s)
    for(const [key,value] of Object.entries({x:x-rw/2,y:y-rh/2,width:rw,height:rh})) {
      region.setAttribute(key,String(value))
    }
    const title=active?.name || geography.districtAt(view) || 'Berlin'
    const subtitle=active?.caption || '베를린 지도'
    get('scene-name').textContent=title
    get('subtitle').textContent=subtitle
    if(lastTitle!==title+subtitle) {
      lastTitle=title+subtitle
      get('announcement').textContent=title+' '+subtitle
    }
    const maxMeters=metersPerUnit*96/s
    const base=10**Math.floor(Math.log10(maxMeters))
    const meters=base*(maxMeters/base>=5?5:maxMeters/base>=2?2:1)
    measure.style.setProperty('--span',s*meters/metersPerUnit+'px')
    measure.textContent=meters>=1000 ? meters/1000+' km' : meters+' m'
  }
  get('scale').textContent=(zoom<10 ? +zoom.toFixed(1) : Math.round(zoom))+'×'
  plus.disabled=s>=limit
  minus.disabled=zoom<=1.00001
}

type Saved={v:3,view:View,fit:boolean,shortcut:boolean,returnTo?:string}
function save() {
  clearTimeout(syncTimer)
  syncTimer=0
  const home=map.dataset.level==='city' && camera.scale<=fit(size,city).scale*1.00001
  const state:Saved={v:3,view:camera,fit:home,shortcut,returnTo}
  // A #map fragment would steal focus from the restored shortcut in Chrome.
  const path=location.href.split('#')[0]
  history.replaceState(state,'',active?path+'#'+active.id:path)
  document.title=`Berlin Now | ${active?.name ?? '베를린 둘러보기'}`
}
function interrupt() {
  zoomTarget=undefined
  cancelAnimationFrame(frame)
  frame=0
  if (syncTimer) {clearTimeout(syncTimer); syncTimer=0}
}
function go(to:View,animated=true,finish?:()=>void) {
  releaseWheel()
  interrupt()
  const from=camera
  const end=()=>{frame=0; render(to); save(); finish?.()}
  if (!animated || reduced.matches) return end()
  const start=performance.now()
  function tick(now:number) {
    const t=(now-start)/650
    if(t>=1) return end()
    render(constrain(flight(from,to,size,t),size,city))
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
}
function openPlace(p:Place,kind:'card'|'pin') {
  interrupt()
  returnTo=kind+'-'+p.id
  save()
  shortcut=true
  history.pushState({v:3,view:destination(p),shortcut},'','#'+p.id)
  focusMap()
  go(destination(p))
}
function reset(animated:boolean) {
  shortcut=false
  returnTo=undefined
  go(fit(size,city),animated)
}
function restore() {
  releaseWheel()
  interrupt()
  const state=history.state as Saved|null
  const target=entries.find(e=>'#'+e.p.id===location.hash)
  const stored=state?.v===3 && state.view && [state.view.scale,state.view.x,state.view.y].every(Number.isFinite)
  shortcut=!!(stored && state?.shortcut)
  returnTo=stored ? state?.returnTo : undefined
  const next=stored && state ? (state.fit?fit(size,city):constrain(state.view,size,city))
    : target ? destination(target.p) : fit(size,city)
  render(next)
  if (returnTo && !shortcut) {
    const entry=entries.find(e=>returnTo?.endsWith('-'+e.p.id))
    const control=returnTo.startsWith('pin-')?entry?.pin:entry?.card
    if (control?.getClientRects().length) control.focus({preventScroll:true})
    else focusMap()
  } else if(target || shortcut) {
    if(target && !stored) returnTo='card-'+target.p.id
    focusMap()
  }
  save()
}
function leave() {
  interrupt()
  if(shortcut) {
    save()
    history.back()
  } else {
    const place=active
    returnTo=place?'card-'+place.id:undefined
    go(fit(size,city),true,()=>place && entries.find(e=>e.p===place)?.card.focus({preventScroll:true}))
  }
}
function navigate(dx:number,dy:number,ratio=1,origin?:Point) {
  if(!origin) releaseWheel()
  interrupt()
  const next=move(camera,size,city,dx,dy,ratio,origin)
  render(next)
  // Ordinary zoom and pan replace state. Only explicit shortcuts push history.
  syncTimer=window.setTimeout(save,140)
}
const releaseWheel=gestures(map,{interrupt(){
  if(frame) {
    interrupt()
    save()
  }
},move:navigate,pinOrigin(pin){
  const [x,y]=city.anchors[pin.dataset.place as Place['id']]
  return project(camera,size,x,y)
}})
let cueTimer=0
function zoomCenter(ratio:number) {
  map.classList.add('aim')
  clearTimeout(cueTimer)
  cueTimer=window.setTimeout(()=>map.classList.remove('aim'),620)
  // Repeated presses accumulate against the destination. A drag, pinch or
  // wheel event cancels the tween and takes over the current painted view.
  const to=move(zoomTarget ?? camera,size,city,0,0,ratio)
  const from=camera
  releaseWheel()
  interrupt()
  if(reduced.matches || from.scale===to.scale) {
    render(to)
    save()
    return
  }
  zoomTarget=to
  const start=performance.now()
  function tick(now:number) {
    const t=clamp((now-start)/210,0,1)
    if(t===1) {
      frame=0
      zoomTarget=undefined
      render(to)
      save()
      return
    }
    const progress=t*t*(3-2*t)
    render({
      x:from.x+(to.x-from.x)*progress,
      y:from.y+(to.y-from.y)*progress,
      scale:from.scale*(to.scale/from.scale)**progress,
    })
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
}
plus.onclick=()=>zoomCenter(1.5)
minus.onclick=()=>zoomCenter(1/1.5)
get('fit').onclick=locator.onclick=()=>reset(true)
back.onclick=leave
back.setAttribute('aria-label','이전 지도 보기')
detail.onclick=()=>{
  if (!active) return
  const target=destination(active)
  const [x,y]=active.detail
  go(camera.scale>target.scale*1.35?target:{x,y,scale:Math.min(limit,target.scale*2)})
}
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey || !get('weather-panel').hidden) return
  switch(e.key){
    case ' ':
      if(!active || e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return
      if(!e.repeat) playback.click()
      break
    case 'Escape': if(!e.repeat) leave(); break
    case '0': reset(false); break
    case '+': case '=': zoomCenter(1.5); break
    case '-': zoomCenter(1/1.5); break
    case 'ArrowLeft': navigate(size.width*.16,0); break
    case 'ArrowRight': navigate(-size.width*.16,0); break
    case 'ArrowUp': navigate(0,size.height*.16); break
    case 'ArrowDown': navigate(0,-size.height*.16); break
    default: return
  }
  e.preventDefault()
})
window.addEventListener('popstate',restore)
window.addEventListener('pagehide',save)
new ResizeObserver(()=>{
  if(size.width===map.clientWidth && size.height===map.clientHeight) return
  const wasHome=camera.scale<=fit(size,city).scale*1.00001
  size.width=map.clientWidth
  size.height=map.clientHeight
  go(wasHome?fit(size,city):constrain(camera,size,city),false)
}).observe(map)
restore()
