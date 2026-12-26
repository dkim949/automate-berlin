'use strict';
(() => {
  const {$,t,text,fmt,init}=PilotView;
  function render(){
    const day=$('when').value, state=Participation.status(day);$('result').dataset.state=state;
    const copy={
      unpublished:[['Vor Veröffentlichung','공고 발표 전'],['Diese Bekanntmachung lag noch nicht vor.','아직 이 공고가 발표되기 전입니다.'],['Der Pilot kann für diesen Tag keine Aussage über eine frühere Beteiligung treffen.','이 날짜에 다른 의견수렴 절차가 있었는지는 이 공고로 알 수 없습니다.']],
      before:[['Vor Beginn','공고상 시작 전'],['Die veröffentlichte Frist hat noch nicht begonnen.','공고상 접수 시작 전입니다.'],['Beginn laut Bekanntmachung: ','공고상 시작일: ']],
      within:[['Im veröffentlichten Zeitraum','공고상 기간 안'],['Der gewählte Tag liegt in der Frist.','선택한 날짜는 공고상 접수 기간에 듭니다.'],['Prüfe Unterlagen und zulässige Wege im amtlichen Verfahren. Letzter genannter Tag: ','제출 방법과 자료는 공식 페이지에서 확인하세요. 공고상 마지막 날: ']],
      'last-day':[['Letzter veröffentlichter Tag','공고상 마지막 날'],['Das ist der letzte genannte Tag.','공고에 적힌 접수 마지막 날입니다.'],['Eine Uhrzeit oder tatsächliche Annahme wird hier nicht zugesagt. Maßgeblich sind die offiziellen Hinweise.','이 화면은 특정 마감 시각이나 실제 접수를 보장하지 않습니다. 공식 안내를 다시 확인하세요.']],
      after:[['Nach dem genannten Ende','공고상 종료 후'],['Der veröffentlichte Zeitraum ist vorbei.','공고에 적힌 기간이 지났습니다.'],['Das belegt weder eine Verlängerung noch den heutigen Status. Prüfe mögliche neue Bekanntmachungen an der Quelle.','연장 여부나 포털의 현재 상태를 판정한 것은 아닙니다. 관련 후속 공고는 공식 창구에서 확인하세요.']],
      invalid:[['Datum fehlt','날짜 확인 필요'],['Bitte einen gültigen Tag auswählen.','유효한 날짜를 선택하세요.'],['Der Pilot behauptet ohne gültiges Datum keinen Verfahrensstatus.','선택한 날짜가 없으면 접수 상태를 판단하지 않습니다.']]
    };
    const [tag,title,explain]=copy[state];text('status',t(...tag));text('headline',t(...title));
    text('description',t(...explain)+(state==='before'?fmt(Participation.start):state==='within'?fmt(Participation.end):''));
    document.querySelectorAll('[data-day]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.day===day)));
  }
  $('when').addEventListener('input',render);document.querySelectorAll('[data-day]').forEach(b=>b.addEventListener('click',()=>{$('when').value=b.dataset.day;render();}));init(render);
})();
