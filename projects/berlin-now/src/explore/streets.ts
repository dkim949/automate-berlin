import detail from './context.json'
import { normalized } from './areas.ts'
import { project, type View, type Size } from './camera'

export interface Street {
  name:string
  code:string
  x:number
  y:number
  angle:number
  major:boolean
}

const bins=new Map<number,Street[]>()
export const streets:Street[]=detail.names.map(entry=>{
  const [name,code,x,y,angle,major]=entry.split('|')
  const road={name,code,x:+x,y:+y,angle:+angle*Math.PI/180,major:major==='1'}
  const key=Math.floor(+y/32)*64+Math.floor(+x/32)
  if(!bins.has(key))bins.set(key,[])
  bins.get(key)!.push(road)
  return road
})
// Store only the official street label and a point for the locality. There
// are no address numbers, resident records or geolocation lookups.
const terms=streets.map(s=>normalized(s.name))
export const streetKey=(street:Street)=>street.code+'-'+encodeURIComponent(street.name)
export function searchStreets(term:string):Street[] {
  const q=normalized(term)
  if(q.length<3||/^\d+$/.test(q))return []
  const exact:Street[]=[],start:Street[]=[],other:Street[]=[]
  terms.forEach((value,i)=>{
    const at=value.indexOf(q)
    if(at<0)return
    if(q===value)exact.push(streets[i])
    else if(!at)start.push(streets[i])
    else other.push(streets[i])
  })
  return exact.concat(start,other)
}

type Space={x:number,y:number,half:number,up:number,down:number}
export function drawStreets(g:CanvasRenderingContext2D,view:View,size:Size,occupied:Space[],highlight?:Street){
  if(view.scale<3.6)return
  const w=size.width,h=size.height
  const halfW=w/2/view.scale,halfH=h/2/view.scale
  g.save()
  g.font='550 11px system-ui, sans-serif'
  g.lineWidth=3.5
  g.strokeStyle='#fffaed'
  g.fillStyle='#534d49'
  const used=new Set<string>()
  if(highlight){
    const p=project(view,size,highlight.x,highlight.y)
    used.add(highlight.name)
    occupied.push({...p,half:90,up:36,down:18})
  }
  for(let y=Math.floor((view.y-halfH)/32);y<=Math.floor((view.y+halfH)/32);y++)
    for(let x=Math.floor((view.x-halfW)/32);x<=Math.floor((view.x+halfW)/32);x++)
      for(const row of bins.get(y*64+x)??[]){
        if(!row.major&&view.scale<8 || used.has(row.name)||row.name.length>31)continue
        const p=project(view,size,row.x,row.y)
        if(p.x<12||p.x>w-12||p.y<16||p.y>h-16)continue
        const angle=row.angle
        const length=g.measureText(row.name).width*.5
        const dx=Math.abs(Math.cos(angle))*length+8,dy=Math.abs(Math.sin(angle))*length+8
        if(p.x<dx||p.x>w-dx||p.y<dy||p.y>h-dy)continue
        if(occupied.some(r=>Math.abs(p.x-r.x)<dx+r.half+15&&p.y>r.y-r.up-dy-12&&p.y<r.y+r.down+dy+12))continue
        g.save()
        g.translate(p.x,p.y)
        g.rotate(angle)
        g.strokeText(row.name,0,0)
        g.fillText(row.name,0,0)
        g.restore()
        occupied.push({...p,half:dx,up:dy,down:dy})
        used.add(row.name)
      }
  if(highlight){
    const p=project(view,size,highlight.x,highlight.y)
    g.lineWidth=2
    g.fillStyle='#ffcc33'
    g.strokeStyle='#142a3b'
    g.beginPath()
    g.arc(p.x,p.y,7,0,2*Math.PI)
    g.fill();g.stroke()
    g.fillStyle='#142a3b'
    g.font='700 14px system-ui, sans-serif'
    g.lineWidth=5
    g.strokeStyle='#fffae5'
    g.strokeText(highlight.name,p.x,p.y-22)
    g.fillText(highlight.name,p.x,p.y-22)
  }
  g.restore()
}
