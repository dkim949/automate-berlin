import './style.css'
import berlin from './berlin.json'
import plaza from '../day.png'
import { brand, landmark } from './landmarks'
import { drawTegel } from './tegel'
import { clamp, gestures, viewport } from './viewport'

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const map = get('map'), land = get('land'), atlas = get('atlas'), scene = get('scene')
const art = get('art'), detail = get<HTMLButtonElement>('detail')
const back = get<HTMLButtonElement>('back'), locator = get<HTMLButtonElement>('locator')
const {width,height,outline,anchors} = berlin
const viewBox = `0 0 ${width} ${height}`
const places = [
  {id:'alexanderplatz', name:'Alexanderplatz', caption:'알렉산더플라츠', close:'역 앞 광장',
   alt:'베를린 TV 타워와 역, 분수와 세계시계가 있는 광장', crop:[1024/1672,696/941,1672/768]},
  {id:'tegel', name:'Tegel', caption:'테겔 호수', close:'선착장',
   alt:'나무가 늘어선 그리니치 산책로와 선착장에 정박한 유람선', crop:[.50,.52,1.9]},
] as const
type Place = typeof places[number]

function createArt(place: Place) {
  if (place.id === 'tegel') {
    const canvas = document.createElement('canvas')
    canvas.setAttribute('role','img')
    canvas.setAttribute('aria-label',place.alt)
    drawTegel(canvas)
    return canvas
  }
  const image = new Image(1672,941)
  image.src = plaza
  image.draggable = false
  image.alt = place.alt
  return image
}

atlas.querySelector('h1')!.innerHTML = brand()
land.innerHTML = `<svg viewBox="${viewBox}" fill-rule="evenodd">
  <defs>
    <path id="border" d="${outline}"/>
    <pattern id="grain" patternUnits="userSpaceOnUse" width="6" height="6">
      <path d="M0 0h1v1H0zM3 3h1v1H3z" fill="#627285" opacity=".22"/>
    </pattern>
  </defs>
  <g stroke-linejoin="round">
    <use href="#border" fill="#859198" stroke="#455562" stroke-width="4" y="9"/>
    <use href="#border" fill="#ced4d5" stroke="#455562" stroke-width="5"/>
    <g class="districts">${berlin.localities.map(({path},i) =>
      `<path d="${path}" fill="var(--tone${i%4})"/>`).join('')}</g>
    <use href="#border" fill="url(#grain)" stroke="#566571" stroke-width="2.5"/>
  </g>
</svg>`

function makePlace(place: Place) {
  const button = document.createElement('button')
  button.className = 'pin'
  button.dataset.place = place.id
  button.setAttribute('aria-label', place.caption+' 둘러보기')
  const label = document.createElement('span')
  label.textContent = place.name
  button.append(landmark(place.id),label)
  get('pins').append(button)
  const card = document.createElement('button')
  card.dataset.place = place.id
  card.innerHTML=`<span class="photo"></span>
    <span class="text"><strong lang="de">${place.name}</strong><span>${place.caption}</span></span>
    <svg aria-hidden="true"><use href="#arrow"/></svg>`
  const photo = createArt(place)
  photo.setAttribute('aria-hidden','true')
  card.firstElementChild!.append(photo)
  get('cards').append(card)
  for(const control of [button,card]){
    control.addEventListener('click', () => {
      opener = control
      history.pushState({fromAtlas:true},'', '#'+place.id)
      show(place)
    })
    for (const event of ['pointerenter','focus','pointerleave','blur']) {
      control.addEventListener(event,() => {
        const on=(event==='pointerenter' && matchMedia('(hover:hover)').matches) || (event==='focus' && control.matches(':focus-visible'))
        button.classList.toggle('highlight',on)
        card.classList.toggle('highlight',on)
      })
    }
  }
  return {button, point:anchors[place.id], card, photo}
}
const destinations = places.map(makePlace)
const camera = viewport(map,land,width,height,destinations,berlin.localities)
let opener: HTMLButtonElement | undefined
let current: Place | undefined
let picture: HTMLCanvasElement | HTMLImageElement
let factor=1, cx=.5, cy=.5

