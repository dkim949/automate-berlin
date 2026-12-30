import { language, t } from './locale'

// Strong patterns only. Never infer an override, place or action from a keyword.
const phrases:[RegExp,string,string][]=[
  [/^Leitungs(?:bau|arbeiten|bauarbeiten)$/i,'Utility works','배관 및 전선 공사'],
  [/^(?:Fernwärmeleitungsbauarbeiten|Arbeiten an Fernwärmeleitungen)$/i,'District heating pipe works','지역난방 배관 공사'],
  [/^Bruch einer Fernwärmeleitung$/i,'Burst district heating pipe','지역난방 배관 파열'],
  [/^Leitungsbauarbeiten der (?:BWB|Wasserbetriebe)$/i,'Water utility works','수도사업소 배관 공사'],
  [/^(?:Gasleitungs(?:bau)?arbeiten|Arbeiten an Gasleitungen)$/i,'Gas pipe works','가스관 공사'],
  [/^Reparatur einer Gasleitung$/i,'Gas pipe repair','가스관 수리'],
  [/^Rohrbruch$/i,'Burst pipe','배관 파열'],
  [/^Straßenschäden$/i,'Road damage','도로 파손'],
  [/^Straßenbauarbeiten$/i,'Roadworks','도로 공사'],
  [/^Tiefbauarbeiten$/i,'Civil engineering works','토목 공사'],
  [/^Fahrbahnsanierung$/i,'Road surface repairs','노면 보수 공사'],
  [/^Fahrbahnverengung$/i,'Road narrows','도로 폭 축소'],
  [/^Fahrbahnverengung und -verschwenkung$/i,'Road narrowed and lanes shifted','도로 폭 축소 및 차로 위치 변경'],
  [/^Fahrstreifenreduzierung$/i,'Fewer lanes open','통행 차로 축소'],
  [/^Sperrung von Abbiegebeziehungen$/i,'Turning restrictions','회전 제한'],
  [/^nur ein Geradeausfahrstreifen frei$/i,'One lane open for through traffic','직진 차로 한 개만 통행 가능'],
  [/^Fahrbahn auf drei Fahrstreifen verengt$/i,'Three lanes open','세 차로만 통행 가능'],
  [/^Fahrbahn auf (?:einen Fahrstreifen verengt und verschwenkt|einen verschwenkten Fahrstreifen verengt)$/i,
    'Lane shifted, one lane open','차로 위치 변경, 한 차로만 통행 가능'],
  [/^Fahrbahn (?:in beiden Richtungen |jeweils )auf einen Fahrstreifen verengt und verschwenkt$/i,
    'Lanes shifted, one lane each way','차로 위치 변경, 방향별 한 차로만 통행 가능'],
  [/^Fahrbahn jeweils auf zwei Fahrstreifen verengt und verschwenkt$/i,
    'Lanes shifted, two lanes each way','차로 위치 변경, 방향별 두 차로만 통행 가능'],
  [/^(?:für beide Richtungen jeweils nur ein Fahrstreifen frei|Fahrstreifenreduzierung auf je einen Fahrstreifen je Richtung)$/i,
    'One lane open in each direction','방향별 한 차로만 통행 가능'],
  [/^einzelne Fahrstreifen gesperrt$/i,'Some lanes closed','일부 차로 통제'],
  [/^Sperrung des rechten Fahrstreifens$/i,'Right lane closed','오른쪽 차로 통제'],
  [/^für (?:den )?Kfz-Verkehr voll gesperrt$/i,'Closed to motor vehicles','자동차 전면 통제'],
  [/^Fahrtrichtung für (?:den )?Kfz-\s*und Radverkehr gesperrt$/i,'Closed to motor vehicles and bicycles in this direction','해당 방향 자동차와 자전거 통제'],
  [/^Vollsperrung des gesamten Kreuzungsbereiches für den Kfz-Verkehr$/i,'Entire junction closed to motor vehicles','교차로 전체 자동차 통제'],
  [/^Auffahrt gesperrt$/i,'Entry ramp closed','진입로 통제'],
  [/^Ein- und Ausfahrt gesperrt$/i,'Entry and exit closed','진출입 통제'],
  [/^Eine Umleitung ist ausgeschildert$/i,'Diversion signposted','우회로 표지 설치'],
  [/^(?:eine Umleitung ist|Umleitungen sind) eingerichtet$/i,'Diversion in place','우회로 운영'],
  [/^Umleitungen sind ausgeschildert$/i,'Diversions signposted','우회로 표지 설치'],
  [/^Eine Umleitung für Lkw ist ausgewiesen$/i,'Diversion signposted for trucks','화물차 우회로 표지 설치'],
  [/^Der Fußverkehr wird umgeleitet$/i,'Pedestrians diverted','보행자 우회'],
  [/^Radverkehr wird über die Fahrbahn geleitet$/i,'Cyclists directed onto the road','자전거는 차도로 유도'],
  [/^Baustellenampeln regeln wechselseitig den Verkehr$/i,'Temporary lights alternate traffic','임시 신호등으로 교대 통행'],
  [/^Gleis- und Leitungsarbeiten$/i,'Track and utility works','선로 및 배관 공사'],
  [/^BVG Bauarbeiten$/i,'BVG construction works','베를린교통공사(BVG) 공사'],
  [/^Gleisbauarbeiten DB\/Stadtbahn$/i,'DB rail works on the Stadtbahn','DB 슈타트반 선로 공사'],
  [/^Brückenbau$/i,'Bridge construction','교량 공사'],
  [/^Brücke abgerissen$/i,'Bridge demolished','교량 철거 완료'],
  [/^Sanierung der S-Bahnbrücke$/i,'S-Bahn bridge repairs','S반 철교 보수 공사'],
  [/^Neubau Radweg$/i,'New cycle path','자전거도로 신설'],
  [/^Sanierung Gehweg$/i,'Pavement repairs','보도 보수'],
  [/^Gehwegarbeiten$/i,'Pavement works','보도 공사'],
  [/^Gebäudesanierung$/i,'Building renovation','건물 보수 공사'],
  [/^Hausneubau$/i,'New building construction','건물 신축 공사'],
  [/^Dachausbau$/i,'Loft conversion','다락 개조 공사'],
  [/^Dachausbau und Balkonmontage$/i,'Loft conversion and balcony installation','다락 개조 및 발코니 설치'],
  [/^Verkehrseinschränkungen$/i,'Traffic restrictions','교통 통제'],
  [/^Weihnachtsmarkt$/i,'Christmas market','크리스마스 마켓'],
  [/^Bitte erhöhte Vorsicht!$/i,'Please take extra care','각별히 주의하세요'],
  [/^Arbeiten$/i,'Works','공사'],
  [/^Straßensanierung$/i,'Road repairs','도로 보수 공사'],
  [/^(?:Brückenneubau|Brückenbauarbeiten)$/i,'Bridge construction','교량 공사'],
  [/^Brückenprüfung$/i,'Bridge inspection','교량 점검'],
  [/^(?:Gleisbauarbeiten|Gleisarbeiten)$/i,'Track works','선로 공사'],
  [/^Wiederherstellung der Fahrbahn$/i,'Road surface restoration','차도 복구'],
  [/^Fahrbahn verengt und verschwenkt$/i,'Road narrowed and lanes shifted','도로 폭 축소 및 차로 위치 변경'],
  [/^Fahrbahnverschwenkung$/i,'Lanes shifted','차로 위치 변경'],
  [/^Verschwenkung beider Fahrtrichtungen auf die nördliche Fahrbahn$/i,'Both directions moved to the northern carriageway','양방향 모두 북쪽 차도로 이동'],
  [/^Baustelleneinrichtung$/i,'Construction site setup','공사장 설치'],
  [/^Baustellenfläche für eine Hochbaustelle$/i,'Work area for building construction','건물 공사 구역'],
  [/^Fassadenarbeiten$/i,'Facade works','건물 외벽 공사'],
  [/^Sicherungsmaßnahmen$/i,'Safety measures','안전 조치'],
  [/^Havarie$/i,'Breakdown','설비 이상'],
  [/^Reparaturarbeiten nach einer Havarie$/i,'Repairs following a breakdown','설비 고장 복구 공사'],
  [/^Wasserleitungsbau$/i,'Water main works','상수도 공사'],
  [/^Leitungsarbeiten in drei Bauphasen$/i,'Utility works in three phases','3단계 배관 및 전선 공사'],
  [/^Umbau Knotenpunkt und Modernisierung der LZA$/i,'Junction works and traffic signal upgrades','교차로 개조 및 신호 설비 개선'],
  [/^Sanierung eines Gleichrichterwerks$/i,'Rectifier station repairs','정류 변전소 보수 공사'],
  [/^Sanierung U-Bahn-Tunneldecke$/i,'U-Bahn tunnel ceiling repairs','지하철 터널 천장 보수 공사'],
  [/^fehlende Tunnel\s*Überwachung$/i,'Tunnel monitoring unavailable','터널 모니터링 불가'],
  [/^Staugefahr$/i,'Possible congestion','정체 우려'],
  [/^Wegfall von Abbiegebeziehungen$/i,'Some turns no longer possible','일부 방향 회전 불가'],
  [/^Ausfahrt bis auf weiteres gesperrt$/i,'Exit closed until further notice','별도 공지 시까지 출구 통제'],
  [/^Überholverbot des Radverkehrs$/i,'No overtaking cyclists','자전거 추월 금지'],
  [/^Bitte den Kreuzungsbereich umfahren$/i,'Please avoid the junction','교차로를 우회하세요'],
  [/^Das Abbiegen ist weiter möglich$/i,'Turning is still possible','회전은 계속 가능'],
  [/^Kfz- und Radverkehr gesperrt$/i,'Closed to motor vehicles and bicycles','자동차와 자전거 통제'],
  [/^Fahrtrichtung für Kfz gesperrt \(Einbahnstraße\)$/i,'No motor vehicles in this direction (one-way street)','해당 방향 자동차 통제 (일방통행)'],
  [/^Fahrbahn auf einen verschwenkten Fahrstreifen je Richtung verengt$/i,'Lanes shifted, one lane each way','차로 위치 변경, 방향별 한 차로만 통행 가능'],
  [/^Fahrbahn auf zwei Fahrstreifen gesperrt$/i,'Two lanes closed','두 차로 통제'],
  [/^nur ein Fahrstreifen für Kfz$/i,'One lane for motor vehicles','자동차는 한 차로만 통행 가능'],
  [/^vor der Einmündung steht nur ein Fahrstreifen zur Verfügung$/i,'One lane open before the junction','교차로 전 한 차로만 통행 가능'],
  [/^Radfahrende und zu Fuß Gehende können die Brücke passieren$/i,'Cyclists and pedestrians can cross the bridge','자전거와 보행자는 교량 통행 가능'],
  [/^Der Fußverkehr wird über zwei provisorische Ampeln geregelt$/i,'Two temporary lights control pedestrian crossings','임시 신호등 두 곳에서 보행자 통행 관리'],
  [/^Vollsperrung für (?:den Kfz-, Rad- und Fußverkehr|Fuß-, Rad- und Kfz-Verkehr)$/i,
    'Closed to motor vehicles, bicycles and pedestrians','자동차, 자전거, 보행자 전면 통제'],
  [/^südliche Umfahrung gesperrt$/i,'Southern bypass closed','남쪽 우회로 통제'],
  [/^Verkehr wird mit Baustellenampel über nördliche Umfahrung geführt$/i,
    'Traffic diverted to the northern bypass with temporary lights','북쪽 우회로로 통행, 임시 신호등 운영'],
  [/^Stromnetzarbeiten$/i,'Power grid works','전력망 공사'],
  [/^Arbeiten am Fernwärmenetz$/i,'District heating works','지역난방 공사'],
  [/^Wasserleitungsbauarbeiten$/i,'Water main works','상수도 공사'],
  [/^Wasserrohrbruch$/i,'Burst water main','수도관 파열'],
  [/^Brückenschäden$/i,'Bridge damage','교량 손상'],
  [/^(?:Hochbau(?:arbeiten|maßnahme|stelle)?|Baustelle|Bauarbeiten)$/i,'Construction work','공사'],
  [/^Fahrbahn auf einen Fahrstreifen verengt?$/i,'One lane open','한 차로만 통행 가능'],
  [/^Fahrbahn auf zwei Fahrstreifen verengt$/i,'Two lanes open','두 차로만 통행 가능'],
  [/^Fah?rbahn auf (?:jeweils einen Fahrstreifen|einen Fahrstreifen je Richtung) verengt$/i,
    'One lane open each way','방향별 한 차로만 통행 가능'],
  [/^Fahrbahn auf einen Fahrstreifen je Richtung verengt und verschwenkt$/i,
    'Lanes shifted, one lane each way','차로 변경, 방향별 한 차로만 통행 가능'],
  [/^Vollsperrung$/i,'Full closure','전면 통제'],
  [/^Fahrtrichtung gesperrt$/i,'Closed in this direction','해당 방향 통제'],
  [/^rechter Fahrstreifen gesperrt$/i,'Right lane closed','오른쪽 차로 통제'],
  [/^linker Fahrstreifen gesperrt$/i,'Left lane closed','왼쪽 차로 통제'],
  [/^Vollsperrungs? für (?:den )?Kfz-Verkehr(?: gesperrt)?$/i,'Closed to motor vehicles','자동차 전면 통제'],
  [/^Vollsperrung für den Kfz- und Radverkehr$/i,'Closed to motor vehicles and bicycles','자동차와 자전거 전면 통제'],
  [/^Fahrtrichtung für (?:den )?Kfz-Verkehr gesperrt$/i,'No motor vehicles in this direction','해당 방향 자동차 통제'],
  [/^Einfahrt gesperrt$/i,'Entrance closed','진입로 통제'],
  [/^Umleitung ausgewiesen$/i,'Follow the signed diversion','우회로 표지 설치'],
  [/^eine Baustellenampel regelt den Verkehr$/i,'Temporary traffic lights','임시 신호등 운영'],
  [/^Im Anschluss folgen weitere (?:Arbeiten|Bauphasen)$/i,'More work will follow','추가 공사 예정'],
]

