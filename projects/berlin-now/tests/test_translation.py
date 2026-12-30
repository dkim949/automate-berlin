"""Translation tests use invented metadata and an in-memory adapter."""

import http.client
import json
import threading
import unittest
from unittest.mock import patch

from tools import briefing
from tools.terms import expand_numbers, prompt, template
from tools.translation import Catalog, validated


def adapter():
    return lambda texts, lang: [lang + "/" + value for value in texts]


class TextTests(unittest.TestCase):
    def test_numeric_polarity_streets_and_uncertainty(self):
        for source, output, language in [
            ("12 bis 17 Uhr", "From 12 to 18", "en"),
            ("−5 Grad", "영상 5도", "ko"),
            ("Keine Sperrung", "통행 제한", "ko"),
            ("nicht verletzt", "injured", "en"),
            ("Mutmaßlicher Täter", "perpetrator", "en"),
            ("Verdacht auf Betrug", "사기", "ko"),
            ("Am Beispielplatz", "At Test Square", "en"),
            ("Meldung", "Meldung", "en"),
            ("Meldung", "Test <em>", "en"),
            ("Meldung", "Test", "ko"),
            ("Meldung", "소식\u202e", "ko"),
        ]:
            with self.subTest(source=source):
                self.assertIsNone(validated(source, output, language))
        self.assertEqual(expand_numbers("Zwei Fahrzeuge, Zwölf Uhr"), "2 Fahrzeuge, 12 Uhr")
        self.assertEqual(expand_numbers("dreijährige Förderung"), "3-jährige Förderung")
        self.assertIn("슈테글리츠 첼렌도르프", prompt("Bezirksamt Steglitz-Zehlendorf", "ko"))
        self.assertNotIn("미테", prompt("Mitte April beginnt die Arbeit", "ko"))
        self.assertEqual(validated("−5,2 Grad", "-5.2도", "ko"), "-5.2도")
        self.assertEqual(validated("Mutmaßlicher Täter", "용의자", "ko"), "용의자")
        self.assertEqual(validated("Keine Sperrung", "No closure", "en"), "No closure")

    def test_uncertainty_and_negative_meaning(self):
        self.assertEqual(validated("Verdacht auf Betrug", "Suspicion of fraud", "en"), "Suspicion of fraud")
        self.assertEqual(validated("Ohne Führerschein", "무면허", "ko"), "무면허")
        self.assertIsNone(validated("Ohne Verletzte", "무면허", "ko"))
        self.assertIsNone(validated("Er soll gestohlen haben", "He stole", "en"))
        self.assertIsNone(validated("Sie sollen hier gewesen sein", "여기 있었다", "ko"))
        self.assertEqual(validated("Weg soll gesperrt werden", "통행 제한 예정", "ko"), "통행 제한 예정")

    def test_headlines_keep_the_affected_person_and_modifiers(self):
        cases = [
            ("Frau homophob beleidigt und mit Messer bedroht", "Woman subjected", "여성, 동성애 혐오"),
            ("Ehepaar fremdenfeindlich beleidigt", "couple subjected", "부부, 외국인 혐오"),
            ("Pkw kommt von der Fahrbahn ab – Fahrer leicht verletzt", "veers off road", "도로 이탈, 운전자 경상"),
            ("Auf Haustür geschossen", "Shot fired at", "현관문에 총격"),
            ("Kind bei Auseinandersetzung durch Messerstich verletzt", "Child injured", "어린이, 다툼 중"),
            ("17-Jährige bei Verkehrsunfall mit gestohlenem Fahrrad schwer verletzt", "seriously", "17세 중상"),
            ("Passanten passen auf – Mutmaßliche Diebe festgenommen", "suspected", "용의자"),
        ]
        for source, en, ko in cases:
            for language, phrase in [("en", en), ("ko", ko)]:
                with self.subTest(source=source, language=language):
                    result = template(source, language)
                    self.assertIn(phrase, result)
                    self.assertEqual(validated(source, result, language), result)
                    self.assertIsNone(template(source + " – weitere Hinweise", language))


