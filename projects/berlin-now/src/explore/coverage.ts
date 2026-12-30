import city from './berlin.json' with { type: 'json' }
import { language, onLanguage, t } from './locale'
import { areaTitle, byCode, district, localName, memberCount, members, optionLabel, type Area } from './areas.ts'
import { districtBase } from './cartography'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const xmlns='http://www.w3.org/2000/svg'

// The same rings drive the geographic canvas, the district inset and the
// small Berlin locator. Preserve disconnected islands and interior holes.
function diagram(bounds:number[],areas:Area[],focus?:Area) {
  const svg=document.createElementNS(xmlns,'svg')
  const [x,y,right,bottom]=bounds
  const gap=(right-x+bottom-y)*.024
  svg.setAttribute('viewBox',[x-gap,y-gap,right-x+2*gap,bottom-y+2*gap].join(' '))
  svg.setAttribute('aria-hidden','true')
  for(const area of focus?[...areas.filter(a=>a.code!==focus.code),focus]:areas) {
    const path=document.createElementNS(xmlns,'path')
    path.setAttribute('d',area.path)
    path.setAttribute('fill-rule','evenodd')
    path.setAttribute('vector-effect','non-scaling-stroke')
    path.dataset.area=area.code
    if(area===focus) {
      path.classList.add('extent')
      path.dataset.locality=String(area.code.length===4)
    }
    svg.append(path)
  }
  return svg
}

// Keep small districts legible. Only print a name if there is breathing
// room inside the locality. The adjacent selector always lists every member.
function labelDiagram(svg:SVGSVGElement,all:Area[]){
  const box=svg.viewBox.baseVal
  const scale=Math.min(svg.clientWidth/box.width,svg.clientHeight/box.height)
  svg.querySelector('g')?.remove()
  if(!scale)return
  const labels=document.createElementNS(xmlns,'g')
  const font=svg.clientWidth<220?10:12
  const used:{x:number,y:number,w:number}[]=[]
  // Give the two halves a fair chance when a district has a large eastern
  // lake or park and many smaller western localities.
  const sorted=[...all].sort((a,b)=>b.label[2]-a.label[2])
  const middle=box.x+box.width/2
  const side=(a:Area)=>Number(a.label[0]>=middle)
  const represented=new Set<number>()
  for(const a of sorted) {
    const [x,y,r]=a.label
    const name=localName(a.code)
    const w=name.length*font*(language==='ko'?.5:.31)+2
    const minRadius=represented.has(side(a))?.38:.255
    if(used.length>=(svg.clientWidth<220?4:8)||r*scale<Math.max(font*.55,w*minRadius)||
       (x-box.x)*scale<w||(box.x+box.width-x)*scale<w||used.some(rect=>
       Math.abs(x-rect.x)*scale<rect.w+w+6&&Math.abs(y-rect.y)*scale<font+6))continue
    represented.add(side(a))
    used.push({x,y,w})
    const t=document.createElementNS(xmlns,'text')
    t.textContent=name
    t.setAttribute('x',String(x))
    t.setAttribute('y',String(y))
    t.setAttribute('font-size',String(font/scale))
    t.setAttribute('stroke-width',String(3/scale))
    labels.append(t)
  }
  svg.append(labels)
}

export function coverage(showMap:(area:Area)=>void,showScene:(area:Area)=>void) {
  const panel=get('coverage'),outline=get('outline')
  const nearby=get<HTMLButtonElement>('near')
  const list=get<HTMLSelectElement>('members')
  const locator=get<HTMLButtonElement>('locator')
  const named=get('scope-name'),count=get('scope-count')
  let previous='',showingScene=false
  onLanguage(()=>{previous=''})
  const base=document.createElement('canvas')
  function refreshInset(){
    const svg=outline.querySelector('svg')
    if(!svg||!previous||!showingScene)return
    districtBase(base,svg.viewBox.baseVal,district(previous))
    labelDiagram(svg,members(previous))
  }
  const observer=new ResizeObserver(refreshInset)
  observer.observe(outline)
  locator.append(diagram([0,0,city.width,city.height],city.districts))
  return (area:Area|undefined,scene:boolean,show:boolean)=>{
    panel.hidden=!area||!show
    const code=area?.code??''
    if(previous===code&&scene===showingScene)return
    previous=code
    showingScene=scene
    for(const shape of locator.querySelectorAll('path'))shape.classList.toggle('selected',shape.dataset.area===code.slice(0,2))
    if(!area)return
    const parent=district(code), all=members(code)
    const whole=code===parent.code
    const svg=diagram(parent.bounds,all,area)
    outline.replaceChildren(svg)
    const title=whole?t('District','Bezirk','구 전체'):t('Neighbourhood','Ortsteil','선택한 동네')
    const note=whole?memberCount(all.length):localName(area.code)
    named.textContent=title
    count.textContent=note
    if(scene){
      outline.prepend(base)
      refreshInset()
      for(const path of svg.querySelectorAll<SVGPathElement>('path:not(.extent)')){
        const member=byCode.get(path.dataset.area!)!
        path.onpointermove=event=>{
          if(event.pointerType!=='mouse'||event.buttons)return
          named.textContent=areaTitle(member)
          count.textContent=language==='ko'?member.name:t('View map','Zur Karte','')
        }
        path.onpointerleave=()=>{named.textContent=title;count.textContent=note}
        path.onclick=()=>showMap(member)
      }
    }
    nearby.textContent=scene?t('Open district map','Bezirkskarte öffnen','구 지도 크게 보기'):t('View '+parent.name,'Zum Bezirk '+parent.name,areaTitle(parent)+' 전체 보기')
    nearby.onclick=()=>scene?showMap(parent):showScene(parent)
    list.replaceChildren(new Option(scene?t('Neighbourhood','Ortsteil wählen','동네 선택'):t('Entire district','Ganzer Bezirk',localName(parent.code)+' 구 전체'),parent.code))
    for(const a of all)list.add(new Option(optionLabel(a),a.code))
    list.value=code
    list.onchange=()=>{
      const next=byCode.get(list.value)
      if(next)showMap(next)
    }
  }
}