// Road and station names stay in German so they can be matched against signs.
// Captures are restricted to proper names. A new caveat such as "außer"
// must always fall through to the original instead of disappearing.
const named:[RegExp,string,string][]=[
  [/^(?:Umleitungsstrecke für gesperrte|dient als Umleitung für die gesperrte) ([\p{Lu}][-\p{L}]+)$/u,
    'Diversion for the closure of $1','$1 통제에 따른 우회로'],
  [/^([\p{Lu}][-\p{L}]+) Richtung ([\p{Lu}][-\p{L}]+) gesperrt$/u,
    '$1 closed towards $2','$1에서 $2 방면 통제'],
  [/^Der Verkehr wird über ([\p{Lu}][-\p{L}]+) geführt$/u,'Traffic diverted via $1','$1 경유 우회'],
  [/^Überfahrt von\/zur ([\p{Lu}][-\p{L}]+(?: Straße| Allee)?) gesperrt$/u,'Crossing to and from $1 closed','$1 진출입 횡단 구간 통제'],
  [/^Sanierungsarbeiten im Kreuz ([\p{Lu}][-\p{L}]+)$/u,'Repairs at the $1 interchange','$1 나들목 보수'],
  [/^Grundsanierung der ([-\p{L}]+brücke)$/u,'Major repairs to $1','$1 전면 보수 공사'],
  [/^Instandsetzung der ([-\p{L}]+brücke)$/u,'Repairs to $1','$1 보수 공사'],
  [/^Neubau ([-\p{L}]+(?:brücke|straße))$/u,'Construction of $1','$1 신설 공사'],
  [/^Tunneldeckensanierung (U\d+)$/,'Tunnel ceiling repairs on $1','$1 터널 천장 보수 공사'],
  [/^Instandsetzung Tunnel ([-\p{L}]+)$/u,'Tunnel repairs at $1','$1 터널 보수 공사'],
  [/^Instandsetzung U-Bhf ([-\p{L}]+)$/u,'Repairs to $1 U-Bahn station','$1 지하철역 보수 공사'],
  [/^Ausfahrt ([-\p{L}]+) Richtung ([-\p{L}]+) gesperrt$/u,'$1 exit closed towards $2','$1 출구에서 $2 방면 통제'],
  [/^Auffahrt ([-\p{L}]+) Richtung ([-\p{L}]+) gesperrt$/u,'$1 entrance ramp closed towards $2','$1 진입로에서 $2 방면 통제'],
  [/^Richtung ([-\p{L}]+(?: Platz)?) Fahrbahn auf einen Fahrstreifen verengt$/u,'One lane open towards $1','$1 방면 한 차로만 통행 가능'],
  [/^Richtung ([-\p{L}]+(?: Platz)?) Fahrbahn auf zwei Fahrstreifen verengt$/u,'Two lanes open towards $1','$1 방면 두 차로만 통행 가능'],
  [/^Staugefahr aufgrund der Einschränkungen im Bereich der ([-\p{L}]+brücke)$/u,
    'Delays possible due to restrictions near $1','$1 인근 통제로 정체 우려'],
  [/^alle Auf- und Abfahrten in Richtung (Dreieck [\p{Lu}][-\p{L}]+) gesperrt$/u,
    'All entry and exit ramps towards $1 closed','$1 방면 모든 진출입로 통제'],
  [/^Anbindung ([-\p{L}]+(?: Allee)?) und ([-\p{L}]+) gesperrt$/u,'Connections to $1 and $2 closed','$1, $2 연결로 통제'],
  [/^([-\p{L}]+) nicht betroffen$/u,'$1 unaffected','$1 영향 없음'],
  [/^([-\p{L}]+) ist für den Kfz-Verkehr gesperrt \(Sackgasse\)$/u,'$1 closed to motor vehicles (dead end)','$1 자동차 통제 (막다른 길)'],
  [/^die separate Rechtsabbiegerspur in die ([-\p{L}]+) ist gesperrt$/u,'Separate right-turn lane into $1 closed','$1 방면 우회전 전용 차로 통제'],
  [/^Einfahrt in (?:den|die) ([-\p{L}]+(?: Steig| Straße| Weg)?) gesperrt$/u,'Entry to $1 closed','$1 진입 통제'],
  [/^Rückbau des Straßentunnels in Höhe ([-\p{L}]+)$/u,'Road tunnel removal near $1','$1 부근 도로 터널 철거'],
  [/^Sperrung des Fahrstreifens und des Gehwegs abschnittsweise in Richtung ([-\p{L}]+)$/u,
    'Lane and pavement closed in sections towards $1','$1 방면 차로와 보도 일부 구간 통제'],
  [/^Diese wird zur Einbahnstraße in Richtung ([-\p{L}]+)\.?$/u,'This street becomes one-way towards $1','이 도로는 $1 방면 일방통행으로 변경'],
  [/^[Dd]as Abbiegen in (?:die|den) ([-\p{L}]+) ist für LKW-Verkehr nicht möglich$/u,'No turn into $1 for trucks','화물차는 $1 방면 회전 금지'],
  [/^[Dd]as Linksabbiegen in (?:die|den) ([-\p{L}]+(?: Straße)?) Richtung ([-\p{L}]+(?: Allee)?) ist nicht möglich$/u,
    'No left turn into $1 towards $2','$2 방면 $1 진입 좌회전 금지'],
  [/^(?:Das )?Linksabbiegen in (?:(?:die|den) )?([-\p{L}]+(?: Straße)?)(?: ist)? nicht möglich$/u,'No left turn into $1','$1 방면 좌회전 금지'],
  [/^Zufahrt bis Nr\. (\d+) via ([-\p{L}]+(?: Straße)?) frei$/u,'Access as far as number $1 via $2','$2 경유 $1번지까지 진입 가능'],
  [/^Zufahrt in den ([-\p{L}]+tunnel) nur einstreifig \(Rechtsabbiegen für LKW gesperrt\)$/u,
    'One lane into $1 (no right turn for trucks)','$1 진입은 한 차로만 가능 (화물차 우회전 금지)'],
  [/^Umbau der Zufahrt zum Krankenh?aus (\p{Lu}[-\p{L}]+)$/u,
    'Access road works at $1 hospital','$1 병원 진입로 공사'],
  [/^[Dd]as Abbiegen in ([-\p{L}/]+(?: Straße)?) ist nur für Linienverkehr\/Anlieger aus Richtung ([-\p{L}]+(?: Straße)?) möglich$/u,
    'Turns into $1 only for scheduled services and local access from the direction of $2',
    '$2 방면에서 오는 정기 노선 차량과 해당 구역에 용무가 있는 차량만 $1 방면 회전 가능'],
  [/^Von der ([-\p{L}]+(?: Straße)?) aus ist das Rechtsabbiegen in (?:den|die) ([-\p{L}]+(?: Damm| Straße)?) stadtauswärts gesperrt$/u,
    'From $1, no outbound right turn onto $2','$1에서 외곽 방면 $2 진입 우회전 금지'],
  [/^Fahrbahn stadteinwärts auf einen Fahrstreifen verengt$/,'One lane open towards the centre','도심 방면 한 차로만 통행 가능'],
  [/^Fahrbahn stadtauswärts auf zwei Fahrstreifen verengt$/,'Two lanes open away from the centre','외곽 방면 두 차로만 통행 가능'],
  [/^Fahrbahn auf jeweils einen Fahrstreifen verengt \(Gesamtbaumaßnahme bis (\d{1,2}\/\d{4})\)$/,
    'One lane each way (overall project until $1)','방향별 한 차로만 통행 가능 (전체 공사 종료 예정 $1)'],
  [/^Anbindung ([-\p{L}]+) gesperrt \(Gesamtbauarbeiten bis (\d{4})\)$/u,
    'Connection to $1 closed (overall project until $2)','$1 연결로 통제 (전체 공사 $2년까지)'],
]

