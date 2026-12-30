// North-up projected units from the Berlin snapshot. The origin is at its
// northwest corner. Scale is CSS pixels per map unit, independent of DPR.
export type Point = { x: number, y: number }
export type View = Point & { scale: number }
export type Size = { width: number, height: number }
export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
export const mix = (n:number,lo:number,hi:number) => clamp((n-lo)/(hi-lo),0,1)
export const limit = 260

export function fit(size: Size, area: Size): View {
  const {width:w, height:h} = size
  const portrait = w <= 760 && h >= w
  const side = h <= 560 ? 176 : h <= 700 ? 230 : clamp(w*.23,246,350)
  const left = portrait ? 18 : side
  const compact = portrait && h<680
  const top = portrait ? compact ? 104 : 125 : h<650?28:56
  const bottom = portrait ? compact?216:clamp(.2*h,112,196)+177 : (h <= 560 ? 66 : 76)
  const scale = Math.max(.05,Math.min((w-left-(portrait?18:44))/area.width,(h-top-bottom)/area.height))
  // On the first screen the cards and controls reserve margins. Map input is
  // always in full viewport coordinates, including when those cards recede.
  return {
    x: area.width/2 - (left-(portrait?18:44))/(2*scale),
    y: area.height/2 + (bottom-top)/(2*scale),
    scale,
  }
}

export function project(view:View,size:Size,x:number,y:number):Point {
  return {x:size.width/2+(x-view.x)*view.scale,y:size.height/2+(y-view.y)*view.scale}
}

export function unproject(view:View,size:Size,x:number,y:number):Point {
  return {x:view.x+(x-size.width/2)/view.scale,y:view.y+(y-size.height/2)/view.scale}
}

export function constrain(view:View,size:Size,area:Size,selected=false):View {
  const home=fit(size,area)
  const scale=clamp(view.scale,home.scale,limit)
  if (scale<=home.scale*1.00001) return home
  // Expand the allowed centre continuously from "fit" to the full extent.
  // A selected outline may need almost the home scale on wide, short screens.
  const extent = selected?1:mix(scale/home.scale,1,1.7)
  const bound = (value:number, start:number, length:number) =>
    clamp(value,start*(1-extent),start*(1-extent)+length*extent)
  return {x:bound(view.x,home.x,area.width), y:bound(view.y,home.y,area.height), scale}
}

export function move(view:View, size:Size, area:Size, dx:number, dy:number,
  ratio:number, origin?:Point,selected=false):View {
  const scale=clamp(view.scale*ratio,fit(size,area).scale,limit)
  const ox=origin ? origin.x-size.width/2 : 0
  const oy=origin ? origin.y-size.height/2 : 0
  // The geographical point at the old gesture midpoint must move with it.
  return constrain({
    x:view.x+ox/view.scale-(ox+dx)/scale,
    y:view.y+oy/view.scale-(oy+dy)/scale,scale,
  }, size, area, selected)
}

// Interpolate centre and scale in screen space. A short automatic trip looks
// out far enough to show the distance before closing in on the destination.
export function flight(a:View,b:View,size:Size,t:number):View {
  if (t<=0) return a
  if (t>=1) return b
  const u=t*t*(3-2*t)
  const distance=Math.hypot((a.x-b.x)/size.width,(a.y-b.y)/size.height)
  const mid=Math.min(a.scale,b.scale,.60/Math.max(distance,1e-6))
  const zoomIn = b.scale>=a.scale
  const far=mid<Math.min(a.scale,b.scale)*.6
  const split = far ? .5 : zoomIn ? .28 : .72
  const scale=u<split ? a.scale*(mid/a.scale)**(u/split) : mid*(b.scale/mid)**((u-split)/(1-split))
  const pan = far ? mix(u,.32,.68) : zoomIn ? mix(u,0,.54) : mix(u,.46,1)
  const k = pan*pan*(3-2*pan)
  return {x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,scale}
}
