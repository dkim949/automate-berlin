// The palace and field share a 960 × 1140 portrait canvas with y=0 at
// the top of the original landscape. Keep the centre clear at phone zoom.
export function featherScene(g:CanvasRenderingContext2D, site:'charlottenburg'|'tempelhof') {
  const {sin,cos,abs,min,max}=Math
  const park=site==='charlottenburg'
  g.save()
  g.globalCompositeOperation='destination-out'
  g.fillStyle='#000'
  for(let y=-300;y<840;y+=3){
    const Y=(y+300)/1140
    const tip=Math.pow(abs(2*Y-1),3)
    const side=park?22+32*sin(y*.021)+11*cos(y*.074):16+18*cos(y*.04)
    for(let x=0;x<960;x+=4){
      const X=abs(x-480)/480
      // The sky narrows into cloud banks, the base into clumps of foliage.
      const offset=11*sin(.047*x+.062*y)+5*cos(.131*x-.059*y)+7*sin(.018*x+.03*y)
      const flank=min(x,956-x)-tip*189-side-offset
      const end=min(y+300,837-y)-X*X*94-22*cos(x*.029)-offset
      const rim=min(x,956-x,y+300,837-y)
      const depth=min(flank,end,rim*1.25)
      if(depth>=100) continue
      const t=max(0,depth/100)
      const noise=((x*181+y*37+x*y)%53)/53
      g.globalAlpha=min(1,max(0,1-t*t*(3-2*t)+noise*t*(1-t)*.44))
      g.fillRect(x,y,4,3)
    }
  }
  g.restore()
}
