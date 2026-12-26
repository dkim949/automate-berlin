'use strict';
// Shared only by the review index and the three pilots. No persistence or network.
const PilotView = (() => {
  const isProject = document.documentElement.hasAttribute('data-project');
  const fallback = isProject ? 'de' : 'ko';
  const current = new URL(location.href).searchParams.get('lang');
  let lang = ['de','ko'].includes(current) ? current : fallback;
  const $ = id => document.getElementById(id);
  function t(de, ko) { return lang === 'de' ? de : ko; }
  function text(id, value) { $(id).textContent = value; }
  function el(tag, value) { const n=document.createElement(tag); if (value !== undefined) n.textContent=value; return n; }
  function link(label, url) { const a=el('a',label); a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; return a; }
  function fmt(value) {
    if (!value) return ''; const monthOnly=value.length===7;
    const date=new Date((monthOnly ? value+'-01' : value)+'T12:00:00Z');
    return new Intl.DateTimeFormat(lang === 'ko' ? 'ko-KR' : 'de-DE', {year:'numeric', month:'long', ...(monthOnly?{}:{day:'numeric'}),timeZone:'UTC'}).format(date);
  }
  function draw(render) {
    document.documentElement.lang=lang;
    for (const n of document.querySelectorAll('[data-de][data-ko]')) n.textContent=t(n.dataset.de,n.dataset.ko);
    for (const b of document.querySelectorAll('button[data-lang]')) b.setAttribute('aria-pressed',String(b.dataset.lang===lang));
    for (const a of document.querySelectorAll('a[data-local]')) a.setAttribute('href',a.dataset.local+'?lang='+lang);
    const title=document.querySelector('h1'); if(title) document.title=title.textContent+' · Automate Berlin';
    if(render) render();
  }
  function init(render) {
    for(const b of document.querySelectorAll('button[data-lang]')) b.addEventListener('click',()=>{
      lang=b.dataset.lang;
      try{const u=new URL(location.href);u.searchParams.set('lang',lang);history.replaceState(null,'',u.href);}catch{/* Some file URL browsers do not permit replaceState. */}
      draw(render);
    });
    draw(render);
  }
  return {$,t,text,el,link,fmt,init};
})();
