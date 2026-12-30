import snapshot from './toilets.json' with {type:'json'}
import { areas,byCode,gridPoint,localName,matches,normalized,optionLabel } from './areas.ts'
import { language,t } from './locale.ts'
import type { Point } from './camera'

type Listing={
  id:number,name:string,coords:number[],hours:string|null,fee:number|null,pay:string|null,
  access:string|null,changing:string|null
}
export type Facility=Listing & Point & {code:string}
export type Filter='free'|'access'|'changing'|'allDay'

export function facilities(areaAt:(p:Point)=>string|undefined):Facility[]{
  return snapshot.places.flatMap(row=>{
    const point=gridPoint(row.coords)
    const code=point&&areaAt(point)
    // Do not offer directions if the published district conflicts with the geometry.
    return point&&code&&byCode.get(code.slice(0,2))?.name===row.district?[{...row,code,...point}]:[]
  })
}

export function searchFacilities(items:Facility[],center:Point,code:string,input:string,filters:Filter[]) {
  const query=normalized(input)
  const accept={
    free:(p:Facility)=>p.fee===0,access:(p:Facility)=>p.access==='ja',
    changing:(p:Facility)=>p.changing==='ja',allDay:(p:Facility)=>p.hours==='24h',
  }
  return items.filter(p=>p.code.startsWith(code)&&filters.every(k=>accept[k](p))&&
      (!query||[p.name,byCode.get(p.code)!.name,byCode.get(p.code.slice(0,2))!.name,
        localName(p.code),localName(p.code.slice(0,2))].some(name=>matches(name,query))))
    .map(p=>({p,units:Math.hypot(p.x-center.x,p.y-center.y)}))
    .sort((a,b)=>a.units-b.units||a.p.id-b.p.id)
}

function facts(p:Facility) {
  const fee=p.fee===null?t('Fee unknown','Preis unbekannt','요금 미상'):p.fee===0?t('Free','Kostenlos','무료'):
    p.fee.toLocaleString(language,{style:'currency',currency:'EUR'})
  const access=p.access==='ja'?t('Accessible','Barrierefrei','장애인 이용 가능'):''
  const changing=p.changing==='ja'?t('Changing table','Wickeltisch','기저귀 교환대'):''
  return [fee,p.hours==='24h'?t('24 h','24 Std.','24시간'):'',access,changing].filter(Boolean).join(' / ')
}

export function schedule(hours:string|null){
  if(hours==='24h')return ''
  if(!hours)return t('Hours unknown','Zeiten unbekannt','운영 시간 미상')
  const days=['Mo','Di','Mi','Do','Fr','Sa','So']
  const names=t('Mon Tue Wed Thu Fri Sat Sun',days.join(' '),'월 화 수 목 금 토 일').split(' ')
  const simple=/^(?:(?:Mo|Di|Mi|Do|Fr|Sa|So)(?:-(?:Mo|Di|Mi|Do|Fr|Sa|So))?:?\s+)?\d{1,2}(?::\d\d)?\s*-\s*\d{1,2}(?::\d\d)?(?: Uhr)?$/
  if(hours.trim().split('\n').every(line=>simple.test(line.trim()))){
    return hours.trim().replace(/Mo|Di|Mi|Do|Fr|Sa|So/g,day=>names[days.indexOf(day)])
      .replace(/(\d{1,2}(?::\d\d)?)\s*-\s*(\d{1,2}(?::\d\d)?)(?: Uhr)?/g,(_,a:string,b:string)=>
        [a,b].map(time=>time.includes(':')?time:time+':00').join('–')).replaceAll('\n', ' / ')
  }
  return t('Hours (DE) ','Zeiten ','운영 시간 (독일어) ')+hours
}

