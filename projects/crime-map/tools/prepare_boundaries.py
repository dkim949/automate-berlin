"""Prepare display assets from two downloaded Berlin WFS exports (see sources.md)."""
import argparse
import json
from pathlib import Path

from shapely.geometry import mapping, shape


def compact(geometry):
    # WGS84 display geometry, not for survey measurements or incident locations.
    geometry = geometry.simplify(0.00006, preserve_topology=True)
    def rounded(value):
        if isinstance(value, (tuple, list)):
            return [rounded(item) for item in value]
        return round(value, 6)
    return {"type": geometry.geom_type, "coordinates": rounded(mapping(geometry)["coordinates"])}


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("districts", type=Path)
    parser.add_argument("zones", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    districts, zones, points = [], [], {}
    for feature in json.loads(args.districts.read_bytes())["features"]:
        props = feature["properties"]
        districts.append({"type": "Feature", "properties": {"name": props["namgem"], "schluessel": props["gem"]}, "geometry": compact(shape(feature["geometry"]))})
    for feature in json.loads(args.zones.read_bytes())["features"]:
        props, geom = feature["properties"], shape(feature["geometry"])
        key = props["plr_id"]
        point = geom.representative_point()
        zones.append({"type": "Feature", "properties": {"PLR_ID": key, "PLR_NAME": props["plr_name"], "BEZ": props["bez"].split(" ")[0], "STAND": props["stand"], "GROESSE_M2": props["finhalt"]}, "geometry": compact(geom)})
        points[key] = [round(point.y, 6), round(point.x, 6)]
    if len({d['properties']['schluessel'] for d in districts}) != 12 or len(zones) != len(points) or len(points) != 542:
        raise ValueError("Incomplete or changed geography; review the data vintage before replacing assets.")
    districts.sort(key=lambda f: f["properties"]["schluessel"])
    zones.sort(key=lambda f: f["properties"]["PLR_ID"])
    args.output.mkdir(parents=True, exist_ok=True)
    write(args.output / "berlin-bezirke.geojson", {"type": "FeatureCollection", "attribution": "Geoportal Berlin / ALKIS Berlin Bezirke, DL-DE Zero 2.0; simplified.", "features": districts})
    write(args.output / "lor-planungsraeume.geojson", {"type": "FeatureCollection", "attribution": "Amt für Statistik Berlin-Brandenburg, CC BY 3.0 DE, https://creativecommons.org/licenses/by/3.0/de/; LOR 01.01.2021, simplified.", "features": zones})
    write(args.output / "lor-centroids.json", dict(sorted(points.items())))


if __name__ == "__main__":
    main()
