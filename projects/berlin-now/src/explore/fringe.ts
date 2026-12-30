// Make a soft transition from the perspective study to the overhead street map.
// Every painting keeps its native dimensions. Apply once, never during a pan.
export function featherScene(g:CanvasRenderingContext2D) {
  const {width:w,height:h}=g.canvas
  g.save()
  g.globalCompositeOperation='destination-out'
  for(const [x,y,a,b] of [[0,0,43,0],[w,0,w-43,0],[0,0,0,14],[0,h,0,h-27]]){
    const mask=g.createLinearGradient(x,y,a,b)
    mask.addColorStop(0,'#000')
    mask.addColorStop(.52,'#0004')
    mask.addColorStop(1,'#0000')
    g.fillStyle=mask
    g.fillRect(0,0,w,h)
  }
  g.restore()
}
