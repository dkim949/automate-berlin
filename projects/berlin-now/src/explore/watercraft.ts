import { glow } from '../lighting'

type Pen=CanvasRenderingContext2D
const {round,sin,cos,PI}=Math
const ink='#201f36',paper='#fff6d8',shadow='#8190ac',blue='#253a5e'

// A local broadside projection, with the cabin roof, far rail and visible deck
// stepped back in depth. The viewing direction can change without moving the
// hull's contact shadow or breaking the wake.
function vessel(g:Pen,accent:string,night:boolean,sail:boolean,t:number) {
  function box(x:number,y:number,w:number,h:number,c:string){
    g.fillStyle=c
    g.fillRect(x,y,w,h)
  }
  function poly(d:string,fill:string,stroke=ink,weight=1.35){
    const shape=new Path2D(d)
    if(fill){g.fillStyle=fill;g.fill(shape)}
    if(stroke){g.strokeStyle=stroke;g.lineWidth=weight;g.stroke(shape)}
  }
  function stripe(x:number,y:number,w:number) {
    box(x,y,w,1.3,ink)
    box(x,y+1,w,1.4,paper)
  }
  const glass=night?'#ffe899':'#78abc3'
  function pane(x:number,y:number,w:number,h:number,occupied=false) {
    box(x,y,w,h,blue)
    box(x+1,y+1,w-2,h-2,night?'#f68f25':'#2b597e')
    box(x+1,y+1,w-2,h*.5,glass)
    box(x+2,y+2,1.6,h*.5,night?'#fffee6':'#bee5e1')
    box(x+1,y+h-1,w-2,1,shadow)
    if(occupied){
      box(x+3,y+h-5,3,3,blue)
      box(x+2,y+h-3,5,2,blue)
    }
  }
  function ensign(x:number,y:number) {
    box(x,y,1.5,17,ink)
    box(x-.8,y-2,3,3,'#ecad44')
    for(let i=0;i<15;i++){
      const top=y+1+round(sin(t*4-i*.38)*1.14)-Math.floor(i*.12)
      for(let k=0;k<3;k++)box(x-i-1,top+k*2,1,2,[ink,'#e7352e','#ffbe27'][k])
    }
  }
  poly('M-54-16L-45-23H41L64-18 50-8H-47Z','#ba7043')
  poly('M-48-15L-41-20H41L58-17 46-13H-48Z','#f3be75','')
  if(sail) {
    // Boom, full sail, leech seams, mast, pennant and jib.
    box(-6,-125,4,105,ink)
    box(-4,-124,1.5,103,paper)
    poly('M-4-120L-49-22 M-3-122L59-18','',blue,1)
    poly('M-7-116Q-30-93-53-33L-7-25Z',paper)
    poly('M-8-112Q-17-62-49-35L-8-28Z','#d4d8de','')
    poly('M-8-90L-31-80L-36-69L-8-74Z',accent,ink,.65)
    poly('M-8-69L-39-62L-41-58L-8-64Z',accent,'')
    poly('M-8-56L-42-53 M-8-42L-48-42','',shadow,.9)
    poly('M-1-110Q28-75 50-27L0-33Z','#f8f2d9')
    poly('M2-103Q6-54 45-29L3-34Z','#c2d3e2','')
    poly('M1-60L36-50M1-45L43-38','',shadow,1)
    poly('M-56-32L-5-24','',ink,2.1)
    ensign(-5,-130)
    poly('M-18-15L-12-27H19L29-14Z',paper)
    pane(-9,-25,9,7)
    pane(2,-25,9,7)
    box(-35,-29,6,6,ink)
    box(-33,-27,4,4,'#f2b570')
    box(-37,-23,10,7,accent)
    if(night)glow(g,-4,-123,19,'#fff6b8',.8)
  } else {
    ensign(-48,-35)
    // Lower saloon with a thin rubbing strip, sloped front glazing and a
    // glazed wheelhouse. Keep each window frame at least one source pixel.
    poly('M-43-13V-35L-33-40H28L40-34 47-12Z','#f6eddb')
    poly('M31-34L40-34 47-14 35-14Z','#b7c8ce',blue,.8)
    poly('M33-32H39L42-23H35Z',glass)
    for(let i=0;i<7;i++)pane(-40+i*10,-31,9,11,i%3!==0)
    box(-44,-19,79,3,accent)
    box(-43,-16,79,1,shadow)
    poly('M-48-35L-38-41H29L42-35Z','#dfb277')
    box(-47,-35,89,3,ink)
    box(-45,-35,84,1.4,paper)
    box(-27,-50,37,8,'#97603e')
    for(let i=0;i<4;i++){
      box(-27+i*8,-49,7,5,i%2?paper:'#f16f43')
      box(-25+i*8,-48,4,4,blue)
    }
    for(const x of [-39,-20,1,-29]){
      box(x,-50,5,5,ink)
      box(x+1,-48,4,4,'#eab077')
      box(x-1,-44,8,7,x%2?accent:'#324789')
    }
    for(let x=-44;x<10;x+=9)box(x,-44,1,8,ink)
    stripe(-44,-44,57)
    poly('M8-36V-52L14-56H28L35-52 37-36Z',paper)
    pane(10,-50,10,10)
    pane(21,-50,10,10,true)
    poly('M32-50L35-49 36-42H33Z',glass,blue,.8)
    poly('M6-52L13-57H29L38-52Z',accent)
    stripe(5,-53,34)
    box(18,-66,2,10,ink)
    box(14,-64,10,2,blue)
    box(19,-68,2,3,paper)
    box(23,-61,5,5,blue)
    if(night){
      glow(g,18,-65,15,'#ffec9c',.84)
      glow(g,34,-42,29,'#ffe7a7',.47)
    }
  }
  // Hull, waterline, portholes, guardrails and lifebuoy.
  poly('M-55-15Q26-10 64-18L54-6 44 0H-41Q-51-4-55-15Z',paper)
  poly('M-52-12Q14-6 60-14L54-9Q13-3-50-8Z',accent,'')
  poly('M-49-7Q13-1 54-7L44 0H-41Z',blue,'')
  box(-38,-2,83,1,'#da5125')
  for(let i=0;i<10;i++)box(i*8-39,-11+(i%9?1:0),3,2,ink)
  for(const x of [38,46,54,60])box(x,-22,1,7,ink)
  poly('M35-21L60-23','',ink,1.2)
  if(!sail){
    for(const x of [-39,24]){
      box(x-4,-23,9,9,ink)
      box(x-3,-22,7,7,paper)
      box(x-1,-22,3,7,'#eb462a')
      box(x-3,-20,7,3,'#eb462a')
      box(x-1,-20,3,3,blue)
    }
  }
  if(night)glow(g,57,-19,18,'#fff3b7',.85)
}

