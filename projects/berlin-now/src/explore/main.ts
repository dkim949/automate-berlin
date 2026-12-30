import './style.css'
import city from './berlin.json' with { type: 'json' }
import { brand, landmark } from './landmarks'
import './civic.css'
import './panels.css'
import './regions.css'
import './locale.css'
import './news.css'
import './outside.css'
import './toilets.css'
import { language, t, onLanguage } from './locale'
import { localizeTemplate } from './copy'
import { coverage } from './coverage'
import { viewing } from './viewing'
import { margin } from './plaza'
import { destinations, type Place } from './destinations'
import { byCode, districtName, areaTitle, district, localName, fullTitle, members, memberCount, regionFor, type Area } from './areas'
import { streets,streetKey,type Street } from './streets'
import { localEdition } from './feed'
import { bulletin } from './bulletin'
import { describeFacility,facilities,type Facility } from './toilets'
import { finder } from './finder'
import type { Notice } from './reports'
import { cartography, metersPerUnit } from './cartography'
import { clamp, constrain, fit, flight, limit, mix, move, project, unproject, type Point, type View } from './camera'
import { animation, cast } from './motion'
import { atmosphere } from './atmosphere'
import { gestures } from './viewport'

localizeTemplate()
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const map=get('map'), atlas=get('atlas')
const plus=get<HTMLButtonElement>('plus'), minus=get<HTMLButtonElement>('minus')
const back=get<HTMLButtonElement>('back'), locator=get<HTMLButtonElement>('locator')
const detail=get<HTMLButtonElement>('detail'), measure=get('measure')
const blocks=get<HTMLCanvasElement>('blocks'), edge=get<HTMLCanvasElement>('plaza-edge')
const shore=get<HTMLCanvasElement>('shore'), hover=get('hover')
const options=new URLSearchParams(location.search)
const connected=localEdition()&&options.get('live')==='1'
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const size={width:map.clientWidth,height:map.clientHeight}
const geography=cartography(get<HTMLCanvasElement>('cartography'))
const places=await destinations()
const playback=get<HTMLButtonElement>('playback')
get('brand').querySelector('h1')!.innerHTML=brand()


let page=0
let board=false
function measureMap(){
  size.width=map.clientWidth
  size.height=map.clientHeight
}
function layout(on:boolean){
  board=on
  atlas.classList.toggle('region-board',on)
  atlas.scrollTop=0
  measureMap()
}
function placeFor(code:string) {
  return places.find(p=>regionFor(p.id).code===code.slice(0,2))!
}
function districtScene(area:Area) {
  openPlace(placeFor(area.code),'card')
}

let selected:Area|undefined
let streetFocus:Street|undefined
let facility:Facility|undefined
let hasRoute=false
const pages=Math.ceil(places.length/4)

// In a wide viewport keep the entire height within the opaque part of the
// artwork. Tall screens centre on a different subject for each destination.
function destination(p:Place):View {
  const [x,y]=city.anchors[p.id]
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
  const topHeavy=['britz','kulturbrauerei','tempelhof','charlottenburg','oberbaum','spandau'].includes(p.id)
  const scale=clamp(Math.max(size.width/p.width*1.065,size.height/p.height*(topHeavy?1.045:1.074)),17,188)
  const offset=(length:number,screen:number,focus:number,origin:number,margin=.03)=>{
    const slack=Math.max(0,(length-screen/scale)/2-margin*length)
    return (.5-origin)*length+clamp((focus-.5)*length,-slack,slack)
  }
  return {
    x:x+offset(p.width,size.width,p.focus[0]/p.art.width,p.origin[0]),
    y:y+offset(p.height,size.height,topHeavy?.39:p.focus[1]/p.art.height,p.origin[1],topHeavy?.016:.031),scale,
  }
}

