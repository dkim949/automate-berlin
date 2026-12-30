import type { Notice } from './reports'
import { language, onLanguage, t, type Language } from './locale'
import { localEdition } from './feed'
import { hazardTitle } from './wording'
import { roadWorks } from './traffic'

type Field='title'|'detail'|'instruction'
type Work={lang:Language, key:string, source:string, id:string, put:(text?:string|null)=>void}
type Device={translate(value:string):Promise<string>,destroy():void}
type DeviceAPI={
  availability(options:{sourceLanguage:string,targetLanguage:string}):Promise<string>,
  create(options:{sourceLanguage:string,targetLanguage:string}):Promise<Device>
}
const pending=t.bind(null,'Translating','Wird übersetzt','번역 중')
const original=t.bind(null,'German original','Deutsches Original','독일어 원문')
const machine=t.bind(null,'Machine translation','Maschinell übersetzt','기계 번역')

export function translations(){
  const cache=new Map<string,string|null>()
  const targets=new Map<HTMLElement,Work>()
  const queue=new Set<HTMLElement>()
  const waiting=new Set<string>()
  const jobs=new Set<AbortController>()
  const retries=new Map<string,{attempt:number,timer:number}>()
  const note=document.getElementById('translation-note')!
  function explain(unavailable=false){
    note.hidden=language==='de'
    const intro=t('Translations may contain errors. Check the original for safety advice. ','',
      '자동 번역에는 오류가 있을 수 있습니다. 안전 지침은 독일어 원문에서 확인하세요. ')
    const edition=localEdition()?
      (unavailable?t('Local translation is unavailable. Run Install-Translations.command and reopen the map.','',
        '로컬 번역을 사용할 수 없습니다. Install-Translations.command를 실행하고 지도를 다시 열어 주세요.'):
      t('Translations run on this device. The German text is kept when a translation cannot be verified.','',
        '이 기기에서 번역합니다. 번역을 검증할 수 없으면 독일어 원문을 유지합니다.')):
      t('This file uses language packs already installed in your browser. Open the local app for more translations.','',
        '이 파일에서는 브라우저에 이미 설치된 언어 팩을 사용합니다. 로컬 실행판에서 더 많은 내용을 번역할 수 있습니다.')
    note.textContent=intro+edition
  }
  explain()
  let device:Device|undefined
  let timer=0,epoch=0
  let active=new Set<string>()
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const el=entry.target as HTMLElement
      if(entry.isIntersecting&&targets.has(el))queue.add(el)
      else queue.delete(el)
    }
    schedule()
  },{rootMargin:'70px'})

  function release(node:HTMLElement){
    observer.unobserve(node)
    targets.delete(node)
    queue.delete(node)
  }
  function clean(){
    for(const node of targets.keys())if(!node.isConnected)release(node)
  }
  function reset(){
    epoch++
    window.clearTimeout(timer)
    timer=0
    observer.disconnect()
    targets.clear()
    queue.clear()
    waiting.clear()
    for(const retry of retries.values())clearTimeout(retry.timer)
    retries.clear()
    for(const job of jobs)job.abort()
    jobs.clear()
    device?.destroy()
    device=undefined
  }
  onLanguage(()=>{reset();explain()})
  function key(lang:Language,id:string,source:string){
    return lang+'|'+(id||source)
  }
  function retain(rows:Notice[]){
    const next=new Set<string>()
    for(const row of rows)for(const field of ['title','detail','instruction'] as const){
      const source=row[field]
      if(!source)continue
      for(const lang of ['en','ko'] as const)next.add(key(lang,row[`${field}Key`]??'',source))
    }
    active=next
    for(const k of cache.keys())if(!active.has(k))cache.delete(k)
    for(const [k,retry] of retries)if(!active.has(k)){
      clearTimeout(retry.timer)
      retries.delete(k)
      waiting.delete(k)
    }
    for(const [el,w] of targets)if(!active.has(w.key))release(el)
    if(!rows.length)reset()
    clean()
  }

  function schedule(){
    if(!timer&&!document.hidden&&queue.size&&jobs.size===0)timer=window.setTimeout(run,36)
  }
  document.addEventListener('visibilitychange',schedule)
  // The standalone file only uses language packs already installed by the user.
  // Never trigger an implicit model download or submit free text to the network.
  async function installed(work:Work[],generation:number){
    const api=(window as Window&{Translator?:DeviceAPI}).Translator
    if(!api)return {}
    const options={sourceLanguage:'de',targetLanguage:work[0].lang}
    if(!device){
      if(await api.availability(options)!=='available'||generation!==epoch)return {}
      const pack=await api.create(options)
      if(generation!==epoch){pack.destroy();return {}}
      device=pack
    }
    const result:Record<string,string>={}
    for(const w of work){
      if(generation!==epoch||!device)break
      result[w.key]=await device.translate(w.source)
    }
    return result
  }
  // A busy local worker can reject a concurrent tab. Recheck visibility
  // after backing off so that scrolling away cannot start more work.
  function retryLater(key:string){
    const attempt=(retries.get(key)?.attempt??0)+1
    if(attempt>2)return false
    waiting.add(key)
    const timer=window.setTimeout(()=>{
      waiting.delete(key)
      for(const [node,next] of targets)if(next.key===key){
        if(!node.isConnected){release(node);continue}
        observer.unobserve(node)
        observer.observe(node)
      }
    },500*3**(attempt-1))
    retries.set(key,{attempt,timer})
    return true
  }
  async function run(){
    timer=0
    clean()
    if(document.hidden)return
    const work:Work[]=[]
    for(const node of queue){
      queue.delete(node)
      const w=targets.get(node)
      if(!w||waiting.has(w.key)||w.lang!==language)continue
      waiting.add(w.key)
      work.push(w)
      if(work.length===4)break
    }
    if(!work.length)return
    const generation=epoch
    const abort=new AbortController()
    jobs.add(abort)
    const timeout=window.setTimeout(()=>abort.abort(),35000)
    const local=localEdition()
    let results:Record<string,unknown>={}
    let failed=false,retryable=local
    try {
      if(local){
        const response=await fetch('/api/translate',{
          method:'POST',headers:{'Content-Type':'application/json'},
          signal:abort.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'origin',
          body:JSON.stringify({language:work[0].lang,ids:work.map(w=>w.id)}),
        })
        retryable=response.status===429||response.status>=500
        if(!response.ok)throw Error('Local translation unavailable')
        const data=await response.json()
        results=data.translations??{}
        if(generation===epoch)explain(!!data.unavailable)
      }else results=await installed(work,generation)
    } catch {failed=true}
    finally {clearTimeout(timeout);jobs.delete(abort)}
    if(generation!==epoch)return
    for(const w of work){
      waiting.delete(w.key)
      if(!active.has(w.key)||w.lang!==language)continue
      if(failed&&retryable&&retryLater(w.key))continue
      retries.delete(w.key)
      const value=results[local?w.id:w.key]
      const digits=(text:string)=>text.match(/[+−-]?\d+(?:[.,:]\d+)*/g)?.sort().join('/')??''
      const text=typeof value==='string'&&value.length<=1100&&value.trim()&&(local||digits(value)===digits(w.source))?value:null
      if(!failed&&(!local||Object.hasOwn(results,w.id)))cache.set(w.key,text)
      for(const [node,next] of targets){
        if(w.key!==next.key||next.lang!==language)continue
        release(node)
        if(node.isConnected)next.put(text)
      }
    }
    schedule()
  }

  function show(node:HTMLElement,row:Notice,field:Field='title',done?:()=>void){
    const source=row[field]??''
    const id=row[`${field}Key`]??''
    const literal=field==='title'?hazardTitle(row):field==='detail'&&row.source==='road'?roadWorks(source):undefined
    const isLocal=field==='title'&&row.source==='road'
    const k=key(language,id,source)
    if(targets.get(node)?.key===k)return
    release(node)
    delete node.dataset.translation
    delete node.dataset.short
    if(language==='de'||literal||isLocal||!source){
      node.textContent=literal||source
      node.lang=language
      done?.()
      return
    }
    function put(value?:string|null){
      node.textContent=value||source
      node.lang=value?language:'de'
      node.dataset.translation=value?machine():value===undefined?pending():original()
      node.dataset.short=value?t('Auto','Auto','자동 번역'):value===undefined?t('Translating','Übersetze','번역 중'):'DE'
      done?.()
    }
    // Never ask a model to infer access restrictions or change a schedule.
    if(row.source==='road'){
      put(null)
      node.dataset.translation=t('Restriction in German','Deutsches Original','통제 조건은 독일어 원문')
      return
    }
    if(cache.has(k)){put(cache.get(k));return}
    if(localEdition()&&!/^[a-f0-9]{64}$/.test(id)){put(null);return}
    put()
    targets.set(node,{key:k,lang:language,source,id,put})
    observer.observe(node)
  }
  function plain(node:HTMLElement,text:string){
    release(node)
    delete node.dataset.translation
    delete node.dataset.short
    node.lang=language
    node.textContent=text
  }
  return {show,retain,clean,plain}
}
