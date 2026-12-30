import type { Notice } from './reports'

// A press office announcement is scoped to the publisher, never down to a
// neighbourhood. A road may have several affected areas, but one identity.
export function groupUpdates(rows:Notice[]){
  const groups=new Map<string,Notice[]>()
  const seen=new Set<string>()
  for(const row of rows){
    if(row.citywide||row.agency||row.source==='dwd'||seen.has(row.id))continue
    seen.add(row.id)
    const keys=new Set<string>()
    if(row.source==='road'){
      for(const code of row.localities??(row.area?[row.area]:[])){
        keys.add(code)
        keys.add(code.slice(0,2))
      }
    }else if(row.area)keys.add(row.area.slice(0,2))
    for(const code of keys){
      if(!groups.has(code))groups.set(code,[])
      groups.get(code)!.push(row)
    }
  }
  return groups
}

export function previewRows(groups:Map<string,Notice[]>,code:string,now:number) {
  const local=groups.get(code)??[]
  const district=code.slice(0,2)
  const releases=(groups.get(district)??[]).filter(n=>n.source!=='road')
  const roads=local.filter(n=>n.source==='road')
  const current=roads.filter(n=>!n.from||n.from<=now)
  const primary=current[0]??roads[0]
  return {local,roads,primary,releases,district}
}
