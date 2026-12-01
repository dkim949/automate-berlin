import io
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT))
import tracker


FIXTURES = Path(__file__).parent / "fixtures"
BEFORE = FIXTURES / "before.geojson"
AFTER = FIXTURES / "after.geojson"
FIRST = "2026-04-01T10:00:00+02:00"
SECOND = "2026-04-02T10:00:00+02:00"


class TrackerTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.store = Path(temp.name) / "store"

    def cli(self, *args):
        return subprocess.run([sys.executable, PROJECT / "tracker.py", *args, "--store", self.store],
                              check=True, capture_output=True, text=True).stdout

    def test_cli_replay_and_comparisons(self):
        for path, when in [(BEFORE, FIRST), (AFTER, SECOND), (BEFORE, FIRST)]:
            self.cli("capture", "--fixture", path, "--observed-at", when)
        envelope = json.loads(self.cli("history"))
        self.assertIs(envelope["synthetic"], True)
        self.assertEqual(envelope["source"], tracker.SOURCE)
        rows = envelope["records"]
        self.assertEqual(len(rows), 15)
        self.assertTrue(all(r["status"] == "first" and r["previous_at"] is None for r in rows[:7]))
        latest = {r["id"]: r for r in rows[7:]}
        self.assertEqual([r["status"] for r in latest.values()],
                         ["extension", "shortening", "unknown", "newly_known",
                          "disappeared", "unchanged", "unchanged", "first"])
        self.assertEqual(latest["demo-1"], {
            "id": "demo-1", "segment": "Beispielstraße", "status": "extension",
            "previous_at": FIRST, "current_at": SECOND,
            "previous_end": "2026-04-10T18:00:00+02:00", "current_end": "2026-04-14T18:00:00+02:00"})
        self.assertIsNone(latest["demo-5"]["current_end"])
        self.assertIsNone(latest["demo-4"]["previous_end"])
        snapshots = sorted((self.store / "snapshots").glob("*.json"))
        self.assertEqual(len(snapshots), 2)
        self.assertEqual(json.loads(snapshots[0].read_bytes())["records"]["demo-1"]["geometry"],
                         json.loads(BEFORE.read_bytes())["features"][0]["geometry"])

    def test_rejects_bad_snapshot_without_losing_prior(self):
        tracker.capture(self.store, BEFORE, FIRST)
        initial = tracker.history(self.store)
        invalid = self.store.parent / "bad.geojson"
        for key, value in [("id", "demo-1"), ("validity", {"to": "yesterday"}),
                           ("validity", {"to": "29.03.2026 02:30"}),
                           ("validity", {"to": "25.10.2026 02:30"})]:
            with self.subTest(value=value):
                feed = json.loads(AFTER.read_bytes())
                feed["features"][-1]["properties"][key] = value
                invalid.write_text(json.dumps(feed))
                with self.assertRaises(ValueError):
                    tracker.capture(self.store, invalid, SECOND)
        feed = json.loads(AFTER.read_bytes())
        feed["features"][0]["geometry"]["geometries"][1]["coordinates"] = [[13, 52]]
        for raw in [json.dumps(feed), "{}", "{"]:
            invalid.write_text(raw)
            with self.assertRaises(ValueError):
                tracker.capture(self.store, invalid, SECOND)
        for when in [FIRST, "2026-03-01T12:00:00+01:00", "2026-01-01"]:
            with self.assertRaises(ValueError):
                tracker.capture(self.store, AFTER, when)
        self.assertEqual(initial, tracker.history(self.store))

    def test_live_failure_and_mixed_provenance(self):
        tracker.capture(self.store, BEFORE, FIRST)
        initial = tracker.history(self.store)
        with patch.object(tracker, "urlopen", side_effect=TimeoutError):
            with self.assertRaises(TimeoutError):
                tracker.capture(self.store, None, None)
        with patch.object(tracker, "urlopen", return_value=io.BytesIO(AFTER.read_bytes())):
            with self.assertRaisesRegex(ValueError, "mix"):
                tracker.capture(self.store, None, None)
        self.assertEqual(initial, tracker.history(self.store))

    def test_uncommitted_write_failure(self):
        tracker.capture(self.store, BEFORE, FIRST)
        initial = tracker.history(self.store)
        with patch.object(tracker.os, "replace", side_effect=OSError("disk failure")):
            with self.assertRaises(OSError):
                tracker.capture(self.store, AFTER, SECOND)
        self.assertEqual(initial, tracker.history(self.store))


if __name__ == "__main__":
    unittest.main()
