// The C study keeps its original coordinate frame. Paint an irregular skyline
// and connecting streets in an apron on the same pixel grid.
export const margin=246
type XY=[number,number]

export function drawPlaza(core: HTMLCanvasElement, edge: HTMLCanvasElement, art: HTMLImageElement) {
  const w=core.width=art.naturalWidth,h=core.height=art.naturalHeight
  edge.width=w+2*margin
  edge.height=h+2*margin
  const g=edge.getContext('2d')!
  g.translate(margin,margin)
  g.lineJoin='round'
  let seed=1207
  function random() {
    seed=Math.imul(seed,1664525)+1013904223>>>0
    return seed/4294967296
  }
  function path(points:XY[]) {
    const p=new Path2D()
    for(const [x,y] of points) p.lineTo(x,y)
    p.closePath()
    return p
  }
  function shape(fill:string|CanvasGradient,pts:XY[],stroke?:string,width=3) {
    const p=path(pts)
    g.fillStyle=fill
    g.fill(p)
    if(stroke) {
      g.strokeStyle=stroke
      g.lineWidth=width
      g.stroke(p)
    }
  }

  // Follow the viaduct, roofs, tram stop, garden and southern shopfronts.
  const base=path([
    [64,0],[600,0],[762,-105],[887,0],[1328,0],[1430,76],[1550,158],
    [1608,216],[1608,271],[1451,443],[1469,530],[1578,729],[1525,789],
    [1523,846],[1454,914],[1372,956],[1182,952],[1066,940],[917,897],
    [842,932],[806,918],[622,937],[528,920],[400,897],[319,881],[152,930],
    [54,875],[88,795],[37,701],[70,603],[4,545],[0,408],[92,331],
    [126,257],[123,68]
  ])
  g.fillStyle='#f0d7b6'
  g.fill(base)
  // Roof plates and facade continue above the original crop.
  const ink='#354054', trim='#f7e6cb'
  shape('#dec3ac',[[840,6],[1036,-120],[1326,50],[1207,196]],ink,5)
  g.save()
  g.clip(base)
  g.drawImage(art,0,0)
  g.restore()
  // Continue the western boulevard and the southern approach along their
  // map axes. Taper the width and lane markings together before meeting gray.
  function street(from:XY,to:XY,near:number,far:number,divided:boolean) {
    const dx=to[0]-from[0],dy=to[1]-from[1],len=Math.hypot(dx,dy)
    const at=(t:number,r:number):XY=>[from[0]+dx*t-dy*r/len,from[1]+dy*t+dx*r/len]
    const strip=(color:string,a:number,b:number,x:number,y:number)=>{
      const paint=g.createLinearGradient(...from,...to)
      paint.addColorStop(0,color)
      paint.addColorStop(.35,color)
      paint.addColorStop(1,color+'00')
      const taper=(t:number)=>1+t*(far/near-1)
      shape(paint,[at(a,x*taper(a)),at(b,x*taper(b)),at(b,y*taper(b)),at(a,y*taper(a))])
    }
    strip('#575771',0,1,-near,near)
    for(const side of [-1,1]) {
      strip('#eee5ca',0,.86,side*near,side*(near-2))
      if(divided) for(let j=0;j<4;j++) {
        const a=j*.19
        const offset=side*near*.51
        strip('#fff4da',a,a+.066,offset-1,offset+1)
      }
    }
    if(divided) {
      strip('#fffce7',0,1,-5,5)
      strip('#a5b84a',0,.92,-3,3)
    }
  }
  street([46,427],[-170,631],44,23,true)
  street([527,20],[642,-38],29,20,false)
  shape('#575771',[[880,861],[918,884],[951,907],[923,940],[891,926],[906,910]])
  street([930,908],[777,1023],18,12,false)
  for(let i=0;i<5;i++){
    const x=893+i*5,y=920-i*4
    shape('#e9e3ce',[[x,y],[x+3,y-2],[x+15,y+14],[x+12,y+16]])
  }

  // A continuous tiled plane avoids a horizontal seam on the long roof.
  const roof:XY[]=[[486,71],[763,-110],[1013,148],[842,310]]
  shape('#c1a8a2',roof,ink,5)
  g.save()
  g.clip(path(roof))
  g.lineWidth=1
  g.strokeStyle='#8c74805e'
  for(let i=-500;i<850;i+=13) {
    g.beginPath()
    g.moveTo(480,i)
    g.lineTo(1020,i+370)
    g.moveTo(480,i+370)
    g.lineTo(1020,i-102)
    g.stroke()
  }
  g.restore()
  shape('#00000000',[[497,71],[763,-102],[1005,148],[842,301]],trim,4)
  shape('#00000000',[[650,87],[762,8],[877,123],[785,189]],trim,4)
  for(const [x,y] of [[545,85],[616,40],[687,-6],[758,-52],[666,140],[810,242],[888,174],[944,123]]) {
    shape('#6a5660',[[x,y],[x+23,y-16],[x+39,y],[x+17,y+17]])
    shape('#4f607b',[[x,y-6],[x+23,y-22],[x+39,y-6],[x+17,y+11]],trim,4)
  }
  shape('#425575',[[695,109],[776,49],[804,74],[723,134]],trim,5)
  for(let i=1;i<8;i++) {
    const x=695+i*10,y=109-i*7.5
    shape('#b0bdcf',[[x,y],[x+1,y],[x+29,y+25],[x+28,y+25]])
  }
  // Match the glass annex below the tall office to the roof edge.
  shape('#b1a09a',[[866,-5],[987,-83],[1006,-69],[1006,81]],ink)
  shape('#ead2bd',[[866,-5],[1006,81],[1006,99],[874,6]],ink)
  for(let x=893;x<1000;x+=14){
    const y=15+(x-893)*.66
    shape('#475c75',[[x,y],[x+10,y+6],[x+10,y+17],[x,y+11]])
  }
  shape('#567392',[[1006,5],[1006,-93],[1199,57],[1199,168]],ink)
  shape('#3b5873',[[1199,168],[1199,57],[1274,-27],[1274,79]],ink)
  g.save()
  g.clip(path([[1007,-94],[1199,57],[1274,-27],[1274,79],[1199,168],[1007,5]]))
  g.fillStyle=trim
  for(let x=1008;x<1274;x+=12) g.fillRect(x,-105,2,290)
  for(let i=0;i<8;i++){
    const y=57+i*16
    shape(trim,[[1007,y-149],[1199,y],[1274,y-84],[1274,y-82],[1199,y+2],[1007,y-147]])
  }
  g.restore()
  shape('#a8a4a8',[[1005,-93],[1087,-167],[1276,-27],[1199,58]],ink,5)
  shape('#9b999e',[[1018,-92],[1087,-156],[1264,-26],[1199,47]],trim)
  shape('#596880',[[1103,-71],[1135,-99],[1184,-61],[1153,-32]],trim,5)

  function antenna() {
    g.drawImage(art,297,0,17,150,297,0,17,150)
    for(let i=0;i<4;i++) {
      g.fillStyle=ink
      g.fillRect(299+i,-16*(i+1),13-i*2,17)
      g.fillStyle=i%2?'#ce4434':'#fff4d7'
      g.fillRect(301+i,-16*(i+1),9-i*2,17)
    }
    g.fillStyle=ink
    g.fillRect(304,-85,3,22)
    g.fillStyle='#ed6042'
    g.fillRect(302,-86,7,6)
  }

  // Keep the foreground on a separate plane. Traffic passes behind the
  // trees while the platform and viaduct remain behind the vehicles.
  core.getContext('2d')!.drawImage(edge,-margin,-margin)
  g.clearRect(3,3,w-6,h-6)

  // Screen cut track ends with stepped crowns. Trees on the outside
  // lose saturation toward the unfinished gray blocks.
  function tree(x:number,y:number,r:number,muted:boolean) {
    const colors=muted ? ['#758781','#879786','#99aa8a','#abb993','#c9cf9d'] :
      ['#354331','#536331','#84902d','#b5bb37','#fbe970']
    g.fillStyle='#38415735'
    g.beginPath()
    g.ellipse(x+r*.36,y+r*1.3,r*.93,r*.34,0,0,Math.PI*2)
    g.fill()
    g.fillStyle='#67483b'
    g.fillRect(x-4,y,8,r*1.36)
    g.fillStyle='#c48c5e'
    g.fillRect(x-3,y,2,r*1.34)
    for(let i=0;i<12;i++){
      const a=i*2.4, d=r*Math.sqrt(1-i/12)*.72
      const u=x+Math.sin(a)*d,v=y+Math.cos(a)*d-i*r*.04
      const radius=r*(.31+random()*.18)
      for(let j=0;j<2;j++) {
        const step=j?2:4
        for(let dy=-radius;dy<=radius;dy+=step) {
          const extent=Math.sqrt(radius*radius-dy*dy)
          for(let dx=-extent;dx<extent;dx+=step) {
            if(j && random()<.39) continue
            const light=1.28-(dy+.45*dx)/radius+(random()-.45)*2+j*.64
            g.fillStyle=colors[Math.max(0,Math.min(4,Math.floor(light)))]
            g.fillRect(Math.round(u+dx),Math.round(v+dy),step,step)
          }
        }
      }
    }
  }
  const groves:XY[][]=[
    [[84,40],[136,-10],[263,9],[285,-18]],[[140,267],[109,312],[72,345]],
    [[-21,587],[50,665],[16,753],[65,873],[193,937],[387,917],[574,955],[653,932],[702,935],[764,914]],
    [[978,952],[1019,945],[1143,961],[1280,954],[1380,930],[1473,890]],
    [[1554,714],[1493,573],[1431,473],[1548,373],[1623,287],[1590,183],[1482,116],[1404,65],[1355,64]],
    [[1368,155],[1337,76],[1339,-23]],[[346,10],[435,-12],[474,14]]
  ]
  for(const grove of groves) {
    const trees:{x:number,y:number,r:number,muted:boolean}[]=[]
    for(let i=1;i<grove.length;i++) {
      const [x,y]=grove[i-1],[u,v]=grove[i]
      const n=Math.ceil(Math.hypot(u-x,v-y)/45)
      for(let j=0;j<n;j++) {
        const a=x+(u-x)*j/n,b=y+(v-y)*j/n
        trees.push({x:a,y:b+random()*27,r:28+random()*24,muted:false})
        if(random()>.33) trees.push({x:a+(a<300?-49:a>1380?48:13),y:b+(b<280?-43:b>800?56:0),r:14+random()*20,muted:true})
      }
    }
    trees.sort((a,b)=>a.y-b.y).forEach(t=>tree(t.x,t.y,t.r,t.muted))
  }
  tree(416,9,38,false)
  tree(781,895,38,false)
  tree(984,934,39,false)
  tree(1163,927,44,false)
  tree(389,894,39,false)
  tree(92,524,35,false)
  tree(56,538,29,true)
  antenna()
  tree(1100,944,48,false)
  tree(1138,928,33,false)
  tree(1506,282,48,false)
  tree(1454,315,38,false)
}
