"""Exercise the local review fixture without a database or network service."""
import unittest
from pathlib import Path

from fastapi.testclient import TestClient


class FixtureTest(unittest.TestCase):
    def test_browse_and_filter_without_accepting_reports(self):
        self.assertTrue(Path(__file__).with_name("fixture_api.py").is_file(), "missing read-only fixture")
        from fixture_api import app

        with TestClient(app) as client:
            record, = client.get("/incidents", params={"district": "Mitte"}).json()["data"]
            self.assertIn("Synthetic", record["title_en"])
            self.assertEqual(client.get(f"/incidents/{record['id']}").json()["id"], record["id"])
            self.assertEqual(client.get("/incidents", params={"district": "Spandau"}).json()["data"], [])
            self.assertEqual(client.get("/reports/pending").json()["data"], [])
            self.assertIn(client.post("/reports", json={}).status_code, (404, 405))
