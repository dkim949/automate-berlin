// The moving layer shares the 1672 × 941 pixel coordinate space of the day plate.
// Rail sprites are built along a horizontal axis and sheared once into the
// projection of the two straight tracks, then cached for the whole session.
type Ctx = CanvasRenderingContext2D
const ink = '#171a34', glass = '#18243e', edge = '#52617c'
const lemon = '#ffd32f', cream = '#fff1aa'

function paint(g: Ctx) {
  function block(color: string, x: number, y: number, width: number, height: number) {
    g.fillStyle = color
    g.fillRect(x, y, width, height)
  }
  function poly(color: string, ...points: number[]) {
    g.beginPath()
    for (let i=0; i<points.length; i+=2) g.lineTo(points[i],points[i+1])
    g.closePath()
    g.fillStyle = color
    g.fill()
  }
  function line(color: string, width: number, ...points: number[]) {
    g.beginPath()
    for (let i=0;i<points.length;i+=2) g.lineTo(points[i],points[i+1])
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke()
  }
  return { block, poly, line }
}

function cache(w: number, h: number, x: number, y: number, paintSprite: (g: Ctx) => void) {
  const sprite = document.createElement('canvas')
  sprite.width = w
  sprite.height = h
  const g = sprite.getContext('2d')!
  g.translate(x, y)
  paintSprite(g)
  return (ctx: Ctx, anchorX: number, anchorY: number) =>
    ctx.drawImage(sprite, Math.round(anchorX) - x, Math.round(anchorY) - y)
}

function lit(ctx: Ctx, x: number, y: number, r: number, intensity: number) {
  if (intensity <= 0.02) return
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, 'rgba(255,244,141,' + intensity + ')')
  gradient.addColorStop(1, 'rgba(255,165,44,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(x-r,y-r,r*2,r*2)
}

const tramSlope = 0.337
const trainSlope = 0.355
function tramSprite(light: boolean) {
  return cache(550, 316, 74, 300, g => {
    const { block, poly, line } = paint(g)
    g.transform(1, -tramSlope, 0, 1, 0, 0)
    // Contact shadows and undercarriage.
    poly('#27304649',-49,-11, 413,-11, 459,8, -8,9)
    poly('#17152986',-39,-19,412,-19,450,3,-4,3)
    block(ink,0,-13,450,11)
    for (const x of [12,25,127,141,288,301,423,436]) {
      block(ink,x,-8,9,9)
      block('#45506a',x+2,-6,5,4)
    }
    // Main side, roof and rear cap.
    poly(ink,-34,-22,-35,-42,-23,-76,-16,-80,416,-80,451,-60,454,-50,454,-11,449,-4,1,-4)
    poly('#c5cee3',-23,-76,-14,-78,415,-78,448,-58,11,-56)
    poly('#f5f2df',-18,-76,410,-76,436,-61,9,-61)
    block(lemon,0,-56,451,49)
    block(cream,8,-56,440,2)
    block('#e8a419',3,-11,448,4)
    block('#374356',2,-7,447,2)
    poly(ink,1,-19,3,-29,12,-51,444,-51,452,-46,452,-20)
    const pane = light ? '#ffb434' : '#35476d'
    const sheen = light ? '#ffeb98' : '#647ca2'
    // Articulated sections have a fixed number of bays at this zoom.
    for (const [left, right] of [[15,115],[127,218],[230,322],[334,444]]) {
      const pitch = (right-left)/4
      for (let i=0;i<4;i++) {
        const x = Math.round(left+i*pitch)
        const w = Math.round(left+(i+1)*pitch)-x-3
        const door = i === (left<200 ? 1 : 2)
        block(door ? ink : glass,x-1,-50,w+2,door ? 45 : 30)
        block(pane,x,-47,w,door ? 32 : 23)
        block(sheen,x,-47,w,3)
        block(light?'#ed8729':'#243052',x,-25,w,2)
        poly(sheen,x+1,-39,x+w-1,-45,x+w-1,-36,x+1,-30)
        if ((i+left)%3 !== 0) {
          const px = x + w - 9
          block('#182641',px,-35,5,6)
          block(light ? '#873c37' : '#806266',px+2,-33,3,4)
          block('#232d43',px-2,-30,8,6)
        }
        if (door) {
          block('#1d243a',x+Math.round(w/2),-48,2,41)
          block('#5f677a',x+1,-12,w-2,2)
          block('#ffc944',x-3,-20,2,3)
        }
        block(ink,x,-41,w,1)
      }
    }
    for (const x of [115,218,322]) {
      poly(ink,x-33,-79,x-23,-79,x+11,-58,x+11,-6,x,-6,x,-57)
      for (let i=1;i<10;i+=3) {
        line(edge,1.5,x-31+i,-78,x+i,-57,x+i,-7)
      }
    }
    // Roof-mounted electrical equipment.
    for (const x of [32,148,274,378]) {
      poly(edge,x-15,-70,x+19,-70,x+34,-61,x+34,-59,x,-59,x-15,-67)
      poly('#9faac0',x-15,-71,x+18,-71,x+31,-63,x,-63)
      line('#f5f4ec',2,x-14,-71,x+18,-71,x+31,-63)
      for (let i=0;i<4;i++) line('#697791',1,x+i*4,-69,x+8+i*4,-64)
    }
    // Folding pantograph.
    line(ink,4,191,-66,239,-66)
    line(ink,3,214,-66,235,-77,213,-115)
    line(ink,2,221,-66,242,-77,220,-113)
    line(ink,3,196,-126,230,-105)
    line(ink,2,197,-121,197,-126,201,-127,235,-106,235,-101)
    line('#eee6d0',1,215,-111,234,-79)
    // Left cab, destination display and windscreen.
    poly(ink,-36,-23,-36,-48,-24,-77,-16,-78,13,-59,3,-25,3,-5,-5,-5,-32,-18)
    poly(lemon,-34,-24,-34,-47,-23,-75,-17,-76,10,-58,1,-29,1,-7,-4,-7)
    poly(glass,-33,-32,-32,-46,-22,-72,6,-55,-2,-18,-32,-32)
    poly('#355277',-31,-34,-24,-59,2,-44,-4,-21)
    poly('#6a88a9',-27,-45,-22,-56,-16,-52,-25,-33,-29,-35)
    line('#b1d1d6',1,-30,-44,-25,-58,-3,-45)
    line('#0e1831',2,-21,-58,-28,-33)
    line(ink,2,-20,-34,-6,-29)
    line('#ffa02c',3,-20,-66,1,-53)
    for (const n of [-19,-15,-9,-6,-2]) block('#1c2231',n,Math.round(-54+n*.62)-2,1,3)
    poly(ink,-35,-32,1,-16,1,-10,-34,-25)
    for (const [x,y] of [[-32,-27],[-7,-15]]) {
      block('#fffec9',x,y-2,4,3)
      if (light) lit(g,x,y,18,0.96)
    }
    block('#b33032',449,-18,3,4)
  })
}

