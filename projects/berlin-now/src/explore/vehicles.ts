import { glow } from '../lighting'
type Pen=CanvasRenderingContext2D
const {round,sin,PI}=Math

// Occlusion is in the painting's frame. The viaduct pillars are in front
// of the upper line, including their flared capitals.
export function uBahn(g:Pen,t:number,night:boolean) {
  const x=round(((t+7.5)%22)*131)-786
  g.save()
  g.clip(new Path2D('M0 346H1672V463H0Z M565 349H714V394L700 408V463H582V408L565 393Z M1007 349H1159V393L1142 408V463H1025V408L1007 393Z'),'evenodd')
  g.translate(x,386)
  const box=(c:string,x:number,y:number,w:number,h:number)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  for(let i=0;i<4;i++){
    g.save()
    g.translate(i*202,0)
    box('#251e2f80',2,58,204,13)
    box('#29263c',5,45,190,17)
    box('#393947',0,8,198,49)
    box('#ffb700',1,11,196,43)
    box('#ffde56',2,13,194,5)
    box('#ca790e',3,49,192,5)
    box('#646a80',4,1,188,11)
    box('#dadade',5,2,187,6)
    box('#f9faf3',8,2,177,2)
    for(const dx of [21,85,149]) {
      box('#727a89',dx,0,29,6)
      box('#adb6be',dx+1,0,26,3)
    }
    for(let j=0;j<9;j++){
      const left=8+20*j
      const door=j===1||j===4||j===7
      if(door){
        box('#78451c',left-3,16,24,38)
        box('#f5a500',left-2,17,22,36)
        box('#b35f00',left+8,17,1,35)
      }
      box('#23253e',left,19,17,19)
      box(night?'#ffde8a':'#5f859b',left+2,21,13,13)
      box(night?'#fffad1':'#a6d6da',left+2,21,13,3)
      if((j+2*i)%3){
        box('#263146',left+6,28,5,6)
        box('#303a50',left+4,32,9,3)
      }
    }
    for(const d of [14,164]){
      box('#151524',d,58,20,7)
      box('#9e9082',d+4,58,10,3)
    }
    box('#1b2233',193,16,5,24)
    box('#ffefbb',194,43,4,4)
    if(i===3&&night) glow(g,198,44,32,'#ffe389',.9)
    g.restore()
  }
  g.restore()
}

export function windmill(g:Pen,t:number) {
  g.save()
  g.translate(850,204)
  g.scale(1,.95)
  g.rotate(.46+t*.36+.09*sin(t*.71))
  for(let i=0;i<4;i++){
    g.rotate(PI/2)
    g.fillStyle='#412f30'
    g.fillRect(-5,9,12,201)
    g.fillStyle='#af6642'
    g.fillRect(-2,12,5,187)
    g.fillStyle='#6b3b2b'
    g.fillRect(3,59,40,151)
    g.fillStyle='#f9ebce'
    g.fillRect(6,61,34,147)
    g.fillStyle='#e2c29b'
    g.fillRect(6,61,7,147)
    g.fillStyle='#906045'
    for(let y=67;y<207;y+=14)g.fillRect(5,y,37,2)
    for(let x=14;x<36;x+=11)g.fillRect(x,60,1.6,149)
  }
  g.fillStyle='#623626'
  g.fillRect(-11,-11,22,22)
  g.fillStyle='#ebd1ac'
  g.fillRect(-6,-6,12,12)
  g.restore()
}
