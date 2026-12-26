import { lightScene } from './lights'
import { berlin, berlinDay, isCurrent, watchWeather, type Reading, type Sky, type Status, type WeatherPlace } from '../weather'

const previews = { clear:'맑음', cloudy:'흐림', rain:'비', snow:'눈', night:'밤' }
type Mode = 'off' | 'auto' | keyof typeof previews
type Site = { id:WeatherPlace, name:string, art:HTMLCanvasElement }

// A screen-space particle layer never changes map coordinates or hit testing.
// Use a fixed phase for reduced motion and suspend entirely while hidden.
function precipitation(canvas:HTMLCanvasElement) {
  const ctx=canvas.getContext('2d')!
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let effect:Sky|undefined
  let frame=0
  function paint(time:number) {
    const w=canvas.width, h=canvas.height
    const rain=effect==='rain'
    const t=time/1000
    ctx.clearRect(0,0,w,h)
    for(let i=0;i<Math.min(850,w*h/2400);i++) {
      const depth=.45+(i*37%100)/100
      const x=((i*793.13 + (rain?-140:14)*t*depth + (rain?0:12*Math.sin(t+i)))%w+w)%w
      const y=(i*167.79+(rain?730:62)*t*depth)%(h+28)-14
      const size=Math.round(depth*2)
      ctx.fillStyle=i%3?'#fffefadb':'#cce8ffbd'
      if(rain) {
        for(let j=0;j<size+1;j++) ctx.fillRect(Math.floor(x)-j,Math.floor(y)+4*j,1,4)
      } else {
        ctx.fillRect(Math.round(x),Math.round(y),size+1,size+1)
      }
    }
    if(!reduce.matches) frame=requestAnimationFrame(paint)
  }
  function refresh() {
    cancelAnimationFrame(frame)
    canvas.hidden=document.hidden || !effect
    if(canvas.hidden) return
    canvas.width=innerWidth
    canvas.height=innerHeight
    paint(reduce.matches?0:performance.now())
  }
  reduce.addEventListener('change',refresh)
  document.addEventListener('visibilitychange',refresh)
  window.addEventListener('resize',refresh)
  return (sky?:Sky)=>{
    const next=sky==='rain'||sky==='snow'?sky:undefined
    if(next===effect) return
    effect=next
    refresh()
  }
}

