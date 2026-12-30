// An illustrated view over Tempelhofer Feld. The former airfield is the
// geographic anchor. The depth, sightlines and aircraft are artistic.
type Point = [number, number]
const { round, sqrt, cos, sin, PI } = Math
const ink = '#202d49', sand = '#f6d499', sun = '#fffce3'
const red = '#f34232', gold = '#ffcb28', blue = '#156cbc', teal = '#0a978d'
const flesh = '#ffb678', shadow = '#37444466'

function pixels(g:CanvasRenderingContext2D) {
  function rect(c:string, x:number, y:number, w=1, h=1) {
    g.fillStyle=c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(c:string, x:number, y:number, u:number, v:number, w=1) {
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))))
    for(let i=0;i<=n;i++) rect(c,x+(u-x)*i/n,y+(v-y)*i/n,w,w)
  }
  function oval(c:string,x:number,y:number,rx:number,ry:number) {
    for(let j=-ry;j<=ry;j++) {
      const r=round(rx*sqrt(1-(j/(ry+.25))**2))
      rect(c,x-r,y+j,2*r+1)
    }
  }
  return {rect,line,oval}
}

// The two runway markings diverge slightly toward the foreground.
export function cyclists(ctx:CanvasRenderingContext2D,seconds:number,night:boolean) {
  const pen=pixels(ctx)
  const riders = [
    [245,-31,.65,sun,red], [686,-28,.72,teal,gold], [1287,-33,.64,blue,sun],
    [130,22,.86,gold,blue], [641,31,.94,red,gold], [1112,24,.87,teal,sun],
  ] as const
  for(const [start,lane,size,coat,bike] of riders) {
    const dir=lane<0?-1:1
    const travel=seconds*(lane<0?90:121)
    const x=((start+dir*travel)%1672+1672)%1672
    const fade=Math.min(1,(Math.min(x-148,1440-x))/78)
    if(fade<=0) continue
    ctx.save()
    ctx.globalAlpha*=fade*fade*(3-2*fade)
    ctx.translate(round(x),round(551+x*.205+lane))
    ctx.scale(dir,1)
    rider(pen,size,dir,coat,bike,travel*Math.hypot(1,.205)/(14*size)+start,night)
    ctx.restore()
  }
}

function rider({rect,line,oval}:ReturnType<typeof pixels>, s:number, dir:number,
               c:string, bike:string, spin:number, night:boolean) {
  // Follow the painted slope at both tyre contacts, including when mirrored.
  const p=(u:number,v:number):Point=>[u*s,(v+.205*dir*u)*s]
  const bar=(color:string,u:number,v:number,a:number,b:number,w:number)=>
    line(color,...p(u,v),...p(a,b),Math.max(1,round(w*s)))
  const box=(color:string,u:number,v:number,w:number,h:number)=>
    rect(color,...p(u,v),Math.max(1,w*s),Math.max(1,h*s))
  for(const a of [-20,20]){
    oval(shadow,...p(a+dir*4,0),round(17*s),round(3*s))
    for(let j=0;j<7;j++) {
      const t=spin+j*2*PI/7
      bar('#c0c6c0',a,-15,a+cos(t)*13,-15+sin(t)*13,1)
    }
    for(let j=0;j<96;j++) {
      const t=j*PI/48
      box(ink,a+cos(t)*14-1,-16+sin(t)*14,3,3)
      box(sun,a+cos(t)*12,-15+sin(t)*12,1,1)
    }
    box(gold,a+cos(spin)*10-1,-16+sin(spin)*10,3,3)
    box(ink,a-2,-17,5,5)
  }
  // Opposed cranks at a 2:1 gear ratio. The far leg passes behind the frame.
  const bob=sin(spin)*1.3
  function leg(angle:number,far:boolean) {
    const footX=cos(angle)*7,footY=-14+sin(angle)*7
    const kneeX=5+footX*.6, kneeY=-30+sin(angle)*4
    bar(ink,-10,-40+bob,kneeX,kneeY,7)
    bar(ink,kneeX,kneeY,footX-2,footY-3,6)
    const jeans=far?'#354569':'#5277a4'
    bar(jeans,-9,-39+bob,kneeX+1,kneeY+1,5)
    bar(jeans,kneeX+1,kneeY+1,footX-1,footY-3,4)
    bar(ink,0,-13,footX,footY,2)
    box(ink,footX-3,footY-2,10,5)
    box(far?sand:sun,footX-2,footY-1,8,2)
  }
  leg(spin/2+PI,true)
  for(const [a,b,u,v] of [[-20,-15,0,-13],[0,-13,13,-32],[13,-32,-9,-30],[-9,-30,-20,-15],[-11,-36,0,-13],[11,-38,20,-15]]){
    bar(ink,a,b,u,v,3)
    bar(bike,a,b,u,v,2)
  }
  bar(ink,10,-39,19,-39,3)
  box(ink,-16,-38,13,3)
  box(ink,-3,-16,8,8)
  box(sand,-1,-14,4,4)
  leg(spin/2,false)
  bar(ink,-13,-45,0,-59+bob,13)
  bar(c,-12,-45,1,-58+bob,10)
  bar(sun,-10,-44,-5,-49+bob,2)
  bar(ink,3,-53+bob,9,-41,6)
  bar(flesh,4,-51+bob,10,-40,4)
  bar(flesh,10,-40,17,-40,4)
  box(ink,0,-67+bob,13,13)
  box(flesh,5,-65+bob,9,10)
  box(ink,11,-63+bob,4,3)
  box(ink,-2,-69+bob,17,6)
  box(bike,-1,-70+bob,15,5)
  box(sun,2,-70+bob,8,2)
  box(ink,-13,-58+bob,10,15)
  box('#955435',-12,-57+bob,8,12)
  box(sand,-12,-57+bob,8,3)
  if(night) {
    box('#ff654788',-22,-34,9,7)
    box(red,-19,-32,4,3)
    box('#ffed9988',16,-37,10,8)
    box(sun,18,-35,5,4)
    bar('#ffdf8a99',26,-2,49,-2,3)
  }
}
