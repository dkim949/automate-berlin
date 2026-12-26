# /// script
# requires-python = ">=3.11"
# dependencies = ["pyproj==3.7.2", "shapely==2.1.2"]
# ///
"""Build the offline streets and hydrography layers for the Berlin atlas."""

import argparse
import json
from collections.abc import Iterator
from pathlib import Path
from urllib.request import urlopen

import shapely as geo
from shapely.geometry import Point, shape

from import_berlin import OUTPUT as ATLAS
from import_berlin import WIDTH, features, path_data, validate

OUTPUT = ATLAS.with_name("context.json")
# EPSG:25833 rectangle around all scenes. Major streets cover the whole city.
DETAIL_BOUNDS = "381400,5813100,394000,5829300,EPSG:25833"


def fetch(service: str, layer: str, directory: Path | None, bbox: str = "") -> list[dict]:
    """Read a complete projected WFS response, refusing partial pages."""
    if directory:
        raw = (directory / f"{layer}.json").read_bytes()
    else:
        url = (
            f"https://gdi.berlin.de/services/wfs/{service}"
            f"?service=WFS&version=2.0.0&request=GetFeature&typeNames={service}:{layer}"
            "&srsName=EPSG:25833&outputFormat=application/json"
        )
        with urlopen(url + (f"&bbox={bbox}" if bbox else ""), timeout=90) as response:
            raw = response.read()
    collection = json.loads(raw)
    if collection["crs"]["properties"]["name"].split(":")[-1] != "25833":
        raise ValueError(f"{layer} uses a different projection")
    rows = collection["features"]
    if not rows or len(rows) != collection["numberMatched"]:
        raise ValueError(f"Check pagination for {layer}")
    return sorted(rows, key=lambda row: row["id"])


def city_bounds(directory: Path | None, atlas: dict) -> geo.Geometry:
    """Recreate the exact base map frame and check it against the versioned atlas."""
    rows = features("ortsteile", "ortsteile", directory)
    areas = [shape(row["geometry"]) for row in sorted(rows, key=lambda row: row["properties"]["nam"])]
    validate(areas)
    simplified = geo.coverage_simplify(areas, tolerance=22)
    outline = geo.coverage_union_all(simplified)
    west, _, east, north = outline.bounds
    scale = WIDTH / (east - west)
    paths = [
        path_data(geo.transform(area, lambda xy: ((xy - [west, north]) * [scale, -scale]).round(2)))
        for area in simplified
    ]
    if atlas["width"] != WIDTH or paths != [locality["path"] for locality in atlas["localities"]]:
        raise ValueError("The locality snapshot changed. Review and refresh the base atlas first.")
    return outline


def streets(rows: list[dict], city: geo.Geometry) -> geo.Geometry:
    """Simplify each link before stitching to keep intersection endpoints fixed."""
    links = [shape(row["geometry"]) for row in rows]
    if any(link.geom_type != "LineString" or not link.is_valid for link in links):
        raise ValueError("Expected valid projected street segments")
    merged = geo.line_merge(geo.multilinestrings(geo.simplify(links, tolerance=1)))
    return merged.intersection(city)


def polygons(geometry: geo.Geometry) -> Iterator[geo.Geometry]:
    """Yield every polygon, including wrapped collections after clipping."""
    if geometry.geom_type == "Polygon":
        yield geometry
    elif geometry.geom_type in {"GeometryCollection", "MultiPolygon"}:
        for part in geometry.geoms:
            yield from polygons(part)


def waterbodies(rows: list[dict], city: geo.Geometry) -> geo.Geometry:
    """Repair source rings, merge overlapping water features and preserve islands."""
    raw = [shape(row["geometry"]) for row in rows]
    surfaces = [part for item in geo.make_valid(raw) for part in polygons(item)]
    dissolved = geo.union_all(surfaces).intersection(city)
    simplified = geo.simplify(geo.multipolygons(list(polygons(dissolved))), tolerance=3)
    if not simplified.is_valid or abs(simplified.area / dissolved.area - 1) > 0.01:
        raise ValueError("Check water geometry after simplification")
    return simplified


def street_path(lines: geo.Geometry) -> str:
    """Encode disconnected lines as separate SVG stroke subpaths."""
    paths = []
    for line in geo.get_parts(lines):
        if line.geom_type == "LineString" and not line.is_empty:
            coords = [f"{x:g},{y:g}" for x, y in line.coords]
            paths.append("M" + "L".join(coords))
    return "".join(paths)


def build(directory: Path | None) -> dict:
    """Transform Geoportal Berlin features into the same local space as berlin.json."""
    atlas = json.loads(ATLAS.read_text(encoding="utf-8"))
    city = city_bounds(directory, atlas)
    west, _, east, north = city.bounds
    unit = round((east - west) / WIDTH, 8)

    def project(geometry: geo.Geometry) -> geo.Geometry:
        local = geo.transform(geometry, lambda xy: (xy - [west, north]) / [unit, -unit])
        return geo.set_precision(local, 0.01)

    main = fetch("strnetz", "uebergeordnetes_strnetz", directory)
    extra = fetch("detailnetz", "c_strassenabschnitte", directory, DETAIL_BOUNDS)
    hydro = fetch("gewaesserkarte", "e_gew_gewaesser_fl", directory)
    print(len(extra), "detail records")
    major_ids = {row["properties"]["element_nr"] for row in main}
    secondary = [
        row for row in extra
        if row["properties"]["element_nr"] not in major_ids
        and row["properties"]["strassenklasse2"] not in {"PARK", "STPA", "KGA"}
    ]
    roads = project(streets(main, city))
    minor = project(streets(secondary, city))
    water = project(waterbodies(hydro, city))
    for place, coords in atlas["anchors"].items():
        marker = Point(coords)
        print(place, "major and local distances (m)", roads.distance(marker) * unit, minor.distance(marker) * unit)
        # The airfield is a car-free park. Check for the surrounding network
        # and catch an unexpected road through the illustrated center.
        if place == "tempelhof":
            if not (600 < roads.distance(marker) * unit < 1000
                    and 700 < minor.distance(marker) * unit < 1100):
                raise ValueError("Check airfield perimeter and road coverage")
            continue
        if roads.distance(marker) * unit > 500 or minor.distance(marker) * unit > 200:
            raise ValueError(f"Missing street detail near {place}")
    if (
        water.geom_type not in {"Polygon", "MultiPolygon"}
        or not water.is_valid
        or not water.contains(Point(atlas["anchors"]["tegel"]))
    ):
        raise ValueError("Check the water polygon hierarchy and Tegel pier")
    print(f"{len(main)} major, {len(secondary)} local links, {len(hydro)} water features")
    print(f"West {west}, north {north}, {unit} m per unit")
    return {
        "roads": street_path(roads),
        "water": path_data(water),
        "minor": street_path(minor),
        "metersPerUnit": unit,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-directory", type=Path, help="Reuse saved WFS feature collections")
    parser.add_argument("--output", type=Path, default=OUTPUT)
    args = parser.parse_args()
    result = build(args.from_directory)
    args.output.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
