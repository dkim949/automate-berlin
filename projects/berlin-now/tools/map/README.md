# Berlin and surrounding municipalities

The city map, hover state, inset and area selection use the same projected outlines in `src/explore/berlin.json`. Read all rings with the SVG even-odd fill rule. These are simplified administrative boundaries for orientation. They do not measure activity or safety.

## Sources and coverage

Checked on 2026-12-29. Geoportal Berlin supplies [ALKIS Landesgrenze](https://daten.berlin.de/datensaetze/alkis-berlin-landesgrenze-wfs-07b1347b), [Bezirke](https://daten.berlin.de/datensaetze/alkis-berlin-bezirke-wfs-ced31d7d) and [Ortsteile](https://daten.berlin.de/datensaetze/alkis-berlin-ortsteile-wfs-61bd3084) under [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The importer reads the Web Feature Service (WFS) layers in ETRS89 / UTM zone 33N (EPSG:25833). It checks the locality union against the independent city outline and validates the administrative codes against the official district geometries. Topology-preserving simplification at 22 metres keeps adjacent edges coincident. The district paths are unions of the resulting locality paths.

The snapshot is 1,000 by 824.44 units with north up. All 97 localities belong to one of 12 districts. The two-digit district identifier and four-digit locality identifier stay distinct even where names match. Each label coordinate is the center of an inscribed circle suitable for placing text. It also supplies a representative weather coordinate. The 12 illustration anchors in `PLACES` are checked against both original and simplified outlines. See the [art references](../../PHASE-6.md#illustrations).

A 17 by 9 grid approximates WGS84 to map coordinates for public traffic notices. The largest error at the 128 sampled cell midpoints was 0.30 metres against PROJ. The import stops if any sampled midpoint exceeds one metre. This measures interpolation only. It does not account for source or boundary inaccuracies.

## Grey outer layer

[Digitale Verwaltungsgrenzen](https://geobasis-bb.de/lgb/de/geodaten/weitere-digitale-produkte/digitale-verwaltungsgrenzen/) and [WFS](https://isk.geobasis-bb.de/ows/vg_wfs?service=WFS&version=2.0.0&request=GetCapabilities) accessed 2026-12-29. Attribution is © GeoBasis-DE/LGB, [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0) (Daten geändert).

The GML response covers 98 Brandenburg municipalities intersecting the requested rectangle. `surroundings.py` checks the projection and shared borders, simplifies at 112 metres, transforms the data to Berlin's coordinate system and adds selected Korean labels. Only ten larger place names are eligible on the city overview. The phone overview prioritizes Potsdam and Schönefeld. More names can appear as space permits on zoom. Outer municipalities are excluded from hit testing, search, traffic and local reports. Roads and land cover stop at the Berlin outline.

## Regeneration

Use Python 3.11 or later and [uv](https://docs.astral.sh/uv/) for the import scripts. Their dependencies are pinned in the scripts and are unnecessary at runtime.

```sh
uv run --script tools/map/import_berlin.py --output /tmp/berlin-preview.json
cmp src/explore/berlin.json /tmp/berlin-preview.json
uv run --script tools/map/surroundings.py --output /tmp/berlin-surroundings.json
cmp src/explore/surroundings.json /tmp/berlin-surroundings.json
```

For offline regeneration add `--from-directory` with `land.json`, `ortsteile.json`, `bezirke.json` and `surrounding.gml` from the exact queries in the scripts. Review any changes to codes, coverage and terms before replacing the snapshots. The surroundings and [street layers](CONTEXT.md) use the checked-in base map. Update that first if its projection or extent changes, then rebuild both dependent layers and rerun the framing and selection checks.
