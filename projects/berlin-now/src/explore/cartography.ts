import city from './berlin.json'
import detail from './context.json'
import { clamp, mix, project, type Size, type View } from './camera'

const general = new Set(['Spandau','Grunewald','Wannsee','Buch','Marzahn','Köpenick',
  'Neukölln','Charlottenburg','Zehlendorf','Rudow','Karow'])
const colors = ['#c7cfd1','#cdd4d5','#d4d9d8','#c5ced1']
const boundary = new Path2D(city.outline)
const districts = city.localities.map(({name,path,label},i)=>({
  name,path:new Path2D(path),label,fill:colors[i%4],
}))
const water = new Path2D(detail.water)

// Retain complete polylines. Cull groups using the bounds of all their vertices,
// so long roads are still visible when the camera is near either endpoint.
function groups(lines:string) {
  type Group = {x0:number,x1:number,y0:number,y1:number,path:Path2D}
  const bins = new Map<number,Group>()
  for(const segment of lines.split('M').slice(1)) {
    const coords=segment.split(/[L,]/).map(Number)
    const key=Math.floor(coords[0]/42)+Math.floor(coords[1]/42)*100
    let bin=bins.get(key)
    if (!bin) {
      bin={x0:Infinity,x1:-Infinity,y0:Infinity,y1:-Infinity,path:new Path2D()}
      bins.set(key,bin)
    }
    for(let i=0;i<coords.length;i+=2){
      const x=coords[i],y=coords[i+1]
      bin.x0=Math.min(bin.x0,x)
      bin.x1=Math.max(bin.x1,x)
      bin.y0=Math.min(bin.y0,y)
      bin.y1=Math.max(bin.y1,y)
      if (i===0) bin.path.moveTo(x,y)
      else bin.path.lineTo(x,y)
    }
  }
  return [...bins.values()]
}
const roads=groups(detail.roads), streets=groups(detail.minor)
export const metersPerUnit = detail.metersPerUnit
export function cartography(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!
  const ordered=[...districts].sort((a,b)=>Number(general.has(b.name))-Number(general.has(a.name)) || b.label[2]-a.label[2])
  function draw(view:View,size:Size) {
    const {width:w,height:h}=size, s=view.scale
    const dpr=Math.min(devicePixelRatio||1,2,2600/w,2100/h)
    const width=Math.round(w*dpr),height=Math.round(h*dpr)
    if(canvas.width!==width||canvas.height!==height) {
      canvas.width=width
      canvas.height=height
    }
    ctx.resetTransform()
    ctx.clearRect(0,0,width,height)
    ctx.save()
    ctx.scale(width/w,height/h)
    ctx.save()
    ctx.translate(w/2-view.x*s,h/2-view.y*s)
    ctx.scale(s,s)
    ctx.lineJoin='round'
    ctx.lineCap='round'
    const cityScale=1-mix(s,1.3,4)
    if (cityScale>0) {
      ctx.save()
      ctx.translate(0,clamp(10*s,4,10)*cityScale/s)
      ctx.fillStyle='#88969f'
      ctx.strokeStyle='#465463'
      ctx.lineWidth=3.4/s
      ctx.fill(boundary,'evenodd')
      ctx.stroke(boundary)
      ctx.restore()
    }
    ctx.fillStyle='#d5dad9'
    ctx.fill(boundary,'evenodd')
    ctx.save()
    ctx.clip(boundary,'evenodd')
    ctx.lineWidth=clamp(s*1.35,.65,1.6)/s
    ctx.strokeStyle='#f8faf2'
    for(const district of districts) {
      ctx.fillStyle=district.fill
      ctx.fill(district.path,'evenodd')
      ctx.globalAlpha=.28+.64*cityScale
      ctx.stroke(district.path)
      ctx.globalAlpha=1
    }
    const waterDetail=mix(s,1.3,5)
    ctx.fillStyle=`rgb(${130-57*waterDetail} ${189-13*waterDetail} ${203-17*waterDetail})`
    ctx.fill(water,'evenodd')
    const visible=(bin:typeof roads[number])=>
      bin.x0<=view.x+w/(2*s)+1 && bin.x1>=view.x-w/(2*s)-1 &&
      bin.y0<=view.y+h/(2*s)+1 && bin.y1>=view.y-h/(2*s)-1
    const minor=streets.filter(visible), major=roads.filter(visible)
    const stroke=(list:typeof roads,color:string,px:number,alpha:number)=>{
      if(alpha<=0) return
      ctx.globalAlpha=alpha
      ctx.strokeStyle=color
      ctx.lineWidth=px/s
      for(const row of list) ctx.stroke(row.path)
    }
    const sw=clamp(s*.17,.7,16),mw=clamp(s*.34,.7,33)
    const lineAlpha=mix(s,2.4,6.8)
    stroke(minor,'#a4aeb5',sw+1.5,lineAlpha*.65)
    stroke(major,'#a4aeb5',mw+1.6,mix(s,1.4,4)*.8)
    stroke(minor,'#eff0eb',sw,lineAlpha)
    stroke(major,'#fffdf4',mw,.13+mix(s,1,3)*.84)
    ctx.restore()
    ctx.strokeStyle='#51616e'
    ctx.lineWidth=clamp(s*2,1.3,2.6)/s
    ctx.stroke(boundary)
    ctx.restore()

    // Labels and marker clearances stay in CSS pixels at every resolution.
    const taken=Object.values(city.anchors).map(([x,y])=>({
      ...project(view,size,x,y),half:Math.max(75,10*s),up:Math.max(145,6*s),down:Math.max(15,6*s),
    }))
    ctx.font='500 12px -apple-system, system-ui, sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.lineJoin='round'
    ctx.lineWidth=3
    ctx.fillStyle='#475664'
    ctx.strokeStyle='rgba(228,232,230,.84)'
    for(const {name,label:[px,py,r]} of ordered) {
      const p=project(view,size,px,py)
      if(p.x < -70 || p.y < -10 || p.x>w+70 || p.y>h+10 || (name==='Tegel'||name==='Charlottenburg'||name==='Tempelhof')) continue
      const half=ctx.measureText(name).width/2+5
      if (!(general.has(name)&&s>=.60) && (s<1.17 || r*s<half*.86)) continue
      if (taken.some(a=>Math.abs(p.x-a.x)<a.half+half+8 && p.y>a.y-a.up-10 && p.y<a.y+a.down+10)) continue
      taken.push({...p,half,up:12,down:12})
      ctx.strokeText(name,p.x,p.y)
      ctx.fillText(name,p.x,p.y)
    }
    ctx.restore()
  }

  return {draw, districtAt({x,y}:View) {
    return districts.find(d=>ctx.isPointInPath(d.path,x,y,'evenodd'))?.name
  }}
}
