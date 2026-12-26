import { W, H, REST, FRAMES, styles, makeSheet } from './walking-atlas'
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
