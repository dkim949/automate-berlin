import { test } from 'node:test'
import assert from 'node:assert/strict'
import { weatherDetails, type Reading } from '../src/weather.ts'
import { airflow, effectFor, maxCover } from '../src/explore/conditions.ts'
import { groupUpdates, previewRows } from '../src/explore/distribution.ts'
import { lineSamples } from '../src/explore/map-labels.ts'
import { districtName } from '../src/explore/areas.ts'
import { languages, setLanguage, language } from '../src/explore/locale.ts'
import { hazardTitle, roadSection } from '../src/explore/wording.ts'
import { closureLabel, roadWorks } from '../src/explore/traffic.ts'
import { sources, stamp, type Notice } from '../src/explore/reports.ts'

const observation:Reading={sky:'rain',temp:10,sunrise:1,sunset:2,observed:3,fetched:4,code:61}
const press:Notice={source:'police',area:'01',id:'press',scope:'Mitte',title:'Test',publisher:'Test',link:'',reported:1}
const road:Notice={...press,source:'road',id:'road',area:'0101',localities:['0101','0106','0301'],from:1}
const warning:Notice={...press,source:'dwd',event:'STARKREGEN',title:'Amtliche Warnung vor STARKREGEN',id:'weather',citywide:true}

test('The default language is English. District names and published terms follow language changes',()=>{
  assert.equal(language,'en')
  assert.deepEqual(Object.keys(languages),['en','de','ko'])
  assert.equal(sources.road.label,'Traffic')
  assert.equal(hazardTitle(warning),'Heavy rain warning')
  assert.equal(districtName('0106'),'Mitte district')
  assert.equal(roadWorks('Vollsperrung'),'Full closure')
  assert.equal(roadWorks('Keine Vollsperrung'),undefined)
  setLanguage('de',false)
  assert.equal(sources.road.label,'Verkehr')
  assert.equal(stamp(Date.UTC(2026,1,1,22,10),true),'01.02. 23:10')
  assert.equal(hazardTitle(warning),undefined)
  assert.equal(roadSection('Richtung Mitte'),'Richtung Mitte')
  assert.equal(districtName('01'),'Bezirk Mitte')
  setLanguage('ko',false)
  assert.equal(districtName('0106'),'미테 구')
  assert.equal(roadWorks('Vollsperrung'),'전면 통제')
  assert.equal(roadSection('in beiden Richtungen zwischen A und B'),'양방향, A에서 B 사이')
  assert.equal(hazardTitle(warning),'호우 특보')
  assert.equal(hazardTitle({...warning,advance:true,title:'Vorabinformation Unwetter vor Starkregen'}),'호우 예비 정보')
  for(const advance of [true,false]){
    assert.equal(hazardTitle({...warning,advance,title:'Keine Warnung vor STARKREGEN'}),undefined)
  }
  setLanguage('fr',false)
  assert.equal(sources.road.label,'교통')
  setLanguage('en',false)
})

test('Traffic translation preserves restrictions, road names and units across whole sentences',()=>{
  const text='Sanierung der S-Bahnbrücke, eine Baustellenampel regelt den Verkehr. Das Abbiegen in die Teststraße ist nicht möglich. Die Einfahrt von der Nordstraße auf die Südstraße ist nicht möglich (jeweils Einbahnstraßenregelung)'
  assert.equal(roadWorks(text),'S-Bahn bridge repairs. Temporary traffic lights. No turn into Teststraße. No entry from Nordstraße onto Südstraße (one-way restrictions)')
  assert.equal(roadWorks('Fahrbahn jeweils auf zwei Fahrstreifen verengt und verschwenkt'),'Lanes shifted, two lanes each way')
  assert.equal(roadWorks('Gewichtsbeschränkung auf 3,5 t'),'Weight limit 3,5 t')
  assert.equal(roadWorks(text+' außer für Anwohner'),undefined)
  assert.equal(roadWorks('Das Abbiegen in die Teststraße ist möglich'),undefined)
  setLanguage('ko',false)
  assert.equal(roadWorks(text),'S반 철교 보수 공사. 임시 신호등 운영. Teststraße 방면 회전 금지. Nordstraße에서 Südstraße 진입 금지 (각각 일방통행)')
  assert.equal(roadWorks('Geschwindigkeit auf 20 Km/h reduziert'),'제한 속도 20 km/h로 하향')
  assert.equal(roadWorks('Fahrtrichtung für Kfz- und Radverkehr gesperrt'),'해당 방향 자동차와 자전거 통제')
  setLanguage('en',false)
})

