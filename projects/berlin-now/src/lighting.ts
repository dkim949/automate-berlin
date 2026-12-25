/** Fixed light and weather maps in illustration coordinates. Built only once. */
export const W=1672, H=941
export function surface(w=W,h=H){
  const c=document.createElement('canvas')
  c.width=w; c.height=h
  return c.getContext('2d')!
}
type C=CanvasRenderingContext2D
export function glow(g:C,x:number,y:number,r:number,color:string,power:number,ratio=1){
  g.save()
  g.translate(x,y)
  g.scale(1,ratio)
  const grad=g.createRadialGradient(0,0,0,0,0,r)
  grad.addColorStop(0,color)
  grad.addColorStop(.28,color+'9c')
  grad.addColorStop(1,color+'00')
  g.globalAlpha*=power
  g.fillStyle=grad
  g.fillRect(-r,-r,r*2,r*2)
  g.restore()
}
const lamps=[
 [747,624,708],[932,393,622],[1506,488,539],[1444,628,694],
 [1554,519,577],[629,786,940],[816,738,804],[964,698,869],
]
const distance = (x:number,y:number,cx:number,cy:number,rx:number,ry:number) =>
  ((x-cx)/rx)**2+((y-cy)/ry)**2

/** Night grading is anchored to the daytime geometry. The brick facade, metal
 * mullions and window highlights use distinct palettes. No scene cross-cut. */
export function nightMap(img:HTMLImageElement){
  const g=surface()
  g.drawImage(img,0,0,W,H)
  const pixels=g.getImageData(0,0,W,H), p=pixels.data
  for(let y=0;y<H;y++) for(let x=0;x<W;x++){
    const i=4*(x+y*W),r=p[i],v=p[i+1],b=p[i+2]
    const l=.25*r+.62*v+.13*b
    const station=x>299&&x<830&&y>300&&y<530
    const hotel=x>=912&&x<=1214&&y<251-(x-912)*.355&&y>99-(x-912)*.355
    const water=distance(x,y,1163,337,144,42)<1 && b>r+15
    const inside=station||x>=834&&x<=1218&&y>273-(x-904)*.355&&y<316-(x-904)*.355
      ||x>1381&&y>318+Math.min(x-1381,217)*.43&&y<505
      ||x<806&&y>728-.352*x&&y<809-.352*x
      ||x>1350&&y>756+(x-1350)*.43
      ||x>621&&x<717&&y>626&&y<690
    const shop=inside&&r>164&&v>106&&v<r*.93&&v>b*1.6&&r>b*2.35
    const glass=hotel&&v-r>5&&b>v+8&&l>68&&l<180
    const litRoom=glass&&Math.sin(Math.floor((y+x*.358)/26)*7.5+Math.floor(x/21)*8.123)>.36
    const lantern=shop||litRoom
    const green=v>r*1.03&&v>b*1.17
    const cool=green?.66:1
    let rr=(r*.27+l*.03)*cool,gg=(v*.31+l*.05)*cool,bb=(b*.45+l*.15+9)*cool
    if(lantern){rr=Math.min(255,l*1.45+56);gg=l*.92+26;bb=30+l*.28}
    if(water){rr=r*.42;gg=v*.97;bb=b}
    if(x>214&&x<330&&y>179&&y<291&&distance(x,y,275,239,51,49)<1){
      rr=r*.66;gg=v*.77;bb=b*1.17
      if(y>248&&y<266&&r>112){rr=255;gg=175;bb=43}
    }
    p[i]=rr;p[i+1]=gg;p[i+2]=bb
  }
  g.putImageData(pixels,0,0)
  g.globalCompositeOperation='screen'
  for(const [x,y,foot] of lamps){
    glow(g,x,foot,83,'#ffb341',.57,.54)
    glow(g,x,y,32,'#ffab3d',.87)
    g.fillStyle='#ffec9b';g.fillRect(x-4,y-5,8,11)
  }
  for(const [x,y,r] of [[709,566,135],[1196,245,101],[1458,435,91],[326,729,82],[227,785,76],[1294,848,91],[543,410,142],[1241,624,67],[270,222,72],[61,776,77]]){
    glow(g,x,y,r,'#ff952e',.31,.59)
  }
  glow(g,1165,337,190,'#30ecff',.47,.43)
  return g.canvas
}

