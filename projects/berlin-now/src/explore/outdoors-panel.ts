import { berlin,berlinDay,type Reading } from '../weather'
import { language,t } from './locale'
import { localEdition } from './feed'
import { airReading,nearestStation,pollenForecast,twoHours,species } from './outdoor-data'

const get=(id:string)=>document.getElementById(id)!
const clock=(ms:number)=>berlin(new Date(ms)).time
const dateTime=(ms:number)=>berlinDay(ms).slice(5)+' '+clock(ms)
const format=(value:number)=>value.toLocaleString(language,{maximumFractionDigits:2})
const amount=(value:number)=>(value>0&&value<.01?'<'+format(.01):format(value))+' mm'
const unavailable=()=>t('No current reading','Kein aktueller Wert','최신 값 없음')
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text:string){
  const node=document.createElement(tag)
  node.textContent=text
  return node
}

export function departure(reading:Reading|null,now:number) {
  const sun=get('daylight-info')
  sun.hidden=!reading
  const chart=get('rain-grid')
  const span=twoHours(reading?.quarters,now)
  chart.hidden=!span
  if(!reading)return
  const details=[]
  if(reading.apparent!==undefined)details.push(t('Feels like ','Gefühlt ','체감 ')+Math.round(reading.apparent)+'°C')
  if(berlinDay(reading.sunrise)===berlinDay(now)){
    details.push(t('Sunrise ','Aufgang ','일출 ')+clock(reading.sunrise),t('Sunset ','Untergang ','일몰 ')+clock(reading.sunset))
  }
  sun.replaceChildren(...details.map(item=>el('span',item)))
  if(!span)return
  const {first,start,block,total}=span
  const headline=first?t('First wet interval','Erster Niederschlag','첫 강수 구간')+' '+clock(first.end-900000)+'–'+clock(first.end):
    t('Model total','Modellsumme','모델 예상 강수량')
  const title=el('strong',headline)
  title.append(el('b',(first?t('Total ','Summe ','합계 '):'')+amount(total)))
  const cells=el('ol','')
  cells.setAttribute('aria-label',t('15-minute totals','15-Minuten-Summen','15분 구간별 강수량'))
  const peak=Math.max(0.5,...block.map(q=>q.mm))
  const scale=el('div','')
  const label=t('2 hours in 15 min steps','2 Std. in 15-Min.-Schritten','2시간 예보, 15분 간격')
  const detail=el('span',label)
  detail.setAttribute('aria-live','polite')
  scale.append(el('time',clock(start)),detail,el('time',clock(block[7].end)))
  for(const q of block){
    const cell=el('li','')
    const text=clock(q.end-900000)+'–'+clock(q.end)+' / '+amount(q.mm)
    const step=el('button','')
    step.ariaLabel=text
    const inspect=()=>{detail.textContent=text}
    step.onfocus=step.onclick=inspect
    step.onpointerenter=inspect
    step.onpointerleave=step.onblur=()=>{detail.textContent=label}
    cell.append(step)
    cell.style.setProperty('--level',q.mm?Math.max(14,q.mm/peak*100)+'%':'0%')
    cells.append(cell)
  }
  chart.replaceChildren(title,cells,scale)
}

type Forecast=NonNullable<ReturnType<typeof pollenForecast>>
function pollenLabels(){
  const names=t('Hazel,Alder,Birch,Ash,Grasses,Rye,Mugwort,Ragweed','Hasel,Erle,Birke,Esche,Gräser,Roggen,Beifuß,Ambrosia',
    '개암나무,오리나무,자작나무,물푸레나무,벼과,호밀,쑥,돼지풀').split(',')
  const levels=t('None,Trace,Low,Low to moderate,Moderate,Moderate to high,High',
    'Keine,Keine bis gering,Gering,Gering bis mittel,Mittel,Mittel bis hoch,Hoch','없음,매우 낮음,낮음,낮음에서 보통,보통,보통에서 높음,높음').split(',')
  return {names,levels}
}
function pollenTable(forecast?:Forecast) {
  const box=get('species')
  box.hidden=!forecast
  if(!forecast)return
  const {names,levels}=pollenLabels()
  box.querySelector('summary')!.textContent=t('All 8 pollen types','Alle 8 Pollenarten','꽃가루 8종 상세 보기')
  const header=el('tr','')
  for(const name of [t('Type','Art','종류'),t('Today','Heute','오늘'),t('Tomorrow','Morgen','내일')])header.append(el('th',name))
  const rows=species.map((_,i)=>{
    const row=el('tr','')
    row.append(el('th',names[i]))
    for(const day of [forecast.today,forecast.tomorrow])row.append(el('td',levels[day[i].level]??t('Unavailable','Keine Daten','자료 없음')))
    return row
  })
  box.querySelector('table')!.replaceChildren(header,...rows)
}

