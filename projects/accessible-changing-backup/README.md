# WC mit Wickeltisch · Berlin-Mitte

**Unterwegs mit Rollstuhl und Kind** · [Karte öffnen](index.html), geplanten Stopp wählen und „Karte drucken“ anklicken. Als Ersatz zählt ein weiteres WC in Mitte bis 500 m Luftlinie, das laut Verzeichnis barrierefrei ist und einen Wickeltisch hat. Weg, Zugang, Öffnung und Betrieb bitte vorab prüfen. [App „Berliner Toilette“](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-toiletten/app-berliner-toilette/)

바로 인쇄할 A4 카드 두 장을 준비했다. 점선을 따라 오려 쓸 수 있다. 2026-11-23 기준 베를린시 자료를 2026-12-12에 읽은 결과다. 시설별 최종 점검일은 제공되지 않는다.

| 계획한 곳 A | 대안 B | 두 지점의 직선거리 | 각 시설의 요금 표기 |
|---|---|---:|---|
| [Singer Straße (PDF)](singer.pdf) | Weydemeyerstraße | 약 481 m | 0,00 € |
| [Stralsunder Str. (PDF)](stralsunder.pdf) | Swinemünder Str. | 약 313 m | 0,50 € · Karte/App |

두 쌍 모두 원자료에는 `24h`로 기재돼 있다. 현재 개방 여부, 교환대 작동, 휠체어 접근 가능 여부, 경로와 이동 거리는 확인하지 않았다. 위치 오차, 계단과 우회로가 있을 수 있다. 출발 전 앱에서 운영 상태를 확인하고 경로와 출입 조건은 별도로 확인한다.

## 실행과 사용

이 폴더의 파일을 함께 두고 브라우저에서 `index.html`을 연다. 서버, 설치, 위치 권한, API 키가 필요 없다. 외부 링크를 열 때만 인터넷이 필요하다. 저장소 루트에서 macOS로 열려면 아래 명령을 사용한다.

```sh
cd projects/accessible-changing-backup
open index.html
```

1. **Geplanter Stopp**에서 방문할 곳을 고른다. 대안이 있는 곳이 먼저 나오며 첫 화면은 Singer Straße 예시다. 내 위치를 사용하지 않는다. 반대쪽을 고르면 A와 B가 바뀐다.
2. **Karte drucken**으로 A4에 인쇄하거나 PDF로 저장한다. 브라우저 머리글과 바닥글을 끄면 로컬 파일 경로가 인쇄되지 않는다. [데스크톱 화면](preview.png)과 [모바일 화면](mobile.png)은 공식 자료를 사용한 캡처다.
3. **Dubliner Str.**를 고르면 반경 안에 두 번째 후보가 없어 **Einzelstopp drucken**으로 A와 대안 없음 안내만 인쇄한다. **Kein Stopp gewählt**는 미선택 상태로 인쇄 버튼을 끈다. 데이터가 없을 때는 로드 실패를 표시한다.
4. **Welche WCs zählen?**에서 제외 이유를 확인한다. **Demo**를 켜면 합성 자료만 표시한다. 실제 장소로 사용하지 않도록 인쇄물에도 표시한다.

### 판정 범위

- `bezirk=Mitte`, `barrierefrei=ja`, `wickeltisch=ja`가 모두 필요하다. `barrierearm=ja`만 있거나 `barrierefrei`가 `zum Teil`, `nein`, 미상이면 제외한다. 두 접근성 필드가 모두 `ja`인 경우 포함한다.
- EPSG:25833 미터 좌표로 A에서 다른 지점까지 직선거리를 계산한다. 같은 ID, 같은 장소명, 같은 좌표는 제외한다. 반올림 전 500 m 이내에서 가장 가까운 B를 한 곳만 표시하며 동률이면 작은 `fid`를 쓴다. 구 경계 너머는 조사하지 않는다. 대안 없음은 이 자료와 조건 안에서만 유효하다.
- 시간, 요금과 결제 수단은 원자료를 따른다. 시간과 요금의 결측은 각각 `unbekannt`로 표시하며 0유로와 구별한다. 운영 중인지 추론하지 않는다.
- 수집 후 30일 또는 자료 갱신 후 365일 중 먼저 지난 시점부터 **Daten veraltet**를 표시한다. 이는 이 도구가 정한 재확인 기준이다. 기기 날짜는 베를린 시간으로 읽는다. 잘못되거나 미래인 날짜는 경고한다. 저장한 PDF와 종이는 갱신되지 않으므로 이번 판은 **2027-01-11 이후 재확인**한다. 그 전에도 실제 이용 조건은 매번 확인해야 한다.

