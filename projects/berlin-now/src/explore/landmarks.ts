// Tiny native-resolution illustrations for the map pins. Keep shadows and
// outlines on whole pixels at the design size.
export function landmark(spot: 'tegel' | 'alexanderplatz' | 'tempelhof' | 'charlottenburg') {
  const tile = document.createElement('canvas')
  tile.width = 104
  tile.height = 88
  tile.setAttribute('aria-hidden', 'true')
  const ctx = tile.getContext('2d')!
  const ink = '#253447', paper = '#fff9db', yellow = '#ffd042', sea = '#65cce4'
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }
  function line(x: number, y: number, end: number, slope: number, h: number, color: string) {
    for (let i = 0; i < end; i++) box(x+i, y+Math.floor(i*slope), 1, h, color)
  }
  function tree(x: number, y: number, s = 1) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s)
    box(-1,-12,3,13, ink)
    for (let i=0; i<10; i++) {
      const w = Math.round(Math.sqrt(25-(i-5)**2)) + 1
      box(-w,-17+i,w*2+1,3,ink)
      if (i > 0) {
        box(-w+1,-17+i,w*2-1,2,'#397254')
        box(-w+1,-17+i,w,2,i < 5 ? '#c1d441' : '#83aa39')
      }
    }
    box(-2,-15,4,2,'#ebea7b')
    ctx.restore()
  }

  for (let i = 0; i < 96; i++) {
    const h = Math.floor(Math.min(i, 95-i) * .40)
    box(i+4, 61-h, 1, 2*h+8, ink)
    box(i+4, 61-h, 1, 2*h+5, i < 48 ? '#42607b' : '#487787')
    box(i+4, 60-h, 1, 2*h+3, ink)
    if (h>0) box(i+4, 61-h, 1, h*2, spot === 'tegel' ? sea : spot === 'alexanderplatz' ? '#efbb74' : '#9aba48')
  }
  if(spot==='charlottenburg') {
    tree(18,60); tree(87,58)
    for(let i=0;i<67;i++){
      const y=43-Math.floor(i*.25)
      box(i+18,y,1,25,ink)
      if(i>1 && i<65) {
        box(i+18,y+2,1,6,'#487187')
        box(i+18,y+9,1,14,i%6<3?'#d6884e':paper)
        if(i%6<3)box(i+18,y+12,1,7,ink)
      }
    }
    box(38,25,28,40,ink); box(40,28,24,34,'#ffd57b')
    for(let i=0;i<4;i++){box(41+6*i,37,4,22,paper);box(42+i*6,39,2,16,ink)}
    for(let i=-14;i<=14;i++){
      const h=Math.round(Math.sqrt(196-i*i))
      box(52+i,26-h,1,h+3,ink)
      if(h>4)box(52+i,28-h,1,h-1,i<0?'#64c8a9':'#248883')
      box(52+i,34-h/2,1,3,ink)
    }
    box(49,4,7,12,ink);box(50,5,5,8,yellow);box(52,0,2,8,ink)
    tree(24,68,.9);tree(79,64,.85)
  } else if(spot==='tempelhof') {
    line(13,57,58,.29,6,ink);line(14,58,56,.29,3,paper)
    line(35,68,54,-.38,6,ink);line(36,69,52,-.38,3,paper)
    box(22,39,10,20,ink);box(24,40,6,16,'#e1aa6c')
    box(18,32,18,11,ink);box(20,34,14,6,'#7ad7ed')
    box(26,22,2,12,ink);box(27,22,8,4,'#e64c2e')
    for(let i=0;i<30;i++) box(61+Math.round(Math.sin(i*.27)*6),39+i,2,2,ink)
    for(let i=-20;i<=20;i++){
      const h=21-Math.abs(i)
      box(58+i,21-.85*h,1,2.1*h,ink)
      if(h>3){
        box(58+i,23-.85*h,1,h-2,i<0?'#f0503e':yellow)
        box(58+i,21+.15*h,1,1.1*h-2,i<0?'#42bdcf':'#2868ba')
      }
    }
    for(let i=0;i<3;i++)box(55+i*3,45+i*6,7,4,i%2?yellow:'#fa5132')
  } else if (spot === 'tegel') {
    for (let i=0; i<25; i++) {
      box(21+(i*19)%54, 53+(i*11)%16, 5+i%4, 1, i%2 ? '#3599bc' : '#d2f3ee')
    }
    line(22,51,27,-.39,8,'#50854c')
    tree(31,53,1.3); tree(22,56); tree(41,49,1.65); tree(56,48)
    line(8,61,44,.39,6,ink)
    line(9,61,43,.39,3,'#da893b')
    line(12,61,38,.39,1,paper)
    for (let i=0;i<4;i++) box(16+i*10,60+i*4,2,7,ink)
    // White double-deck lake ferry.
    for (let i=0;i<49;i++) {
      const x=35+i, y=57-Math.floor(i*.38)
      const bow=Math.max(0, i-39)
      box(x,y+3,1,11-Math.floor(bow*.72),ink)
      box(x,y+4,1,6-Math.floor(bow*.5),paper)
      if(i<40) {
        box(x,y-10,1,16,ink)
        box(x,y-9,1,14,paper)
        box(x,y-3,1,2,'#297bba')
        if (i%5>1) box(x,y-8,1,4,ink)
        if (i%5>1) box(x,y,1,3,'#377ea2')
      }
    }
    line(35,47,40,-.38,2,ink)
    box(47,30,7,12,ink); box(48,31,5,7,'#e44c34')
    box(65,19,2,15,ink); box(67,20,7,5,'#ea572c'); box(67,24,7,2,paper)
    line(78,57,15,-.38,1,paper)
    line(40,71,13,-.38,1,paper)
  } else {
    tree(19,60); tree(45,53); tree(87,58)
    // Railway arches with sunlit windows.
    for(let i=0;i<43;i++) {
      const x=36+i, y=57-Math.floor(i*.38)
      box(x,y,1,16,ink)
      box(x,y+2,1,12,'#ba5942')
      if(i%9>1) box(x,y+5,1,7,ink)
      box(x,y-14,1,16,ink)
      box(x,y-12,1,12,i%6===0 ? '#33455f' : i%6<3 ? '#80b9d1' : '#accbda')
      box(x,y-10,1,1,paper)
    }
    for(let i=0;i<26;i++){
      const h=Math.round(Math.sqrt(169-(i-13)**2))
      box(64+i,47-h,1,14+h,ink)
      if(i>1 && i<24) box(64+i,48-h,1,10+h,i%4===0 ? '#497098':'#8fc3cf')
      box(64+i,47,1,2,ink)
      box(64+i,53,1,2,ink)
    }
    line(38,63,38,-.38,10,ink)
    line(39,64,36,-.38,7,yellow)
    for(let i=0;i<7;i++) box(41+i*5,64-i*2,3,4,ink)
    box(64,46,9,10,ink); box(65,47,7,8,'#23a659')
    box(67,48,4,1,paper);box(67,49,1,2,paper);box(67,51,4,1,paper);box(70,52,1,1,paper);box(67,53,4,1,paper)
    // Fernsehturm.
    box(23,60,21,6,ink); box(25,60,17,3,paper)
    for(let i=0;i<34;i++) {
      const w=2+Math.floor(i/11)
      box(33-w,28+i,w*2+1,1,ink)
      box(34-w,28+i,w*2-2,1,'#c7ae8c')
      box(34-w,28+i,w,1,paper)
    }
    box(31,1,5,25,ink)
    for(let i=0;i<5;i++) box(32,2+i*4,3,4,i%2 ? paper:'#e6543b')
    for(let i=0;i<19;i++){
      const w=1+Math.round(Math.sqrt(81-(i-9)**2))
      box(33-w,17+i,w*2+1,1,ink)
      box(34-w,17+i,w*2-2,1,'#7898b2')
      box(34-w,17+i,w,1,i<11 ? paper:'#c4d2dc')
    }
    box(23,25,21,5,ink)
    for(let i=0;i<5;i++) box(24+i*4,26,2,2,yellow)
    tree(16,65,.93); tree(81,66,.85)
  }
  return tile
}

export function brand() {
  const letters: Record<string, number[]> = {
    B:[30,17,17,30,17,17,30], E:[31,16,16,30,16,16,31],
    R:[30,17,17,30,20,18,17], L:[16,16,16,16,16,16,31],
    I:[28,8,8,8,8,8,28], N:[17,25,25,21,19,19,17],
    O:[14,17,17,17,17,17,14], W:[17,17,17,21,21,21,10],
  }
  let x=0, bits=''
  for (const letter of 'BERLIN NOW') {
    if(letter===' ') { x+=3;continue }
    letters[letter].forEach((row,y)=>{
      for(let j=0;j<5;j++) if(row & (16>>j)) bits+=`M${x+j} ${2+y}h1v1h-1Z`
    })
    x+=letter==='I' ? 4 : 6
  }
  return `<svg aria-hidden="true" viewBox="0 0 56 11" fill="currentColor">
  <path fill="#ffc632" d="M35 0h21v11H35z"/><path d="${bits}"/></svg>`
}
