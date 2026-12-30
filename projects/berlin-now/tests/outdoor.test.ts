import { test } from 'node:test'
import assert from 'node:assert/strict'
import { precipitationSlots,weatherDetails } from '../src/weather.ts'
import { airReading,nearestStation,pollenForecast,twoHours } from '../src/explore/outdoor-data.ts'
import { searchFacilities,schedule,type Facility } from '../src/explore/toilets.ts'

const now=Date.parse('2026-12-30T00:00:00+01:00')
const q=900000

test('preceding quarters exclude the past, roll at 15 minutes and keep gaps unknown',()=>{
  const time=Array.from({length:10},(_,i)=>(now+i*q)/1000)
  const precipitation=[14,0,.2,0,.3,0,0,0,0,1.5]
  const steps=precipitationSlots({time,precipitation},now)
  const first=twoHours(steps,now+1)!
  assert.equal(first.start,now)
  assert.deepEqual(first.first,{end:now+2*q,mm:.2})
  assert.equal(first.total,.5)
  assert.equal(twoHours(steps,now+q)?.total,2)
  assert.equal(twoHours(steps,now+q*2),undefined)
  assert.equal(twoHours(precipitationSlots({time,precipitation:time.map(()=>0)},now),now)?.total,0)
  for(const invalid of [-1,NaN,null]){
    const mm=[...precipitation]
    mm[2]=invalid as number
    assert.equal(twoHours(precipitationSlots({time,precipitation:mm},now),now),undefined)
  }
  assert.equal(twoHours(precipitationSlots({time:time.filter((_,i)=>i!==3),precipitation},now),now),undefined)
  assert.equal(weatherDetails({apparent_temperature:0}).apparent,0)
})

test('nearest active station stays selected despite missing, future, U or expired LQI',()=>{
  const stations={rows:[{code:'mc001',lat:'52.50',lng:'13.40',name:'001 Example',stationgroups:['traffic']},
    {code:'mc005',lat:'52.55',lng:'13.42',name:'005 Park'}]}
  const place=nearestStation(stations,[52.501,13.4])
  assert.equal(place.code,'mc001')
  assert.equal(place.group,'traffic')
  assert.ok(place.km>.10&&place.km<.12)
  const hit={station:'mc001',grade:3,datetime:'2026-12-29T23:00:00+01:00'}
  const other={...hit,station:'mc005',grade:1}
  const read=(row:unknown)=>airReading({checked:now,rows:[other,row]},place.code,now)
  assert.equal(read(hit)?.grade,3)
  for(const grade of [null,0,'U',6,1.5])assert.equal(read({...hit,grade}),undefined)
  for(const datetime of ['2026-12-30T01:00:00+01:00','2026-12-29T21:00:00+01:00','2026-12-29T23:00:00'])assert.equal(read({...hit,datetime}),undefined)
  assert.equal(read({}),undefined)
  assert.equal(airReading({checked:now-1800000,rows:[hit]},'mc001',now),undefined)
})

test('pollen follows Berlin dates before the morning issue, including DST and missing species',()=>{
  const sample={issued:'2026-12-29 11:00 Uhr',pollen:{Hasel:{today:'1',tomorrow:'2-3',dayafter_to:'-1'}}}
  assert.equal(pollenForecast(sample,now-1)?.today[0].level,2)
  const morning=pollenForecast(sample,now)!
  assert.equal(morning.today[0].level,5)
  assert.equal(morning.today[1].level,-1)
  assert.equal(morning.tomorrow[0].level,-1)
  assert.equal(pollenForecast(sample,now+17*3600000),undefined)
  assert.equal(pollenForecast({...sample,issued:'2026-12-30 11:00 Uhr'},now),undefined)
  for(const [prior,date] of [['03-28','2026-03-29T01:15Z'],['10-24','2026-10-25T02:15Z']]){
    assert.equal(pollenForecast({...sample,issued:'2026-'+prior+' 11:00 Uhr'},Date.parse(date))?.today[0].level,5)
  }
})

test('translate complete simple schedules and retain operating restrictions verbatim',()=>{
  assert.equal(schedule('Mo-Fr: 10-19:30 Uhr\nSa: 10-14 Uhr'),'Mon-Fri: 10:00–19:30 / Sat: 10:00–14:00')
  const qualified='24h\nWinterschließzeit bei Frost'
  assert.ok(schedule(qualified).endsWith(qualified))
})

test('WC search distinguishes unknown fees and partial accessibility from free and fully accessible',()=>{
  const near:Facility={id:1,code:'0106',x:1,y:0,name:'Platz',fee:0,access:'ja',changing:'ja',hours:'24h',pay:null,coords:[13.4,52.5]}
  const data=[{...near,id:2,x:3,fee:null},{...near,id:3,x:0,access:'zum Teil'},{...near,id:4,code:'0201',hours:'Mo 24h'},near]
  const point={x:0,y:0}
  assert.deepEqual(searchFacilities(data,point,'01','gesundbrunnen',[]).map(r=>r.p.id),[3,1,2])
  assert.deepEqual(searchFacilities(data,point,'','platz',['free','access','changing','allDay']).map(r=>r.p.id),[1])
  assert.equal(searchFacilities(data,point,'0201','',['allDay']).length,0)
})
