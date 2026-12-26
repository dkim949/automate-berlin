// A hand-composed illustration of the Tegeler See landing, not a navigational chart.
// Projected north-up map coordinates for the ground, oblique local coordinates
// for the boat and street furniture. Heights and object sizes are illustrative.
import { walk } from './walkers'

type Point = [number, number]
type Paint = string

export function drawTegel(canvas: HTMLCanvasElement) {
  canvas.width = 960
  canvas.height = 540
  const g = canvas.getContext('2d')!
  const { round, floor, sin, cos, sqrt } = Math
  const ink = '#18243e', dark = '#344462', blue = '#2256a0', china = '#a4b7ce'
  const white = '#fff8e4', sun = '#fffef3', coral = '#ec5134', gold = '#ffcb47'
  const wood = '#683c38', oak = '#ba7143', pine = '#ffce80'
  let seed = 1935
  const rand = () => ((seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296)
  const pick = (palette: string[]) => palette[floor(rand() * palette.length)]
  const at = (u: number, v: number, z = 0): Point =>
    [382 + (u+v)*.8, 309 + (v-u)*.32 - z]

  // Vertices of context.json water and the path immediately behind the quay,
  // relative to the pier anchor (432, 280.8) at 60 px per projected unit.
  // Refresh these together with the local map snapshot. The lower bank turns
  // back to the west just before the bottom of the illustrated area.
  const coast: Point[] = [[397.8,-15],[438,50.4],[473.4,127.8],[618.6,493.8],[539.4,601.8]]
  const path: Point[] = [[490,-15],[527,38],[516,55],[537,106],[582,235],[640,362],[685,473],[702,537]]
  function xAt(points: Point[], y: number) {
    const i = points.findIndex(([,py]) => py >= y)
    if(i < 0) return points[points.length-1][0]
    if(i === 0) return points[0][0]
    const [x0,y0]=points[i-1], [x1,y1]=points[i]
    return x0+(y-y0)*(x1-x0)/(y1-y0)
  }

  function block(c: Paint, x: number, y: number, w = 1, h = 1) {
    g.fillStyle = c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(c: Paint, [x, y]: Point, [x2, y2]: Point, w = 1) {
    const n = Math.ceil(Math.max(Math.abs(x2 - x), Math.abs(y2 - y), 1))
    g.fillStyle = c
    for (let i = 0; i <= n; i++)
      g.fillRect(round(x + (x2-x)*i/n), round(y + (y2-y)*i/n), w, w)
  }
  // Rasterize edges in whole pixels, including diagonal edges on the white railings.
  function poly(c: Paint, ...p: Point[]) {
    const ys = p.map(v => round(v[1]))
    const top = Math.max(0, Math.min(...ys)), end = Math.min(540, Math.max(...ys))
    g.fillStyle = c
    for (let y = top; y < end; y++) {
      const row = []
      for (let i = 0, j = p.length-1; i < p.length; j = i++) {
        const a = ys[i], b = ys[j]
        if ((a <= y) !== (b <= y)) row.push(round(p[i][0] + (p[j][0]-p[i][0])*(y-a)/(b-a)))
      }
      row.sort((a,b) => a-b)
      for (let i=1; i<row.length; i+=2) g.fillRect(row[i-1], y, row[i]-row[i-1], 1)
    }
  }
  function oval(c: Paint, x: number, y: number, rx: number, ry: number) {
    for (let j = -ry; j <= ry; j++) {
      const w = round(rx * sqrt(1 - (j / (ry + .25)) ** 2))
      block(c, x-w, y+j, 2*w+1)
    }
  }
  function deck(c: Paint, u: number, v: number, z: number, du: number, dv: number) {
    poly(c, at(u,v,z), at(u+du,v,z), at(u+du,v+dv,z), at(u,v+dv,z))
  }
  function box(u: number, v: number, z: number, du: number, dv: number, h: number,
               top: Paint, left: Paint, right: Paint) {
    const a=at(u,v,z), b=at(u,v+dv,z), d=at(u+du,v+dv,z)
    const A=at(u,v,z+h), B=at(u,v+dv,z+h), D=at(u+du,v+dv,z+h)
    poly(left,a,b,B,A)
    poly(right,b,d,D,B)
    poly(top,A,B,D,at(u+du,v,z+h))
  }
  function pole(u: number, v: number, low: number, high: number, width: number, c = ink) {
    const [x,y] = at(u,v,high)
    block(c,x-floor(width/2),y,width,high-low+1)
  }

  // Branches are irregular clusters with their own sunlit shoulders.
  const greens = [
    ['#122d36','#17423a','#336433','#70962b','#aac926','#e5e946','#fff6a2'],
    ['#162b41','#174536','#207046','#509638','#89bc29','#cddd43','#fff28d'],
    ['#28333d','#425132','#718024','#9aa323','#c9ca22','#ffdc4c','#fffab1']
  ]
  function tree(x: number, y: number, r: number) {
    const colors = greens[rand()<.18 ? 2 : floor(rand()*2)]
    const trunk = Math.max(2,round(r/7))
    block('#48333a',x-trunk/2,y-r*1.6,trunk,1.6*r)
    block('#ad6b46',x-trunk/2,y-r*1.5,round(trunk/3),1.5*r)
    for (let i = -1; i <= 1; i++)
      line('#362d30',[x,y-r*.36],[x+i*r*.71,y-r*1.34],round(trunk*.6))
    const cy = y-r*1.58
    oval(colors[0],x,cy,r,round(r*.96))
    for (let j = 0; j < 32; j++) {
      const a = j * 2.4, d = sqrt(rand()) * r*.94
      const cx = x+cos(a)*d, by = cy+sin(a)*d
      const s = Math.max(3,round(r*(.2+.22*rand())))
      const light = (cy-by+(.46*(x-cx)))/r
      const shade = Math.min(3,Math.max(0,round(1.6+light*1.5)))
      oval(colors[shade],cx,by,s,s)
      for (let k=0;k<s*5;k++) {
        const dx = (rand()*2-1)*s, dy = (rand()*2-1)*s
        if (dx*dx+dy*dy > s*s) continue
        const lit = shade + (dy+dx*.5 < 0 ? 1 : 0) + floor(rand()*2.2)
        block(colors[lit],cx+dx,by+dy,1+rand()*2,1+rand()*2)
      }
    }
  }

  function lake() {
    // Let the midtones converge on the projected water (#59b8c2).
    const water = ['#4099a9','#48a9b5','#53b7c2','#5cc1c6','#68cdd0']
    for (let y=0;y<540;y++) for (let x=0;x<960;) {
      const n = floor(rand()*18)+4
      const tone = 2+sin(x*.013+y*.022)*.65+sin(x*.023-y*.046)*.5+rand()*1.7-.85
      block(water[Math.max(0,Math.min(4,round(tone)))],x,y,n)
      x+=n
    }
    for (let i=0;i<4600;i++) {
      const x=rand()*960, y=rand()*540
      const glint=Math.abs(x-y*.74-546)<rand()*90
      block(glint ? '#cbfff4' : pick(['#74d9da','#85e2dc','#2c95a6','#2598aa']),x,y,1+rand()*10)
      if (glint && rand()<.1) block(sun,x,y-2,1,5)
    }
  }

  // Rasterize each hull once on the still-empty canvas. Keep reflections
  // separate so their phase follows the water instead of the mast.
  function sail(x:number, y:number, size:number, accent:string, dir:number, range:number) {
    const p = (a: number,b: number):Point => [36+a*size*dir,84+b*size]
    poly(ink,p(-35,-15),p(32,3),p(21,9),p(-28,-4))
    poly(white,p(-34,-15),p(34,3),p(24,7),p(-28,-6))
    poly(accent,p(-33,-12),p(27,4),p(23,5),p(-32,-9))
    line(ink,p(0,0),p(0,-83),2)
    poly(sun,p(-2,-80),p(-2,-10),p(-32,-19),p(-22,-45))
    poly(accent,p(-3,-63),p(-3,-53),p(-19,-50),p(-12,-63))
    poly(china,p(3,-76),p(31,-3),p(3,-9))
    poly(white,p(3,-76),p(26,-6),p(8,-10))
    poly(coral,p(0,-83),p(-13,-79),p(0,-77))
    const sprite=document.createElement('canvas')
    sprite.width=72
    sprite.height=96
    sprite.getContext('2d')!.drawImage(canvas,0,0,72,96,0,0,72,96)
    g.clearRect(0,0,72,96)
    return {sprite,x,y,size,dir,range}
  }

  function railing(u: number, v: number, z: number, length: number, height: number,
                   step: number, c: Paint, across = false) {
    const pt=(i:number,h:number) => at(u+(across?0:i),v+(across?i:0),z+h)
    for (let i=0;i<=length;i+=step) line(c,pt(i,0),pt(i,height))
    line(c,pt(0,height*.44),pt(length,height*.44))
    line(c,pt(0,height),pt(length,height))
  }

  function passengerBoat() {
    // Half-width stations taper the lower hull toward the bow.
    const stations = [[-162,0],[-151,13],[-134,24],[-114,29],[-92,31],[113,31],[130,26],[135,19],[135,-19]]
    function hull(edge: number[], z: number): Point {
      const inset=Math.max(0,21-z)
      return at(edge[0]*(1-inset*.004),edge[1]*(1-inset*.009),z)
    }
    for (let i=0;i<3800;i++) {
      const u=rand()*294-161, v=rand()*42+25
      const shade=v<38 ? pick(['#124058','#11596c','#19586e']) : pick(['#226f87','#3c94a7','#a9dcdb','#5db5c4'])
      block(shade,...at(u,v),2+rand()*8)
    }
    for (const [low,high,c] of [
      [0,3,'#102941'],[3,10,blue],[10,17,'#e1e5eb'],[17,20,ink],[20,23,white]
    ] as const) {
      for (let i=1;i<stations.length;i++) {
        const a=stations[i-1], b=stations[i]
        poly(c,hull(a,low),hull(b,low),hull(b,high),hull(a,high))
      }
    }
    const edge=stations.slice(1,-2)
    poly('#dfbb8a', ...stations.map(p=>hull(p,23)), ...edge.reverse().map(([u,v])=>at(u,-v,23)))
    line(sun,at(-110,-29,23),at(120,-29,23),2)
    for (let u=-108;u<=110;u+=10) {
      const [x,y]=at(u,29,14)
      block(dark,x,y,4,3)
      block(ink,x,y,3,2)
    }
    const [fx,fy]=at(123,-17,23)
    pole(123,-17,23,62,2)
    for (const [i,c] of [ink,coral,gold].entries())
      poly(c,[fx+2,fy-39+i*5],[fx+14,fy-41+i*5],[fx+24,fy-38+i*5],
        [fx+24,fy-33+i*5],[fx+14,fy-36+i*5],[fx+2,fy-34+i*5])

    // Glazed lower saloon and bridge with skylights.
    function cabin(u:number, v:number, z:number, w:number, d:number, h:number) {
      box(u,v,z,w,d,h,white,sun,'#d7e1eb')
      for (let i=3;i<w-7;i+=10) {
        box(u+i,v+d,z+4,8,1,h-8,ink,ink,'#1d3655')
        line('#598cb0',at(u+i+1,v+d+1,z+6),at(u+i+6,v+d+1,z+h-6),2)
        line('#4378a1',at(u+i,v+d+1,z+5),at(u+i+7,v+d+1,z+5))
      }
      for (let i=3;i<d-6;i+=9) {
        box(u-1,v+i,z+4,1,7,h-8,ink,'#36516d',dark)
        line('#acd7df',at(u-1,v+i+2,z+h-6),at(u-1,v+i+5,z+6))
      }
      box(u-2,v-2,z+h,w+4,d+4,3,sun,'#dde4e3','#8798b5')
    }
    cabin(-110,-24,23,213,48,20)
    railing(-107,-25,46,207,9,10,dark)
    for (let i=0;i<10;i++) for (const v of [-16,-8,6,14]) {
      box(-44+i*14,v,46,5,6,3,'#9ccde7',blue,'#2065ad')
      box(-40+i*14,v,47,1,6,4,'#b1dae6','#477dae',blue)
    }
    cabin(-102,-16,46,39,32,17)
    box(-96,-12,66,23,18,2,china,white,dark)
    pole(-84,-4,68,95,2,dark)
    line(ink,at(-84,-11,84),at(-84,3,84),2)
    block(coral,...at(-84,-4,95),3,3)
    line('#607483',at(-84,-4,92),at(-135,0,29))
    // Sunshade with a scalloped edge and a small cream-and-navy funnel.
    for (const v of [-20,20]) for (let u=20;u<=94;u+=18) pole(u,v,46,64,2,white)
    for (let u=16;u<97;u+=6) {
      const red=(u-16)%12===0
      box(u,-22,62,6,44,3,red?'#ff7651':sun,red?coral:white,red?'#be3a34':china)
    }
    const [x,y]=at(-13,0,46)
    oval('#9aadc2',x,y,13,5)
    for (const [offset,h,c] of [[0,18,white],[18,10,coral],[28,6,dark]] as const) {
      block(c,x-10,y-offset-h,20,h)
      block('#24386b44',x+3,y-offset-h,7,h)
      oval(c,x,y-offset-h,10,4)
    }
    oval(ink,x,y-34,8,3)
    railing(-109,26,46,212,9,10,dark)
    line(white,at(-109,26,56),at(103,26,56))
    railing(103,-25,46,50,9,10,dark,true)
    railing(-111,29,23,231,10,10,china)
    line(sun,at(-111,29,33),at(120,29,33),2)
    for (let i=0;i<4;i++) {
      const a=stations[i], b=stations[i+1]
      line(dark,hull(a,32),hull(b,32))
      line(dark,hull(a,23),hull(a,32))
      line(white,at(a[0],-a[1],32),at(b[0],-b[1],32))
    }
    for (const u of [-100,-50,12,76,108]) {
      const [x,y]=at(u,31,16)
      oval(ink,x,y,4,5)
      oval('#7893ae',x,y,2,3)
      oval(ink,x,y,1,2)
    }
    for (const u of [-93,-27,34,89]) {
      const [x,y]=at(u,26,54)
      oval(coral,x,y,5,5)
      block(white,x-1,y-5,3,11)
      block(white,x-5,y-1,11,3)
      oval(dark,x,y,3,3)
    }
  }

  function jetty() {
    // The pier meets the new bank directly. Leave the landward end open.
    deck('#1a6775',-150,46,0,294,42)
    for (let u=-150;u<=138;u+=24) pole(u,76,0,14,5)
    box(-152,40,9,294,38,7,oak,wood,'#603e37')
    for(let i=0;i<98;i++) deck(pick([oak,'#eaa563','#edae6c','#e4a46b']),-152+i*3,40,16,2.4,38)
    line('#ffdda3',at(-152,78,16),at(142,78,16),2)
    for (const u of [-149,-108,53,134]) {
      pole(u,40,0,32,5,ink)
      pole(u-1,40,18,31,2,dark)
      oval(white,...at(u,40,32),3,1)
    }
    line(wood,at(-131,22,25),at(-149,40,29))
    line(wood,at(121,23,25),at(134,40,29))
    box(-38,30,17,26,13,5,china,white,dark)
    for (const u of [-38,-12]) railing(u,30,22,14,8,7,china,true)
    railing(-152,41,16,36,13,9,dark,true)
    railing(-151,76,16,290,13,9,dark)
    line(white,at(-151,76,30),at(139,76,30),2)
    for (let i=-151;i<=139;i+=18) {
      pole(i,76,0,31,4,dark)
      block(white,...at(i-2,76,31),4,2)
    }
    for (const u of [-121,72]) {
      const [x,y]=at(u,77,21)
      oval(coral,x,y,6,6)
      block(white,x-1,y-6,3,13)
      block(white,x-6,y-1,13,3)
      oval(wood,x,y,3,3)
    }
  }

  function lamp(u: number, v: number, z: number) {
    const [x,y]=at(u,v,z)
    line('#4f435c55',[x,y],[x+24,y+9],2)
    pole(u,v,z,z+6,6)
    pole(u,v,z+4,z+36,3)
    pole(u-1,v,z+6,z+32,1,'#64667b')
    block(ink,x-4,y-44,9,10)
    block(white,x-3,y-43,3,7)
    block('#ffd579',x+1,y-43,2,7)
    block(dark,x-5,y-45,11,2)
    block(ink,x-3,y-47,7,2)
    block(ink,x,y-50,1,3)
  }
  function bench(u: number,v: number,z: number) {
    deck('#745c6255',u+5,v,z,25,11)
    for (const i of [u,u+21]) {
      box(i,v,z,2,8,5,dark,ink,dark)
      pole(i,v+8,z+4,z+12,2)
    }
    box(u-2,v,z+5,27,8,2,pine,wood,wood)
    for (const h of [8,11]) box(u-2,v+7,z+h,27,2,2,oak,wood,wood)
  }
  function planter(u: number,v: number,z: number) {
    box(u,v,z,26,9,6,white,'#cd9272','#986759')
    deck('#485d28',u+1,v+1,z+6,24,7)
    for (let i=0;i<80;i++) {
      const [x,y]=at(u+2+rand()*22,v+rand()*7,z+5+rand()*5)
      block(pick(['#48722c','#608227','#9eaf35']),x,y,3,3)
      if (i%2) block(pick(['#e34957','#ff8a86','#fff2c4']),x,y-2,2,2)
    }
  }

  // Use the projected street geometry to keep the promenade continuous, then
  // fade its paving into the street. Paint foliage afterwards for crisp crowns.
  function promenade() {
    for(let y=0;y<540;y++) {
      const bank=round(xAt(coast,y)), walk=round(xAt(path,y))
      block('#258490',bank-12-rand()*12,y,19)
      block('#145665',bank-4-rand()*6,y,10)
      block('#99614e',bank,y,5)
      block('#e8b88b',bank+4,y,walk-bank+18)
      for(let x=bank+6;x<walk+11;x+=10) {
        const shift=(y%12<6?5:0)
        if(y%6!==0) block(pick(['#ffdfb6','#fbd5ac','#f6d2b0','#ffdfbf']),x+shift,y,9)
      }
      block(white,bank+4,y,3)
      block('#95ac42',walk+11,y,960-walk)
      for(let x=walk+13;x<walk+145;x+=2+rand()*7)
        block(pick(['#adc343','#5f7c28','#9cac40','#a1b541']),x,y,1+rand()*4)
      block('#d69271',walk-10,y,21)
      block('#ffe2bc',walk-8,y,17)
      if(y%6===0) block('#efd1ac',walk-8,y,17)
      if(y<244 || y>294) {
        block(ink,bank+7,y-14,2)
        block(ink,bank+7,y-9)
        if(y%8===0) block(dark,bank+7,y-14,1,14)
        if(y%32===0) {
          block('#92604e',bank+6,y-16,5,16)
          block(white,bank+5,y-17,6,3)
        }
      }
    }
    // Fade only the ground. Stepped clusters of ripples and grass replace
    // the rectangular boundary without blurring the actual bank.
    g.save()
    g.globalCompositeOperation='destination-out'
    g.fillStyle='#000'
    for(let y=0;y<540;y+=4) {
      const west=18+92*((y-270)/270)**2+15*sin(y/20)+12*cos(y/49)
      const east=xAt(path,y)+142+18*sin(y/23)
      const bank=xAt(coast,y)
      for(let x=0;x<960;x+=8) {
        // Continue the quay and paving almost to the native streets. Dissolve
        // the wider lake in uneven bands farther back from the two ends.
        const water=Math.max(0,Math.min(1,(bank-x-20)/175))
        const end=Math.min(y,536-y)
        const scallop=water*(23+12*sin(x/31)+6*cos(x/9))
        const d=Math.min((x-west)/183,(east-x)/100,(end-scallop)/(54+78*water))
        const t=Math.max(0,Math.min(1,d))
        const opacity=t*t*(3-2*t)+(rand()-.5)*t*(1-t)*.65
        g.globalAlpha=Math.min(1,Math.max(0,1-opacity))
        g.fillRect(x,y,8,4)
      }
    }
    g.restore()
  }

  function promenadeDetails() {
    // Each object uses the same isometric axes as the boat at a point on
    // the north-up quay. Leave a gap to access the dock.
    function ground(x:number,y:number): Point {
      const a=(x-382)/1.6, b=(y-309)/.64
      return [a-b,a+b]
    }
    for (const y of [114,172,226,328,388,448]) {
      const edge=xAt(coast,y)
      lamp(...ground(edge+12,y),0)
      planter(...ground(edge+16,y+17),0)
      if(y!==226) bench(...ground(edge+18,y+28),0)
    }
    function terrace(u:number,v:number,i:number) {
      const [x,y]=at(u,v,16)
      oval('#83695166',x+12,y+6,18,7)
      pole(u,v,16,43,2,wood)
      oval(white,x,y-7,10,4)
      for(const [a,b] of [[-13,1],[9,4],[-3,8]]) {
        block(wood,x+a,y+b-7,6,7)
        block(pine,x+a,y+b-8,6,3)
      }
      for(let j=0;j<8;j++) {
        const rim=(k:number):Point => [x+cos(k*Math.PI/4)*24,y-25+sin(k*Math.PI/4)*10]
        poly(j%2?(i%2?coral:'#fcc474'):white,[x,y-38],rim(j),rim(j+1))
        line('#bb7753',rim(j),rim(j+1),2)
      }
      block(wood,x-1,y-39,3,3)
    }
    for(let i=0;i<3;i++) {
      const y=275+i*36
      terrace(...ground(xAt(path,y)+46,y),i)
    }
    for(const y of [103,145,194,238,270,314,361,401,443,481]) {
      const x=xAt(path,y)+25, r=round(14+rand()*9)
      oval('#30412366',x+6,y+3,r,7)
      tree(x,y,r)
    }
    // Taper the avenue with smaller crowns at the two street junctions.
    for(const y of [64,78,498,514]) tree(xAt(path,y)+22,y,11)
    for(const y of [137,165,191,219,375,401,432,457]) {
      const x=xAt(path,y)-31
      oval('#54456544',x+7,y+3,19,7)
      tree(x,y,round(10+rand()*5))
    }
  }

  const sails=[
    sail(307,151,.75,'#2754aa',1,34),
    sail(213,215,.54,'#ffb634',1,29),
    sail(173,352,.82,'#e85631',-1,39),
    sail(445,455,.84,'#2754aa',-1,62),
  ]
  lake()
  promenade()
  // Swans and silvery trails on the open water to either side of the boat.
  for (const [x,y] of [[233,421],[250,409],[264,417],[380,164],[401,173]]) {
    oval('#196e7d',x,y+2,7,2)
    oval(white,x,y,6,3)
    block(sun,x-5,y-7,2,7)
    block(sun,x-6,y-8,3,3)
    block(coral,x-8,y-7,2)
    block('#a0ecea',x+6,y-1,8)
    block('#b0e8e4',x+8,y+2,11)
  }
  passengerBoat()
  jetty()
  promenadeDetails()

  // Two short walks share the lakeside lane on opposite sides of the
  // entrance. The third visitor follows the continuous lane by the trees.
  function lane(offset:number, start:number, end:number): Point[] {
    const bends=path.filter(([,y])=>y>start && y<end).map(([,y])=>y)
    return [start,...bends,end].map(y=>[xAt(path,y)+offset,y])
  }
  const north=walk(6,21,5,...lane(-5,76,240))
  const south=walk(12,21,7,...lane(-5,278,438))
  const avenue=walk(2,21,14,...lane(5,80,440))
  // Keep feet on the center planks behind the front rail at v=76.
  const pier=walk(1,19,12,at(-92,51,16),at(128,51,16))
  return (ctx:CanvasRenderingContext2D, seconds:number, night:boolean, sky?:string)=>{
    ctx.save()
    ctx.imageSmoothingEnabled=false
    for(const [i,boat] of sails.entries()) {
      // These short, staggered reaches leave both the ferry and the swans clear.
      const {size,dir,sprite}=boat
      const phase=seconds*(.134+.014*i)+i*2.1
      const drift=boat.range*sin(phase)
      const x=round(boat.x+drift)
      const y=round(boat.y+drift*.19*dir+1.3*sin(seconds*1.9+i))
      const forward=cos(phase)>=0?1:-1
      for(let j=0;j<57;j++) {
        const u=(j*31%57-28)*size
        const wave=seconds*2.4+i+j*.75
        ctx.fillStyle=j%4?'#b8faf09c':'#26698b94'
        ctx.fillRect(x+round(u+sin(wave)*3),y+round(u*dir*.24+(j*19%23)*size+cos(wave)),2+j%5,1)
      }
      ctx.globalAlpha=Math.abs(cos(phase))*.8
      ctx.fillStyle='#ddfffb'
      for(let j=0;j<14;j++) {
        const d=19+(j*2+seconds*7)%28
        ctx.fillRect(x-round(d*forward*size),y+round((5-d*.21*dir*forward+sin(j*3)*4)*size),3+j%3,1)
      }
      ctx.globalAlpha=1
      ctx.drawImage(sprite,x-36,y-84)
      if(night) {
        ctx.fillStyle='#fff4be'
        ctx.fillRect(x,y-round(83*size),2,2)
      }
    }

    north(ctx,seconds)
    if(!night && sky!=='rain') south(ctx,seconds)
    avenue(ctx,seconds)
    pier(ctx,seconds)
    ctx.restore()
  }
}
