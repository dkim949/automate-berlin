"""Conservative templates for elliptical headlines and local vocabulary."""

import json
import re
from pathlib import Path

NAMES = json.loads((Path(__file__).resolve().parents[1] / "src/explore/place-names.json").read_text(encoding="utf-8"))
AREA = re.compile(r"(?<![\w-])(?:" + "|".join(re.escape(s) for s in sorted(NAMES, key=len, reverse=True)) + r")(?![\w-])")

TERMS = {
    "Schuss": ("shot fired", "총격"),
    "Haustür": ("front door", "현관문"),
    "Abgeordnetenbüro": ("representative’s office", "의원 사무실"),
    "beschmiert": ("defaced", "낙서 피해"),
    "Motorroller": ("motor scooter", "스쿠터"),
    "Verkehrsunfall": ("traffic collision", "교통사고"),
    "Pyrotechnikverbotsbereiche": ("fireworks exclusion zones", "불꽃놀이 금지 구역"),
    "Waffen- und Messerverbot": ("ban on weapons and knives", "무기 및 흉기 소지 금지"),
    "zum Jahreswechsel": ("over New Year", "연말연시"),
    "Brandstiftung": ("arson", "방화"),
    "mutmaßlich": ("suspected", "혐의"),
    "Mutmaßliche Einbrecher": ("suspected burglars", "침입 절도 용의자들"),
    "festgenommen": ("arrested", "체포"),
    "Einbruch": ("break-in", "침입 절도"),
    "Rollerfahrer": ("scooter rider", "스쿠터 운전자"),
    "Lkw": ("truck", "트럭"),
    "fährt Seniorin an": ("hits an elderly woman", "고령 여성을 치다"),
    "Fensterscheiben": ("window panes", "유리창"),
    "Wahlkreisbüro": ("constituency office", "지역구 사무실"),
    "Kraftfahrzeugrennen": ("motor vehicle race", "자동차 경주"),
    "Messerstich": ("stab wound", "흉기 찔림"),
    "Reizstoff": ("irritant", "자극성 물질"),
    "Haftbefehl": ("arrest warrant", "체포 영장"),
    "Kammergericht": ("Berlin High Court", "베를린 고등법원"),
    "Verkehrsberuhigung": ("traffic calming", "차량 속도 저감"),
    "Straßenbäume": ("street trees", "가로수"),
    "Geschäftseinbruch": ("break-in at a business", "상가 침입 절도"),
    "Gewerbestandort": ("business district", "상업 지역"),
    "Solaranlage": ("solar installation", "태양광 발전 설비"),
    "Stadtwerke": ("municipal utility", "도시공사"),
    "Bezirksamt": ("district office", "구청"),
    "Senatsverwaltung": ("Senate Department", "베를린시 행정 부서"),
    "Bürgeramt": ("citizens’ office", "주민센터"),
    "Fahrbahn": ("carriageway", "차도"),
    "Fahrstreifen": ("lane", "차로"),
    "Baustellenampel": ("temporary traffic light", "공사장 임시 신호등"),
    "Vollsperrung": ("full closure", "전면 통제"),
    "Umleitung": ("diversion", "우회로"),
    "Glätte": ("slippery surfaces", "노면 미끄럼"),
    "Glatteis": ("ice", "노면 결빙"),
    "Frost": ("frost", "서리"),
    "Böen": ("gusts", "돌풍"),
}
STREET = re.compile(r"\b[A-ZÄÖÜ][\wÄÖÜäöüß-]+(?:straße|strasse|platz|allee|weg|brücke|damm|bahnhof)\b")
NUMERALS = "null eins zwei drei vier fünf sechs sieben acht neun zehn elf zwölf".split()
DRIVERS = {
    "Autofahrer": ("Car driver", "승용차 운전자"),
    "Lkw-Fahrer": ("Truck driver", "트럭 운전자"),
    "Pkw-Fahrer": ("Car driver", "승용차 운전자"),
    "Busfahrer": ("Bus driver", "버스 운전자"),
    "Radfahrer": ("Cyclist", "자전거 운전자"),
    "Rollerfahrer": ("Scooter rider", "스쿠터 운전자"),
    "Motorradfahrer": ("Motorcyclist", "오토바이 운전자"),
}
PEOPLE = {
    "Kind": ("a child", "어린이"),
    "Seniorin": ("an elderly woman", "고령 여성"),
    "Senior": ("an elderly man", "고령 남성"),
    "Fußgänger": ("a pedestrian", "보행자"),
    "Fußgängerin": ("a pedestrian", "여성 보행자"),
    "Radfahrer": ("a cyclist", "자전거 운전자"),
    "Jugendlicher": ("a teenager", "청소년"),
    "Jugendliche": ("a teenager", "청소년"),
    "Ehepaar": ("a married couple", "부부"),
    "Kinder": ("children", "어린이들"),
    "Jugendlichen": ("a teenager", "청소년"),
    "Frau": ("a woman", "여성"),
    "Mann": ("a man", "남성"),
}