export function wetMap(){
  const g=surface()
  // Restrict reflections to open paving and tracks, below the actor layer.
  g.beginPath()
  g.moveTo(408,941)
  for(const [x,y] of [[537,856],[724,714],[927,638],[1090,622],[1145,594],[1180,642],[1309,644],[1350,503],[1550,531],[1672,505],[1672,545],[1512,601],[1512,665],[1348,732],[1348,805],[1201,830],[1201,941]])g.lineTo(x,y)
  g.closePath()
  // Feather the reflections onto the paving instead of tinting a hard polygon.
  glow(g,960,816,425,'#234673',.52,.40)
  glow(g,1391,620,202,'#234673',.39,.48)
  g.clip()
  for(const [x,y,foot] of lamps.concat([[1239,539,648],[1332,604,698],[821,622,708],[1082,620,696]])){
    for(let i=0;i<100;i++){
      const n=(Math.sin(i*46.39+x)*.5+.5)
      const width=4+Math.floor(n*18)
      g.fillStyle=i%4?'#ffcd7399':'#bcf0ffaa'
      g.globalAlpha=(1-i/110)*.86
      g.fillRect(Math.floor(x-width/2+Math.cos(i*31.15+y)*(i*.15+2)),foot+i*2,width,1+n)
    }
  }
  const reflection=surface()
  if(typeof reflection.filter==='string')reflection.filter='blur(12px)'
  if(reflection.filter==='blur(12px)'){
    reflection.drawImage(g.canvas,0,0)
    reflection.filter='none'
  }else{
    // Build soft pools of light once even when Canvas 2D has no blur filter.
    const soft=surface(Math.ceil(W/20),Math.ceil(H/20))
    soft.imageSmoothingQuality='high'
    soft.drawImage(g.canvas,0,0,soft.canvas.width,soft.canvas.height)
    reflection.drawImage(soft.canvas,0,0,W,H)
  }
  reflection.globalAlpha=.55
  reflection.drawImage(g.canvas,0,0)
  return reflection.canvas
}

export function occluders(g:C, img:HTMLImageElement|HTMLCanvasElement){
  // These stay in front of the passing train or tram at this projection.
  g.save()
  g.beginPath()
  g.moveTo(248,470);g.lineTo(298,470);g.lineTo(307,702);g.lineTo(238,702);g.closePath()
  g.moveTo(1512,598);g.lineTo(1672,547);g.lineTo(1672,941);g.lineTo(1512,941);g.closePath()
  for(const [x,y,b,w] of [[747,617,708,8],[932,388,622,8],[630,782,937,8],[964,694,869,8],[1444,625,695,6],[1506,483,539,7],[1555,515,577,7]]){
    g.rect(x-w/2,y,w,b-y);g.rect(x-5,y,10,10)
  }
  g.clip('nonzero')
  g.drawImage(img,0,0,W,H)
  g.restore()
}

export function clockAndSign(g:C,t:number,time:string,temp:string,night:number){
  // Alexanderplatz world clock: a rotating 24 hour band with Berlin at the meridian.
  g.save()
  g.beginPath()
  g.moveTo(1169,528);g.quadraticCurveTo(1244,566,1318,528)
  g.lineTo(1318,553);g.quadraticCurveTo(1244,592,1169,553)
  g.closePath();g.clip()
  g.fillStyle='#311b36';g.fillRect(1168,525,152,55)
  const base=Math.floor(t),frac=t-base
  g.textAlign='center';g.textBaseline='middle'
  g.font='900 14px monospace'
  for(let k=-7;k<=7;k++){
    const phi=(k-frac)*Math.PI/12
    if(Math.abs(phi)>1.59)continue
    g.save()
    g.translate(1243+76*Math.sin(phi),558-19*(1-Math.cos(phi)))
    g.transform(Math.cos(phi),-.22*Math.sin(phi),0,1,0,0)
    g.fillStyle=k===0?'#d82d29':'#8c2c24'
    g.fillRect(-9,-12,18,24)
    g.fillStyle='#fff88b';g.fillText(String((base+k+24)%24),0,1)
    g.restore()
  }
  g.restore()
  g.save()
  g.translate(1555,370)
  g.transform(1,.44,0,1,0,0)
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffcf38'
  g.font='bold 14px monospace'
  if(night>.2){g.shadowColor='#ffad25';g.shadowBlur=4}
  g.fillText(temp+' '+time,0,0,73)
  g.restore()
}

export function fountain(g:C,t:number,night:number){
  g.save()
  g.fillStyle='#cfffff'
  for(let i=0;i<50;i++){
    const [x,y]=[[1089,303],[1123,283],[1157,332],[1175,268],[1239,302]][i%5]
    const u=(t*1.37+i*.271)%1
    g.globalAlpha=.35+.26*Math.cos(i+t*3)+.13*night
    g.fillRect(x+Math.round(19*Math.sin(i*4.38)),y+Math.floor(u*33),2,3)
  }
  g.fillStyle='#fff1ae';g.globalAlpha=night*(.78+.22*Math.sin(t*2))
  for(const [x,y] of [[274,15],[274,119],[286,405],[259,586]]){
    glow(g,x,y,10,'#ff3831',.9);g.fillRect(x-2,y-2,4,4)
  }
  g.restore()
}
