import type { SiteId } from './scenes'
import { terrain, type Pool, type Terrain } from './terrain'
import { clamp } from './camera'

type Pen=CanvasRenderingContext2D
const tau=Math.PI*2
const {round,sin,cos,min}=Math

function layer(art:HTMLCanvasElement,divisor=1) {
  const tile=document.createElement('canvas')
  tile.width=Math.ceil(art.width/divisor)
  tile.height=Math.ceil(art.height/divisor)
  return tile.getContext('2d')!
}

type Pack={early:HTMLCanvasElement,late:HTMLCanvasElement}
const packs=new Map<HTMLCanvasElement,Pack>()
function snowpack(art:HTMLCanvasElement,site:Terrain) {
  const cached=packs.get(art)
  if(cached)return cached
  const g=layer(art,2)
  const {width:w,height:h}=g.canvas
  g.scale(w/art.width,h/art.height)
  // Combine a hand-painted exposure mask and the underlying lightness.
  // Leave the original shingles, roof ribs and paving visible under snow.
  if(site.lawn) {
    g.fillStyle='#ffff00'
    g.fill(new Path2D(site.lawn))
  }
  g.fillStyle='#ff0000'
  g.fill(new Path2D(site.roofs),'evenodd')
  g.fillStyle='#00ff00'
  g.fill(new Path2D(site.paving))
  if(site.water){
    g.fillStyle='#0000ff'
    g.fill(new Path2D(site.water))
  }
  g.lineJoin='round'
  g.strokeStyle='#ff0000'
  g.lineWidth=7
  for(const [x,y,...rest] of site.ledges){
    g.beginPath()
    g.moveTo(x,y)
    for(let i=0;i<rest.length;i+=2)g.lineTo(rest[i],rest[i+1])
    g.stroke()
  }
  const cover=g.getImageData(0,0,w,h), dest=cover.data
  g.resetTransform()
  g.clearRect(0,0,w,h)
  g.drawImage(art,0,0,w,h)
  const first=g.createImageData(w,h)
  const src=g.getImageData(0,0,w,h).data
  // Light catches the upper edge of a cluster of leaves. Let gaps in the
  // canopy show through instead of whitening every green pixel equally.
  const light=(k:number)=>(src[k]+2*src[k+1]+src[k+2])*.25
  let seed=127
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const offset=4*(y*w+x)
      const red=src[offset],green=src[offset+1],blue=src[offset+2]
      const brightness=light(offset)
      const lawn=dest[offset]>120&&dest[offset+1]>120
      const roof=!lawn&&dest[offset]>120,paved=!lawn&&dest[offset+1]>120,water=dest[offset+2]>120
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      const grain=seed/4294967296
      const foliage=green>red*1.04&&green>blue*1.1||red>164&&blue>135&&green<red*.78||
        green>125&&blue<green*.52&&red>147||green>65&&green>red*.93&&green>blue*1.35
      const petal=lawn&&red>100&&green<red*.68&&blue<red*.84
      const below=light(offset+4*w*min(3,h-1-y))
      const frost=clamp(.24+(brightness-88)/130+(brightness-below)/125,.12,.98)
      const ridge=.43+.18*cos(x*.042+y*.18)+.21*sin(x*.098-y*.044)+.21*grain
      const amount=roof?(.47+ridge*.47)*min(1,brightness/85):
        paved?.08+ridge*.4:water?.45:lawn&&(foliage||petal)?(.68+ridge*.34)*min(1,.13+brightness/82):
        foliage?frost*(.71+.35*grain):0
      if(!amount){dest[offset+3]=0;continue}
      const b=water?min(190,72+brightness*.72):min(250,148+brightness*.44+grain*21)
      const start=water?.65:clamp((ridge-.41)*2.5+.18*grain,0,1)
      dest[offset]=first.data[offset]=b-12
      dest[offset+1]=first.data[offset+1]=b-2
      dest[offset+2]=first.data[offset+2]=b+18
      dest[offset+3]=amount*src[offset+3]
      first.data[offset+3]=amount*start*src[offset+3]
    }
  }
  const early=layer(art,2)
  early.putImageData(first,0,0)
  g.putImageData(cover,0,0)
  const result={early:early.canvas,late:g.canvas}
  // Two half-resolution masks per scene. Keep a small, bounded working set.
  if(packs.size>=3)packs.delete(packs.keys().next().value!)
  packs.set(art,result)
  return result
}

