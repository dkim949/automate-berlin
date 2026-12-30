"""Check the fixed local outdoor data endpoints without internet access."""
import json
import unittest
from unittest.mock import patch

from tools import briefing
from tools.map import toilets


class OutdoorTests(unittest.TestCase):
    def test_only_active_stations_and_composite_hourly_readings(self) -> None:
        station = dict(code="mc001", name="Example", active=True, lat="52.5",
                       lng="13.4", stationgroups=["traffic"], information="Not needed")
        values = briefing.outdoor_data("stations", [station, dict(station, active=False)])
        self.assertEqual(len(values["rows"]), 1)
        self.assertNotIn("information", values["rows"][0])
        value = dict(station="mc001", component="lqi", period="1h", grade=None, datetime="test")
        air = briefing.outdoor_data("air", [dict(station="mc001", data=[
            value, dict(value, component="no2"), dict(value, period="24h"), dict(value, station="mc010")])])
        self.assertEqual(air["rows"], [dict(station="mc001", grade=None, datetime="test")])
        with self.assertRaises(ValueError):
            briefing.outdoor_data("air", [])

    def test_regions_are_never_combined(self) -> None:
        berlin = dict(region_id=50, partregion_id=-1, Pollen={"Erle": {"today": "1"}})
        other = dict(berlin, region_id=60, Pollen={"Erle": {"today": "3"}})
        result = briefing.outdoor_data("pollen", dict(last_update="timestamp", content=[other, berlin]))
        self.assertEqual(result, dict(issued="timestamp", pollen=berlin["Pollen"]))
        for rows in ([other], [berlin, berlin], [dict(berlin, partregion_id=51)]):
            with self.assertRaises(ValueError):
                briefing.outdoor_data("pollen", {"content": rows})

    def test_cache_per_source_and_no_translation(self) -> None:
        with patch.object(briefing, "download", return_value=briefing.PublicData({"rows": []})) as fetch, \
                patch.object(briefing.catalog, "replace") as translation, \
                patch.object(briefing.time, "monotonic", return_value=100) as tick, \
                patch.object(briefing.time, "time", return_value=100) as clock:
            feed = briefing.Feed("air")
            self.assertEqual(json.loads(feed.read()), {"rows": []})
            tick.return_value = clock.return_value = 999
            self.assertTrue(feed.read())
            fetch.assert_called_once_with("air")
            tick.return_value = clock.return_value = 1000
            fetch.side_effect = ValueError()
            self.assertIsNone(feed.read())
            self.assertEqual(fetch.call_count, 2)
            translation.assert_not_called()

    def test_import_never_guesses_or_partially_replaces(self) -> None:
        record = {"geometry": {"type": "Point", "coordinates": [13.4, 52.52]},
                  "properties": dict(fid=7, standort="Test", bezirk="Mitte", nutzungsentgelt=None, oeffnungszeiten=None,
                                     zahlungsart=None, barrierefrei=None, wickeltisch=None)}
        source = dict(numberMatched=1, timeStamp="2026-03-29T22:30:00Z",
                      crs={"properties": {"name": "urn:ogc:def:crs:EPSG::4326"}}, features=[record])
        snapshot = toilets.convert(source)
        self.assertIsNone(snapshot["places"][0]["fee"])
        self.assertEqual(snapshot["retrieved"], "2026-03-30")
        with self.assertRaises(ValueError):
            toilets.convert(dict(source, numberMatched=2))
        with self.assertRaises(ValueError):
            toilets.convert(dict(source, numberMatched=2, features=[record, record]))
        record["geometry"]["coordinates"] = [52.52, 13.4]
        with self.assertRaises(ValueError):
            toilets.convert(source)
