# Phase 7. Before leaving home

Decide when to go out, check conditions around a selected area and find facilities without sharing a device location. Keep official warnings prominent. Existing road labels and district release counts should stay meaningful when new data is available or a source fails.

## Selection

We checked the sources on 2026-12-30 Berlin time. Priority reflects how often a resident can use the result, how well the source can locate it, and how much extra data and maintenance it requires.

| Priority | Resident task | Decision |
| --- | --- | --- |
| 1 | Choose a time to leave | Add short precipitation intervals and apparent temperature to the existing weather request. Expose daylight and hourly precipitation chances. |
| 2 | Find a usable WC | Include a dated city directory offline. Show one chosen site at a time and offer optional walking directions. |
| 3 | Check air quality and pollen | Fetch a single set of readings for Berlin on demand. State which data is station-specific and which forecast covers the entire region. |
| 4 | Find a district event | Link to the official calendar for the selected district. No background requests or guessed locations. |
| Later | Check service changes on transit | [VBB](https://production.gtfsrt.vbb.de/) reported incomplete coverage. Revisit when route and time coverage can be checked against the operators. |
| Later | Find drinking water | The [city directory](https://daten.berlin.de/datensaetze/trinkwasserbrunnen-wfs-47dba2c3) lists May to October. Review operating restrictions before spring. |

## Source contracts and maintenance

### Short-term conditions

[Open-Meteo DWD ICON](https://open-meteo.com/en/docs/dwd-api) provides forecasts for one representative point. [Time conventions](https://open-meteo.com/en/docs) apply to preceding intervals. Eight consecutive 15-minute totals in millimetres begin at the start of the current quarter hour. For example, the model value ending at 14:15 belongs to 14:00 through 14:15. Missing intervals suppress the strip. Changing day, sleep and stale readings must never revive an old forecast. A wet interval can include snowfall. Hourly probabilities are a separate quantity. The app does not infer a warning from either field. The [non-commercial terms](https://open-meteo.com/en/terms) and [CC BY 4.0 attribution](https://creativecommons.org/licenses/by/4.0/) described in [Phase 6](PHASE-6.md) still apply.

### Public toilets

The [Berlin Geoportal dataset](https://gdi.berlin.de/geonetwork/geonetwork/api/records/d2c21f9d-3bdf-44d5-bc6e-5edf4b305fbe) and [field definitions](https://gdi.berlin.de/data/toiletten/docs/Datenformatbeschreibung_Oeffentliche_Toiletten.pdf) describe public facilities including partner businesses. Source license [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). The WFS response includes 537 records on the retrieval date. The app projects longitude and latitude onto the existing map and requires the resolved district to agree with the source. Two locations (5002 and 6103) disagreed. They remain in the snapshot for audit and are excluded from results and deep links. The 535 usable entries cover all 12 districts. Of those, 329 list a zero fee, 372 give affirmative accessibility information and 316 list 24h. Unknown prices and partial access never qualify for the corresponding positive filters. The map makes no claim that a venue is open, accessible along a specific route or functioning now.

Refresh at each release and review quarterly. From the project root run `python3 -B tools/map/toilets.py` or pass `--source` with a saved response. The importer targets the [toiletten WFS](https://gdi.berlin.de/services/wfs/toiletten?service=WFS&request=GetCapabilities) in WGS 84, checks completeness and duplicate IDs, then saves only directory fields. Recheck missing fields, conflicting districts, terms and data date. Update the independent exclusions in the browser fixture after confirming any change. Area labels use the [atlas projection](tools/map/README.md). Listed distances start at the map centre. The optional [Google Maps link](https://developers.google.com/maps/documentation/urls/get-started) sends the published destination only when opened. Berlin Now supplies no origin.

### Environmental feeds

The live reader fetches fixed public URLs while the live weather panel is open. Area changes reuse the same data. The standalone file and effect previews make no air or pollen requests. Closing the panel stops refresh and cancels pending browser requests. Data stays in memory. An unavailable source does not suppress the other.

- [Berlin air network](https://luftdaten.berlin.de/lqi), [API](https://luftdaten.berlin.de/api/doc), [terms](https://daten.berlin.de/datensaetze/luftdaten-berlin). Attribution for the check was luftdaten.berlin.de - Berliner Luftgütemessnetz / 2026-12-30, [DL-DE BY 2.0](https://www.govdata.de/dl-de/by-2-0). The app selects and translates the published hourly composite grade. Station metadata refreshes daily and grades every 15 minutes. There were 15 active stations. Use the nearest active station to the weather point even if its reading is missing. The grade describes that station only. Keep the site type and approximate distance visible. Reject ambiguous, invalid, future or three-hour-old readings and snapshots checked 30 minutes ago or earlier.
- [DWD regional pollen forecast](https://opendata.dwd.de/climate_environment/health/alerts/s31fg.json), [field definitions](https://opendata.dwd.de/climate_environment/health/alerts/Beschreibung_pollen_s31fg.pdf) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Use region 50, Brandenburg and Berlin. Eight types have seven levels, including intermediate bands. Only recognized levels are translated. Use the issue date to select today and tomorrow, even before the next morning update. Refresh hourly and discard issues 30 hours old. These are regional forecasts. Consult the source for guidance.

### District events

[Berlin's official directory](https://www.berlin.de/land/veranstaltungen/bezirke/) maps each borough to its own calendar number. Localities use the parent district link and the city view uses the full calendar. Recheck the twelve links at release. The [Kulturdaten API](https://kulturdaten.readme.io/reference/introduction) returned 165 event records for December 30 and 31 with 60 distinct location references. The event records lacked venue coordinates. A sample venue included an address. Reconsider inline event listings when location matching, schedule changes and cancellation coverage can be verified without a request per venue or inferring the location from the publisher.

## Checks

Run `npm test`, `npm run test:reader`, `npm run build` and the [browser checks](README.md) from the project directory. The 0.7.0 checks covered the following.

- 48 TypeScript and 20 Python tests, including malformed intervals, Berlin midnight and daylight saving changes, station selection, partial data, WC filters, response validation and refresh intervals.
- `node tools/check/outdoors.cjs` checked touch and desktop input, English, German and Korean, WC coordinates and history, event links with feeds off, delayed loading, cache reuse and unavailable environmental data. Four viewports ranged from 320 pixels to 1,440 pixels wide.
- `node tools/check/framing.cjs` checked 109 regions at ten sizes, including the added WC shortcut. A separate comparison with the original unsimplified ALKIS locality geometry matched the displayed locality for every projected WC.
- Live checks read the public weather, station, air and pollen endpoints. Phone checks used Chrome emulation. Actual mobile devices, Safari, external routing accuracy and on-site accessibility remain unverified.
