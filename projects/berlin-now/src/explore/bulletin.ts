import city from './berlin.json' with {type:'json'}
import { language, t, onLanguage } from './locale'
import { mapNews } from './map-news'
import { translations } from './translate'
import { roadSection } from './wording'
import { areas, areaTitle, byCode, districtName, fullTitle, optionLabel } from './areas.ts'
import { localEdition, watchFeeds, recent } from './feed.ts'
import { ordered, relevant, sourceIds, sources, stamp, warningCounts, warningStage, type Source, type Notice } from './reports.ts'
import { project, type View, type Size, type Point } from './camera'

// The calendar uses its own district numbers. Never use a locality as a venue.
const calendar:Record<string,number>={'01':6,'02':2,'03':8,'04':4,'05':10,'06':11,'07':12,'08':7,'09':13,'10':1,'11':5,'12':9}
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
function el<K extends keyof HTMLElementTagNameMap>(tag:K, value?:string) {
  const node=document.createElement(tag)
  if(value)node.textContent=value
  return node
}
function newsName(code:string){
  const area=byCode.get(code)!
  return t('News in '+area.name,area.name+' aktuell',fullTitle(area)+' 소식')
}
function original(link:string,label:string) {
  const a=el('a',label+' ↗')
  a.href=link
  a.target='_blank'
  a.rel='noreferrer'
  return a
}

