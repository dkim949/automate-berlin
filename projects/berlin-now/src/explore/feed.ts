import type { Point } from './camera'
import { sources, sourceIds, minute, warnings, releases, traffic, type Source, type Snapshot } from './reports.ts'

export type Phase='off'|'local'|'loading'|'ready'|'error'|'stale'
export type FeedState={phase:Phase, snapshot?:Snapshot}
type RecordState=FeedState & {next:number, request?:AbortController}
export const localEdition=()=>location.protocol==='http:'&&location.hostname==='127.0.0.1'&&location.pathname==='/'

export function recent(key:Source,s:Snapshot,now:number) {
  return now>=s.checked-minute&&now-s.checked<15*minute&&
    !(key==='dwd'&&s.issued&&now-s.issued>=20*minute)&&
    !(key==='road'&&s.issued&&now-s.issued>=24*60*minute)
}

export function watchFeeds(areaAt:(p:Point)=>string|undefined, update:()=>void) {
  const states=Object.fromEntries(sourceIds.map(k=>[k,{phase:'off',next:0}])) as Record<Source,RecordState>
  let enabled=false, lastMinute=-1
  const allowed=(key:Source)=>key==='dwd'||key==='road'||localEdition()
  const changed=()=>{lastMinute=Math.floor(Date.now()/minute);update()}
  async function load(key:Source) {
    const state=states[key]
    const abort=state.request=new AbortController()
    const timeout=window.setTimeout(()=>abort.abort(),14000)
    if(!state.snapshot) state.phase='loading'
    try {
      const result=await fetch(localEdition()?'/api/'+key:sources[key].url,{signal:abort.signal,cache:'no-store',credentials:'omit',
        referrerPolicy:'no-referrer',redirect:'error'})
      if(!result.ok) throw Error('Feed unavailable')
      const data=await result.text()
      const now=Date.now()
      if(state.request!==abort) return
      const snapshot=key==='dwd'?warnings(data,now):key==='road'?
        traffic(JSON.parse(data),result.headers.get('last-modified'),now,areaAt):releases(key,JSON.parse(data),now)
      const last=state.snapshot
      if(last&&(snapshot.issued??snapshot.checked)<(last.issued??last.checked)&&last.checked<=now) {
        throw Error('Regressive feed')
      }
      state.snapshot=snapshot
      state.phase='ready'
      state.next=now+sources[key].interval*minute
    } catch {
      if(state.request!==abort) return
      state.phase=state.snapshot?'stale':'error'
      state.next=Date.now()+2*minute
    } finally {
      clearTimeout(timeout)
      if(state.request===abort) {
        state.request=undefined
        changed()
      }
    }
  }
  function stop(state:RecordState) {
    state.request?.abort()
    state.request=undefined
  }
  function sync(force=false) {
    if(!enabled) return
    const now=Date.now()
    let dirty=lastMinute!==Math.floor(now/minute)
    for(const key of sourceIds) {
      const state=states[key], s=state.snapshot
      if(!allowed(key)) continue
      if(document.hidden){stop(state); continue}
      if(s&&!recent(key,s,now)) {
        if(state.phase==='ready') state.next=0
        if(state.phase!=='error')dirty=true
        state.phase='error'
        state.snapshot=undefined
      }
      if(!state.request&&(force||now>=state.next||state.next>now+11*minute)){
        void load(key)
        dirty=true
      }
    }
    if(!document.hidden&&dirty) changed()
  }
  function set(on:boolean) {
    enabled=on
    for(const key of sourceIds) {
      stop(states[key])
      states[key]={phase:!on?'off':allowed(key)?'loading':'local',next:0}
    }
    if(enabled) sync()
    changed()
  }
  window.setInterval(()=>sync(),10000)
  for(const event of ['focus','pageshow']) window.addEventListener(event,()=>sync())
  document.addEventListener('visibilitychange',()=>sync())
  window.addEventListener('offline',()=>{
    if(!enabled) return
    for(const key of sourceIds) if(allowed(key)){
      stop(states[key])
      states[key].phase=states[key].snapshot?'stale':'error'
      states[key].next=Date.now()+2*minute
    }
    changed()
  })
  window.addEventListener('online',()=>{if(enabled)sync(true)})
  return {states,set,refresh:()=>sync(true),enabled:()=>enabled}
}
