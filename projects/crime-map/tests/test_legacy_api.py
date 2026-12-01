import sys
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
import main


class LegacyApiTest(unittest.TestCase):
    def test_default_reports_do_not_access_any_database(self):
        with patch.dict("os.environ", {}, clear=True), patch.object(main, "get_client", side_effect=AssertionError("database accessed")), TestClient(main.app) as client:
            self.assertEqual(client.get("/health").json(), {"status": "ok"})
            self.assertEqual(client.get("/reports/pending").json(), {"data": [], "count": 0})
            res = client.post("/reports", json={"address_raw": "Synthetic", "category": "other"})
            self.assertEqual(res.status_code, 503)
