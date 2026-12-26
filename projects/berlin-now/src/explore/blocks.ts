// A continuous north-up illustration. One map unit is 100 px and 45.77099 m.
// Berlin ALKIS building outlines (DL-DE-Zero 2.0) and Detailnetz street axes
// were simplified by hand. Landmark positions use the Berlin monument maps.
// https://daten.berlin.de/datensaetze/alkis-berlin-gebaude-wfs-728b368a
// https://daten.berlin.de/datensaetze/detailnetz-berlin-wfs-4f2045ef
// https://denkmaldatenbank.berlin.de/daobj.php?obj_dok_nr=09060092 (fountain)
// https://denkmaldatenbank.berlin.de/daobj.php?obj_dok_nr=09020854 (clock)
// Checked 2026-12-25. Heights, building details, street furniture, tram
// tracks and paths are artistic approximations. Do not use for directions.

type Point = [number, number]
type Path = Point[]

export function drawBlocks(canvas: HTMLCanvasElement): void {
  canvas.width = 1800
  canvas.height = 1200
  const ctx = canvas.getContext('2d')!
  // Rasterize directly into one image. Drawing every diagonal and rooftop
  // pixel as a separate GPU command caused a pause on first opening the map.
  const pixels=ctx.createImageData(1800,1200)
  const data=new Uint32Array(pixels.data.buffer)
  const colors = new Map<string,number>()
  let paint=0
  function color(c:string) {
    const cached=colors.get(c)
    if(cached!==undefined){paint=cached;return}
    const rgb=parseInt(c.slice(1,7),16)
    const alpha=c.length===9?parseInt(c.slice(7),16):255
    paint=((rgb&255)<<16 | rgb&65280 | rgb>>>16 | alpha<<24)>>>0
    colors.set(c,paint)
  }
  function fill(x:number,y:number,w:number,h:number) {
    if(x>=1800||y>=1200||w<=0||h<=0)return
    const l=max(x,0),r=min(x+w,1800),end=min(y+h,1200)
    if(r<=l)return
    const a=paint>>>24
    for(let i=max(0,y);i<end;i++){
      const stop=1800*i+r
      if(a===255){
        if(w>12)data.fill(paint,1800*i+l,stop)
        else for(let j=1800*i+l;j<stop;j++)data[j]=paint
      }else{
        for(let j=1800*i+l;j<stop;j++){
          const bg=data[j]
          const blend=(shift:number)=>round(((paint>>>shift&255)*a+(bg>>>shift&255)*(255-a))/255)
          data[j]=(255<<24)|(blend(16)<<16)|(blend(8)<<8)|blend(0)
        }
      }
    }
  }
  const { round, min, max, floor, sin, cos, hypot, PI } = Math
  const ink = '#263347', glass = '#455d7c', night = '#182941', cream = '#fff0d4'
  const sun = '#fff9df', ochre = '#d8914b', red = '#b44838', yellow = '#ffd042'
  let seed = 1969
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
  const choose = (a: string[]) => a[floor(rand()*a.length)]
  const layers: {y:number, draw:()=>void}[] = []
  const later = (y:number,draw:()=>void) => layers.push({y,draw})
  function rect(c:string,x:number,y:number,w=1,h=1) {
    color(c)
    fill(round(x),round(y),round(w),round(h))
  }
  function dot(c:string,x:number,y:number,w:number,h=w) {
    color(c)
    for(let i=-floor(h);i<=h;i++){
      const a=round(w*Math.sqrt(max(0,1-i*i/(h*h))))
      fill(round(x)-a,round(y)+i,2*a+1,1)
    }
  }
  function line(c:string,[x,y]:Point,[u,v]:Point,w=1) {
    color(c)
    const n=max(1,Math.ceil(max(Math.abs(u-x),Math.abs(v-y))))
    for(let i=0;i<=n;i++) fill(round(x+(u-x)*i/n-w/2),round(y+(v-y)*i/n-w/2),w,w)
  }
  function poly(c:string,p:Path) {
    const top=max(0,Math.ceil(min(...p.map(v=>v[1]))))
    const end=min(1200,Math.ceil(max(...p.map(v=>v[1]))))
    color(c)
    for(let y=top;y<end;y++){
      const xs:number[]=[]
      for(let i=0,j=p.length-1;i<p.length;j=i++){
        const a=p[i],b=p[j]
        if ((a[1]<=y)!==(b[1]<=y)) xs.push(round(a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])))
      }
      xs.sort((a,b)=>a-b)
      for(let i=1;i<xs.length;i+=2)fill(xs[i-1],y,xs[i]-xs[i-1],1)
    }
  }
  const shift = (p:Path,dx:number,dy:number):Path => p.map(([x,y])=>[x+dx,y+dy])
  function rim(c:string,p:Path,w=1) {
    p.forEach((v,i)=>line(c,v,p[(i+1)%p.length],w))
  }
  // Local coordinates along a street, perpendicular to it, and vertically up.
  function axis([x,y]:Point,[u,v]:Point) {
    const d=hypot(u-x,v-y),a=(u-x)/d,b=(v-y)/d
    return (s:number,t=0,h=0):Point => [x+a*s-b*t,y+b*s+a*t-h]
  }
  type Axis = ReturnType<typeof axis>
  function strip(c:string,f:Axis,s:number,t:number,width:number,depth:number,h=0) {
    poly(c,[f(s,t,h),f(s+width,t,h),f(s+width,t+depth,h),f(s,t+depth,h)])
  }
  // Fill a polyline with a continuous road surface, including bends.
  function path(c:string,p:Path,w:number) {
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i],f=axis(a,b)
      strip(c,f,0,-w/2,hypot(a[0]-b[0],a[1]-b[1]),w)
      if(i<p.length-1)dot(c,b[0],b[1],w/2)
    }
  }
  function eachSegment(p:Path,fn:(f:Axis,len:number)=>void){
    for(let i=1;i<p.length;i++){
      const a=p[i-1],b=p[i]
      fn(axis(a,b),hypot(a[0]-b[0],a[1]-b[1]))
    }
  }
  const paving=['#cfbca9','#e1cbb1','#dbbfaa','#f1d8b8','#d4b8a5']
  // The paving grid spans the full drawing, including the edges between blocks.
  rect('#e7cdb5',0,0,1800,1200)
  for(let y=-10;y<1220;y+=12)for(let x=(y%24)-24;x<1820;x+=24){
    const c=choose(['#eed5b9','#ecd1b7','#edd3b6','#f3d9bb','#f6dfc3'])
    poly(c,[[x,y],[x+11,y+5],[x,y+11],[x-11,y+5]])
  }
  for(let i=0;i<27000;i++)rect(choose(paving),rand()*1800,rand()*1200,1+rand()*2,1)

  const parks: Path[]=[
    [[0,790],[146,681],[239,748],[203,807],[304,1036],[80,1200],[0,1200]],
    [[156,1210],[362,1055],[466,1145],[365,1220]],
    [[1434,584],[1576,379],[1648,410],[1563,525],[1820,678],[1810,790]],
    [[1533,928],[1690,974],[1640,1150],[1452,1085]],
    [[32,287],[152,350],[172,398],[48,375]],
    [[1145,370],[1088,450],[1217,537],[1251,482]],
    [[950,1168],[994,1123],[1047,1199],[992,1215]],
    [[1257,716],[1397,548],[1506,635],[1442,767],[1350,700],[1288,768]],
  ]
  for(const p of parks){
    poly('#a3bf62',p);rim('#829754',p,3)
    const x=p.reduce((s,v)=>s+v[0],0)/p.length,y=p.reduce((s,v)=>s+v[1],0)/p.length
    for(let i=0;i<2000;i++){
      const j=floor(rand()*p.length),a=p[j],b=p[(j+1)%p.length],u=rand(),v=rand()*(1-u)
      rect(choose(['#98b553','#87a64a','#c4d86c','#b2ca65']),x+(a[0]-x)*u+(b[0]-x)*v,y+(a[1]-y)*u+(b[1]-y)*v,2,1)
    }
  }
  for(const p of [
    [[-30,1021],[438,688]],[[250,1240],[71,918],[39,679]],
    [[-20,813],[460,1100]],[[52,1240],[440,920]],
    [[117,658],[520,963]],[[121,921],[449,670],[607,695],[717,708],[985,833]],
  ] as Path[]){path('#c4aa8d',p,29);path('#f3d7ab',p,25)}

  const mainRoads:Path[]=[
    [[-50,789],[116,657],[332,491],[397,430],[461,379],[640,202],[734,100],[858,-55]],
    [[734,100],[802,111],[1206,432],[1405,587],[1652,725],[1860,834]],
    [[1755,-36],[1704,86],[1418,504],[1376,565],[1187,867],[1113,975],[991,1069],[758,1240]],
    [[1187,867],[1341,1078],[1447,1246]],
  ]
  const sideRoads:Path[]=[
    [[76,-64],[382,76],[535,93],[734,100]],
    [[434,-42],[382,76],[264,333],[225,403],[228,505]],
    [[1206,432],[1442,139],[1586,-52]],[[1442,139],[1560,222]],
    [[1341,1078],[1514,864],[1840,1028]],
    [[-40,191],[120,248],[264,333],[397,430],[524,499],[625,600],[786,786],[975,1045]],
    [[331,494],[474,642],[712,902],[274,1231]],
    [[977,1042],[1084,1179],[1127,1240]],
  ]
  for(const [roads,w] of [[sideRoads,20],[mainRoads,57]] as const) {
    for(const [color,pad] of [['#a59493',14],['#d7c5ad',12],['#fbebd1',6],[ink,2],['#60667a',0]] as const)
      for(const road of roads)path(color,road,w+pad)
    for(const road of roads)eachSegment(road,(f,len)=>{
      for(let i=3;i<len-7;i+=14) {
        for(const t of w===57 ? [-14,14] : [0])strip('#dfdacd',f,i,t,7,1.2)
      }
      if(w===57){
        strip('#c8b7a3',f,0,-3,len,6)
        strip('#97ae4d',f,0,-2,len,4)
        for(let i=0;i<len;i+=15)strip('#a74541',f,i,-27,14,3)
      }
    })
  }
  for(const [a,b] of [
    [[650,187],[704,232]],[[1264,429],[1211,496]],[[1449,475],[1387,432]],
    [[1265,874],[1205,915]],[[1330,526],[1276,589]],[[715,125],[762,168]],
    [[359,500],[402,446]],[[1060,974],[1106,1026]],[[1478,574],[1431,652]],
  ] as [Point,Point][]){
    const f=axis(a,b)
    for(let i=2;i<hypot(b[0]-a[0],b[1]-a[1]);i+=7)strip('#fff2d7',f,i,-8,3,16)
  }
  // Paved axes across the main plaza continue beyond the central landmark.
  const walks:Path[]=[
    [[694,345],[1118,654]],[[536,1070],[981,716],[1179,498]],
    [[743,375],[903,681],[1078,936]],[[620,735],[1214,605]],
    [[475,684],[624,771],[800,815],[1071,762]],
    [[962,486],[845,611],[771,762]],[[862,407],[1118,823]],
    [[1094,408],[1147,474],[1037,629],[1091,735]],
  ]
  for (const p of walks){path('#c9aa96',p,8);path('#ead0b3',p,5)}
  // Tram runs diagonally beside the clock and west through the station arches.
  const tracks:Path[]=[
    [[174,1240],[354,1093],[430,1044],[589,929],[677,858],[725,830],[834,785],[919,727],[991,663],[1120,465],[1153,398]],
    [[680,150],[645,222],[648,269],[827,458],[933,550],[1031,616]],
  ]
  for(const p of tracks){path('#bba79f',p,35);path('#d7bcaa',p,31)}
  for (const p of tracks)eachSegment(p,(f,len)=>{
    for (const offset of [-12,-4,4,12]){
      line('#6c6065',f(0,offset),f(len,offset),2)
      line('#f6e8d1',f(0,offset-1),f(len,offset-1))
    }
    for(let i=15;i<len;i+=50){
      const [x,y]=f(i,-18)
      later(y,()=>{
        rect(ink,x,y-25,2,26);line(ink,[x,y-24],f(i,11,24))
        rect(cream,x,y-23,1,16);rect(ink,x-1,y-1,4,3)
      })
    }
  })

  type Style='sand'|'brick'|'azure'|'rose'|'stone'
  // Light and dark facade colours, roof surface, shade and window frame.
  const palette:Record<Style,string[]>={
    sand:['#f5d2a4','#ac8268','#b9acaa','#88797b','#fff1ca'],
    brick:['#de8962','#a25948','#d18157','#974734','#fcbd82'],
    azure:['#789aae','#465f7e','#a6b0bd','#778497','#dae5e4'],
    rose:['#edb08b','#ac6a5a','#b79f9d','#846970','#ffe7ca'],
    stone:['#e4d7bf','#968989','#c0b9b3','#888492','#fff4de'],
  }
  function building(p:Path,floors:number,style:Style,roofTop=false) {
    const [light,shade,roof,roofDark,frame]=palette[style]
    const height=floors*9+7
    const front=max(...p.map(c=>c[1]))
    const top=shift(p,0,-height)
    const center:Point=[p.reduce((v,c)=>v+c[0],0)/p.length,p.reduce((v,c)=>v+c[1],0)/p.length]
    const shadow=shift(p,height*.53,height*.26)
    poly('#73728a77',shadow)
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length
      if(p[i][1]<=p[j][1])poly('#635b7480',[p[i],p[j],shadow[j],shadow[i]])
    }
    later(front+(floors===22 ? 46 : 0),()=>{
      const area=p.reduce((a,[x,y],i)=>a+x*p[(i+1)%p.length][1]-y*p[(i+1)%p.length][0],0)
      for(let i=0;i<p.length;i++){
        const j=(i+1)%p.length
        if((p[i][0]-p[j][0])*area<0)continue
        const [x,y]=p[i], [u,v]=p[j]
        const len=hypot(u-x,v-y)
        const f=axis(p[i],p[j])
        const glow=(x-u)*(y-v)>0
        const base=glow?light:shade
        poly(base,[p[i],p[j],top[j],top[i]])
        line(ink,p[i],p[j],2)
        line(ink,p[i],top[i])
        line(ink,p[j],top[j])
        if(Math.abs(x-u)<5)continue
        for(let level=0;level<floors;level++){
          const bottom=2+level*9+(level?4:0)
          const h=level===0?10:6
          const spacing=style==='azure'||!level?8:12
          const n=max(1,floor(len/spacing))
          const step=len/n
          line(glow?frame:roof,f(0,0,bottom+h+1),f(len,0,bottom+h+1))
          for(let k=0;k<n;k++){
            const l=k*step+1,r=(k+1)*step-(style==='azure'||!level ? 1:4)
            if(r<=l)continue
            const face=(c:string,a:number,b:number,z:number,up:number)=>{
              poly(c,[f(a,0,z),f(b,0,z),f(b,0,z+up),f(a,0,z+up)])
            }
            face(ink,l,r,bottom,h)
            face(!level&&rand()<.52?'#fbbb59':choose(glow?['#48577a','#547397','#6d92b5','#355077']:['#485577','#283856','#3f5875']),l+1,r,bottom+1,h-2)
            if(glow&&rand()<.64)face('#a9c5e0',l+1,r,bottom+1,2)
            if(!level&&rand()<.35)face('#ffe591',l+1,r,bottom+1,3)
            if(style==='azure')line(frame,f(l-1,0,bottom),f(l-1,0,bottom+h+2))
          }
        }
        line(ink,f(0,0,13),f(len,0,13),2)
        line(frame,f(0,0,14),f(len,0,14),2)
        if(style!=='azure'&&len>65){
          for(let k=7;k<len-29;k+=38){
            const awning=choose(['#db5134','#2e817d','#e79432','#426e86'])
            const side=x>u?-1:1
            strip(awning,f,k,0,28,side*7,10)
            for(let s=1;s<28;s+=6)strip(cream,f,k+s,0,2,side*7,10)
            line(ink,f(k,side*7,10),f(k+28,side*7,10),2)
          }
        }
        line(ink,f(0,0,height-3),f(len,0,height-3),2)
        line(frame,f(0,0,height-1),f(len,0,height-1))
      }
      poly(roof,top);rim(ink,top,3)
      const inset=(s:number):Path=>top.map(([x,y])=>[x*s+center[0]*(1-s),y*s+(center[1]-height)*(1-s)])
      rim(frame,inset(.96),2);rim(roofDark,inset(.92),2)
      if(!roofTop)return
      // Service sheds, light wells, solar arrays and air conditioners.
      const a=top[0], b=top[1]
      const f=axis(a,b)
      const len=hypot(a[0]-b[0],a[1]-b[1])
      const depth=((center[0]-a[0])*(a[1]-b[1])+(center[1]-height-a[1])*(b[0]-a[0]))/len
      for(let x=10;x<len-9;x+=10)line(roofDark,f(x,depth*.23),f(x,depth*1.72))
      for(let z=depth*.35;Math.abs(z)<Math.abs(depth)*1.6;z+=Math.sign(depth)*16){
        for(let x=12;x<len-20;x+=26){
          if(rand()<.72)continue
          const y=Math.sign(depth)*9
          strip(roofDark,f,x+2,z+3,17,y)
          strip(shade,f,x,z,17,y)
          strip(frame,f,x,z,17,y,3)
          for(let s=2;s<15;s+=5)strip(choose(['#667586','#788497','#727c82']),f,x+s,z+y*.2,4,y*.6,3)
        }
      }
      const main=inset(.27+rand()*.22)
      poly(roofDark,main);poly(style==='brick'?'#d99263':roof,shift(main,0,-5))
      rim(frame,shift(main,0,-5),2)
      if (floors!==22 && len>78 && Math.abs(depth)>25) {
        const shade=rand()>.4?'#52738c':'#afbbb3'
        const count=floor(len/20)
        for(let k=0;k<count;k++){
          const s=len*.36+k*6
          strip('#f9efce',f,s-1,depth-7,7,12,6)
          strip(shade,f,s,depth-6,5,10,6)
          strip(glass,f,s,depth-3,5,1,6)
        }
      }
      if(style==='azure') {
        line(ink,[center[0],center[1]-height-18],[center[0],center[1]-height])
        rect('#da4035',center[0]-1,center[1]-height-19,3,3)
      }
    })
  }
  // Principal footprints adapted from the projected municipal building layer.
  // Rectangles list adjacent corners clockwise around the ground plane.
  const structures:[Path,number,Style][]=[
    [[[136,204],[69,195],[64,136],[157,175]],5,'sand'],
    [[[177,254],[193,227],[241,257],[278,240],[249,302]],8,'rose'],
    [[[275,177],[308,69],[349,92],[302,189]],6,'stone'],
    [[[392,114],[457,142],[445,162],[401,142],[364,222],[344,211]],7,'sand'],
    [[[344,213],[366,223],[335,321],[391,367],[378,396],[289,330]],6,'rose'],
    [[[469,133],[521,188],[550,151],[588,184],[414,329],[398,315],[514,217],[445,162]],8,'stone'],
    [[[449,0],[464,-31],[595,34],[585,57]],9,'brick'],
    [[[-164,552],[46,365],[188,519],[56,616],[36,603],[-94,720]],10,'stone'],
    [[[211,638],[340,534],[384,580],[293,700]],7,'rose'],
    [[[293,700],[386,581],[430,645],[349,743]],6,'stone'],
    [[[480,873],[582,797],[661,900],[565,976]],5,'sand'],
    [[[661,1006],[743,942],[792,1009],[711,1070]],6,'brick'],
    [[[705,1121],[814,1039],[863,1104],[753,1186]],9,'azure'],
    [[[268,1296],[603,1046],[676,1161],[374,1390]],9,'stone'],
    [[[445,449],[623,326],[790,499],[681,607]],6,'stone'],
    [[[693,332],[768,234],[824,278],[752,375]],3,'stone'],
    [[[751,375],[826,275],[995,410],[921,502]],3,'sand'],
    [[[789,369],[838,304],[961,397],[911,462]],22,'azure'],
    [[[704,641],[744,617],[844,737],[805,768]],7,'stone'],
    [[[866,855],[887,837],[937,884],[1081,832],[1110,877],[950,977]],5,'sand'],
    [[[1092,668],[1183,595],[1264,652],[1161,799]],5,'rose'],
    [[[899,12],[928,-26],[1315,262],[1285,301]],9,'stone'],
    [[[1194,127],[1326,-46],[1562,-30],[1389,167],[1312,106],[1371,32],[1326,-4],[1244,165]],7,'brick'],
    [[[1523,75],[1575,30],[1671,69],[1647,104]],10,'rose'],
    [[[1321,354],[1404,235],[1499,286],[1404,412]],12,'azure'],
    [[[1596,456],[1738,262],[1756,284],[1612,488]],8,'sand'],
    [[[1549,499],[1575,461],[1668,528],[1642,564]],10,'stone'],
    [[[1770,410],[1844,455],[1766,557],[1709,519]],5,'rose'],
    [[[1476,814],[1488,791],[1651,876],[1639,899]],7,'sand'],
    [[[1599,1108],[1664,985],[1687,1010],[1621,1128]],9,'brick'],
    [[[1319,799],[1380,723],[1406,744],[1345,821]],10,'azure'],
    [[[1299,916],[1367,830],[1453,899],[1385,985]],3,'stone'],
    [[[1034,1089],[1120,1027],[1168,1066],[1378,1225],[1153,1306]],4,'rose'],
    [[[1480,1235],[1563,1138],[1780,1203],[1749,1349]],7,'sand'],
  ]
  for(const [p,n,s] of structures)building(p,n,s,p.length===4)

  function tree(x:number,y:number,r:number) {
    dot('#443f4d45',x+r*.75,y+r*.25,r*1.1,r*.48)
    later(y,()=>{
      const h=round(r*2)
      rect('#4e412e',x-2,y-h,5,h)
      rect('#a57643',x-1,y-h,2,h)
      const warm=rand()>.66
      const leaf=warm?['#738833','#9ca520','#b4c129','#e7e259']:['#387033','#629136','#86b12c','#c3d749']
      dot('#22402f',x,y-h+3,r,r*.86)
      dot('#42602c',x,y-h,r,r*.85)
      // Darker leaves on the southern and eastern edge of each crown.
      for(let j=0;j<20;j++){
        const a=rand()*PI*2, d=rand()*.83
        const dx=d*r*cos(a),dy=d*r*sin(a)
        const n=max(0,min(3,round(1.3-(dx+dy)*2/r)))
        const size=(rand()*.24+.17)*r
        dot(n===0?'#2c5737':leaf[n-1],x+dx,y-h+dy+2,size)
        dot(leaf[n],x+dx-1,y-h+dy-1,size*.8)
        rect(n>1?'#edf478':leaf[n+1],x+dx-2,y-h+dy-size*.55,3,2)
      }
    })
  }
  function lamp(x:number,y:number) {
    later(y,()=>{
      rect(ink,x-2,y-3,5,4);rect(ink,x-1,y-26,3,25)
      rect('#a0a4b8',x-1,y-21,1,16);rect(ink,x-3,y-31,7,9)
      rect(cream,x-2,y-30,5,6);rect(yellow,x-2,y-30,2,6)
      rect(ink,x-4,y-32,9,2);rect(ink,x-1,y-34,3,3)
    })
  }
  const rows:Path[]=[
    [[26,856],[80,1182]],[[198,981],[434,791]],[[36,818],[305,1055]],
    [[-11,844],[168,700]],[[151,1160],[409,963]],[[165,1181],[394,1009]],
    [[298,929],[496,1062]],[[326,1082],[452,1156]],
    [[1428,623],[1821,827]],[[1458,556],[1662,669]],
    [[1488,699],[1744,835]],[[1514,744],[1780,881]],
    [[1458,922],[1791,1058]],[[1420,997],[1590,1131]],
    [[1547,902],[1430,1054]],[[1621,991],[1498,1128]],
    [[1025,9],[1221,149]],[[781,34],[1309,427]],
    [[237,493],[253,441]],[[13,306],[175,391]],
    [[1774,101],[1512,454]],[[1504,127],[1294,395]],
    [[439,1005],[555,925]],[[679,903],[760,974]],[[438,648],[518,756]],
    [[690,164],[557,317]],[[731,160],[1160,485]],
    [[738,97],[481,78]],[[182,613],[389,443]],[[357,155],[285,319]],
    [[732,1180],[1101,906]],[[1324,1049],[1467,1186]],
    [[1039,548],[1133,431]],[[742,623],[770,607]],
    [[797,496],[860,534]],[[1007,692],[1068,751]],
    [[969,801],[1084,742]],[[1081,523],[1178,582]],
  ]
  for(const [a,b] of rows){
    const len=hypot(a[0]-b[0],a[1]-b[1]), f=axis(a,b)
    for(let i=8;i<len;i+=26+rand()*12){
      const [x,y]=f(i,rand()*8)
      if(rand()<.12)lamp(x,y)
      else tree(x,y,10+rand()*9)
    }
  }
  for(const [x,y] of [[789,580],[959,535],[991,633],[853,804],[652,798],[869,691],[998,769],[695,609],[1040,597]])lamp(x,y)
  function cafe(x:number,y:number) {
    const f=axis([x,y],[x+5,y-4])
    for(let i=0;i<3;i++){
      const [a,b]=f(i*26,0)
      dot('#84604560',a+4,b+5,14,7)
      later(b,()=>{
        rect('#7e462d',a-2,b-14,4,17)
        dot(ink,a,b-5,8,4);dot(cream,a,b-7,8,4)
        const c=i%2?'#e46535':'#f1bc64'
        for(let j=0;j<10;j++){
          const p=(n:number):Point=>[a+13*cos(n*PI/5),b-14+8*sin(n*PI/5)]
          poly(j%2?sun:c,[[a,b-21],p(j),p(j+1)])
          line(j<5?'#b57b54':'#f7d8ab',p(j),p(j+1),1)
        }
        rect(ochre,a-1,b-23,3,3)
        for(const t of [-1,1])rect('#ab6d3c',a+t*8,b,4,4)
      })
    }
  }
  cafe(819,813); cafe(997,704); cafe(742,545); cafe(323,974); cafe(1139,535); cafe(71,973)

  // Parked cars, stone planters, food stalls and seats give scale to the paths.
  for(const [a,b] of [
    [[451,125],[657,124]],[[144,249],[242,319]],[[478,925],[339,1028]],
    [[1405,1039],[1490,925]],[[1490,899],[1810,1064]],
    [[1575,329],[1700,148]],[[1416,91],[1517,-28]],
    [[25,735],[119,661]],[[1599,735],[1773,823]],
  ] as [Point,Point][]){
    const f=axis(a,b)
    for(let i=0;i<hypot(a[0]-b[0],a[1]-b[1])-18;i+=23){
      if(rand()<.43)continue
      const color=choose([cream,'#ce5444','#5994b2','#98b4bd','#e7e1d7',ink])
      strip('#47374985',f,i+2,-4,19,11)
      strip(ink,f,i,-5,18,10,2)
      strip(color,f,i+1,-5,16,10,4)
      strip(night,f,i+3,-5,11,10,5)
      strip(color,f,i+5,-4,7,8,7)
      strip(sun,f,i+6,-4,5,1,7)
    }
  }
  for(const [a,b] of [
    [[974,588],[920,658]],[[893,558],[940,592]],
    [[761,560],[804,523]],[[755,831],[809,798]],
    [[813,619],[859,643]],[[1074,561],[1110,508]],
    [[546,789],[673,928]],[[237,764],[318,753]],
    [[125,812],[178,837]],[[207,978],[261,1010]],
    [[1089,777],[1030,805]],[[1490,706],[1645,780]],
  ] as [Point,Point][]){
    const f=axis(a,b)
    for(let i=0;i<hypot(a[0]-b[0],a[1]-b[1])-10;i+=28){
      strip('#927466',f,i,-5,21,10)
      if(rand()>.46){
        strip(cream,f,i,-5,21,10,3);strip('#416531',f,i+1,-4,19,8,4)
        for(let j=0;j<20;j++){
          const [x,y]=f(i+rand()*19,rand()*8-4,5)
          rect(choose(['#7baa2c','#a0c336','#e75f48','#fcc74b']),x,y,3,2)
        }
      } else {
        strip(ink,f,i,-4,21,7,3)
        strip(ochre,f,i+1,-3,19,5,4)
        line('#f4ba65',f(i,-4,5),f(i+20,-4,5),2)
      }
    }
  }
  for(const [x,y] of [[886,646],[951,519],[454,837],[646,897],[1178,537],[135,894]]){
    const f=axis([x,y],[x+5,y+4])
    later(y+12,()=>{
      strip(ink,f,-17,-8,34,16)
      for(let j=1;j<=16;j++)strip(j<6?'#9b5337':glass,f,-16,-7,32,14,j)
      for(let j=0;j<8;j++){
        strip(j%2?cream:red,f,-16+j*4,-9,4,19,17)
        line(j%2?'#e7d8c6':'#b54432',f(-16+j*4,9,15),f(-13+j*4,9,15),3)
      }
    })
  }
  function train(a:Point,b:Point,c:string) {
    const f=axis(a,b),l=hypot(a[0]-b[0],a[1]-b[1]),s=a[0]<b[0]?1:-1
    strip(ink,f,0,-8,l,16)
    strip(red,f,1,-7,l-2,14,3)
    for(let i=0;i<l;i+=38) {
      const w=min(36,l-i)
      strip(ink,f,i,-7,w,14,7)
      strip(c,f,i+1,-6,w-2,12,8)
      for(let j=4;j<w-3;j+=6)line(night,f(i+j,s*6,7),f(i+j+3,s*6,7),4)
      strip(ink,f,i,-7,w,14,13)
      strip('#e9e3cb',f,i+1,-6,w-2,12,14)
      strip('#9b9ba0',f,i+8,-4,min(14,w-8),8,15)
    }
    const end=b[1]>a[1]?l:0
    line(ink,f(end,-7,7),f(end,7,7),7)
    line('#92b7cc',f(end,-5,9),f(end,5,9),3)
    for(const z of [-5,5])dot(cream,...f(end,z,4),1)
  }

  // Elevated brick arches carry a single set of rails through the glass shed.
  const rail:Path=[[-40,219],[124,280],[298,397],[421,499],[724,826],[938,1070],[1064,1260]]
  path('#65596b80',shift(rail,25,11),79)
  eachSegment(rail,(f,len)=>{
    const y=f(len)[1]
    later(y,()=>{
      strip('#703e38',f,0,-33,len,66)
      for(let i=0;i<27;i++)line(i%5?'#b45c44':'#d37653',f(0,33,i),f(len,33,i))
      for(let i=4;i<len-23;i+=30){
        for(let j=0;j<24;j++){
          const h=round(11+Math.sqrt(12*12-(j-12)**2))
          line(ink,f(i+j,33,1),f(i+j,33,h),2)
          line(j%6?'#506482':ink,f(i+j,33,2),f(i+j,33,h-3))
          line(ochre,f(i+j,33,h),f(i+j,33,h+2))
        }
      }
      strip('#645558',f,0,-33,len,66,29)
      for(let i=1;i<len;i+=5)strip('#433b43',f,i,-32,2,64,29)
      for(const z of [-26,-11,5,20]){
        line(ink,f(0,z,29),f(len,z,29),3)
        line('#f4bf85',f(0,z,30),f(len,z,30))
        line('#d8b484',f(0,z+7,30),f(len,z+7,30))
      }
      for(const z of [-33,33]){
        line('#e49761',f(0,z,29),f(len,z,29),3)
        for(let i=1;i<len;i+=11)line(ink,f(i,z,29),f(i,z,35))
        line(ink,f(0,z,35),f(len,z,35),2)
      }
    })
  })
  later(460,()=>train([130,259],[301,373],yellow))
  later(1071,()=>train([735,821],[920,1031],yellow))
  later(862,()=>{
    const f=axis([422,500],[724,826]),len=443
    const cap=(u:number,t:number):Point=>f(u,t,57+Math.sqrt(max(0,43*43-t*t)))
    // The station canopy is ribbed across the short axis.
    for(let t=-43;t<=43;t++){
      const tone=t<-24?'#9ebcd7':t<-12?'#bed5e1':t<0?'#8aa5bd':t<24?'#62809f':'#3e5b7c'
      line(t%11===0?ink:t%11===1?'#e3e3db':tone,cap(0,t),cap(len,t),3)
    }
    for(let i=0;i<len;i+=13){
      for(let j=-43;j<43;j++)line(i%39?glass:ink,cap(i,j),cap(i,j+1),i%39?1:3)
      if(i%39===0)for(let j=-43;j<42;j++)line('#d1dce5',cap(i+2,j),cap(i+2,j+1))
    }
    poly(ink,[f(0,43,29),f(len,43,29),f(len,43,57),f(0,43,57)])
    for(let i=0;i<len-9;i+=10){
      for(let j=0;j<7;j++){
        const c=choose(['#7ca4c5','#8baac4','#476385'])
        line(c,f(i+j,43,33),f(i+j,43,53))
        if(i%30===0)line('#efb85c',f(i+j,43,34),f(i+j,43,39))
      }
    }
    line(cream,f(0,43,56),f(len,43,56),3)
    for(let j=-43;j<43;j++){
      line(j%8===0?ink:glass,f(len,j,29),cap(len,j),2)
      if(j%8>1)line('#90abc1',f(len,j,50),cap(len,j))
      line(ink,cap(len,j),cap(len,j+1),3)
    }
    for(const h of [32,45,58])line(ink,f(len,-43,h),f(len,43,h),3)
    dot(ink,...f(len,0,66),13);dot(cream,...f(len,0,66),11);dot('#2b995a',...f(len,0,66),9)
  })
  later(775,()=>{
    const f=axis([935,707],[988,665])
    // A parked articulated tram with a black band of windows.
    for(let i=0;i<3;i++){
      const s=i*30
      strip(ink,f,s,-8,29,16)
      for(let j=2;j<19;j++) strip(j>5&&j<15?ink:yellow,f,s,-8,28,16,j)
      for(let j=2;j<26;j+=5){
        line('#6c92ab',f(s+j,8,7),f(s+j,8,13),2)
        line('#34546c',f(s+j+2,8,7),f(s+j+2,8,13))
      }
      strip('#e5e3d8',f,s,-8,28,16,19);strip('#939596',f,s+7,-6,13,11,20)
    }
    line(night,f(0,-7,11),f(0,7,11),6)
    for(const z of [-5,5])dot(cream,...f(0,z,4),2)
  })

  // TV tower with an observation sphere, lit windows and banded antenna.
  later(904,()=>{
    const x=333,y=850
    dot('#796559',x,y,68,46);dot(cream,x,y-3,67,44)
    for(let i=0;i<16;i++){
      const pt=(j:number):Point=>[x+63*cos(PI*j/8),y-6+40*sin(PI*j/8)]
      poly(i%2?'#54718a':'#8199ab',[[x,y-35],pt(i),pt(i+1)])
      line(cream,[x,y-35],pt(i),2)
    }
    for(let h=15;h<311;h++){
      const r=round(22-h/21)
      rect(ink,x-r,y-h,2*r+1)
      rect('#b29a8c',x-r+1,y-h,2*r-2)
      rect('#f1dcc3',x-r+1,y-h,round(1.38*r))
      rect('#fff6de',x-r+4,y-h,round(.65*r))
      if(h%41===0)rect('#d0b8a5',x-r+2,y-h,r*2-4)
      if(h%50<8)rect('#9b6255',x+2,y-h,3,1)
    }
    const cy=y-323
    rect(ink,x-5,cy-168,11,130)
    for(let i=0;i<12;i++){
      rect(i%2?'#d3352c':'#fff4d4',x-4,cy-167+i*10,8,10)
      rect(i%2?'#f7734a':sun,x-3,cy-167+i*10,2,10)
    }
    for(let i=0;i<4;i++){
      dot(ink,x,cy-43-i*8,13-i,5)
      dot('#b9b8b2',x,cy-45-i*8,12-i,4)
    }
    dot(ink,x,cy,49)
    for(let j=-47;j<=47;j++){
      const r=round(Math.sqrt(48*48-j*j))
      for(let i=-r;i<r;i++){
        const l=Math.sqrt(max(0,48**2-j*j-i*i))-.61*i-.75*j
        let color=l<0?'#394869':l<14?'#6c7d9d':l<32?'#9099b5':l<56?'#b7bfd1':l<69?'#e4e6ed':sun
        if((i+j)%10===0||(i-j)%10===0)color=l<20?'#535e77':'#a0a9ba'
        rect(color,x+i,cy+j)
      }
    }
    for(let j=-47;j<=47;j++){
      const dy=cy+3-round(j*j*.0031)
      rect('#574c51',x+j,dy-1,1,16);rect(night,x+j,dy,1,12)
      if((j+49)%7<5){rect('#f6b54d',x+j,dy+2,1,8);rect(sun,x+j,dy+2,1,3)}
    }
  })

  // Fountain of Friendship between Peoples. The 17 bowls descend in a spiral.
  later(599,()=>{
    const x=837,y=568
    dot('#735957',x,y+3,39,33);dot(sun,x,y,39,32)
    dot('#a67a5e',x,y,36,29);dot('#47a6b0',x,y,34,27)
    for(let i=0;i<110;i++){
      const dx=rand()*60-30,dy=rand()*46-23
      if(dx*dx+dy*dy<650)rect(choose([sun,'#a5e2d9','#38bdc0']),x+dx,y+dy,rand()*3,1)
    }
    for(let n=0;n<17;n++){
      const i=(n+8)%17,a=i*.62
      const u=x+cos(a)*(5+i),v=y+sin(a)*(4+.65*i),h=29-i
      rect('#37635f',u-1,v-h,3,h)
      line('#c4f9ef',[u+3,v-h],[u+6,v+1],2)
      dot('#856754',u,v-h,6,3);dot('#d9ab75',u,v-h-2,6,3)
      dot('#94e4ea',u,v-h-3,4,2);rect(sun,u-2,v-h-5,4,2)
    }
  })
  // Urania world clock. No live time is implied on the static atlas.
  later(983,()=>{
    const x=912,y=783
    dot('#8a7871',x+3,y+1,19,7)
    rect(ink,x-4,y-27,9,27);rect('#dbdbce',x-2,y-26,4,26)
    dot(ink,x,y-13,24,7)
    rect(ink,x-24,y-36,49,23)
    for(let i=-22;i<23;i++){
      const t=y-31-round(i*i/105)
      rect(i%7?'#d9d8cd':'#7b869a',x+i,t,1,21)
      rect(i%7?'#b03b29':ink,x+i,t+6,1,9)
      if(i%3)rect(yellow,x+i,t+8,1,5)
    }
    dot(ink,x,y-36,24,6);dot('#f4e3cc',x,y-37,22,5)
    rect(ink,x-2,y-59,5,21)
    for(const a of [-.5,0,.5]){
      for(let j=0;j<100;j++){
        const dx=23*cos(j*.063)
        rect(ink,x+dx,y-54+9*sin(j*.063)+a*dx,2,2)
      }
    }
    for(const [u,v] of [[-18,-43],[16,-63],[22,-53],[-10,-65],[8,-46]]){
      dot(ink,x+u,y+v,4);dot(yellow,x+u,y+v-1,3);rect(sun,x+u-1,y+v-3,2,2)
    }
  })

  layers.sort((a,b)=>a.y-b.y)
  for(const item of layers)item.draw()
  ctx.putImageData(pixels,0,0)
}
