import { glow } from '../lighting'
import { carSprite } from '../transit'
import { walk } from './walkers'

type Pen=CanvasRenderingContext2D
const {round,min,max}=Math

// Isolate each vehicle once at the original C painting's scale. The opposite
// slopes of the elevated and street tracks are specific to this composition.
function vehicle(art:HTMLImageElement, x:number,y:number,w:number,h:number,outline:Path2D) {
  const sprite=document.createElement('canvas')
  sprite.width=w
  sprite.height=h
  const p=sprite.getContext('2d')!
  p.translate(-x,-y)
  p.clip(outline)
  p.drawImage(art,0,0)
  return (g:Pen,dx:number,dy:number)=>{
    g.drawImage(sprite,x+round(dx),y+round(dy))
  }
}

function track(g:Pen, color:string, thickness:number, x:number,y:number,u:number,v:number) {
  g.strokeStyle=color
  g.lineWidth=thickness
  g.beginPath()
  g.moveTo(x,y)
  g.lineTo(u,v)
  g.stroke()
}

// Fill the two vehicle footprints once, including cast shadows. Continue the
// existing pair of rails and the gaps between sleepers under each carriage.
function tracks(g:Pen) {
  g.save()
  // Paint through to the dark platform mouth so there is no seam where
  // the roof used to hide a short stretch of track.
  g.globalCompositeOperation='source-atop'
  g.clip(new Path2D('M871 727L952 674L1173 940L1052 940Z'))
  g.fillStyle='#522d29'
  g.fillRect(866,670,312,274)
  for(let i=-1;i<44;i++){
    const x=871+i*6,y=726+i*7
    track(g,'#301d29',9,x,y,x+103,y-59)
    track(g,i%3?'#8f5040':'#b26845',6,x,y,x+103,y-59)
    track(g,'#cb7450',1,x,y-2,x+103,y-61)
  }
  for(const x of [874,890,912,930,952,969]){
    track(g,'#291c27',8,x-34,673,x+195.5,943)
    track(g,'#987471',4,x-34,673,x+195.5,943)
    track(g,'#fff2dc',1.6,x-35,673,x+194.5,943)
  }
  g.restore()

  g.save()
  g.clip(new Path2D('M1215 565L1221 526L1336 428L1364 437L1365 482L1244 582Z'))
  g.fillStyle='#f8d3bb'
  g.fillRect(1210,425,160,160)
  for(let i=-12;i<18;i++){
    track(g,'#dcae9c',1,1190+i*16,420,1400+i*16,560)
    track(g,'#efc1aa',1,1110+i*16,570,1270+i*16,425)
  }
  g.restore()
  // Ease the rails into the crossing rather than clipping them at the sprite.
  for(const [x,y,a,b,u,v] of [
    [1200,576,1293,496,1332,430],
    [1213,582,1303,504,1347,428],
    [1227,586,1319,505,1364,432],
    [1240,590,1337,501,1381,433],
  ]){
    const rail=(width:number,c:string,offset:number)=>{
      g.beginPath()
      g.moveTo(x+offset,y)
      g.lineTo(a+offset,b)
      g.quadraticCurveTo(a+13+offset,b-12,u+offset,v)
      g.lineWidth=width
      g.strokeStyle=c
      g.stroke()
    }
    rail(5,'#c89e92',0)
    rail(1.6,'#fff0d6',-2)
    rail(2,'#58434d',0)
  }
  // Lower half of the lamp and catenary behind the stopped tram.
  track(g,'#243047',5,1320,434,1320,448)
  track(g,'#243047',3,1267,466,1267,494)
  track(g,'#263143',1,1208,522,1228,539)
  track(g,'#263143',1,1267,466,1285,486)
  track(g,'#263143',1,1285,486,1320,448)
}

