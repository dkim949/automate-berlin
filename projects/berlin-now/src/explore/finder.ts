import { toiletSearch,type Facility } from './toilets'
import type { Point } from './camera'
import { metersPerUnit } from './cartography'
import { language, t } from './locale'
import { searchStreets, streetKey, type Street } from './streets'
import type { Place } from './destinations'
import { regionFor, korean, byCode, kind, matches, normalized, searchAreas, districtName, type Area } from './areas.ts'

export function finder(places:Place[], chooseArea:(area:Area)=>void,choosePlace:(p:Place)=>void,chooseStreet:(road:Street)=>void,
  listings:Facility[],center:()=>Point,chooseWC:(p:Facility)=>void){
  const button=document.querySelector<HTMLButtonElement>('#lookup')!
  const dialog=document.querySelector<HTMLDialogElement>('#finder')!
  const input=dialog.querySelector<HTMLInputElement>('#query')!
  const results=dialog.querySelector<HTMLDivElement>('#results')!
  const normal=document.getElementById('place-search')!
  const toilets=document.getElementById('wc-search')!
  const wc=toiletSearch(listings,metersPerUnit,center,p=>{dialog.close();chooseWC(p)})
  let placeholder=input.placeholder,searchLabel=input.getAttribute('aria-label')!
  function switchTo(active:boolean){
    if(wc.filters.hidden){
      placeholder=input.placeholder
      searchLabel=input.getAttribute('aria-label')!
    }
    normal.ariaPressed=String(!active)
    toilets.ariaPressed=String(active)
    wc.filters.hidden=!active
    results.classList.toggle('wc-list',active)
    input.value=''
    const code=document.getElementById('atlas')!.dataset.area??''
    if(active)wc.start(code)
    input.placeholder=active?t('Street, area or facility','Straße, Gebiet oder WC','도로명, 동네 또는 시설명'):placeholder
    input.setAttribute('aria-label',active?toilets.textContent!:searchLabel)
    show()
  }
  normal.onclick=()=>switchTo(false)
  toilets.onclick=()=>switchTo(true)
  wc.area.onchange=()=>show()
  for(const filter of wc.buttons)filter.onclick=()=>{
    filter.ariaPressed=String(filter.ariaPressed!=='true')
    show()
  }
  function show() {
    if(!wc.filters.hidden)return wc.show(input.value)
    const query=normalized(input.value)
    const groups=searchAreas(input.value)
    const sites=query?places.filter(p=>
      !groups.includes(regionFor(p.id))&&(matches(p.name,query)||matches(p.caption,query))):[]
    results.replaceChildren()
    const heading=(name:string)=>{
      const h=document.createElement('h3')
      h.textContent=name
      results.append(h)
    }
    function row(name:string,summary:string,select:()=>void,code:string) {
      const entry=document.createElement('button')
      entry.dataset.code=code
      const label=document.createElement('b'), note=document.createElement('span')
      label.textContent=name
      label.lang='de'
      note.textContent=summary
      entry.append(label,note)
      entry.onclick=()=>{dialog.close();select()}
      results.append(entry)
    }
    const order=groups[0]?.code.length===4?[4,2,0]:[2,4,0]
    for(const len of order){
      if(!len) {
        if(sites.length)heading(t('Districts by scene','Bezirke nach Motiv','대표 풍경으로 구 찾기')+' / '+sites.length)
        for(const site of sites) {
          const area=regionFor(site.id)
          row(area.name,language==='ko'?korean(area.code)+' 구 전체 / '+site.caption:site.name,()=>choosePlace(site),site.id)
        }
      } else {
        const list=groups.filter(a=>a.code.length===len)
        if(list.length) heading((len===2?t('Districts','Bezirke','구'):t('Neighbourhoods','Ortsteile','동네'))+' / '+list.length)
        for(const a of list) {
          const label=(language==='ko'?korean(a.code)+' ':'')+kind(a)+(len===4?' / '+districtName(a.code):'')
          row(a.name,label,()=>chooseArea(a),a.code)
        }
      }
    }
    const streets=searchStreets(query)
    if(streets.length){
      heading(t('Streets','Straßen','도로')+' / '+streets.length+(streets.length>40?t(' (first 40)',' (erste 40)','곳 중 상위 40곳'):t('','','곳')))
      for(const road of streets.slice(0,40)){
        const area=byCode.get(road.code)!
        row(road.name,area.name+' / '+districtName(road.code),()=>chooseStreet(road),streetKey(road))
      }
    }
    if(!results.children.length) heading(t('No matches. Try another name.','Keine Treffer. Versuche einen anderen Namen.','일치하는 장소가 없어요. 다른 이름으로 찾아보세요.'))
    results.scrollTop=0
  }
  input.addEventListener('input',show)
  function launch(active:boolean){
    switchTo(active)
    dialog.showModal()
    if(active)wc.area.focus()
    else input.focus()
  }
  button.onclick=()=>launch(false)
  document.getElementById('wc-shortcut')!.onclick=()=>launch(true)
  dialog.querySelector<HTMLButtonElement>('.dismiss')!.onclick=()=>dialog.close()
  dialog.addEventListener('keydown',e=>{
    if(e.isComposing||e.keyCode===229) return
    if(e.target!==input&&!results.contains(e.target as Node))return
    const entries=[...results.querySelectorAll('button')]
    if(e.key==='Enter'&&e.target===input){
      e.preventDefault()
      entries[0]?.click()
    }else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      const next=entries.indexOf(document.activeElement as HTMLButtonElement)+(e.key==='ArrowDown'?1:-1)
      if(next<0)input.focus()
      else entries[next]?.focus()
    }
  })
}
