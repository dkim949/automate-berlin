'use strict';
(() => {
  const {$,t,text,el,fmt,init}=PilotView;
  const ref='https://www.berlin.de/ba-lichtenberg/aktuelles/pressemitteilungen/2026/pressemitteilung.1740905.php';
  const bsr='https://www.bsr.de/meinkieztag', abc='https://www.bsr.de/abfall-abc';
  const places={
    vincent:['Vincent-van-Gogh-Straße 36–38','Vincent-van-Gogh-Straße 36–38'],
    altenhofer:['Altenhofer Straße, gegenüber Hausnummer 17–19','Altenhofer Straße 17–19 맞은편'],
    ahrenshooper:['Ahrenshooper Straße, Parkplatz gegenüber Hausnummer 12–16','Ahrenshooper Straße 12–16 맞은편 주차장']
  };
  const discrepancies={
    altenhofer:['Bezirk und BSR nennen unterschiedliche Postleitzahlen. Hier steht die Straße aus der Bezirksmitteilung, ohne Postleitzahl.','구청과 BSR의 우편번호가 달라 구청 공고의 거리와 건물번호만 표시합니다.'],
    ahrenshooper:['Die BSR-Liste weicht bei Jahresangabe und Postleitzahl von der Bezirksmitteilung ab. Prüfe den Termin vor dem Besuch.','BSR 목록과 구청 공고의 연도 표기와 우편번호가 다릅니다. 표시한 회차는 구청 공고 기준입니다. 출발 전 다시 확인하세요.']
  };
  function render(){
    const item=$('item').value, v=Kieztag.check(item,$('moment').value);
    const state=['invalid','unpublished','no-more'].includes(v.timing)?v.timing:v.eligibility;
    $('result').dataset.state=state;$('visit').hidden=!v.event;
    const cases={
      yes:[['Laut Mitteilung angenommen','공고상 반입 가능'],['Das kannst du mitbringen.','가져갈 수 있는 품목입니다.'],['Wähle die von der Behörde angekündigte Sammelstelle und prüfe sie vor dem Losgehen noch einmal.','구청이 안내한 회차입니다. 출발 전 공식 일정에서 변동이 없는지 다시 확인하세요.']],
      no:[['Ausdrücklich ausgeschlossen','공고상 반입 불가'],['Nicht zum Kieztag mitbringen.','이 물건은 수거 행사에 가져가지 마세요.'],['Die Mitteilung schließt diesen Gegenstand aus. Das Abfall-ABC der BSR hilft, einen passenden Entsorgungsweg zu finden.','구청이 반입 불가로 안내한 품목입니다. BSR 품목 사전에서 다른 배출처를 확인하세요.']],
      unknown:[['Nicht eindeutig genannt','공고에 명시되지 않음'],['Erst die Annahme prüfen.','반입 가능 여부를 먼저 확인하세요.'],['Der Pilot entscheidet nur über ausdrücklich genannte Kategorien. Ein fehlender Eintrag ist weder eine Zusage noch ein Verbot.','명시된 품목만 판정합니다. 누락은 허용도 금지도 아니므로, 이 화면만 보고 출발하지 마세요.']],
      'no-more':[['Keine weitere Ankündigung','남은 공고 회차 없음'],['Hier endet die Terminliste.','이 공고에는 이후 회차가 없습니다.'],['Für den gewählten Zeitpunkt ist kein weiterer Termin hinterlegt. Das bedeutet nicht, dass die Veranstaltung abgesagt wurde.','선택한 시각 이후의 회차가 기록에 없습니다. 행사가 취소됐다는 뜻은 아닙니다.']],
      invalid:[['Zeit fehlt','시각 확인 필요'],['Datum und Uhrzeit auswählen.','날짜와 시각을 선택하세요.'],['Ohne gültige Berliner Beispielzeit wird kein Besuch empfohlen.','유효한 베를린 기준 시각이 없으면 방문 장소를 추천하지 않습니다.']],
      unpublished:[['Vor Veröffentlichung','공고 발표 전'],['Diese Mitteilung lag noch nicht vor.','이때는 아직 공고가 없었습니다.'],['Die Mitteilung ist vom 18. November. Für frühere Tage leitet das Beispiel keine Annahme ab.','공고 발표는 11월 18일입니다. 그 이전 날짜의 반입 여부는 판단할 수 없습니다.']]
    };
    const [tag,title,detail]=cases[state];text('status',t(...tag));text('headline',t(...title));text('description',t(...detail));
    if(v.event){const e=v.event;text('visit-day',fmt(e.date));text('place',t(...places[e.id]));text('hours',`${e.start}–${e.end} · `+(v.timing==='scheduled-now'?t('im veröffentlichten Zeitfenster (Berliner Zeit)','공고상 운영 시간대 · 베를린 시각'):t('nächster angekündigter Termin (Berliner Zeit)','공고상 다음 회차 · 베를린 시각')));
      const note=discrepancies[e.id];$('address-note').hidden=!note;text('address-note',note?t(...note):'');
    }
    const a=$('next-action');if(state==='no'||state==='unknown'){a.href=abc;a.textContent=t('Im BSR-Abfall-ABC nachsehen ↗','BSR 품목 사전 확인 ↗');}else if(state==='invalid'||state==='unpublished'){a.href=ref;a.textContent=t('Amtliche Mitteilung lesen ↗','공식 공고 확인 ↗');}else{a.href=bsr;a.textContent=t('Termin bei der BSR gegenprüfen ↗','BSR에서 일정 다시 확인 ↗');}
    $('events').parentElement.hidden=['invalid','unpublished'].includes(v.timing);
    $('events').replaceChildren(...Kieztag.events.map(e=>{const li=el('li'),d=el('time',fmt(e.date));d.dateTime=e.date;li.append(d,el('span',`${e.start}–${e.end} · ${t(...places[e.id])}`));return li;}));
    document.querySelectorAll('[data-item]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.item===item)));
  }
  $('item').addEventListener('change',render);$('moment').addEventListener('input',render);
  document.querySelectorAll('[data-item]').forEach(b=>b.addEventListener('click',()=>{$('item').value=b.dataset.item;render();}));init(render);
})();
