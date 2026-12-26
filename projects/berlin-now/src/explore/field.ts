// An illustrated view over Tempelhofer Feld. The former airfield is the
// geographic anchor. The depth, sightlines and aircraft are artistic.
type Point = [number, number]

export function drawField(canvas: HTMLCanvasElement): void {
  canvas.width = 960
  canvas.height = 1140
  const g = canvas.getContext('2d')!
  // Preserve the landscape composition and extend it for portrait screens.
  g.translate(0,300)
  const { round, floor, sqrt, cos, sin, PI } = Math
  const ink = '#202d49', slate = '#3e516b', sand = '#f6d499', sun = '#fffce3'
  const red = '#f34232', gold = '#ffcb28', blue = '#156cbc', teal = '#0a978d'
  const grass = '#98bc44', flesh = '#ffb678', shadow = '#37444466'
  let seed = 1936
  const rand = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  const pick = (colors: string[]) => colors[floor(rand()*colors.length)]
  function rect(c:string, x:number, y:number, w=1, h=1) {
    g.fillStyle=c
    g.fillRect(round(x), round(y), round(w), round(h))
  }
  function line(c:string, x:number, y:number, u:number, v:number, w=1) {
    const n=Math.max(1,Math.ceil(Math.max(Math.abs(x-u),Math.abs(y-v))))
    for(let i=0;i<=n;i++) rect(c,x+(u-x)*i/n,y+(v-y)*i/n,w,w)
  }
  function oval(c:string,x:number,y:number,rx:number,ry:number) {
    for(let j=-ry;j<=ry;j++) {
      const r=round(rx*sqrt(1-(j/(ry+.25))**2))
      rect(c,x-r,y+j,2*r+1)
    }
  }
  function poly(c:string,...points:Point[]) {
    const yy=points.map(p=>p[1])
    for(let y=Math.ceil(Math.min(...yy));y<Math.max(...yy);y++){
      const xs:number[]=[]
      points.forEach(([a,b],i)=>{
        const [u,v]=points[(i+1)%points.length]
        if((b<=y)!==(v<=y)) xs.push(round(a+(u-a)*(y-b)/(v-b)))
      })
      xs.sort((a,b)=>a-b)
      for(let j=1;j<xs.length;j+=2) rect(c,xs[j-1],y,xs[j]-xs[j-1])
    }
  }

  // Pixel-stair clouds, receding glass towers and the tree line.
  for(let y=-300;y<0;y+=15) {
    const step=y/15
    rect('rgb('+round(79+step*2)+','+round(177+step*3)+','+round(235+step*2)+')',0,y,960,15)
  }
  for(let y=0;y<216;y++) {
    const t=floor(y/14)/14
    rect('rgb('+round(79+151*t)+','+round(177+61*t)+','+round(235-6*t)+')',0,y,960)
  }
  function cloud(x:number,y:number,s:number) {
    const puffs=Array.from({length:24},()=>{
      const dx=(rand()-.5)*156*s
      const r=round((7+rand()*22)*(1-Math.abs(dx)/(122*s))*s)
      return [x+dx,y-r*.55,r]
    })
    for(const [x,y,r] of puffs) oval('#d8eff3',x,y,r+3,r)
    for(const [x,y,r] of puffs) oval('#fffde9',x-3,y-5,r+2,r)
    rect('#d8eff3',x-63*s,y+1,120*s,3)
    rect('#fffde9',x-101*s,y-1,74*s,2)
    rect('#ecfafa',x+52*s,y+6,53*s,2)
  }
  for(const [x,y,s] of [[81,62,1.3],[347,92,.88],[756,61,.64],[853,127,1.25],[140,150,.7],[468,132,.5]])
    cloud(x,y,s)
  cloud(360,-117,1.3)
  cloud(639,-204,1.6)
  cloud(693,-44,.73)
  for(const [x,y] of [[436,61],[450,55],[462,70],[726,99],[744,95]]) {
    line(slate,x-5,y-2,x,y+1)
    line(slate,x,y+1,x+4,y-2)
  }
  for(let x=0;x<960;x+=7) {
    const y=round(157+rand()*26)
    rect('#83afb7',x,y,13,44)
    rect('#b4c8bd',x,y,4,43)
    for(let j=y+3;j<196;j+=4) rect('#a6c0c1',x+4,j,7)
  }
  function trees(a:number,b:number,y:number,size:number) {
    for(let x=a;x<b;x+=size*.6) {
      const r=round(size*(.6+.7*rand()))
      rect('#493e3b',x-1,y-r,3,r)
      oval('#295754',x,y-r,r,r)
      for(let i=0;i<13;i++) {
        const d=rand()*PI*2
        oval(pick(['#417447','#54883e','#406d37']),x+cos(d)*r*.6,y-r*1.17+sin(d)*r*.6,round(r*.42),round(r*.41))
      }
      for(let i=0;i<11;i++) {
        const d=rand()*PI
        oval(pick(['#98b944','#82ad3e','#b3c848']),x-r*.2+cos(d)*r*.65,y-r*1.3-sin(d)*r*.55,round(r*.28),round(r*.17))
      }
    }
  }
  trees(0,960,205,15)

  // Long curved apron canopy with triangular steel trusses and hangar doors.
  const roof=(x:number)=>round(160-26*((x-461)/371)**2)
  const base=(x:number)=>round(201+10*((x-461)/371)**2)
  for(let x=87;x<865;x++){
    const y=roof(x), bottom=base(x), bay=(x-87)%56
    rect(ink,x,y,1,bottom-y)
    rect('#cec3ae',x,y+1,1,7)
    rect('#fff0c8',x,y+1,1,2)
    rect('#8c867d',x,y+4,1,2)
    rect(slate,x,y+9,1,6)
    if(bay%8!==0) rect('#84b2bd',x,y+9,1,3)
    rect('#2f4055',x,y+15,1,bottom-y-15)
    if(bay<6) {
      rect('#d8af84',x,y+14,1,bottom-y-14)
      if(bay<2) rect('#ffe1ad',x,y+13,1,bottom-y-13)
    } else {
      const dy=round(5*(1+sin(bay*.32)))
      rect('#788391',x,y+12+dy,1,2)
      if(x<304 || x>598) {
        rect(bay%6===0?'#697482':'#475c6c',x,y+23,1,bottom-y-23)
        if(bay%6>0) rect('#89b3ba',x,y+23,1,4)
      } else {
        rect(ink,x,y+24,1,bottom-y-24)
        if(bay%4) rect('#8ba0a2',x,bottom-10,1,5)
      }
    }
    rect('#526477',x,bottom-2,1,2)
  }
  for(const x of [88,168,315,606,766,850]){
    const y=roof(x)
    rect('#81736b',x,y-9,3,10)
    rect(ink,x-3,y-11,9,4)
    rect(sun,x-2,y-10,7,2)
  }
  function tower(x:number,y:number) {
    rect(ink,x-10,y-49,23,49)
    rect('#bc9270',x-9,y-48,20,47)
    rect('#efc58d',x-9,y-47,13,46)
    for(let h=3;h<48;h+=6) {
      rect('#fce0a7',x-9,y-h,20)
      for(let j=-7;j<9;j+=5) rect(slate,x+j,y-h-4,3,4)
    }
    rect(ink,x-15,y-49,32,4)
    rect('#faf3ca',x-14,y-48,29,2)
    poly(ink,[x-17,y-63],[x+18,y-63],[x+14,y-49],[x-13,y-49])
    for(let j=-14;j<=11;j+=5) {
      rect(j<4?'#64b3cb':'#41748c',x+j,y-61,4,9)
      rect('#c1f5f3',x+j,y-61,4,3)
    }
    rect(ink,x-18,y-66,37,4)
    rect(sun,x-17,y-65,34,2)
    rect(slate,x-9,y-69,18,3)
    line(ink,x,y-70,x,y-93)
    line(slate,x-7,y-68,x-7,y-80)
    rect(red,x-1,y-94,3,3)
    rect('#ebeadc',x+4,y-74,4,4)
    rect(ink,x+5,y-70,2,2)
  }
  tower(355,158)
  // Painted rooftop lettering, part of the building silhouette.
  const sign=[[31,4,4,4,4,4,4],[31,16,16,30,16,16,31],[17,27,21,21,17,17,17],
    [30,17,17,30,16,16,16],[31,16,16,30,16,16,31],[16,16,16,16,16,16,31],
    [17,17,17,31,17,17,17],[14,17,17,17,17,17,14],[31,16,16,30,16,16,16]]
  sign.forEach((rows,i)=>rows.forEach((bits,j)=>{
    for(let k=0;k<5;k++) if(bits&(16>>k)) {
      const x=398+i*14+k*2
      rect(ink,x,144+j*2,2,3)
    }
  }))
  rect('#c1b9a2',0,209,960,24)
  for(let x=87;x<865;x++) rect('#c1b9a2',x,base(x),1,220-base(x))
  for(let i=0;i<120;i++) rect(pick(['#dcd0b6','#a29f92']),rand()*960,212+rand()*18,rand()*47)
  trees(0,141,222,21)
  trees(743,960,222,19)
  trees(173,286,215,10)

  // A parked silver propeller plane, with its shadow on the apron.
  oval('#817e75',456,215,67,3)
  for(const x of [428,488]) {
    rect(slate,x,205,2,9)
    oval(ink,x+1,213,3,3)
  }
  poly(slate,[469,198],[491,176],[507,176],[486,201])
  poly('#dfe6dc',[472,197],[492,178],[506,178],[485,199])
  poly(ink,[418,200],[427,192],[480,192],[503,188],[511,170],[519,171],[519,193],[486,201],[463,206],[426,206])
  poly('#8599ab',[419,200],[428,193],[480,193],[511,187],[517,190],[485,200],[460,205],[426,205])
  poly(sun,[420,199],[429,193],[478,193],[505,188],[513,190],[466,200],[424,201])
  poly(red,[503,189],[512,171],[518,172],[518,187])
  rect(sun,511,178,6,2)
  rect(ink,427,194,8,3)
  for(let i=0;i<10;i++) rect(ink,439+i*5,195-floor(i/4),3,3)
  poly(slate,[448,202],[475,200],[495,216],[482,216])
  poly(sun,[450,201],[474,200],[492,214],[483,214])
  oval(ink,450,205,9,5)
  rect('#98aaaf',447,201,8,3)
  rect(ink,440,195,2,20)
  rect(red,439,194,3,3)
  rect(red,439,213,3,3)

  // The windswept meadow changes hue and blade size with depth.
  function meadow(y0:number,y1:number) {
    for(let y=y0;y<y1;y++) {
      const t=(y-y0)/(y1-y0)
      rect(t<.11?'#c6cd5b':t<.39?'#b3c945':grass,0,y,960)
      for(let x=0;x<960;x+=rand()*22+7) {
        rect(pick(['#90af38','#c8d74f','#bfd345','#e2df72','#7bac32']),x,y,rand()*(7+5*t))
      }
    }
  }
  meadow(224,840)
  for(let i=0;i<4900;i++) {
    const x=rand()*960,y=235+rand()*304,l=1+rand()*((y-235)/40)
    line(pick(['#779738','#68973f','#bfce43','#b1ca3d','#dedf6b']),x,y,x+l*.4,y-l)
    if(i%11===0) rect(pick([sun,gold,'#e55232','#fff19c']),x+l*.4,y-l,2,2)
  }
  // Taxiway, perspective stripes and airport lamps.
  poly('#99948a',[0,248],[960,219],[960,227],[0,260])
  line('#ffe784',0,254,959,223,2)
  for(let x=0;x<960;x+=42) {
    const y=260-x*.033
    rect(ink,x,y-5,3,6)
    rect(gold,x-1,y-6,5,3)
  }
  function walker(x:number,y:number,color:string,size:number) {
    oval(shadow,x+size*2,y,4*size,size)
    line(ink,x,y-5*size,x-2*size,y-1,size)
    line(ink,x,y-5*size,x+2*size,y-1,size)
    rect(color,x-size,y-size*9,3*size,5*size)
    rect(flesh,x-size,y-size*11,3*size,2*size)
    rect(ink,x-size,y-size*12,3*size,size)
  }
  for(const x of [129,145,192,370,381,652,661,700,797,834,853,874])
    walker(x,256-x*.033,pick([red,blue,sun,ink,gold]),1)
  for(const [x,y,c] of [[210,293,red],[225,288,blue],[758,264,sun],[733,265,red],[710,270,ink]] as const)
    walker(x,y,c,2)

  // Ground plane of the runway. Broken center stripe and threshold bars.
  const center=(x:number)=>393-(x-480)*.127
  for(let x=0;x<960;x++) {
    const y=center(x)
    rect('#b9a983',x,y-61,1,133)
    rect('#565c60',x,y-58,1,124)
    rect('#85858a',x,y-56,1,120)
    rect(sun,x,y-51,1,3)
    if((x+87)%165<87) rect('#fff7d6',x,y-5,1,10)
    if(x>51 && x<173) {
      for(let j=-4;j<=4;j++) if(j) rect('#efe5ce',x,y+j*10-3,1,6)
    }
    rect('#fcf1da',x,y+53,1,4)
    rect('#b2a795',x,y+63,1,2)
  }
  for(let i=0;i<3500;i++) {
    const x=rand()*960
    rect(i%2?'#4c465133':'#ffffdb33',x,center(x)-54+rand()*116,rand()*6)
  }
  for(let x=13;x<960;x+=83) line('#5b5e6a',x,center(x)-55,x+28,center(x)+60)
  for(let j=-36;j<=44;j+=19) line('#666573',0,center(0)+j,959,center(959)+j)
  for(let x=673;x<960;x++) {
    const d=(x-673)/287
    rect('#665849',x,center(x)+23-82*d*d,1,6)
    rect(gold,x,center(x)+24-82*d*d,1,4)
  }
  // Red and white windsock.
  function sock(x:number,y:number) {
    line(shadow,x,y,x+62,y+12,3)
    for(let j=0;j<7;j++) rect(j%2?red:sun,x-2,y-(j+1)*15,5,15)
    rect('#38435a99',x+1,y-105,2,105)
    rect(slate,x-5,y-6,11,7)
    line(ink,x,y-104,x+17,y-115)
    line(ink,x,y-104,x+17,y-91)
    for(let i=0;i<61;i++) {
      const cy=y-103+sin(i*.093)*2, r=12-i*.112
      rect(floor(i/12)%2?sun:red,x+16+i,cy-r,1,2*r)
      rect('#75445155',x+16+i,cy+.48*r,1,.52*r)
    }
    oval('#9f342e',x+16,y-103,4,12)
    oval(ink,x+16,y-103,3,11)
  }
  sock(245,331)

  function kite(x:number,y:number,s:number,px:number,py:number,c:string,d:string) {
    const p=(u:number,v:number):Point=>[x+u*s,y+v*s]
    // Sweeping bridle line and ribbon with little bows.
    for(let i=0;i<130;i++) {
      const t=i/130, v=(i+1)/130
      const string=(r:number):Point=>[px+(x-px)*r+23*s*sin(PI*r),py+(y-py)*r]
      line('#384565',...string(t),...string(v))
      const ribbon=(r:number)=>p(-17+145*r,65+32*sin(4*r)+12*sin(10*r))
      line(i%26<13?c:d,...ribbon(t),...ribbon(v),Math.ceil(s*2))
      if(i%24===12) {
        const [u,v]=ribbon(t)
        poly(c,[u-5*s,v-6*s],[u+5*s,v+6*s],[u-5*s,v+6*s],[u+5*s,v-6*s])
      }
    }
    const a=p(13,-52),b=p(48,11),f=p(-17,68),h=p(-44,-11),m=p(0,0)
    poly(c,a,b,m)
    poly(gold,b,f,m)
    poly(d,f,h,m)
    poly(sun,h,a,m)
    poly('#ff8725',p(-7,28),p(29,27),f)
    for(const [u,v] of [[a,b],[b,f],[f,h],[h,a],[a,f],[h,b]]) line(ink,...u,...v,Math.ceil(s*1.6))
    line(sun,...p(12,-47),...p(1,-2))
    walker(px-7,py+20,c,2)
    line(ink,px-6,py+5,px,py,3)
    rect(flesh,px-1,py,4,3)
  }
  kite(144,126,.43,203,255,red,teal)
  kite(812,116,.55,768,248,blue,red)
  kite(581,110,1,514,283,red,blue)
  // Two riders at the near edge of the runway, and a third in the distance.
  function rider(x:number,y:number,s:number,c:string,bike:string) {
    const p=(u:number,v:number):Point=>[x+u*s,y+v*s]
    const bar=(color:string,u:number,v:number,a:number,b:number,w:number)=>
      line(color,...p(u,v),...p(a,b),Math.max(1,round(w*s)))
    const box=(color:string,u:number,v:number,w:number,h:number)=>rect(color,...p(u,v),w*s,h*s)
    oval(shadow,x+s*12,y,round(46*s),round(5*s))
    for(const a of [-20,20]){
      for(let j=0;j<10;j++) {
        const t=j*PI/5
        bar('#c0c6c0',a,-15,a+cos(t)*13,-15+sin(t)*13,1)
      }
      for(let j=0;j<108;j++){
        const t=j*PI/54
        box(ink,a+cos(t)*14-1,-16+sin(t)*14,3,3)
        box(sun,a+cos(t)*12,-15+sin(t)*12,1,1)
      }
      box(ink,a-2,-17,5,5)
    }
    bar(ink,-8,-38,3,-30,5)
    bar(ink,3,-30,7,-23,4)
    for(const [a,b,u,v] of [[-20,-15,0,-13],[0,-13,13,-32],[13,-32,-9,-30],[-9,-30,-20,-15],[-11,-36,0,-13],[11,-38,20,-15]]){
      bar(ink,a,b,u,v,3)
      bar(bike,a,b,u,v,2)
    }
    bar(ink,10,-39,19,-39,3)
    box(ink,-16,-38,13,3)
    bar(ink,-10,-42,-1,-33,7)
    bar('#344e70',-1,-33,-6,-12,5)
    box(ink,-7,-12,10,4)
    box(sun,-6,-11,9,2)
    bar(ink,-13,-45,0,-59,13)
    bar(c,-12,-45,1,-58,10)
    bar(flesh,4,-51,9,-40,4)
    bar(flesh,10,-40,17,-40,4)
    box(ink,0,-67,13,13)
    box(flesh,5,-65,9,10)
    box(ink,11,-63,4,3)
    box(ink,-2,-69,17,6)
    box(bike,-1,-70,15,5)
    box(sun,2,-70,8,2)
    box(ink,-13,-58,10,15)
    box('#955435',-12,-57,8,12)
    box(sand,-12,-57,8,3)
  }
  rider(644,346,.62,teal,gold)
  rider(407,420,1.08,red,gold)
  rider(310,436,.91,gold,blue)
  rider(795,393,.84,sun,red)
  rider(139,480,.73,red,teal)

  // A close foreground of grasses and clumps of wild poppies.
  for(let i=0;i<11000;i++) {
    const x=rand()*960, y=round(center(x)+77+rand()*420)
    const h=3+rand()*(12+6*sin(x/29))
    line(pick(['#63953f','#41743e','#d7d148','#e2df5d']),x,y,x+h*(.33+.21*cos(x/24)),y-h,2)
    if(i%12===0){
      const c=pick([sun,red,gold,'#e05539'])
      rect(c,x+h*.33-3,y-h-1,7,3)
      rect(c,x+h*.33-2,y-h-3,5,7)
      rect('#894734',x+h*.33,y-h,2,2)
    }
  }
  g.save()
  g.globalCompositeOperation='destination-out'
  for(let y=-300;y<840;y+=3) for(let x=0;x<960;x+=4) {
    const edge=Math.min(x,956-x,y+300,837-y)-5+3*sin(y/12)+3*sin(x/15)
    if(edge>37) continue
    const t=Math.max(0,Math.min(1,edge/35+(rand()-.5)*.11))
    g.globalAlpha=1-t*t*(3-2*t)
    rect(ink,x,y,4,3)
  }
  g.restore()
}