// The scene has its own illustration coordinates. A map point is only a locator.
function layoutArt() {
  if (!current || !art.clientWidth) return
  const w = art.clientWidth, h = art.clientHeight
  const ratio = picture instanceof HTMLImageElement ? 1672/941 : picture.width/picture.height
  const actualW = Math.max(w,h*ratio)*factor, actualH = actualW/ratio
  const dx = clamp(w/2-cx*actualW, w-actualW, 0)
  const dy = clamp(h/2-cy*actualH, h-actualH, 0)
  cx = (w/2-dx)/actualW
  cy = (h/2-dy)/actualH
  Object.assign(picture.style,{width:actualW+'px',height:actualH+'px',transform:`translate(${dx}px,${dy}px)`})
  const enlarged=factor>1.001
  detail.setAttribute('aria-pressed',String(enlarged))
  detail.innerHTML = `<svg aria-hidden="true"><use href="#zoom-${enlarged?'fit':'plus'}"/></svg>${enlarged?'기본 보기':current.close+' 확대'}`
}
function moveArt(dx:number, dy:number, zoom=1, origin?:{x:number,y:number}) {
  const rect = picture.getBoundingClientRect()
  if (!rect.width) return
  const next=clamp(factor*zoom,1,3)
  const change=1-factor/next
  cx+=((origin ? origin.x-art.clientWidth/2 : 0)*change-dx*factor/next)/rect.width
  cy+=((origin ? origin.y-art.clientHeight/2 : 0)*change-dy*factor/next)/rect.height
  factor=next
  layoutArt()
}
function resetArt() {
  cx=current?.id === 'tegel' ? .448 : .5
  cy=.5
  factor=1
  layoutArt()
}
detail.onclick=()=>{
  if (!current) return
  if (factor>1.001) return resetArt()
  const [x,y,scale] = current.crop
  cx=x
  cy=y
  factor=scale
  layoutArt()
}
gestures(art,moveArt)
new ResizeObserver(layoutArt).observe(art)

function show(place?: Place) {
  current=place
  atlas.hidden=!!place
  scene.hidden=!place
  document.title=`Berlin Now | ${place?.name ?? '베를린 둘러보기'}`
  if (!place) {
    camera.render()
    if (opener) {
      const target = opener.hidden ? destinations.find(p=>p.button===opener)?.card : opener
      target?.focus({preventScroll:true})
    }
    return
  }
  const entry=destinations[places.indexOf(place)]
  // Move the original canvas instead of copying its backing store or redrawing it.
  picture=entry.photo
  picture.removeAttribute('aria-hidden')
  art.replaceChildren(picture)
  const [x,y]=anchors[place.id]
  locator.innerHTML=`<svg viewBox="${viewBox}" aria-hidden="true">
    <path d="${outline}" fill="#b9c3c6" stroke="#394a58" stroke-width="18"/>
    <circle cx="${x}" cy="${y}" r="62" fill="#ffcd35" stroke="#1b2a38" stroke-width="26"/>
  </svg>`
  get('scene-name').textContent=place.name
  get('subtitle').textContent=place.id==='tegel' ? '테겔 호수 그리니치 산책로' : '알렉산더플라츠 광장'
  resetArt()
  back.focus({preventScroll:true})
}
function route() {
  const place = places.find(p=>location.hash==='#'+p.id)
  if (current) {
    const old = destinations[places.indexOf(current)]
    old.photo.removeAttribute('style')
    old.photo.setAttribute('aria-hidden','true')
    old.card.firstElementChild!.append(old.photo)
  }
  if (place && !opener) opener=destinations[places.indexOf(place)].card
  show(place)
}
function leave() {
  if (history.state?.fromAtlas) history.back()
  else {
    history.replaceState(null,'','#map')
    route()
  }
}
back.onclick=locator.onclick=leave
window.addEventListener('hashchange',route)
window.addEventListener('keydown',e=>{
  if (e.metaKey || e.ctrlKey || e.altKey) return
  const move=current ? moveArt : camera.move
  switch(e.key) {
    case 'Escape': if(current) leave(); else camera.fit(); break
    case '0': current ? resetArt() : camera.fit(); break
    case '+': case '=': move(0,0,1.4); break
    case '-': move(0,0,1/1.4); break
    case 'ArrowLeft': move(65,0); break
    case 'ArrowRight': move(-65,0); break
    case 'ArrowUp': move(0,65); break
    case 'ArrowDown': move(0,-65); break
    default: return
  }
  e.preventDefault()
})
route()
