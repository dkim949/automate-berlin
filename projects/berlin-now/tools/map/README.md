# Berlin map snapshot

The atlas loads `src/explore/berlin.json` offline. Its paths describe administrative boundaries. They do not measure activity or safety. Read all rings with the SVG even-odd fill rule.

On 2026-12-25, the importer retrieved one city feature and 97 localities from Geoportal Berlin. The [ALKIS Landesgrenze](https://daten.berlin.de/datensaetze/alkis-berlin-landesgrenze-wfs-07b1347b) and [ALKIS Ortsteile](https://daten.berlin.de/datensaetze/alkis-berlin-ortsteile-wfs-61bd3084) catalog entries specify [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The importer requests both WFS layers in ETRS89 / UTM zone 33N (EPSG:25833). Confirm terms and inspect source changes at each refresh.

## Regenerate

Run from the Berlin Now project with Python 3.11 or later and [uv](https://docs.astral.sh/uv/). The dependencies are specified in the script and needed only for development.

```sh
uv run --script tools/map/import_berlin.py --output /tmp/berlin-preview.json
cmp src/explore/berlin.json /tmp/berlin-preview.json
```

A difference calls for review. Check islands, the outline and marker placement on desktop and phone, then run without `--output` to replace the snapshot. For an offline rebuild, pass `--from-directory` with a directory containing projected responses named `land.json` and `ortsteile.json`. The WFS services can change over time. Do not expect a later download to reproduce a historical snapshot.

## Geometry checks

The original city and the union of localities differed by 64.88 square metres along the edges. Review differences above 100 square metres, a conservative threshold for this snapshot. The importer validates shared boundaries and simplifies the entire locality coverage together using a 22 metre tolerance. It derives the displayed outline from the same shapes to avoid seams. All four city polygon components survived.

The display is 1,000 units wide with uniform scale and north up. The origin is the upper left of the simplified bounds. Coordinates use two decimal places. The importer projects the longitude and latitude pairs for [the plaza and pier](../../PHASE-2.md) and [the palace and field](../../PHASE-4.md). It checks that all four points fall inside the original city, the expected original locality and its simplified representation.

Each locality label carries the center and radius of a maximum inscribed circle in map units. These points keep text inside the corresponding locality. They are cartographic hints, not geographic centers. The map hides labels that would overlap a destination or another label.