// The foreground trees at Alexanderplatz overlap the trains. Snow belongs
// on that same plane, above the vehicles but clear of the tracks.
export function foregroundSnow(edge:HTMLCanvasElement){
  let cover:HTMLCanvasElement|undefined
  return (depth:number)=>{
    if(!cover&&depth>0&&!edge.hidden){
      cover=snowpack(edge,{roofs:'',paving:'',pools:[],ledges:[]}).late
      cover.id='plaza-frost'
      cover.style.width=edge.width+'px'
      cover.style.height=edge.height+'px'
      edge.after(cover)
    }
    if(!cover)return
    cover.hidden=!depth||edge.hidden
    if(cover.hidden)return
    cover.style.transform=edge.style.transform
    cover.style.opacity=String(depth*Number(edge.style.opacity))
    cover.classList.toggle('soft-edge',edge.classList.contains('soft-edge'))
  }
}

// Each lip follows its own perspective, with a bright upper crust and
// an irregular blue underside. Accumulation grows upward in pixel steps.
function caps(g:Pen,site:Terrain,depth:number) {
  for(const line of site.ledges)for(let k=2;k<line.length;k+=2){
    const x=line[k-2],y=line[k-1],dx=line[k]-x,dy=line[k+1]-y
    const steps=Math.ceil(Math.hypot(dx,dy)/3)
    for(let j=0;j<steps;j++){
      const left=round(x+dx*j/steps),top=round(y+dy*j/steps)
      const h=round((4+3*sin(j*.134+y)+1.2*cos(j*.31)+2.3*sin(j*3.23))*depth)
      if(h<=0)continue
      g.fillStyle='#a5c4db'
      g.fillRect(left,top-h,4,h+2)
      g.fillStyle=j%11?'#f8fcff':'#e7f2fe'
      g.fillRect(left,top-h-1,4,Math.max(1,h))
    }
  }
}

function reflection(art:HTMLCanvasElement,pool:Pool,night:boolean,seed:number){
  const [x,y,rx,ry,line]=pool
  const path=new Path2D()
  for(let i=0;i<58;i++){
    const angle=i*tau/58
    const r=1+.088*sin(5*angle+seed)+.057*sin(11*angle+seed*3)+.043*cos(25*angle)
    path.lineTo(round(cos(angle)*rx*r),round(sin(angle)*ry*r))
  }
  path.closePath()
  const tile=document.createElement('canvas')
  const w=tile.width=2*Math.ceil(1.25*rx),h=tile.height=2*Math.ceil(1.25*ry)
  const g=tile.getContext('2d')!
  g.translate(w/2,h/2)
  g.fillStyle=night?'#263f67':'#8faabc'
  g.fill(path)
  g.save()
  g.clip(path)
  g.imageSmoothingEnabled=false
  // Distort a muted reflection in short rows, beneath the reflected sky.
  g.globalAlpha=night?.58:.46
  for(let j=-h/2;j<h/2;j+=2){
    const source=round(line-(y+j-line)*1.32)
    if(source<1)continue
    g.drawImage(art,x-w/2+round(sin(1.89*j)*3),source,w,3,-w/2,j,w,2)
  }
  g.globalAlpha=1
  g.fillStyle=night?'#3862936a':'#7b9dbc42'
  g.fillRect(-w/2,-h/2,w,h)
  g.fillStyle=night?'#ffcd84a6':'#fffadcb3'
  for(let i=0;i<9;i++){
    g.fillRect(round(sin(i*3.79+seed)*rx*.92),round(ry*cos(i*4.54+seed)),round(4+rx*(i%3)*.1),1)
  }
  g.restore()
  g.lineWidth=1
  g.strokeStyle=night?'#45668999':'#344e5f78'
  g.stroke(path)
  return {x,y,w,h,tile,rx,ry}
}

