# Streets, water and land cover for Berlin

The static `src/explore/context.json` snapshot helps a viewer follow streets and waterways across all 97 localities. It is an orientation layer. The strokes include bridges and tunnels without elevation, turn restrictions or access rules. Use a navigation service for directions.

## Public sources

Sources checked on 2026-12-29. Geoportal Berlin, Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin. Each catalog entry specifies [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The WFS responses were requested as GeoJSON in EPSG:25833.

| Layer | Source | Coverage in this snapshot |
| --- | --- | --- |
| Major streets | [Übergeordnetes Straßennetz Bestand](https://daten.berlin.de/datensaetze/ubergeordnetes-strassennetz-bestand-wfs-bd47aaa2), [WFS](https://gdi.berlin.de/services/wfs/strnetz?service=WFS&request=GetCapabilities) | 9,363 links across Berlin |
| Local streets and paths | [Detailnetz Berlin](https://daten.berlin.de/datensaetze/detailnetz-berlin-wfs-4f2045ef), [WFS](https://gdi.berlin.de/services/wfs/detailnetz?service=WFS&request=GetCapabilities) | 43,508 citywide records. Kept 31,562 after removing major network matches and the PARK, STPA and KGA classes. |
| Water bodies | [Gewässerverzeichnis](https://daten.berlin.de/datensaetze/gewasserverzeichnis-wfs-353f1716), [WFS](https://gdi.berlin.de/services/wfs/gewaesserkarte?service=WFS&request=GetCapabilities) | 657 polygon features across Berlin |
| Forests, parks and open areas | [Umweltatlas, Flächennutzung](https://daten.berlin.de/datensaetze/flachennutzung-umweltatlas-ab-2021-wfs-80589f72) | 2024 green and open space layer |
| Map frame | [Base map sources and validation](README.md) | Same locality outlines and projection as the city overview |

## Rendering and checks

The snapshot contains 3,468 merged major and 28,059 merged local polylines. Each source link is simplified at one metre before merging to retain intersections. The importer clips the lines to Berlin. It fails unless every locality intersects a local street. The map uses the same geometry for the district inset. Moving vehicles are illustrative.

The street index has 11,877 labels for 10,270 different names across 97 localities. It uses a representative segment for each street and locality. A street crossing several localities can therefore produce several results. Short unnamed links or links whose midpoint cannot be assigned uniquely do not get a label. The index cannot locate house numbers or reconstruct the complete path of a named street.

The water layer retains islands using the even-odd rule. The importer repairs invalid source rings, dissolves overlaps, intersects the city outline and simplifies boundaries at three metres. Vegetation uses six metres. Resulting forest polygons cover 160.61 km². The park, allotment and cemetery class covers 103.03 km². The grassland, farmland and sports class covers 53.17 km². These display areas come from simplified geometries. They cannot establish public access.

One map unit represents 45.77099 metres. Geometry is rounded to hundredths of a unit. The importer checks that the Tegel pier anchor is over water and the former airfield has its expected open center. The map omits some pedestrian paths, elevation, routing restrictions and pier structures.

## Refresh

Run from the Berlin Now project with Python 3.11 or later and uv. The script declares the same dependencies as the base importer. The app itself makes no requests to these services.

```sh
uv run --script tools/map/context.py --output /tmp/berlin-context-preview.json
cmp src/explore/context.json /tmp/berlin-context-preview.json
```

If the base geometry differs, inspect and refresh the [base map](README.md) first. Check each catalog's current terms and coverage, review changed path counts and shoreline alignment, then run the script without the output flag to update the checked-in snapshot. For offline regeneration, pass `--from-directory` with the projected feature collections `ortsteile.json`, `uebergeordnetes_strnetz.json`, `c_strassenabschnitte.json`, `e_gew_gewaesser_fl.json` and `b_gruen_und_freiflaechenbestand_2024.json`. Use the citywide queries in `context.py`. A later download may reflect changes to the underlying data.
