"""Refresh the optional WC search from the Berlin Geoportal WFS snapshot."""

import argparse
import json
from datetime import datetime
from pathlib import Path
from urllib.request import urlopen
from zoneinfo import ZoneInfo

URL = ("https://gdi.berlin.de/services/wfs/toiletten?service=WFS&version=2.0.0"
       "&request=GetFeature&typeNames=toiletten:toiletten&outputFormat=application%2Fjson&srsName=EPSG:4326")
DEST = Path(__file__).resolve().parents[2] / "src/explore/toilets.json"


def convert(data: dict) -> dict:
    """Reject partial downloads. Keep unknown fields distinct from zero or no."""
    features = data["features"]
    if (not features or len(features) != data["numberMatched"]
            or not data["crs"]["properties"]["name"].endswith("::4326")):
        raise ValueError("Check snapshot paging and projection")
    entries = []
    ids = set()
    for feature in features:
        props = feature["properties"]
        geometry = feature["geometry"]
        lon, lat = geometry["coordinates"]
        key = props["fid"]
        fee = props["nutzungsentgelt"]
        if (geometry["type"] != "Point" or not 13 < lon < 13.8 or not 52.3 < lat < 52.7
                or type(key) is not int or key in ids or not props["standort"].strip()
                or fee is not None and not 0 <= fee < 100):
            raise ValueError("Invalid facility " + str(key))
        ids.add(key)
        entries.append(dict(id=key, name=props["standort"].strip(), district=props["bezirk"], coords=[lon, lat],
                            hours=props["oeffnungszeiten"], fee=fee, pay=props["zahlungsart"],
                            access=props["barrierefrei"], changing=props["wickeltisch"]))
    day = datetime.fromisoformat(data["timeStamp"].replace("Z", "+00:00")).astimezone(ZoneInfo("Europe/Berlin"))
    return {"retrieved": day.date().isoformat(), "places": sorted(entries, key=lambda row: row["id"])}


def main() -> None:
    """Produce a compact snapshot from the current service or a saved WFS response."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path)
    args = parser.parse_args()
    if args.source:
        raw = args.source.read_bytes()
    else:
        with urlopen(URL, timeout=30) as response:
            raw = response.read(4_000_000)
    snapshot = convert(json.loads(raw))
    rows = ",\n".join(json.dumps(item, ensure_ascii=False, separators=(",", ":")) for item in snapshot["places"])
    result = '{"retrieved":"' + snapshot["retrieved"] + '","places":[' + rows + ']}'
    DEST.write_text(result + "\n", encoding="utf-8")
    print(snapshot["retrieved"], len(snapshot["places"]), "facilities")


if __name__ == "__main__":
    main()
