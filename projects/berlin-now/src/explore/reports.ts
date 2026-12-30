import city from './berlin.json' with {type:'json'}
import type { Point } from './camera'
import { t } from './locale.ts'
import { closureLabel } from './traffic.ts'
import { gridPoint, districtName, localName, byCode } from './areas.ts'

export const sources={
  dwd:{get label(){return t('Alerts','Warnungen','기상 특보')}, name:'DWD', url:'https://www.dwd.de/DWD/warnungen/warnapp/json/warnings.json',
    home:'https://www.dwd.de/DE/wetter/warnungen_gemeinden/warnWetter_node.html', interval:5},
  police:{get label(){return t('Police','Polizei','경찰')}, name:'Polizei Berlin', url:'/api/police',home:'https://www.berlin.de/polizei/polizeimeldungen/', interval:10},
  city:{get label(){return t('City','Stadt','시정')}, name:'Berlin.de', url:'/api/city',home:'https://www.berlin.de/presse/pressemitteilungen/', interval:10},
  road:{get label(){return t('Traffic','Verkehr','교통')}, name:'VIZ Berlin', url:'https://api.viz.berlin.de/daten/baustellen_sperrungen_viz.json',
    home:'https://viz.berlin.de/verkehr-in-berlin/baustellen-sperrungen-und-sonstige-storungen/', interval:10},
} as const
export type Source=keyof typeof sources
export const sourceIds=Object.keys(sources) as Source[]
export interface Notice {
  id:string
  source:Source
  title:string
  publisher:string
  link:string
  reported:number
  scope:string
  area?:string
  localities?:string[]
  citywide?:boolean
  agency?:boolean
  advance?:boolean
  topic?:string
  from?:number
  until?:number
  titleKey?:string
  detailKey?:string
  instructionKey?:string
  instruction?:string
  section?:string
  event?:string
  detail?:string
  point?:Point
  lines?:Point[][]
  street?:string
  level?:number
}
export type Snapshot={checked:number, issued?:number, items:Notice[], skipped?:number}
type AreaAt=(p:Point)=>string|undefined
export const minute=60000
const isTime=(n:unknown):n is number=>Number.isSafeInteger(n)&&Number(n)>0&&Number(n)<8.64e15
const text=(s:unknown)=>typeof s==='string'?s.trim().slice(0,600):''
const object=(n:unknown):n is Record<string,unknown>=>!!n&&typeof n==='object'&&!Array.isArray(n)
const localDate=new Intl.DateTimeFormat('sv-SE',{
  timeZone:'Europe/Berlin',hourCycle:'h23',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',
})
export const local=(ms:number)=>localDate.format(ms)
export function stamp(ms:number,short=false){
  const value=local(ms), year=value.slice(0,4), month=value.slice(5,7), day=value.slice(8,10)
  const date=short?month+'/'+day:year+'/'+month+'/'+day
  return t(date,day+'.'+month+'.'+(short?'':year),date)+value.slice(10)
}

// VIZ supplies Berlin wall times without a numeric offset. Reject nonexistent
// spring times, and use the earlier occurrence for an ambiguous autumn hour.
export function berlinMillis(iso:unknown) {
  if(typeof iso!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(iso)) return
  const wall=Date.parse(iso+'Z')
  if(!Number.isFinite(wall)) return
  return [wall-120*minute,wall-60*minute].find(ms=>local(ms)===iso.replace('T',' '))
}

// Brief subjects only. A matching word conveys no assertion about whether
// something happened, or where. Preserve the full published title alongside it.
const subjects:[RegExp,()=>string][]=[
  [/pyrotechnikverbotsbereich|feuerwerksverbotszone|böllerverbotszone/i,()=>t('Firework ban areas','Feuerwerksverbotszonen','불꽃놀이 금지 구역')],
  [/pyrotechnik|feuerwerk|böller/i,()=>t('Fireworks','Feuerwerk','불꽃놀이')],
  [/kammergericht.*akkreditierung/i,()=>t('Press access','Akkreditierung','법원 취재 안내')],
  [/kammergericht|landgericht|amtsgericht/i,()=>t('Courts','Justiz','법원 소식')],
  [/verkehrsunfall|unfallflucht/i,()=>t('Traffic collision','Verkehrsunfall','교통사고')],
  [/straßensperrung|fahrbahnsperrung|vollsperrung/i,()=>t('Road restrictions','Straßensperrung','도로 통제')],
  [/straßenbau|bauarbeiten|baustelle/i,()=>t('Construction','Bauarbeiten','공사 소식')],
  [/öffnungszeiten|sprechzeiten/i,()=>t('Opening hours','Öffnungszeiten','운영 시간')],
  [/weihnachtsmarkt/i,()=>t('Christmas market','Weihnachtsmarkt','크리스마스 마켓')],
  [/silvester|jahreswechsel/i,()=>t('New Year','Jahreswechsel','연말연시')],
  [/zeugen gesucht|zeugenaufruf|sucht zeugen/i,()=>t('Witness appeal','Zeugenaufruf','목격자 제보 요청')],
  [/wohnungseinbruch|einbruchdiebstahl/i,()=>t('Burglary','Einbruch','침입 절도 관련')],
  [/fahrraddiebstahl/i,()=>t('Bicycle theft','Fahrraddiebstahl','자전거 도난 관련')],
  [/wohnungsbrand|brandbekämpfung|brandstiftung/i,()=>t('Fire','Brand','화재 관련')],
  [/wohnungsbau|wohnraumförderung/i,()=>t('Housing','Wohnungsbau','주택 정책')],
  [/stadtreinigung|abfallentsorgung/i,()=>t('Waste collection','Entsorgung','청소와 폐기물')],
  [/schulferien|schulbetrieb|schulbau/i,()=>t('Schools','Schulen','학교 소식')],
]
export function releaseTopic(title:string){
  return subjects.find(([pattern])=>pattern.test(title))?.[1]()
}