const months=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember']
const monthNames=['January','February','March','April','May','June','July','August','September','October','November','December']
const directions=['Norden','Osten','Süden','Westen']

function trafficRule(part:string){
  const access=part.match(/^[Dd]ie Zufahrt ([-\p{L}]+(?: Allee| Straße)?) Ri\. ([\p{L}]+) ist gesperrt$/u)
  if(access){
    const index=directions.indexOf(access[2])
    if(index<0)return
    return t(access[1]+' '+['north','east','south','west'][index]+'bound access closed','',
      access[1]+' '+['북','동','남','서'][index]+'쪽 방향 진입 통제')
  }
  const deadEnd=part.match(/^(?:(?:Die|Der|Das) )?(.{2,64}?) (?:ist|sind)(?: auf der Seite Richtung (.{2,48}?))? (?:von (?:der |dem )?|vom )(.{2,64}?)( für den Kfz-(?: und Radverkehr|Verkehr))? abgehängt \(Sackgassen?\)$/u)
  if(deadEnd){
    const [,road,side,from,restricted]=deadEnd
    const name=/^\p{Lu}[-\p{L}.]*(?: (?:\p{Lu}[-\p{L}.]*|und|der|den)){0,6}$/u
    if(!name.test(road)||!name.test(from)||side&&!name.test(side))return
    const who=!restricted?'':restricted.includes('Radverkehr')?
      t(' for motor vehicles and bicycles','','자동차와 자전거 '):t(' for motor vehicles','','자동차 ')
    const direction=side?t(' on the side towards '+side,'',' ('+side+' 방면)'):''
    return t(road+' disconnected from '+from+direction+who+' (dead end)','',
      road+direction+', '+from+' 연결 구간 '+who+'통제 (막다른 길)')
  }
  const oneWay=part.match(/^Fahrtrichtung (\p{Lu}[-\p{L}]+(?: (?:den|der|\p{Lu}[-\p{L}]+)){0,3}) (vor|hinter) der Kreuzung für den Kf[Zz]-Verkehr gesperrt \(Einbahnstraße\)$/u)
  if(oneWay){
    const before=oneWay[2]==='vor'
    return t('Closed to motor vehicles towards '+oneWay[1]+(before?' before':' after')+' the junction (one-way street)','',
      oneWay[1]+' 방면 교차로 '+(before?'전':'후')+' 자동차 통제 (일방통행)')
  }
  const month=part.match(/^[Ii]m Anschluss folgen weitere Arbeiten bis ([\p{L}]+) (\d{4})$/u)
  if(month){
    const index=months.indexOf(month[1])
    if(index>=0)return t('Further works until '+monthNames[index]+' '+month[2],'',month[2]+'년 '+(index+1)+'월까지 추가 공사 예정')
  }
  const works=part.match(/^[Ii]m Anschluss folgen weitere Arbeiten \(?bis (Anfang|Mitte|Ende) (\d{4})\)?$/)
  if(works){
    const when=works[1]==='Anfang'?t('early ','','초'):works[1]==='Mitte'?t('mid-','','중반'):t('late ','','말')
    return t('Further works until '+when+works[2],'',works[2]+'년 '+when+'까지 추가 공사 예정')
  }
  const nights=part.match(/^in den werktäglichen Nächten \(Mo\/Di, Di\/Mi, Mi\/Do, Do\/Fr,?\) jeweils von ca\. (\d{2}:\d{2}) Uhr - ca\. (\d{2}:\d{2}) Uhr$/)
  if(nights)return t('Monday through Thursday nights, approx. '+nights[1]+' to '+nights[2]+' the next day','',
    '월요일부터 목요일까지 매일 밤 약 '+nights[1]+'부터 다음 날 약 '+nights[2]+'까지')
  const rule=named.find(([re])=>re.test(part))
  if(rule)return part.replace(rule[0],rule[language==='en'?1:2])
}