function areaView(a:Area,report?:Notice):View {
  let [x0,y0,x1,y1]=a.bounds
  const narrow=size.width<=760, landscape=size.height<size.width
  if(report?.point){
    const pts=[report.point,...(report.lines??[]).flat()]
    x0=Math.min(...pts.map(pt=>pt.x))-5; x1=Math.max(...pts.map(pt=>pt.x))+5
    y0=Math.min(...pts.map(pt=>pt.y))-5; y1=Math.max(...pts.map(pt=>pt.y))+5
  }
  // Fit the whole outline in the larger of the two rectangles clear of
  // the top/left controls. For a tall phone only the lower slot is useful.
  const {width:w,height:h}=size
  const style=getComputedStyle(atlas)
  const safeTop=parseFloat(style.scrollPaddingTop)||0
  const safeBottom=parseFloat(style.scrollPaddingBottom)||0
  const bottom=safeBottom+(narrow?(report?194:134):111)
  const frame=(left:number,right:number,top:number)=>{
    top+=safeTop
    const width=Math.max(120,w-left-right),height=Math.max(90,h-top-bottom)
    const scale=clamp(Math.min(width/(x1-x0),height/(y1-y0)),fit(size,city).scale*1.04,report?.point?19:14)
    return {x:(x1+x0)/2-(left-right)/(2*scale),y:(y1+y0)/2-(top-bottom)/(2*scale),scale}
  }
  const below=frame(18,18,narrow?202:356)
  const beside=narrow?frame(243,76,88):frame(301,32,124)
  const best=narrow&&!landscape||below.scale>=beside.scale?below:beside
  return constrain(best,size,city,true)
}

function placeControls(p:Place) {
  const area=regionFor(p.id)
  const pin = document.createElement('button')
  pin.className='pin'
  pin.dataset.place=p.id
  pin.dataset.area=area.code
  const label=document.createElement('span')
  const suffix=document.createElement('em')
  pin.append(landmark(p.id),label)
  get('pins').append(pin)
  const card=document.createElement('button')
  card.dataset.place=p.id
  card.dataset.area=area.code
  card.innerHTML=`<span class="photo"></span>
    <span class="text"><strong></strong><span></span></span>
    <svg aria-hidden="true"><use href="#arrow"/></svg>`
  const thumbnail=document.createElement('canvas')
  thumbnail.width=480
  thumbnail.height=270
  thumbnail.setAttribute('aria-hidden','true')
  const ctx=thumbnail.getContext('2d')!
  ctx.fillStyle='#bad6ad'
  ctx.fillRect(0,0,480,270)
  ctx.drawImage(p.art,0,0,480,270)
  ctx.scale(480/p.art.width,270/p.art.height)
  p.paint(ctx,0,false)
  const symbol=landmark(p.id)
  symbol.className='symbol'
  card.firstElementChild!.append(thumbnail,symbol)
  get('cards').append(card)
  for(const control of [pin,card]) {
    control.onclick=()=>openPlace(p,control===card?'card':'pin')
    for(const event of ['pointerenter','focus','pointerleave','blur']){
      control.addEventListener(event,()=>{
        const on=(event==='pointerenter' && matchMedia('(hover:hover)').matches) ||
          (event==='focus' && control.matches(':focus-visible'))
        if(event==='focus'&&!on)return
        emphasis(on?area.code:'')
      })
    }
  }
  const bearing=document.createElement('span')
  bearing.innerHTML='<svg viewBox="0 0 20 20"><use href="#arrow"/></svg>'
  const name=document.createTextNode('')
  bearing.append(name)
  function localize(){
    pin.setAttribute('aria-label',t('See '+area.name+' district','Bezirk '+area.name+' öffnen',areaTitle(area)+' 전체 보기'))
    suffix.textContent=t('','','\u00a0구')
    const display=localName(area.code)
    label.replaceChildren(language==='ko'?display.replace(' ','\n'):display.replace('-','-\n'),suffix)
    pin.title=language==='ko'?area.name+' / '+fullTitle(area):fullTitle(area)
    const headline=card.querySelector('strong')!,note=card.querySelector<HTMLElement>('.text span')!
    headline.textContent=language==='ko'?areaTitle(area):area.name
    note.lang=language==='ko'?'de':language
    note.textContent=language==='ko'?area.name:memberCount(members(area.code).length)
    name.textContent=areaTitle(area)
  }
  onLanguage(localize)
  localize()
  const arrow=bearing.querySelector('svg')!
  get('directions').append(bearing)
  return {p,area,pin,card,bearing,arrow,cast:cast(p.art,p.paint,p.id)}
}

