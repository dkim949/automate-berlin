# Berlin Air · NO₂ in context

Before sharing a claim about a Berlin NO₂ reading, check the same hour on the previous six days **at that station**. AB30 keeps Frankfurter Allee (174, traffic) and Wedding (010, urban background) separate. The result is a short dated comparison with coverage and gaps. It makes no claim about typical city conditions, individual exposure or health.

## Run offline

Keep the files together and open [index.html](index.html) directly in a modern browser with JavaScript enabled. No installation, local server, network connection or API key is needed. The page uses local files only. It has no analytics, storage, upload or update job. External references in **Sources & method** open only when clicked.

1. Choose an hour on 12 December 2026. The saved week offers 00:00 through 22:00 CET, the hours available on the target date at capture. Each chart uses the same scale. The dark bar marks the selected date, and hatching marks a gap.
2. Check the station type, time, unit, missing dates and number of usable prior days. Recheck the publisher for revisions before sharing. **Copy note** includes the time, status and source credit. If clipboard access fails, copy the selected text manually.
3. For another week, use **Enter readings** with the [Berlin hourly table](https://luftdaten.berlin.de/pollution/no2?stationgroup=all&period=1h&timespan=lastweek) or an existing export. Choose the target date, the displayed local hour and the date you retrieved the data. Use the same two station columns throughout. Enter numbers only, with up to one decimal place (comma or point). Leave unavailable cells blank. Confirm the labels and compare. **Back to snapshot** restores the saved example. Reload to clear manual entries.

## Reading the result

- Use the publisher’s **Messzeit** label unchanged. The tool does not infer a start or end boundary. Use **Stundenwerte** for NO₂ in µg/m³, never a daily mean, index, different pollutant or converted unit.
- Each result compares the target with the arithmetic mean of available values on the six preceding calendar dates. The target is excluded. Zero counts. A blank never contributes to the denominator. The difference is target minus the unrounded mean. The display rounds to one decimal at most.
- Invalid station ID, type, unit, averaging period, date, offset or duplicate reading stops the comparison. The manual form fixes the columns and generates the timestamp labels. It cannot detect a transcription mistake, a swapped value or an incorrect source declaration. Manual entries are treated as provisional. The accepted range of 0–999.9 is an input format limit.
- Berlin civil time uses Europe/Berlin. The seven labels must all have the same UTC offset. A spring gap, repeated autumn hour or change in offset blocks that window. Choose a different week. The MVP supports target years 2000–2099 up to the retrieval date. It does not reconstruct historical changes to station classifications.
- One earlier value is enough for arithmetic. Always retain the count. No prior values means no mean. A missing target or absent mean means no difference. There is no cross-station subtraction, threshold, ranking or trend extrapolation.

## Reproduce the example

Select 15:00 CET (UTC+01:00) on 12 December 2026. Values below are provisional hourly NO₂ in µg/m³, using the integers displayed by the source table.

| Station | 6–11 Dec in order | 12 Dec | Prior mean | Difference | Coverage |
| --- | --- | ---: | ---: | ---: | ---: |
| 174 Frankfurter Allee | 29, 29, 27, 26, 27, 36 | 26 | 29 | −3 | 6/6 |
| 010 Wedding | 14, missing, 20, 27, 24, 23 | 17 | 21.6 | −4.6 | 5/6 |

For Wedding the earlier sum is 108. Divide by five because 7 December is blank. The 12 December value is not part of that sum.

## Sources and reuse

Checked 12 December 2026 in Berlin.

- [Berliner Luftgütemessnetz hourly NO₂ table for the source week](https://luftdaten.berlin.de/pollution/no2?stationgroup=all&period=1h&timespan=custom&start=06.12.2026%2000:00&end=12.12.2026%2022:00) showed an update at 22:22 on 12 December. The page describes UTF-8 semicolon CSV and MEZ/MESZ time labels. The saved subset uses the HTML table, including its rounding. The chart’s higher-precision values can produce different averages. Later source revisions may change the historical table.
- [Active stations](https://luftdaten.berlin.de/station/overview/active) identifies 174 as Verkehr and 010 as Hintergrund. Stadtrand is a separate class. The [Umweltbundesamt monitoring overview](https://www.umweltbundesamt.de/themen/luft/messenbeobachtenueberwachen/luftmessnetz-wo-wie-wird-gemessen) independently distinguishes traffic and urban background sites. Its [NO₂ data notes](https://www.umweltbundesamt.de/informationen-zur-stickstoffdioxid) explain provisional values, later corrections and possible gaps. No federal measurements or text are bundled.
- **luftdaten.berlin.de - Berliner Luftgütemessnetz / 12.12.2026** · SenMVKU, Abteilung II – Integrativer Umweltschutz · [Luftgütemessdaten](https://daten.berlin.de/datensaetze/luftdaten-berlin) · [dl-de/by-2-0](https://www.govdata.de/dl-de/by-2-0). The catalogue metadata was last changed on 10 June 2026. This is separate from the measurement and retrieval dates. The catalogue warns of quality checks and possible corrections.
- The licence permits redistribution with attribution. Retain the requested provider credit and retrieval date, dataset and licence links, and a notice of changes. Changes here include selecting two stations and 23 hours per day, arranging values by date, mapping a blank to null, and deriving charts, means, differences and coverage. The credit applies to the Berlin data. The manual workflow assumes that same source.

## Verification

Run the deterministic tests from this directory with Node.js. There are no package dependencies.

```sh
node --test
```

Observed on 12 December 2026 on macOS:

- Node v25.6.1 passed 10/10 tests, including repeat runs with UTC and Asia/Seoul host time zones. Tests cover every snapshot hour, station and metadata mismatches, duplicates, zero versus missing, malformed numbers, date rollover, leap day and both DST transitions.
- Compared all 161 timestamp pairs in the saved file with the publisher’s table and checked offsets and rounded values against the embedded chart. All 322 cells matched, with 321 numeric values and one blank. The date-filtered and rolling views agreed at capture.
- Opened the actual file URL in Chromium 160.0.8195.19 through an offline Playwright context with America/Los_Angeles as the browser time zone. At 1280×800 and 375×812 the page reported offline, loaded six local files per navigation, attempted no external requests and logged no page or console errors. Exercised all 23 hours, the sources dialog, manual edits, cancel, returning to the snapshot and reload. Checked chart label spacing at widths from 320 to 1280 pixels.
- To repeat negative checks, enter 29 March or 25 October 2026 at 02:00, then 31 March at 15:00. All three windows should stop. A retrieval date before the reading and a negative value should also stop. For a synthetic manual check use 12 July 2026 at 15:00 CEST, retrieved 13 July. Give 174 a 6 July value of 5,4 and a target of 0. Give 010 only an 11 July value of 44. Observed differences were −5.4 and unavailable respectively. Changing the hour left the new cells empty. Changing the day preserved only matching timestamps.
- Clipboard-unavailable fallback was exercised by masking clipboard access in the test page. Native clipboard transfer, Safari, Firefox, physical phones, later source revisions and resident outcomes were not verified. The five-claim usefulness check requires separate resident validation.

## Maintenance

The snapshot stays dated. The project maintainer can check the table, station classes, units, clock convention and reuse terms monthly and refresh on demand. Allow about 30 minutes for the format check. If anything changes, stop using affected comparisons until verified. For a refresh, select a complete target window, update the local matrix in `snapshot.js`, date and hour labels, credits, example and tests together, then repeat the source comparison and offline browser checks. No automated collection is configured.
