// The palace gardens and waterfronts have a lower viewing angle than the
// plaza. Render their taller residents into their own atlas at camera scale.
const clothes=[
  ['#ffd471','#e58e24','#97422b'],['#80c6d9','#3882a6','#274766'],
  ['#f69b65','#e4513b','#952939'],['#9dccae','#368674','#155260'],
  ['#ffe8b5','#bf7344','#773e3a'],['#bbb5f2','#7968af','#513775'],
  ['#c5da76','#729843','#294f42'],['#ffabb2','#cf5470','#92334c'],
  ['#cde4e4','#6081aa','#39516b'],['#fff8dd','#e9d8b7','#967462'],
]
const hair=[['#3c262a','#835340'],['#673328','#b55e35'],['#b5742e','#fcce65'],
  ['#25233a','#545372'],['#7c3023','#e67f43'],['#7c736a','#e7d8b9']]
const faces=[['#ffce99','#cb7350'],['#e39768','#ae5638'],['#a7684b','#63312c'],['#ffe2bc','#d8835d']]
const ink='#271e32'
const width=60,height=72,steps=12
const {round,sin,cos,PI}=Math
const residents=new Map<number,HTMLCanvasElement>()
type Pen=CanvasRenderingContext2D

function atlas(style:number) {
  const canvas=document.createElement('canvas')
  canvas.width=width*(steps+1)
  canvas.height=height
  const p=canvas.getContext('2d')!
  const [hi,middle,low]=clothes[style*7%clothes.length]
  const [skin,blush]=faces[[0,1,0,3,2,0,3,1,0,2,3][style%11]]
  const [locks,shine]=hair[[0,3,1,2,0,4,1,3,5,0,1,3,2][style%13]]
  const [rim,bag,shade]=clothes[(style*7+4)%clothes.length]
  const hat=style%9===1||style%9===6
  const bob=style%6===2||style%6===5
  const coat=style%5===2||style%7===4
  const pack=style%3!==0&&!coat
  const pants=style%4===0?'#693f37':'#39486a'
  const jeans=style%4===0?'#945e3e':'#647bae'
  const box=(x:number,y:number,w:number,h:number,c:string)=>{
    p.fillStyle=c
    p.fillRect(round(x),round(y),round(w),round(h))
  }
  function line(x:number,y:number,u:number,v:number,r:number,c:string){
    const n=Math.max(Math.abs(x-u),Math.abs(y-v),1)
    for(let i=0;i<=n;i++)box(x+(u-x)*i/n-r,y+(v-y)*i/n-r,2*r+1,2*r+1,c)
  }
  function panel(x:number,y:number,w:number,h:number,c:string){
    box(x+2,y,w-4,h,ink)
    box(x,y+2,w,h-4,ink)
    box(x+2,y+2,w-4,h-4,c)
  }
  for(let i=0;i<=steps;i++){
    p.setTransform(1,0,0,1,i*width+width/2,0)
    const still=i===steps
    const a=2*PI*i/steps
    const stride=still?0:cos(a)
    const lift=still?0:round(1.7*sin(a)**2)
    for(const dir of [-1,1]){
      const near=dir===1
      const up=still?0:round(Math.max(0,dir*sin(a))*6)
      const foot=round(dir*stride*10)+(near?-2:2)
      const knee=round(foot*.41+up*.64)
      const y=65-up
      line(0,41-lift,knee,53-lift,5,ink)
      line(knee,53-lift,foot,y-1,4,ink)
      line(0,41-lift,knee,53-lift,3,near?pants:'#2c3047')
      line(knee,53-lift,foot,y-1,2,near?pants:'#2c3047')
      if(near)line(knee+2,53-lift,foot+2,y-2,0,jeans)
      box(foot-4,y-2,9,7,ink)
      box(foot-4,y+1,13,5,ink)
      box(foot-2,y,6,3,'#ab5933')
      box(foot+3,y+2,4,2,'#d58c4c')
      box(foot-2,y+4,10,1,'#e5bf89')
    }
    p.translate(0,-lift)
    function arm(front:boolean){
      const x=front?-3:5
      const u=x+round((front?-1:1)*stride*9)
      const v=42-round(Math.abs(stride)*2)
      line(x,28,(u+x)/2,36,4,ink)
      line((u+x)/2,36,u+2,v,4,ink)
      line(x,28,(u+x)/2,36,2,front?middle:low)
      line((u+x)/2,36,u+2,v,2,front?middle:low)
      if(front)line(x-2,29,(u+x)/2-2,36,0,hi)
      box(u,v,6,5,ink);box(u+1,v,4,3,skin)
    }
    arm(false)
    panel(-10,22,22,24,low)
    box(-4,25,14,17,middle)
    box(-4,25,13,3,hi)
    box(7,28,2,13,hi)
    for(let k=0;k<3;k++)box(7,30+k*4,2,2,low)
    if(coat){
      box(-12,39,26,12,ink)
      box(-10,38,22,11,low)
      box(-5,38,16,10,middle)
      box(7,39,2,9,hi)
    }
    if(pack){
      panel(-16,27,13,18,shade)
      box(-14,30,7,10,bag)
      box(-13,31,5,3,rim)
      box(-15,36,6,2,shade)
      box(-5,25,4,8,bag)
      box(-3,25,2,6,rim)
    }
    arm(true)
    panel(-9,21,21,7,style%3===0?bag:hi)
    if(style%3===0){
      box(3,25,4,10,bag)
      box(4,26,1,8,rim)
    }
    panel(-9,5,21,19,blush)
    box(-6,10,16,11,skin)
    box(9,15,4,4,ink)
    box(9,15,3,2,skin)
    box(1,20,8,2,skin)
    box(-12,7,14,13,ink)
    box(-9,3,18,8,ink)
    box(-6,2,12,2,ink)
    box(-10,7,13,11,locks)
    box(-8,5,16,5,locks)
    box(-8,8,17,3,locks)
    box(-7,6,10,2,shine)
    box(-9,8,5,2,shine)
    box(6,9,6,3,ink)
    box(5,9,5,2,locks)
    box(-1,11,3,5,locks)
    box(-1,15,4,3,blush)
    box(0,15,2,2,skin)
    box(6,13,2,4,ink)
    box(6,18,2,1,blush)
    if(bob){
      panel(-13,12,11,15,locks)
      box(-10,14,3,9,shine)
    }
    if(style%8===7||style%6===2)panel(-15,6,9,9,locks)
    if(hat){
      panel(-11,2,22,9,middle)
      box(-8,4,10,2,hi)
      box(-10,8,22,3,low)
      if(style%9===1){
        box(5,8,11,4,ink)
        box(6,9,9,2,hi)
      }else{
        box(-3,0,5,4,ink)
        box(-2,1,3,2,rim)
      }
    }
  }
  return canvas
}

export function resident(g:Pen,style:number,h:number,distance:number,rest:boolean){
  if(!residents.has(style))residents.set(style,atlas(style))
  const frame=rest?steps:Math.floor(distance*steps/(h*.58))%steps
  const w=round(h*width/height/2)*2
  g.drawImage(residents.get(style)!,frame*width,0,width,height,-w/2,-h,w,h)
}
