import { drawStreets, type Street } from './streets'
import { trafficLayer } from './commute'
import { localName } from './areas'
import { language } from './locale'
import city from './berlin.json' with { type: 'json' }
import detail from './context.json'
import outside from './surroundings.json'
import { fit } from './camera'
import { clamp, mix, project, type Size, type View, type Point } from './camera'

const general = new Set(['Spandau','Grunewald','Wannsee','Buch','Marzahn','Köpenick',
  'Neukölln','Charlottenburg','Zehlendorf','Rudow','Karow'])
const colors = ['#eadfc5','#e7d6ba','#f2e7cb','#ede4c9']
const boundary = new Path2D(city.outline)
const districts = city.localities.map(({name,path,label,code,bounds},i)=>({
  name,code,bounds,path:new Path2D(path),label,fill:colors[i%4],
}))
const water = new Path2D(detail.water)
const regions=city.districts.map(({code,path})=>({code,path:new Path2D(path)}))
const outskirts=outside.map(({path,...area})=>({...area,path:new Path2D(path)}))
const quietLand=new Path2D(outside.map(item=>item.path).join(''))
const colorsByRegion=['#ffc999','#edb693','#b4cde8','#ecc1ab','#acdbd4','#9dd6cc',
  '#f7d27c','#e6b099','#a6cde3','#d8c39b','#c9badd','#bcd0ab']
const landCover=[
  {path:new Path2D(detail.meadows),color:'#c6d990'},
  {path:new Path2D(detail.parks),color:'#9bce83'},
  {path:new Path2D(detail.forest),color:'#69ac77'},
]
const hit=document.createElement('canvas').getContext('2d')!
function localityAt({x,y}:Point) {
  return districts.find(d=>x>=d.bounds[0]&&x<=d.bounds[2]&&y>=d.bounds[1]&&y<=d.bounds[3]&&
    hit.isPointInPath(d.path,x,y,'evenodd'))
}

