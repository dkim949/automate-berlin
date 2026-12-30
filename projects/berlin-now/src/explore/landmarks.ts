import type { SiteId } from './scenes'

// Tiny native-resolution illustrations for the map pins. Keep shadows and
// outlines on whole pixels at the design size.
export function landmark(spot:SiteId) {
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

  function roof(x:number,y:number,width:number,height:number,color:string) {
    for(let i=0;i<width;i++) {
      const h=Math.round(Math.min(i,width-i-1)*height/(width*.5))
      box(x+i,y-h,1,h+3,ink)
      if(h>1)box(x+i,y-h+2,1,h,i<width*.5?color:'#754448')
      if(i<width*.5&&h>4)box(x+i,y-h+2,1,1,paper)
    }
  }
  function windows(x:number,y:number,n:number,gap:number,h:number) {
    for(let i=0;i<n;i++) {
      const left=x+i*gap
      box(left-1,y-1,6,h+2,paper)
      box(left,y,4,h,ink)
      box(left+1,y+1,2,h-2,'#4786a5')
      box(left+1,y+1,2,2,sea)
    }
  }
  function hall(x:number,y:number,w:number,h:number,c:string) {
    box(x,y,w,h,ink)
    box(x+2,y+2,w-4,h-4,c)
    box(x+2,y+2,3,h-4,paper)
    box(x+w-6,y+2,4,h-4,'#a56549')
  }
  function turret(x:number,y:number) {
    hall(x-7,y,16,56-y,'#df703b')
    box(x-9,y,20,7,ink)
    box(x-8,y+1,18,3,'#f99354')
    for(let i=-6;i<8;i+=5)box(x+i,y+2,3,3,ink)
    box(x-2,y+11,5,12,ink)
    box(x-1,y+12,2,8,yellow)
    roof(x-8,y-2,18,20,'#45b79c')
    box(x,y-26,2,9,ink)
    box(x,y-25,5,3,yellow)
  }
  const river=['tegel','oberbaum','spandau','koepenick','marzahn'].includes(spot)
  for (let i = 0; i < 96; i++) {
    const h = Math.floor(Math.min(i, 95-i) * .40)
    box(i+4, 61-h, 1, 2*h+8, ink)
    box(i+4, 61-h, 1, 2*h+5, i < 48 ? '#42607b' : '#487787')
    box(i+4, 60-h, 1, 2*h+3, ink)
    if (h>0) box(i+4, 61-h, 1, h*2, river ? sea : spot === 'alexanderplatz' ? '#efbb74' : '#9aba48')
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
  } else if(spot==='oberbaum'){
    box(11,42,83,19,ink)
    box(13,44,79,14,'#dc6832')
    box(13,44,79,2,'#ffb362')
    for(let j=0;j<5;j++){
      const left=13+j*16
      box(left,54,13,9,ink)
      box(left+2,51,9,5,ink)
      box(left+2,55,9,8,'#308aa8')
      box(left+3,53,7,3,sea)
    }
    box(22,33,61,10,ink)
    box(23,34,59,7,yellow)
    for(let i=0;i<11;i++)box(24+i*5,35,3,4,ink)
    turret(29,28); turret(73,28)
    line(36,68,31,-.23,2,paper)
  } else if(spot==='spandau'){
    tree(12,61);tree(87,58,1.3)
    hall(21,37,63,22,'#cd6132')
    hall(21,18,31,45,'#e16e36')
    hall(18,18,37,11,'#f18943')
    for(let j=0;j<5;j++){
      box(19+j*8,13,5,7,ink)
      box(20+j*8,14,3,6,'#ed8543')
      box(20+j*6,21,3,4,ink)
    }
    box(26,35,4,7,ink);box(40,35,4,7,ink)
    hall(52,34,26,24,'#ed9656')
    roof(49,33,32,14,'#ee6d35')
    box(59,44,12,14,ink);box(61,41,8,7,ink)
    line(37,66,34,-.4,8,ink)
    line(39,66,30,-.4,5,'#ffda8b')
    tree(22,64,.78)
  } else if(spot==='kulturbrauerei'){
    tree(20,59);tree(80,54)
    hall(18,28,26,33,'#da7240')
    roof(15,27,32,16,'#d33e23')
    windows(24,37,2,8,13)
    hall(38,34,46,26,'#d8713a')
    roof(39,33,46,15,'#ed6332')
    windows(44,40,5,7,12)
    hall(48,6,12,56,'#db6d33')
    box(46,4,16,5,ink);box(48,4,11,3,'#ee8950')
    for(let i=0;i<5;i++)box(50,13+i*8,8,2,'#934533')
    for(let i=0;i<7;i++)box(25+i*9,52+Math.round(Math.sin(.5*i)*5),4,3,i%2?yellow:paper)
    tree(78,61,.96)
  } else if(spot==='botanischer-garten'){
    tree(17,58,1.3);tree(87,56,1.4)
    for(const [x,r,bottom] of [[30,14,53],[70,16,51],[51,23,48]]) {
      for(let i=-r;i<=r;i++){
        const h=roundRoot(r,i)
        box(x+i,bottom-12-h,1,15+h,ink)
        if(h>3) {
          box(x+i,bottom-10-h,1,h+11,i%6===0?paper:i<0?'#84d2cf':'#3e9b9d')
          box(x+i,bottom-10-h,1,2,paper)
          box(x+i,bottom-12,1,2,ink)
        }
      }
    }
    function roundRoot(r:number,i:number){return Math.round(Math.sqrt(r*r-i*i))}
    hall(38,41,27,21,'#89b474')
    roof(35,40,33,9,'#52bda8')
    windows(44,46,2,8,13)
    tree(19,65);tree(77,65)
    for(let i=0;i<18;i++)box(18+i*4,63+i%3,3,2,i%2?'#e6536e':paper)
  } else if(spot==='britz'){
    tree(20,61);tree(83,58,1.4)
    for(let y=21;y<=64;y++){
      const width=9+Math.floor((y-21)*.27)
      box(52-width,y,2*width,1,ink)
      box(54-width,y,2*width-4,1,y<48?'#795345':'#dc6e37')
      box(54-width,y,width-3,1,y<48?'#a16d47':'#f4934e')
    }
    roof(38,21,28,13,'#6d5645')
    box(32,44,40,5,ink);box(33,45,38,2,paper)
    box(48,53,8,13,ink)
    for(const sign of [-1,1])for(let i=-23;i<=23;i++){
      const y=29+sign*i
      box(52+i,y,3,3,ink)
      if(Math.abs(i)>8){
        const left=52+i+(i>0?-7:1)
        box(left,y,8,2,ink)
        box(left+1,y,6,1,i%4?paper:'#b28658')
      }
    }
    box(50,27,7,7,ink)
    box(52,29,3,3,yellow)
  } else if(spot==='marzahn'){
    tree(16,54,1.2);tree(88,61,1.3)
    hall(25,41,54,19,'#dc5637')
    windows(31,45,6,8,10)
    hall(36,24,32,17,'#ce4534')
    windows(42,27,3,8,7)
    for(const [base,w] of [[37,37],[20,25]]){
      for(let i=-w;i<=w;i++){
        const d=Math.round((1-Math.abs(i/w))**2*14)
        const e=Math.round((i/w)**8*6)
        box(52+i,base-d-e,1,d+e+5-e,ink)
        box(52+i,base-d-e+1,1,d+e+2-e,i%4?'#49627b':'#9da699')
        box(52+i,base+2-e,1,1,yellow)
      }
    }
    box(51,2,3,8,ink);box(51,2,3,3,yellow)
    for(const x of [25,75])box(x,42,5,6,'#ff4526')
    line(25,66,50,-.15,3,paper)
  } else if(spot==='koepenick'||spot==='friedrichsfelde'){
    const island=spot==='koepenick'
    tree(14,60,1.4);tree(88,59)
    hall(19,33,66,27,island?'#ec9a6f':'#eebb6f')
    roof(16,32,72,17,island?'#d34829':'#506a8e')
    windows(24,36,8,7,8)
    windows(24,48,8,7,8)
    hall(39,26,26,37,island?'#f7b386':'#ffce87')
    roof(36,25,32,10,island?'#eb4a1f':'#627f9e')
    if(island){
      hall(46,11,12,9,'#f0a066');roof(44,10,16,7,'#515a7a')
      box(51,0,2,5,ink)
      line(30,68,46,-.1,2,paper)
    }else{
      for(let i=0;i<4;i++)box(42+i*6,30,3,30,paper)
      box(38,60,28,2,ink)
      box(36,62,32,3,paper)
    }
    windows(47,32,2,7,9)
    box(48,48,8,14,ink)
    tree(21,61,.96);tree(83,61,.85)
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
  let x=0, bits='', berlin=''
  for (const letter of 'BERLIN NOW') {
    if(letter===' ') { berlin=bits;bits='';x+=3;continue }
    letters[letter].forEach((row,y)=>{
      for(let j=0;j<5;j++) if(row & (16>>j)) bits+=`M${x+j} ${2+y}h1v1h-1Z`
    })
    x+=letter==='I' ? 4 : 6
  }
  return `<svg aria-hidden="true" viewBox="0 0 56 11" fill="currentColor">
  <path fill="#ffc632" d="M35 0h21v11H35z"/><path d="${berlin}"/><path fill="#192837" d="${bits}"/></svg>`
}