export function bulletin(at:(p:Point)=>string|undefined, showOnMap:(event:Notice)=>void, onRouteClosed:()=>void){
  const words=translations()
  const map=mapNews(words,openRow)
  const button=get<HTMLButtonElement>('reports'), teaser=get('teaser')
  const panel=get<HTMLDialogElement>('bulletin')
  const connect=get<HTMLButtonElement>('connect'), refresh=get<HTMLButtonElement>('refresh')
  const list=get('story-list'), status=get('availability'), scope=get<HTMLSelectElement>('scope')
  const tiles=sourceIds.map(key=>{
    const button=el('button')
    button.dataset.feed=key
    button.onclick=()=>open(key)
    const name=el('strong',sources[key].label),when=el('time'),area=el('em'),headline=el('span')
    button.append(name,when,area,headline)
    get('digest').append(button)
    return {key,button,name,when,area,headline}
  })
  const boundary=new Path2D(city.outline)
  const card=get('event-card'), route=get<HTMLCanvasElement>('route')
  const feeds=watchFeeds(at,update)
  let current='', filter:Source|'all'='all'
  let selected:Notice|undefined, featuredRow:Notice|undefined, view:View|undefined, size:Size|undefined
  let limit=18,hovering='',onStreets=false
  function setOptions(){
    const code=scope.value
    scope.replaceChildren(new Option(t('All Berlin','Ganz Berlin','베를린 전체'),''))
    for(const [len,title] of [[2,t('Districts','Bezirke','구')],[4,t('Neighbourhoods','Ortsteile','동네')]] as const){
      const group=el('optgroup')
      group.label=title
      for(const a of areas.filter(a=>a.code.length===len))group.append(new Option(optionLabel(a),a.code))
      scope.append(group)
    }
    scope.value=code
    for(const tab of get('filters').querySelectorAll('button')){
      const key=tab.dataset.source as Source|'all'
      tab.textContent=key==='all'?t('All','Alle','전체'):sources[key].label
    }
  }
  scope.onchange=()=>{limit=18;render();list.scrollTop=0}
  for(const key of ['all',...sourceIds] as const) {
    const tab=el('button')
    tab.dataset.source=key
    tab.onclick=()=>{filter=key;limit=18; render(); list.scrollTop=0}
    get('filters').append(tab)
  }
  setOptions()
  onLanguage(()=>{setOptions();update()})
  function items(code:string) {
    const now=Date.now()
    return sourceIds.flatMap(key=>{
      const state=feeds.states[key]
      const readable=state.phase==='ready'||state.phase==='stale'
      return readable&&state.snapshot&&recent(key,state.snapshot,now)?state.snapshot.items.filter(x=>relevant(x,now,code)):[]
    }).sort((a,b)=>{
      if(!code||a.source==='dwd'||b.source==='dwd')return ordered(a,b,now)
      const wider=(n:Notice)=>n.citywide||n.agency?2:code.length===4&&n.source!=='road'?1:0
      return wider(a)-wider(b)||ordered(a,b,now)
    })
  }
  function statusLine(key:Source) {
    const {snapshot,phase}=feeds.states[key]
    const date=snapshot?stamp(snapshot.issued??snapshot.checked,true):''
    const age=date+(snapshot?.issued?t(' issued',' Stand',' 기준'):t(' checked',' abgerufen',' 조회'))
    return sources[key].label+' '+({
      off:t('off','aus','꺼짐'),local:t('local app only','nur lokal','로컬판 전용'),loading:t('loading','lädt','연결 중'),ready:age,
      error:t('unavailable','nicht verfügbar','조회 실패'),stale:t('refresh failed','Abruf fehlgeschlagen','갱신 실패')+' ('+age+')',
    }[phase])+(snapshot?.skipped?t(' / omitted ',' / ausgelassen ',' / 제외 ')+snapshot.skipped+t('','','건'):'')
  }
  function entry(row:Notice) {
    const news=el('article')
    news.dataset.source=row.source
    news.dataset.id=row.id
    const heading=el('div')
    const tag=el('strong',sources[row.source].label)
    const area=el('span',row.agency?row.scope+t(' / No area specified',' / Ohne Ortsangabe',' / 지역 미지정'):row.scope)
    if(row.topic)tag.append(' / '+row.topic)
    heading.append(tag,area)
    const title=el('h3')
    news.append(heading,title)
    words.show(title,row)
    if(feeds.states[row.source].phase==='stale')news.prepend(el('b',t('Refresh failed. Check the original.','Abruf fehlgeschlagen. Bitte Original prüfen.','갱신 실패, 원문 확인 필요')))
    const reported=row.source==='dwd'?t('Warning data','Warnstand','특보 자료 기준'):row.source==='road'?t('Updated','Geändert','자료 수정'):t('Published','Veröffentlicht','발표')
    if(row.from) {
      const prefix=row.source==='dwd'?warningStage(row,Date.now()):row.from>Date.now()?t('Upcoming','Geplant','예정'):t('In effect','Gültig','적용 기간')
      news.append(el('b',prefix+'  '+stamp(row.from)+' ~ '+(row.until?stamp(row.until):t('End unknown','Ende offen','종료 미정'))))
    }
    if(row.section)news.append(el('p',roadSection(row.section)))
    for(const field of ['detail','instruction'] as const)if(row[field]){
      const text=el('p')
      words.show(text,row,field)
      news.append(text)
    }
    if(language!=='de'){
      const german=[row.source==='road'?undefined:row.title,row.section,row.detail,row.instruction].filter(Boolean).join(' ')
      if(german){
        const details=el('details'),body=el('p',german)
        details.className='original'
        body.lang='de'
        details.append(el('summary',t('Original in German','Deutsches Original','독일어 원문 보기')),body)
        details.open=row.source==='dwd'
        news.append(details)
      }
    }
    const meta=el('time',reported+' '+stamp(row.reported))
    meta.dateTime=new Date(row.reported).toISOString()
    news.append(meta)
    const links=el('footer')
    links.append(original(row.link,row.publisher))
    if(row.area) {
      const locate=el('button',row.point?t('Show section','Abschnitt zeigen','구간 보기'):t('Show district','Bezirk zeigen','발표 지역 보기'))
      locate.onclick=()=>{
        selected=row
        panel.close()
        const local=scope.value&&row.localities?.find(code=>code.startsWith(scope.value))
        showOnMap(local?{...row,area:local}:row)
        draw()
      }
      links.append(locate)
    }
    news.append(links)
    return news
  }
  function render() {
    const link=get<HTMLAnchorElement>('events'),key=scope.value.slice(0,2)
    link.href='https://www.berlin.de/land/kalender/'+(calendar[key]?'?b='+calendar[key]:'')
    link.textContent=(key?t('District events','Bezirkstermine','구 행사 일정'):t('Berlin events','Berlin-Termine','베를린 행사'))+' ↗'
    link.title=link.ariaLabel=(key?districtName(key):'Berlin')+' / '+link.textContent
    const on=feeds.enabled()
    connect.textContent=on?t('Disconnect','Trennen','연결 끄기'):t('Connect feeds','Verbinden','소식 연결')
    connect.setAttribute('aria-pressed',String(on))
    refresh.hidden=!on
    refresh.disabled=sourceIds.some(k=>feeds.states[k].request)
    for(const tab of get('filters').querySelectorAll('button')){
      tab.setAttribute('aria-pressed',String(tab.dataset.source===filter))
    }
    const code=scope.value
    const here=byCode.get(code)
    get('brief-title').textContent=here?newsName(here.code):t('Berlin news','Berlin aktuell','베를린 소식')
    const keys=filter==='all'?sourceIds:[filter]
    const selection=items(code).filter(n=>filter==='all'||filter===n.source)
    const note=get('scope-note')
    get('checked').textContent=stamp(Date.now(),true)+t(' Berlin',' Berlin',' 베를린')
    const notes:string[]=[]
    if(code.length===4&&keys.includes('road'))notes.push(t('Traffic in this neighbourhood.','Verkehr im Ortsteil.','교통은 해당 동네 기준입니다.'))
    if(on&&localEdition()&&keys.some(k=>k==='city'||k==='police')) {
      notes.push(t('Police and city releases cover the last 72 h.','Polizei und Stadt, Meldungen der letzten 72 Stunden.','경찰과 시정 소식은 최근 72시간 내 발표입니다.'))
      if(keys.includes('police'))notes.push(t('Police reports show publication time and district. Counts do not indicate safety.','Polizei nach Bezirk und Veröffentlichung. Die Anzahl ist kein Sicherheitsmaß.','경찰은 구 단위로 발표 시각을 표시합니다. 건수는 안전도와 무관합니다.'))
    }
    if(on&&language!=='de')notes.push(t('Check the German original for official guidance.','','정확한 지침은 독일어 원문에서 확인하세요.'))
    note.textContent=notes.join(' ')
    status.replaceChildren()
    const active=document.activeElement
    const focusID=active?.closest('article')?.dataset.id
    const scrolling=list.scrollTop
    list.replaceChildren()
    if(on) {
      for(const key of keys){
        const {phase}=feeds.states[key]
        const badge=el('span',statusLine(key))
        badge.dataset.status=phase
        status.append(badge)
      }
      if(!localEdition()&&keys.some(k=>k==='city'||k==='police')){
        const msg=el('p',t('Use the local app for police and city news. ','Polizei und Stadtmeldungen sind in der lokalen App verfügbar. ','경찰과 시정 소식은 로컬 실행판에서 연결됩니다. '))
        msg.append(original(sources.police.home,t('Police','Polizei','경찰 발표')),'  ',original(sources.city.home,t('Press office','Presseamt','시 공보실')))
        list.append(msg)
      }
      let broader:HTMLButtonElement|undefined
      if(code&&keys.some(k=>k==='city'||k==='police')){
        const global=el('button',t('Include releases for multiple or unspecified areas','Auch übergreifende Meldungen und Meldungen ohne Ort anzeigen','여러 구 및 지역 미상 발표도 보기'))
        global.className='scope-all'
        global.onclick=()=>{scope.value='';filter='all';limit=18;render();scope.focus()}
        broader=global
      }
      if(!selection.length) {
        const ready=keys.filter(k=>feeds.states[k].phase==='ready'&&!feeds.states[k].snapshot?.skipped)
        const loading=keys.some(k=>feeds.states[k].phase==='loading')
        if(ready.length)list.append(el('p',t('No matching updates in the available sources.','Keine passenden Meldungen in den verfügbaren Quellen.','조회된 자료 중 이 조건에 맞는 소식이 없습니다.')))
        else if(loading)list.append(el('p',t('Checking official sources.','Offizielle Quellen werden abgerufen.','공식 자료를 확인하고 있습니다.')))
        else if(keys.some(k=>feeds.states[k].phase!=='local'))list.append(el('p',t('Updates are unavailable. Check the original sources.','Daten fehlen. Bitte prüfe die Originalquellen.','자료를 확인할 수 없습니다. 출처를 직접 확인해 주세요.')))
      }
      let wider=false
      for(const row of selection.slice(0,limit)){
        if(code&&!wider&&row.source!=='dwd'&&(row.citywide||row.agency)){
          const separator=el('h3',t('Berlin-wide and agency releases','Berlinweite Meldungen und Behörden','베를린 전역 및 시 기관 발표'))
          separator.className='scope-group'
          list.append(separator)
          wider=true
        }
        list.append(entry(row))
      }
      if(selection.length>limit){
        const more=el('button',t('Show more','Mehr anzeigen','다음 소식 더 보기'))
        more.className='more'
        more.onclick=()=>{const before=limit;limit+=18;render();list.querySelectorAll<HTMLAnchorElement>('article a')[before]?.focus()}
        list.append(more)
      }
      if(broader)list.append(broader)
    } else {
      note.textContent=''
      list.append(el('h3',t('What’s happening nearby?','Was gibt es vor Ort?','내 동네에 어떤 소식이 있을까요?')),
        el('p',t('See DWD alerts, traffic restrictions and public releases. The app does not request your location.','Wetterwarnungen, Verkehr und öffentliche Meldungen. Die App fragt deinen Standort nicht ab.','독일 기상청 특보와 도로 통제, 경찰과 시청의 최근 발표를 모아 봅니다. 지도를 움직이거나 지역을 선택해도 내 위치는 전송하지 않습니다.')),
        el('p',localEdition()?t('Connect to check public sources periodically.','Verbinde die Quellen für regelmäßige Aktualisierungen.','연결하면 공개 자료를 주기적으로 조회합니다.'):t('This file supports weather and traffic. Open the local app for city and police releases.','Diese Datei zeigt Wetter und Verkehr. Die lokale App bietet auch Polizei und Stadtmeldungen.','이 파일에서는 기상 특보와 교통을 조회합니다. 경찰과 시정 소식까지 보려면 로컬 실행판을 열어주세요.')))
      for(const key of sourceIds)list.append(original(sources[key].home,sources[key].name))
    }
    words.clean()
    list.scrollTop=scrolling
    if(focusID) {
      const target=[...list.querySelectorAll('article')].find(a=>a.dataset.id===focusID)
      const control=target?.querySelector(active instanceof HTMLButtonElement?'button':'a')
      if(control instanceof HTMLElement) control.focus({preventScroll:true})
      else scope.focus({preventScroll:true})
    }
  }
  function draw() {
    route.hidden=true
    card.hidden=!selected
    if(!selected||!view||!size) return
    const n=selected
    const title=card.querySelector('b')!, text=card.querySelector('span')!
    words.show(title,n)
    text.textContent=(feeds.states[n.source].phase==='stale'?t('Refresh failed / ','Abruf fehlgeschlagen / ','갱신 실패 / '):'')+
      n.scope+(n.source==='police'?t(' / District only',' / Nur Bezirk',' / 발표된 지역 범위만 표시'):' / '+n.publisher)
    if(!n.point) return
    route.hidden=false
    const ratio=Math.min(2,window.devicePixelRatio||1)
    route.width=Math.round(size.width*ratio)
    route.height=Math.round(size.height*ratio)
    const pen=route.getContext('2d')!
    pen.scale(ratio,ratio)
    pen.save()
    pen.translate(size.width/2-view.x*view.scale,size.height/2-view.y*view.scale)
    pen.scale(view.scale,view.scale)
    pen.clip(boundary,'evenodd')
    pen.setTransform(ratio,0,0,ratio,0,0)
    pen.lineCap=pen.lineJoin='round'
    for(const line of n.lines??[]) {
      pen.beginPath()
      for(const pt of line) {
        const {x,y}=project(view,size,pt.x,pt.y)
        pen.lineTo(x,y)
      }
      pen.strokeStyle='#fff9eb'
      pen.lineWidth=10
      pen.stroke()
      pen.strokeStyle='#bc402b'
      pen.lineWidth=5
      pen.stroke()
    }
    const {x,y}=project(view,size,n.point.x,n.point.y)
    pen.fillStyle='#ffcb39'
    pen.strokeStyle='#182a3d'
    pen.lineWidth=2.5
    pen.beginPath()
    pen.moveTo(x,y-20);pen.lineTo(x+17,y+10);pen.lineTo(x-17,y+10);pen.closePath()
    pen.fill();pen.stroke()
    pen.fillStyle='#182a3d'
    pen.fillRect(x-2,y-9,4,9)
    pen.fillRect(x-2,y+3,4,4)
    pen.restore()
  }
  function update() {
    const now=Date.now(),on=feeds.enabled(), localRows=items(current)
    const all=items('')
    words.retain(all)
    map.update(all.filter(row=>feeds.states[row.source].phase==='ready'),on)
    const counts=warningCounts(localRows,now)
    const warning=localRows.find(n=>n.source==='dwd')
    const featured=!current&&localRows.find(n=>n.area&&!n.citywide&&!n.agency&&feeds.states[n.source].phase==='ready')
    const latest=warning||(featured||localRows.find(n=>n.source==='city')||localRows.find(n=>n.source==='road'))
    const failed=sourceIds.some(k=>['stale','error'].includes(feeds.states[k].phase))
    const busy=sourceIds.some(k=>feeds.states[k].phase==='loading')
    button.dataset.state=warning?'warning':failed?'partial':on?'on':'off'
    const area=current?byCode.get(current):undefined
    get('edition').hidden=on
    const failedText=t('Refresh failed','Abruf fehlgeschlagen','갱신 실패')
    const alertTitle=feeds.states.dwd.phase==='stale'?t('Weather refresh failed','Wetterabruf fehlt','기상 특보 갱신 실패'):t('Alerts ','Warnungen ','특보 ')+counts
    const name=warning?alertTitle:area?newsName(current):t('Berlin news','Berlin aktuell','베를린 소식')
    for(const {key,button,name:sourceName,when,area:where,headline} of tiles){
      sourceName.textContent=sources[key].label
      button.hidden=!on
      const state=feeds.states[key]
      const rows=localRows.filter(row=>row.source===key)
      const entry=(current&&rows.find(row=>row.area&&!row.citywide))||rows[0]
      button.dataset.status=state.phase
      button.classList.toggle('alert',key==='dwd'&&!!entry)
      const empty=t('No recent releases','Keine neuen Meldungen','최신 목록에 해당 발표 없음')
      const normal={road:t('No restrictions now or in the next 24 h','Keine Sperrungen jetzt oder in den nächsten 24 h','현재 및 24시간 이내 통제 없음'),
        dwd:t('No warnings for Berlin','Keine Warnungen für Berlin','베를린 특보 없음'),city:empty,police:empty}
      const phase={ready:normal[key],loading:t('Checking','Prüfung läuft','확인 중'),stale:failedText,error:t('Source unavailable','Quelle fehlt','조회 실패'),
        off:t('Connect','Verbinden','소식 연결하기'),local:t('Available in the local app','In der lokalen App verfügbar','로컬 실행판에서 제공')}
      const covered=entry?.localities
      const code=covered?.find(id=>id.startsWith(current))??entry?.area
      const extra=covered&&covered.length>1?t(' +',' +',' 외 ')+(covered.length-1)+t('','','곳'):''
      button.dataset.local=String(!!code)
      const wide=t('Berlin-wide','Berlinweit','베를린 전역')
      const areaInfo=entry?.citywide?wide:entry?.agency?t('City agency','Landesbehörde','시 기관 / 지역 미지정'):
        code?areaTitle(byCode.get(code)!)+extra:entry?.scope??(key==='dwd'?wide:t('Selected area','Gewähltes Gebiet','선택한 지역'))
      const pending=!!entry?.from&&entry.from>now
      const partial=state.phase==='ready'&&!!state.snapshot?.skipped
      const message=entry?.title??(partial?t('Partial data','Unvollständig','일부 자료 미확인'):phase[state.phase])
      const snapshot=state.snapshot
      const age=snapshot?stamp(snapshot.issued??snapshot.checked,true)+(snapshot.issued?t(' issued',' Stand',' 기준'):t(' checked',' Abruf',' 조회')):''
      where.textContent=key==='dwd'&&entry?counts:areaInfo
      const deadline=key==='road'&&entry?(pending?stamp(entry.from!).slice(0,10)+t(' planned',' geplant',' 예정'):
        entry.until?t('until ','bis ','')+stamp(entry.until).slice(0,10)+t('','','까지'):t('End unknown','Ende offen','종료 미정')):''
      if(deadline)where.replaceChildren(el('i',areaInfo),' / '+deadline)
      const release=entry&&(key==='police'||key==='city')?stamp(entry.reported,true)+t(' published',' Meldung',' 발표'):''
      when.textContent=state.phase==='stale'?failedText:state.phase==='ready'?(release||age):''
      function describe(){
        button.title=[sources[key].label,where.textContent,entry?.topic,headline.dataset.translation,headline.textContent,when.textContent,
          release||state.phase==='stale'?age:''].filter(Boolean).join(' / ')
        button.setAttribute('aria-label',button.title)
      }
      if(entry)words.show(headline,entry,'title',describe)
      else words.plain(headline,message)
      describe()
    }

    button.querySelector('b')!.textContent=name
    button.setAttribute('aria-label',[name,warning?.title].filter(Boolean).join(' / '))
    if(latest&&on&&(!current||warning))words.show(teaser,latest)
    else words.plain(teaser,current?(on?t('View all','Alle anzeigen','모두 보기'):t('Sources','Quellen','출처와 연결 방법')):
      !on?t('Weather alerts and local news','Warnungen und Meldungen','기상 특보와 지역 소식 보기'):
      busy?t('Checking sources','Quellen werden geprüft','공식 자료 확인 중'):failed?t('Partial data','Unvollständig','일부 자료 미확인'):
      localRows.length?t('Police releases','Polizeimeldungen','경찰 발표 보기'):t('No matching updates','Keine passenden Meldungen','연결된 자료에 해당 소식 없음'))
    preview(featured?featured.area?.slice(0,2):'')
    if(selected){
      const wasRoad=!!selected.point
      selected=items('').find(n=>n.id===selected?.id)
      if(wasRoad&&!selected)onRouteClosed()
      draw()
    }
    if(panel.open)render()
  }
  function preview(featured=''){
    featuredRow=undefined
    button.classList.remove('has-preview')
    delete teaser.dataset.prefix
    if(!feeds.enabled()||button.dataset.state==='warning')return
    const code=onStreets?current:!current?(hovering||featured):''
    const latest=code&&map.brief(code)
    if(!latest)return
    const {row,scope,prefix,total,roads,releases}=latest
    const heading=scope+' / '+sources[row.source].label+(total>1?' +'+(total-1):'')
    button.classList.add('has-preview')
    const caption=button.querySelector('b')!
    caption.textContent=heading
    if(prefix)teaser.dataset.prefix=prefix
    if(onStreets&&matchMedia('(min-width:761px) and (min-height:541px)').matches){
      const summary=[
        roads?sources.road.label+' '+roads+t('','','건'):'',
        releases?districtName(code)+t(' releases ',' Meldungen ',' 발표 ')+releases+t('','','건'):'',
      ].filter(Boolean).join(' / ')
      const label=newsName(code)
      button.querySelector('b')!.textContent=label
      words.plain(teaser,summary)
      button.setAttribute('aria-label',label+' / '+summary)
      return
    }
    featuredRow=row
    const release=row.source==='police'||row.source==='city'
    const when=stamp(row.reported,true)+(release?t(' published',' Meldung',' 발표'):t(' updated',' Stand',' 수정'))
    const time=el('time',when)
    time.dateTime=new Date(row.reported).toISOString()
    caption.replaceChildren(el('span',heading),time)
    words.show(teaser,row,'title',()=>{
      button.setAttribute('aria-label',[heading,when,prefix,teaser.dataset.translation,teaser.textContent].filter(Boolean).join(' / '))
    })
  }
  matchMedia('(min-width:761px) and (min-height:541px)').addEventListener('change',()=>{if(onStreets)update()})
  function open(which:Source|'all'='all') {
    scope.value=current
    filter=which
    limit=18
    panel.showModal()
    render()
    list.scrollTop=0
  }
  button.onclick=()=>featuredRow?openRow(featuredRow,true):open()
  get('edition').onclick=()=>open()
  panel.querySelector<HTMLButtonElement>('.dismiss')!.onclick=()=>panel.close()
  connect.onclick=()=>{feeds.set(!feeds.enabled()); list.scrollTop=0}
  refresh.onclick=()=>feeds.refresh()
  get('event-dismiss').onclick=()=>{selected=undefined; draw();onRouteClosed();button.focus()}
  function openRow(row:Notice,fromSummary=false){
    // Put the displayed headline in view. Keep the whole neighbourhood's
    // feed available when a mobile preview comes from its parent district.
    const local=current&&row.localities?.some(code=>code.startsWith(current))
    const target=fromSummary||local?current:row.area??''
    scope.value=target
    filter=fromSummary?'all':row.source
    const index=items(target).filter(n=>filter==='all'||n.source===filter).findIndex(n=>n.id===row.id)
    if(index<0){update();if(fromSummary)open();return}
    limit=Math.max(18,index+1)
    panel.showModal()
    render()
    const article=list.querySelectorAll('article')[index]
    if(!article||article.dataset.id!==row.id){list.scrollTop=0;return}
    article.tabIndex=-1
    article.focus({preventScroll:true})
    article.scrollIntoView({block:'start'})
  }
  get('event-open').onclick=()=>{if(selected)openRow(selected)}
  update()
  return {
    count(code:string){
      const n=map.count(code)
      return n?' / '+n+t(' updates',' Meldungen','건'):''
    },
    emphasis(code:string){
      if(current||onStreets||hovering===code)return
      hovering=code
      if(code&&map.brief(code))preview()
      else update()
    },
    projection(v:View,s:Size,code:string,streetMode:boolean) {
      view=v;size=s
      if(current!==code||onStreets!==streetMode){current=code;onStreets=streetMode;hovering='';update()}
      map.project(v,s,code,streetMode,!!selected)
      if(selected)draw()
    },
    clear(){selected=undefined;draw()},
    enable(){feeds.set(true)},
  }
}