const entries=places.map(placeControls)
const motion=animation(reduced,entries.map(e=>e.cast))
const reflectWeather=atmosphere(motion.conditions)
const news=bulletin(pt=>geography.localityAt(pt)?.code,showReport,()=>{
  hasRoute=false
  render(camera)
})
const toilets=facilities(pt=>geography.localityAt(pt)?.code)
const wcSign=get('wc-sign'),wcCard=get('wc-card')
function centerWC(p:Facility){return {x:p.x,y:p.y,scale:28}}
get('wc-center').onclick=()=>{if(facility)go(centerWC(facility))}
get('wc-close').onclick=()=>{
  facility=undefined
  render(camera)
  save()
  focusMap()
}
onLanguage(()=>{if(facility)describeFacility(facility)})
finder(places,a=>a.code.length===2?districtScene(a):openArea(a),p=>openPlace(p,'card'),road=>openArea(byCode.get(road.code)!,undefined,road),
  toilets,()=>camera,p=>openArea(byCode.get(p.code)!,undefined,undefined,p))
const gallery=viewing(places,p=>{
  selected=regionFor(p.id)
  changePage(Math.floor(places.indexOf(p)/4))
  go(destination(p),false)
})
const showCoverage=coverage(a=>openArea(a),districtScene)
const homeWeather=connected?{get name(){return t('Central Berlin','Berlin Zentrum','베를린 중심부')},station:{id:'alexanderplatz',coords:city.stations.alexanderplatz.coords}}:undefined
function changePage(index:number) {
  page=clamp(index,0,pages-1)
  get<HTMLButtonElement>('prev').disabled=page===0
  get<HTMLButtonElement>('next').disabled=page===pages-1
  get('page').textContent=(page+1)+' / '+pages
  entries.forEach(({card},i)=>{card.hidden=Math.floor(i/4)!==page})
}
function flip(direction:number){
  interrupt()
  changePage(page+direction)
  render(camera)
  save()
}
get('prev').onclick=()=>flip(-1)
get('next').onclick=()=>flip(1)

