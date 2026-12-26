'use strict';
(() => {
  const {$,t,text,el,link,fmt,init}=PilotView;
  const copy={
    initial: [['Erste Ankündigung','최초 공지'],['Damals angekündigtes Bauende','당시 공사 종료 예정일'],['Dies ist die erste Prognose für diesen Abschnitt, kein bestätigter Abschluss.','이 구간에 대한 최초 예상 날짜입니다. 공사가 끝났다는 확인은 아닙니다.']],
    correction: [['Datumsberichtigung','날짜 오기 정정'],['Berichtigtes Bauende','정정한 공사 종료 예정일'],['Der Bezirk korrigierte die Angabe vom 4. November auf den 4. Dezember. Das ist keine gemessene Verzögerung um einen Monat.','구청이 11월 4일이라는 잘못된 표기를 12월 4일로 바로잡았습니다. 한 달 동안 공사가 지연됐다는 뜻은 아닙니다.']],
    'release-estimate': [['Geänderter Bauablauf','공정 변경'],['Geplante Aufhebung der Baustelle','공사 현장 해제 예정일'],['Nach einer Verzögerung nannte der Bezirk einen neuen Termin für die Aufhebung. Eine tatsächliche Freigabe wurde hier nicht beobachtet.','공정 지연 후 구청이 새 현장 해제 예정일을 안내했습니다. 이 자료로 실제 개통을 확인한 것은 아닙니다.']],
    'whole-project': [['Gesamtvorhaben','전체 사업'],['Voraussichtliches Ende des Gesamtprojekts','전체 사업 종료 예상 시기'],['Die Meldung betrifft mehrere Bauabschnitte. Sie nennt einen Monat, aber keinen genauen Tag für das Gesamtende.','여러 구간에 걸친 사업의 예상 종료 월입니다. 공식 공지는 사업 전체의 종료일을 특정하지 않았습니다.']]
  };
  function render(){
    const key=$('road').value, day=$('cut').value, view=Roadworks.at(key,day), n=view.latest;
    text('section',key==='salvador' ? 'Fürstenwalder Damm ↔ Friedrichshagener Straße' : t('Gesamtprojekt in Adlershof; VIZ erfasst nur einen Teilabschnitt.','아들러스호프 전체 사업. VIZ 교통정보는 일부 구간만 다룹니다.'));
    $('result').dataset.state=n?.kind || 'empty';
    $('source').hidden=!n; $('estimate').parentElement.hidden=!n; $('no-notices').hidden=!!n;
    if(n){
      const [tag,title,detail]=copy[n.kind];text('status',t(...tag));text('headline',t(...title));text('description',t(...detail));
      $('estimate').dateTime=n.estimate; text('estimate',fmt(n.estimate));$('source').href=n.url;text('source',t('Mitteilung vom ','구청 원문 · ')+fmt(n.date)+' ↗');
    }else{
      $('source').removeAttribute('href');$('estimate').removeAttribute('datetime');text('estimate','');text('status',t('Keine Datengrundlage','확인할 자료 없음'));text('headline',t('Keine Meldung für diesen Stichtag','이 기준일까지의 공지가 없습니다'));text('description',t('Kein Eintrag bedeutet weder freie Fahrt noch eine abgesagte Baustelle.','기록이 없다고 차량 통행이 가능하거나 공사가 취소됐다는 뜻은 아닙니다.'));text('no-notices',t('Keine hinterlegte Mitteilung.','표시할 공지가 없습니다.'));
    }
    $('timeline').replaceChildren(...view.timeline.map(entry=>{
      const li=el('li'),date=el('time',fmt(entry.date));date.dateTime=entry.date;li.append(date,el('span',t(...copy[entry.kind][0])+' · '+fmt(entry.estimate)),link(t('Zum amtlichen Original','구청 원문')+' ↗',entry.url));return li;
    }));
    $('overview').hidden=!(key==='salvador' && n && day>=Roadworks.observed);
    $('feed').hidden=!view.feed;
    if(view.feed){text('feed-title',t('Separat: Gültigkeit der VIZ-Verkehrsmeldung','별도 자료: VIZ 교통정보 유효기간'));const segment=key==='doerpfeld'?'Waldstraße ↔ Spindlersfelder Brücke':'Friedrichshagener Straße ↔ Fürstenwalder Damm';
      text('feed-text',`${view.feed.id} · ${segment} · ${fmt(view.feed.to.slice(0,10))}, ${view.feed.to.slice(11)}. `+t('Das ist das Gültigkeitsende dieser Meldung, nicht das Datum einer Straßenfreigabe.','교통정보 한 건의 유효 종료입니다. 도로가 개통된다는 뜻이 아닙니다.'));
    }
    document.querySelectorAll('[data-cut]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cut===day)));
  }
  $('road').addEventListener('change',render);$('cut').addEventListener('input',render);
  document.querySelectorAll('[data-cut]').forEach(b=>b.addEventListener('click',()=>{$('cut').value=b.dataset.cut;render();}));init(render);
})();
