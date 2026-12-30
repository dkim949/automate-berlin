import { clamp, project, type View, type Size } from './camera'

// The street layer is an illustration of travel along the surveyed road
// centre lines. There are no traffic counts or real vehicle positions here.
type Track={points:number[],distances:number[],length:number,seed:number}
const paint=['#d95d39','#ffbe27','#fff5dc','#4ca3ba','#4165a1','#c84b55']

export function trafficLayer(canvas:HTMLCanvasElement) {
  const g=canvas.getContext('2d')!
  const tiles=new Map<number,Track[]>()
  function index(points:number[],seed:number){
    const distances=[0]
    let length=0
    const keys=new Set<number>()
    for(let i=0;i<points.length;i+=2){
      const x=points[i], y=points[i+1]
      keys.add(Math.floor(x/32)+Math.floor(y/32)*64)
      if(i) {
        length+=Math.hypot(x-points[i-2],y-points[i-1])
        distances.push(length)
      }
    }
    if(length<2.5) return
    const track={points,distances,length,seed}
    for(const key of keys){
      if(!tiles.has(key))tiles.set(key,[])
      tiles.get(key)!.push(track)
    }
  }

  let view:View, size:Size, visible:Track[]=[]
  let seconds=0, dark=false
  function draw(delta:number,night:boolean) {
    dark=night
    if(canvas.hidden) return
    seconds+=delta
    const s=view.scale
    const len=clamp(s*.11,6,25), width=len*.51
    g.clearRect(0,0,size.width,size.height)
    for(const {points:a,distances:d,length,seed} of visible) {
      const t=seconds*(.18+(seed%11)/85+3/s)+seed*.773
      const offset=seed%2===0?t%length:length-t%length
      let i=1
      while(i<d.length-1 && d[i]<offset)i++
      const k=i*2, x=a[k-2],y=a[k-1], dx=a[k]-x,dy=a[k+1]-y
      const f=(offset-d[i-1])/(d[i]-d[i-1]||1)
      const p=project(view,size,x+f*dx,y+f*dy)
      const fade=clamp(Math.min(offset,length-offset)*s/len,0,1)
      g.save()
      g.globalAlpha=fade
      g.translate(p.x,p.y)
      g.rotate(Math.atan2(dy,dx)+(seed%2===0?0:Math.PI))
      g.translate(-len/2,Math.max(-width*.45,s*.055-width/2))
      g.fillStyle='#192e43'
      g.fillRect(-.8,-.8,len+1.6,width+1.6)
      g.fillStyle=paint[seed%paint.length]
      g.fillRect(0,0,len,width)
      g.fillStyle=night?'#ffe9a8':'#315575'
      g.fillRect(len*.64,0,len*.18,width)
      if(len>9)g.fillRect(len*.18,0,len*.11,width)
      if(night) {
        g.fillStyle='#ffda65'
        g.fillRect(len,-.3,1.6,width+.6)
      }
      g.restore()
    }
  }
  function position(v:View,screen:Size,enabled:boolean) {
    const s=v.scale
    canvas.hidden=!enabled||s<2.5
    if(canvas.hidden)return
    view=v
    size=screen
    const ratio=Math.min(1.5,devicePixelRatio||1,2400/size.width,2000/size.height)
    const w=Math.round(size.width*ratio),h=Math.round(size.height*ratio)
    if(canvas.width!==w||canvas.height!==h) {
      canvas.width=w;canvas.height=h
      g.scale(ratio,ratio)
    }
    const halfW=size.width/2/s,halfH=size.height/2/s
    const candidates=new Set<Track>()
    for(let y=Math.floor((v.y-halfH)/32);y<=Math.floor((v.y+halfH)/32);y++){
      for(let x=Math.floor((v.x-halfW)/32);x<=Math.floor((v.x+halfW)/32);x++){
        for(const row of tiles.get(x+y*64)??[]) {
          if(row.seed%Math.max(1,Math.floor(43/s)))continue
          candidates.add(row)
        }
      }
    }
    visible=[...candidates]
    draw(0,dark)
    if(!visible.length)canvas.hidden=true
  }
  return {index,position,draw,project(){},visible:()=>!canvas.hidden}
}
