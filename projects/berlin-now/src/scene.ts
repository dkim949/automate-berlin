import { Application, Container, Sprite, Texture } from 'pixi.js'
import { W,H, surface, nightMap, wetMap, occluders, fountain, clockAndSign } from './lighting'
import { createPeople } from './people'
import { createTransit } from './transit'
import type { Sky } from './weather'
import dayURL from './day.png'

export type Frame={sky:Sky|'unknown'; night:number; hour:number; time:string; temperature:string; study:boolean}

const shade:Record<Frame['sky'],number>={clear:0,unknown:.45,cloudy:1,rain:1.25,snow:.54}

function makeWeather(parent:Container) {
  // One sprite pool with a shared texture for rain and another for snow.
  const drop=surface(6,17), flake=surface(7,7)
  drop.strokeStyle='#e2f6ff'
  drop.lineWidth=1.6
  drop.beginPath(); drop.moveTo(5,0);drop.lineTo(1,16);drop.stroke()
  flake.fillStyle='white';flake.fillRect(1,1,5,5);flake.fillRect(0,2,7,3);flake.fillRect(2,0,3,7)
  const shower=Texture.from(drop.canvas), snowfall=Texture.from(flake.canvas)
  const pool=Array.from({length:460},(_,i)=>{
    const node=parent.addChild(new Sprite(shower))
    const z=.4+(i*137%577)/600
    node.scale.set(z)
    return {node,x:(i*1117)%W,y:(i*791)%H,z}
  })
  let last=false
  return (t:number,rain:number,snow:number)=>{
    parent.visible=rain+snow>.01
    if(!parent.visible)return
    const winter=snow>rain
    const count=Math.floor((winter?snow:rain)*pool.length)
    let i=0
    for(const {node,x,y,z} of pool){
      if(last!==winter)node.texture=winter?snowfall:shower
      node.visible=i++<count
      if(!node.visible) continue
      const dy=y+t*z*(winter?50:516)
      node.alpha=(winter?.79:.46)*Math.min(z,1)
      node.y=Math.floor(dy%(H+20))-12
      node.x=Math.floor(((x-.25*dy+(winter?18*Math.sin(t*.85+y):0))%W+W)%W)
    }
    last=winter
  }
}

export async function makeScene(root:HTMLElement){
  const img = new Image()
  img.src=dayURL
  await img.decode()
  const app = new Application()
  await app.init({width:W,height:H,autoStart:false,antialias:false,
    preference:['webgl','canvas'],powerPreference:'low-power',background:0x18223d})
  root.prepend(app.canvas)
  app.canvas.setAttribute('aria-label','Alexanderplatz, Berlin')
  app.canvas.dataset.renderer=app.renderer.constructor.name
  const world=app.stage.addChild(new Container())
  const layer=(source:HTMLCanvasElement|HTMLImageElement)=>{
    const sprite=world.addChild(new Sprite(Texture.from(source)))
    sprite.texture.source.scaleMode='linear'
    return sprite
  }
  const base=layer(img)
  base.width=W;base.height=H
  const nightImage=nightMap(img)
  const night=layer(nightImage)
  const wet=layer(wetMap())
  const people=world.addChild(new Container())
  const walking=createPeople(people)
  const transit=createTransit()
  // Only the southern part of the city contains moving vehicles.
  const rolling=surface(W,H-360)
  const vehicles=layer(rolling.canvas)
  vehicles.y=360
  // Use matching cutouts so the poles and rooftops blend through dusk and cloud changes.
  const cutout=(image:HTMLImageElement|HTMLCanvasElement)=>{
    const front=surface()
    occluders(front,image)
    return layer(front.canvas)
  }
  const foreground=cutout(img),nightForeground=cutout(nightImage)
  const led=surface(450,375),sign=layer(led.canvas)
  sign.position.set(1150,302)
  const sparkle=surface(1080,620),lights=layer(sparkle.canvas)
  lights.position.set(243,0)
  const weather=makeWeather(world.addChild(new Container()))
  let prevStudy=false,dirty=true
  function resize(study:boolean){
    const sw=root.clientWidth,sh=root.clientHeight
    const res=Math.min(devicePixelRatio||1, 2200/sw,1600/sh)
    const w=Math.max(1,Math.round(sw*res)),h=Math.max(1,Math.round(sh*res))
    app.renderer.resize(w,h)
    const scale=Math.max(w/(study?768:W),h/(study?432:H))
    world.scale.set(scale)
    const sx=study?1024:Math.max(W/2,Math.min(1100,W-w/(scale*2)))
    const sy=study?696:H/2
    world.position.set(Math.round(w/2-sx*scale),Math.round(h/2-sy*scale))
    dirty=false;prevStudy=study
  }
  const observer=new ResizeObserver(()=>{dirty=true})
  observer.observe(root)
  let darkness=0,rain=0,snow=0,gray=0,life=0,lastText='',t=0
  let first=true
  app.ticker.maxFPS=30
  app.ticker.minFPS=5
  // Render only dirty frames when the user has stopped motion.
  app.ticker.remove(app.render,app)
  const run=(get:()=>Frame,paused:()=>boolean)=>{
    let wasPaused=false,lastKey=''
    app.ticker.add(ticker=>{
      const state=get()
      const key=[state.sky,state.night,state.time,state.temperature,state.study].join('/')
      const still=paused()
      const changed=dirty||prevStudy!==state.study
      if(still&&wasPaused&&!changed&&key===lastKey)return
      if(changed)resize(state.study)
      const dt=still?0:Math.min(.15,ticker.deltaMS/1000)
      t+=dt
      const f=first||still?1:1-Math.exp(-dt*3)
      first=false
      if(state.study!==lastKey.endsWith('/true')) t=0
      darkness+=(state.night-darkness)*f
      const precipFade=state.sky==='unknown'?1:f
      rain+=((state.sky==='rain'?1:0)-rain)*precipFade
      snow+=((state.sky==='snow'?1:0)-snow)*precipFade
      gray+=(shade[state.sky]-gray)*f
      const tint=(r:number,g:number,b:number)=>Math.round(r)*65536+Math.round(g)*256+Math.round(b)
      base.tint=foreground.tint=tint(255-62*gray,255-40*gray,255-14*gray)
      night.tint=nightForeground.tint=tint(255-44*gray,255-31*gray,255-17*gray)
      night.alpha=nightForeground.alpha=darkness
      wet.alpha=rain*.92
      walking(t,state.hour,rain,darkness,snow,state.study)
      rolling.setTransform(1,0,0,1,0,-360)
      rolling.clearRect(0,360,W,H-360)
      transit(rolling,t,state.hour,darkness,state.study)
      vehicles.texture.source.update()
      const message=state.time+state.temperature+(darkness>.2)
      if(message!==lastText){
        led.setTransform(1,0,0,1,-1150,-302);led.clearRect(1150,302,450,375)
        clockAndSign(led,state.hour,state.time,state.temperature,darkness)
        sign.texture.source.update()
        lastText=message
      }
      if(life++%3===0||key!==lastKey){
        sparkle.setTransform(1,0,0,1,-243,0);sparkle.clearRect(243,0,1080,620)
        fountain(sparkle,t,darkness)
        lights.texture.source.update()
      }
      weather(t,rain,snow)
      app.render()
      lastKey=key;wasPaused=still
    })
    function visible(){
      if(document.hidden)app.stop()
      else {dirty=true;app.start()}
    }
    document.addEventListener('visibilitychange',visible)
    visible()
  }
  return {run}
}