let emphasized=''
function emphasis(code='') {
  if(code===emphasized)return
  emphasized=code
  news.emphasis(code)
  map.dataset.hover=code
  geography.light(camera,size,code)
  for(const entry of entries){
    const on=entry.area.code===code
    entry.pin.classList.toggle('highlight',on)
    entry.card.classList.toggle('highlight',on)
    if(on&&entry.card.hidden&&matchMedia('(hover:hover)').matches&&
        !get('cards').contains(document.activeElement))changePage(Math.floor(entries.indexOf(entry)/4))
  }
}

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
  const blocksOnMap:Point[]=[]
  const cityView=!selected&&s/fit(size,city).scale<=1.66
  const wide=w>=950&&h>=635&&fit(size,city).scale>=.59
  atlas.classList.toggle('all-markers',wide)
  const offscreen:{element:HTMLElement,distance:number}[]=[]
  shore.hidden=true
  for(const {p,area,pin,bearing,arrow} of entries) {
    const [x,y]=city.anchors[p.id], pt=project(view,size,x,y)
    const width=p.width*s, height=p.height*s
    const left=pt.x-p.origin[0]*width, top=pt.y-p.origin[1]*height
    // A street map must never pick up an unrelated miniature across the
    // river. Only dissolve into a painting once the camera enters its field.
    const u=(w/2-left)/width, v=(h/2-top)/height
    const inside=Math.min(u,v,1-u,1-v)
    const alpha=board?1:mix(s,22,38)*mix(inside,0,.16)
    const visible=!facility && !streetFocus && !hasRoute && inside>0 && alpha>0
    if(!board&&p.id==='tegel'&&visible&&s<38) {
      shore.hidden=false
      shore.style.transform='translate('+left+'px,'+top+'px) scale('+width/shore.width+','+height/shore.height+')'
      shore.style.opacity=String(mix(inside,0,.16)*mix(s,22,28)*(1-mix(s,28,38)))
    }
    p.art.hidden=!visible
    if(p.art===blocks) edge.hidden=!visible
    if(visible) {
      p.art.style.transform=`translate(${left}px,${top}px) scale(${width/p.art.width},${height/p.art.height})`
      p.art.style.opacity=String(alpha)
      const openEdge=left>0||top>0||left+width<w||top+height<h
      p.art.classList.toggle('soft-edge',openEdge)
      if(p.art===blocks)edge.classList.toggle('soft-edge',openEdge)
      if(p.art===blocks) {
        edge.style.transform=p.art.style.transform+' translate(-'+margin+'px,-'+margin+'px)'
        edge.style.opacity=String(alpha)
      }
      const inset=active===p ? 0 : .04
      if(s>=(board?10:active===p?22:30) && w/2>left+inset*width && w/2<left+(1-inset)*width &&
         h/2>top+inset*height && h/2<top+(1-inset)*height) next=p
    }
    // The label belongs inside its district. The drawing is a visual key,
    // never a target coordinate or a claim about a report's location.
    const center=project(view,size,area.label[0],area.label[1])
    pin.style.left=center.x+'px'
    pin.style.top=center.y+'px'
    pin.style.setProperty('--radius',Math.round(s*area.label[2])+'px')
    const shown=cityView&&!board&&(!selected||selected.code===area.code)&&
      center.x>=0&&center.x<=w&&center.y>=0&&center.y<=h
    hide(pin,!shown)
    if(shown)blocksOnMap.push(center)
    if(visible)blocksOnMap.push(pt)
    bearing.hidden=true
    if(!visible && pin.hidden){
      offscreen.push({element:bearing,distance:Math.hypot(y-view.y,x-view.x)})
      arrow.style.transform='rotate('+Math.atan2(y-view.y,x-view.x)+'rad)'
    }
  }
  for(const {element} of offscreen.sort((a,b)=>a.distance-b.distance).slice(0,2))element.hidden=false
  active=next
  const area=active?regionFor(active.id):selected
  const code=area?.code??''
  atlas.dataset.area=map.dataset.area=code
  map.setAttribute('aria-label',area?areaTitle(area)+(active?t(' scene',' Ansicht',' 대표 풍경'):t(' map',' Karte',' 지도')):t('Map of Berlin','Karte von Berlin','베를린 지도'))
  reflectWeather(active,area?{name:areaTitle(area),station:{id:'area-'+code,coords:area.coords}}:homeWeather)
  geography.cars.position(view,size,!active)
  const street=geography.cars.visible()
  motion.project(entries.find(e=>e.p===active)?.cast??(street?geography.cars:undefined),view)
  hide(playback,!active&&!street)
  news.projection(view,size,code,!cityView&&!board&&!next&&!facility)
  wcSign.hidden=wcCard.hidden=!facility
  if(facility){
    const p=project(view,size,facility.x,facility.y)
    wcSign.style.left=p.x+'px'
    wcSign.style.top=p.y+'px'
  }
  if(active){
    const light=get('lights')
    light.style.transform=active.art.style.transform
    light.style.opacity=active.art.style.opacity
    light.classList.toggle('soft-edge',active.art.classList.contains('soft-edge'))
  }
  get('directions').hidden=offscreen.length===0 || !!selected || !!active || s<=fit(size,city).scale*1.66
  // A bounding box cannot prove coverage for transparent shores and roofs.
  // Reproject the base on the same frame, even when zoomed into a painting.
  geography.draw(view,size,code,blocksOnMap,streetFocus)
}