def expand_numbers(text: str) -> str:
    """Preserve explicit counts in a form that is comparable across scripts."""
    units = r"jährig|monat(?:ig|lich)|wöchig|tägig|stündig|minütig"
    text = re.sub(r"\b(" + "|".join(NUMERALS[1:]) + r")(?=(?:" + units + r")\w*\b)",
                  lambda m: str(NUMERALS.index(m[0].lower())) + "-", text, flags=re.I)
    return re.sub(r"\b(" + "|".join(NUMERALS[2:]) + r")\b",
                  lambda m: str(NUMERALS.index(m[0].lower())), text, flags=re.I)


def template(text: str, language: str) -> str | None:
    """Only whole matches. Preserve qualifiers by declining any unmatched suffix."""
    def pick(en: str, ko: str) -> str:
        return ko if language == "ko" else en

    hit = re.fullmatch(r"(\S+) fährt (\S+) an", text)
    flee = re.fullmatch(r"(\S+) verletzt (?:bei Verkehrsunfall )?(\S+) und flüchtet", text)
    event = hit or flee
    if event and event[1] in DRIVERS and event[2] in PEOPLE:
        driver, operator = DRIVERS[event[1]]
        patient, victim = PEOPLE[event[2]]
        if hit:
            return pick(f"{driver} hits {patient}", f"{operator}, {victim} 치어")
        return pick(f"{driver} injures {patient} and flees", f"{operator}, {victim}에게 부상 입히고 도주")

    crash = re.fullmatch(r"(\d{1,2})-Jährig(?:er|e) bei Verkehrsunfall(?: mit (entwendetem|gestohlenem) (Motorroller|Auto|Fahrrad))? (schwer |leicht )?verletzt", text)
    if crash:
        vehicle = {"Motorroller": ("scooter", "스쿠터"), "Auto": ("car", "자동차"),
                   "Fahrrad": ("bicycle", "자전거")}.get(crash[3])
        severity = {"schwer ": ("seriously ", "중상"), "leicht ": ("slightly ", "경상")}.get(crash[4], ("", "부상"))
        en = " involving a stolen " + vehicle[0] if vehicle else ""
        ko = "도난 " + vehicle[1] + " 관련 " if vehicle else ""
        return pick(f"{crash[1]}-year-old {severity[0]}injured in traffic collision{en}",
                    f"{ko}교통사고로 {crash[1]}세 {severity[1]}")

    # German news headlines commonly omit the passive auxiliary. Do not
    # turn people subjected to abuse into the perpetrators of that abuse.
    abuse = re.fullmatch(
        r"(\S+) (homophob|fremdenfeindlich|rassistisch|antisemitisch|transphob) beleidigt"
        r"(?: und mit (Reizstoff besprüht|Elektroimpulsgerät bedroht|Messer bedroht))?", text)
    if abuse and abuse[1] in PEOPLE:
        subject, person = PEOPLE[abuse[1]]
        motive, kind = {
            "homophob": ("homophobic", "동성애 혐오"),
            "fremdenfeindlich": ("xenophobic", "외국인 혐오"),
            "rassistisch": ("racist", "인종차별"),
            "antisemitisch": ("antisemitic", "반유대주의"),
            "transphob": ("transphobic", "트랜스젠더 혐오"),
        }[abuse[2]]
        en, ko = {
            None: ("", " 피해"),
            "Reizstoff besprüht": (" and sprayed with an irritant", "에 이어 자극성 물질 분사 피해"),
            "Elektroimpulsgerät bedroht": (" and threatened with a stun gun", "과 전기충격기 위협 피해"),
            "Messer bedroht": (" and threatened with a knife", "과 흉기 위협 피해"),
        }[abuse[3]]
        who = re.sub(r"^an? ", "", subject).capitalize()
        return pick(f"{who} subjected to {motive} abuse{en}", f"{person}, {kind} 모욕{ko}")

    wound = re.fullmatch(r"(\S+) bei Auseinandersetzung durch Messerstich (schwer |leicht )?verletzt", text)
    if wound and wound[1] in PEOPLE:
        subject, person = PEOPLE[wound[1]]
        who = re.sub(r"^an? ", "", subject).capitalize()
        en, ko = {"schwer ": ("seriously ", "중상"), "leicht ": ("slightly ", "경상")}.get(wound[2], ("", "부상"))
        return pick(f"{who} {en}injured in stabbing during altercation", f"{person}, 다툼 중 흉기에 찔려 {ko}")

    injury = re.fullmatch(r"Mit (Messer|Schlagstock) und Reizstoff (schwer |leicht )?verletzt", text)
    if injury:
        en, ko = {"Messer": ("knife", "흉기"), "Schlagstock": ("baton", "경봉")}[injury[1]]
        severity = {"schwer ": ("Serious injuries", "중상"),
                    "leicht ": ("Minor injuries", "경상")}.get(injury[2], ("Injuries", "부상"))
        return pick(f"{severity[0]} from {en} and irritant", f"{ko}와 자극성 물질로 {severity[1]}")

    road = re.fullmatch(r"(Kleintransporter|Auto|Pkw|Lkw|Bus|Motorrad) kommt von (?:der )?Fahrbahn ab"
                        r" [–-] Fahrer (erheblich|schwer|leicht) verletzt", text)
    if road:
        en, ko = {"Kleintransporter": ("Van", "소형 화물차"), "Auto": ("Car", "자동차"), "Pkw": ("Car", "승용차"),
                  "Lkw": ("Truck", "트럭"), "Bus": ("Bus", "버스"), "Motorrad": ("Motorcycle", "오토바이")}[road[1]]
        actor = "rider" if road[1] == "Motorrad" else "driver"
        injury_text = ("slightly", "경상") if road[2] == "leicht" else ("seriously", "중상")
        return pick(f"{en} veers off road, {actor} {injury_text[0]} injured", f"{ko} 도로 이탈, 운전자 {injury_text[1]}")

    arrest = re.fullmatch(r"(Nachbarn|Passanten|Anwohner) passen auf [–-] Mutmaßliche (Einbrecher|Diebe) festgenommen", text)
    if arrest:
        en, ko = {"Nachbarn": ("Neighbours", "이웃"), "Passanten": ("Passers-by", "행인"),
                  "Anwohner": ("Residents", "주민")}[arrest[1]]
        suspects, group = ("burglars", "침입 절도") if arrest[2] == "Einbrecher" else ("thieves", "절도")
        return pick(f"{en} stay alert, suspected {suspects} arrested", f"{ko}의 주의 깊은 관찰, {group} 용의자들 체포")

    shots = re.fullmatch(r"(?:Schuss auf (Wohnungstür|Haustür|Auto|Gebäude)|"
                         r"Auf (Wohnungstür|Haustür|Auto|Gebäude) geschossen)", text)
    if shots:
        obj = {"Wohnungstür": ("apartment door", "아파트 현관문"), "Haustür": ("front door", "현관문"),
               "Auto": ("car", "차량"), "Gebäude": ("building", "건물")}[shots[1] or shots[2]]
        return pick("Shot fired at " + obj[0], obj[1] + "에 총격")
    return None


def prompt(source: str, target: str) -> str:
    """Pass only matching terms, no chat history, tools or private context."""
    lower = source.casefold()
    places = [name for name in dict.fromkeys(AREA.findall(source))
              if name != "Mitte" or re.search(r"\b(?:Bezirk|Bezirksamt|in|aus) Mitte\b", source)]
    hints = [name + " translates to " + (NAMES[name] if target == "ko" else name) for name in places]
    hints.extend(key + " translates to " + pair[int(target == "ko")] for key, pair in TERMS.items()
                 if key.casefold() in lower)
    hints.extend(place + " translates to " + place for place in dict.fromkeys(STREET.findall(source)))
    prefix = "Reference the following translations:\n" + "\n".join(hints[:16]) + "\n" if hints else ""
    language = "Korean" if target == "ko" else "English"
    return prefix + f"Translate the following text into {language}. Note that you should only output the translated result without any additional explanation:\n\n{source}"
