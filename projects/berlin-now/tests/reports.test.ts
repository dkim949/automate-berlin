import { test } from 'node:test'
import assert from 'node:assert/strict'
import { berlinMillis, minute, ordered, releases, relevant, traffic, warnings, warningCounts, warningStage, releaseTopic } from '../src/explore/reports.ts'
import { gridPoint } from '../src/explore/areas.ts'
import { recent } from '../src/explore/feed.ts'

import { setLanguage } from '../src/explore/locale.ts'
setLanguage('ko',false)

const now=Date.parse('2026-12-29T11:00:00Z')
const hour=60*minute
const link='https://www.berlin.de/polizei/polizeimeldungen/pressemitteilung.999.php'
const row={link,source:'Polizei Berlin',time:now-hour,title:'Beispiel',area:'Mitte'}
const reading={event:'Muster',headline:'Testhinweis',start:now-5*minute,end:now+hour,level:2}
function weather(list:unknown[],time=now,advance:unknown[]=[]){
  return 'warnWetter.loadWarnings('+JSON.stringify({time,warnings:{111000000:list},vorabInformation:{111000000:advance}})+');'
}

test('A police release describes the district and publication time only',()=>{
  const {items,skipped}=releases('police',{checked:now,items:[row,row,{},null,{...row,link:'https://example.org/'},
    {...row,time:now+hour},{...row,link:link+'?q=x'}]},now)
  assert.equal(items.length,1)
  assert.equal(skipped,5)
  const [notice]=items
  assert.equal(notice.area,'01')
  assert.equal(notice.from,undefined)
  assert.equal(notice.point,undefined)
  assert.equal(notice.reported,row.time)
  assert(relevant(notice,now,'0102'))
  assert(!relevant(notice,now,'09'))
  assert(!relevant(notice,now+71*hour,'01'))
  assert.throws(()=>releases('city',{checked:now,items:[row]},now))
  assert.throws(()=>releases('police',{checked:now-16*minute,items:[]},now))
})

test('Unlocated and multi-district releases stay on the city list unless explicitly Berlin-wide',()=>{
  for(const area of ['berlinweit','bezirksübergreifend','unbekannt','']){
    const [entry]=releases('police',{checked:now,items:[{...row,area}]},now).items
    assert(relevant(entry,now))
    assert.equal(entry.area,undefined)
    assert.equal(relevant(entry,now,'0910'),area==='berlinweit')
  }
  const [city]=releases('city',{checked:now,items:[{...row,area:'Spandau',source:'Bezirksamt Spandau',
    link:'https://www.berlin.de/ba-spandau/presse/pressemitteilung.1.php'}]},now).items
  assert.equal(city.area,'05')
  assert.match(city.scope,/구청 발표/)
  assert(relevant(city,now,'0501'))
  assert(!relevant(city,now,'01'))
})

test('Only explicit headline subjects receive a short Korean label',()=>{
  assert.equal(releaseTopic('Feuerwerksverbotszone im Testgebiet'),'불꽃놀이 금지 구역')
  assert.equal(releaseTopic('Bauarbeiten in der Beispielstraße'),'공사 소식')
  assert.equal(releaseTopic('Eine weitere Mitteilung'),undefined)
  const [notice]=releases('police',{checked:now,items:[{...row,title:'Verkehrsunfall'}]},now).items
  assert.equal(notice.title,'Verkehrsunfall')
  assert.equal(notice.topic,'교통사고')
})

test('Agency announcements have no implied location, district sources stay local',()=>{
  const link='https://www.berlin.de/sen/test/pressemitteilung.111.php'
  const {items,skipped}=releases('city',{checked:now,skipped:2,items:[
    {...row,link,area:'',source:'Senatsverwaltung'},null,
    {...row,link:link.replace('111','112'),area:'Test',source:'Bezirksamt Test'}
  ]},now)
  assert.equal(skipped,3)
  assert.equal(items[0].scope,'시 기관 발표')
  assert.equal(items[0].area,undefined)
  assert(!items[0].citywide)
  assert(relevant(items[0],now,'01')&&relevant(items[0],now,'0910'))
  assert(!relevant(items[1],now,'01'))
})

test('Active warnings outrank stronger forecasts and advance information never becomes active',()=>{
  const {items}=warnings(weather([{...reading,start:now+5*minute,level:4},reading],now,
    [{...reading,event:'Advance',level:5}]),now)
  items.sort((a,b)=>ordered(a,b,now))
  assert.equal(items[0].level,2)
  assert.equal(warningCounts(items,now),'발효 중 1건 / 예정 1건 / 예비 1건')
  assert.equal(warningCounts(items,now+10*minute),'발효 중 2건 / 예비 1건')
  assert.equal(warningStage(items[2],now+30*minute),'예비')
})

