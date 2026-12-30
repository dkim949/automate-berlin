export const languages={en:'English',de:'Deutsch',ko:'한국어'} as const
export type Language=keyof typeof languages
const key='berlin-now:language'
const listeners=new Set<()=>void>()
export let language:Language='en'
export const t=(en:string,de:string,ko:string)=>language==='en'?en:language==='de'?de:ko
export const onLanguage=(fn:()=>void)=>{listeners.add(fn)}

export function setLanguage(value:string,remember=true) {
  if(value!=='en'&&value!=='de'&&value!=='ko')return
  language=value
  if(typeof document!=='undefined') document.documentElement.lang=value
  if(remember)try{localStorage.setItem(key,value)}catch{/* A private tab can still switch languages. */}
  for(const fn of listeners)fn()
}

if(typeof window!=='undefined'){
  let saved:string|null=null
  try{saved=localStorage.getItem(key)}catch{/* Use the default. */}
  setLanguage(saved&&Object.hasOwn(languages,saved)?saved:'en',false)
}