export function describeFacility(p:Facility) {
  document.getElementById('wc-name')!.textContent=p.name
  document.getElementById('wc-summary')!.textContent=facts(p)
  const pay:Record<string,string>={
    'Karte/App':t('Card or app','Karte/App','카드 또는 앱'),
    'Bargeld':t('Cash','Bargeld','현금'),'bar':t('Cash','Bar','현금'),
    'Bargeld/Karte':t('Cash or card','Bargeld/Karte','현금 또는 카드'),
    'Bar/Karte':t('Cash or card','Bar/Karte','현금 또는 카드'),
    'Bar/Karte/Paypal':t('Cash, card, PayPal','Bar/Karte/PayPal','현금, 카드, PayPal'),
  }
  const info=document.getElementById('wc-details')!
  const hours=schedule(p.hours)
  const note=t('Check on site','Vor Ort prüfen','현장 확인 필요')
  info.textContent=[p.fee&&p.pay?(pay[p.pay]??p.pay):'',hours,snapshot.retrieved+' / '+note].filter(Boolean).join('\n')
  document.getElementById('wc-center')!.textContent=t('Recenter','Zentrieren','위치로 이동')
  const [lon,lat]=p.coords
  const route=document.getElementById('wc-route') as HTMLAnchorElement
  route.href='https://www.google.com/maps/dir/?api=1&destination='+lat+'%2C'+lon+'&travelmode=walking'
}

export function toiletSearch(items:Facility[],metersPerUnit:number,origin:()=>Point,select:(p:Facility)=>void){
  const area=document.getElementById('wc-area') as HTMLSelectElement
  const filters=document.getElementById('wc-filters')!
  const results=document.getElementById('results')!
  const buttons=[...filters.querySelectorAll<HTMLButtonElement>('button[data-filter]')]
  function start(code:string){
    area.replaceChildren(new Option(t('All Berlin','Ganz Berlin','베를린 전체'),''))
    for(const size of [2,4]){
      const group=document.createElement('optgroup')
      group.label=size===2?t('Districts','Bezirke','구'):t('Neighbourhoods','Ortsteile','동네')
      for(const a of areas)if(a.code.length===size)group.append(new Option(optionLabel(a),a.code))
      area.append(group)
    }
    area.value=code
    filters.querySelector('p span')!.textContent=snapshot.retrieved+t(' / Listed hours, not live',' / Keine Live-Daten',' 기준, 실제 개방 여부는 현장 확인')
  }
  function show(query:string){
    const active=buttons.filter(b=>b.ariaPressed==='true').map(b=>b.dataset.filter as Filter)
    const found=searchFacilities(items,origin(),area.value,query,active)
    const heading=document.createElement('h3')
    heading.setAttribute('role','status')
    heading.textContent=found.length?found.length+t(' locations, straight line from map centre',' Orte, Luftlinie ab Kartenmitte','곳, 지도 중심에서 직선거리'):
      t('No listed matches. Try all Berlin or remove filters.','Keine Treffer. Wähle ganz Berlin oder weniger Filter.','해당 시설이 없어요. 베를린 전체를 선택하거나 필터를 줄여보세요.')
    results.replaceChildren(heading)
    let count=0
    function more(){
      const start=count
      for(const {p,units} of found.slice(start,start+30)){
        const row=document.createElement('button')
        const distance=units*metersPerUnit
        const short=distance<1000?Math.round(distance)+' m':(distance/1000).toLocaleString(language,{maximumFractionDigits:1})+' km'
        const title=document.createElement('b'),info=document.createElement('span'),summary=document.createElement('em')
        title.lang='de'
        title.textContent=p.name
        info.textContent=short
        summary.textContent=localName(p.code)+' / '+facts(p)
        row.dataset.wc=String(p.id)
        row.append(title,info,summary)
        if(p.hours!=='24h'){
          const time=document.createElement('span')
          time.className='hours'
          time.textContent=schedule(p.hours)
          row.append(time)
        }
        row.onclick=()=>select(p)
        results.append(row)
        count++
      }
      if(count<found.length){
        const button=document.createElement('button')
        button.textContent=t('More locations','Weitere Standorte','시설 더 보기')
        button.onclick=()=>{
          button.remove()
          const next=count
          more()
          results.querySelectorAll('button')[next]?.focus()
        }
        results.append(button)
      }
    }
    more()
    results.scrollTop=0
  }
  return {start,show,buttons,area,filters}
}