// Capture names and numbers only in complete traffic phrases. Any
// unmatched qualification sends the whole field through the usual fallback.
function roadPhrase(part:string){
  const literal=phrases.find(([pattern])=>pattern.test(part))
  if(literal)return literal[language==='en'?1:2]
  const turn=part.match(/^(?:Das Abbiegen in (?:die|den) ([-\p{L}]+) ist nicht möglich|Kein Abbiegen in (?:die|den) ([-\p{L}]+) möglich)$/iu)
  if(turn){
    const street=turn[1]||turn[2]
    return t('No turn into '+street,'',street+' 방면 회전 금지')
  }
  const access=part.match(/^Die Einfahrt von (?:der|dem) ([-\p{L}]+) auf (?:die|den) ([-\p{L}]+) ist nicht möglich( \(jeweils Einbahnstraßenregelung\))?$/iu)
  if(access){
    const [,from,to,oneWay]=access
    return t('No entry from '+from+' onto '+to+(oneWay?' (one-way restrictions)':''),'',
      from+'에서 '+to+' 진입 금지'+(oneWay?' (각각 일방통행)':''))
  }
  const limit=part.match(/^Gewichtsbeschränkung auf (\d+(?:[.,]\d+)?) t$/i)
  if(limit)return t('Weight limit '+limit[1]+' t','','중량 제한 '+limit[1]+' t')
  const speed=part.match(/^Geschwindigkeit auf (\d+) km\/h reduziert$/i)
  if(speed)return t('Speed limit reduced to '+speed[1]+' km/h','','제한 속도 '+speed[1]+' km/h로 하향')
  const link=part.match(/^Anbindung ([-\p{L}]+) gesperrt$/iu)
  if(link)return t('Connection to '+link[1]+' closed','',link[1]+' 연결로 통제')
  return trafficRule(part)
}

