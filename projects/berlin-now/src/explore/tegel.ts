// A hand-composed illustration of the Tegeler See landing, not a navigational chart.
// Distances along the quay (u), inland (v) and above the lake (z) share one projection.
type Point = [number, number]
type Paint = string

export function drawTegel(canvas: HTMLCanvasElement): void {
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
  const at = (u: number, v: number, z = 0): Point => [440 + u + v, 279 + (v - u) * .4 - z]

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
    const water = ['#378fa2','#3b9eb1','#41afbd','#50c2c7','#60cbd0']
    for (let y=0;y<540;y++) for (let x=0;x<960;) {
      const n = floor(rand()*18)+4
      const tone = 2+sin(x*.013+y*.022)*.65+sin(x*.023-y*.046)*.5+rand()*1.7-.85
      block(water[round(tone)],x,y,n)
      x+=n
    }
    for (let i=0;i<4600;i++) {
      const x=rand()*960, y=rand()*540
      const glint=Math.abs(x-y*.74-546)<rand()*90
      block(glint ? '#cbfff4' : pick(['#74d9da','#85e2dc','#2c95a6','#2598aa']),x,y,1+rand()*10)
      if (glint && rand()<.1) block(sun,x,y-2,1,5)
    }
    // Wooded bank and reflected treetops beyond the channel.
    const bank = (x: number) => 172 - x*.52 + 14*sin(x/62) + 6*sin(x/24)
    for (let x=0;x<440;x++) {
      const y=bank(x)
      block('#24767c',x,0,1,y+30+sin(x*.6)*5+rand()*7)
      block('#1d4d55',x,0,1,y+rand()*17)
      block('#53633a',x,0,1,y)
      block('#d3b16c',x,y-2,2,2)
    }
    for (let i=0;i<2100;i++) {
      const x=rand()*440
      block(pick(['#479889','#489a9d','#65c5bd','#185266']),x,bank(x)+rand()*48,rand()*12)
    }
    for (let j=4;j>=0;j--) for (let x=425;x>=-35;x-=16+rand()*14) {
      const y=bank(x)-j*29
      if(y>0) tree(x,y,round(13+rand()*14))
    }
  }

  function sail(x: number, y: number, size: number, accent: string, dir = 1) {
    const p = (a: number,b: number):Point => [x+a*size*dir,y+b*size]
    for (let i=0;i<130;i++) {
      const px=rand()*50-25
      block(pick(['#258593','#8fdbdb','#82c7d2','#cef4df']),...p(px,rand()*24+px*.26),1+rand()*size*6)
    }
    poly(ink,p(-35,-15),p(32,3),p(21,9),p(-28,-4))
    poly(white,p(-34,-15),p(34,3),p(24,7),p(-28,-6))
    poly(accent,p(-33,-12),p(27,4),p(23,5),p(-32,-9))
    line(ink,p(0,0),p(0,-83),2)
    poly(sun,p(-2,-80),p(-2,-10),p(-32,-19),p(-22,-45))
    poly(accent,p(-3,-63),p(-3,-53),p(-19,-50),p(-12,-63))
    poly(china,p(3,-76),p(31,-3),p(3,-9))
    poly(white,p(3,-76),p(26,-6),p(8,-10))
    poly(coral,p(0,-83),p(-13,-79),p(0,-77))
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
    // Landing and link bridge. The small gap under the planks stays visible.
    deck('#1a6775',-150,46,0,294,42)
    deck('#196771',-29,73,0,61,83)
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
    for (const u of [-152,138]) railing(u,41,16,36,13,9,dark,true)
    railing(-151,76,16,126,13,9,dark)
    railing(25,76,16,114,13,9,dark)
    for (const [a,b] of [[-151,-25],[25,139]]) {
      line(white,at(a,76,30),at(b,76,30),2)
      for (let i=a;i<=b;i+=18) {
        pole(i,76,0,31,4,dark)
        block(white,...at(i-2,76,31),4,2)
      }
    }
    box(-25,78,10,50,78,6,pine,wood,wood)
    for(let i=78;i<=153;i+=3) deck(pick([oak,'#e3a165','#d39964']),-25,i,16,50,2)
    for (const u of [-25,25]) {
      railing(u,78,16,78,14,6,dark,true)
      line(white,at(u,78,31),at(u,156,31),2)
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

  function promenade() {
    // Granite quay, gently stepped terraces and alternating rows of paving.
    box(-640,155,0,1150,480,16,'#e6bb99','#af7362','#99614e')
    for(let v=155;v<410;v+=10) for(let u=-640;u<505;u+=16) {
      const x=u+v
      if (x < -485 || x > 540 || 279+(v-u)*.4>580) continue
      deck(pick(['#ffdfb6','#fbd5ac','#f6d2b0','#ffdfbf']),u+((v-155)%20?8:0),v,16,15,9)
    }
    for(const v of [155,220,224,228,232]) {
      deck(v===155?white:'#af8178',-640,v,16,1150,3)
      line(white,at(-640,v,17),at(510,v,17))
    }
    for (const [a,b] of [[-500,-26],[26,460]]) {
      railing(a,157,16,b-a,12,8,dark)
      for(let u=a;u<=b;u+=32) {
        box(u-2,155,16,4,4,13,white,'#ad8472','#986859')
        deck('#58496344',u,157,16,2,10)
      }
    }
    // Ground shadows go down before the objects so adjacent crowns overlap.
    for(let u=295;u>=-385;u-=85) {
      if (Math.abs(u)<52) continue
      const [x,y]=at(u,211,16)
      oval('#54456544',x+21,y+6,45,17)
      for (let i=0;i<60;i++)
        oval('#5c486226',x+21+rand()*80-40,y+rand()*28-8,round(3+rand()*8),3)
    }
    for (let u=282;u>=-430;u-=74) {
      if(Math.abs(u)>34) {
        lamp(u,164,16)
        bench(u-32,172,16)
        planter(u+5,162,16)
      }
    }
    for(let u=295;u>=-385;u-=85) {
      if (Math.abs(u)<52) continue
      box(u-12,198,16,25,25,4,white,'#cb9277','#a36455')
      deck('#768732',u-10,200,20,21,21)
      tree(...at(u,211,20),round(21+rand()*8))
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
    for (let i=0;i<4;i++) terrace(125-i*54,256,i)
    deck('#849e35',-620,291,16,930,106)
    for (let i=0;i<9500;i++) {
      const pos=at(300-rand()*640,293+rand()*102,16)
      block(pick(['#adc343','#5f7c28','#9cac40','#a1b541']),...pos,1+rand()*4,1+rand()*2)
    }
    for (let v=315;v<392;v+=38) for(let u=155;u>=-315;u-=48) {
      if (Math.abs(u+14)<94) continue
      tree(...at(u+rand()*18,v,16),round(19+rand()*14))
    }
    // A break in the trees keeps the way from the cafe to the landing open.
    deck('#f6d2b0',-38,291,16,52,108)
    for (let v=291;v<398;v+=7) line('#ddb494',at(-38,v,16),at(14,v,16))
    for (let u=-38;u<=14;u+=13) line('#ddb494',at(u,291,16),at(u,398,16))
    for (const v of [315,348,382]) {
      lamp(-39,v,16)
      tree(...at(39,v,16),round(20+rand()*15))
      tree(...at(-86,v,16),round(22+rand()*14))
    }
    for (let u=-150;u>=-340;u-=36) tree(...at(u,399,16),round(24+rand()*19))
    tree(...at(-317,307,16),29)
    tree(...at(-370,300,16),39)
    cafe()
    for (let i=0;i<4;i++) terrace(-170,414+i*44,i+1)
    for (let u=18;u>=-200;u-=43) tree(...at(u,562,16),round(32+rand()*15))
  }

  function cafe() {
    // Brick eaves, overlapping rows of pantiles and a pair of roof lanterns.
    const u=-144, v=415, w=232, d=86
    box(u,v,16,w,d,52,'#ae5843','#ffe4b9','#d6a187')
    for (let i=5;i<w-9;i+=16) {
      box(u+i,v+d,22,12,2,34,white,wood,'#ffe7c0')
      box(u+i+1,v+d+2,24,10,1,30,china,ink,'#254364')
      line('#c4dccb',at(u+i+5,v+d+3,24),at(u+i+5,v+d+3,53))
      for (const z of [30,39,48]) line('#b8c5c6',at(u+i+1,v+d+3,z),at(u+i+10,v+d+3,z))
      box(u+i-1,v+d,21,14,4,3,white,'#ba7860','#a96f54')
    }
    for (let i=6;i<d-8;i+=16) {
      box(u-2,v+i,23,2,12,33,white,'#fff5d5','#ae715c')
      box(u-3,v+i+1,25,1,10,29,dark,'#37506b',ink)
      line(white,at(u-3,v+i+6,25),at(u-3,v+i+6,54))
      for(const z of [34,43]) line(white,at(u-3,v+i+1,z),at(u-3,v+i+11,z))
    }
    box(u-3,v-3,62,w+6,d+6,4,wood,'#ac6250','#75434a')
    poly('#ffdeb5',at(u,v,65),at(u,v+43,95),at(u,v+86,65))
    for(const dir of [-1,1]) {
      for(let j=0;j<12;j++) for(let i=0;i<47;i++) {
        const a=u+i*5-2,b=v+43+dir*j*4
        const tile=at(a,b,95-j*2.5), next=at(a+5,b,95-j*2.5)
        const c=dir===1 ? pick(['#c64f36','#d06942','#ca5836','#d85f41']) : '#ec7948'
        poly(c,tile,next,at(a+5,b+dir*4.5,92-j*2.5),at(a,b+dir*4.5,92-j*2.5))
        line('#f88d5e',tile,at(a,b+dir*4.5,92-j*2.5))
      }
      line('#f59b6c',at(u-2,v+43,95),at(u-2,v+43+dir*47,65),2)
    }
    line('#ffac75',at(u-1,v+43,96),at(u+w,v+43,96),3)
    for (const i of [25,118,190]) {
      box(u+i,v+46,83,10,12,24,'#c87357','#ffd699','#a65e4b')
      box(u+i-1,v+45,105,12,14,3,white,'#e7ae80',wood)
      deck(dark,u+i+1,v+47,108,8,10)
    }
    for(const i of [52,84,144,210]) {
      box(u+i,v+57,75,18,14,13,'#4c687f','#7998a8',dark)
      for (const k of [1,9]) box(u+i+k,v+71,77,7,1,9,white,white,'#b9dbe3')
      box(u+i-2,v+55,88,22,19,3,'#7295a7',dark,ink)
    }
  }

  lake()
  sail(857,58,.55,coral,-1)
  sail(742,168,1.12,'#2754aa')
  sail(493,98,.62,'#ffb634')
  sail(123,277,.82,'#e85631',-1)
  sail(47,415,.6,'#2c67b3')
  // Swans and silvery trails on the open water to either side of the boat.
  for (const [x,y] of [[208,343],[225,331],[239,339],[659,93],[685,103]]) {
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
  promenade()
}
