import json
import unittest
from pathlib import Path


class MapAssetsTest(unittest.TestCase):
    def test_packaged_boundaries_credit_their_source(self):
        folder = Path(__file__).resolve().parents[1] / "frontend" / "public"
        districts = json.loads((folder / "berlin-bezirke.geojson").read_bytes())
        areas = json.loads((folder / "lor-planungsraeume.geojson").read_bytes())
        points = json.loads((folder / "lor-centroids.json").read_bytes())
        self.assertIn("ALKIS", districts.get("attribution", ""))
        self.assertIn("Amt für Statistik Berlin-Brandenburg", areas.get("attribution", ""))
        self.assertEqual(12, len({f['properties']['name'] for f in districts['features']}))
        ids = {f['properties']['PLR_ID'] for f in areas['features']}
        self.assertEqual(542, len(ids))
        self.assertEqual(ids, set(points))
        self.assertTrue(all(52 < lat < 53 and 13 < lng < 14 for lat, lng in points.values()))
