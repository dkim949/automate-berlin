import { CanvasSource, Container, Rectangle, Sprite, Texture } from 'pixi.js'

/** Pedestrian art and choreography, expressed in the 1672 by 941 plaza coordinates. */
type Point = readonly [number, number]
interface Walk {
  points: readonly Point[]
  lengths: number[]
  distance: number
  pace: number
  offset: number
  dwell: number
  height: number
}

// Each 28×30 cell has the same foot origin (14, 29). A separate standing
// pose is important when people pause at the fountain or wait for a friend.
const W = 28, H = 30, REST = 8, FRAMES = REST + 1
const ink = '#251927'
const coats = [
  ['#ffd374','#e99a19','#a6531a'], ['#80b2db','#3a689a','#303e68'],
  ['#fd9473','#d44943','#842f38'], ['#81cfb3','#36857c','#194e58'],
  ['#ffda9d','#c78d60','#89463b'], ['#b2b4ee','#6868a4','#443665'],
  ['#d1e480','#729342','#39503e'], ['#ffb9c9','#cf6173','#953d56'],
  ['#c5d5e0','#687994','#37455d'], ['#fff8dd','#ede0bb','#aa8466'],
]
const hair = [
  ['#33252c','#6a4240'], ['#563126','#994f2b'], ['#c17d38','#ffd673'],
  ['#222336','#51485d'], ['#953f23','#e97f3c'], ['#605757','#c0b9a2']
]
const skins = [['#ffcf97','#d88458'],['#dc9361','#a6553f'],['#a75e3b','#743931'],['#ffe0ad','#ce7e54']]
const face = [
  '...#######...',
  '..#hHHHHhh#..',
  '.#hHHhhhhhh#.',
  '.#hhhhhhhhh#.',
  '#hhhhhh#hhhhh#',
  '#hhhhh#ss#ss#',
  '#hhhhdsssss#.',
  '.#hhdsdss#s#.',
  '.#hdsdsss#s#.',
  '..#hddssss#..',
  '...###dd##...',
]
const styles = 36