function boat(g:Pen,x:number,y:number,s:number,t:number,dir:number,accent:string,night:boolean,sail:boolean){
  if(x < -180||x>1860)return
  g.save()
  g.translate(round(x),round(y+1.25*sin(2*t)))
  g.scale(dir*s,s)
  g.fillStyle='#061d43a1'
  g.beginPath()
  g.ellipse(-3,1,58,8,0,0,PI*2)
  g.fill()
  // Broken glints from the cabin and sail. Water ripples move independently
  // of the craft. Their reach varies with the hull and the mast height.
  const length=sail?48:28
  for(let i=0;i<length;i++){
    const u=i/length, v=cos(t*3+i*8.1)
    const w=round((sail?29:45)*(1-u)+v*3+3)
    const a=round(v*6)
    g.fillStyle=i%8>5?accent:night?'#ffdc87':i%4?'#e1f4ec':blue
    g.globalAlpha=(1-u)*.58
    g.fillRect(a-w,4+i*1.35,w*2,1.4)
  }
  g.globalAlpha=1
  for(let i=0;i<(sail?17:58);i++){
    const u=(t*(sail?.29:.7)+i*.077)%1
    g.fillStyle='rgba(227,254,255,'+(.87-u*.83)+')'
    g.fillRect(-39-(sail?13:112)*u+sin(i)*10,(i%2?1:-1)*(2+u*(sail?8:18))+sin(t*3+i)*3,7+i%9,2)
  }
  g.rotate(sin(t*1.6)*(sail?.022:.008)-.015)
  vessel(g,accent,night,sail,t)
  for(let i=0;i<12;i++){
    g.fillStyle=i%2?'#9ae8eb':'#faffed'
    g.fillRect(48-i*5+sin(i+t*2)*4,1+sin(i+t*3)*2,6+i%4,1.4)
  }
  g.restore()
}

export function boats(g:Pen,t:number,night:boolean,site:string) {
  if(site==='tegel'){
    for(const [i,[x,y,s,span]] of [[160,520,.78,64],[197,728,.64,56],[865,795,.88,119],[1150,877,.5,64]].entries()) {
      // Moored sailboats face a fixed heading and drift on short lines.
      const a=.085*t+i*3.1
      boat(g,x+span*.34*sin(a),y+cos(a)*9,s,t+i,i%2?-1:1,['#ea4d35','#f29717','#2c63ca','#d53542'][i],night,true)
    }
    const x=(t*41+655)%1780-215
    boat(g,x,800+x*.168,1.27,t,1,'#be3d25',night,false)
  } else if(site==='oberbaum'){
    boat(g,1890-((t+17)%40)*53,758,.86,t,-1,'#e25132',night,false)
    boat(g,((t+16)%42)*50-190,832,1.02,t+8,1,'#1b609d',night,false)
  } else if(site==='koepenick'){
    const x=1830-((t+16)%43)*48
    boat(g,x,813-(x-880)*.055,1.18,t,-1,'#c95927',night,false)
  }
}
