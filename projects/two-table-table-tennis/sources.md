# AB09 자료와 대조 기록

**조회일 2026-12-12 · Berlin, Steglitz-Zehlendorf**. 아래는 공식 발행물을 대조한 결과입니다. 현장 실사나 서로 독립된 기관의 확인은 없습니다. [가상 예시](demo.js)는 집계에 포함하지 않았습니다.

## 자료와 재사용

- Bezirksamt Steglitz-Zehlendorf, Fachbereich Grünflächen의 [Öffentliche Spielplätze 등록 정보](https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindebasteglitzzehle_a57042167a9f08db2530f48a5faf4e1c_lesearchspielplaetze)에서 `date_updated`는 2025-05-20, `metadata_modified`는 2026-07-20, 라이선스는 `cc-zero`입니다. 등록된 [JSON](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/simple-search-spielplaetze/index.php/index/all.json?q=)에서 선택한 장소의 ID, 이름과 위치 단서, 우편번호, 대수 및 아이콘 유무를 사용했습니다. [등록부의 이용 조건](https://opendefinition.org/licenses/cc-zero/)과 [CC0 설명](https://creativecommons.org/publicdomain/zero/1.0/)을 참고하세요. 연락처와 원본 파일은 저장하지 않았습니다.
- 같은 구청의 [야외 탁구대 목록](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92680.php)과 [놀이터 목록](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92681.php)의 HTML `dcterms.date`는 모두 2026-10-06입니다. [공사 안내](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.1641381.php) 원문의 날짜는 2026-12-11입니다. 발행물 날짜로 개별 시설의 최근 점검일을 알 수 없습니다.
- 웹페이지에 JSON의 CC0를 적용하지 않았습니다. HTML 표, 사진, 아이콘, 안내문을 배포하지 않습니다. 링크와 직접 계산한 비교 결과만 남깁니다. 그림과 가상 장소는 이 프로젝트에서 만들었습니다.

## 동네별 대조

**질문**　8명이 한 장소에서 두 경기를 동시에 진행하고, 필요하면 같은 동네의 다른 한 장소로 옮길 수 있도록 대수가 명시된 두 곳을 찾을 수 있는가?

구청 탁구대 표에서 동네별 전체 행과 2대 이상 행을 세고, 놀이터 JSON과 대조한 뒤 남은 후보로 같은 질문을 반복했습니다. 수량 미기재는 0으로 계산하지 않고 기준 충족을 보류했습니다. 각 동네 링크는 구청 표의 해당 절입니다.

| 동네 | 표 전체 행 | 표에서 ≥2대 | 대조 후 후보 | 첫 장소 → 예비 장소 (각 대수) | 두 곳 판정 |
| --- | ---: | ---: | ---: | --- | --- |
| [Dahlem](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92680.php#Dahlem) | 4 | 2 | 2 | Stewardstraße (2) → Triestpark, Faradayweg (2) | 양쪽 충족 |
| [Lankwitz](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92680.php#Lankwitz) | 8 | 1 | 1 | Gemeindepark Lankwitz (2) → 미확인 | 양쪽 실패 |
| [Lichterfelde](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92680.php#Lichterfelde) | 16 | 7 | 6 | Curtiusstraße 14 (2) → Platz der US-Berlin-Brigade (2) | 양쪽 충족 |
| [Steglitz](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92680.php#Steglitz) | 22 | 9 | 5 | Külzer Straße 3 (2) → Lenbachstraße 10 (2) | 양쪽 충족 |
| [Zehlendorf](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92680.php#Zehlendorf) | 17 | 8 | 6 | Breitensteinweg (3) → Nieritzweg (2) | 양쪽 충족 |
| 합계 | 67 | 27 | 20 | 8명 기준 | 각각 4/5 |

**범위**　Dahlem 예시, 대조할 후보가 여러 곳인 세 동네, 한 곳만 남는 Lankwitz를 의도적으로 선정했습니다. 전체 구의 성공률을 추정할 수 없습니다. 나머지 Nikolassee, Schlachtensee, Wannsee도 각각 JSON에서 2대 이상인 곳이 최대 한 곳이므로, 같은 두 장소 조건을 구 전체 8개 동네에 적용하면 최대 4/8입니다.

**분모**　JSON 138건 중 2대 이상인 곳은 26곳입니다. 일반 놀이터 25곳, 유아 전용 1곳이며 3대 이상은 1곳입니다. 26곳 중 Nikolassee 1곳을 뺀 대상 동네 25곳에 Rosengarten과 Ramsteinweg를 더해 JSON 27건을 검토했습니다. 표의 2대 이상 27행과 수가 우연히 같습니다. 표에만 있는 청소년 시설 등은 후보로 추가하지 않았습니다.

### 차이가 생긴 이유

- [Dahlem 놀이터 목록](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92681.php#Dahlem)과 탁구대 표의 Faradayweg 행은 각각 Thielpark와 Triestpark로 적혀 있습니다. 두 지도 링크가 동일한 Thielallee 61을 가리키고 JSON 34번은 두 이름 및 Faradayweg를 함께 담고 있어 한 장소로 보았습니다. 다른 구역이나 정확한 출입구로 확대 해석하지 않습니다. 28번 Stewardstraße에만 두 후보 중 JSON 휠체어 표시가 있습니다.
- Lankwitz의 Beethovenstraße 34는 표의 대수 칸이 비어 있습니다. Lichterfelde의 187번은 JSON의 14b와 탁구대 표의 14a가 달라 제외했습니다.
- Steglitz에서 Bäkepark Rosengarten(238)은 JSON 1대와 표 2대, Stadtpark Spielgarten(310)은 2대와 3대로 다릅니다. 둘 다 기준 이상인 310도 제외했습니다. Georg-von-Siemens-Park(259)는 JSON 2대와 표 1대로 충돌합니다. 이곳은 표의 9행에는 이미 포함되지 않습니다. Ruth-Andreas-Friedrich-Park(295)는 유아 전용으로 분류됐고, Harry-Bresslau-Park(265)는 [부분 폐쇄 공지](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.1641381.php#Harry-Breslau-Park)가 탁구대에 미치는 영향이 불확실해 보류했습니다.
- Zehlendorf의 Ramsteinweg(400)는 JSON 대수와 유형이 비어 있고, Brittendorfer Weg의 청소년 시설은 해당 JSON 근거가 없습니다. [Krumme Lanke의 놀이터 목록](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92681.php#Zehlendorf)에 접근성 표시가 있으나 JSON 382번은 공란이어서 화면에 두 정보를 구분했습니다.

## 이용 규칙과 미확인 사항

[구청의 유형 설명](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.92681.php#anlagenart)에서 유아 전용은 6세 미만, 일반 놀이터는 특히 6세 초과 14세 미만을 고려한 설계입니다. [베를린시 놀이터 안내](https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/kinderspielplaetze/oeffentliche-und-private-spielplaetze/)는 일반 놀이터를 어린이와 청소년 중심으로 설명합니다. 이 설계 설명만으로 성인 8명의 단체 이용이 허용되거나 금지된다고 판단할 수 없습니다. [지정 목적에 따른 이용 원칙](https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/oeffentliche-gruen-und-erholungsanlagen/besondere-nutzungen/)과 [현장 표지에 관한 설명](https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/oeffentliche-gruen-und-erholungsanlagen/gruenanlagengesetz/)을 따르세요. 표지판에 모든 규칙이 적히지는 않습니다.

[공사 안내](https://www.berlin.de/ba-steglitz-zehlendorf/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/gruenflaechen/spiel-und-sportplaetze/artikel.1641381.php)의 검색 캐시에는 Stewardstraße 트램펄린과 Thielpark/Faradayweg 일부 구역 공지가 있었습니다. 12월 11일자 원문에는 Hampsteadstraße, Harry-Breslau-Park, Heinrich-Laehr-Park 세 항목만 확인했습니다. 예전 항목이 사라진 이유와 재개방 여부는 모릅니다. 연령, 시간, 공사, 실제 접근과 탁구대 상태는 현장에서 다시 확인해야 합니다. 점유 여부, 예약, 동선, 주민의 선택 시간이나 만족도는 측정하지 않았습니다.

## 갱신

1. 담당자는 분기마다, 공사 안내 변경 시 또는 실제 모임 전 `node check.mjs`로 확인합니다. 한 번에 5개 고정 URL을 각 1회, 요청당 10초·500,000바이트 한도로 읽습니다. 원문과 연락처를 파일로 저장하지 않습니다.
2. 등록부 조건과 날짜, JSON 식별자와 수량·유형·비고, 표의 동네별 행 수와 수량, 공사 항목을 검사합니다. 예외 이름은 직접 검토한 대응표를 씁니다. HTML 구조 변경이나 오류가 있으면 원문부터 다시 확인합니다. 검사는 단순한 표 구조에 의존하며 모든 안내문 변경을 탐지하지 못합니다.
3. 별칭·지도 링크, 주소 단서, 공사 본문과 새 제한, 접근성 차이, 이용 규칙은 수동 대조합니다. 불일치가 남으면 후보로 올리지 않습니다. [observed.js](observed.js)의 마지막 두 칸은 수량 대조 결과와 유형·폐쇄 검토 결과입니다. `match`와 `general`을 모두 확인한 경우만 수량 기준을 적용합니다.
4. 확인된 변경만 자료와 날짜, 기대 결과, 화면에 반영한 뒤 [검증](README.md#검증)을 반복합니다. 5개 동네 중 3곳 이상에서 두 장소를 찾지 못하거나 규칙상 이용이 불가능하면 해당 용도의 추천을 중단합니다.
