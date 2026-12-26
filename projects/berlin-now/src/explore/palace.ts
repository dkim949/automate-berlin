import { featherScene } from './fringe'
import { walk } from './walkers'

// A garden-facing portrait of Schloss Charlottenburg. The architecture and
// parterre share the dome's central axis. Dimensions are illustrative.
export function drawPalace(canvas: HTMLCanvasElement) {
  canvas.width = 960
  canvas.height = 1140
  const g = canvas.getContext('2d')!
  // Preserve the landscape composition and extend it for portrait screens.
  g.translate(0,300)
  const { round, floor, sqrt, cos, sin, PI } = Math
  const ink='#222c45', bronze='#614252', cream='#fff4bc', white='#fffde6'
  const gold='#ffc23c', jade='#4eb6a1', pine='#215046', lawn='#a7c649'
  let seed=1699
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pick=(colors:string[])=>colors[floor(random()*colors.length)]
  const dot=(color:string,x:number,y:number,w=1,h=1)=>{
    g.fillStyle=color
    g.fillRect(round(x),round(y),round(w),round(h))
  }
  function oval(c:string,x:number,y:number,rx:number,ry:number) {
    for(let i=-ry;i<=ry;i++) {
      const w=round(rx*sqrt(1-(i/(ry+.2))**2))
      dot(c,x-w,y+i,2*w+1)
    }
  }
  function line(c:string,x:number,y:number,u:number,v:number,t=1) {
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let i=0;i<=n;i++) dot(c,x+(u-x)*i/n,y+(v-y)*i/n,t,t)
  }

  // Group foliage into light and shadow planes before adding sun flecks.
  function crown(x:number,y:number,r:number) {
    const leaves=['#224c46','#306646','#52883e','#80ae3b','#b0ce44','#e0e967']
    oval(leaves[0],x,y,r,r)
    for(let j=0;j<68;j++) {
      const a=random()*2*PI,b=random()*r*.94, dx=b*cos(a),dy=b*sin(a)
      const k=Math.max(0,Math.min(4,round(2-(dx+dy)*1.6/r+random()-.5)))
      const s=round(r*(.1+random()*.17))
      oval(leaves[k],x+dx,y+dy,s,s)
      dot(leaves[k+1],x+dx-s*.5,y+dy-s,s+1,2)
    }
  }
  function tree(x:number,y:number,r:number) {
    oval('#32433555',x+r*.7,y,r*1.35,round(r*.33))
    dot(ink,x-r*.11,y-r*1.8,r*.22,r*1.85)
    dot('#ab7841',x-r*.11,y-r*1.8,r*.08,r*1.82)
    crown(x,y-r*1.55,r)
  }
  dot('#92b354',0,-300,960,1140)
  // Soft bands above the tree line and a distant line of roofs.
  for(let y=-300;y<-112;y+=10) {
    const t=(y+300)/190
    dot('rgb('+round(88+156*t)+','+round(163+74*t)+',222)',0,y,960,10)
  }
  for(const [x,y,r] of [[342,-205,24],[563,-145,17],[735,-238,35],[187,-175,27]]) {
    oval('#e3f2ef',x,y,r*3,round(r*.35))
    oval(white,x-12,y-5,r*2,round(r*.4))
    oval(white,x+8,y-r*.6,r*1.1,r)
  }
  for(let x=0;x<960;x+=19){
    const y=-140-round(12*sin(.08*x))
    dot('#629692',x,y,20,63)
    dot('#527784',x,y,21,5)
  }
  for(let y=-85;y<230;y+=29) {
    for(let x=-15;x<980;x+=34) tree(x+random()*15,y+random()*10,20+round(random()*18))
  }

  // Pale gravel, clipped lawns and raised east and west flower beds.
  dot('#f8d49a',0,265,960,575)
  for(let i=0;i<8700;i++)
    dot(pick(['#eab687','#f3c585','#ffe4aa']),960*random(),265+575*random(),1+3*random())
  for(const side of [-1,1]) {
    const sx=(distance:number)=>480+side*distance
    for(const start of [335,485,635]) {
      for(let j=0;j<110;j++) {
        const d=107+(j+start-335)*.26
        const w=174+j*.25
        dot('#ffeaa9',sx(d-4),start+j,side*(w+8))
        dot(j>102?pine:'#55813d',sx(d),start+j,side*w)
        if(j>3 && j<99) dot(lawn,sx(d+8),start+j,side*(w-16))
      }
      // Paired scrolls bordered by low ribbons of boxwood.
      for(const dir of [-1,1]) {
        function curl(i:number) {
          const a=i/25, r=1-i/260
          const v=49+39*cos(a)*r, u=194+dir*(40+46*sin(a)*r)+v*.39
          return [sx(u+(start-335)*.26),start+v]
        }
        for(let i=0;i<240;i++) {
          const [x,y]=curl(i)
          dot('#305b3d',x-4,y,9,7)
          dot('#678e33',x-4,y-2,9,6)
          dot('#c3df53',x-3,y-3,5,2)
        }
        for(let i=0;i<240;i+=3) {
          const [x,y]=curl(i)
          const c=pick(['#b32151','#f54d58','#fff8dc','#ff8a80'])
          dot(c,x+random()*6-3,y-3+random()*4,3,3)
        }
      }
    }
    for(let j=0;j<229;j++) {
      const x=sx(320+j*.5)
      dot(pine,x,311+j,side*320)
      dot('#85ad43',x+side*6,311+j,side*320)
    }
  }

  // Sandstone mouldings, recessed windows and pitched slate roofs.
  function arch(x:number,y:number,h:number,w=10) {
    const r=w/2
    oval('#b67448',x+1,y+1,r+3,r+3)
    dot('#b67448',x-r-2,y,w+7,h+2)
    oval(cream,x,y,r+2,r+2)
    dot(cream,x-r-2,y,w+5,h)
    oval(ink,x,y,r,r)
    dot(ink,x-r,y,w+1,h)
    const glass=pick(['#4887a4','#356280','#476788','#638aa0'])
    dot(glass,x-r+2,y,w-2,h-2)
    dot('#a8decd',x-r+2,y,2,round(h*.56))
    dot(ink,x,y-r,w>12?2:1,h+r)
    for(let j=0;j<h-1;j+=7) dot(ink,x-r,y+j,w)
    dot('#a66244',x-r-3,y+h,w+7,4)
    dot(white,x-r-3,y+h-1,w+7,2)
    dot(white,x-1,y-r-4,3,4)
  }
  function cornice(x:number,y:number,w:number) {
    dot(bronze,x-2,y,w+4,7)
    dot('#ca834f',x,y+3,w,3)
    dot(cream,x-3,y+1,w+6,3)
    dot(white,x-3,y,w+6)
    for(let j=1;j<w;j+=5) dot('#ffe3a2',x+j,y+4,2,2)
  }
  function roof(x:number,w:number,y:number,h:number) {
    for(let j=0;j<h;j++) {
      const d=round((h-j)*.72)
      dot(ink,x+d-2,y+j,w-2*d+5)
      dot(j%5===0?'#38455f':'#485e77',x+d,y+j,w-2*d)
      dot('#8399a2',x+d,y+j,2)
      dot('#31394f',x+w-d-j*.5,y+j,j*.5)
    }
    dot(ink,x+h*.72,y-2,w-h*1.44,3)
    dot('#88a5ab',x+h*.72,y-2,w-h*1.44)
    for(let k=x+16;k<x+w-12;k+=25) {
      dot(ink,k-5,y+h-13,12,12)
      dot(cream,k-5,y+h-13,10,10)
      dot(ink,k-3,y+h-12,6,9)
      dot('#7aa4bb',k-2,y+h-11,4,6)
      for(let i=0;i<6;i++) dot('#aca48c',k-i,y+h-18+i,2*i+1)
    }
  }
  function wing(x:number,bays:number,y:number,bottom:number) {
    const w=bays*22
    dot('#8e5c4c56',x+12,bottom-4,w,14)
    dot(bronze,x-1,y,w+3,bottom-y+3)
    dot('#ffd47b',x,y,w,bottom-y)
    dot('#d48a4a',x,y,w,12)
    dot('#d69155',x,bottom-7,w,7)
    for(let i=0;i<bays;i++) {
      const cx=x+11+i*22
      arch(cx,y+22,13)
      arch(cx,bottom-31,20)
      dot('#d68951',cx-11,y+7,4,bottom-y-10)
      dot(cream,cx-12,y+7,3,bottom-y-12)
      dot(white,cx-13,y+8,5,3)
      dot(cream,cx-13,bottom-9,5,5)
    }
    roof(x,w,y-32,32)
    cornice(x,y,w)
    cornice(x,y+39,w)
  }
  wing(84,36,191,276)
  for(const x of [165,707,301,571]) wing(x,4,183,282)

  // Ribbed copper dome, lantern and the gilded figure of Fortuna.
  function copper(x:number,y:number,rx:number,h:number) {
    for(let j=0;j<h;j++) {
      const w=round(rx*sqrt(1-(1-j/h)**2))
      dot(ink,x-w-2,y+j,w*2+5)
      dot('#196060',x-w,y+j,w*2+1)
      dot('#30897d',x-w,y+j,w*1.6)
      dot(jade,x-w*.92,y+j,w)
      dot('#9de4bc',x-w*.77,y+j,w*.35)
      for(const k of [-.84,-.51,0,.51,.84]) {
        dot('#204e56',x+w*k,y+j,2)
        dot('#a5d7a1',x+w*k-1,y+j)
      }
    }
    dot(ink,x-rx-4,y+h,rx*2+9,6)
    dot('#64bd9c',x-rx-3,y+h+1,rx*2+7,2)
  }
  dot(ink,468,94,25,29)
  for(let j=469;j<492;j+=6) dot(jade,j,94,3,23)
  copper(480,80,13,13)
  dot(bronze,479,65,3,16)
  oval('#ba671a',480,76,6,5)
  oval(gold,479,75,5,4)
  dot(white,476,73,3,2)
  for(const [color,d] of [[bronze,1],[gold,0]] as const) {
    oval(color,479+d,54+d,3,3)
    line(color,478+d,57,482+d,67,4)
    line(color,479+d,59,469+d,52,2)
    line(color,481+d,60,493+d,56,2)
    line(color,481+d,65,476+d,73,2)
    line(color,481+d,65,488+d,70,2)
    line(color,468+d,52,474+d,46,2)
    line(color,474+d,46,486+d,48,2)
    line(color,486+d,48,493+d,56,2)
    line(color,492+d,56,498+d,52,2)
  }
  dot(white,477,57,2,5)
  wing(414,6,193,288)
  dot(cream,434,151,92,42)
  for(let x=441;x<=521;x+=13) {
    arch(x,165,18,8)
    dot('#cd9763',x-7,155,2,33)
  }
  copper(480,108,48,42)
  for(let i=0;i<22;i++) {
    const w=round(i*2.9)
    dot(bronze,480-w,174+i,2*w+1)
    if(i>2) dot('#e3a34f',486-w,174+i,2*w-11)
    dot(cream,480-w,174+i,6)
    dot(white,475+w,174+i,6)
  }
  oval(bronze,480,187,7,6)
  oval(gold,479,186,6,5)
  dot(cream,478,182,2,7)
  cornice(414,195,132)
  for(let x=414;x<=546;x+=22) {
    dot('#995943',x-3,201,10,86)
    dot('#ffdda0',x-4,201,8,86)
    dot(white,x-4,202,3,82)
    for(const y of [202,279]) {
      dot(bronze,x-6,y,13,6)
      dot(cream,x-6,y,12,5)
      dot(white,x-6,y,12)
    }
  }
  for(const x of [458,480,502]) arch(x,259,27,14)
  for(let j=0;j<5;j++) {
    dot('#aa7357',405-j*3,287+j*3,150+j*6,3)
    dot('#ffebc1',405-j*3,287+j*3,150+j*6,2)
  }

  // Orange trees, clipped yews and visitors on the terrace.
  for(const s of [-1,1]) {
    const sx=(d:number)=>480+s*d
    for(let d=104;d<380;d+=43) {
      const x=sx(d)
      oval('#724c4855',x+5,302,14,4)
      dot(bronze,x-7,290,15,12)
      dot('#3f89ae',x-6,291,12,10)
      for(let j=-6;j<=4;j+=4) dot(white,x+j,291,2,10)
      dot(ink,x-1,278,3,13)
      crown(x,273,10)
      for(let i=0;i<5;i++) dot('#ff9824',x+random()*15-7,268+random()*10,3,3)
    }
    for(let y=330;y<=755;y+=48) {
      const x=sx(103+(y-330)*.26)
      oval('#665a3355',x+6,y,16,5)
      oval(pine,x,y-4,9,4)
      for(let j=0;j<36;j++) {
        const w=2+floor(j*.22)
        dot('#144b38',x-w,y-40+j,w*2+1)
        dot('#3f7b3b',x-w,y-40+j,w*1.35)
        dot('#8cb838',x-w,y-40+j,w*.58)
      }
    }
    for(let y=294;y<600;y+=46) tree(sx(341+(y-300)*.45),y,31)
    for(let y=237;y<600;y+=38) tree(sx(395+random()*52),y,33+round(random()*18))
  }
  for(const side of [-1,1]){
    for(let i=0;i<5;i++) tree(480+side*(237-9*i),629+i*51,33+i*7)
    for(let i=0;i<6;i++) crown(480+side*(197-29*i),805+random()*15,25)
  }
  // Stone basin, broken reflections and arcing spray.
  oval('#7d51464d',488,417,82,35)
  oval(bronze,480,411,82,36)
  oval('#ce8c62',480,409,81,36)
  oval(white,480,404,82,36)
  oval('#82604f',480,404,76,32)
  oval('#158397',480,405,75,30)
  oval('#41bed0',480,409,72,25)
  for(let i=0;i<240;i++) {
    const a=2*PI*random(), r=sqrt(random())
    dot(pick(['#128aa5','#8ae1d9','#dcf9de']),477+r*69*cos(a),406+r*26*sin(a),random()*8+1)
  }
  for(const r of [45,30,17]) {
    for(let j=0;j<r*3;j++) {
      const a=2*PI*random()
      dot(white,478+r*cos(a),405+round(r*.34*sin(a)),1+random()*4)
    }
  }
  for(const s of [-1,1]) {
    for(const reach of [30,50]) {
      for(let j=0;j<=reach;j++) {
        const y=401-5*j*(1-j/reach)
        dot('#b9edef',480+s*j,y,2,3)
        dot(white,480+s*j,y,1,2)
        dot(white,480+s*j+random()*5,y+random()*10,2,2)
      }
    }
  }
  for(let j=0;j<400;j++) {
    const h=random()*85
    dot(pick(['#d0faf3',white,'#8bd8e9']),480+(random()-.5)*(7+18*(h/85)**4),404-h,2,3)
  }
  oval(white,480,405,13,3)

  featherScene(g,'charlottenburg')
  const visitors=[
    walk(1,23,4,[357,322],[458,313],[567,323]),
    walk(4,24,17,[435,344],[506,339],[602,347]),
    walk(9,29,6,[374,381],[381,441],[421,500],[464,546]),
    walk(6,29,2,[583,381],[587,431],[552,485],[533,538]),
    walk(2,31,9,[375,483],[469,498],[571,474]),
    walk(7,32,12,[385,614],[475,559],[606,583]),
    walk(3,34,13,[390,625],[480,570],[611,594]),
    walk(15,35,3,[414,698],[566,658]),
  ]
  return (ctx:CanvasRenderingContext2D, seconds:number, night:boolean)=>{
    ctx.save()
    ctx.translate(0,300)
    for(let i=0;i<visitors.length;i++) if(!night || i%2===0) visitors[i](ctx,seconds)
    // Travelling highlights in the four parabolic jets and falling mist.
    ctx.fillStyle=night?'#98ffff':'#fffff4'
    for(const dir of [-1,1]) for(const reach of [30,50]){
      const t=(seconds*.78+reach*.037+dir*.09)%1
      for(let j=0;j<4;j++) {
        const f=(t+j*.25)%1
        ctx.fillRect(Math.round(480+dir*f*reach),Math.round(401-5*reach*f*(1-f)),3,3)
      }
    }
    for(let i=0;i<32;i++){
      const t=(i*.618+seconds*.74)%1
      ctx.fillRect(480+Math.round(Math.sin(i*37)*(6+13*t)),322+Math.round(81*t*t),2,3)
    }
    ctx.restore()
  }
}