/** One small transparent atlas, generated once. No scene allocations per sprite frame. */
function makeSheet() {
  const sheet = document.createElement('canvas')
  sheet.width = W * FRAMES
  sheet.height = H * styles + 24
  const p = sheet.getContext('2d')!
  const box = (x:number,y:number,w:number,h:number,c:string) => {
    p.fillStyle = c
    p.fillRect(x,y,w,h)
  }
  // Rasterize short limb segments on the pixel grid without antialiasing.
  function limb(x:number,y:number,X:number,Y:number,size:number,c:string) {
    const n = Math.max(1,Math.abs(X-x),Math.abs(Y-y))
    const r = Math.floor(size/2)
    for (let i=0;i<=n;i++) {
      box(Math.round(x+(X-x)*i/n)-r,Math.round(y+(Y-y)*i/n)-r,size,size,c)
    }
  }
  for (let style=0;style<styles;style++) {
    const [rim,coat,shade] = coats[(style*7)%coats.length]
    const [locks,shine] = hair[[0,3,1,2,0,4,1,3,5,0,1,3,2][style%13]]
    const [skin,blush] = skins[[0,1,0,3,2,0,3,1,0,2,3][style%11]]
    const [bagHi,bag,bagLo]=coats[(style*7+4)%coats.length]
    const hat = style%9===1 || style%9===6
    const bob = style%6===2 || style%6===5
    const longCoat = style%5===2 || style%7===4
    const pack = style%3!==0 && !longCoat
    const leg = style%4===0 ? '#5d3d37' : '#354769'
    const jeans = style%4===0 ? '#8a593d' : '#5875a0'
    for (let frame=0;frame<FRAMES;frame++) {
      p.setTransform(1,0,0,1,frame*W,style*H)
      const resting=frame===REST
      const lift=resting?0:[0,0,-1,-1,0,0,-1,-1][frame]
      const swing=resting?0:[-3,-2,0,2,3,2,0,-2][frame]
      const legAt = (far:boolean) => {
        const step=(frame+(far?4:0))%8
        const dx=resting?(far?2:-2):[4,2,0,-2,-4,-3,0,3][step]
        const up=resting?0:[0,0,0,0,0,2,3,2][step]
        const x=14+dx, y=27-up
        const knee=14+Math.round(dx*.5)+(up?2:0)
        limb(14,19+lift,knee,23+lift,5,ink)
        limb(knee,23+lift,x,y-1,5,ink)
        limb(14,19+lift,knee,23+lift,3,far?'#273044':leg)
        limb(knee,23+lift,x,y-1,3,far?'#273044':leg)
        if (!far) limb(knee+1,23+lift,x+1,y-2,1,jeans)
        box(x-2,y-1,5,3,ink)
        box(x-1,y,5,2,ink)
        box(x-1,y,4,1,far?'#805036':'#bb7142')
      }
      legAt(true)
      legAt(false)
      p.translate(0,lift)
      const armAt = (far:boolean) => {
        const x=far?18:12, hand=x+(far?-swing:swing)
        const y=19-Math.floor(Math.abs(swing)*.8)
        limb(x,14,hand,y,5,ink)
        limb(x,14,hand,y,3,far?shade:coat)
        box(hand-1,y,3,3,ink)
        box(hand-1,y,2,2,far?blush:skin)
        if (!far) limb(x-1,14,hand-1,y-2,1,rim)
      }
      armAt(true)
      box(10,12,9,9,ink)
      box(9,14,11,7,ink)
      box(10,14,9,6,shade)
      box(12,13,6,7,coat)
      box(17,14,1,5,rim)
      if (longCoat) {
        box(8,19,13,4,ink)
        box(9,19,11,3,shade)
        box(12,18,7,4,coat)
        box(17,18,1,3,rim)
      }
      if (bob) {
        box(7,8,7,7,ink)
        box(8,9,5,5,locks)
        box(8,9,1,3,shine)
      }
      if (pack) {
        box(6,14,6,7,ink)
        box(5,16,6,5,ink)
        box(7,15,4,5,bagLo)
        box(6,16,4,4,bag)
        box(8,15,2,2,bagHi)
        box(6,18,3,1,bagLo)
        box(12,13,2,4,bagLo)
      }
      armAt(false)
      if (style%3===0) {
        box(10,12,9,2,bag)
        box(15,13,2,4,bag)
        box(15,13,1,3,bagHi)
      }
      const colors:Record<string,string> = {'#':ink,h:locks,H:shine,s:skin,d:blush}
      for (let y=0;y<face.length;y++) {
        const row=face[y]
        for (let x=0;x<row.length;x++) {
          const c=colors[row[x]]
          if (c) box(8+x,2+y,1,1,c)
        }
      }
      // Eye, cheek, and a single sunlit pixel on the forehead.
      box(17,8,1,2,ink)
      box(14,9,2,1,skin)
      box(16,10,1,1,blush)
      box(18,9,1,1,skin)
      box(19,7,1,1,skin)
      box(20,7,1,2,ink)
      if (style%6===2 || style%8===7) {
        box(6,3,5,5,ink)
        box(7,4,3,3,locks)
        box(7,4,2,1,shine)
        box(10,6,1,1,rim)
      }
      if (hat) {
        box(10,1,9,4,ink)
        box(9,3,11,3,ink)
        box(11,2,7,3,coat)
        box(10,4,9,1,shade)
        box(12,2,4,1,rim)
        if (style%9===1) {
          box(16,4,7,2,ink)
          box(17,4,5,1,coat)
        } else {
          box(13,0,3,2,ink)
          box(14,0,1,2,rim)
        }
      }
    }
  }
  // A single shared footprint, stored underneath the walking frames.
  p.setTransform(1,0,0,1,0,H*styles)
  p.fillStyle='#372446'
  p.beginPath()
  p.ellipse(32,12,31,11,0,0,Math.PI*2)
  p.fill()
  return sheet
}

// Walking paths follow the empty paving of day.png. Each end has a short
// pause before turning around. First three are also the station study.
const routes: Point[][] = [
  [[735,650],[785,659],[896,661],[988,624]],
  [[717,744],[834,707],[942,702],[1107,640]],
  [[1018,595],[1076,570],[1128,547],[1145,524]],

  [[1339,523],[1380,474],[1475,495]],
  [[483,781],[525,761],[555,778],[645,794]],
  [[1117,876],[1188,813],[1293,777]],
  [[1032,422],[1105,417],[1164,410],[1290,408],[1374,414]],
  [[341,912],[381,899],[491,875],[575,834]],
  [[1344,309],[1350,355],[1366,403],[1452,462]],
  [[903,357],[956,382],[983,393]],
  [[440,730],[478,709],[527,690]],
  [[1022,860],[1090,834],[1179,799],[1272,764]],
  [[1306,608],[1373,543],[1458,518]],
  [[995,603],[1096,604],[1153,573]],
  [[54,815],[96,810],[120,796]],
  [[532,844],[667,790],[768,763]],
  [[1333,471],[1363,454],[1414,457],[1513,501]],
  [[841,685],[937,665],[1040,669]],
  [[899,330],[960,310],[999,308]],
  [[1040,435],[1048,472],[1072,502]],
  [[965,910],[1100,865],[1189,829]],
  [[464,758],[461,781],[530,797],[612,811]],
  [[1233,908],[1167,896],[1082,881]],
  [[1308,226],[1330,242],[1351,268]],
  [[1324,240],[1333,284],[1352,372]],
  [[1142,493],[1088,517],[1034,539]],
  [[1343,564],[1454,512],[1539,501]],
  [[740,722],[804,680],[906,635]],
  [[1020,640],[1110,636],[1169,606]],
  [[539,783],[623,773],[688,764]],
  [[1343,390],[1333,426],[1337,451]],
  [[1012,307],[956,317],[901,338]],
  [[1076,935],[1173,910],[1245,916]],
  [[459,745],[514,727],[532,711]],
  [[1126,408],[1210,398],[1320,415]],
  [[1574,548],[1651,532],[1687,510]],
]

