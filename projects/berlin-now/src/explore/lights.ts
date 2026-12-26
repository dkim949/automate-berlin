import { glow } from '../lighting'
import type { WeatherPlace } from '../weather'

// One reusable transparent canvas. Light sources are attached to the artwork,
// so dragging the scene also moves the lit windows and their reflections.
export function lightScene(canvas:HTMLCanvasElement, id:WeatherPlace, art:HTMLCanvasElement) {
  canvas.width=art.width
  canvas.height=art.height
  const g=canvas.getContext('2d')!
  const lamp=(x:number,y:number,r:number)=>{
    glow(g,x,y,r,'#ffb74c',.68)
    g.fillStyle='#ffefac'
    g.fillRect(Math.round(x)-1,Math.round(y)-2,3,4)
  }
  if(id==='tegel') {
    for(const [x,y] of [[479,74],[503,132],[524,186],[565,288],[589,348],[612,408]]) {
      lamp(x,y,20)
      glow(g,x+1,y+39,19,'#ffbc47',.52,.38)
    }
    for(let i=0;i<20;i++) {
      const u=-104+i*10
      const x=382+(u+25)*.8, y=309+(25-u)*.32-33
      lamp(x,y,7)
      glow(g,x+27,y+51,5,'#ffbc47',.46,3)
    }
    return
  }
  if(id==='alexanderplatz') {
    // The station canopy and fountain in the C study use their own perspective.
    // Restrict warm light to amber shop windows and the station's glazing.
    const windows=art.getContext('2d')!.getImageData(0,0,art.width,art.height)
    const pixels=windows.data
    const light=g.createImageData(art.width,art.height)
    for(let i=0;i<pixels.length;i+=4) {
      const x=(i/4)%art.width, y=Math.floor(i/4/art.width)
      const red=pixels[i],green=pixels[i+1],blue=pixels[i+2]
      if(!pixels[i+3]) continue
      const station=x>385 && x<853 && y>x*.93-127 && y<x*.93-35
      const tower=x>230 && x<382 && y>272 && y<312
      const clock=x>1159 && x<1247 && y>640 && y<666
      const offices=(x>1008 && x<1340 && y<239 && y<x*.84-762) ||
        (x>935 && x<1013 && y>190 && y<285) || (x>1350 && y>807)
      if((station || tower || clock || offices) && red>220 && green>124 && green<221 && blue<86) {
        light.data.set([255,193,78,174],i)
      } else if(x>385 && x<970 && y>x*.86-276 && y<x*.86-156 &&
                blue>green+28 && green>red+20 && red>68 && red<170) {
        light.data.set([98,210,249,110],i)
      }
    }
    g.putImageData(light,0,0)
    for(const [x,y] of [[53,519],[166,596],[867,367],[1010,324],[1133,498],
      [1268,267],[1320,405],[1394,349],[1473,182],[1330,614],[1110,672]]) {
      lamp(x,y,31)
      glow(g,x,y+45,38,'#ffb856',.34,.4)
    }
    for(const [x,y] of [[305,293],[1202,655],[917,646]]) glow(g,x,y,53,'#ffbc47',.52,.48)
    glow(g,1100,355,85,'#5cf9ff',.52,.55)
    return
  }

  // Tint only glass pixels so the stonework, frames and flags stay sharp.
  const palace=id==='charlottenburg'
  const top=300+(palace?154:90), height=palace?135:113
  const source=art.getContext('2d')!.getImageData(0,top,960,height)
  const lit=g.createImageData(960,height)
  const glass=palace ? new Set([0x4887a4,0x356280,0x476788,0x638aa0,0xa8decd]) :
    new Set([0x84b2bd,0x89b3ba,0x8ba0a2,0x64b3cb,0x41748c])
  for(let i=0;i<source.data.length;i+=4) {
    const d=source.data
    if(!glass.has((d[i]<<16)+(d[i+1]<<8)+d[i+2])) continue
    const x=(i/4)%960,y=Math.floor(i/3840)
    if((Math.floor(x/24)+Math.floor(y/41)*5)%7===0) continue
    lit.data.set([255,191+(x%3)*20,120,225],i)
  }
  g.putImageData(lit,0,top)
  g.translate(0,300)
  if(palace) {
    for(const x of [458,480,502]) glow(g,x,282,29,'#ffc347',.5,1.3)
    for(const x of [357,603,314,646]) glow(g,x,280,28,'#ffb338',.49,1.8)
    glow(g,480,405,76,'#65f2ff',.54,.5)
    glow(g,480,375,20,'#a4ffff',.48,2.4)
    glow(g,480,70,26,'#ffcb41',.45)
  } else {
    for(const x of [88,168,315,606,766,850]) lamp(x,150-26*((x-461)/371)**2,17)
    glow(g,355,72,8,'#ff5241',.84)
    for(let i=0;i<84;i++){
      const x=(i*173)%960, y=(i*67)%327-280
      g.fillStyle=i%3?'#dceeff99':'#ffffde'
      g.fillRect(x,y,1+i%2,1+i%2)
    }
  }
}
