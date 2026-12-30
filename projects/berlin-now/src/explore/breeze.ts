import type { SiteId } from './scenes'
import { airflow, type WeatherEffect } from './conditions'
import { clamp } from './camera'

type Pen=CanvasRenderingContext2D
const {round,sin,cos,abs}=Math

// Replace the painted fabric only. Sample the water and runway once from
// immediately beside the pole. Keep both poles and their fixtures in place.
export function windCloth(id:SiteId,art:HTMLCanvasElement) {
  if(id!=='tegel'&&id!=='tempelhof')return
  const flag=id==='tegel',g=art.getContext('2d')!
  g.save()
  const mask=flag?'M391 495L448 518V576L391 551Z':
    'M1465 387L1491 387L1522 397Q1561 414 1567 436L1559 446L1525 431L1466 421Z'
  g.clip(new Path2D(mask))
  if(flag)g.drawImage(art,455,495,59,84,391,495,59,84)
  else g.drawImage(art,1516,400,110,60,1465,387,110,60)
  g.restore()
  return (g:Pen,t:number,fx:WeatherEffect)=>{
    const {east,south}=airflow(fx,t)
    const wind=clamp(Math.hypot(east,south)/55,.08,1)
    const rate=3.1+Math.min(fx.speed,55)*.084
    g.save()
    g.translate(flag?390:1465,flag?496:405)
    g.scale(east<0?-1:1,1)
    const length=round((flag?59:96)*(.7+.3*wind)*(.74+.26*abs(east)/(Math.hypot(east,south)||1)))
    for(let i=0;i<length;i++){
      const u=i/length,ripple=u*9-t*rate
      const lift=(flag?19:35)*(1-wind)+south*.19
      const y=round((flag?lift*u:lift*u*u)+(4+3*wind)*u*sin(ripple))
      const light=cos(ripple)
      if(flag){
        const h=round(17-u*1.6)
        g.fillStyle='#19273b'
        g.fillRect(i,y,1,h*3+2)
        for(const [j,color] of ['#131725','#ed2923','#ffcc1e'].entries()){
          g.fillStyle=color
          g.fillRect(i,y+1+j*h,1,h)
        }
        g.fillStyle=light<0?'#142337':'#fff'
        g.globalAlpha=abs(light)*.19
        g.fillRect(i,y+1,1,h*3)
        g.globalAlpha=1
      }else{
        const h=round(16-10*u)
        g.fillStyle='#704238'
        g.fillRect(i,y-h-1,1,2*h+2)
        g.fillStyle=Math.floor(u*7)%2?'#fff5dc':'#d52918'
        g.fillRect(i,y-h,1,2*h)
        g.fillStyle='#fff9'
        g.fillRect(i,y-h+2,1,2)
        g.fillStyle='#5e253e42'
        g.fillRect(i,y+h*.32,1,h*.68)
      }
    }
    if(!flag){
      g.fillStyle='#ab241c'
      g.strokeStyle='#5d2f3c'
      g.lineWidth=2
      g.beginPath()
      g.ellipse(4,0,6,16,.11,0,Math.PI*2)
      g.fill()
      g.stroke()
    }
    g.restore()
  }
}
