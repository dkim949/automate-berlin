import { walker } from './walkers'
import { glow } from '../lighting'

type Pen=CanvasRenderingContext2D
const {round,sin,cos,PI}=Math

function box(g:Pen,color:string,x:number,y:number,w:number,h:number) {
  g.fillStyle=color
  g.fillRect(round(x),round(y),w,h)
}

// The tether sags at the ground end. A gust reaches successive bows along
// the tail later than it reaches the kite. The runner stands on the grass.
export function kite(g:Pen,t:number){
  const wind=sin(.91*t)+.32*sin(2.33*t)
  const x=1045+62*sin(t*.32)+12*wind
  const y=201+26*cos(t*.64)-9*wind
  walker(g,19,851,607,50,0,false,true)
  g.save()
  g.beginPath()
  g.moveTo(861,581)
  g.quadraticCurveTo(951+wind*19,449,x,y)
  g.strokeStyle='#3526349e'
  g.lineWidth=2
  g.stroke()
  g.strokeStyle='#fff9d6'
  g.lineWidth=.9
  g.stroke()
  box(g,'#272239',854,578,10,5)
  box(g,'#f7b487',857,577,7,4)
  g.translate(round(x),round(y))
  g.rotate(-.25+.13*wind)
  g.beginPath()
  g.moveTo(0,39)
  for(let i=1;i<=88;i++){
    const u=i/88
    const a=3.1*t-9*u
    const px=u*(46+14*wind+18*sin(a)),py=39+u*(74-9*wind)+4*u*cos(a)
    g.lineTo(px,py)
    if(i%16===0){
      const color=i%32?'#ffe451':'#ee4429'
      box(g,'#382836',px-5,py-2,12,5)
      box(g,color,px-4,py-2,4,4)
      box(g,color,px+2,py-1,4,4)
    }
  }
  g.strokeStyle='#842436'
  g.lineWidth=2
  g.stroke()
  const corners=[[0,-31],[32,-6],[0,40],[-32,-6]]
  for(let i=0;i<4;i++){
    const [a,b]=corners[i],[c,d]=corners[(i+1)%4]
    g.beginPath()
    g.moveTo(0,-6)
    g.lineTo(a,b)
    g.lineTo(c,d)
    g.closePath()
    g.fillStyle=['#ffe74d','#208adb','#ffb80e','#ff4733'][i]
    g.fill()
    g.strokeStyle='#332433'
    g.stroke()
  }
  box(g,'#fff8e4',-2,-10,5,6)
  g.restore()
}

// A looping short inside the painted open-air cinema. All coordinates in
// this function are local to the screen, including the moving train.
export function cinema(g:Pen,t:number,night:boolean){
  g.save()
  g.translate(202,437)
  g.transform(1,-.267,0,1,0,0)
  g.beginPath()
  g.rect(0,0,151,91)
  g.clip()
  g.globalAlpha=night?1:.9
  const boxAt=(c:string,x:number,y:number,w:number,h:number)=>box(g,c,x,y,w,h)
  const sky=g.createLinearGradient(0,0,0,74)
  sky.addColorStop(0,'#1a245b')
  sky.addColorStop(.58,'#92518b')
  sky.addColorStop(1,'#ffb976')
  g.fillStyle=sky
  g.fillRect(0,0,151,91)
  for(let i=0;i<17;i++)boxAt(i%4?'#fff5b4':'#e7cee5',(i*43)%149,3+(i*29)%28,1+i%2,2)
  const moon=97+29*sin(t*.12)
  for(let y=-12;y<=12;y++){
    const r=round(Math.sqrt(144-y*y))
    boxAt('#ffdc94',moon-r,24+y,2*r,1)
  }
  for(let i=0;i<7;i++){
    const x=(t*4+i*43)%208-46
    const y=16+(i*7)%29
    boxAt('#f7adb888',x,y,i%2?34:20,2)
    boxAt('#f8bbc8a8',x+6,y-2,12,2)
  }
  for(let i=0;i<19;i++){
    const top=46+(i*11)%17
    boxAt('#44305c',i*9,top,10,37)
    if(i%3)boxAt('#ffcb82',i*9+2,top+3,4,2)
  }
  const dark='#1a1938'
  boxAt(dark,37,8,2,63)
  boxAt(dark,36,33,4,33)
  boxAt(dark,31,27,14,9)
  boxAt(dark,28,30,20,4)
  boxAt('#ffe08a',31,31,14,2)
  boxAt('#fc7553',37,7,2,2)
  boxAt(dark,0,72,151,20)
  for(let i=0;i<6;i++)boxAt('#dd7a64',6+i*29,78,18,14)
  const train=(t*25+75)%303-123
  for(let i=0;i<3;i++){
    const x=train+i*36
    boxAt(dark,x,60,35,12)
    boxAt('#ffc32c',x+1,60,33,10)
    for(let k=0;k<5;k++)boxAt('#422f54',x+3+k*6,62,4,4)
  }
  g.restore()
  if(night)glow(g,274,465,110,'#ffafbb',.17,.72)
  // Two occupied deckchairs, viewed from behind.
  for(const [x,y,jacket] of [[307,552,'#6088ba'],[334,546,'#b56368']] as const){
    box(g,'#332637',x-11,y-13,21,16)
    box(g,jacket,x-9,y-12,17,13)
    box(g,'#332637',x-8,y-25,14,14)
    box(g,'#714031',x-7,y-24,12,10)
    box(g,'#c57442',x-6,y-24,8,3)
    box(g,'#fbb786',x-9,y-18,3,5)
  }
}