function buildWalks():Walk[] {
  return routes.map((points,i) => {
    let distance = 0
    const lengths = [0]
    for (let j=1;j<points.length;j++) {
      const [x,y]=points[j], [u,v]=points[j-1]
      distance += Math.hypot(x-u,y-v)
      lengths.push(distance)
    }
    const height=points[0][1] < 420 ? 34+(i*3)%6 : 41+(i*5)%14
    return {points,lengths,distance,height,
      pace:height*(.45+(i*13%9)*.026),
      offset:i===0 ? .08 : i===26 ? .05 : i===1 ? .23 : (i*.618034)%1,
      dwell:1.75+(i*11%13)*.32,
    }
  })
}

function amount(hour:number) {
  // Linear ramps keep the plaza from suddenly emptying on the hour.
  const stops=[[0,10],[4,4],[6,14],[8,36],[11,28],[15,31],[18,36],[21,22],[24,10]]
  for (let i=1;i<stops.length;i++) {
    const [x,y]=stops[i-1], [u,v]=stops[i]
    if (hour<=u) return y+(v-y)*(hour-x)/(u-x)
  }
  return 10
}

export function createPeople(parent:Container) {
  // The atlas is immutable. Pixi uploads one small source; moving an actor
  // only changes its transform or which rectangle of the atlas is used.
  const source = new CanvasSource({resource:makeSheet(),scaleMode:'nearest'})
  const shadowFrame = new Texture({source,frame:new Rectangle(0,H*styles,64,24)})
  const shadows=parent.addChild(new Container())
  const bodies=parent.addChild(new Container())
  bodies.sortableChildren=true
  const actors=buildWalks().map((w,index)=>{
    const poses=Array.from({length:FRAMES},(_,i)=>
      new Texture({source,frame:new Rectangle(i*W,(index%styles)*H,W,H)}))
    const body=bodies.addChild(new Sprite(poses[REST]))
    body.anchor.set(.5,1)
    const scaleX=2*Math.round(w.height*W/H/2)/W
    body.scale.set(scaleX,w.height/H)
    const shadow=shadows.addChild(new Sprite(shadowFrame))
    shadow.anchor.set(.5)
    shadow.scale.set(w.height*.58/62,w.height*.18/22)
    shadow.rotation=-.17
    return {w,index,poses,body,shadow,scaleX}
  })
  const ordered=actors.slice()
  return function drawPeople(seconds:number,hour:number,rain:number,night:number,
    snow:number,zoom:number) {
    const count=amount(hour)
    shadows.alpha=.26-.12*night-.04*rain-.035*snow
    for (const {w,index,body,shadow,poses,scaleX} of actors) {
      const alpha=Math.min(1,Math.max(0,(count-index-.45)*10))*(index<3?1:1-zoom)
      body.visible=shadow.visible=alpha>0
      if (!alpha) continue
      body.alpha=shadow.alpha=alpha
      const moving=w.distance/w.pace
      const half=moving+w.dwell
      const time=(seconds+2*half*w.offset)%(2*half)
      const t=time%half
      const returning=time>=half
      const distance=Math.min(t*w.pace,w.distance)
      const at=returning ? w.distance-distance : distance
      let k=1
      while (k<w.lengths.length-1 && w.lengths[k]<at) k++
      const f=(at-w.lengths[k-1])/(w.lengths[k]-w.lengths[k-1])
      const [x,y]=w.points[k-1], [endX,endY]=w.points[k]
      body.position.set(Math.round(x+(endX-x)*f),Math.round(y+(endY-y)*f))
      shadow.position.set(body.x-w.height*.09,body.y-1)
      body.scale.x=returning !== (endX<x) ? -scaleX : scaleX
      const frame=t>=moving ? REST : Math.floor(distance*8/(w.height*.57))%8
      body.texture=poses[frame]
    }
    // Change Pixi's draw order only when the relative foot order changes.
    ordered.sort((a,b)=>a.body.y-b.body.y)
    for (let i=0;i<ordered.length;i++) ordered[i].body.zIndex=i
  }
}