const passengers=[
  walk(2,29,8,[86,524],[174,596],[254,630]),
  walk(17,34,2,[131,754],[210,698],[258,678]),
  walk(0,39,7,[358,877],[450,839],[500,811]),
  walk(7,32,1,[354,644],[405,659],[477,690]),
  walk(5,27,6,[1079,259],[1147,304],[1188,335]),
  walk(3,27,15,[1188,386],[1211,400],[1231,404]),
  walk(9,26,3,[1025,403],[1062,417],[1125,418]),
  walk(11,28,5,[1112,487],[1153,519],[1193,503]),
  walk(1,29,8,[1118,594],[1159,571],[1195,543]),
  walk(4,31,2,[147,840],[199,868],[240,878]),
  walk(14,26,4,[1275,236],[1324,268],[1365,282]),
  walk(20,30,3,[1258,632],[1279,606],[1296,585]),
  walk(18,30,11,[1291,206],[1334,218],[1368,238]),
  walk(6,34,5,[1258,718],[1262,692],[1280,659]),
  walk(29,30,2,[476,396],[535,456],[580,510]),
  walk(13,31,9,[611,530],[647,572],[678,606]),
]

// Accelerate from the stop, coast, then reverse only beyond the grove.
function tramOffset(t:number) {
  const phase=(t+1.7)%18
  const d=min(phase,18-phase)-2.4
  return d<=0 ? 0 : d<1.6 ? 18*d*d : min(338,(d-.8)*57.6)
}

export function animatePlaza(canvas:HTMLCanvasElement,art:HTMLImageElement) {
  const train=vehicle(art,920,710,170,194,new Path2D(
    'M924 721Q924 715 941 712L944 713L980 752L984 756L1026 802L1074 853L1085 878L1084 892Q1079 900 1062 901L1052 894L1005 838L966 794L923 748Z'))
  const tram=vehicle(art,1218,429,142,148,new Path2D(
    'M1221 560L1224 531L1226 529L1255 502L1259 498L1292 470L1296 466L1336 432Q1347 433 1357 442L1357 473L1241 574Q1225 572 1221 562Z'))
  tracks(canvas.getContext('2d')!)
  const cab=carSprite('#fff4d7','#bea894',false)
  const railCut=new Path2D('M866 724L963 668L1171 907L1160 941L1020 941L866 750Z')
  const road=new Path2D('M1048 781L1104 743L1127 765L1127 809L1217 914L1190 941L1173 941Z')
  return (g:Pen, seconds:number, night:boolean, sky?:string)=>{
    g.save()
    g.clip(railCut)
    const trainX=((seconds+3.45)%8.8)*76-262
    const trainY=trainX/.85
    if(trainX<240){
      track(g,'#1e16368c',24,939+trainX,747+trainY,1072+trainX,897+trainY)
      train(g,trainX,trainY)
      if(night) for(const [x,y] of [[1064,889],[1080,883]])
        glow(g,x+trainX,y+trainY,14,'#ffec92',.96)
    }
    g.restore()
    g.save()
    g.clip(road)
    const u=((seconds+2.6)%10)*52-70
    g.translate(round(1064+u),round(773+u*1.35))
    g.transform(.65,.52,-.16,.65,0,0)
    cab(g,0,0)
    g.restore()

    const dx=tramOffset(seconds),dy=-dx*.91-max(0,dx-72)*.22
    g.save()
    g.globalAlpha=min(1,max(0,(293-dx)/64))
    if(g.globalAlpha){
      track(g,'#39243e67',16,1236+dx,571+dy,1355+dx,473+dy)
      tram(g,dx,dy)
      if(night) glow(g,1232+dx,565+dy,17,'#ffe381',1)
    }
    g.restore()

    for(const [i,person] of passengers.entries()) {
      if(!night || i%3!==0) person(g,seconds,sky)
    }
    // A few glints on the moving surface of the fountain.
    g.fillStyle=night?'#aaf4ff':'#fffde4'
    for(let i=0;i<18;i++){
      const phase=i*2.4+seconds*.75, r=38+13*Math.cos(i)
      g.fillRect(1100+round(r*Math.cos(phase)),359+round(r*.53*Math.sin(phase)),3,2)
    }
  }
}