// A mallard and its young follow the same closed course with a short time
// offset. The visible side changes at the turns and each swimmer leaves a wake.
export function ducks(g:Pen,t:number,moat:boolean){
  const radius=moat?113:262
  for(let i=3;i>=0;i--){
    const a=(t-1.6*i)*(moat?.175:.096)+.2
    const dx=radius*sin(a)
    const x=(moat?1082:833)+dx
    const y=(moat?783:847)-dx*(moat?.33:.12)+(moat?18:24)*cos(a)+3*sin(a*7+i)
    const dir=cos(a)>0?1:-1
    const scale=i===0?1.08:.67
    g.save()
    g.translate(round(x),round(y))
    g.scale(dir*scale*(.67+.33*Math.abs(cos(a))),scale)
    for(let k=0;k<5;k++){
      const u=(t*.61+k*.2)%1
      g.globalAlpha=(1-u)*.74
      for(const side of [-1,1])box(g,'#e0fffa',-40*u-10,side*(3+11*u),9,1.5)
      box(g,'#194052',-12+sin(a+k)*4,4+k*3,25-k*3,2)
    }
    g.globalAlpha=1
    g.translate(0,round(sin(t*3+i)))
    const ink='#1c2938'
    box(g,ink,-15,-9,29,11)
    box(g,ink,-19,-12,9,7)
    box(g,ink,-12,1,23,2)
    box(g,i?'#facc62':'#eed6b4',-13,-8,24,9)
    box(g,i?'#d18b3b':'#9f6551',-12,-8,17,6)
    box(g,i?'#ffeb99':'#40578a',-12,-5,9,3)
    box(g,'#fff2c6',3,-13,9,6)
    const bob=sin(5*a+i)>.94?4:0
    box(g,ink,1,-22+bob,14,13)
    box(g,ink,3,-24+bob,10,3)
    box(g,i?'#ffda67':'#007764',3,-21+bob,11,11)
    box(g,i?'#fff6b8':'#47a496',4,-22+bob,8,3)
    box(g,ink,11,-18+bob,2,3)
    box(g,ink,14,-16+bob,7,5)
    box(g,'#ff9b27',14,-15+bob,7,3)
    box(g,'#edffff',-11,2,22,1.5)
    g.restore()
  }
}

export function teaGarden(g:Pen,t:number,night:boolean,petals:boolean){
  g.save()
  for(const [i,[x,y]] of [[985,612],[1032,587],[1105,586],[1156,563],[1250,552]].entries()){
    for(let j=0;j<20;j++){
      const u=j/20
      const wave=sin(t*3.1+u*31+i)+cos(u*5-t*2.7)
      g.globalAlpha=(night?.78:.4)*(1-u)
      box(g,j%4?'#ffbb51':'#ff793d',x+wave*6-7,y+u*38,13+round(wave*5),2)
    }
  }
  if(petals)for(let i=0;i<26;i++){
    const u=(i*.373+t*.078)%1
    const x=[183,1211,1498][i%3]+67*sin(i*7)+u*76+13*sin(15*u+i)
    const y=[426,93,625][i%3]+u*226
    g.globalAlpha=.95*sin(PI*u)
    box(g,i%2?'#ffb4c7':'#fff7dd',x,y,4+round(2*cos(t*4+i)),3)
  }
  g.restore()
}