function clauses(value:string){
  return value.trim().replace(/\.$/,'').split(/,\s+(?!Rad-|[A-Z][a-z]\/[A-Z][a-z])|(?<!\bca|\bNr|\bRi)\.\s+/)
}

// VIZ may use the full closure category for a specific mode of travel.
// Only narrow the label when an entire clause identifies that mode.
export function closureLabel(value:string){
  const details=clauses(value)
  if(details.some(s=>/^in den werktäglichen Nächten/i.test(s)))return t('Night closure','Nachts gesperrt','야간 통제')
  if(details.some(s=>/^Vollsperrung für (?:den Kfz-, Rad- und Fußverkehr|Fuß-, Rad- und Kfz-Verkehr)$/i.test(s)))
    return t('Closed to all traffic','Vollsperrung für alle','모든 통행 금지')
  if(details.some(s=>/^Vollsperrung für den Kfz- und Radverkehr$/i.test(s)))
    return t('No motor vehicles or bicycles','Kfz und Fahrräder gesperrt','자동차와 자전거 통제')
  if(details.some(s=>/^(?:Vollsperrungs? für (?:den )?Kfz-Verkehr(?: gesperrt)?|für (?:den )?Kfz-Verkehr voll gesperrt)$/i.test(s)))
    return t('No motor vehicles','Für Kfz gesperrt','자동차 통제')
  if(details.some(s=>/^Einfahrt gesperrt$/i.test(s)))return t('Entrance closed','Einfahrt gesperrt','진입로 통제')
  return !value||value.match(/^Vollsperrung\.?$/i)?t('Full closure','Vollsperrung','전면 통제'):t('Road restriction','Sperrung','통행 제한')
}

export function roadWorks(value:string) {
  if(language==='de'||!value)return
  // Protect abbreviations, grouped vehicles and overnight schedules.
  // Never silently omit the unsupported part of a notice.
  if(value.length>800)return
  const parts=clauses(value)
  const translated=parts.map(part=>roadPhrase(part.trim()))
  if(translated.every(Boolean))return translated.join('. ')
}