function cycle(time:number,n:number) {
  return time*(1.15+n%5*.19)+n*.719
}

function splash(g:Pen,phase:number,x:number,y:number,scale:number) {
  const u=phase%1
  const radius=(.8+u*12)*scale
  g.globalAlpha=(1-u)*.93
  g.beginPath()
  g.ellipse(round(x),round(y),radius,radius*.32,0,0,tau)
  g.stroke()
  if(u<.36){
    const v=sin(u*8)*scale
    g.fillRect(round(x+v*3),round(y-v*6),2,3)
    g.fillRect(round(x-v*4),round(y-v*4),2,2)
  }
}

export function surfaceWeather(art:HTMLCanvasElement,id:SiteId,kind:'rain'|'snow',night:boolean){
  const site=terrain[id]
  const ground=new Path2D(site.paving)
  const wet=kind==='rain'?layer(art):undefined
  if(wet){
    wet.filter='blur(12px)'
    wet.fillStyle='#194568'
    wet.fill(ground)
  }
  const lake=site.water?new Path2D(site.water):undefined
  // Test paths only when the weather changes. Reuse an uneven distribution of
  // contact points, and move a drop only after its last ripple has disappeared.
  const impacts:{x:number,y:number,lake:boolean}[]=[]
  if(wet)for(let i=0;i<800;i++){
    const x=(i*167.8+i%17*37.3)%art.width
    const y=(i*183.11+i%11*63.1)%art.height
    const water=!!lake&&wet.isPointInPath(lake,x,y)
    if(water||wet.isPointInPath(ground,x,y))impacts.push({x,y,lake:water})
  }
  const snow=kind==='snow'?snowpack(art,site):undefined
  const pools=snow?[]:site.pools.map((p,i)=>reflection(art,p,night,i))
  return {kind,night,draw(g:Pen,time:number,depth:number,amount:number){
    if(depth<=0)return
    g.save()
    if(snow){
      g.globalAlpha=Math.min(.94,depth*2.7)*(1-depth)
      g.drawImage(snow.early,0,0,art.width,art.height)
      g.globalAlpha=depth**1.25
      g.drawImage(snow.late,0,0,art.width,art.height)
      caps(g,site,depth)
    }else{
      g.save()
      g.globalAlpha=.31*Math.sqrt(depth)
      g.drawImage(wet!.canvas,0,0)
      g.clip(ground)
      const size=Math.sqrt(depth)
      for(const [j,p] of pools.entries()){
        g.globalAlpha=.88*Math.min(1,depth*2.8)
        g.drawImage(p.tile,p.x-p.w*size/2,p.y-p.h*size/2,p.w*size,p.h*size)
        g.strokeStyle=g.fillStyle=night?'#ffefcc':'#f3fcff'
        g.lineWidth=1.5
        for(let i=0;i<Math.round(5*amount);i++){
          const age=cycle(time,i+j*5)
          const phase=(i+j)*4.69+Math.floor(age)
          const u=sin(phase)*p.rx*.68*size,v=cos(phase*4.71)*p.ry*.58*size
          splash(g,age,p.x+u,p.y+v,.78*Math.min(1,depth*3))
        }
      }
      g.restore()
      if(lake){
        g.globalAlpha=.41*Math.min(1,amount)
        g.fillStyle='#567490'
        g.fill(lake)
      }
      g.strokeStyle=g.fillStyle=night?'#bad9ff':'#e3f8ff'
      for(let i=0;i<impacts.length*Math.min(1,amount*.8);i+=3) {
        const age=cycle(time,i)
        const drop=impacts[i+Math.floor(age)%3]
        if(!drop)continue
        const {x,y,lake}=drop
        g.lineWidth=lake?1.6:1
        splash(g,age,x,y,(lake?.69:.29)*(1+y/art.height))
      }
    }
    g.restore()
  }}
}
