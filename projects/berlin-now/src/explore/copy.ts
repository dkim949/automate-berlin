import { languages, language, setLanguage, t, onLanguage } from './locale'

// Only bind the static template, before any network text or place names exist.
// Keep the original DOM nodes, link destinations, focus and open dialogs.
const labels:Record<string,[string,string]>={
  "Berlin Now | Explore Berlin":["Berlin Now | Berlin entdecken", "Berlin Now | 베를린 둘러보기"],
  "Explore Berlin":["Berlin entdecken", "베를린 둘러보기"],
  "Map of Berlin":["Karte von Berlin", "베를린 지도"],
  "Drag the map and scroll or pinch to zoom. Use the arrow keys, plus and minus, or press 0 for the full map. Choose a district or use / to search. In a scene, press F to enter the full view, use left and right to change scenes and Esc to exit. Space pauses or resumes the animation.":["Verschiebe die Karte und zoome mit dem Mausrad oder zwei Fingern. Nutze die Pfeiltasten, Plus und Minus oder 0 für die Gesamtkarte. Wähle einen Bezirk oder drücke / für die Suche. F öffnet die Vollansicht. Mit den Pfeiltasten links und rechts wechselst du die Ansicht, mit Esc kehrst du zurück. Die Leertaste pausiert oder startet die Animation.", "지도를 끌어 이동하고 휠이나 두 손가락으로 확대하거나 축소하세요. 키보드에서는 방향키와 더하기, 빼기를 사용하세요. 0을 누르면 전체 지도로 돌아갑니다. 구역 안을 눌러 구 전체를 열거나 슬래시로 검색하세요. 풍경에서 F는 감상 모드, 감상 중 좌우 방향키는 풍경 전환, Esc는 종료입니다. 풍경에서 스페이스바를 누르면 움직임을 멈추거나 다시 시작합니다."],
  "Choose a district":["Bezirk wählen", "구 선택"],
  "Weather":["Wetter", "날씨"],
  "Map weather":["Kartenwetter", "지도 날씨"],
  "Berlin time":["Berliner Zeit", "베를린 현지 시각"],
  "Off":["Aus", "끄기"],
  "Use current weather":["Aktuelles Wetter", "현재 날씨 반영"],
  "Hourly forecast":["Stündliche Vorhersage", "시간별 예보"],
  "Preview effects":["Effekte ansehen", "오프라인 미리보기"],
  "Current weather uses the":["Das aktuelle Wetter stammt aus dem Modell", "현재 날씨를 켜면 선택한 구나 동네의 대표 지점으로"],
  "model for a point in the selected area. Device location stays private. All times are local to Berlin.":["für einen Punkt im gewählten Gebiet. Der Gerätestandort wird nicht abgefragt. Es gilt die Berliner Ortszeit.", "모델을 조회합니다. 기기 위치는 쓰지 않습니다. 예보는 베를린 시각 기준입니다."],
  "Berlin’s 12 districts":["Berlins 12 Bezirke", "베를린 12개 구"],
  "Previous four districts":["Vier vorherige Bezirke", "이전 4개 구"],
  "Next four districts":["Vier weitere Bezirke", "다음 4개 구"],
  "Search Berlin":["Suche / WC", "장소 검색 / WC"],
  "Close":["Schließen","닫기"],
  "Search / WC":["Suche / WC","장소 검색 / WC"],
  "Places":["Orte","장소"],
  "Public toilets":["Öffentliche WCs","공중화장실"],
  "Free":["Kostenlos","무료"],
  "Accessible":["Barrierefrei","장애인 이용 가능"],
  "Changing table":["Wickeltisch","기저귀 교환대"],
  "24 h":["24 Std.","24시간"],
  "12 districts":["12 Bezirke", "구 12곳"],
  "97 neighbourhoods":["97 Ortsteile", "동네 97곳"],
  "Selected area":["Gewähltes Gebiet", "선택 지역"],
  "District or neighbourhood":["Bezirk oder Ortsteil", "구 전체 또는 동네 선택"],
  "Berlin news":["Berlin aktuell", "베를린 소식"],
  "Weather alerts and local news":["Wetterwarnungen und Meldungen", "기상 특보와 지역 소식 보기"],
  "Road restrictions":["Verkehrseinschränkungen", "도로 통제 구간"],
  "Local updates":["Lokale Meldungen", "선택 지역의 소식"],
  "Connect feeds":["Quellen verbinden", "소식 연결"],
  "Check weather alerts, police releases, city news and road restrictions.":["Wetterwarnungen, Polizeimeldungen, Nachrichten der Stadt und Verkehrshinweise abrufen.", "기상 특보, 경찰 발표, 시정 소식과 교통 통제를 확인하세요."],
  "Close selected update":["Meldung schließen", "선택한 소식 닫기"],
  "Find a place in Berlin":["Ort in Berlin finden", "베를린에서 찾기"],
  "Close search":["Suche schließen", "검색 닫기"],
  "Köpenick, Mitte, Sonnenallee":["Köpenick, Mitte, Sonnenallee", "쾨페니크, Köpenick, Sonnenallee"],
  "Search neighbourhoods, districts, landmarks and streets":["Ortsteile, Bezirke, Sehenswürdigkeiten und Straßen suchen", "동네, 구, 명소, 도로 검색"],
  "Close news":["Meldungen schließen", "소식 닫기"],
  "Refresh":["Aktualisieren", "새로고침"],
  "Area":["Gebiet", "지역"],
  "News area":["Meldegebiet", "소식 지역"],
  "News category":["Kategorie", "소식 종류"],
  "Sources and timing":["Quellen und Zeitangaben", "자료 출처와 이용 안내"],
  "Berlin warnings from":["Berliner Warnungen des", "기상 특보는"],
  "Deutscher Wetterdienst (DWD)":["Deutschen Wetterdienstes (DWD)", "독일 기상청(DWD)"],
  "are excerpted and shown in local time.":["werden in Auszügen und in Ortszeit angezeigt.", "의 베를린 지역 발표입니다. 일부 항목을 발췌하고 시각을 변환했습니다."],
  "Traffic data from Digitale Plattform Stadtverkehr Berlin /":["Verkehrsdaten der Digitalen Plattform Stadtverkehr Berlin /", "교통 자료는 Digitale Plattform Stadtverkehr Berlin /"],
  ". Major works and restrictions in progress or starting within 24 hours. Road sections and times have been converted.":[". Gezeigt werden laufende und in den nächsten 24 Stunden beginnende größere Arbeiten und Sperrungen. Strecken und Zeiten wurden umgerechnet.", ". 주요 통제와 공사 중 현재 진행 중이거나 24시간 안에 시작하는 항목입니다. 구간과 시각을 변환했습니다."],
  "Berlin police":["Polizei Berlin", "베를린 경찰"],
  "and":["und", "과"],
  "Berlin press office":["Berliner Presseamt", "시 공보실"],
  "headlines come from the latest public lists and cover the last 72 hours. See the originals for details and corrections.":["veröffentlichen diese Überschriften. Gezeigt werden Einträge der letzten 72 Stunden aus den aktuellen Listen. Details und Berichtigungen stehen im Original.", "의 최신 목록에서 72시간 이내 공개한 제목만 보여줍니다. 자세한 내용과 정정은 원문에서 확인하세요."],
  "All times are local to Berlin. While this page is visible, weather alerts refresh every 5 minutes and other sources every 10 minutes. Use official channels for emergencies.":["Es gilt Berliner Ortszeit. Bei sichtbarer Seite werden Wetterwarnungen alle 5 Minuten und andere Quellen alle 10 Minuten abgerufen. Nutze im Notfall die offiziellen Kanäle.", "표시 시각은 베를린 기준입니다. 창을 보는 동안 기상 특보는 5분마다, 다른 소식은 10분마다 확인합니다. 긴급 알림을 대신하지 않습니다."],
  "Boundaries outside Berlin from":["Verwaltungsgrenzen außerhalb Berlins von", "베를린 외곽 행정 경계는"],
  "(Daten geändert). Boundaries are simplified and some place names are also shown in Korean. Berlin data from Geoportal Berlin (ALKIS, Umweltatlas, VIZ).":["(Daten geändert). Die Grenzen wurden vereinfacht und koreanische Ortsnamen ergänzt. Daten für Berlin aus dem Geoportal Berlin (ALKIS, Umweltatlas, VIZ).", "(Daten geändert). 도형을 단순화하고 일부 한글 지명을 더했습니다. 베를린 내부는 Geoportal Berlin (ALKIS, Umweltatlas, VIZ) 자료입니다."],
  "Choose a district to see local news":["Bezirk für Meldungen wählen", "지도에서 구를 눌러 전체 소식 보기"],
  "Scroll to zoom":["Mit Mausrad zoomen", "휠로 확대"],
  "Previous map (Esc)":["Zurück zur Karte (Esc)", "이전 지도 보기 (Esc)"],
  "Show all Berlin":["Ganz Berlin anzeigen", "베를린 전체 보기"],
  "Show all Berlin (0)":["Ganz Berlin anzeigen (0)", "베를린 전체 보기 (0)"],
  "Pause":["Pause", "움직임 멈춤"],
  "Simulation":["Simulation", "시뮬레이션"],
  "People, traffic and weather effects are simulated. The clock shows Berlin time.":["Personen, Verkehr und Wettereffekte sind simuliert. Die Uhr zeigt die Berliner Ortszeit.", "사람과 교통은 실제 운행 정보와 무관한 애니메이션입니다. 시간은 베를린 현지 시각입니다."],
  "Open full view":["Vollansicht öffnen", "풍경 감상 모드 시작"],
  "Full view (F)":["Vollansicht (F)", "풍경 감상 (F)"],
  "Full view":["Vollansicht", "풍경 감상"],
  "Previous scene":["Vorherige Ansicht", "이전 풍경"],
  "Local time in Berlin":["Ortszeit in Berlin", "베를린 시각"],
  "Next scene":["Nächste Ansicht", "다음 풍경"],
  "Exit full view (Esc)":["Vollansicht verlassen (Esc)", "감상 종료 (Esc)"],
  "Exit full view":["Vollansicht verlassen", "감상 종료"],
  "Zoom into the scene or restore the full view":["Szene vergrößern oder zur Gesamtansicht zurückkehren", "풍경을 두 배로 확대하거나 처음 크기로 되돌리기"],
  "Map controls":["Kartensteuerung", "지도 조작"],
  "Zoom out":["Verkleinern", "지도 축소"],
  "Zoom out at centre (−)":["In der Mitte verkleinern (−)", "화면 중심 축소 (−)"],
  "Zoom level":["Zoomstufe", "확대 비율"],
  "Zoom in":["Vergrößern", "지도 확대"],
  "Zoom in at centre (+)":["In der Mitte vergrößern (+)", "화면 중심 확대 (+)"],
  "Fit map (0)":["Gesamtkarte (0)", "전체 보기 (0)"],
  "Previous map":["Zurück zur Karte", "이전 지도 보기"],
}