export function releases(source:'police'|'city',data:unknown,now:number):Snapshot {
  if(!object(data)||!Array.isArray(data.items)||!isTime(data.checked)||data.checked>now+minute||
      now-data.checked>=15*minute) throw Error('Invalid release index')
  const rows=new Map<string,Notice>()
  let skipped=typeof data.skipped==='number'&&Number.isSafeInteger(data.skipped)&&data.skipped>0?data.skipped:0
  for(const entry of data.items) {
    if(!object(entry)){skipped++;continue}
    const {time}=entry
    const title=text(entry.title), publisher=text(entry.source), link=text(entry.link), name=text(entry.area)
    if(!title||!publisher||!isTime(time)||time>now+minute||
        !/^https:\/\/www\.berlin\.de\/(?:[\w.-]+\/)+pressemitteilung\.\d+\.php$/.test(link)||
        link.includes('..')||(source==='police')!==link.startsWith('https://www.berlin.de/polizei/')) {
      skipped++
      continue
    }
    const area=city.districts.find(d=>d.name===name)?.code
    const citywide=name==='berlinweit'
    // A city agency's releases have no local claim. Keep them available
    // under each district, without adding an event to that district's map.
    const agency=source==='city'&&!name&&!publisher.startsWith('Bezirksamt ')
    const scope=()=>area?districtName(area)+(source==='city'?t(' office',' (Bezirksamt)','청 발표'):'')
      :citywide?t('Berlin-wide','Berlinweit','베를린 전역'):name==='bezirksübergreifend'?t('Several districts','Mehrere Bezirke','여러 구')
      :agency?t('City agency','Landesbehörde','시 기관 발표'):t('Area unspecified','Ohne Zuordnung','지역 미상')
    rows.set(link,{id:link,title,link,publisher,source,get scope(){return scope()},area,citywide,agency,reported:time,
      titleKey:text(entry.titleKey),get topic(){return releaseTopic(title)}})
  }
  if(skipped&&!rows.size)throw Error('No usable releases')
  return {checked:data.checked,skipped,items:[...rows.values()]}
}

export function warnings(raw:string, now:number):Snapshot {
  // DWD serves a JSONP envelope. Treat it entirely as data.
  const body=raw.trim().match(/^warnWetter\.loadWarnings\((\{[\s\S]*\})\);?$/)?.[1]??raw
  const data:unknown=JSON.parse(body)
  if(!object(data)||!isTime(data.time)||now-data.time>=20*minute||data.time>now+minute||
      !object(data.warnings)||!object(data.vorabInformation)) throw Error('Missing or outdated DWD status')
  const rows=new Map<string,Notice>()
  let skipped=0
  for(const [key,groups] of [['warnings',data.warnings],['advance',data.vorabInformation]] as const) {
    const list='111000000' in groups?groups['111000000']:[]
    if(!Array.isArray(list)) throw Error('Unexpected warning list')
    for(const entry of list) {
      if(!object(entry)||!isTime(entry.start)||(entry.end!=null&&(!isTime(entry.end)||entry.end<=entry.start))||
          !text(entry.headline)) {skipped++;continue}
      const id='dwd-'+entry.start+'-'+text(entry.event)
      if(rows.has(id)) continue
      rows.set(id,{id,source:'dwd',publisher:'Deutscher Wetterdienst',title:text(entry.headline),
        event:text(entry.event),detail:text(entry.description),instruction:text(entry.instruction),
        titleKey:text(entry.titleKey),detailKey:text(entry.detailKey),instructionKey:text(entry.instructionKey),
        level:typeof entry.level==='number'?entry.level:0,
        reported:data.time,from:entry.start,until:isTime(entry.end)?entry.end:undefined,citywide:true,
        advance:key==='advance',get scope(){return key==='advance'?t('Berlin outlook','Vorabinformation Berlin','베를린 예비 정보'):t('Berlin-wide','Berlinweit','베를린 전역')},link:sources.dwd.home})
    }
  }
  if(skipped&&!rows.size) throw Error('No usable DWD warnings')
  return {checked:now,issued:data.time,skipped,items:[...rows.values()]}
}

