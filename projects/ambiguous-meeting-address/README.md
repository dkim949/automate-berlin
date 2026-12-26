# Treffpunkt Berlin · 모임 주소 중복 확인 (AB28)

**Ist die Adresse eindeutig?** Öffne [index.html](index.html) im Browser. Wähle für einen öffentlichen Treffpunkt **Berlin · WFS**, gib Straße und Hausnummer ein und klicke auf **Prüfen**. Frage bei mehreren Treffern nach PLZ, Ortsteil und Hausnummernzusatz. Bitte keine Privatadressen eingeben.

같은 도로명과 번지가 베를린 여러 곳에 있을 때 초대 전에 장소에 확인할 정보를 보여 준다. 후보를 미리 선택하지 않는다. 한 건만 남아도 주소 표기와 입구는 주최자가 확인해야 한다. 초대 생성, 전송, 게시 기능은 없다.

## 실행과 사용

현재 브라우저에서 이 폴더의 `index.html`을 직접 연다. 서버, 패키지 설치, 계정, API 키가 필요 없다. macOS에서는 저장소 루트에서 다음과 같이 실행할 수 있다.

```sh
cd projects/ambiguous-meeting-address
open index.html
```

- **Offline-Demo**가 기본이다. [직접 만든 가상 주소 9건](demo.js)만 사용한다. Wolkenbrückstraße 36의 세 후보 중 장소에서 알려 준 PLZ가 12472라면 해당 행의 **Mit PLZ prüfen**을 누른다. 한 건으로 좁혀지고 36A와 36B는 별도 번호로 표시된다. Am Möwenbogen 8은 13584를 넣어도 두 곳이다. 이때는 Ortsteil을 물어본다. [데스크톱 화면](demo.png)과 [모바일 화면](demo-mobile.png)은 모두 가상 예시다.
- **Berlin · WFS**에서 **Beispiel laden**을 누르면 공개 검증 예시 Hauptstraße 36이 입력된다. **Prüfen**으로 조회하고 PLZ와 Ortsteil, Bezirk를 비교한다. 접미사까지 확인하려면 PLZ를 비우고 36 A로 다시 조회한다. 다른 공개 모임 장소도 같은 방식으로 확인할 수 있다.
- PLZ가 맞지 않아도 필터를 임의로 풀지 않는다. 잘못 입력했다면 직접 수정하거나 지우고 다시 확인한다. 입력이 바뀌면 이전 결과를 숨긴다.

## 대조 기준과 개인정보

