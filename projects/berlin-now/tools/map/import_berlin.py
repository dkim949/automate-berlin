# /// script
# requires-python = ">=3.11"
# dependencies = ["pyproj==3.7.2", "shapely==2.1.2"]
# ///
"""Build the static Berlin atlas from two public ALKIS layers."""

import argparse
import json
from pathlib import Path
from urllib.request import urlopen

import shapely as geo
from pyproj import Transformer
from shapely.geometry import Point, shape

OUTPUT = Path(__file__).resolve().parents[2] / "src/explore/berlin.json"
PLACES = {
    "alexanderplatz": ("Mitte", 13.4132, 52.5219),
    "tegel": ("Tegel", 13.2733066, 52.5864839),
    "charlottenburg": ("Charlottenburg", 13.2957, 52.5209),
    "tempelhof": ("Tempelhof", 13.401389, 52.473306),
}
WIDTH = 1000


def features(layer: str, kind: str, directory: Path | None) -> list[dict]:
    """Read an official projected layer, optionally from a saved response."""
    if directory:
        raw = (directory / f"{layer}.json").read_bytes()
    else:
        url = (
            f"https://gdi.berlin.de/services/wfs/alkis_{layer}"
            f"?service=WFS&version=2.0.0&request=GetFeature&typeNames=alkis_{layer}:{kind}"
            "&outputFormat=application/json&srsName=EPSG:25833"
        )
        with urlopen(url, timeout=60) as response:
            raw = response.read()
    collection = json.loads(raw)
    if collection["crs"]["properties"]["name"].split(":")[-1] != "25833":
        raise ValueError(f"Unexpected coordinate system for {layer}")
    return collection["features"]


def validate(polygons: list) -> None:
    """Reject invalid shapes or mismatched shared edges."""
    if not geo.is_valid(polygons).all() or geo.is_empty(polygons).any():
        raise ValueError("Invalid or empty locality")
    if not geo.coverage_is_valid(polygons):
        raise ValueError("Locality edges no longer match")


def path_data(geometry: geo.Geometry) -> str:
    """Encode all islands and interior rings in SVG path syntax."""
    result = []
    for polygon in geo.get_parts(geometry):
        for ring in geo.get_rings(polygon):
            points = " ".join(f"{x:g},{y:g}" for x, y in ring.coords[:-1])
            result.append(f"M{points}Z")
    return "".join(result)


def label_position(area: geo.Geometry) -> list[float]:
    """Place names on land within the locality and keep their available clearance."""
    circle = geo.maximum_inscribed_circle(area, tolerance=0.5)
    x, y = circle.coords[0]
    return [round(x, 2), round(y, 2), round(circle.length, 2)]


def build(directory: Path | None) -> dict:
    """Check municipal coverage, simplify once and project all destinations."""
    (state,) = features("land", "landesgrenze", directory)
    city = shape(state["geometry"])
    rows = features("ortsteile", "ortsteile", directory)
    localities = {row["properties"]["nam"]: shape(row["geometry"]) for row in rows}
    if not city.is_valid or len(rows) != 97 or len(localities) != 97:
        raise ValueError("Review updated Berlin boundaries before regenerating")
    names = sorted(localities)
    polygons = [localities[name] for name in names]
    validate(polygons)
    union = geo.coverage_union_all(polygons)
    delta = city.symmetric_difference(union).area
    # The independent cadastral exports differ by a few thin edge slivers.
    if delta > 100 or len(geo.get_parts(city)) != len(geo.get_parts(union)):
        raise ValueError(f"Check city limits against localities ({delta:.2f} m² difference)")

    simplified = geo.coverage_simplify(polygons, tolerance=22)
    west, south, east, north = geo.coverage_union_all(simplified).bounds
    scale = WIDTH / (east - west)

    def project(geometry: geo.Geometry) -> geo.Geometry:
        return geo.transform(geometry, lambda xy: ((xy - [west, north]) * [scale, -scale]).round(2))

    display = [project(polygon) for polygon in simplified]
    validate(display)
    outline = geo.coverage_union_all(display)
    if not outline.is_valid or len(geo.get_parts(outline)) != len(geo.get_parts(city)):
        raise ValueError("Simplification changed the number of city polygons")

    anchors = {}
    transform = Transformer.from_crs(4326, 25833, always_xy=True)
    for key, (name, longitude, latitude) in PLACES.items():
        point = Point(*transform.transform(longitude, latitude))
        marker = project(point)
        if not (city.contains(point) and localities[name].contains(point)
                and display[names.index(name)].contains(marker)):
            raise ValueError(f"{key} falls outside {name}")
        anchors[key] = [marker.x, marker.y]

    print(f"{len(names)} localities, {len(geo.get_parts(outline))} city polygons, "
          f"{delta:.2f} m² source difference. Verified anchors {anchors}")
    return {
        "width": WIDTH,
        "height": round((north - south) * scale, 2),
        "outline": path_data(outline),
        "localities": [
            {"name": name, "path": path_data(polygon), "label": label_position(polygon)}
            for name, polygon in zip(names, display, strict=True)
        ],
        "anchors": anchors,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-directory", type=Path, help="Reuse land.json and ortsteile.json")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    payload = build(args.from_directory)
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
