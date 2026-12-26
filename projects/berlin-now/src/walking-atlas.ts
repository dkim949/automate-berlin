// Each 28×30 cell has the same foot origin (14, 29). A separate standing
// pose is important when people pause at the fountain or wait for a friend.
export const W = 28, H = 30, REST = 8, FRAMES = REST + 1
const ink = '#251927'
const coats = [
  ['#ffd374','#e99a19','#a6531a'], ['#80b2db','#3a689a','#303e68'],
  ['#fd9473','#d44943','#842f38'], ['#81cfb3','#36857c','#194e58'],
  ['#ffda9d','#c78d60','#89463b'], ['#b2b4ee','#6868a4','#443665'],
  ['#d1e480','#729342','#39503e'], ['#ffb9c9','#cf6173','#953d56'],
  ['#c5d5e0','#687994','#37455d'], ['#fff8dd','#ede0bb','#aa8466'],
]
const hair = [
  ['#33252c','#6a4240'], ['#563126','#994f2b'], ['#c17d38','#ffd673'],
  ['#222336','#51485d'], ['#953f23','#e97f3c'], ['#605757','#c0b9a2']
]
const skins = [['#ffcf97','#d88458'],['#dc9361','#a6553f'],['#a75e3b','#743931'],['#ffe0ad','#ce7e54']]
const face = [
  '...#######...',
  '..#hHHHHhh#..',
  '.#hHHhhhhhh#.',
  '.#hhhhhhhhh#.',
  '#hhhhhh#hhhhh#',
  '#hhhhh#ss#ss#',
  '#hhhhdsssss#.',
  '.#hhdsdss#s#.',
  '.#hdsdsss#s#.',
  '..#hddssss#..',
  '...###dd##...',
]
export const styles = 36

/** One small transparent atlas, generated once. No scene allocations per sprite frame. */
export function makeSheet() {
  const sheet = document.createElement('canvas')
  sheet.width = W * FRAMES
  sheet.height = H * styles + 24
  const p = sheet.getContext('2d')!
  const box = (x:number,y:number,w:number,h:number,c:string) => {
    p.fillStyle = c
    p.fillRect(x,y,w,h)
  }
  // Rasterize short limb segments on the pixel grid without antialiasing.
  function limb(x:number,y:number,X:number,Y:number,size:number,c:string) {
    const n = Math.max(1,Math.abs(X-x),Math.abs(Y-y))
    const r = Math.floor(size/2)
    for (let i=0;i<=n;i++) {
      box(Math.round(x+(X-x)*i/n)-r,Math.round(y+(Y-y)*i/n)-r,size,size,c)
    }
  }
  for (let style=0;style<styles;style++) {
    const [rim,coat,shade] = coats[(style*7)%coats.length]
    const [locks,shine] = hair[[0,3,1,2,0,4,1,3,5,0,1,3,2][style%13]]
    const [skin,blush] = skins[[0,1,0,3,2,0,3,1,0,2,3][style%11]]
    const [bagHi,bag,bagLo]=coats[(style*7+4)%coats.length]
    const hat = style%9===1 || style%9===6
    const bob = style%6===2 || style%6===5
    const longCoat = style%5===2 || style%7===4
    const pack = style%3!==0 && !longCoat
    const leg = style%4===0 ? '#5d3d37' : '#354769'
    const jeans = style%4===0 ? '#8a593d' : '#5875a0'
    for (let frame=0;frame<FRAMES;frame++) {
      p.setTransform(1,0,0,1,frame*W,style*H)
      const resting=frame===REST
      const lift=resting?0:[0,0,-1,-1,0,0,-1,-1][frame]
      const swing=resting?0:[-3,-2,0,2,3,2,0,-2][frame]
      const legAt = (far:boolean) => {
        const step=(frame+(far?4:0))%8
        const dx=resting?(far?2:-2):[4,2,0,-2,-4,-3,0,3][step]
        const up=resting?0:[0,0,0,0,0,2,3,2][step]
        const x=14+dx, y=27-up
        const knee=14+Math.round(dx*.5)+(up?2:0)
        limb(14,19+lift,knee,23+lift,5,ink)
        limb(knee,23+lift,x,y-1,5,ink)
        limb(14,19+lift,knee,23+lift,3,far?'#273044':leg)
        limb(knee,23+lift,x,y-1,3,far?'#273044':leg)
        if (!far) limb(knee+1,23+lift,x+1,y-2,1,jeans)
        box(x-2,y-1,5,3,ink)
        box(x-1,y,5,2,ink)
        box(x-1,y,4,1,far?'#805036':'#bb7142')
      }
      legAt(true)
      legAt(false)
      p.translate(0,lift)
      const armAt = (far:boolean) => {
        const x=far?18:12, hand=x+(far?-swing:swing)
        const y=19-Math.floor(Math.abs(swing)*.8)
        limb(x,14,hand,y,5,ink)
        limb(x,14,hand,y,3,far?shade:coat)
        box(hand-1,y,3,3,ink)
        box(hand-1,y,2,2,far?blush:skin)
        if (!far) limb(x-1,14,hand-1,y-2,1,rim)
      }
      armAt(true)
      box(10,12,9,9,ink)
      box(9,14,11,7,ink)
      box(10,14,9,6,shade)
      box(12,13,6,7,coat)
      box(17,14,1,5,rim)
      if (longCoat) {
        box(8,19,13,4,ink)
        box(9,19,11,3,shade)
        box(12,18,7,4,coat)
        box(17,18,1,3,rim)
      }
      if (bob) {
        box(7,8,7,7,ink)
        box(8,9,5,5,locks)
        box(8,9,1,3,shine)
      }
      if (pack) {
        box(6,14,6,7,ink)
        box(5,16,6,5,ink)
        box(7,15,4,5,bagLo)
        box(6,16,4,4,bag)
        box(8,15,2,2,bagHi)
        box(6,18,3,1,bagLo)
        box(12,13,2,4,bagLo)
      }
      armAt(false)
      if (style%3===0) {
        box(10,12,9,2,bag)
        box(15,13,2,4,bag)
        box(15,13,1,3,bagHi)
      }
      const colors:Record<string,string> = {'#':ink,h:locks,H:shine,s:skin,d:blush}
      for (let y=0;y<face.length;y++) {
        const row=face[y]
        for (let x=0;x<row.length;x++) {
          const c=colors[row[x]]
          if (c) box(8+x,2+y,1,1,c)
        }
      }
      // Eye, cheek, and a single sunlit pixel on the forehead.
      box(17,8,1,2,ink)
      box(14,9,2,1,skin)
      box(16,10,1,1,blush)
      box(18,9,1,1,skin)
      box(19,7,1,1,skin)
      box(20,7,1,2,ink)
      if (style%6===2 || style%8===7) {
        box(6,3,5,5,ink)
        box(7,4,3,3,locks)
        box(7,4,2,1,shine)
        box(10,6,1,1,rim)
      }
      if (hat) {
        box(10,1,9,4,ink)
        box(9,3,11,3,ink)
        box(11,2,7,3,coat)
        box(10,4,9,1,shade)
        box(12,2,4,1,rim)
        if (style%9===1) {
          box(16,4,7,2,ink)
          box(17,4,5,1,coat)
        } else {
          box(13,0,3,2,ink)
          box(14,0,1,2,rim)
        }
      }
    }
  }
  // A single shared footprint, stored underneath the walking frames.
  p.setTransform(1,0,0,1,0,H*styles)
  p.fillStyle='#372446'
  p.beginPath()
  p.ellipse(32,12,31,11,0,0,Math.PI*2)
  p.fill()
  return sheet
}
