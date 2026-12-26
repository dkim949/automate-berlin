# School catchment year check

**Does a familiar primary school catchment number still refer to the same part of Berlin-Mitte?** A parent checking an older sibling's ESB number can compare 2026/27 with the 2027/28 planning layer and see why to recheck the district directory. This German-language pilot covers the **Bezirk Mitte** only. It cannot determine a school, a successor code, eligibility or an enrollment outcome.

## Open offline

Open [index.html](index.html) directly in a browser with JavaScript enabled, including by double-clicking it in the file manager. Keep `style.css`, `editions.js`, `compare.js` and `app.js` next to it. No build, server, accounts or installation. To smoke-test, disconnect first and reload the `file://` page.

1. Find the **ESB** column in a Mitte address directory. Use the selector, the arrows or **Alle ESB-Nummern im Überblick**. For example, directory number 1 appears as ESB 01 with map code 0101. School numbers are a separate field.
2. Compare the year rows. Blue shows 2026/27 and orange stripes show the 2027/28 plan. The pale outlines are the 2026/27 base layer. The map uses the same extent for every selection.
3. When online, **Beim Bezirk Mitte nachsehen** opens the [district's guidance](<https://www.berlin.de/ba-mitte/politik-und-verwaltung/aemter/schul-und-sportamt/schule/artikel.1419606.php#headline_1_3>). Under “Welche ist die zuständige Schule?” check the address directory for the right school year yourself. Mitte identifies its directory as authoritative and warns that another school search can show an incorrect number.

The only local input is a choice from public numbers. No free text, storage of selections, geolocation, analytics, remote map tiles or background requests. No home or child details are requested. External links are fixed, carry no selection and suppress the referrer. Opening a link connects to its publisher.

## Checked examples and limits

Snapshot checked **2026-12-12**. Each edition contains 36 distinct Mitte codes. Among 51 distinct codes across the pair, 21 occur in both, 15 only in 2026/27 and 15 only in the 2027/28 plan. These are counts of identifiers. They say nothing about how many schools opened, closed or moved.

| Try | 2026/27 | 2027/28 WFS plan | Expected offline result |
| --- | --- | --- | --- |
| ESB 01 · `0101` (initial example) | Present | Present | Separate shapes, blue northwest and striped orange farther east. |
| ESB 03 · `0103` | Present | Absent | Blue only. No replacement inferred. |
| ESB 37 · `0137` | Absent | Present | Orange only. No previous assignment inferred. |
| Nummer fehlt | Unknown | Unknown | No highlighted area or code result. Use the district directory. |

**Why the repeated codes matter.** For all 21 repeated codes the two published geometries have disjoint bounding rectangles. For example, the easternmost easting for `0101` in 2026/27 was about 387,738 m and the westernmost in the plan was about 391,282 m (EPSG:25833). These observations compare the same numeric label across two layers. They do not track a school through a renumbering.

`compare.js` checks the extrema of every ring including multipart features. It requires a gap larger than one grid unit on at least one axis. A touching or overlapping pair, even identical coordinates, yields “Grenzen unklar”. It never treats a matching code as proof of unchanged boundaries. Map rounding, line width and planning changes preclude use at address level. No address-to-polygon match was tested.

The snapshot does not refresh. The WFS labels 2027/28 **Planung**, even though [Mitte reported a decision on changes on 7 July 2026](<https://www.berlin.de/ba-mitte/aktuelles/pressemitteilungen/2026/pressemitteilung.1712163.php>). These statements refer to different publications. The page adds a historical warning from 1 August 2027 on the device clock, the day after the catalogue's coverage end. The warning neither detects a newer release nor promotes a plan to final.

## Sources and reuse

All links below checked on **2026-12-12**. Only the two official WFS layers supply bundled map data.

| Role | Evidence and scope |
| --- | --- |
| Discovery, terms and status | [Berlin catalogue record](<https://datenregister.berlin.de/api/3/action/package_show?id=einschulbereiche-wfs-30e66a67>) and [WFS capabilities](https://gdi.berlin.de/services/wfs/esb?request=GetCapabilities&service=WFS). Catalogue revision 2026-07-31, metadata modified 2026-08-28, annual update. The layer titles identify the school years and planning flag. These describe the same service. |
| Actual inputs | [2026/27 Mitte features](<https://gdi.berlin.de/services/wfs/esb?service=WFS&version=2.0.0&request=GetFeature&typeNames=esb:esb_2026&count=500&CQL_FILTER=bezname%3D%27Mitte%27&outputFormat=application/json>) and [2027/28 Mitte features](<https://gdi.berlin.de/services/wfs/esb?service=WFS&version=2.0.0&request=GetFeature&typeNames=esb:esb_2027&count=500&CQL_FILTER=bezname%3D%27Mitte%27&outputFormat=application/json>). Each returned all 36 matched records. District code `01`, name `Mitte`, string `esb`, numeric prefix of `esb_text` and MultiPolygon geometry checked. The extra spelling variation in the description of `0137` does not supply the district key. |
| Coverage cross-check | Berlin-wide [2026](<https://gdi.berlin.de/services/wfs/esb?service=WFS&version=2.0.0&request=GetFeature&typeNames=esb:esb_2026&count=500&propertyName=esb,bezname&outputFormat=application/json>) and [2027](<https://gdi.berlin.de/services/wfs/esb?service=WFS&version=2.0.0&request=GetFeature&typeNames=esb:esb_2027&count=500&propertyName=esb,bezname&outputFormat=application/json>) attribute queries returned 409 and 415 records. Filtering `bezname` for Mitte gave the same two code sets. These queries are not independent sources. |
| Parent-facing labels and next step | District [2026/27 directory, 01.08.2025](<https://www.berlin.de/ba-mitte/politik-und-verwaltung/aemter/schul-und-sportamt/schule/esb_2026_27_strassenverzeichnis_01-08-2025.pdf?ts=1754306362>) and [2027/28 directory v11, 09.11.2026](<https://www.berlin.de/ba-mitte/politik-und-verwaltung/aemter/schul-und-sportamt/schule/esb_2027_28_adressverzeichnis_v11.pdf?ts=1794492032>). The ESB column has short numbers, e.g. 1 on page 1 of the first PDF and 37 on page 2 of the second. See [Mitte's current page](<https://www.berlin.de/ba-mitte/politik-und-verwaltung/aemter/schul-und-sportamt/schule/artikel.1419606.php#headline_1_3>) for replacements. |
| Outside the city portal | [Berlin-Familie](https://www.berlin-familie.de/de/bildung/schule/themen/Anmeldung-der-Schulanfaenger.php) corroborates the relevance of checking the catchment for 2027/28, not the boundaries. [Schulwegportal Mitte](https://mitte.schulwegportal.de/) lists `k_esb_2023` in its credits, so it was excluded as stale discovery material. No third-party data, article content, PDFs, school lists or map assets were copied into the app. |

To reproduce the directory label check, inspect the ESB column across all 16 and 14 pages respectively. We used `pdftotext -bbox` and collected one- or two-digit words centered within six PDF points of the first page's ESB heading center. Zero-pad to two digits and prefix `01`. Each resulting set matched its 36 WFS codes exactly. This verifies available labels, not individual rows, private letters or how often families use the codes. Recheck the column position if the PDF layout changes.

**Amt für Statistik Berlin-Brandenburg 2026 / Einschulbereiche** · [Source](<https://datenregister.berlin.de/api/3/action/package_show?id=einschulbereiche-wfs-30e66a67>) · [CC BY 3.0 DE](<https://creativecommons.org/licenses/by/3.0/de/legalcode.de>). The catalogue specifies that credit. This adaptation filters to Mitte, retains the codes and converts rings to SVG paths, then compares and highlights selected areas. Keep attribution, source, licence and adaptation notice with the data.

## Verification and maintenance

Run from the repository root with Node.js 22+ (tested with 25.6.1).

```sh
cd projects/school-catchment-year-check
node --test
```

The five deterministic offline tests cover the exact year-only sets, common codes and multipart paths, invalid input, uncertain geometry, projection and import failures including partial or duplicate records. The synthetic rows in the import tests never enter the page.

For an optional automated browser check, in that directory with an existing Playwright installation resolvable by Node and its Chromium available, run `node browser-smoke.cjs`. No browser driver is needed for the manual smoke path above. The script opens the real file offline in a fresh browser, checks all 51 selections at 1280 and 320 px, the missing-number path, buttons, stale warning, blocked data file and external requests. On 2026-12-12 all five Node tests passed and the Playwright 1.66.0 / Chromium 160 check passed with zero external requests. No other browser engine, physical phone, resident usability session or enrollment process was tested.

**Maintainer update path** — the project maintainer should check when the plan changes or becomes final and at each annual release. No scheduled collection runs.

1. Reopen the catalogue, capabilities, district guidance and current directories. Check year labels, status, reuse terms and short numbers. Pause updates if labels cease to match. Do not infer a final release from the date.
2. Run `node prepare.cjs` online. It compares both public Mitte responses against the bundled codes and paths, reports differences and exits nonzero on changes or invalid input. On 2026-12-12 it found zero differences. It cannot detect a change solely to metadata. The 36-row expectation intentionally forces review when coverage changes.
3. For a reviewed refresh, `node prepare.cjs --print` writes a candidate to standard output only. Inspect it before replacing `editions.js`. The conversion uses x = (easting − 384800) × 10 and y = (5825500 − northing) × 10, rounded to integers. The 0.1 m grid preserves the small second ring component of `0118` in the plan. It does not imply survey accuracy.
4. Update dates, source links, year and draft labels, counts, examples, warning cutoff and test expectations together. Re-run both checks and the manual cases. If retrieval fails, retain the dated snapshot and disclose the failed refresh. Never interpret a partial response as a withdrawn code.
