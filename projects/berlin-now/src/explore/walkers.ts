import { resident } from './residents'
import { makeSheet, W, H, REST, styles } from '../walking-atlas'

let sheet: HTMLCanvasElement | undefined
type Context = CanvasRenderingContext2D

// Reuse the pilot's nine poses per character, anchored at the soles.
export function walker(g:Context, style:number, x:number, y:number, height:number,
                       distance:number, left:boolean, resting=false, umbrella=false, wet=false) {
  sheet ??= makeSheet()
  const frame=resting ? REST : Math.floor(distance*8/(height*.57))%8
  const w=Math.round(W*height/H/2)*2
  g.save()
  g.translate(Math.round(x),Math.round(y))
  g.fillStyle='#37244647'
  g.beginPath()
  g.ellipse(height*.1,-1,height*.34,height*.092,-.16,0,Math.PI*2)
  g.fill()
  if(left) g.scale(-1,1)
  g.imageSmoothingEnabled=false
  if(wet){
    g.save()
    g.scale(1,-.53)
    g.globalAlpha=.22
    g.drawImage(sheet,frame*W,(style%styles)*H,W,H,-w/2,-height,w,height)
    g.restore()
  }
  if(height>39)resident(g,style,height,distance,resting)
  else g.drawImage(sheet,frame*W,(style%styles)*H,W,H,-w/2,-height,w,height)
  if(umbrella) {
    // The hand and folded edge of the canopy follow the leading shoulder.
    g.translate(height*.1,-height*.55)
    g.scale(height/30,height/30)
    g.fillStyle='#252d3b'
    g.fillRect(2,-17,1.3,17)
    g.fillRect(-13,-12,30,2)
    g.fillRect(-11,-15,26,4)
    g.fillRect(-8,-18,20,3)
    g.fillRect(-3,-20,10,3)
    g.fillRect(1,-22,2,3)
    g.fillStyle=['#ed5342','#f7ba24','#65b7ef','#ac87dd'][style%4]
    g.fillRect(-11,-12,26,1)
    g.fillRect(-10,-14,24,3)
    g.fillRect(-7,-17,18,4)
    g.fillRect(-2,-19,8,2)
    g.fillStyle='#fff9d578'
    g.fillRect(-6,-16,8,3)
    g.fillRect(-8,-13,7,2)
    g.fillStyle='#25244066'
    g.fillRect(6,-14,7,3)
  }
  g.restore()
}

// Paths are in the local painting, so a change in zoom cannot change pace.
export function walk(style:number, height:number, delay:number, ...points:[number,number][]) {
  const segments=points.slice(1).map(([x,y],i)=>{
    const [u,v]=points[i], dx=x-u, dy=y-v
    return {u,v,dx,dy,length:Math.hypot(dx,dy)}
  })
  const total=segments.reduce((d,s)=>d+s.length,0)
  const speed=height*(.45+(style%7)*.034)
  const half=total/speed+1.6+(style%3)*.65
  return (g:Context, seconds:number, sky?:string)=>{
    const t=(seconds+delay)%(half*2), back=t>=half
    const d=Math.min(total,(t%half)*speed)
    let rest=back?total-d:d
    for(const s of segments){
      if(rest<=s.length || s===segments[segments.length-1]){
        const f=rest/s.length
        walker(g,style,s.u+f*s.dx,s.v+f*s.dy,height,d,back!==(s.dx<0),d===total,sky==="rain"&&style%4!==0,sky==="rain")
        return
      }
      rest-=s.length
    }
  }
}
