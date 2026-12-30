import { twoHours } from './outdoor-data'
import { departure,environment } from './outdoors-panel'
import { lightScene } from './lights'
import { berlin, berlinDay, isCurrent, watchWeather, type Reading, type Status, type Station } from '../weather'

import { t, onLanguage } from './locale'
import { effectFor, type WeatherEffect, type Preview } from './conditions'
const previews:Record<Preview,()=>string>={
  clear:()=>t('Clear','Klar','맑음'), cloudy:()=>t('Cloudy','Bewölkt','흐림'),
  rain:()=>t('Rain','Regen','비'), snow:()=>t('Snow','Schnee','눈'),
  wind:()=>t('Wind','Wind','강풍'), fog:()=>t('Fog','Nebel','안개'),
  storm:()=>t('Storm','Gewitter','뇌우'), night:()=>t('Night','Nacht','밤'),
}
type Mode = 'off' | 'auto' | keyof typeof previews
import type { Place } from './destinations'
type Site = { name:string, station:Station, scene?:Place }

export function atmosphere(conditions:(night:boolean,effect:WeatherEffect)=>void) {
  const root=document.getElementById('weather')!
  const button=document.getElementById('weather-button')!
  const panel=document.getElementById('weather-panel')!
  const label=document.getElementById('weather-label')!
  const sample=document.getElementById('sample')!
  const info=document.getElementById('weather-info')!
  const winds=document.getElementById('wind-info')!
  const stage=document.getElementById('land')!
  const lights=document.getElementById('lights') as HTMLCanvasElement
  const outdoors=environment()
  const chance=document.getElementById('chance-key')!
  const hours=document.getElementById('outlook')!
  let shown:Reading|null=null, first:number|undefined,quarter=-1,day=''
  let mode:Mode='off'
  let place:Site|undefined
  let stop:(()=>void)|undefined
  let delay=0, clock=0
  let reading:Reading|null=null
  let status:Status='loading'
  let daylight:Pick<Reading,'sunrise'|'sunset'>|undefined

  function show() {
    const now=Date.now()
    const valid=mode==='auto'&&status==='fresh'&&reading&&isCurrent(reading,now)?reading:null
    const effect=effectFor(mode==='auto'||mode==='off'?valid??undefined:mode)
    const {sky}=effect
    const kind=effect.storm?'storm':effect.mist?'fog':effect.breezy&&sky!=='rain'&&sky!=='snow'?'wind':sky
    let night=false
    let title=t('Weather','Wetter','날씨')
    let note=t('Select an area for its temperature and hourly forecast.','Wähle ein Gebiet für Temperatur und stündliche Vorhersage.','구 또는 동네 대표 지점의 기온과 시간별 예보를 볼 수 있어요.')
    if(mode==='auto') {
      // Share today's daylight window across Berlin during a district change.
      // Temperature, warnings and precipitation still require a fresh reading.
      if(valid&&berlinDay(valid.sunrise)===berlinDay(now))daylight={sunrise:valid.sunrise,sunset:valid.sunset}
      const {hour}=berlin(new Date(now))
      night=daylight&&berlinDay(daylight.sunrise)===berlinDay(now)
        ?now<daylight.sunrise||now>=daylight.sunset:hour<7||hour>=19
      if(!place) {
        title=t('Weather on','Wetter aktiv','날씨 켜짐')
        note=t('Choose a district or neighbourhood.','Wähle einen Bezirk oder Ortsteil.','지도에서 구나 동네를 선택하세요.')
      } else if(valid) {
        title=Math.round(valid.temp)+'°C '+previews[kind!]()+(night?' ('+previews.night()+')':'')
        note=place.name+t(' / Model time ',' / Modellzeit ',' 대표 지점 / 모델 기준 ')+berlinDay(valid.observed)+' '+berlin(new Date(valid.observed)).time
      } else if(status==='loading') {
        title=t('Loading','Lädt','날씨 조회 중')
        note=t('Checking the forecast for ','Wetter für ','날씨 조회 중, ')+place.name
      } else {
        title=t('Weather unavailable','Wetter fehlt','날씨 미확인')
        note=t('The forecast is unavailable. We will retry automatically.','Keine aktuellen Daten. Der Abruf wird automatisch wiederholt.','예보를 확인할 수 없습니다. 연결되면 다시 시도합니다.')
      }
    } else if(mode!=='off') {
      night=mode==='night'
      title=t('Preview / ','Vorschau / ','미리보기 / ')+previews[mode]()
      note=t('Preview only. This does not show current conditions.','Vorschau ohne aktuelle Wetterdaten.','선택한 효과를 보여 주고 있어요. 실제 날씨는 반영하지 않습니다.')
    }
    const wind=valid?.wind
    winds.hidden=!wind
    if(wind) {
      const index=Math.round(wind.from/45)%8
      const dir=t('N NE E SE S SW W NW','N NO O SO S SW W NW','북 북동 동 남동 남 남서 서 북서').split(' ')[index]
      const text=t('Wind from ','Wind aus ','')+dir+t(' ',' ','풍 ')+Math.round(wind.speed)+' km/h'+
        (wind.gust===undefined?'':t(', gusts ', ', Böen ', ', 돌풍 ')+Math.round(wind.gust)+' km/h')
      if(winds.textContent!==text)winds.textContent=text
    }
    if(label.textContent!==title) label.textContent=title
    const preview=mode==='auto'||mode==='off'?'':title
    if(button.dataset.preview!==preview)button.dataset.preview=preview
    const dim=effect.sky==='cloudy'?(effect.breezy?.96:.99)-.09*effect.cloud/100:1
    if(stage.style.getPropertyValue('--overcast')!==String(dim))stage.style.setProperty('--overcast',String(dim))
    sample.hidden=!valid||!place||!sky
    const firstWet=twoHours(valid?.quarters,now)?.first
    const coming=firstWet&&firstWet.end-900000>now&&sky!=='rain'&&sky!=='snow'
    sample.classList.toggle('expected',!!coming)
    if(!sample.hidden){
      const hint=coming?t('Precip. ~','Niederschlag ~','강수 예상 ')+berlin(new Date(firstWet.end-900000)).time:
        /^area-\d\d$/.test(place!.station.id)?t('District','Bezirk','구 대표 지점'):t('Local model','Modell','대표 지점')
      if(sample.textContent!==hint)sample.textContent=hint
    }
    if(info.textContent!==note) info.textContent=note
    if(stage.dataset.sky!==(sky??'')) stage.dataset.sky=sky??''
    const symbol=night && (!kind || kind==='clear')?'night':kind??'default'
    if(stage.dataset.effect!==symbol)stage.dataset.effect=symbol
    if(button.dataset.icon!==symbol){
      button.dataset.icon=symbol
      const paths={
        default:'M5 10V7h3V4h6v3h3v3m-9 3h4v-3h7v3h3v6H6v-4h2zM3 3l2 2m14 0 2-2M0 11h3',
        clear:'M8 6h8v2h2v8h-2v2H8v-2H6V8h2zM12 0v4m0 16v4M0 12h4m16 0h4M3 3l2 2m14 14 2 2M21 3l-2 2M5 19l-2 2',
        cloudy:'M2 10h4V6h3V4h7v3h3v4h3v7H2z',
        rain:'M2 8h4V5h3V3h7v2h3v4h3v5H2zm4 9-2 5m9-5-2 5m9-5-2 5',
        snow:'M12 0v24M2 6l20 12M2 18 22 6M8 2l4 4 4-4M8 22l4-4 4 4M3 10l4-1-2-5m14 0-2 5 4 1M3 14l4 1-2 5m14 0-2-5 4-1',
        wind:'M1 7h12c6 0 6-7 0-5l-1 1M3 12h16c4 0 4-6 0-5M0 17h12c6 0 5 7 0 5l-1-1',
        fog:'M2 5h14m-8 5h14M1 15h15m-9 5h15',
        storm:'M1 8h4V5h3V3h8v3h3v3h3v5h-7l-6 9 2-7H6l4-7h4l-3 5H1z',
        night:'M13 2H8v2H5v3H3v9h2v3h3v2h9v-2h3v-4h-5v-2h-3V9h-2V5h3zM19 3v6m-3-3h6',
      }
      button.querySelector('path')!.setAttribute('d',paths[symbol])
    }
    stage.classList.toggle('night',night)
    const scene=place?.scene
    lights.hidden=!night || !scene
    if(night && scene && lights.dataset.site!==scene.id) {
      lightScene(lights,scene.id,scene.art)
      lights.dataset.site=scene.id
    }
    const future=valid?.outlook?.filter(h=>h.at>now).slice(0,6)??[]
    hours.hidden=!future.length
    outdoors(!panel.hidden&&mode==='auto'?place?.station.coords:undefined)
    if(shown!==valid||first!==future[0]?.at||quarter!==Math.floor(now/900000)||day!==berlinDay(now)) {
      quarter=Math.floor(now/900000)
      day=berlinDay(now)
      departure(valid,now)
      chance.hidden=!future.some(h=>h.chance!==undefined)
      chance.textContent=t('Chance of precipitation in the hour ending at each time','Niederschlagsrisiko in der Stunde vor der Uhrzeit','표시한 시각까지 한 시간 동안의 강수 확률')
      shown=valid
      first=future[0]?.at
      hours.replaceChildren(...future.map(h=>{
        const el=document.createElement('li')
        const at=document.createElement('time'),temp=document.createElement('b')
        at.textContent=berlin(new Date(h.at)).time
        at.dateTime=new Date(h.at).toISOString()
        temp.textContent=Math.round(h.temp)+'°C'
        el.append(at,temp,previews[h.sky]())
        if(h.chance!==undefined){
          const probability=document.createElement('span')
          probability.textContent=Math.round(h.chance)+'%'
          el.append(probability)
        }
        return el
      }))
    }
    conditions(night,effect)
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
      },site.station)
      clock=window.setInterval(()=>{if(!document.hidden) show()},1000)
    },350)
  }
  function toggle(open:boolean) {
    panel.hidden=!open
    outdoors(open&&mode==='auto'?place?.station.coords:undefined)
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
    item.textContent=value()
    item.setAttribute('aria-pressed','false')
    document.getElementById('presets')!.append(item)
  }
  const options=panel.querySelectorAll<HTMLButtonElement>('[data-mode]')
  for(const item of options) item.onclick=()=>{
    mode=item.dataset.mode as Mode
    if(location.protocol==='http:'&&location.search.startsWith('?preview=')){
      const path=mode==='auto'||mode==='off'?'/':'/?preview='+mode
      history.replaceState(history.state,'',path+location.hash)
    }
    for(const choice of options) choice.setAttribute('aria-pressed',String(choice===item))
    toggle(false)
    sync()
    button.focus({preventScroll:true})
  }
  function localize(){
    for(const option of options){
      const choice=option.dataset.mode as Mode
      option.textContent=choice==='off'?t('Off','Aus','끄기'):choice==='auto'?t('Use current weather','Aktuelles Wetter','현재 날씨 반영'):previews[choice]()
    }
    document.getElementById('simulation-note')!.textContent=t(
      'Puddles, snow cover and moving leaves are simulated. Wind effects are illustrative.',
      'Pfützen, Schneedecke und Laub sind simuliert. Wind wird vereinfacht dargestellt.',
      '물웅덩이와 쌓인 눈, 낙엽은 시뮬레이션입니다. 바람 효과는 실제 풍향과 세기를 단순화합니다.')
    shown=null
    show()
  }
  onLanguage(localize)
  localize()
  return (scene?:Place,area?:{name:string,station:Station})=>{
    const site:Site|undefined=area?{...area,scene}:undefined
    if(place?.station.id===site?.station.id) {
      if(place?.scene!==scene||place?.name!==site?.name){place=site;show()}
      return
    }
    place=site
    sync()
  }
}