export function localizeTemplate(){
  const changes:(()=>void)[]=[]
  function bind(node:Text|Attr){
    const value=node.nodeValue!
    const en=value.trim()
    if(!Object.hasOwn(labels,en))return
    const [de,ko]=labels[en]
    changes.push(()=>{node.nodeValue=value.replace(en,t(en,de,ko))})
  }
  const walker=document.createTreeWalker(document,NodeFilter.SHOW_TEXT)
  while(walker.nextNode()){
    const text=walker.currentNode as Text
    if(!text.parentElement?.matches('script,style'))bind(text)
  }
  for(const el of document.querySelectorAll('[title],[aria-label],[placeholder]')){
    for(const name of ['title','aria-label','placeholder']){
      const attr=el.getAttributeNode(name)
      if(attr)bind(attr)
    }
  }
  for(const shell of document.querySelectorAll<HTMLElement>('.language')){
    const code=document.createElement('span')
    code.setAttribute('aria-hidden','true')
    const select=document.createElement('select')
    select.id=shell.closest('dialog')?'news-language':'language'
    select.onchange=()=>setLanguage(select.value)
    for(const [key,name] of Object.entries(languages)){
      const opt=new Option(name,key)
      opt.lang=key
      select.add(opt)
    }
    shell.append(code,select)
    changes.push(()=>{
      code.textContent=language.toUpperCase()
      select.value=language
      shell.title=select.ariaLabel=t('Language','Sprache','언어')
    })
  }
  function apply(){
    for(const change of changes)change()
    if(navigator.maxTouchPoints||matchMedia('(pointer:coarse)').matches){
      document.getElementById('zoomTip')!.textContent=t('Pinch to zoom','Mit zwei Fingern zoomen','두 손가락으로 확대')
    }
  }
  onLanguage(apply)
  apply()
}
