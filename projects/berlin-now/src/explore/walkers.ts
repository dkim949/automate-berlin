import { makeSheet, W, H, REST, styles } from '../walking-atlas'

let sheet: HTMLCanvasElement | undefined
type Context = CanvasRenderingContext2D

// Reuse the pilot's nine poses per character, anchored at the soles.
export function walker(g:Context, style:number, x:number, y:number, height:number,
                       distance:number, left:boolean, resting=false) {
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
  g.drawImage(sheet,frame*W,(style%styles)*H,W,H,-w/2,-height,w,height)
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
  return (g:Context, seconds:number)=>{
    const t=(seconds+delay)%(half*2), back=t>=half
    const d=Math.min(total,(t%half)*speed)
    let rest=back?total-d:d
    for(const s of segments){
      if(rest<=s.length || s===segments[segments.length-1]){
        const f=rest/s.length
        walker(g,style,s.u+f*s.dx,s.v+f*s.dy,height,d,back!==(s.dx<0),d===total)
        return
      }
      rest-=s.length
    }
  }
}
