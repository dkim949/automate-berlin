# Solardächer im Vergleich

AB24 helps a Berlin residents’ group choose which buildings to discuss at a solar meeting. Compare **three public building IDs** by modelled suitable roof area, estimated standard module count and shading. Bring a ranking disagreement to the meeting as a question for the building manager.

## Open locally

Keep the files together and open [index.html](index.html) directly in a browser with JavaScript enabled. The German UI runs on `file://` without installation, a server, an account or a connection. Node is only needed for tests. The page uses local assets, makes no external requests and has no telemetry or application storage. Avoid private information. The app does not save edits.

1. In **Öffentliche Beispiele**, choose three different IDs from a small Berlin extract. A, B and C are row labels. Each numeric ID is the suffix of a public `c_gebaeude.<id>` feature. A building can include several roof surfaces.
2. Read both ranks. A larger area can correspond to fewer modules. Compare the three shading shares separately. **Drucken** prints the current comparison with IDs and the source status.
3. For other public buildings, use **Eigene Werte**. Copy three rows from one edition of the same official layer, using the fields below. The page marks these entries as unverified. It cannot look up an ID or check the data date offline.
4. Before relying on the comparison, open **Gebäude im Solarrechner prüfen**. Copy the official building URL into a separate online tab when ready. For manual entries use the original feature’s `solarrechner_link`. Check the outline against the intended building in the [Umweltatlas](https://www.berlin.de/umweltatlas/energie/solaranlagen/fortlaufend-aktualisiert/karten/artikel.1646898.php) and review assumptions in [Solarrechner Berlin](https://solarrechner.berlin.de/). Set aside any building whose identity is uncertain. IDs may change across releases.

## What the numbers mean

| Field in the Gebäude layer | Interpretation and manual entry |
| --- | --- |
| `id` | Positive public ID, 1–9 digits, no leading zero. No address or household details. |
| `geeignete_flaeche` | Modelled suitable area. **m² is an assumption** because the field dictionary omits the unit. Enter a nonnegative value with at most one decimal place, comma or point, without thousands separators. |
| `anzahl_standardmodule` | Nonnegative whole number supplied by the model. The tool does not infer a panel size or divide the area by a constant. |
| `verschattung_selten_anteil`, `verschattung_haeufig_anteil`, `verschattung_meist_anteil` | Area shares in rarely, frequently and mostly shaded classes, in that order. Multiply each fraction by 100 for entry. For example, 0.84, 0.08 and 0.08 become 84, 8 and 8. Enter three whole percentages totalling 100 or leave all three blank for unknown. |

Area and count fields accept up to seven digits before any decimal separator. Empty required fields, duplicate IDs, positive counts at zero area and inconsistent percentages block comparison. Equal values share a rank, so two leaders are followed by rank 3. Each blue bar is relative to the largest selected value for that metric, starting at zero. The summary checks all three pairs for strict reversals. In their absence it shows ties or the difference between the largest and smallest areas.

The model uses ALKIS cadastral data and LoD2 buildings. Orientation and roof type matter and very small surfaces are excluded. Monthly shading grids inform the annual classes. The shares do not measure lost energy or explain why module ranks change. **Screening only.** No structural or electrical assessment, approval, generation estimate, financial analysis or installation recommendation. Actual conditions, ownership and association with a particular cooperative are unknown.

## Public sources and reuse

Checked 2026-12-12, Berlin time. The Senatsverwaltung für Wirtschaft, Energie und Betriebe publishes *Solarpotenzial – Solarrechner (Umweltatlas)*. The [data basis](https://www.berlin.de/umweltatlas/energie/solaranlagen/fortlaufend-aktualisiert/datengrundlage/) dates the analysis to 2025-09-17. [Dataset metadata](https://gdi.berlin.de/geonetwork/srv/ger/csw?service=CSW&request=GetRecordById&version=2.0.2&outputschema=http://www.isotc211.org/2005/gmd&elementsetname=full&id=d721672d-e309-4fcf-8159-92e405637d1a) distinguishes creation on 2025-09-17 from publication on 2026-02-17. The [catalogue entry](https://datenregister.berlin.de/api/3/action/package_show?id=solarpotenzial-solarrechner-umweltatlas-wfs-1b8d9a01) was modified on 2026-08-12. None of these dates indicates an on-site inspection.

- The catalogue and the service’s own [WFS GetCapabilities](https://gdi.berlin.de/services/wfs/ua_solarpotenzial_solarrechner?request=GetCapabilities&service=WFS) both specify [Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). GovData permits modification and redistribution. Only selected public data are included. No third-party maps, page content or logos are bundled.
- The [field dictionary, page 1](https://gdi.berlin.de/data/ua_solarpotenzial_solarrechner/docs/Datenformatbeschreibung_solarpotenzial_solarrechner.pdf), [layer description](https://gdi.berlin.de/data/ua_solarpotenzial_solarrechner/docs/inhaltliche_beschreibung_solarpotenzial_solarrechner.pdf) and [method for map 08.09.4](https://www.berlin.de/umweltatlas/energie/solaranlagen/fortlaufend-aktualisiert/methode/) describe the building values and limits. [DELPHI IMM’s calculator announcement](https://delphi-imm.de/cms/portal/neuigkeiten/solarrechner-berlin-der-delphi-imm-ist-online), dated 2025-11-21, describes the separate individual-building workflow. The developer’s description does not independently validate the model estimates.
- [Exact WFS bounding-box query](https://gdi.berlin.de/services/wfs/ua_solarpotenzial_solarrechner?service=WFS&version=2.0.0&request=GetFeature&typeNames=ua_solarpotenzial_solarrechner:c_gebaeude&count=100&bbox=13.439,52.514,13.445,52.517,EPSG:4326&outputFormat=application/json) returned 53 features, below the limit of 100. All 24 with `gebaeudefunktion` equal to `Wohnhaus` are in [buildings.js](buildings.js), sorted by ID. This is a local example, with no claim of representativeness. We kept the fields above and the public coordinate pair from each calculator URL. We omitted outlines, addresses and all other fields. The UI encodes the URL’s space as `%20` and displays it as plain text.

## Verification

Run `node --test` in this directory. No dependency installation or network needed.

Observed on 2026-12-12 with Node 25.6.1 and headless Chromium 160.0.8195.19 on macOS:

- All eight tests passed. Five explicit triples cover agreement, reversal below a shared leader and reversed leaders. Checking every combination of three in this extract yielded 108 of 2,024 with at least one reversal, including 41 with different leaders. These overlapping combinations describe this extract alone.
- A [second query by ID](https://gdi.berlin.de/services/wfs/ua_solarpotenzial_solarrechner?service=WFS&version=2.0.0&request=GetFeature&typeNames=ua_solarpotenzial_solarrechner:c_gebaeude&count=24&outputFormat=application/json&CQL_FILTER=id%20IN%20(31552,31964,32057,32172,32183,32313,32401,32671,33151,33203,33312,33400,33555,33617,33800,33994,34156,34171,34380,34761,34805,34987,35082,35585)) reproduced all 24 stored rows. In the [same box with EPSG:4326 geometry](https://gdi.berlin.de/services/wfs/ua_solarpotenzial_solarrechner?service=WFS&version=2.0.0&request=GetFeature&typeNames=ua_solarpotenzial_solarrechner:c_gebaeude&count=100&bbox=13.439,52.514,13.445,52.517,EPSG:4326&outputFormat=application/json&srsName=EPSG:4326), each calculator point (longitude first for GeoJSON) fell inside exactly one of the 53 returned outlines and matched its feature ID. This checks internal consistency only.
- Browser check with Playwright, a fresh offline context and a local file URL found six local resources, zero external requests and no page or console errors. Tested selection, manual entry, validation, handoff text and print styles. Checked widths from 320 to 1440 CSS pixels. No physical print, live calculator session, resident study or other browser was verified.

### Repeat the browser check

1. Set the browser offline before opening the file. Monitor requests. Expect local files only. A (33617) has 556.5 assumed m² and 208 modules, B (33555) has 548.7 and 217, C (32313) has 409.7 and 148. A has 7.8 more area units and nine fewer modules than B.
2. Set A to 33555. Expect a duplicate warning, hidden ranks and disabled print button. Change A to 33203 for agreement. Try 33800, 31964, 33312 for three reversed pairs.
3. In manual mode use the [public eight-building query](https://gdi.berlin.de/services/wfs/ua_solarpotenzial_solarrechner?service=WFS&version=2.0.0&request=GetFeature&typeNames=ua_solarpotenzial_solarrechner:c_gebaeude&count=8&CQL_FILTER=gebaeudefunktion%3D%27Wohnhaus%27&outputFormat=application/json). Enter IDs 6, 5 and 7 with area/count pairs 136.9/41, 121.6/47 and 65/24. Expect a 15.3 area difference and six fewer modules on 6. Blank shading stays unknown. Try 64, 34, 1 on ID 6 to block output, then 64, 34, 2 to recover. Verify print preview shows IDs and the unverified status.

## Maintenance

The meeting organiser should check the model edition and identity before each meeting. A project maintainer should check the layer annually and after changes. Reopen the licence, schema and bounding-box query. Check pagination, feature IDs, footprints, calculator links, field precision and shade totals before refreshing the extract and dates. Repeat the tests and browser cases, updating expected values only after source review. If terms, units or identity become unreliable, withhold affected examples and use independently checked inputs. No refresh runs automatically.
