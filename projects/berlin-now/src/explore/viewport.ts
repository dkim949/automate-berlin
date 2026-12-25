type Point = { x: number, y: number }
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

/** Track one drag or a two-finger pinch. Ignore controls and browser zoom shortcuts. */
export function gestures(el: HTMLElement, move: (dx: number, dy: number, ratio: number, origin: Point) => void) {
  const pointers = new Map<number, Point>()
  const local = (e: MouseEvent) => {
    const rect = el.getBoundingClientRect()
    return { x: e.clientX - rect.left, y: e.clientY - rect.top }
  }
  function metrics() {
    const [a,b = a] = pointers.values()
    return { x: (a.x+b.x)/2, y: (a.y+b.y)/2, span: Math.hypot(a.x-b.x, a.y-b.y) }
  }
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || (e.target as Element).closest('button') || pointers.size >= 2) return
    pointers.set(e.pointerId, local(e))
    el.setPointerCapture(e.pointerId)
    el.classList.add('dragging')
  })
  el.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return
    const a = metrics()
    pointers.set(e.pointerId, local(e))
    const b = metrics()
    move(b.x-a.x, b.y-a.y, a.span > 3 && b.span > 3 ? b.span/a.span : 1, a)
  })
  const end = (e: PointerEvent) => {
    pointers.delete(e.pointerId)
    if (!pointers.size) el.classList.remove('dragging')
  }
  for (const event of ['pointerup','pointercancel','lostpointercapture'] as const) {
    el.addEventListener(event, end)
  }
  el.addEventListener('wheel', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : 1)
    move(0, 0, Math.exp(-clamp(delta,-200,200)*.002), local(e))
  }, {passive:false})
}

export function viewport(
  map: HTMLElement, land: HTMLElement, width: number, height: number,
  pins: {button: HTMLButtonElement, point: number[]}[],
  districts: {name: string, label: number[]}[],
) {
  const plus = document.querySelector<HTMLButtonElement>('#plus')!
  const minus = document.querySelector<HTMLButtonElement>('#minus')!
  const fit = document.querySelector<HTMLButtonElement>('#fit')!
  const scale = document.querySelector<HTMLOutputElement>('#scale')!
  const midpoint = () => ({x:map.clientWidth/2, y:map.clientHeight/2})
  const maxZoom = 6
  // Use only a few orientation labels at city scale. Other names appear when
  // their district has enough room. Draw them beneath the interactive markers.
  const overview = new Set(['Spandau','Grunewald','Wannsee','Buch','Marzahn','Köpenick',
    'Neukölln','Charlottenburg','Zehlendorf','Rudow','Karow'])
  const labels = districts.filter(d => d.name !== 'Tegel').map(({name,label:[px,py,r]}) => {
    const el = document.createElement('span')
    el.className='locality'
    el.textContent=name
    el.lang='de'
    el.style.left=px/width*100+'%'
    el.style.top=py/height*100+'%'
    land.append(el)
    return {el, px, py, r, prominent:overview.has(name), half:3.3*name.length+4}
  }).sort((a,b) => Number(b.prominent)-Number(a.prominent) || b.r-a.r)
  let lastScale = -1
  function placeLabels(factor: number) {
    if (factor===lastScale) return
    lastScale=factor
    const used = pins.map(({point:[x,y],button}) => ({
      x:x*factor, y:y*factor-50, half:Math.max(63,button.offsetWidth/2), height:72,
    }))
    for (const {px,py,r,el,prominent,half} of labels) {
      const x=px*factor, y=py*factor
      el.hidden = factor < .53 || (!(prominent && factor>=.64) && (factor<1.17 || r*factor < half*.82))
        || used.some(a=>Math.abs(a.x-x)<a.half+half+8 && Math.abs(a.y-y)<a.height+14)
      if (!el.hidden) used.push({x,y,half,height:12})
    }
  }
  let zoom = 1, x = 0, y = 0
  function render() {
    if (!map.clientWidth || !map.clientHeight) return
    const {x:cx,y:cy} = midpoint()
    const factor = Math.min((cx*2-42)/width, (cy*2-60)/height) * zoom
    const w=width*factor, h=height*factor
    const bound = (span: number, center: number) =>
      Math.min(span*.46, Math.max((zoom-1)*center*.7,span/2-center+20))
    x=clamp(x,-bound(w,cx),bound(w,cx))
    y=clamp(y,-bound(h,cy),bound(h,cy))
    const left = cx-w/2+x, top = cy-h/2+y
    Object.assign(land.style, {width:w+'px',height:h+'px',transform:`translate(${left}px,${top}px)`})
    pins.forEach(({button,point}) => {
      const px=left+point[0]*factor, py=top+point[1]*factor
      button.style.left = px+'px'
      button.style.top = py+'px'
      // The place list remains available even if a point moves off screen.
      button.hidden = px<0 || px>cx*2 || py<0 || py>cy*2
    })
    placeLabels(factor)
    Object.assign(map.dataset, {x,y,zoom})
    plus.disabled = zoom >= maxZoom
    minus.disabled = zoom <= 1
    scale.value = Math.round(zoom*100)+'%'
  }
  function move(dx: number, dy: number, ratio=1, origin=midpoint()) {
    const next = clamp(zoom*ratio,1,maxZoom)
    const center = midpoint()
    x += dx + (origin.x-center.x-x)*(1-next/zoom)
    y += dy + (origin.y-center.y-y)*(1-next/zoom)
    zoom = next
    if (zoom === 1) x = y = 0
    render()
  }
  plus.onclick = () => move(0,0,1.4)
  minus.onclick = () => move(0,0,1/1.4)
  fit.onclick = () => move(0,0,0)
  gestures(map,move)
  new ResizeObserver(render).observe(map)
  render()
  return {render,move,fit:() => fit.click()}
}
