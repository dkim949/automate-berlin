import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setLanguage } from '../src/explore/locale.ts'
import city from '../src/explore/berlin.json' with {type:'json'}
import { areaTitle, areas, byCode, district, gridPoint, korean, members, regionFor, searchAreas } from '../src/explore/areas.ts'
import { searchStreets, streetKey, streets } from '../src/explore/streets.ts'

test('All 97 neighbourhoods belong to one of 12 distinct districts with one painting each',()=>{
  setLanguage('ko',false)
  assert.equal(city.localities.length,97)
  assert.equal(city.districts.length,12)
  assert.equal(byCode.size,109)
  assert.equal(Object.keys(city.anchors).length,12)
  const ids=Object.keys(city.stations) as (keyof typeof city.stations)[]
  assert.deepEqual(new Set(ids.map(id=>regionFor(id).code)),new Set(city.districts.map(a=>a.code)))
  assert.deepEqual(city.districts.flatMap(a=>members(a.code)).map(a=>a.code).sort(),city.localities.map(a=>a.code).sort())
  for(const area of areas) {
    assert.match(korean(area.code),/[가-힣]/)
    assert(searchAreas(area.name).includes(area))
    assert(searchAreas(korean(area.code)).includes(area))
    assert(areaTitle(area).endsWith(area.code.length===2?' 구':' 동네'))
    assert(district(area.code).code===area.code.slice(0,2))
    const [lat,lon]=area.coords
    const pt=gridPoint([lon,lat])!
    assert(Math.hypot(pt.x-area.label[0],pt.y-area.label[1])<.1,area.name)
  }
})

test('Aliases, district and locality names remain distinguishable',()=>{
  for (const q of ['Köpenick','Koepenick','Kopenick','Köpenick','쾨페니크','0910'])assert.equal(searchAreas(q)[0]?.code,'0910')
  for (const q of ['Mitte','미테'])assert.deepEqual(searchAreas(q).map(a=>a.code),['01','0101'])
  assert.equal(searchAreas('Friedrichshain Kreuzberg')[0]?.code,'02')
  assert.equal(searchAreas('Potsdam').length,0)
  assert.equal(searchAreas('포츠담').length,0)
  assert.equal(searchAreas('   ').length,109)
  assert.equal(searchAreas('Schoeneberg')[0]?.code,'0701')
  assert.equal(searchAreas('Schoneberg')[0]?.code,'0701')
})

test('Street keys identify a locality and are stable for repeated names',()=>{
  assert(streets.length>10000)
  assert.equal(new Set(streets.map(s=>s.code)).size,97)
  assert.equal(new Set(streets.map(streetKey)).size,streets.length)
  assert(searchStreets('Sonnenallee').some(s=>s.code==='0801'))
  assert(searchStreets('Friedrichstrasse').some(s=>s.name==='Friedrichstraße'))
  assert(searchStreets('Hauptstraße').filter(s=>s.name==='Hauptstraße').length>1)
  assert.deepEqual(searchStreets('13'),[])
  assert.deepEqual(searchStreets(' '),[])
  assert.deepEqual(searchStreets('ß'),[])
})

test('VIZ uses longitude first and stays within the projected grid',()=>{
  for (const bad of [[52.52,13.4],[13.2,Number.NaN],[13.1],{},null,[10,20],[13.4,'52.52']])assert.equal(gridPoint(bad),undefined)
  for(const id of Object.keys(city.stations) as (keyof typeof city.stations)[]){
    const [lat,lon]=city.stations[id].coords
    const [x,y]=city.anchors[id]
    const pt=gridPoint([lon,lat])!
    assert(Math.hypot(pt.x-x,pt.y-y)<.02,id)
  }
})
