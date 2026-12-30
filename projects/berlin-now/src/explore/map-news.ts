import city from './berlin.json' with {type:'json'}
import { arrangeCounts, roadLabels } from './map-labels'
import { language, t } from './locale'
import { byCode, districtName, localName } from './areas'
import { groupUpdates, previewRows } from './distribution'
import { sources, stamp, type Notice } from './reports'
import type { translations } from './translate'
import type { Size, View } from './camera'

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const countText=(n:number)=>t(n+' update'+(n===1?'':'s'),n+' Meldung'+(n===1?'':'en'),'소식 '+n+'건')
const section=(future:boolean)=>future?t('Planned','Geplant','예정'):t('In effect','Aktuell','진행 중')

export function mapNews(words:ReturnType<typeof translations>,open:(notice:Notice)=>void){
  const layer=get<HTMLCanvasElement>('road-updates'),g=layer.getContext('2d')!
  const stories=get('area-stories')
  const boundary=new Path2D(city.outline)
  const labels=roadLabels(get('road-labels'),open,row=>{focus=row;paint()})
  const heading=document.querySelector<HTMLElement>('#places h2')!
  const pins=Array.from(document.querySelectorAll<HTMLButtonElement>('.pin')).map(pin=>{
    const code=pin.dataset.area!
    const card=document.querySelector<HTMLButtonElement>('#cards [data-area="'+code+'"]')!
    const tally=document.createElement('i')
    tally.className='tally'
    tally.hidden=true
    tally.setAttribute('aria-hidden','true')
    return {pin,code,card,tally}
  })
  let groups=groupUpdates([])
  let displayed='',streets=false,enabled=false,single=false
  let view:View|undefined,size:Size|undefined
  let focus:Notice|undefined
  let roads:Notice[]=[]
  const paths=new Map<Notice,Path2D>()
  let scheduled=0
  function layout(){
    if(scheduled)return
    scheduled=requestAnimationFrame(()=>{
      scheduled=0
      if(!size||!enabled)return
      if(streets)paint()
      else if(groups.size)arrangeCounts(pins,size)
    })
  }
  function update(rows:Notice[],on:boolean){
    enabled=on
    groups=groupUpdates(rows)
    heading.textContent=groups.size?t('Updates by district','Meldungen je Bezirk','구별 소식 수'):
      t('Berlin’s 12 districts','Berlins 12 Bezirke','베를린 12개 구')
    heading.classList.toggle('has-counts',!!groups.size)
    const press=rows.some(n=>n.source==='police'||n.source==='city')
    const tip=document.querySelector<HTMLElement>('#tip span')!
    tip.textContent=!groups.size?t('Choose a district to see local news','Bezirk für Meldungen wählen','지도에서 구를 눌러 전체 소식 보기'):
      press?t('Traffic plus releases from the last 72 h','Verkehr und Meldungen der letzten 72 Std.','도로 통제와 최근 72시간 내 기관 발표'):
      t('Traffic restrictions by district','Verkehrseinschränkungen je Bezirk','구별 도로 통제 수')
    const help=t('Number of updates. This says nothing about local safety.','Die Anzahl der Meldungen ist kein Sicherheitsmaß.','소식 건수는 지역 안전도와 무관합니다.')
    heading.title=groups.size?tip.textContent+' / '+help:''
    tip.title=heading.title
    paths.clear()
    roads=rows.filter(n=>n.source==='road'&&n.lines?.length)
    for(const row of roads){
      const shape=new Path2D()
      for(const line of row.lines!){
        if(!line.length)continue
        shape.moveTo(line[0].x,line[0].y)
        for(const pt of line.slice(1))shape.lineTo(pt.x,pt.y)
      }
      paths.set(row,shape)
    }
    for(const {pin,code,card,tally} of pins){
      const name=pin.querySelector('span')!
      if(tally.parentElement!==name)name.append(tally)
      const n=groups.get(code)?.length??0
      tally.hidden=!n
      tally.textContent=n?String(n):''
      const photo=card.querySelector<HTMLElement>('.photo')!
      if(n)photo.dataset.updates=String(n)
      else delete photo.dataset.updates
      for(const el of [pin,card]){
        if(n)el.dataset.updates=String(n)
        else delete el.dataset.updates
        const title=language==='ko'?localName(code)+' 구 전체':districtName(code)
        el.setAttribute('aria-label',title+(n?' / '+countText(n):''))
      }
    }
    summaries()
    if(enabled)layout()
    else paint()
  }
  function paint(){
    if(!view||!size||!enabled||!streets||single||!roads.length){
      layer.hidden=true
      labels.clear()
      return
    }
    layer.hidden=false
    const ratio=Math.min(1.7,window.devicePixelRatio||1)
    const w=Math.round(size.width*ratio),h=Math.round(size.height*ratio)
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
    else g.clearRect(0,0,w,h)
    const {x,y,scale}=view
    const now=Date.now()
    const rows=displayed?(groups.get(displayed)??[]).filter(n=>paths.has(n)):roads
    g.save()
    g.setTransform(ratio*scale,0,0,ratio*scale,(size.width/2-x*scale)*ratio,(size.height/2-y*scale)*ratio)
    g.clip(boundary,'evenodd')
    g.lineJoin='round'
    g.lineCap='round'
    // Keep official geometries at their published extent. No generated
    // endpoints, police points or extension of short closures for visibility.
    for(const row of rows){
      const shape=paths.get(row)!
      const upcoming=!!row.from&&row.from>now
      const emphasis=focus===row
      g.globalAlpha=focus&&!emphasis?.32:.96
      g.lineWidth=(emphasis?10:6)/scale
      g.strokeStyle='#fff9e9'
      g.setLineDash([])
      g.stroke(shape)
      g.strokeStyle=upcoming?'#504682':'#b03724'
      g.lineWidth=(emphasis?6:3.5)/scale
      if(upcoming)g.setLineDash([6/scale,5/scale])
      g.stroke(shape)
    }
    g.restore()
    g.save()
    g.scale(ratio,ratio)
    labels.draw(view,size,displayed,rows,now,focus,g)
    g.restore()
  }

  function summaries(){
    const code=displayed
    focus=undefined
    stories.hidden=!streets||!enabled||single||!code
    stories.replaceChildren()
    if(stories.hidden)return
    const {primary,roads,releases,district}=previewRows(groups,code,Date.now())
    function item(row:Notice,n:number,label:string){
      const button=document.createElement('button')
      button.type='button'
      button.dataset.item=row.id
      button.dataset.source=row.source
      button.dataset.scope=row.source==='road'?code:district
      const note=document.createElement('span'),more=document.createElement('em')
      const headline=document.createElement('b'),publisher=document.createElement('span')
      publisher.textContent=label
      more.textContent=n>1?'+'+(n-1):'↗'
      note.append(publisher,more)
      if(row.source==='road'){
        const future=!!row.from&&row.from>Date.now()
        button.dataset.planned=String(future)
        publisher.textContent=localName(code)+' / '+section(future)
        button.onfocus=button.onpointerenter=()=>{focus=row;paint()}
        button.onblur=button.onpointerleave=()=>{focus=undefined;paint()}
      }
      words.show(headline,row)
      button.append(note,headline)
      const byline=document.createElement('time')
      byline.dateTime=new Date(row.reported).toISOString()
      const date=stamp(row.reported,true)
      byline.textContent=sources[row.source].label+' / '+date+(row.source==='road'?t(' updated',' geändert',' 수정'):t(' published',' veröffentlicht',' 발표'))
      button.append(byline)
      button.onclick=()=>open(row)
      stories.append(button)
    }
    if(primary)item(primary,roads.length,localName(code))
    if(releases.length)item(releases[0],releases.length,districtName(district))
    if(!stories.childElementCount)stories.hidden=true
    if(roads.some(row=>paths.has(row))){
      const legend=document.createElement('div')
      for(const future of [false,true]){
        if(!roads.some(n=>paths.has(n)&&!!(n.from&&n.from>Date.now())===future))continue
        const name=document.createElement('span')
        name.dataset.planned=String(future)
        name.textContent=section(future)
        legend.append(name)
      }
      stories.append(legend)
    }
  }

  return {
    update,
    count:(code:string)=>groups.get(code)?.length??0,
    brief(code:string){
      if(!code||!byCode.has(code))return
      const {primary,releases,local,district}=previewRows(groups,code,Date.now())
      // Road names are already attached to the lines. Give the parent
      // district's release its own scope in the mobile summary.
      const row=releases[0]??primary
      if(!row)return
      const prefix=row.source==='road'&&row.from&&row.from>Date.now()?section(true)+' / ':''
      const scope=row.source==='road'?localName(code):districtName(district)
      return {row,scope,prefix,total:row.source==='road'?local.length:releases.length,roads:local.filter(r=>r.source==='road').length,releases:releases.length}
    },
    project(v:View,s:Size,code:string,onStreets:boolean,showOne:boolean){
      view=v;size=s
      const changed=displayed!==code||streets!==onStreets||showOne!==single
      displayed=code
      streets=onStreets
      single=showOne
      if(changed)summaries()
      if(!enabled||single||!streets){
        if(!layer.hidden){layer.hidden=true;labels.clear()}
        if(enabled&&!streets&&!code)layout()
      }else layout()
    },
  }
}
