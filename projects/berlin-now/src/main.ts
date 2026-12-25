import './style.css'
import { berlin, berlinDay, isCurrent, watchWeather, type Status, type Reading } from './weather'
import { makeScene, type Frame } from './scene'

type Mode='live'|'day'|'cloudy'|'night'|'rain'|'snow'
const modes:Record<Mode,string>={live:'현재',day:'맑음',cloudy:'흐림',night:'밤',rain:'비',snow:'눈'}
const examples:Record<Exclude<Mode,'live'>,number>={day:18,night:12,cloudy:14,rain:10,snow:-2}
const path=(d:string,c='currentColor')=>'<path fill="'+c+'" d="'+d+'"/>'
const cloud=path('M2 10h3V7h3V5h7v2h3v2h3v2h2v5H2z','#b0c7df')+path('M5 10h3V7h6v2h-4v3H5z','#fcfaf2')
const magnifier='<g fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="10" cy="10" r="7.5"/><path d="m15.5 15.5 6 6M6 10h8"/></g>'
const icons={
 live:path('M10 1h4v3h5v2h2v4h3v4h-3v4h-2v2h-5v3h-4v-3H5v-2H3v-4H0v-4h3V6h2V4h5z','currentColor')+path('M7 6h10v2h2v8h-2v2H7v-2H5V8h2z','#24314a')+path('M9 10h6v4H9z'),
 day:path('M11 0h2v4h-2zM11 20h2v4h-2zM0 11h4v2H0zM20 11h4v2h-4zM3 3h3v3H3zM18 3h3v3h-3zM3 18h3v3H3zM18 18h3v3h-3zM9 5h6v2h2v2h2v6h-2v2h-2v2H9v-2H7v-2H5V9h2V7h2z','#ffc72e')+path('M9 7h5v2h-4v3H7V9h2z','#fff195'),
 night:path('M10 2h3v3h-3v7h2v3h4v1h6v2h-3v2h-3v2H8v-2H5v-3H3V8h2V5h2V3h3zM18 3h2v2h2v2h-2v2h-2V7h-2V5h2z','#ffd56a'),
 cloudy:cloud,
 rain:cloud+path('M4 17h3v3H5v3H2v-3h2zM11 17h3v3h-2v3H9v-3h2zM18 17h3v3h-2v3h-3v-3h2z','#56cfff'),
 snow:path('M11 1h2v5l3-3 2 2-5 5v1h2l5-5 2 2-3 3h5v2h-5l3 3-2 2-5-5h-2v1l5 5-2 2-3-3v5h-2v-5l-3 3-2-2 5-5v-1H9l-5 5-2-2 3-3H0v-2h5L2 8l2-2 5 5h2v-1L6 5l2-2 3 3z','#ecfaff'),
 unknown:path('M5 3h14v2h2v7h-3v2h-4v2h-4v-5h7V7H7v2H3V5h2zM10 18h4v4h-4z'),
 study:magnifier+path('M9 6h2v8H9z'),
 overview:magnifier,
 pause:path('M5 3h5v18H5zM14 3h5v18h-5z'),
 play:path('M5 2v20l16-10z'),
 full:path('M1 1h9v3H4v6H1zM14 1h9v9h-3V4h-6zM1 14h3v6h6v3H1zM20 14h3v9h-9v-3h6z'),
 exit:path('M1 7h6V1h3v9H1zM14 1h3v6h6v3h-9zM1 14h9v9H7v-6H1zM14 14h9v3h-6v6h-3z')
}
const svg=(d:string)=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+d+'</svg>'
const byId=(id:string)=>document.getElementById(id)!
const panel=byId('picker'),button=byId('weather'),state=byId('state')
let sample:Reading|null=null,status:Status='loading'
let mode:Mode='live',paused=false,study=location.hash==='#study'
let frame:Frame
function update(){
  const date=new Date(), now=date.getTime(), local=berlin(date)
  const demo=mode==='live'?null:mode
  const hour=demo?(demo==='night'?22:14)+32/60:local.hour+local.minute/60+local.second/3600
  const time=demo?(demo==='night'?'22:32':'14:32'):local.time
  const current=sample&&status==='fresh'&&isCurrent(sample,now)?sample:null
  const sky:Frame['sky']=demo?(demo==='day'||demo==='night'?'clear':demo):current?.sky??'unknown'
  const temp=demo?examples[demo]:current?Math.round(current.temp):null
  const temperature=temp===null?'–°C':temp+'°C'
  // Twilight spans 40 minutes centered on the Berlin sunrise / sunset.
  // Use a rough clock fallback only when no recent solar data is available.
  const delta=sample&&Math.abs(now-sample.observed)<12*3600e3&&berlinDay(sample.sunrise)===berlinDay(now)
    ?Math.min(now-sample.sunrise,sample.sunset-now)/60000
    :Math.min(hour-7,19-hour)*60
  const night=demo?(demo==='night'?1:0):Math.max(0,Math.min(1,.5-delta/40))
  frame={sky,night,hour,time,temperature,study}
  const icon=sky==='clear'?(night>.5?'night':'day'):sky
  if(byId('icon').dataset.kind!==icon){
    byId('icon').innerHTML=icons[icon]
    byId('icon').dataset.kind=icon
  }
  byId('clock').textContent=time
  byId('temperature').textContent=temperature
  const stamp=sample?berlin(new Date(sample.observed)).time:''
  const statusText=demo?'미리보기  '+modes[demo]:current?'':sample?
    '날씨 갱신 지연  '+berlinDay(sample.observed)+' '+stamp+' 자료':
    status==='offline'?'날씨 연결 대기':'날씨 불러오는 중'
  const line=[statusText,paused?'움직임 멈춤':''].filter(Boolean).join('   /   ')
  if(state.textContent!==line) state.textContent=line
  state.hidden=!line
  byId('info').textContent=demo?'예시 날씨와 시간입니다. 현재를 누르면 현재 모드로 돌아갑니다.':
    current?'베를린 현지 시각입니다. '+stamp+' 기준 모델값을 반올림해 표시합니다.':
    '현재 날씨를 확인할 때까지 기온과 강수 효과를 잠시 숨깁니다.'
  button.setAttribute('aria-label','장면 선택, '+time+', '+temperature+' '+line)
}
function pop(open:boolean){
  panel.hidden=!open
  button.setAttribute('aria-expanded',String(open))
}
function choose(next:Mode){
  mode=next
  for(const el of byId('modes').querySelectorAll('button')){
    el.setAttribute('aria-pressed',String(el.dataset.mode===mode))
  }
  pop(false)
  update()
}
for(const [id,title] of Object.entries(modes)){
  const b=document.createElement('button')
  b.dataset.mode=id
  b.innerHTML=svg(icons[id as Mode])+title
  b.onclick=()=>choose(id as Mode)
  byId('modes').appendChild(b)
}
button.onclick=()=>pop(panel.hidden)
document.addEventListener('pointerdown',e=>{if(!byId('hud').contains(e.target as Node))pop(false)})
function setTool(id:string,on:boolean,d:string,title:string){
  const element=byId(id)
  element.setAttribute('aria-pressed',String(on))
  element.innerHTML=svg(d)
  element.setAttribute('aria-label',title)
  element.title=title
}
function refreshTools(){
  setTool('study',study,study?icons.overview:icons.study,study?'전체 광장으로 돌아가기 (Z)':'역 앞 광장 확대 (Z)')
  setTool('pause',paused,paused?icons.play:icons.pause,paused?'움직임 재생 (Space)':'움직임 멈춤 (Space)')
  setTool('full',!!document.fullscreenElement,document.fullscreenElement?icons.exit:icons.full,document.fullscreenElement?'전체 화면 종료 (F)':'전체 화면 (F)')
  update()
}
byId('study').onclick=()=>{study=!study;refreshTools()}
byId('overview').onclick=()=>{
  const keyboard=byId('overview').matches(':focus-visible')
  study=false
  refreshTools()
  if(keyboard)byId('study').focus()
}
byId('pause').onclick=()=>{paused=!paused;refreshTools()}
byId('full').hidden=!document.fullscreenEnabled
byId('full').onclick=async()=>{
  try{
    if(document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{byId('full').hidden=true}
}
document.addEventListener('fullscreenchange',refreshTools)
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(e.key==='Escape'){pop(false);return}
  if(e.code==='Space'&&document.activeElement?.tagName==='BUTTON')return
  const key=e.key.toLowerCase()
  if(key==='z'||key===' '||key==='f'){
    e.preventDefault()
    byId(key==='z'?'study':key===' '?'pause':'full').click()
  }
  if(/^[0-5]$/.test(key))choose((Object.keys(modes) as Mode[])[Number(key)])
})
choose('live')
refreshTools()
watchWeather((r,s)=>{sample=r;status=s;update()})
window.setInterval(()=>{if(!document.hidden)update()},1000)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()})
makeScene(byId('city')).then(scene=>{
  scene.run(()=>frame,()=>paused)
  byId('loading').hidden=true
}).catch(err=>{
  console.error(err)
  byId('loading').textContent='화면을 열 수 없습니다. 최신 Chrome 또는 Safari에서 다시 열어 주세요.'
})
