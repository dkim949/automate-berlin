# Sources and limitations

Checked 2026-12-01. The local example generates one fictional record. The original source code and schema came from [dkim949/dk-crime-map at 5eb1a55](https://github.com/dkim949/dk-crime-map/tree/5eb1a55667bbb991e63adf49ae7f71e1db9c0333). No incident records, personal submissions or database contents were exported.

## Data behind the historical project

- **Police publications:** [Polizei Berlin, current releases](https://www.berlin.de/polizei/polizeimeldungen/). These are selected publications, not a census of incidents. Read the original for context and corrections. The [publisher's terms](https://www.berlin.de/polizei/allgemeine-seiten/artikel.40141.php) distinguish individual press releases from copying the website collection. This migration does not redistribute article text or run the collector.
- **Bicycle thefts:** [Polizei Berlin dataset description](https://www.berlin.de/polizei/_assets/dienststellen/lka/datensatzbeschreibung.pdf). The source describes recorded thefts with time-window exclusions and area-level geography. A planning-area point must not be interpreted as the location of a particular bike. No theft rows are shipped or fetched by the example.
- **Community reports:** legacy code only. Synthetic examples are for local testing; do not enter personal information or connect the demo to a production database. Live source freshness and retention were not verified.

## Attribution for the packaged display geometry

The old map files did not document their exact export. The three display assets in this copy were regenerated from official public layers instead of assuming the old files' license.

| Asset | Publisher / source | Changes and terms |
| --- | --- | --- |
| `frontend/public/berlin-bezirke.geojson` | Geoportal Berlin, [ALKIS Berlin Bezirke – WFS](https://gdi.berlin.de/services/wfs/alkis_bezirke?service=WFS&request=GetCapabilities) | Twelve district polygons. WGS84 export, simplified geometry, rounded coordinates, renamed display attributes. [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). |
| `frontend/public/lor-planungsraeume.geojson`, `frontend/public/lor-centroids.json` | **Amt für Statistik Berlin-Brandenburg / Lebensweltlich orientierte Räume (LOR) (01.01.2021)**, [official WFS and license metadata](https://gdi.berlin.de/services/wfs/lor_2021?service=WFS&request=GetCapabilities) | [CC BY 3.0 DE](https://creativecommons.org/licenses/by/3.0/de/). 542 polygons: simplified, rounded, attributes mapped to the legacy format. The point lookup holds one representative interior point per polygon, in `[latitude, longitude]` order. The filename is historical; the positions are not incident coordinates. |

Map tiles are requested separately from CARTO using OpenStreetMap data. The map displays their attribution; no tiles are bundled. These source-specific licenses do not relicense the whole repository.

### Refresh or reproduce the geometry

Start from this directory. Use a disposable working directory for the two downloads. The script takes local exports, not credentials. It does not update a service.

```sh
curl -fsSG 'https://gdi.berlin.de/services/wfs/alkis_bezirke' --data 'service=WFS&version=2.0.0&request=GetFeature&typeNames=alkis_bezirke:bezirksgrenzen&outputFormat=application/json&srsName=CRS:84' -o /path/to/work/districts.json
curl -fsSG 'https://gdi.berlin.de/services/wfs/lor_2021' --data 'service=WFS&version=2.0.0&request=GetFeature&typeNames=lor_2021:a_lor_plr_2021&outputFormat=application/json&srsName=CRS:84' -o /path/to/work/zones.json
# Use a separate tools environment with Shapely 2.x installed.
python tools/prepare_boundaries.py /path/to/work/districts.json /path/to/work/zones.json /path/to/work/display
```

Compare the output with `frontend/public/` before replacing anything. Check the provider's license, district names, and planning-area vintage on every refresh. Do not mix the 2021 IDs with a later planning geography without checking the join.
