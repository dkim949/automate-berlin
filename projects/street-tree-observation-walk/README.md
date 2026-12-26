# Street tree observation walk · Baumrunde

**Which stretch of Fritz-Reuter-Allee in Berlin-Neukölln should our group choose to compare three trees?** Pick one of three sections and take a German observation sheet and its separate answer key. Each set has three different species and three different recorded planting years. This pilot covers one street. Check the trees in person before relying on the sheet.

## Run offline

Keep the folder together and open [index.html](index.html) directly in a modern browser with JavaScript enabled. The address should start with `file://`. No server, installation, account, internet connection or location permission is needed. The six runtime files are `index.html`, `style.css`, `twig.svg`, `inventory.js`, `selection.js` and `walk.js`.

1. Choose a section. On **Beobachtungsblatt**, match A, B and C to the location hints and site numbers. Compare bark, crown and leaves or buds. Which was planted first?
2. Type short observations or use **Drucken** for a paper copy. Switch to **Lösungen** to check German and botanical names and planting years. Print this view separately. Reprint both if the selection changes.
3. Use **Auslassen** for an absent, replaced, inaccessible or uncertain tree. The tool tries another combination. **Rückgängig** restores the last omission in that section. Stop if fewer than three suitable trees remain or two of the five candidates fail a field check. Choose another section if needed.

Notes and omissions belong to the site, including 89 in both numbered sections. They stay in memory until reload. No tracking, storage, geolocation, network lookup or submission. The source links in **Daten & Hinweise** are optional external visits. Printed sheets can include your notes.

## Scope and evidence

The initial choices are ordered north to south. Distances are approximate straight-line spans between the most widely separated points.

| Section | Sites A / B / C | Recorded years | Span |
| --- | --- | --- | --- |
| Nr. 105–117 | 89 / 93 / 96a | 1935 / 1975 / 2001 | 79 m |
| Nr. 99–105 | 86d / 88b / 89 | 2001 / 2006 / 1935 | 52 m |
| Blaschkoallee | 1a / 1d / 145 | 1992 / 2001 / 1990 | 36 m |

The default example compares a Berg-Ahorn opposite 105, a Pyramiden-Hainbuche opposite 111/113 and an Eschen-Ahorn opposite 117. Planting year is a register field. It does not establish a tree’s age, its current identity or whether a sign exists. Site numbers are inventory references. The field group must resolve ambiguous locations, especially the abbreviated corner references at Blaschkoallee. Skip uncertain matches.

Five candidates per section were chosen by hand. The first valid combination in the listed priority order wins. [Selection](selection.js) requires unique site and GIS IDs, different botanical binomials (cultivars count as the same species), distinct known planting years through the provider year and all pairwise distances between 10 and 80 m inclusive. These pilot bounds reduce confusion between close points and keep the exercise compact. The north-up sketch uses Euclidean distances in EPSG:25833, rounded to metres for display. Crown symbols are illustrative. No walking route, crossing, accessibility or visibility has been verified.

### Sources checked 12 December 2026

- **Discovery and reuse.** The [Berlin registry entry](https://datenregister.berlin.de/api/3/action/package_show?id=baumbestand-berlin-wfs-48ad3a23) identifies Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin as the author of *Baumbestand Berlin – WFS*. Provider update 9 April 2026. Catalogue metadata modified 21 April 2026. Both the registry and [WFS capabilities](https://gdi.berlin.de/services/wfs/baumbestand?request=GetCapabilities&service=WFS) specify [Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). GovData permits copying, adaptation and redistribution without conditions. Credit is retained for traceability.
- **Actual input.** The [first 20 features](https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&version=2.0.0&request=GetFeature&typeNames=baumbestand:strassenbaeume&count=20&CQL_FILTER=strname%3D%27Fritz-Reuter-Allee%27&outputFormat=application/json) included 89 and 93 but only two species. The [street query](https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&version=2.0.0&request=GetFeature&typeNames=baumbestand:strassenbaeume&count=200&CQL_FILTER=strname%3D%27Fritz-Reuter-Allee%27&outputFormat=application/json) returned 133 of 133 reported matches. This count describes the service response, not completeness on the street. [Inventory](inventory.js) contains 14 selected records. In column order they are `standortnr`, `gisid`, `hausnr`, `art_dtsch`, `art_bot`, numeric `pflanzjahr` and point easting/northing rounded to 0.01 m. That rounding says nothing about survey accuracy. The UI expands `gü.` as *gegenüber* and `Blaschkoa.` as *Blaschkoallee* and displays the first German name when aliases are listed.
- **Community comparison.** [Gieß den Kiez](https://www.giessdenkiez.de/) supports tree discovery and coordinated watering. Its [CityLAB Berlin description and FAQ](https://citylab-berlin.org/projekte/giess-den-kiez/) trace location, species and planting year to the same municipal inventory and warn of outdated entries. This supports the staleness warning only. No independent confirmation of individual trees, labels or replacements. No community records, map tiles or site assets are used.

## Verify

From `projects/street-tree-observation-walk/` run the deterministic offline tests with Node.js (tested with 25.6.1).

```sh
node --test
```

All nine tests passed on 12 December 2026. They cover the reference selections, all 96 section/omission combinations, duplicate or missing data, cultivars, year conflicts, invalid coordinates, distance boundaries and fallback order.

### Browser smoke test

Use a fresh offline browser tab.

1. Open `index.html` directly. Confirm 89, 93 and 96a with a 79 m span and no answers. Type a note for 89. Print the sheet, switch to **Lösungen** and print again. Expect 1935, 1975 and 2001 on the key and the note only on the sheet.
2. Return to the sheet. Omit 89 and expect 90, 93 and 96a. Omit 93 too. Expect the two-failure notice and no printable selection. Undo twice. Omit 96a alone and expect no qualifying triple. Undo.
3. Check both other sections against the table. The note on 89 follows it. At Blaschkoallee omit 1a and expect 1b, 1d and 145. Open and dismiss the data dialog. Reload to restore the initial sheet with no notes.

Observed in an isolated offline Chromium 160 session on 12 December 2026. The direct file passed the interaction checks, with no external requests or console errors. Both views of each section fit at 11 viewport widths from 320 to 1440 px without horizontal overflow. The print control invoked the print command with a test stub. Browser PDF output was checked separately. All six default views produced a single A4 page each, including worksheets with 80-character notes. Physical printing, other browser engines and on-street conditions remain untested.

## Update before outings

The project maintainer should repeat the rights and data checks before each outing and after each new inventory release. There is no scheduled refresh. This optional online comparison reads public records and writes no files.

```sh
curl -fsSL 'https://gdi.berlin.de/services/wfs/baumbestand?service=WFS&version=2.0.0&request=GetFeature&typeNames=baumbestand:strassenbaeume&count=200&CQL_FILTER=strname%3D%27Fritz-Reuter-Allee%27&outputFormat=application/json' | node check-snapshot.js
```

On 12 December 2026 all 14 bundled records matched among 133 street records. A partial response, changed coordinate system, missing site or changed field fails the check. If the street exceeds the limit, request a complete response before comparing. If data or terms cannot be confirmed, retain the previous dates and pause the affected exercise. Review changes manually against the public records, revise the candidate lists and dates in `inventory.js`, update the examples and tests, then repeat both checks and the field check. Never infer a replacement or a planting year from a neighbouring record.
