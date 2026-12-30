import { glow } from '../lighting'
import { illustrations, type SiteId } from './scenes'

// One reusable transparent canvas. Light sources are attached to the artwork,
// so dragging the scene also moves the lit windows and their reflections.
export function lightScene(canvas:HTMLCanvasElement, id:SiteId, art:HTMLCanvasElement) {
  canvas.width=art.width
  canvas.height=art.height
  const g=canvas.getContext('2d')!
  const lamp=(x:number,y:number,r:number)=>{
    glow(g,x,y,r,'#ffb74c',.68)
    g.fillStyle='#ffefac'
    g.fillRect(Math.round(x)-1,Math.round(y)-2,3,4)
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

  const scene=illustrations[id]
  // Preserve the artwork's window frames, light only small clusters of amber
  // glass in the built part of each composition. Vegetation remains dark.
  const source=art.getContext('2d')!.getImageData(0,0,art.width,art.height)
  const lit=g.createImageData(art.width,art.height)
  const maxY=id==='britz'||id==='tegel'?670:id==='tempelhof'?433:535
  for(let y=55;y<maxY;y++) for(let x=2;x<art.width-2;x++){
    // The wheat behind the windmill and gold foliage above the castle
    // have the same hue as a lit window. Exclude them spatially.
    if(id==='britz'&&(x>1070||(y<275&&x>455)))continue
    if(id==='koepenick'&&(x<408||x>1350))continue
    if(id==='spandau'&&(y>510||x<332))continue
    const i=4*(y*art.width+x),p=source.data
    if(p[i]<225||p[i+1]<130||p[i+1]>222||p[i+2]>91||!p[i+3]) continue
    if(p[i-8]>210&&p[i+8]>210&&p[i+1]-p[i+2]>108) {
      lit.data[i]=255
      lit.data[i+1]=184
      lit.data[i+2]=72
      lit.data[i+3]=155
    }
  }
  // Light through a few of the actual panes. Retain the source mullions.
  // Rectangles delimit pieces of glazing, never the whole building.
  const panes:Partial<Record<SiteId,number[][]>>={
    britz:[[849,296,19,30],[849,405,20,34],[749,605,27,48],[951,606,27,48],
      [679,593,16,34],[211,454,28,58],[273,316,18,28],[353,298,18,30]],
    koepenick:[[626,360,20,35],[687,427,20,35],[748,351,22,40],[805,422,19,36],
      [874,418,24,43],[951,344,33,51],[1028,333,20,37],[1107,398,21,34],
      [1198,320,20,36],[1198,389,20,36],[1253,314,20,35],[1312,306,18,35],
      [665,274,15,28],[952,218,18,33],[1124,248,14,24],[1274,230,14,24]],
    spandau:[[524,311,15,27],[527,425,24,37],[649,305,15,25],[945,366,19,29],
      [1006,274,17,26],[1072,285,15,25],[1117,391,16,28],[1186,411,15,27]],
    tegel:[[993,235,39,68],[1073,261,40,69],[1137,218,28,53],[1192,254,31,66],
      [1263,298,37,62],[1097,371,39,66]],
    tempelhof:[[946,81,39,17],[1000,77,51,17],[1048,75,29,17]],
  }
  const windows=panes[id]??[]
  for(const [cx,cy,w,h] of windows){
    for(let x=Math.round(cx-w/2);x<cx+w/2;x++)for(let y=Math.round(cy-h/2);y<cy+h/2;y++){
      const i=4*(y*art.width+x),p=source.data
      const blue=p[i+2]>p[i]+20&&p[i+2]>p[i+1]+4
      const dark=id==='britz'&&p[i]<55&&p[i+1]<53&&p[i+2]<65
      if((!blue&&!dark)||!p[i+3])continue
      const warmth=Math.max(0,1-Math.abs(x-cx)/w-Math.abs(y-cy)/h)
      lit.data[i]=255
      lit.data[i+1]=158+71*warmth
      lit.data[i+2]=58+86*warmth
      lit.data[i+3]=167+50*warmth
    }
  }
  g.putImageData(lit,0,0)
  for(const [x,y,w,h] of windows)glow(g,x,y,w*1.25,'#ffc156',.24,h/w*.87)
  if(id==='koepenick'){
    glow(g,897,100,61,'#ffb52e',.67,.88)
    glow(g,952,541,101,'#ffc05b',.48,.29)
    glow(g,1506,350,68,'#77dcff',.6,.53)
    for(const x of [615,752,876,948,1106,1191,1233]){
      glow(g,x,784-(x-880)*.11,19,'#ffba43',.49,3.8)
    }
  }
  if(id==='botanischer-garten'){
    for(const [x,y,r] of [[307,277,187],[616,275,116],[971,370,125],[1290,260,134]])
      glow(g,x,y,r,'#c6eb8e',.23,.84)
  }
  if(id==='britz')glow(g,844,679,97,'#ffb144',.5,.28)
  for(const [x,y] of scene.lights){
    lamp(x,y,46)
    glow(g,x,y+64,56,'#ffb644',.38,.47)
  }
  if(id==='spandau'){
    glow(g,581,108,66,'#ffb438',.58,.65)
    glow(g,1030,491,47,'#ffa834',.48,1.5)
  }
  if(id==='kulturbrauerei'){
    for(const [x,y] of [[839,118],[882,134],[931,142],[982,146],[1027,142],[1074,129],
      [1135,141],[1177,158],[1226,164],[1258,226],[1302,209],[1348,181],[68,315],
      [115,316],[158,316],[198,308],[232,298],[255,281]])lamp(x,y,18)
    glow(g,279,466,133,'#ffdad0',.18,.79)
    for(const x of [690,782,856])glow(g,x,349,69,'#ffaf3c',.48)
  }
  if(id==='marzahn'){
    for(const [x,y] of [[995,614],[1098,586],[1156,567],[1251,550]]){
      glow(g,x,y,18,'#ff943c',.62,2.4)
    }
  }
  if(id==='tempelhof')glow(g,1080,473,223,'#e1cc91',.27,.24)
  if(id==='charlottenburg') glow(g,836,693,163,'#38deff',.63,.43)
  if(id==='oberbaum') for(const x of [324,643,1084,1389]){
    glow(g,x,468,68,'#ffc347',.52)
    glow(g,x,756,19,'#ffb651',.47,5)
  }
}