// Berlin's red-and-cream elevated commuter train uses a shorter window rhythm.
function trainSprite(light: boolean) {
  return cache(680, 335, 48, 327, g => {
    const { block, poly, line } = paint(g)
    g.transform(1, -trainSlope, 0, 1, 0, 0)
    for (let i=4;i>=0;i--) {
      const x = i * 122
      poly(ink,x-29,-18,x-29,-61,x+89,-61,x+120,-43,x+120,-4,x,-4)
      poly('#ab4740',x-24,-61,x+88,-61,x+116,-44,x+3,-44)
      poly('#b0a7a5',x-24,-60,x+86,-60,x+111,-46,x+2,-46)
      line('#f5e4d7',2,x-21,-59,x+86,-59)
      block('#b72e32',x,-17,119,15)
      block('#f23c3c',x,-16,119,4)
      block('#edb841',x,-42,119,27)
      block(cream,x,-42,119,3)
      block('#551f2a',x+2,-6,117,3)
      for (let j=0;j<7;j++) {
        const pos = x+j*17+2
        if (j === 1 || j === 5) {
          block('#632b2b',pos-1,-40,17,34)
          block('#c43b35',pos,-39,15,32)
        }
        block(ink,pos,-37,15,20)
        block(light ? '#ffdb69' : '#485379',pos+2,-35,11,15)
        block(light ? '#fff2ac' : '#7993af',pos+2,-34,11,3)
        block(ink,pos+7,-37,1,19)
      }
      poly('#b22437',x-28,-59,x,-42,x,-4,x-28,-18)
      poly('#ffcf50',x-27,-58,x,-41,x,-16,x-27,-30)
      poly(glass,x-25,-55,x-3,-41,x-3,-19,x-25,-32)
      line(edge,2,x-22,-46,x-6,-37)
      line(cream,1,x-22,-51,x-5,-41)
      block('#fff3b5',x-6,-17,4,3)
      block('#fff3b5',x-26,-26,4,3)
      block(ink,x+118,-38,3,33)
      for (const pos of [x+8,x+108]) block(ink,pos,-4,8,4)
    }
  })
}

