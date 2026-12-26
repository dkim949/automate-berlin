import { clamp, type Point } from './camera'

type Navigation = {
  interrupt(): void
  move(dx:number, dy:number, zoom:number, origin?:Point): void
  pinOrigin(button: HTMLElement): Point
}

/** Resolve a tap on release. A drag and a two-finger gesture can both begin
 * over a place marker without triggering its click. Browser keyboard clicks
 * have detail zero and remain native. */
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
  let pending:HTMLButtonElement | null = null
  let wheel: {mouse:Point, anchor:Point} | undefined
  function release(){wheel=undefined}
  function checkMotion(mouse:Point) {
    if(wheel && Math.hypot(wheel.mouse.x-mouse.x,wheel.mouse.y-mouse.y)>=8) release()
  }
  el.addEventListener('pointerleave',release)
  window.addEventListener('blur',release)

  el.addEventListener('pointerdown', e => {
    if (e.button!==0 || pointers.size>=2) return
    wheel=undefined
    nav.interrupt()
    const pt=local(e)
    if (!pointers.size) {
      start=pt
      dragging=cancelled=false
      pending=(e.target as Element).closest<HTMLButtonElement>('.pin')
    } else {
      cancelled=dragging=true
      pending=null
    }
    pointers.set(e.pointerId,pt)
    el.setPointerCapture(e.pointerId)
  })
  el.addEventListener('pointermove', e => {
    checkMotion(local(e))
    if (!pointers.has(e.pointerId)) return
    const a=metrics(), point=local(e)
    if (!dragging && Math.hypot(point.x-start.x,point.y-start.y)<6) return
    // Keep the first few pixels when a tap turns into a pan.
    pointers.set(e.pointerId,point)
    dragging=cancelled=true
    pending=null
    el.classList.add('dragging')
    const b=metrics()
    nav.move(b.x-a.x,b.y-a.y,a.span>3 && b.span>3 ? b.span/a.span : 1,a)
  })
  function end(e:PointerEvent) {
    if (!pointers.delete(e.pointerId)) return
    const pt=local(e)
    const target = !cancelled && e.type==='pointerup' && Math.hypot(pt.x-start.x,pt.y-start.y)<6 ? pending : null
    cancelled=true
    pending=null
    if (!pointers.size) el.classList.remove('dragging')
    target?.click()
  }
  el.addEventListener('pointerup',end)
  el.addEventListener('pointercancel',end)
  el.addEventListener('lostpointercapture',end)
  el.addEventListener('click',e=>{
    if (e.detail>0 && (e.target as Element).closest('.pin')) {
      e.preventDefault()
      e.stopPropagation()
    }
  },true)
  el.addEventListener('wheel',e=>{
    // Leave the browser's accessibility zoom shortcuts intact.
    if (e.ctrlKey || e.metaKey || e.altKey || !e.deltaY || pointers.size) return
    e.preventDefault()
    nav.interrupt()
    // The marker collapses during zoom. Keep its geographical anchor across
    // pauses and reversals until the user actually moves away from the start.
    const mouse=local(e)
    checkMotion(mouse)
    const pin=(e.target as Element).closest<HTMLElement>('.pin')
    if(!wheel && pin) wheel={mouse,anchor:nav.pinOrigin(pin)}
    const anchor=wheel?.anchor ?? mouse
    const delta=e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? el.clientHeight : 1)
    nav.move(0,0,Math.exp(-clamp(delta,-200,200)*.003),anchor)
  },{passive:false})
  return release
}