function pollenText(day:Forecast['today']){
  const {names,levels}=pollenLabels()
  const max=Math.max(...day.map(s=>s.level))
  const partial=day.some(s=>s.level<0)
  if(max<0||max===0&&partial)return unavailable()
  const namesAtMax=day.filter(s=>s.level===max).map(s=>names[species.indexOf(s.name)])
  return (max?namesAtMax.join(', ')+' / ':'')+levels[max]+(partial?t(' (partial)',' (teilweise)',' (일부 자료)'):'')
}

const intervals={stations:1440,air:15,pollen:60}
type Key=keyof typeof intervals
type Entry={data?:unknown,request?:AbortController,due:number}

export function environment(){
  const shell=get('outdoor-info')
  const air=get('air-info'),pollen=get('pollen-info')
  const feeds:Record<Key,Entry>={stations:{due:0},air:{due:0},pollen:{due:0}}
  const keys=Object.keys(feeds) as Key[]
  let coords:number[]|undefined
  let last=''
  function paint(){
    if(!coords||shell.hidden)return
    const now=Date.now()
    const station=nearestStation(feeds.stations.data,coords)
    const value=station&&airReading(feeds.air.data,station.code,now)
    const forecast=pollenForecast(feeds.pollen.data,now)
    const loading=t('Checking…','Abruf…','조회 중')
    const grades=t('Very good,Good,Moderate,Poor,Very poor','Sehr gut,Gut,Mäßig,Schlecht,Sehr schlecht','매우 좋음,좋음,보통,나쁨,매우 나쁨').split(',')
    const kind=station?.group==='traffic'?t('Roadside','Verkehr','도로변'):station?.group==='background'?t('Urban background','Stadthintergrund','도시 배경'):
      station?.group==='suburb'?t('Suburban','Stadtrand','도시 외곽'):''
    const rating=value?grades[value.grade-1]+' '+(berlinDay(value.time)===berlinDay(now)?clock(value.time):dateTime(value.time)):feeds.stations.request||feeds.air.request?loading:unavailable()
    const where=station?[station.name,kind,format(Math.round(station.km*10)/10)+t(' km from forecast point',' km vom Wetterpunkt',' km (날씨 기준점에서)')].filter(Boolean).join(' / '):''
    const today=forecast?pollenText(forecast.today):feeds.pollen.request?loading:unavailable()
    const next=forecast?t('Tomorrow ','Morgen ','내일 ')+pollenText(forecast.tomorrow):''
    const key=[language,rating,where,today,next,JSON.stringify(forecast),value?.checked].join('|')
    if(key===last)return
    last=key
    air.dataset.grade=String(value?.grade??'')
    air.replaceChildren(el('strong',t('Air quality at station','Luftqualität am Messort','측정소 대기질')),el('b',rating),el('span',where))
    pollen.replaceChildren(el('strong',t('Highest pollen level','Pollen heute, Maximum','오늘 꽃가루 최고 단계')),el('b',today),
      el('span',[t('Berlin and Brandenburg','Berlin und Brandenburg','베를린과 브란덴부르크'),next].filter(Boolean).join(' / ')))
    pollenTable(forecast)
    get('air-credit').textContent='luftdaten.berlin.de - Berliner Luftgütemessnetz'+(value?' / '+berlinDay(value.checked):'')
    get('air-license').textContent='dl-de/by-2-0 '+t('(selection)','(Auswahl)','(발췌)')
    get('pollen-credit').textContent='DWD '+t('pollen','Pollen','꽃가루')+(forecast?' / '+dateTime(forecast.issued):'')
  }
  async function load(key:Key,entry:Entry){
    const request=entry.request=new AbortController()
    const cutoff=setTimeout(()=>request.abort(),12000)
    try{
      const response=await fetch('/api/'+key,{signal:request.signal,credentials:'omit',cache:'no-store',redirect:'error'})
      if(!response.ok)throw Error('Missing outdoor data')
      const data=await response.json()
      if(entry.request!==request)return
      entry.data=data
      entry.due=Date.now()+intervals[key]*60000
    }catch{
      if(entry.request!==request)return
      entry.data=undefined
      entry.due=Date.now()+120000
    }finally{
      clearTimeout(cutoff)
      if(entry.request===request){entry.request=undefined;paint()}
    }
  }
  function sync(){
    const now=Date.now()
    for(const key of keys){
      const entry=feeds[key]
      if(shell.hidden||document.hidden){
        entry.request?.abort()
        entry.request=undefined
      }else if(!entry.request&&(entry.due<=now||entry.due-now>intervals[key]*60000))void load(key,entry)
    }
    paint()
  }
  document.addEventListener('visibilitychange',sync)
  return (point?:number[])=>{
    coords=point
    shell.hidden=!coords||!localEdition()
    get('outdoor-credits').hidden=shell.hidden
    if(!shell.hidden||keys.some(k=>feeds[k].request))sync()
  }
}
