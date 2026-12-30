import { airflow, effectFor, type WeatherEffect } from './conditions'
import { clamp, type View } from './camera'

const wrap=(n:number,d:number)=>((n%d)+d)%d
const sin=Math.sin
const cos=Math.cos
const tau=2*Math.PI

// One tile of seamless low-frequency noise. The two cloud decks cross at
// different speeds. No image readback or full-resolution noise on a frame.
function cloudTexture(fog:boolean) {
  const tile=document.createElement('canvas')
  tile.width=256
  tile.height=128
  const g=tile.getContext('2d')!
  const pixels=g.createImageData(tile.width,tile.height)
  let seed=2179
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const smooth=(x:number)=>x*x*(3-2*x)
  const field=new Float32Array(tile.width*tile.height)
  for(const period of [64,32,16,8,4,2]){
    const cols=tile.width/period,rows=tile.height/period
    const noise=Float32Array.from({length:cols*rows},random)
    const v=(x:number,y:number)=>noise[x%cols+y%rows*cols]
    for(let i=0;i<field.length;i++){
      const u=i%tile.width/period,b=Math.floor(i/tile.width)/period
      const x=Math.floor(u),y=Math.floor(b),f=smooth(u-x),h=smooth(b-y)
      const lerp=(row:number)=>v(x,row)*(1-f)+v(x+1,row)*f
      field[i]+=((1-h)*lerp(y)+h*lerp(y+1)-.5)*(period/64)**.74
    }
  }
  for(const [i,n] of field.entries()){
    const light=fog||n>0
    const k=i*4
    pixels.data[k]=light?224:28
    pixels.data[k+1]=light?239:50
    pixels.data[k+2]=light?247:97
    pixels.data[k+3]=255*clamp(fog?n+.23:Math.abs(n)*1.6,0,1)
  }
  g.putImageData(pixels,0,0)
  return tile
}