// Retain complete polylines. Cull groups using the bounds of all their vertices,
// so long roads are still visible when the camera is near either endpoint.
const cars=trafficLayer(document.getElementById('commute') as HTMLCanvasElement)
function groups(lines:string, index=false) {
  let seed=0
  type Group = {x0:number,x1:number,y0:number,y1:number,path:Path2D}
  const bins = new Map<number,Group>()
  for(const segment of lines.split('M').slice(1)) {
    const coords=segment.split(/[L,]/).map(Number)
    if(index) cars.index(coords,++seed)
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
const roads=groups(detail.roads,true), streets=groups(detail.minor)
// Match the SVG's xMidYMid meet rule. All the source paths are in the
// same units, including the district border that clips this small inset.
export function districtBase(canvas:HTMLCanvasElement,box:DOMRect,area:{code:string,bounds:number[]}) {
  const shape=regions.find(r=>r.code===area.code)!
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dpr=Math.min(devicePixelRatio||1,2)
  canvas.width=Math.round(w*dpr)
  canvas.height=Math.round(h*dpr)
  const ctx=canvas.getContext('2d')!
  const scale=Math.min(w/box.width,h/box.height)
  ctx.scale(canvas.width/w,canvas.height/h)
  ctx.translate(w/2-(box.x+box.width/2)*scale,h/2-(box.y+box.height/2)*scale)
  ctx.scale(scale,scale)
  ctx.clip(shape.path,'evenodd')
  ctx.fillStyle='#efe4bf'
  ctx.fill(shape.path,'evenodd')
  const palette=['#d7dc9f','#adce8d','#82b88c']
  for(const [i,layer] of landCover.entries()){
    ctx.fillStyle=palette[i]
    ctx.fill(layer.path,'evenodd')
  }
  ctx.fillStyle='#64bace'
  ctx.fill(water,'evenodd')
  if(w<170)return
  const [x0,y0,x1,y1]=area.bounds
  ctx.lineWidth=.85/scale
  ctx.strokeStyle='#fffff699'
  for(const bin of roads)if(bin.x0<=x1&&bin.x1>=x0&&bin.y0<=y1&&bin.y1>=y0)ctx.stroke(bin.path)
}

export const metersPerUnit = detail.metersPerUnit
export function cartography(canvas: HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!
  const ordered=[...districts].sort((a,b)=>Number(general.has(b.name))-Number(general.has(a.name)) || b.label[2]-a.label[2])
  const highlight=document.getElementById('highlight') as HTMLCanvasElement
  const shade=highlight.getContext('2d')!
  let last=''
  function light(view:View,size:Size,code=''){
    const area=code&&(code.length===2?regions:districts).find(d=>d.code===code)
    highlight.hidden=!area
    if(!area){last='';return}
    if(area.code===last)return
    last=area.code
    highlight.width=canvas.width
    highlight.height=canvas.height
    const s=view.scale
    shade.scale(canvas.width/size.width,canvas.height/size.height)
    shade.translate(size.width/2-view.x*s,size.height/2-view.y*s)
    shade.scale(s,s)
    shade.lineWidth=7/s
    shade.strokeStyle='#fff9da'
    shade.fillStyle='#ffc32a8a'
    shade.fill(area.path,'evenodd')
    shade.stroke(area.path)
    shade.lineWidth=3.6/s
    shade.strokeStyle='#15394b'
    shade.stroke(area.path)
  }
  function draw(view:View,size:Size,selection?:string,blocks:Point[]=[],street?:Street) {
    light(view,size)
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
    const overview=!selection&&s<=fit(size,city).scale*1.66
    const cityScale=1-mix(s,1.3,4)
    if(s<9||!localityAt(view)||view.x-w/2/s<90||view.x+w/2/s>900||view.y-h/2/s<120||view.y+h/2/s>680){
      ctx.fillStyle='#e2e4e3'
      ctx.fillRect(view.x-w/2/s,view.y-h/2/s,w/s,h/s)
      for(let i=0;i<outskirts.length;i++){
        ctx.fillStyle=['#e3e5e4','#dadddc','#e8e9e7','#dfe1e0'][i%4]
        ctx.fill(outskirts[i].path,'evenodd')
      }
      ctx.strokeStyle='#f7f8f6'
      ctx.lineWidth=1.6/s
      ctx.stroke(quietLand)
    }
    if (cityScale>0) {
      ctx.save()
      ctx.translate(0,clamp(10*s,4,10)*cityScale/s)
      ctx.fillStyle='#72917d'
      ctx.strokeStyle='#465463'
      ctx.lineWidth=3.4/s
      ctx.fill(boundary,'evenodd')
      ctx.stroke(boundary)
      ctx.restore()
    }
    ctx.fillStyle='#ecdfc8'
    ctx.fill(boundary,'evenodd')
    ctx.save()
    ctx.clip(boundary,'evenodd')
    ctx.lineWidth=clamp(s*1.42,.75,1.8)/s
    ctx.strokeStyle='#f8faf2'
    for(const district of districts) {
      ctx.fillStyle=district.fill
      ctx.fill(district.path,'evenodd')
      ctx.globalAlpha=.28+.64*cityScale
      ctx.stroke(district.path)
      ctx.globalAlpha=1
    }
    for(const shape of landCover) {
      ctx.fillStyle=shape.color
      ctx.fill(shape.path,'evenodd')
    }
    const waterDetail=mix(s,1.3,5)
    ctx.fillStyle=`rgb(${83-30*waterDetail} ${184-11*waterDetail} ${211-18*waterDetail})`
    ctx.fill(water,'evenodd')
    const visible=(bin:typeof roads[number])=>
      bin.x0<=view.x+w/(2*s)+1 && bin.x1>=view.x-w/(2*s)-1 &&
      bin.y0<=view.y+h/(2*s)+1 && bin.y1>=view.y-h/(2*s)-1
    const minor=s>2?streets.filter(visible):[], major=roads.filter(visible)
    const stroke=(list:typeof roads,color:string,px:number,alpha:number)=>{
      if(alpha<=0) return
      ctx.globalAlpha=alpha
      ctx.strokeStyle=color
      ctx.lineWidth=px/s
      for(const row of list) ctx.stroke(row.path)
    }
    const sw=clamp(s*.17,.7,16),mw=clamp(s*.34,.7,33)
    const lineAlpha=mix(s,2,4.6)
    stroke(minor,'#af9f8c',sw+1.5,lineAlpha*.65)
    stroke(major,'#b19b7c',mw+1.6,mix(s,1.4,4)*.8)
    stroke(minor,'#fffae9',sw,lineAlpha)
    stroke(major,'#fffdf4',mw,.5+mix(s,1,3)*.48)
    ctx.globalAlpha=1
    if(overview) {
      for(const [i,d] of regions.entries()){
        ctx.fillStyle=colorsByRegion[i]+'65'
        ctx.fill(d.path,'evenodd')
        ctx.lineWidth=4.5/s
        ctx.strokeStyle='#fff9e6'
        ctx.stroke(d.path)
      }
    }
    ctx.strokeStyle=overview?'#344d54':'#615e50ad'
    ctx.lineWidth=(overview?1.55:1.15)/s
    if(!overview)ctx.setLineDash([4/s,4/s])
    for(const d of regions)ctx.stroke(d.path)
    ctx.setLineDash([])
    const selected=selection&&(selection.length===2?regions:districts).find(d=>d.code===selection)
    if(selected){
      if(selected.code.length===4) {
        const parent=regions.find(d=>selected.code.startsWith(d.code))!
        ctx.fillStyle='#ffe09526'
        ctx.fill(parent.path,'evenodd')
        ctx.lineWidth=2.1/s
        ctx.strokeStyle='#46575d'
        ctx.stroke(parent.path)
      }
      ctx.fillStyle='#ffc8372a'
      ctx.fill(selected.path,'evenodd')
      ctx.lineWidth=5/s
      ctx.strokeStyle='#fff9dc'
      ctx.stroke(selected.path)
      ctx.lineWidth=2.8/s
      ctx.strokeStyle='#164c53'
      ctx.stroke(selected.path)
    }
    ctx.restore()
    ctx.strokeStyle='#314754'
    ctx.lineWidth=clamp(s*2,1.3,2.6)/s
    ctx.stroke(boundary)
    ctx.restore()

    // Grey neighbours provide orientation only. Names sit on their own
    // municipality, with no hit targets and no address or feed integration.
    ctx.save()
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    const small=w<761
    const names:{x:number,y:number,half:number}[]=[]
    for(const {name,ko,label,path,overview:majorTown,bounds} of outskirts){
      if(!label||!name||!ko||!bounds||(overview&&!majorTown))continue
      const isPotsdam=name==='Potsdam'
      if(overview&&small&&!isPotsdam&&name!=='Schönefeld')continue
      const large=overview&&isPotsdam
      const font=small?large?14:12:large?20:16
      const showGerman=language==='ko'&&(!small||large)
      const primary=language==='ko'?ko:name
      ctx.font='650 '+font+'px system-ui, sans-serif'
      const half=ctx.measureText(primary).width/2
      const [x,y]=label
      const candidates=isPotsdam&&overview?[[24,743],[51,764],[62,799],[80,812],[-33,689],[x,y]]:[[x,y]]
      // When the centre is outside the viewport, try positions in the visible
      // part of this municipality. Reject text that crosses the Berlin border.
      if(!overview){
        const x0=Math.max(bounds[0],view.x-w/2/s)
        const y0=Math.max(bounds[1],view.y-h/2/s)
        const x1=Math.min(bounds[2],view.x+w/2/s)
        const y1=Math.min(bounds[3],view.y+h/2/s)
        if((x1-x0)*s<2*half+8||(y1-y0)*s<font*2)continue
        for(const v of [.5,.32,.68,.2,.8]){
          for(const u of [.5,.34,.66,.23,.77])candidates.push([x0+(x1-x0)*u,y0+(y1-y0)*v])
        }
      }
      for(const [u,v] of candidates) {
        const pos=project(view,size,u,v)
        if(pos.x<half+5||pos.x>w-half-5||pos.y<25||pos.y>h-35)continue
        if(overview&&small&&pos.y>h-Math.min(196,Math.max(112,h*.2))-(h<680?105:165))continue
        if(overview&&!small&&pos.x-half<Math.max(229,w*.21))continue
        if(overview&&pos.x>w-202&&pos.y<111)continue
        if(!overview&&(pos.y<104||pos.y>h-87||
           (pos.x<w*.53&&pos.y<(small?210:315))||(small&&pos.y>h-143)))continue
        if(names.some(n=>Math.abs(pos.y-n.y)<font*3&&Math.abs(pos.x-n.x)<n.half+half+16))continue
        if(!hit.isPointInPath(path,u,v,'evenodd')||localityAt({x:u,y:v}))continue
        const reach=(half+3)/s
        if([u-reach,u,u+reach].some(x=>localityAt({x,y:v})||localityAt({x,y:v+(showGerman?font+4:0)/s})))continue
        if(!overview&&(!hit.isPointInPath(path,u-reach,v)||!hit.isPointInPath(path,u+reach,v)))continue
        names.push({...pos,half})
        ctx.strokeStyle='#e5e7e6'
        ctx.lineWidth=4
        ctx.strokeText(primary,pos.x,pos.y)
        ctx.fillStyle='#707879'
        ctx.fillText(primary,pos.x,pos.y)
        if(showGerman){
          ctx.font='550 '+(small?10:12)+'px system-ui, sans-serif'
          ctx.strokeText(name,pos.x,pos.y+font+2)
          ctx.fillText(name,pos.x,pos.y+font+2)
        }
        break
      }
    }
    ctx.restore()
    if(overview){ctx.restore();return}

    // Labels and marker clearances stay in CSS pixels at every resolution.
    const taken=blocks.map(p=>({...p,half:Math.max(52,9*s),up:Math.max(85,6*s),down:Math.max(12,6*s)}))
    ctx.font='600 12px -apple-system, system-ui, sans-serif'
    ctx.textAlign='center'
    ctx.textBaseline='middle'
    ctx.lineJoin='round'
    ctx.lineWidth=3
    ctx.fillStyle='#334a48'
    ctx.strokeStyle='rgba(255,251,232,.88)'
    for(const {name,code,label:[px,py,r]} of ordered) {
      const p=project(view,size,px,py)
      const label=localName(code)
      const half=ctx.measureText(label).width/2+5
      if(p.x<half||p.y<9||p.x>w-half||p.y>h-9)continue
      if (!(general.has(name)&&s>=.60) && (s<1.17 || r*s<half*.86)) continue
      if (taken.some(a=>Math.abs(p.x-a.x)<a.half+half+8 && p.y>a.y-a.up-10 && p.y<a.y+a.down+10)) continue
      taken.push({...p,half,up:12,down:12})
      ctx.strokeText(label,p.x,p.y)
      ctx.fillText(label,p.x,p.y)
    }
    drawStreets(ctx,view,size,taken,street)
    ctx.restore()
  }

  return {draw,localityAt,cars,light}
}
