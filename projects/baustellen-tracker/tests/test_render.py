"""Offline checks for the German rendering CLI."""

import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

RENDERER = Path(__file__).resolve().parents[1] / "render.py"
SOURCE = "https://api.viz.berlin.de/tic3/baustellen_sperrungen_tic.json"
BASE = {
    "id": "demo-1",
    "segment": "Beispielstraße",
    "status": "first",
    "previous_at": None,
    "current_at": "2026-04-01T10:00:00+02:00",
    "previous_end": None,
    "current_end": "2026-04-10T18:00:00+02:00",
}


class RenderTest(unittest.TestCase):
    def page(self, records: list, synthetic: bool = True) -> str:
        with tempfile.TemporaryDirectory() as folder:
            source = Path(folder) / "history.json"
            target = Path(folder) / "report.html"
            source.write_text(json.dumps({"synthetic": synthetic, "source": SOURCE, "records": records}))
            subprocess.run([sys.executable, str(RENDERER), str(source), str(target)], check=True)
            return target.read_text(encoding="utf-8")

    def test_group_order_and_escaping(self) -> None:
        earlier = dict(BASE, current_at="2026-10-25T02:45:00+02:00")
        later = dict(BASE, current_at="2026-10-25T02:15:00+01:00", segment='<Nord & "Süd">')
        other = dict(BASE, id="demo-2", current_at="2026-10-25T01:00:00Z")
        page = self.page([earlier, other, later])
        self.assertEqual(page.count("<article "), 2)
        self.assertLess(page.index("ID demo-1"), page.index("ID demo-2"))
        self.assertIn("<h2>&lt;Nord &amp; &quot;Süd&quot;&gt;</h2>", page)
        self.assertIn("Frühere Beobachtungen (1)", page)
        self.assertLess(page.index("02:15 CET"), page.index("02:45 CEST"))

    def test_statuses_and_missing_dates(self) -> None:
        for status, label, missing in [
            ("first", "Ohne direkten Vergleich erfasst", "Kein Vergleichswert"),
            ("unknown", "Endtermin jetzt unbekannt", "Unbekannt"),
            ("newly_known", "Endtermin jetzt angegeben", "Unbekannt"),
            ("disappeared", "Im Abruf nicht enthalten", "Ob die Baustelle"),
            ("extension", "Endtermin verschoben · später", "10.04.2026"),
            ("shortening", "Endtermin vorgezogen", "10.04.2026"),
            ("unchanged", "Endtermin unverändert", "10.04.2026"),
        ]:
            with self.subTest(status=status):
                row = dict(BASE, status=status)
                if status != "first":
                    row["previous_at"] = "2026-03-31T12:00:00Z"
                    if status != "newly_known":
                        row["previous_end"] = BASE["current_end"]
                if status in {"unknown", "disappeared"}:
                    row["current_end"] = None
                page = self.page([row])
                self.assertIn(f'class="status {status}">{label}</strong>', page)
                self.assertIn(missing, page)
                if row["previous_end"]:
                    self.assertIn("10.04.2026, 18:00", page)

    def test_credit_demo_and_empty_state(self) -> None:
        page = self.page([])
        for expected in ["Synthetische Beispieldaten", 'lang="de"', "0 Einträge", SOURCE,
                         "Digitale Plattform Stadtverkehr Berlin", "dl-de/by-2-0", "Automate Berlin"]:
            self.assertIn(expected, page)
        self.assertNotIn("Synthetische Beispieldaten", self.page([], synthetic=False))


if __name__ == "__main__":
    unittest.main()
