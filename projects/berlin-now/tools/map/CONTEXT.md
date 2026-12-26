# Streets and water for the Berlin atlas

The static `src/explore/context.json` snapshot helps a viewer follow streets and waterways between the four illustrated places. It is an orientation layer. The strokes include bridges and tunnels without elevation, turn restrictions or access rules. Use a navigation service for directions.

## Public sources

Catalog entries checked on 2026-12-25. Data refreshed on 2026-12-26. Geoportal Berlin, Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin. Each catalog entry specifies [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The WFS responses were requested as GeoJSON in EPSG:25833.

| Layer | Source | Coverage in this snapshot |
| --- | --- | --- |
| Major streets | [Übergeordnetes Straßennetz Bestand](https://daten.berlin.de/datensaetze/ubergeordnetes-strassennetz-bestand-wfs-bd47aaa2), [WFS](https://gdi.berlin.de/services/wfs/strnetz?service=WFS&request=GetCapabilities) | 9,363 links across Berlin |
| Local streets and paths | [Detailnetz Berlin](https://daten.berlin.de/datensaetze/detailnetz-berlin-wfs-4f2045ef), [WFS](https://gdi.berlin.de/services/wfs/detailnetz?service=WFS&request=GetCapabilities) | 13,852 records intersecting the rectangular corridor. Kept 8,832 after removing major network matches and the PARK, STPA and KGA classes. |
| Water bodies | [Gewässerverzeichnis](https://daten.berlin.de/datensaetze/gewasserverzeichnis-wfs-353f1716), [WFS](https://gdi.berlin.de/services/wfs/gewaesserkarte?service=WFS&request=GetCapabilities) | 657 polygon features across Berlin |
| Map frame | [Base map sources and validation](README.md) | Same locality outlines and projection as the city overview |

## Rendering and checks

The street detail query extends south to northing 5813100 m in EPSG:25833 to include the former airfield. Features that cross the requested rectangle retain their full shape inside Berlin. Smaller streets elsewhere are intentionally omitted.

`roads` and `minor` are SVG stroke paths with one move command per line and explicit line commands. Each link was simplified at one metre before merging, so intersections retain their endpoints. Draw `water` below both as a single SVG path using the even-odd fill rule to retain islands. The importer repairs invalid source rings, dissolves overlaps, intersects the city outline and simplifies water boundaries at three metres. All three layers share the city viewBox. One unit represents 45.77099 metres. Geometry is rounded to hundredths of a unit.

The snapshot contains 3,468 major and 7,543 local polylines. The major roads and water rings match the previous snapshot byte for byte. The pier anchor falls on water and the plaza anchor on land. The nearest local strokes are approximately 119 metres and 26 metres away respectively. The palace is 87 metres from the nearest local street. The former airfield is an open park. Its center is 795 metres from the nearest major road and 919 metres from the nearest local street in these layers. The importer checks for a surrounding road network and an open center here. Street data does not represent every pedestrian path or the pier structure.

## Refresh

Run from the Berlin Now project with Python 3.11 or later and uv. The script declares the same dependencies as the base importer. The app itself makes no requests to these services.

```sh
uv run --script tools/map/context.py --output /tmp/berlin-context-preview.json
cmp src/explore/context.json /tmp/berlin-context-preview.json
```

If the base geometry differs, inspect and refresh the [base map](README.md) first. Check each catalog's current terms and coverage, review changed path counts and shoreline alignment, then run the script without the output flag to update the checked-in snapshot. For offline regeneration, pass `--from-directory` with the projected feature collections `ortsteile.json`, `uebergeordnetes_strnetz.json`, `c_strassenabschnitte.json` and `e_gew_gewaesser_fl.json`. Use the same bounding box for the street detail collection as in `context.py`. A later download may reflect changes to the underlying data.
