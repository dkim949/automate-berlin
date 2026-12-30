# /// script
# requires-python = ">=3.11"
# dependencies = ["pyproj==3.7.2", "shapely==2.1.2"]
# ///
"""Derive a non-interactive, low-detail context from the LGB municipal WFS."""

import argparse
import json
from pathlib import Path
from urllib.request import urlopen
from xml.etree import ElementTree

import shapely as geo
from shapely.geometry import Polygon

from context import city_bounds
from import_berlin import OUTPUT as ATLAS
from import_berlin import WIDTH, label_position, path_data

URL = (
    "https://isk.geobasis-bb.de/ows/vg_wfs?"
    "service=WFS&version=2.0.0&request=GetFeature&typeNames=app:gem"
    "&srsName=urn:ogc:def:crs:EPSG::25833"
    "&bbox=348000,5788000,438000,5850000,urn:ogc:def:crs:EPSG::25833"
)
LARGE = {
    "Potsdam": "포츠담",
    "Falkensee": "팔켄제",
    "Oranienburg": "오라니엔부르크",
    "Bernau bei Berlin": "베르나우",
    "Hennigsdorf": "헤니히스도르프",
    "Strausberg": "슈트라우스베르크",
    "Schönefeld": "쇠네펠트",
    "Königs Wusterhausen": "쾨니히스 부스터하우젠",
    "Teltow": "텔토",
    "Erkner": "에르크너",
}

# Names of neighbouring municipalities appear only after zooming in. No local
# subdivisions, infrastructure or reports are shown outside the Berlin ring.
NEARBY = {
    "Ahrensfelde": "아렌스펠데",
    "Blankenfelde-Mahlow": "블랑켄펠데 말로",
    "Dallgow-Döberitz": "달고 되베리츠",
    "Eichwalde": "아이히발데",
    "Glienicke/Nordbahn": "글리니케",
    "Gosen-Neu Zittau": "고젠 노이 치타우",
    "Großbeeren": "그로스베렌",
    "Hohen Neuendorf": "호엔 노이엔도르프",
    "Hoppegarten": "호페가르텐",
    "Kleinmachnow": "클라인마흐노",
    "Mühlenbecker Land": "뮐렌베커 란트",
    "Neuenhagen bei Berlin": "노이엔하겐",
    "Panketal": "판케탈",
    "Schöneiche bei Berlin": "쇠나이헤",
    "Schönwalde-Glien": "쇤발데 글린",
    "Stahnsdorf": "슈탄스도르프",
    "Wandlitz": "반들리츠",
    "Woltersdorf": "볼터스도르프",
    "Zeuthen": "초이텐",
}
LABELS = LARGE | NEARBY


def ring(node: ElementTree.Element) -> list:
    """Read the pairwise ETRS89 / UTM 33N coordinates in a GML linear ring."""
    values = list(map(float, node.findtext(".//{*}posList", "").split()))
    return list(zip(values[::2], values[1::2], strict=True))


def build(directory: Path | None) -> list:
    city = city_bounds(directory, json.loads(ATLAS.read_text(encoding="utf-8")))
    west, _, east, north = city.bounds
    unit = (east - west) / WIDTH
    if directory:
        raw = (directory / "surrounding.gml").read_bytes()
    else:
        with urlopen(URL, timeout=90) as response:
            raw = response.read()
    data = ElementTree.fromstring(raw)
    if data.find(".//{*}Envelope").get("srsName") != "urn:ogc:def:crs:EPSG::25833":
        raise ValueError("Check LGB projection")
    shapes = {}
    for member in data.findall(".//{*}gem"):
        name = member.findtext("{*}gem_name")
        if not name or not member.findtext("{*}ags", "").startswith("12"):
            raise ValueError("Check Brandenburg municipalities")
        parts = [Polygon(ring(p.find("{*}exterior")), [ring(q) for q in p.findall("{*}interior")])
                 for p in member.findall(".//{*}Polygon")]
        geometry = geo.union_all(parts)
        if geometry.is_empty or not geometry.is_valid:
            raise ValueError(f"Check boundary of {name}")
        shapes[name] = geometry
    if not LABELS.keys() <= shapes.keys():
        raise ValueError("Missing large towns")
    # Keep adjacent municipality boundaries coincident. Berlin is always
    # drawn over this neutral underlay using its own higher precision data.
    names = sorted(shapes)
    raw_shapes = [shapes[name] for name in names]
    if not geo.coverage_is_valid(raw_shapes):
        raise ValueError("Check matching LGB edges")
    simplified = geo.coverage_simplify(raw_shapes, tolerance=112)
    result = []
    for name, shape in zip(names, simplified, strict=True):
        local = geo.transform(shape, lambda xy: ((xy-[west, north])/[unit, -unit]).round(1))
        item = {"path": path_data(local)}
        if name in LABELS:
            x, y, _ = label_position(local)
            item.update(name=name, ko=LABELS[name], label=[x, y], overview=name in LARGE,
                        bounds=list(local.bounds))
            print(name, item["label"], list(local.bounds))
        result.append(item)
    print(f"{len(result)} municipalities, {len(LABELS)} candidate labels")
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--from-directory", type=Path)
    parser.add_argument("--output", type=Path, default=ATLAS.with_name("surroundings.json"))
    args = parser.parse_args()
    args.output.write_text(json.dumps(build(args.from_directory), indent=2, ensure_ascii=False) + "\n",
                           encoding="utf-8")
