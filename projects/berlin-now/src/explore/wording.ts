import type { Notice } from './reports'
import { language, t } from './locale'

// Localize known source fields deterministically. Keep German road names
// intact for signs and directions, including duplicate names in different areas.
const hazards:Record<string,[string,string]>={
  FROST:['Frost','서리'], 'STRENGER FROST':['Severe frost','강한 서리'],
  GLÄTTE:['Slippery surfaces','노면 미끄럼'], GLATTEIS:['Ice','노면 결빙'],
  SCHNEEFALL:['Snowfall','강설'], 'STARKER SCHNEEFALL':['Heavy snowfall','폭설'],
  SCHNEEVERWEHUNG:['Drifting snow','눈보라'], NEBEL:['Fog','안개'],
  BÖEN:['Gusts','돌풍'], WINDBÖEN:['Wind gusts','돌풍'], STARKWIND:['Strong wind','강풍'],
  STURMBÖEN:['Gale-force gusts','강한 돌풍'], 'SCHWERE STURMBÖEN':['Severe gusts','매우 강한 돌풍'],
  'ORKANARTIGE BÖEN':['Violent gusts','폭풍급 돌풍'], ORKANBÖEN:['Hurricane-force gusts','허리케인급 돌풍'],
  GEWITTER:['Thunderstorm','뇌우'], 'STARKES GEWITTER':['Strong thunderstorm','강한 뇌우'],
  'SCHWERES GEWITTER':['Severe thunderstorm','매우 강한 뇌우'],
  DAUERREGEN:['Persistent rain','장시간 강우'], STARKREGEN:['Heavy rain','호우'],
  HITZE:['Heat','폭염'], 'EXTREME HITZE':['Extreme heat','극심한 폭염'],
}

export function hazardTitle(row:Notice){
  if(row.source!=='dwd'||language==='de')return
  const key=row.event?.toUpperCase()
  if(!key||!Object.hasOwn(hazards,key))return
  const [en,ko]=hazards[key]
  // Do not collapse qualifiers in an unfamiliar or compound headline.
  const stem=row.title.toUpperCase()
  if(!stem.endsWith(key))return
  const prefix=stem.slice(0,-key.length).trim()
  if(row.advance){
    if(!prefix||/^VORABINFORMATION (?:UNWETTER )?(?:VOR|ÜBER)$/.test(prefix))return t(en+' outlook',row.title,ko+' 예비 정보')
    return
  }
  if(prefix==='AMTLICHE UNWETTERWARNUNG VOR')return t('Severe weather warning / '+en,row.title,ko+' 악천후 특보')
  if(prefix==='AMTLICHE WARNUNG VOR'||!prefix)return t(en+' warning',row.title,ko+' 특보')
}

export function roadSection(source:string){
  if(language==='de')return source
  const via=source.replace(/^in beiden Richtungen\s*/i,'')
  const road=via.match(/^(.*?)\s*zwischen (.+?) und (.+)$/i)
  const crossing=via.match(/^(.*?)\s*(?:in Höhe|Höhe|im Einmündungsbereich|an der Kreuzung|vor Kreuzung) (.+)$/i)
  const place=(value:string)=>value.replace(/^Richtung (.+)$/i,(_,target)=>t('towards '+target,'',target+' 방면'))
  const prefix=source!==via?t('Both directions, ','','양방향, '):''
  if(road){
    const [,direction,a,b]=road
    return prefix+(direction?place(direction)+', ':'')+t('between '+a+' and '+b,'',a+'에서 '+b+' 사이')
  }
  if(crossing)return prefix+(crossing[1]?place(crossing[1])+', ':'')+t('near '+crossing[2],'',crossing[2]+' 부근')
  return prefix+place(via)
}