function render(view:View) {
  hover.hidden=true
  emphasis()
  camera=view
  const {x,y,scale:s}=view
  const zoom=s/fit(size,city).scale
  layers(view)
  const overview=!board&&!selected&&zoom<=1.66
  const level=active?.id || (overview?'city':'streets')
  Object.assign(map.dataset,{x,y,scale:s,zoom,level})
  atlas.dataset.level=level
  atlas.style.setProperty('--rest',String(1-mix(zoom,1.5,1.68)))
  for(const key of ['brand','places','legend','tip','compass']) hide(get(key),!overview)
  hide(get('position'),overview)
  hide(locator,overview||board)
  hide(measure,overview || !!active)
  hide(get('scale'),!!active)
  hide(detail,!active)
  gallery.project(active)
  const area=active?regionFor(active.id):selected
  hide(get('wc-shortcut'),level!=='streets')
  showCoverage(area,!!active,!overview&&!hasRoute&&!facility)
  get('digest').hidden=!board
  if(active) {
    const near=s>destination(active).scale*1.35
    const name=near?t('Full scene','Ganzes Bild','풍경 전체'):t('Zoom in','Details','가까이 보기')
    if (detail.dataset.name!==name) {
      detail.dataset.name=name
      detail.textContent=name
    }
  }
  if(!overview){
    const title=area?fullTitle(area):geography.localityAt(view)?.name||t('Brandenburg','Brandenburg','브란덴부르크')
    const subtitle=streetFocus?streetFocus.name+t(' / Street overview',' / Straßenübersicht',' / 도로 대표 지점'):
      area?.code.length===4?(language==='ko'?area.name+' / ':t('Neighbourhood in ','',''))+districtName(area.code):
      area?(language==='ko'?area.name:memberCount(members(area.code).length)):
      geography.localityAt(view)?t('Map of Berlin','Karte von Berlin','베를린 지도'):t('Outside Berlin','Außerhalb Berlins','베를린 밖 / 정보 제공 범위 외')
    get('scene-name').lang=area?language:'de'
    get('subtitle').lang=language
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

type Saved={v:6,board:boolean,view:View,fit:boolean,shortcut:boolean,returnTo?:string,area?:string,page:number,road?:string,wc?:number}
function save() {
  clearTimeout(syncTimer)
  syncTimer=0
  const home=map.dataset.level==='city' && camera.scale<=fit(size,city).scale*1.00001
  const state:Saved={v:6,board,view:camera,fit:home,shortcut,returnTo,area:selected?.code,page,road:streetFocus&&streetKey(streetFocus),wc:facility?.id}
  // A #map fragment would steal focus from the restored shortcut in Chrome.
  const path=location.href.split('#')[0]
  history.replaceState(state,'',facility?path+'#wc-'+facility.id:active?path+'#district-'+regionFor(active.id).code:streetFocus?path+'#street-'+streetKey(streetFocus):selected?path+'#area-'+selected.code:path)
  document.title=`Berlin Now | ${(active?regionFor(active.id).name:streetFocus?.name??selected?.name) ?? t('Explore Berlin','Berlin entdecken','베를린 둘러보기')}`
}
function interrupt() {
  zoomTarget=undefined
  cancelAnimationFrame(frame)
  frame=0
  if (syncTimer) {clearTimeout(syncTimer); syncTimer=0}
}
function go(to:View,animated=true,finish?:()=>void) {
  interrupt()
  const from=camera
  const end=()=>{frame=0; render(to); save(); finish?.()}
  if (!animated || reduced.matches) return end()
  const start=performance.now()
  function tick(now:number) {
    const t=(now-start)/650
    if(t>=1) return end()
    render(constrain(flight(from,to,size,t),size,city,!!selected))
    frame=requestAnimationFrame(tick)
  }
  frame=requestAnimationFrame(tick)
}
function clearSelection() {
  selected=undefined
  facility=undefined
  streetFocus=undefined
  hasRoute=false
  gallery.exit()
  layout(false)
  news.clear()
}
function startShortcut(key:string,initial:View) {
  shortcut=true
  history.pushState({v:6,board,view:initial,shortcut,page,area:selected?.code},'','#'+key)
  focusMap()
  go(initial,!board)
}
function openPlace(p:Place,kind:'card'|'pin') {
  interrupt()
  returnTo=kind+'-'+p.id
  save()
  clearSelection()
  selected=regionFor(p.id)
  changePage(Math.floor(places.indexOf(p)/4))
  layout(true)
  startShortcut('district-'+selected.code,destination(p))
}
function openArea(area:Area,report?:Notice,road?:Street,wc?:Facility){
  interrupt()
  returnTo=report?'reports':'lookup'
  save()
  if(!report)news.clear()
  gallery.exit()
  layout(false)
  selected=area
  streetFocus=road
  facility=wc
  if(wc)describeFacility(wc)
  hasRoute=!!report?.point
  if(wc)startShortcut('wc-'+wc.id,centerWC(wc))
  else if(road)startShortcut('street-'+streetKey(road),{x:road.x,y:road.y,scale:18})
  else startShortcut('area-'+area.code,areaView(area,report))
}
function showReport(row:Notice) {
  const area=row.area&&byCode.get(row.area)
  if(area)openArea(area,row)
}
function reset(animated:boolean) {
  shortcut=false
  returnTo=undefined
  clearSelection()
  go(fit(size,city),animated)
}
function restore() {
  interrupt()
  const state=history.state as Saved|null
  const target=entries.find(e=>'#'+e.p.id===location.hash||'#district-'+e.area.code===location.hash)
  const stored=state?.v===6 && state.view && [state.view.scale,state.view.x,state.view.y].every(Number.isFinite)
  clearSelection()
  const key=stored?state?.road:location.hash.startsWith('#street-')?location.hash.slice(8):''
  streetFocus=key?streets.find(r=>streetKey(r)===key):undefined
  const wcId=stored?state?.wc:Number(location.hash.match(/^#wc-(\d+)$/)?.[1])
  facility=toilets.find(p=>p.id===wcId)
  if(facility)describeFacility(facility)
  selected=byCode.get(facility?.code??streetFocus?.code??(stored?state?.area??'':location.hash.replace(/^#area-/,'')))
  if(target&&!stored)selected=target.area
  layout(stored?state!.board:!!target)
  changePage(stored?state!.page:target?Math.floor(entries.indexOf(target)/4):0)
  shortcut=!!(stored && state?.shortcut)
  returnTo=stored ? state?.returnTo : undefined
  const next=stored && state ? (state.fit?fit(size,city):constrain(state.view,size,city,!!selected))
    : facility?centerWC(facility):target ? destination(target.p) : streetFocus?{x:streetFocus.x,y:streetFocus.y,scale:18}:selected ? areaView(selected) : fit(size,city)
  render(next)
  if (returnTo && !shortcut) {
    const entry=entries.find(e=>returnTo?.endsWith('-'+e.p.id))
    const control=['lookup','reports'].includes(returnTo)?get(returnTo):returnTo.startsWith('pin-')?entry?.pin:entry?.card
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
    clearSelection()
    returnTo=place?'card-'+place.id:undefined
    go(fit(size,city),true,()=>place && entries.find(e=>e.p===place)?.card.focus({preventScroll:true}))
  }
}
// A district opens an inset of the continuous world. Once a gesture
// leaves its painting, expand the geographic map around the same point.
function manualView(next:View,origin?:Point) {
  if(board&&active){
    const p=active, [x,y]=city.anchors[p.id]
    const u=p.origin[0]+(next.x-x)/p.width, v=p.origin[1]+(next.y-y)/p.height
    const limit=Math.min(22,destination(p).scale*.8)
    if(u<=0||v<=0||u>=1||v>=1||next.scale<limit){
      const rect=map.getBoundingClientRect()
      gallery.exit()
      layout(false)
      if(origin){
        next={x:next.x+(size.width/2-rect.left-rect.width/2)/next.scale,
              y:next.y+(size.height/2-rect.top-rect.height/2)/next.scale,scale:next.scale}
      }
    }
  }
  const home=fit(size,city).scale
  if(selected&&next.scale<camera.scale&&next.scale<=home*1.66)clearSelection()
  return constrain(next,size,city,!!selected)
}
function navigate(dx:number,dy:number,ratio=1,origin?:Point) {
  interrupt()
  const next=manualView(move(camera,size,city,dx,dy,ratio,origin,!!selected),origin)
  render(next)
  // Ordinary zoom and pan replace state. Only explicit shortcuts push history.
  syncTimer=window.setTimeout(save,140)
}
gestures(map,{interrupt(){
  if(frame) {
    interrupt()
    save()
  }
},move:navigate,tap(pt){
  if(active) return
  const loc=geography.localityAt(unproject(camera,size,pt.x,pt.y))
  const area=loc&&byCode.get(loc.code)
  if(area){
    if(map.dataset.level==='city')openPlace(placeFor(area.code),'pin')
    else openArea(area)
  }
}})
map.addEventListener('pointerdown',e=>{
  if(active||frame||e.button!==0||!e.isPrimary||e.target instanceof Element&&e.target.closest('.road-label'))return
  const rect=map.getBoundingClientRect()
  const loc=geography.localityAt(unproject(camera,size,e.clientX-rect.left,e.clientY-rect.top))
  if(loc)emphasis(map.dataset.level==='city'?loc.code.slice(0,2):loc.code)
})
map.addEventListener('pointercancel',()=>emphasis())
map.addEventListener('pointermove',e=>{
  hover.hidden=true
  if(e.pointerType!=='mouse'||e.buttons||active||frame)return
  if(e.target instanceof Element&&e.target.closest('.road-label')){emphasis();return}
  const rect=map.getBoundingClientRect()
  const x=e.clientX-rect.left,y=e.clientY-rect.top
  const loc=geography.localityAt(unproject(camera,size,x,y))
  if(!loc){emphasis();return}
  const area=map.dataset.level==='city'?district(loc.code):byCode.get(loc.code)!
  emphasis(area.code)
  if(map.dataset.level==='city')return
  hover.textContent=areaTitle(area)+news.count(area.code)
  hover.style.left=clamp(x+15,0,size.width-188)+'px'
  hover.style.top=clamp(y+15,0,size.height-50)+'px'
  hover.hidden=false
})
map.addEventListener('pointerleave',()=>{hover.hidden=true;emphasis()})
let cueTimer=0
function zoomCenter(ratio:number) {
  map.classList.add('aim')
  clearTimeout(cueTimer)
  cueTimer=window.setTimeout(()=>map.classList.remove('aim'),620)
  // Repeated presses accumulate against the destination. A drag, pinch or
  // wheel event cancels the tween and takes over the current painted view.
  const to=manualView(move(zoomTarget ?? camera,size,city,0,0,ratio,undefined,!!selected))
  const from=camera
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
onLanguage(()=>{render(camera);save()})
detail.onclick=()=>{
  if (!active) return
  const target=destination(active)
  const [x,y]=active.detail
  go(camera.scale>target.scale*1.35?target:{x,y,scale:Math.min(limit,target.scale*2)})
}
window.addEventListener('keydown',e=>{
  if(e.target instanceof HTMLSelectElement||e.defaultPrevented||e.isComposing||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey || !get('weather-panel').hidden) return
  if(gallery.handle(e))return
  switch(e.key){
    case '/': get('lookup').click(); break
    case ' ':
      if(playback.hidden || e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement) return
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
  const framed=active
  const fitted=selected&&!facility&&!streetFocus&&!hasRoute&&!board&&Math.abs(camera.scale-areaView(selected).scale)<.00001
  measureMap()
  if(selected&&fitted){go(areaView(selected),false);return}
  if(board&&framed){go(destination(framed),false);return}
  go(wasHome?fit(size,city):constrain(camera,size,city,!!selected),false)
}).observe(map)
restore()
if(connected){
  news.enable()
  get('weather-panel').querySelector<HTMLButtonElement>('[data-mode=auto]')!.click()
  get('weather-button').blur()
}else if(options.has('preview')){
  const preview=options.get('preview')
  const choice=Array.from(get('presets').querySelectorAll<HTMLButtonElement>('[data-mode]'))
    .find(el=>el.dataset.mode===preview)
  if(choice){choice.click();focusMap()}
}
