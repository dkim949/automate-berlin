// The palace's water jets and the garden's butterflies follow local coordinates.
type Pen=CanvasRenderingContext2D
const {round,cos,sin,PI}=Math

export function fountain(g:Pen,t:number,x:number,y:number,r:number) {
  g.save()
  g.translate(x,y)
  g.scale(r,r)
  for(let i=0;i<32;i++){
    const a=2*PI*i/32
    const length=i%2?70:57
    const u=(t*1.35+i*.34)%1
    const scale=27+u*length
    g.fillStyle=i%2?'#efffff':'#c3ffffbd'
    const h=-68*(1-u)-55*u*(1-u)
    g.fillRect(round(cos(a)*scale),round(h+sin(a)*scale*.34),2,3+u*3)
    const p=(u+.42)%1
    g.fillRect(round(cos(a)*(93+8*p)),round(sin(a)*(37+4*p)),2+p*7,1.8)
  }
  g.restore()
}

// The glasshouse scene includes five stationary wings. Fill just those
// silhouettes from adjacent foliage before creating the seasonal layers.
// The moving butterflies are drawn separately in calm daytime conditions.
export function gardenBackdrop(g:Pen) {
  for(const [x,y,dx] of [[307,147,38],[254,572,48],[1352,495,-44],[1524,545,-42],[1432,873,-48]]){
    g.save()
    g.translate(x,y)
    g.beginPath()
    g.ellipse(0,0,22,17,0,0,Math.PI*2)
    g.clip()
    g.drawImage(g.canvas,x-23+dx,y-18,46,36,-23,-18,46,36)
    g.restore()
  }
}

export function butterflies(g:Pen,t:number,points:number[][]) {
  points.forEach(([u,v],i)=>{
    const phase=t*.54+i*1.47
    const x=u+44*sin(phase)+13*cos(3*phase),y=v+12*cos(phase*2)-4*sin(6*phase)
    g.save()
    g.translate(x,y)
    g.rotate(.6*sin(phase))
    g.fillStyle='#48404d'
    g.fillRect(-1,-3,2,7)
    for(const dir of [-1,1]){
      g.save()
      g.scale(dir*(.59+.40*cos(t*18+i*5)),1)
      g.fillStyle='#31354c'
      g.fillRect(1,-6,7,9)
      g.fillRect(2,2,4,3)
      g.fillStyle=['#ffd250','#7addff','#fffacf'][i%3]
      g.fillRect(1,-5,6,6)
      g.fillRect(2,1,3,3)
      g.restore()
    }
    g.restore()
  })
}