export function skyLayers(canvas:HTMLCanvasElement,haze:HTMLCanvasElement) {
  const g=canvas.getContext('2d')!, air=haze.getContext('2d')!
  let fx=effectFor(undefined)
  let dx=0,dy=0,clock=0,painted=false,night=false
  let clouds:HTMLCanvasElement|undefined,fog:HTMLCanvasElement|undefined
  let camera:View|undefined,offsetX=0,offsetY=0,lastBank=-1
  const leaves=['#894426','#d27f29','#b7ab39','#61622b','#eec650','#7e9539']
  function banks(){
    if(haze.hidden)return
    const w=haze.width,h=haze.height
    air.clearRect(0,0,w,h)
    const tile=fx.mist?(fog??=cloudTexture(true)):(clouds??=cloudTexture(false))
    air.globalAlpha=painted?1:.32
    const gradient=air.createLinearGradient(0,0,0,h)
    if(fx.mist){
      gradient.addColorStop(0,night?'#9aaec56b':'#f3fcffad')
      gradient.addColorStop(.58,night?'#a4bfd247':'#e0ecf361')
      gradient.addColorStop(1,'#bcdde801')
    } else if(fx.sky==='snow'){
      gradient.addColorStop(0,night?'#afcad831':'#e4f5ff66')
      gradient.addColorStop(.52,'#d3e6f508')
      gradient.addColorStop(1,'#57729619')
    } else {
      gradient.addColorStop(0,fx.storm?'#0c214e70':night?'#354e6b24':'#e2eef65c')
      gradient.addColorStop(.68,'#48699803')
      gradient.addColorStop(1,'#31426a24')
    }
    air.fillStyle=gradient
    air.fillRect(0,0,w,h)
    for(let i=0;i<2;i++) {
      const a=i?Math.max(w,490):Math.max(w*1.7,590),b=a*(fx.mist?.16:.52)
      const x0=wrap(a*.41*i+dx*(i?.7:1.55)+offsetX*(i?.6:1),a)
      const y0=wrap(b*.3+dy*(i?.48:.93)+offsetY*(i?.6:1),b)
      const contrast=fx.mist?(night?.24:.42):fx.storm?.24:fx.sky==='snow'?.1:
        fx.sky==='cloudy'?.24+.14*fx.cloud/100:.14
      air.globalAlpha=(painted?1:.24)*(i?.52:1)*contrast
      for(let y=y0-b;y<h;y+=b)for(let x=x0-a;x<w;x+=a)air.drawImage(tile,x,y,a,b)
    }
    air.globalAlpha=1
  }
  function draw(delta:number) {
    if(canvas.hidden&&haze.hidden)return
    clock+=delta
    const wind=airflow(fx,clock)
    dx+=delta*wind.east
    dy+=delta*wind.south
    if(!delta||clock-lastBank>=1/24){banks();lastBank=clock}
    if(canvas.hidden)return
    const w=canvas.width,h=canvas.height
    g.clearRect(0,0,w,h)
    const rain=fx.sky==='rain',snow=fx.sky==='snow'
    const t=clock,field=w*h
    if(rain||snow){
      const count=Math.floor(Math.min(1550,Math.max(145,field/(rain?1420:1720)))*fx.amount)
      for(let i=0;i<count;i++){
        const d=(i*673%997)/997
        const z=.31+1.05*d*d
        const drift=rain?5.4:2.6
        const fall=(rain?885:65)*t+dy*(rain?.9:.34)
        const x=wrap(i*371.671+z*(dx*drift+(rain?0:sin(t*1.24+i)*17+cos(t*.41+i)*28)),w+96)-48
        const y=wrap(i*109.237+z*fall+(rain?0:8*sin(t*.88+i*9.1)),h+72)-36
        g.globalAlpha=(painted?1:.55)*(rain?.16+.52*d:.5+.5*d)
        if(rain){
          const len=7+16*z
          g.strokeStyle=i%4?'#d2eaff':'#f8fffe'
          g.lineWidth=.61+.88*d*d
          g.beginPath()
          g.moveTo(x,y)
          g.lineTo(x+len*(wind.east*drift/885+.014*sin(i)),y+len)
          g.stroke()
        } else {
          const r=.65+z*(1.87+.37*sin(t+i))
          if(d>.88){
            g.fillStyle='#b9dbf179'
            g.beginPath()
            g.arc(x,y,r+1.6,0,tau)
            g.fill()
          }
          g.fillStyle=i%6?'#fff':'#cce8ff'
          g.beginPath()
          g.ellipse(x,y,r,r*(.58+.29*Math.abs(sin(i+t*2))),i+t*.7,0,tau)
          g.fill()
        }
      }
    }
    if(fx.breezy&&!snow){
      // A few leaves roll through the gusts. No lines that could read as roads.
      const count=Math.min(48,Math.max(10,field/29000))
      for(let i=0;i<count;i++){
        const z=.55+i%5*.23,phase=t*2.7+i*19
        const x=wrap(189.1*i+dx*z*5+19*cos(phase),w+20)-10
        const y=wrap(268.5*i+dy*z*3+33*sin(phase*.55)+16*sin(phase),h+50)-25
        g.globalAlpha=painted?.95:.54
        g.fillStyle=leaves[i%leaves.length]
        g.beginPath()
        g.ellipse(x,y,z*4.9,z*(.55+1.85*Math.abs(sin(phase))),.77*sin(i*7)+t*3,0,tau)
        g.fill()
      }
    }
    g.globalAlpha=1
  }
  function resize(){
    canvas.hidden=!fx.amount&&!fx.breezy
    haze.hidden=!fx.mist&&!fx.storm&&fx.sky!=='cloudy'&&fx.sky!=='rain'&&fx.sky!=='snow'
    const w=canvas.parentElement!.clientWidth,h=canvas.parentElement!.clientHeight
    for(const layer of [canvas,haze]){
      if(layer.hidden)continue
      const factor=layer===haze?.45:1
      const width=Math.max(1,Math.round(w*factor)),height=Math.max(1,Math.round(h*factor))
      if(layer.width!==width||layer.height!==height){layer.width=width;layer.height=height}
    }
    draw(0)
  }
  new ResizeObserver(resize).observe(canvas.parentElement!)
  return {
    draw,
    position(view:View){
      if(camera&&!haze.hidden){
        // Relative displacement keeps cloud shadows tied to the ground
        // without letting large geographic coordinates amplify zoom changes.
        const factor=.13*Math.min(view.scale,camera.scale)
        offsetX+=(camera.x-view.x)*factor
        offsetY+=(camera.y-view.y)*factor
        banks()
      }
      camera=view
    },
    change(next:WeatherEffect,dark:boolean,scene:boolean){
      painted=scene
      night=dark
      fx=next
      resize()
    },
  }
}
