import { clamp, type Point } from './camera'

type Navigation = {
  interrupt(): void
  move(dx:number, dy:number, zoom:number, origin?:Point): void
  tap(point: Point): void
}

/** Resolve on release so a drag or pinch can start anywhere. District
 * labels are keyboard shortcuts. A pointer always selects the polygon
 * beneath it, including at a label's transparent edge. */
export function gestures(el: HTMLElement, nav:Navigation) {
  const pointers = new Map<number, Point>()
  const local = (event: MouseEvent) => {
    const rect = el.getBoundingClientRect()
    return {x:event.clientX-rect.left,y:event.clientY-rect.top}
  }
  const metrics = () => {
    const [a,b=a] = pointers.values()
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,span:Math.hypot(a.x-b.x,a.y-b.y)}
  }
  let start:Point, dragging=false, cancelled=false
  let shortcut:HTMLButtonElement|null=null,pending:HTMLButtonElement|null=null

  el.addEventListener('pointerdown', e => {
    if (e.button!==0 || pointers.size>=2) return
    nav.interrupt()
    pending=null
    const pt={x:e.clientX,y:e.clientY}
    if (!pointers.size) {
      start=pt
      shortcut=e.target instanceof Element?e.target.closest<HTMLButtonElement>('.road-label'):null
      dragging=cancelled=false
    } else {
      cancelled=dragging=true
    }
    pointers.set(e.pointerId,pt)
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return
    const a=metrics(), point={x:e.clientX,y:e.clientY}
    if (!dragging && Math.hypot(point.x-start.x,point.y-start.y)<6) return
    // Keep the first few pixels when a tap turns into a pan.
    pointers.set(e.pointerId,point)
    dragging=cancelled=true
    el.classList.add('dragging')
    const b=metrics(), rect=el.getBoundingClientRect()
    nav.move(b.x-a.x,b.y-a.y,a.span>3 && b.span>3 ? b.span/a.span : 1,{x:a.x-rect.left,y:a.y-rect.top})
  })
  function end(e:PointerEvent) {
    if (!pointers.delete(e.pointerId)) return
    const pt=local(e)
    const tap = !cancelled && e.type==='pointerup' && Math.hypot(e.clientX-start.x,e.clientY-start.y)<6
    cancelled=true
    if (!pointers.size) el.classList.remove('dragging')
    // Wait for the compatibility click before showing a dialog. Opening it
    // on pointerup would let a touch also activate the control beneath it.
    if(tap){
      if(shortcut)pending=shortcut
      else nav.tap(pt)
    }
    shortcut=null
  }
  el.addEventListener('click',e=>{
    if(!e.detail)return
    const target=pending
    pending=null
    if(!target&&!(e.target instanceof Element&&e.target.closest('.road-label')))return
    e.preventDefault()
    e.stopPropagation()
    if(target?.isConnected)target.click()
  },true)
  el.addEventListener('pointerup',end)
  el.addEventListener('pointercancel',end)
  el.addEventListener('lostpointercapture',end)
  el.addEventListener('wheel',e=>{
    // Leave the browser's accessibility zoom shortcuts intact.
    if (e.ctrlKey || e.metaKey || e.altKey || !e.deltaY || pointers.size) return
    e.preventDefault()
    nav.interrupt()
    const anchor=local(e)
    const delta=e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? el.clientHeight : 1)
    nav.move(0,0,Math.exp(-clamp(delta,-200,200)*.003),anchor)
  },{passive:false})
}