## 공식 자료와 재사용

2026-12-12에 [베를린 데이터 등록부](https://datenregister.berlin.de/api/3/action/package_show?id=offentliche-toiletten-wfs-ad2c0c24)와 [Öffentliche Toiletten WFS 2.0](https://gdi.berlin.de/services/wfs/toiletten?service=WFS&version=2.0.0&request=GetFeature&typeNames=toiletten:toiletten&count=600&outputFormat=application/json)을 확인했다. 제공자는 Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin이다. 등록부의 `date_updated`는 2026-11-23, 메타데이터 수정일은 2026-12-07이다. `mitte.js`의 수집일은 WFS 응답의 UTC `timeStamp`에서 가져온다.

[데이터 라이선스 DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0)은 복제, 가공, 인쇄와 재사용을 허용한다. 출처를 추적할 수 있게 표기했다. `mitte.js`에는 Mitte의 교환대 표시 16건에서 식별자와 위치, 접근성 두 필드, 교환대, 시간, 요금, 결제 수단, 좌표만 담았다. 전체 응답, 연락처, 앱 자료는 보관하지 않는다. 등록부 설명은 최소 연 1회 갱신과 위치 오차 가능성을 명시한다.

[베를린시 앱 안내](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-toiletten/app-berliner-toilette/)에는 운영 상태와 요금, 접근성, 교환대, 길 안내가 명시돼 있다. 이 파일의 용도는 미리 두 곳을 골라 종이로 가져가는 것이다. 앱 설치나 상태 조회 없이 공식 WFS 필터를 비교 기준으로 사용했다.

## 확인 기록 · 2026-12-12

### 관측한 공식 표본

`node check.mjs`는 등록부 1회와 WFS 1페이지(최대 600건)를 읽는다. 원본에서 세 필드를 직접 필터링한 ID 목록과 카드 후보를 비교한다. 이어 원본 좌표의 거리 제곱을 정렬한 결과를 카드의 최근접 계산과 대조한다. 마지막으로 번들에 저장한 갱신일과 필드 전체를 비교한다. 조회한 날짜만 달라진 경우는 허용한다.

- WFS의 일치·반환·실제 배열 크기는 모두 537건이다. 베를린 전체 125건이 두 조건을 충족했다. Mitte의 교환대 표시 16건 중 13건이 남았다. Alexanderplatz 1(`fid=2`)은 `barrierearm=ja`지만 `barrierefrei=nein`이다. Rathausstr.와 Maxstraße도 제외했다.
- 필터 결과와 후보 13건이 일치했다. 13곳에서 각각 시작해 대안 4건과 대안 없음 9건이 원본 계산과 모두 일치했다. 101 ↔ 941은 313.26 m, 6217 ↔ 6218은 480.91 m다. Edinburger–Dubliner는 약 504 m라 제외됐다. 보관한 16건도 다시 조회한 원본과 일치했다.
- 비교는 같은 자료의 판정 재현을 확인한다. 현장 검증, 실제 보행·휠체어 이동 거리, 현재 운영 상태, 앱과의 사용 시간 비교, 사용자 조사, 종이 출력 및 보조기기 검증은 하지 않았다. 10개 계획을 앱과 비교해 20% 이상 시간을 줄이는지는 미측정이다. 오포함이 한 건이라도 발견되거나 이 기준에 못 미치면 확대를 중단하고 재검토한다.

### 합성 예시

`demo.js`의 가상 5곳과 좌표, 시간, 요금, 2024년 날짜는 직접 만든 테스트 값이다. Beispielplatz A → Musterbogen B는 300 m이며 B의 시간과 요금은 미상이다. Testufer C는 가까운 두 후보가 부분 접근 또는 미상이므로 대안이 없다. 오래된 날짜 경고가 화면과 인쇄물에 표시된다.

### 재현 명령

프로젝트 폴더에서 실행한다. 아래 검증은 Node.js 25.6.1에서 수행했다. 첫 명령은 외부 패키지와 네트워크가 필요 없다. 두 번째 명령만 공식 서버를 조회한다.

```sh
node --test planner.test.mjs
node check.mjs
```

9개 테스트가 통과했다. 접근성 조건, 미선택, 합성 쌍, 경계값, 중복 및 동률, 날짜, 필드 추출, 불완전한 응답 거부, 공식 두 쌍 회귀를 확인한다.

브라우저 검증은 선택 사항이다. 이 Mac의 기존 Playwright 1.66.0 캐시와 Chromium 160.0.8195.19, Poppler 26.02.0의 `pdfinfo`, `pdftotext`를 사용했다. 다른 환경에서는 로컬 Playwright가 이미 해석되면 `NODE_PATH` 설정을 생략한다.

```sh
export NODE_PATH="$HOME/.npm/_npx/e41f203b7505f1fb/node_modules" TMPDIR="$PWD"
node smoke.cjs --save
pdfinfo singer.pdf
pdfinfo stralsunder.pdf
pdftotext -layout stralsunder.pdf -
pdfinfo -url singer.pdf
```

`node smoke.cjs`만 실행하면 결과 파일을 저장하지 않는다. `--save`는 위 PDF 2장과 캡처 2장을 이 폴더에 다시 쓴다. 오프라인 브라우저에서 공식 후보 13곳, 선택 해제, 합성 후보 2곳을 선택했고 외부 요청은 0건이었다. 두 쌍, 단일 후보, 미선택, 합성 예시의 인쇄 결과 5건이 모두 A4 한 페이지였다. 미선택은 브라우저 자체 인쇄에서도 이전 장소를 노출하지 않았다. PDF 본문과 링크를 확인했다. 인쇄 버튼 호출은 가로채서 확인하고 실제 PDF 생성은 Chromium 인쇄 기능을 사용했다.

## 갱신

관리자는 사용 전과 월 1회 `node check.mjs`로 라이선스, 형식과 값 변경을 확인한다. 시간 초과, 잘린 응답, 식별자·좌표계·필드 이상, 라이선스 변경 또는 비교 실패 시 기존 자료를 최신으로 간주하지 않는다. 원인을 검토한 뒤에만 다음 명령으로 다시 수집한다. 이번 판도 같은 명령으로 생성했다.

```sh
node check.mjs --write
```

`--write`는 검증한 자료로 `mitte.js`를 교체한다. 변경된 후보와 날짜를 직접 확인한 뒤 회귀 기대값과 이 문서를 정정하고, 테스트와 대조 및 PDF 생성을 반복한다. 원본이 600건을 넘으면 전체 페이지 수집을 검토하기 전까지 갱신을 중단한다.

### 작업 범위 확인 · 2026-12-12

이 작업 폴더의 저장소 루트에서 아래 명령으로 확인했다. 추적 파일 변경과 스테이징된 변경은 모두 0건이었다. 새 파일 14개는 전부 `projects/accessible-changing-backup/` 안에 있었다.

```sh
GIT_OPTIONAL_LOCKS=0 git diff --stat
GIT_OPTIONAL_LOCKS=0 git diff --cached --stat
GIT_OPTIONAL_LOCKS=0 git status --short --branch --untracked-files=all
```

The listed €0.50 is the standard fee. The city [explains the Euro toilet key exemption](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-toiletten/fragen-und-antworten/) for people with disabilities who depend on accessible toilets at Berliner Toiletten. This guidance is shown for the two verified Wall sites in the Stralsunder example.
