import { Container, type Application } from 'pixi.js'
import { W, H } from './lighting'

// Both the highlight and locator use the exact camera transforms. A tall
// screen sees a narrower slice of the 768 x 432 station view.
export function makeCamera(root:HTMLElement,app:Application,world:Container,image:HTMLImageElement){
  const target=root.querySelector<HTMLElement>('#zoom-target')!
  const marker=root.querySelector<HTMLElement>('#viewbox')!
  const overview=root.querySelector<HTMLButtonElement>('#overview')!
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
  image.alt=''
  image.draggable=false
  marker.before(image)

  let dirty=true, destination:boolean|undefined
  let zoom=0, from=0, start=0, moving=false
  let far={scale:1,x:0,y:0}, near=far
  const observer=new ResizeObserver(()=>{dirty=true})
  observer.observe(root)

  function layout(){
    const sw=Math.max(1,root.clientWidth),sh=Math.max(1,root.clientHeight)
    const res=Math.min(devicePixelRatio||1,2200/sw,1600/sh)
    const w=Math.max(1,Math.round(sw*res)),h=Math.max(1,Math.round(sh*res))
    app.renderer.resize(w,h)
    const scale=Math.max(w/W,h/H)
    const zoomScale=Math.max(w/768,h/432)
    const vw=w/scale,vh=h/scale,zw=w/zoomScale,zh=h/zoomScale
    // Keep the entire destination within the preview, even on an ultrawide.
    const cx=Math.min(1100,W-vw/2,1024+.46*vw-zw/2)
    const cy=Math.min(H-vh/2,Math.max(H/2,696+zh/2-.46*vh))
    far={scale,x:Math.round(w/2-cx*scale),y:Math.round(h/2-cy*scale)}
    near={scale:zoomScale,x:Math.round(w/2-1024*zoomScale),y:Math.round(h/2-696*zoomScale)}
    const left=-near.x/zoomScale,top=-near.y/zoomScale
    const box=(el:HTMLElement,x:number,y:number,width:number,height:number)=>{
      Object.assign(el.style,{left:x*100+'%',top:y*100+'%',width:width*100+'%',height:height*100+'%'})
    }
    box(target,(left*scale+far.x)/w,(top*scale+far.y)/h,zw*scale/w,zh*scale/h)
    box(marker,left/W,top/H,zw/W,zh/H)
    dirty=false
  }

  function update(detail:boolean){
    if (!dirty && destination===detail && !moving) return false
    if (dirty) layout()
    const now=performance.now()
    if (destination!==detail){
      from=zoom
      start=now+(detail&&zoom===0?200:0)
      moving=destination!==undefined
      destination=detail
    }
    const p=moving&&!motion.matches?Math.max(0,Math.min(1,(now-start)/510)):1
    moving=p<1
    zoom=from+(Number(detail)-from)*p*p*(3-2*p)
    const blend=(a:number,b:number)=>a+(b-a)*zoom
    world.scale.set(blend(far.scale,near.scale))
    world.position.set(blend(far.x,near.x),blend(far.y,near.y))
    root.dataset.view=moving?(p===0&&detail?'preview':'moving'):(detail?'detail':'full')
    overview.hidden=moving||!detail
    return true
  }
  return {update,get progress(){return zoom}}
}