- 도로명은 Unicode NFC, 대소문자, 연속 공백, 하이픈·아포스트로피 변형, `ß/ss`, `ä/ae`, `ö/oe`, `ü/ue`, `Str./Str/Straße`를 정규화한다. 철자가 다르지만 같은 키가 된 주소도 원래 표기를 모두 보여 준다. 오타 추정이나 부분 일치는 하지 않는다.
- 번지는 1–999의 숫자 최대 세 자리와 선택적 영문자 한 자리를 받는다. `36 a`와 `36A`는 같고 `36`과 `36A`는 다르다. 범위, 분수, 복합 접미사는 거절한다. PLZ는 빈칸 또는 숫자 다섯 자리다. 같은 PLZ도 여러 주소 지점을 가질 수 있다.
- 오프라인 모드의 입력은 외부로 보내지 않는다. 실조회에서는 [주소 WFS](https://gdi.berlin.de/services/wfs/adressen_berlin?service=WFS&request=GetCapabilities)로 **번지 끝 두 자리**를 공유하는 번호 묶음을 요청한다. 예를 들어 36과 136은 같은 `hnr IN (36,136,…,936)` 요청을 쓴다. 도로명, 접미사, PLZ, 정확한 후보 비교는 브라우저 안에 남는다. 짧은 번지는 이 두 자리로 추측할 수 있고 제공자는 요청과 IP를 볼 수 있다. 공개 장소 전용으로 사용한다.
- 앱은 전체 주소를 URL, 로그, 브라우저 저장소에 기록하지 않는다. 추적 코드가 없다. 탭에서 마지막 한 번지의 결과를 최대 5분간 재사용한다. 모드를 바꾸거나 새로 열면 이 결과를 비우고 다음 확인 때 다시 조회한다. 출처 링크는 직접 열 때만 해당 사이트에 접속한다.

## 출처와 범위

2026-12-12에 [Berlin Open Data](https://daten.berlin.de/datensaetze/adressen-berlin-wfs-634ab8ba)와 [등록부 메타데이터](https://datenregister.berlin.de/api/3/action/package_show?id=adressen-berlin-wfs-634ab8ba)를 확인했다. Amt für Statistik Berlin-Brandenburg가 제공하는 **Adressen Berlin – WFS**의 자료 갱신일은 2026-06-30이었다. [Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0)은 상업적·비상업적 이용과 변경, 재배포를 조건 없이 허용한다. 출처는 검증을 위해 표시한다. 공식 원본 응답, 좌표, 연락처는 포함하지 않았다.

WFS 2.0.0 GetFeature에서 `str_name`, `hnr`, `hnr_zusatz`, `plz`, `bez_name`, `ort_name`을 읽는다. `hnr_zusatz`가 명시적으로 null일 때만 일반 번지로 본다. 서버에서 null을 필터링하지 않는다.

- 실조회는 한 번에 최대 15,000건, 20초로 제한한다. 전체 건수와 반환 건수가 다르거나 다음 페이지, 중복 ID, 필수 속성 누락 등이 있으면 후보를 제시하지 않는다. 일부 데이터만 보고 한 곳으로 단정하는 일을 막기 위해서다.
- 정상 빈 응답, 정확한 일치 없음, PLZ 불일치, 서비스 오류를 구분한다. 연결 차단, CORS 제한, 시간 초과, HTTP 오류, XML 예외가 나면 가상 자료로 대체하지 않는다. 이때는 장소에 직접 확인한다.
- WFS의 주소 지점은 실제 모임, 입구, 접근 경로를 보증하지 않는다. 자료 시점과 다른 지도 서비스의 갱신 시점이 다를 수 있다.

## 재현과 확인 기록

아래 명령은 프로젝트 폴더에서 실행했다. 2026-12-12 기준 Node.js v25.6.1을 사용했다. 앞의 세 검사는 Node 내장 기능만 사용하며 `check.cjs`만 네트워크가 필요하다.

```sh
for file in *.js *.cjs; do node --check "$file" || exit 1; done
node --test address.test.cjs
node check.cjs
```

| 검사 | 확인한 결과 |
| --- | --- |
| 문법과 오프라인 테스트 | JS 6개 파일 문법 통과. 50/50 통과. 가상 주소 대조 20건, 잘못된 입력 8건, 나머지 22건은 표기 충돌·접미사 안내·요청 범위·응답 검증 등이다. |
| [공식 공개 예시 GET](https://gdi.berlin.de/services/wfs/adressen_berlin?service=WFS&version=2.0.0&request=GetFeature&typeNames=adressen_berlin:adressen_berlin&count=24&CQL_FILTER=str_name%3D%27Hauptstra%C3%9Fe%27%20AND%20hnr%3D36&outputFormat=application/json) | 고정 도로명과 번지로 최대 24건 요청. 응답 시각 2026-12-12 21:30:05 UTC. 전체 13건 중 접미사 없는 36번은 6건과 서로 다른 PLZ 6개(10317, 10827, 13055, 13158, 13159, 13591). 접미사 있는 7건 중 36A는 2건. |
| 실제 브라우저 조회 | 끝자리 36 묶음 4,390/4,390건을 GET 한 번으로 받아 대조했다. 아래 실조회 시나리오에서 PLZ와 접미사 변경은 추가 요청 0건이었다. |

선택 사항인 브라우저 검사는 기존 Playwright 1.66.0과 Chromium을 사용했다. Playwright를 바로 불러올 수 있으면 아래 명령의 `NODE_PATH` 부분을 생략한다. 여기에 적은 경로는 검증한 Mac의 기존 캐시다.

```sh
NODE_PATH="$HOME/.npm/_npx/e41f203b7505f1fb/node_modules" node smoke.cjs
NODE_PATH="$HOME/.npm/_npx/e41f203b7505f1fb/node_modules" node smoke.cjs --live
```

- 첫 명령의 3개 시나리오가 통과했다. 390px 화면에서 오프라인 3곳 → PLZ로 1곳 → 접미사 변경 → 불일치 → 같은 PLZ 2곳과 잘못된 입력까지 외부 요청이 없었다. 별도로 빈 응답·잘린 응답·HTTP 503과 편집 후 늦게 도착한 응답을 모의 처리했다.
- 두 번째 명령은 위 검사와 함께 1200px 화면에서 실조회까지 총 4개 시나리오가 통과했다. HAUPTSTR. 36의 6곳에서 자동 선택 없이 10827을 눌러 Schöneberg를 확인했다. 36A로 변경하면 0곳, PLZ를 지우면 2곳, 13591을 누르면 Staaken 1곳이 남았다. 화면 폭은 Chromium에서 모의 설정했다.

작업 범위도 저장소 루트에서 확인했다. 2026-12-12에 `git --no-optional-locks diff --stat HEAD --`의 출력은 비어 있었다. `git --no-optional-locks status --short --branch --untracked-files=all`에는 이 프로젝트 안의 새 파일 11개만 표시됐다. 스테이징이나 커밋은 하지 않았다.

## 유지보수와 미검증 항목

월 1회 출처·이용 조건·필드·건수 제한을 점검하고 위 검사를 반복한다. 공개 예시의 수치가 바뀌면 원자료와 스키마부터 확인한다. 기대 건수는 검증 스크립트에만 있다. 잘못된 단일 일치가 한 건이라도 발견되면 해당 규칙 사용을 중단하고 회귀 예시를 추가한다.

베를린 전역의 모든 번지, 실제 휴대전화, 다른 브라우저, 장기 가용성, 실제 초대 오류 감소와 일반 지도 검색 대비 추가 효용은 측정하지 않았다. 다음 판단 기준은 공개 장소 예시에서 지도 검색이 놓친 중복을 더 찾아내는지다. 추가 효용이 없다면 확대하지 않는다.
