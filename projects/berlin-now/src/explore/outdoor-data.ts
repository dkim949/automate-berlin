import { berlinDay, type Quarter } from '../weather.ts'
import { berlinMillis } from './reports.ts'

const minute=60_000
export function twoHours(slots:Quarter[]|undefined,now:number) {
  const block=slots?.filter(q=>q.end>now).slice(0,8)
  if(!block||block.length!==8||block[0].end-now>15*minute)return
  const wet=block.findIndex(q=>q.mm>0)
  const start=block[0].end-15*minute
  const total=block.reduce((sum,q)=>sum+q.mm,0)
  return {block,start,total,first:wet>=0?block[wet]:undefined}
}

type Row=Record<string,unknown>
const object=(r:unknown):r is Row=>!!r&&typeof r==='object'&&!Array.isArray(r)
function rows(raw:unknown) {
  return object(raw)&&Array.isArray(raw.rows)?raw.rows.filter(object):[]
}
const coord=(v:unknown)=>typeof v==='string'&&/^\d+(\.\d+)?$/.test(v)?Number(v):NaN

// Keep the nearest active station even if its own reading is missing.
// Changing it silently can replace a roadside observation with a park.
export function nearestStation(raw:unknown,coords:number[]) {
  const [lat,lon]=coords
  return rows(raw).flatMap(s=>{
    const y=coord(s.lat),x=coord(s.lng)
    if(!(y>52.3&&y<52.7&&x>13&&x<13.8)||typeof s.code!=='string'||!/^mc\d{3}$/.test(s.code)
      ||typeof s.name!=='string'||!s.name.trim()||s.name.length>90)return []
    const km=111.2*Math.hypot(y-lat,(x-lon)*Math.cos(lat*Math.PI/180))
    if(!Number.isFinite(km))return []
    const group=Array.isArray(s.stationgroups)?s.stationgroups[0]:''
    return [{name:s.name.replace(/^\d+ /,''),code:s.code,group,km}]
  }).sort((a,b)=>a.km-b.km)[0]
}

export function airReading(raw:unknown,code:string,now:number) {
  if(!object(raw)||!Number.isSafeInteger(raw.checked)||Number(raw.checked)>now+minute||now-Number(raw.checked)>=30*minute)return
  const matches=rows(raw).filter(row=>row.station===code)
  if(matches.length!==1)return
  const {datetime,grade}=matches[0]
  if(typeof datetime!=='string'||!/(Z|[+-]\d\d:\d\d)$/.test(datetime))return
  const time=Date.parse(datetime)
  if(!Number.isFinite(time)||time>now+minute||now-time>=180*minute)return
  if(typeof grade!=='number'||!Number.isInteger(grade)||grade<1||grade>5)return
  return {time,grade,checked:Number(raw.checked)}
}

export const species=['Hasel','Erle','Birke','Esche','Graeser','Roggen','Beifuss','Ambrosia'] as const
const levels=['0','0-1','1','1-2','2','2-3','3']
// "Today" means the publication day. Advance at Berlin midnight even when
// the previous morning's forecast is still the latest edition.
export function pollenForecast(raw:unknown,now:number) {
  if(!object(raw)||typeof raw.issued!=='string'||!object(raw.pollen))return
  const issued=berlinMillis(raw.issued.replace(/^(\d{4}-\d\d-\d\d) (\d\d:\d\d) Uhr$/,'$1T$2'))
  if(!issued||issued>now+minute||now-issued>=30*60*minute)return
  const first=(Date.parse(berlinDay(now))-Date.parse(berlinDay(issued)))/86_400_000
  if(first!==0&&first!==1)return
  const pollen=raw.pollen
  function report(offset:number) {
    const key=['today','tomorrow','dayafter_to'][offset]
    return species.map(name=>{
      const row=pollen[name]
      const level=object(row)?row[key]:null
      return {name,level:typeof level==='string'?levels.indexOf(level):-1}
    })
  }
  return {issued,today:report(first),tomorrow:report(first+1)}
}