test('Overnight restrictions, travel modes and turn exceptions keep their scope',()=>{
  const text='Vollsperrung, in den werktäglichen Nächten (Mo/Di, Di/Mi, Mi/Do, Do/Fr,) jeweils von ca. 20:10 Uhr - ca. 06:35 Uhr'
  assert.equal(closureLabel(text),'Night closure')
  assert.equal(roadWorks(text),'Full closure. Monday through Thursday nights, approx. 20:10 to 06:35 the next day')
  assert.equal(roadWorks(text.replace('Mo/Di','So/Mo')),undefined)
  assert.equal(roadWorks(text+' mit Ausnahmen'),undefined)
  assert.equal(closureLabel('Vollsperrung für Kfz-Verkehr'),'No motor vehicles')
  assert.equal(closureLabel('Vollsperrung für Kfz-Verkehr außer Anlieger'),'Road restriction')
  assert.equal(roadWorks('Brückenschäden, Fahrbahn auf zwei Fahrstreifen gesperrt'),'Bridge damage. Two lanes closed')
  assert.equal(roadWorks('Das Abbiegen ist weiter möglich'),'Turning is still possible')
  setLanguage('ko',false)
  assert.equal(closureLabel(text),'야간 통제')
  assert.equal(roadWorks(text),'전면 통제. 월요일부터 목요일까지 매일 밤 약 20:10부터 다음 날 약 06:35까지')
  assert.equal(closureLabel('Baustelle, Vollsperrung für den Kfz- und Radverkehr'),'자동차와 자전거 통제')
  assert.equal(roadWorks('Das Linksabbiegen in die Teststraße ist nicht möglich.'),'Teststraße 방면 좌회전 금지')
  assert.equal(roadWorks('Das Abbiegen in die Teststraße ist für LKW-Verkehr nicht möglich.'),'화물차는 Teststraße 방면 회전 금지')
  assert.equal(roadWorks('Anbindung Oststraße gesperrt (Gesamtbauarbeiten bis 2038)'),'Oststraße 연결로 통제 (전체 공사 2038년까지)')
  assert.equal(roadWorks('Im Anschluss folgen weitere Arbeiten bis Ende 2032'),'2032년 말까지 추가 공사 예정')
  setLanguage('en',false)
})

test('District counts include each crossing once. A district release never becomes local evidence',()=>{
  const groups=groupUpdates([warning,press,{...press,agency:true,id:'agency'},road,road,
    {...press,id:'whole',citywide:true},{...press,id:'unknown',area:undefined}])
  assert.deepEqual(groups.get('01'),[press,road])
  for(const code of ['0101','0106','0301','03'])assert.deepEqual(groups.get(code),[road])
  assert(!groups.has('0102'))
  const sample=previewRows(groups,'0102',20)
  assert.deepEqual(sample.releases,[press])
  assert.equal(sample.primary,undefined)
  assert.deepEqual(previewRows(groups,'0106',20).roads,[road])
  const plan={...road,id:'plan',from:30}
  assert.equal(previewRows(groupUpdates([plan,road]),'0101',20).primary,road)
  assert.equal(previewRows(groupUpdates([plan]),'0101',20).primary,plan)
})

test('Callouts use surveyed segments and never a warning point or district centroid',()=>{
  assert.deepEqual(lineSamples(press),[])
  const point={x:1000,y:500}
  assert.deepEqual(lineSamples({...road,point}),[])
  const samples=lineSamples({...road,point,lines:[[{x:2,y:3},{x:22,y:13}]]})
  assert(samples.length>10)
  assert(samples.every(p=>p.x>2&&p.x<22&&Math.abs(p.y-(p.x*.5+2))<1e-10))
})

test('Wind and cloud measurements keep valid zeroes, ignoring malformed optional fields',()=>{
  assert.deepEqual(weatherDetails({wind_direction_10m:400,wind_speed_10m:62,precipitation:-1,cloud_cover:110}),{})
  assert.deepEqual(weatherDetails({wind_speed_10m:0,wind_direction_10m:360,wind_gusts_10m:-4,cloud_cover:0,precipitation:0}),
    {wind:{speed:0,from:360},cloud:0,precipitation:0})
  assert(!effectFor({...observation,wind:{from:45,speed:34,gust:54}}).breezy)
  assert(effectFor({...observation,wind:{from:45,speed:34,gust:55}}).breezy)
  assert(effectFor({...observation,wind:{from:45,speed:35}}).breezy)
  for(const [from,x,y] of [[0,0,45],[90,-45,0],[180,0,-45],[270,45,0]]){
    const vector=airflow(effectFor({...observation,wind:{from,speed:45}}),0)
    assert(Math.abs(vector.east-x)<1e-8&&Math.abs(vector.south-y)<1e-8)
  }
})

test('No accumulation on a dry thunderstorm. A trace never yields full snow cover',()=>{
  for(const code of [95,96,99]){
    const effect=effectFor({...observation,code,precipitation:0})
    assert(effect.storm)
    assert.equal(effect.amount,0)
    assert.equal(maxCover(effect),0)
  }
  assert(effectFor({...observation,code:48,sky:'cloudy'}).mist)
  assert(effectFor('wind').breezy)
  assert(effectFor('fog').mist)
  assert(effectFor('storm').storm)
  assert.equal(maxCover(effectFor('snow')),1)
  assert.equal(maxCover(effectFor('night')),0)
  const levels=[0,.01,.3,1,2.2,5,12].map(precipitation=>effectFor({...observation,code:73,sky:'snow',precipitation}))
  assert(maxCover(levels[1])<.2)
  assert(levels.every((effect,i)=>!i||effect.amount>levels[i-1].amount))
  assert(maxCover(levels.at(-1)!)===1)
})