function carSprite(body: string, side: string, reverse: boolean) {
  return cache(92, 81, 44, 44, g => {
    const {block,poly,line} = paint(g)
    poly('#16192a73',-39,-8,-24,-20,36,8,25,26,-32,1)
    poly(ink,-34,-10,-33,-19,-13,-30,37,-4,37,8,21,23,-34,-2)
    poly(side,-33,-18,18,6,19,20,-33,-4)
    poly(body,-33,-19,-15,-28,35,-4,19,8)
    poly(ink,-25,-14,-13,-35,1,-41,18,-32,26,-8,14,1)
    poly('#3a5270',-23,-16,-12,-32,0,-38,16,-30,23,-9,12,-2)
    poly(body,-14,-33,1,-40,17,-32,3,-23)
    poly(body,7,-4,22,-11,35,-4,19,7)
    poly(side,19,8,35,-3,35,7,19,20)
    line('#eeeade',1,-13,-33,3,-24,16,-32)
    line('#8395ab',2,14,-26,20,-11)
    line(ink,2,0,-24,8,-6)
    line(ink,2,-13,-30,-16,-16)
    for (let i=0;i<2;i++) {
      const x = -26+i*32
      const y = Math.round(x*0.49)+9
      poly(ink,x,y-6,x+4,y-8,x+8,y-5,x+9,y+3,x+6,y+6,x+2,y+5,x,y+2)
      block('#9899a8',x+2,y-3,4,5)
      block('#d2d3d9',x+3,y-3,2,2)
    }
    block(ink,23,9,7,3)
    block(reverse ? '#fc3f40':'#fffad1',20,8,5,4)
    block(reverse ? '#fc3f40':'#fffad1',31,1,5,4)
  })
}

// At t=0 the tram is still boarding. Smooth braking and acceleration are
// mirrored around departure. The invisible turnaround only occurs offscreen.
function tramX(seconds: number, quiet: boolean) {
  const wait = quiet ? 16 : 0
  const t = seconds % (29 + wait)
  if (t <= 5) return 857
  const travel = (dt: number) => dt < 3 ? dt*dt*25 : (dt - 1.5)*150
  if (t <= 16) return 857 - travel(t-5)
  if (t < 19+wait) return -570
  return 857 + travel(29+wait-t)
}

export function createTransit() {
  const tram = tramSprite(false), tramLit = tramSprite(true)
  const train = trainSprite(false), trainLit = trainSprite(true)
  const cars = [
    carSprite('#fcf3dc','#cac1bc',false), carSprite('#586789','#2b324d',false),
    carSprite('#d5484a','#953138',true), carSprite('#ebeee9','#bbbdc4',true)
  ]
  return function drawTransit(ctx: Ctx, seconds: number, hour: number, night: number, study: boolean) {
    ctx.save()
    ctx.imageSmoothingEnabled = false
    const lowTraffic = hour<5 || hour>=23
    const x = tramX(seconds, lowTraffic && !study)
    const y = 1105 - x*tramSlope
    if (x > -480 && x < 1730) {
      tram(ctx,x,y)
      if (night>0) {
        ctx.save()
        ctx.globalAlpha *= night
        tramLit(ctx,x,y)
        lit(ctx,x-45,y-1,36,0.5)
        ctx.restore()
      }
    }

    if (!study) {
      const sx = 367 - (seconds % (lowTraffic ? 45 : 22)) * 112
      const trainPos = sx < -650 ? sx + (lowTraffic ? 45 : 22)*112 : sx
      if (trainPos <= 590) {
        const sy = 687 - trainPos*trainSlope
        ctx.save()
        ctx.beginPath()
        ctx.moveTo(0,0)
        ctx.lineTo(480,0)
        ctx.lineTo(483,472)
        ctx.lineTo(530,475)
        ctx.lineTo(530,497)
        ctx.lineTo(533,520)
        ctx.lineTo(0,707)
        ctx.closePath()
        ctx.clip()
        train(ctx,trainPos,sy)
        if (night>0) {
          ctx.globalAlpha *= night
          trainLit(ctx,trainPos,sy)
        }
        ctx.restore()
      }

      ctx.save()
      ctx.beginPath()
      ctx.moveTo(0,816)
      ctx.lineTo(296,951)
      ctx.lineTo(0,951)
      ctx.closePath()
      ctx.clip()
      // The short sliver of street at the foot of the TV tower has two lanes.
      for (let lane=0;lane<2;lane++) {
        const start = seconds * (lane ? 87 : 74) + (lane ? 312 : 50)
        const stride = lowTraffic ? 860 : 405
        const n = Math.floor(start / stride)
        const x = lane ? 360-(start%stride) : start%stride - 50
        const y = 868 + x*0.48 + 42*lane
        cars[lane*2+(n%2)](ctx,x,y)
        if (night>0) lit(ctx,x+(lane ? -34 : 34),y+(lane ? -16 : 16),16,night*.78)
      }
      ctx.restore()
    }
    ctx.restore()
  }
}
