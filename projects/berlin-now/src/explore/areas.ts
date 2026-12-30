import city from './berlin.json' with { type: 'json' }
import names from './place-names.json' with { type: 'json' }
import { language, t } from './locale.ts'
import type { Point } from './camera'

export type Area = typeof city.localities[number] | typeof city.districts[number]
export const areas:Area[] = [...city.districts, ...city.localities]
export const byCode = new Map(areas.map(a=>[a.code,a]))
export const district = (code:string)=>byCode.get(code.slice(0,2))!
export const kind = (a:Area)=>a.code.length===2?t('District','Bezirk','구'):t('Neighbourhood','Ortsteil','동네')
export const districtName = (code:string)=>t(district(code).name+' district','Bezirk '+district(code).name,korean(code.slice(0,2))+' 구')

// The same place names guide map search, labels and local translation.
const namesByArea:Record<string,string>=names
const ko:Record<string,string>=Object.fromEntries(areas.map(a=>[a.code,namesByArea[a.name]]))
export const korean=(code:string)=>ko[code]??byCode.get(code)?.name
export const localName=(code:string)=>language==='ko'?korean(code):byCode.get(code)!.name
export const areaTitle=(area:Area)=>language==='ko'?korean(area.code)+' '+kind(area):
  area.code.length===2?districtName(area.code):t(area.name,'Ortsteil '+area.name,'')
export const fullTitle=(area:Area)=>language==='ko'&&area.code.length===2?areaTitle(area)+' 전체':areaTitle(area)
export const memberCount=(n:number)=>t(n+' neighbourhoods',n+' Ortsteile','동네 '+n+'곳')
export const optionLabel=(area:Area)=>language==='ko'?areaTitle(area)+' / '+area.name:area.name
export const members=(code:string)=>city.localities.filter(a=>a.code.startsWith(code.slice(0,2)))
export const regionFor=(id:keyof typeof city.stations)=>district(city.stations[id].code)

export function normalized(value:string) {
  return value.toLowerCase().normalize('NFC').replace(/ß/g,'ss').replace(/ä/g,'ae').replace(/ö/g,'oe')
    .replace(/ü/g,'ue').replace(/[\s.‐‑–-]/g,'')
}
export function matches(text:string,query:string) {
  const full=normalized(text)
  return full.includes(query)||full.replace(/([aou])e/g,'$1').includes(query)
}
export function searchAreas(value:string) {
  const query=normalized(value)
  if(!query) return areas
  const exact=(a:Area)=>{
    const name=normalized(a.name)
    if(a.code===query||name===query||normalized(ko[a.code])===query)return 2
    return Number(name.replace(/([aou])e/g,'$1')===query)
  }
  return areas.filter(a=>a.code.startsWith(query)||matches(a.name,query)||matches(ko[a.code],query))
    .sort((a,b)=>exact(b)-exact(a))
}

// The atlas importer computes this grid using the same projected origin and
// units as the roads. VIZ coordinates use GeoJSON longitude first.
export function gridPoint(pair:unknown):Point|undefined {
  if(!Array.isArray(pair)||pair.length<2||!pair.slice(0,2).every(Number.isFinite)) return
  const u=(pair[0]-13)*20, v=(pair[1]-52.3)*20
  const i=Math.floor(u),j=Math.floor(v)
  const {grid}=city
  if(j<0||i<0||j>=grid.length-1||i>=grid[0].length-1) return
  const f=(k:number)=>{
    const row=(y:number)=>grid[y][i][k]*(1-u+i)+grid[y][i+1][k]*(u-i)
    return row(j)*(1-v+j)+row(j+1)*(v-j)
  }
  return {x:f(0),y:f(1)}
}