export function atmosphere() {
  const root=document.getElementById('weather')!
  const button=document.getElementById('weather-button')!
  const panel=document.getElementById('weather-panel')!
  const label=document.getElementById('weather-label')!
  const info=document.getElementById('weather-info')!
  const stage=document.getElementById('land')!
  const lights=document.getElementById('lights') as HTMLCanvasElement
  const particles=precipitation(document.querySelector<HTMLCanvasElement>('#precipitation')!)
  let mode:Mode='off'
  let place:Site|undefined
  let stop:(()=>void)|undefined
  let delay=0, clock=0
  let reading:Reading|null=null
  let status:Status='loading'

  function show() {
    const now=Date.now()
    let sky:Sky|undefined
    let night=false
    let title='날씨'
    let note='장소를 확대하면 그곳의 기온과 낮밤, 비와 눈을 지도에 반영할 수 있어요.'
    if(mode==='auto') {
      if(!place) {
        title='날씨 켜짐'
        note='픽셀 명소를 열면 해당 장소의 날씨를 불러옵니다.'
      } else if(status==='fresh' && reading && isCurrent(reading,now)) {
        sky=reading.sky
        const local=berlin(new Date(now))
        night=berlinDay(reading.sunrise)===berlinDay(now)
          ? now<reading.sunrise || now>=reading.sunset
          : local.hour<7 || local.hour>=19
        title=Math.round(reading.temp)+'°C '+previews[sky]+(night?' (밤)':'')
        note=place.name+' / 베를린 '+local.time+' / 모델 기준 '+berlinDay(reading.observed)+' '+berlin(new Date(reading.observed)).time
      } else if(status==='loading') {
        title='날씨 조회 중'
        note=place.name+' 날씨를 확인하고 있어요.'
      } else {
        title='날씨 미확인'
        note='최신 값을 확인할 수 없어 날씨 효과를 껐습니다. 연결되면 다시 시도합니다.'
      }
    } else if(mode!=='off') {
      if(mode==='night') night=true
      else sky=mode
      title='미리보기 / '+previews[mode]
      note='선택한 효과를 보여 주고 있어요. 실제 날씨는 반영하지 않습니다.'
    }
    if(label.textContent!==title) label.textContent=title
    if(info.textContent!==note) info.textContent=note
    if(stage.dataset.sky!==(sky??'')) stage.dataset.sky=sky??''
    const symbol=night && (!sky || sky==='clear')?'night':sky??'default'
    if(button.dataset.icon!==symbol){
      button.dataset.icon=symbol
      const paths={
        default:'M5 10V7h3V4h6v3h3v3m-9 3h4v-3h7v3h3v6H6v-4h2zM3 3l2 2m14 0 2-2M0 11h3',
        clear:'M8 6h8v2h2v8h-2v2H8v-2H6V8h2zM12 0v4m0 16v4M0 12h4m16 0h4M3 3l2 2m14 14 2 2M21 3l-2 2M5 19l-2 2',
        cloudy:'M2 10h4V6h3V4h7v3h3v4h3v7H2z',
        rain:'M2 8h4V5h3V3h7v2h3v4h3v5H2zm4 9-2 5m9-5-2 5m9-5-2 5',
        snow:'M12 0v24M2 6l20 12M2 18 22 6M8 2l4 4 4-4M8 22l4-4 4 4M3 10l4-1-2-5m14 0-2 5 4 1M3 14l4 1-2 5m14 0-2-5 4-1',
        night:'M13 2H8v2H5v3H3v9h2v3h3v2h9v-2h3v-4h-5v-2h-3V9h-2V5h3zM19 3v6m-3-3h6',
      }
      button.querySelector('path')!.setAttribute('d',paths[symbol])
    }
    stage.classList.toggle('night',night)
    lights.hidden=!night || !place
    if(night && place && lights.dataset.site!==place.id) {
      lightScene(lights,place.id,place.art)
      lights.dataset.site=place.id
    }
    particles(sky)
  }
  function sync() {
    stop?.()
    stop=undefined
    clearTimeout(delay)
    clearInterval(clock)
    reading=null
    status='loading'
    show()
    const site=place
    if(mode!=='auto' || !site) return
    // Do not fetch while flying through an intermediate landmark.
    delay=window.setTimeout(()=>{
      stop=watchWeather((data,state)=>{
        reading=data
        status=state
        show()
      },site.id)
      clock=window.setInterval(()=>{if(!document.hidden) show()},1000)
    },350)
  }
  function toggle(open:boolean) {
    panel.hidden=!open
    button.setAttribute('aria-expanded',String(open))
  }
  button.onclick=()=>toggle(panel.hidden)
  document.addEventListener('pointerdown',event=>{
    if(!panel.hidden && !root.contains(event.target as Node)) toggle(false)
  })
  root.addEventListener('focusout',e=>{
    if(e.relatedTarget && !root.contains(e.relatedTarget as Node)) toggle(false)
  })
  window.addEventListener('keydown',e=>{
    if(panel.hidden) return
    if(e.key==='Escape'){
      e.stopImmediatePropagation()
      e.preventDefault()
      toggle(false)
      button.focus()
    }
  },true)
  for(const [key,value] of Object.entries(previews)) {
    const item=document.createElement('button')
    item.dataset.mode=key
    item.textContent=value
    item.setAttribute('aria-pressed','false')
    document.getElementById('presets')!.append(item)
  }
  const options=panel.querySelectorAll<HTMLButtonElement>('[data-mode]')
  for(const item of options) item.onclick=()=>{
    mode=item.dataset.mode as Mode
    for(const choice of options) choice.setAttribute('aria-pressed',String(choice===item))
    sync()
    toggle(false)
    button.focus({preventScroll:true})
  }
  show()
  return (site?:Site)=>{
    if(place===site) return
    place=site
    sync()
  }
}
