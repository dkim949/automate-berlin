import { byCode } from './areas'
import { clamp, project, type Point, type Size, type View } from './camera'
import { t } from './locale'
import type { Notice } from './reports'

type Box=Pick<DOMRect,'left'|'right'|'top'|'bottom'>
function rect(x:number,y:number,width:number,height:number){
  return {left:x,top:y,right:x+width,bottom:y+height}
}
function fits(box:Box,occupied:Box[],size:Size,gap:number) {
  return box.left>=3&&box.right<=size.width-3&&box.top>=2&&box.bottom<=size.height-2&&
    occupied.every(b=>box.left>=b.right+gap||box.right<=b.left-gap||box.top>=b.bottom+gap||box.bottom<=b.top-gap)
}

// Always preserve the district name. Try several edges of its label, then
// leave the number on the district card when the map is too crowded.
export function arrangeCounts(pins:{pin:HTMLElement,tally:HTMLElement}[],size:Size) {
  const names=pins.filter(({pin})=>!pin.hidden).map(({pin,tally})=>({
    label:pin.querySelector('span')!.getBoundingClientRect(),
    tally,w:tally.offsetWidth,h:tally.offsetHeight,
  }))
  const bounds:Box[]=names.map(m=>m.label)
  for(const {label:b,tally,w,h} of names){
    if(!w||!h)continue
    const above=b.top-h-1,below=b.bottom+1,middle=b.top+(b.height-h)/2
    const choices=[
      [b.right-w+3,above],[b.left-3,above],[b.right+2,middle],[b.left-w-2,middle],
      [b.right-w+3,below],[b.left-3,below],[b.left+(b.width-w)/2,above],[b.left+(b.width-w)/2,below],
    ]
    const box=choices.map(([x,y])=>rect(x,y,w,h)).find(o=>fits(o,bounds,size,1))
    tally.style.visibility=box?'':'hidden'
    if(!box)continue
    tally.style.left=(box.left-b.left)+'px'
    tally.style.top=(box.top-b.top)+'px'
    bounds.push(box)
  }
}

const obstacles='#position,#weather,#locator,#lookup,#wc-shortcut,#coverage,#controls,#reports,#measure,#playback,#event-card'
const widthOf=(s:Size)=>s.width<=480?131:s.width<=820?153:185
const height=45

// Use samples of published lines only. A representative point from a feed
// and a district centroid are both unsuitable for a road label.
export function lineSamples(road:Notice) {
  const points:Point[]=[]
  for(const line of road.lines??[]){
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i]
      const n=1+Math.min(96,Math.floor(Math.hypot(b.x-a.x,b.y-a.y)/1.5))
      for(let j=0;j<n;j++){
        const f=(j+.5)/n
        points.push({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})
      }
    }
  }
  return points
}

export function roadLabels(container:HTMLElement,open:(n:Notice)=>void,highlight:(n?:Notice)=>void){
  const labels=new Map<Notice,HTMLButtonElement>()
  const samples=new WeakMap<Notice,Point[]>()
  const memberships=new Map<string,Path2D>()
  const tester=document.createElement('canvas').getContext('2d')!
  function clear(){
    container.hidden=true
    container.replaceChildren()
    labels.clear()
  }
  function create(row:Notice){
    const button=document.createElement('button')
    button.className='road-label'
    button.type='button'
    button.dataset.item=row.id
    button.setAttribute('aria-haspopup','dialog')
    button.append(document.createElement('b'),document.createElement('span'))
    button.onclick=()=>open(row)
    button.onfocus=button.onpointerenter=()=>highlight(row)
    button.onblur=button.onpointerleave=()=>highlight()
    labels.set(row,button)
    container.append(button)
    return button
  }
  function draw(view:View,size:Size,code:string,rows:Notice[],now:number,focus:Notice|undefined,g:CanvasRenderingContext2D) {
    const area=byCode.get(code)
    if(!area||!rows.length||view.scale<1.6){clear();return}
    let boundary=memberships.get(code)
    if(!boundary){boundary=new Path2D(area.path);memberships.set(code,boundary)}
    const width=widthOf(size)
    const limit=size.height<510?1:size.width<=600?2:size.width<1000?3:4
    const centre=project(view,size,area.label[0],area.label[1])
    const used:Box[]=[rect(centre.x-62,centre.y-10,124,20)]
    for(const element of document.querySelectorAll<HTMLElement>(obstacles)){
      const r=element.getBoundingClientRect()
      if(r.width&&r.height)used.push(r)
    }
    const visible=new Set<Notice>()
    const rank=(row:Notice)=>Number(!!row.from&&row.from>now)
    const candidates=[...rows].sort((a,b)=>rank(a)-rank(b))
    // Reserve all visible sections before placing even the first label.
    // Nearby restrictions may not have room for separate callouts.
    const anchors=new Map<Notice,Point>()
    for(const row of candidates){
      const points=samples.get(row)??lineSamples(row)
      samples.set(row,points)
      // Account for long lines that cross the area with both ends outside.
      const options:Point[]=[]
      for(const p of points){
        const {x,y}=project(view,size,p.x,p.y)
        if(x<8||y<8||x>size.width-8||y>size.height-8)continue
        if(tester.isPointInPath(boundary,p.x,p.y,'evenodd'))options.push({x,y})
      }
      if(!options.length)continue
      const anchor=options[Math.floor(options.length/2)]
      if(!fits(rect(anchor.x-3,anchor.y-3,6,6),used.slice(1),size,2))continue
      anchors.set(row,anchor)
    }
    const keepClear=[...anchors.values()].map(({x,y})=>rect(x-7,y-7,14,14))
    const offset=16
    for(const [row,{x,y}] of anchors){
      if(visible.size===limit)break
      if(!row.street)continue
      const midX=clamp(x-width/2,6,size.width-width-6)
      const midY=clamp(y-height/2,6,size.height-height-6)
      const box=[
        rect(x+offset,midY,width,height),rect(x-offset-width,midY,width,height),
        rect(midX,y-height-offset,width,height),rect(midX,y+offset,width,height),
      ].find(b=>fits(b,used,size,8)&&fits(b,keepClear,size,2))
      if(!box)continue
      visible.add(row)
      used.push(box)
      const planned=!!rank(row)
      const status=(planned?t('Planned / ','Geplant / ','예정 / '):'')+row.title.split(' / ')[0]
      const street=row.street.replace(/\s+\([^()]+\)$/,'')
      const label=labels.get(row)??create(row)
      label.style.cssText='left:'+Math.round(box.left)+'px;top:'+Math.round(box.top)+'px;width:'+width+'px;height:'+height+'px'
      label.dataset.planned=String(planned)
      label.dataset.emphasis=focus===row?'active':focus?'dim':'normal'
      label.title=status+' / '+row.street
      const name=label.firstElementChild!,kind=label.lastElementChild!
      if(name.textContent!==street)name.textContent=street
      if(kind.textContent!==status)kind.textContent=status
      // Thin callout visually links the label with a section. Keep this line
      // distinct from the thicker, exact road geometry beneath it.
      g.beginPath()
      g.moveTo(x,y)
      g.lineTo(clamp(x,box.left,box.right),clamp(y,box.top,box.bottom))
      g.strokeStyle='#263746'
      g.lineWidth=1.5
      g.stroke()
    }
    for(const [row,node] of labels)if(!visible.has(row)){node.remove();labels.delete(row)}
    container.hidden=!visible.size
  }
  return {draw,clear}
}