test('DWD uses the Berlin cell only, keeps advance alerts and removes duplicates and expired notices',()=>{
  const {items,skipped}=warnings(weather([reading,reading,null,{...reading,event:'Test',end:null,level:4}],
    now,[reading,{...reading,start:now+2*hour,end:now+5*hour}]),now)
  assert.equal(skipped,1)
  assert.equal(items.length,3)
  assert.equal(items.sort(ordered)[0].level,4)
  assert.equal(items[0].until,undefined)
  assert(items.every(x=>relevant(x,now,'0910')&&x.citywide&&!x.point))
  assert.equal(items.filter(x=>relevant(x,now+hour)).length,2)
  assert.equal(warnings(JSON.stringify({time:now,warnings:{112345678:[reading]},vorabInformation:{}}),now).items.length,0)
  assert.throws(()=>warnings(weather([{...reading,end:reading.start}]),now))
  assert.throws(()=>warnings(weather([],now-21*minute),now))
  assert.throws(()=>warnings(weather([],now+2*minute),now))
  assert.throws(()=>warnings(weather([])+'globalThis.foo=123',now))
  assert.throws(()=>warnings('{"warnings":{}}',now))
})

test('Berlin wall times at daylight saving boundaries and year end',()=>{
  assert.equal(berlinMillis('2026-03-29T02:25'),undefined)
  assert.equal(berlinMillis('2026-10-25T02:25'),Date.parse('2026-10-25T00:25Z'))
  assert.equal(berlinMillis('2027-01-01T00:01'),Date.parse('2026-12-31T23:01Z'))
  assert.equal(berlinMillis('2026-01-32T00:00'),undefined)
  assert.equal(berlinMillis('bad'),undefined)
})

const modified=new Date(now).toUTCString()
const coords=[13.41,52.52]
const point={type:'Point',coordinates:coords}
const line={type:'LineString',coordinates:[coords,[13.421,52.52]]}
const geometry={type:'GeometryCollection',geometries:[point,line]}
const properties={id:'road1',objectState:'new',severity:'Vollsperrung',street:'Teststraße',
  tstore:'2026-12-27T18:34:12.000000Z',validity:{from:'2026-12-28T15:00',to:'2027-01-02T03:00'}}
const data=(...features:unknown[])=>({type:'FeatureCollection',features})

test('VIZ line crossing multiple localities is listed once with its published geometry',()=>{
  const x=gridPoint(coords)!.x
  const f={properties,geometry}
  const {items,skipped}=traffic(data(f,f,{},{properties,geometry:null}),modified,now,
    p=>p.x<x+2?'0101':p.x<x+4?'0102':'0201')
  assert.equal(items.length,1)
  assert.equal(skipped,2)
  const [entry]=items
  assert.deepEqual(entry.point,gridPoint(coords))
  assert.deepEqual(entry.lines,[line.coordinates.map(gridPoint)])
  assert.deepEqual(entry.localities,['0101','0102','0201'])
  assert.match(entry.title,/전면 통제/)
  for(const id of ['','01','02','0101','0102','0201'])assert(relevant(entry,now,id))
  assert(!relevant(entry,now,'0202'))
  assert(!relevant(entry,now,'03'))
  assert(!relevant(entry,entry.until!))
  assert.equal(entry.reported,Date.parse(properties.tstore))
  assert.equal(entry.until,Date.parse('2027-01-02T02:00:00Z'))
})

test('VIZ point-only notices, missing end, future windows and malformed snapshots',()=>{
  const props={...properties,objectState:'modified',validity:{from:'2026-12-30T12:00',to:null}}
  const parse=(properties:unknown,stamp:string|null=modified)=>traffic(data({properties,geometry:point}),stamp,now,()=> '0801')
  const [entry]=parse(props).items
  assert.deepEqual(entry.lines,[])
  assert.equal(entry.until,undefined)
  assert.equal(relevant(entry,now),true)
  assert.equal(relevant(entry,now-1),false)
  assert.throws(()=>parse({...props,objectState:'deleted'}))
  assert.throws(()=>parse({...props,validity:{from:'2026-12-30T12:00',to:'bad'}}))
  assert.throws(()=>parse(props,null))
  assert.throws(()=>parse(props,new Date(now-25*hour).toUTCString()))
  assert.throws(()=>traffic(data({properties,geometry}),modified,now,()=>undefined))
  assert.throws(()=>traffic({},modified,now,()=>undefined))
})

test('A clock jump, stale HTTP file and a stale source timestamp cannot look current',()=>{
  const s={checked:now,issued:now,items:[]}
  assert(!recent('dwd',s,now+15*minute))
  assert(!recent('dwd',{...s,issued:now-20*minute},now))
  assert(!recent('road',{...s,issued:now-24*hour},now))
  assert(!recent('police',s,now-2*minute))
  assert(recent('city',s,now+14*minute))
})