class CatalogTests(unittest.TestCase):
    def test_deduplicate_across_tabs_but_not_across_languages_or_corrections(self):
        calls = []

        def translate(texts, language):
            calls.append((texts, language))
            return adapter()(texts, language)

        store = Catalog(lambda: translate)
        fields = {}
        key = store.add(fields, "Eine Meldung")
        self.assertEqual(key, store.add(fields, " Eine Meldung "))
        store.replace("city", fields)
        self.assertEqual(store.read("en", [key, key, "0" * 64]), {key: "en/Eine Meldung"})
        store.read("en", [key])
        store.read("ko", [key])
        self.assertEqual(len(calls), 2)
        revised = {}
        correction = store.add(revised, "Berichtigung")
        store.replace("city", revised)
        self.assertNotEqual(correction, key)
        self.assertEqual(store.read("en", [key]), {})
        self.assertFalse(store.cache)
        self.assertEqual(store.read("en", [correction]), {correction: "en/Berichtigung"})

    def test_discard_a_result_withdrawn_during_inference(self):
        def in_flight(texts, language):
            store.replace("city", {})
            return ["Late output"]

        store = Catalog(lambda: in_flight)
        fields = {}
        key = store.add(fields, "Meldung")
        store.replace("city", fields)
        self.assertEqual(store.read("en", [key]), {})
        self.assertFalse(store.cache)

    def test_unknown_stale_and_arbitrary_inputs_do_not_load_the_model(self):
        store = Catalog(lambda: self.fail("Model requested"))
        fields = {}
        key = store.add(fields, "Beispiel")
        self.assertIsNone(store.add(fields, "x" * 601))
        with patch("tools.translation.time.time", return_value=2000):
            store.replace("road", fields)
        with patch("tools.translation.time.time", return_value=2900):
            self.assertEqual(store.read("en", [key]), {})
        for lang, ids in [("de", [key]), ("ko", []), ("ko", ["Text"]), ("en", [key] * 7), ("ko", [None])]:
            with self.assertRaises(ValueError):
                store.read(lang, ids)

    def test_template_does_not_need_weights_and_temporary_failure_is_retryable(self):
        loads = []

        def factory():
            loads.append(1)
            if len(loads) == 1:
                raise OSError("No model")
            return adapter()

        store = Catalog(factory)
        fields = {}
        key = store.add(fields, "Auf Wohnungstür geschossen")
        other = store.add(fields, "Neues Programm")
        store.replace("police", fields)
        self.assertEqual(store.read("ko", [key]), {key: "아파트 현관문에 총격"})
        self.assertFalse(loads)
        self.assertEqual(store.read("ko", [key, other]), {key: "아파트 현관문에 총격"})
        self.assertEqual(store.read("ko", [other]), {})
        self.assertEqual(len(loads), 1)
        store.unavailable_until = 0
        self.assertEqual(store.read("ko", [other]), {other: "ko/Neues Programm"})

    def test_berlin_fields_and_road_revision_are_carried_through(self):
        store = Catalog(adapter)
        with patch.object(briefing, "catalog", store):
            warning = {"headline": "Hinweis", "description": "Regen", "instruction": "Test"}
            data = briefing.PublicData({"time": 1, "warnings": {"111000000": [warning], "x": [{"headline": "Andere"}]},
                                        "vorabInformation": {}})
            body, _ = briefing.indexed("dwd", data)
            self.assertEqual(list(body["warnings"]), ["111000000"])
            ids = [warning[field] for field in ("titleKey", "detailKey", "instructionKey")]
            self.assertEqual(set(store.read("en", ids).values()), {"en/Hinweis", "en/Regen", "en/Test"})
            road = {"properties": {"content": "Eine Umleitung"}}
            _, modified = briefing.indexed("road", briefing.PublicData({"features": [road]}, "time"))
            self.assertEqual(modified, "time")
            self.assertNotIn("detailKey", road["properties"])
            self.assertEqual(store.index["road"][1], {})
            self.assertIn(ids[0], store.read("ko", ids))


class ReaderTests(unittest.TestCase):
    def test_only_same_origin_requests_for_current_keys_are_served(self):
        store = Catalog(adapter)
        fields = {}
        key = store.add(fields, "Programm")
        store.replace("city", fields)
        with patch.object(briefing, "catalog", store), briefing.ThreadingHTTPServer(
                ("127.0.0.1", 0), briefing.LocalMap) as server:
            thread = threading.Thread(target=server.serve_forever, daemon=True)
            thread.start()
            port = server.server_port
            origin = f"http://127.0.0.1:{port}"

            def post(payload, extra=None, path="/api/translate"):
                client = http.client.HTTPConnection("127.0.0.1", port, timeout=3)
                try:
                    headers = {"Content-Type": "application/json", "Origin": origin}
                    headers.update(extra or {})
                    client.request("POST", path, json.dumps(payload), headers)
                    response = client.getresponse()
                    return response.status, response.read()
                finally:
                    client.close()

            try:
                valid = {"language": "en", "ids": [key]}
                status, raw = post(valid)
                self.assertEqual(status, 200)
                self.assertEqual(json.loads(raw)["translations"], {key: "en/Programm"})
                self.assertEqual(post({**valid, "text": "Other words"})[0], 400)
                self.assertEqual(post({"language": "en", "ids": ["x" * 1500]})[0], 400)
                self.assertEqual(post(valid, {"Content-Type": "text/plain"})[0], 400)
                self.assertEqual(post(valid, path="/api/translate?mode=extra")[0], 404)
                for headers in [{"Origin": ""}, {"Origin": "https://example.org"},
                                {"Host": "example.org"}, {"Sec-Fetch-Site": "cross-site"}]:
                    self.assertEqual(post(valid, headers)[0], 403)
            finally:
                server.shutdown()
                thread.join(timeout=3)


if __name__ == "__main__":
    unittest.main()