export function traffic(data:unknown, modified:string|null, now:number, areaAt:AreaAt):Snapshot {
  if(!object(data)||data.type!=='FeatureCollection'||!Array.isArray(data.features)) throw Error('Invalid VIZ feed')
  const issued=Date.parse(modified??'')
  if(!isTime(issued)||issued>now+minute||now-issued>=24*60*minute) throw Error('Check VIZ publication time')
  const rows=new Map<string,Notice>()
  let skipped=0
  for(const f of data.features) {
    if(!object(f)||!object(f.properties)||!object(f.geometry)){skipped++;continue}
    const p=f.properties,g=f.geometry
    if(!['modified','new'].includes(text(p.objectState))){skipped++;continue}
    const shapes=g.type==='GeometryCollection'?g.geometries:[g]
    if(!Array.isArray(shapes)||!object(p.validity)){skipped++;continue}
    const point=gridPoint(shapes.find(s=>s?.type==='Point')?.coordinates)
    const area=point&&areaAt(point)
    if(!point||!area){skipped++;continue}
    const from=berlinMillis(p.validity.from)
    const until=berlinMillis(p.validity.to)
    const reported=Date.parse(text(p.tstore))
    if(!from||(p.validity.to!==null&&(!until||until<=from))||!isTime(reported)||
       reported>now+minute||!text(p.id)||!text(p.street)){skipped++;continue}
    const lines:Point[][]=[]
    for(const shape of shapes) {
      if(shape?.type!=='LineString'||!Array.isArray(shape.coordinates)) continue
      const line=shape.coordinates.map(gridPoint)
      if(line.length>1&&line.every(Boolean)) lines.push(line)
    }
    // A warning point may be in one locality and the affected road in
    // several. Sample the published lines at about 30 m intervals. The
    // original geometry remains unchanged for the map overlay.
    const touched=new Set([area])
    for(const line of lines) {
      for(let i=1;i<line.length;i++){
        const a=line[i-1],b=line[i]
        const steps=Math.max(1,Math.min(256,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/.65)))
        for(let j=0;j<=steps;j++){
          const code=areaAt({x:a.x+(b.x-a.x)*j/steps,y:a.y+(b.y-a.y)*j/steps})
          if(code&&byCode.has(code))touched.add(code)
        }
      }
    }
    const localities=[...touched]
    const full=p.severity==='Vollsperrung'
    const detail=text(p.content)
    const category=()=>full?closureLabel(detail):
      p.severity==='Fahrtrichtungssperrung'?t('One direction closed','Richtung gesperrt','방향별 통제'):
      p.subtype==='Baustelle'||p.subtype==='Bauarbeiten'?t('Roadworks','Baustelle','도로 공사'):t('Traffic notice','Verkehrshinweis','교통 안내')
    const street=text(p.street),id='viz-'+text(p.id)
    rows.set(id,{id,source:'road',street,publisher:'VIZ Berlin',get title(){return category()+' / '+street},
      from,until,reported,area,localities,get scope(){return localities.map(localName).join(', ')+t('','',' 동네')},
      detail,section:text(p.section),
      point,lines,link:sources.road.home})
  }
  if(data.features.length&&!rows.size) throw Error('No usable VIZ geometry')
  return {checked:now,issued,skipped,items:[...rows.values()]}
}

export function relevant(row:Notice,now:number,code='') {
  if(code&&!row.citywide&&!row.agency){
    const affected=row.localities??(row.area?[row.area]:[])
    if(!affected.some(id=>id.startsWith(row.source==='road'?code:code.slice(0,2))))return false
  }
  if(row.until!==undefined&&row.until<=now) return false
  if(row.source==='road') return !!row.from && row.from<=now+24*60*minute
  if(row.source==='dwd') return true
  return row.reported<=now+minute&&now-row.reported<72*60*minute
}

function stage(row:Notice,now:number) {
  return row.advance?2:row.from&&row.from>now?1:0
}

const stages=()=>[t('Active','Aktiv','발효 중'),t('Upcoming','Bevorstehend','예정'),t('Advance','Vorabinfo','예비')]
export function warningStage(row:Notice,now:number){
  return stages()[stage(row,now)]
}

export function warningCounts(rows:Notice[],now:number) {
  const count=[0,0,0]
  for(const row of rows) if(row.source==='dwd')count[stage(row,now)]++
  return stages().flatMap((name,i)=>count[i]?[name+' '+count[i]+t('','','건')]:[]).join(' / ')
}

export function ordered(a:Notice,b:Notice,now=Date.now()) {
  if(a.source==='dwd'||b.source==='dwd') {
    if(a.source!==b.source) return a.source==='dwd'?-1:1
    return stage(a,now)-stage(b,now)||
      (b.level??0)-(a.level??0)||(a.from??0)-(b.from??0)
  }
  return b.reported-a.reported
}
