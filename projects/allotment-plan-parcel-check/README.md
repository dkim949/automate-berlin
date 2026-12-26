# Allotment plan parcel check

**AB25 · Berlin · KEP 2030, August 2020**

Which part of an allotment should I ask the association to confirm? A garden name can point to several plan numbers, and one number can cover several classifications. This German-language pilot puts the published parts side by side and prepares a question about an offered plot.

## Open offline

Open [index.html](index.html) directly in a modern browser with JavaScript enabled. Keep `index.html`, `style.css`, `garden.svg`, `kep-data.js`, `plan.js` and `app.js` together. No build, server, accounts or network access are required. External source links need a connection.

1. The initial example is **Kissingen, Charlottenburg-Wilmersdorf, 04093**. Search by name, district or KEP number. Check both name and district before choosing. Arrow keys and Enter also work. Escape cancels the search.
2. Compare all recorded parts under that number. The table quotes the historical German WFS classifications. A letter identifies a *Teilfläche*, which can contain many individual *Parzellen*.
3. Leave **Unbekannt** selected unless a KEP letter is explicitly given. Selecting a letter highlights the corresponding row and changes the question to request confirmation. **Frage kopieren** copies the question locally or selects it for manual copying if clipboard access is blocked. Nothing is sent.

The search also recognizes an exact plan reference such as `04093b`. This opens the whole group. Only the resident chooses the letter for the question. A street, local block, plot number or listing cannot establish a match here. Without dated confirmation, keep the assignment unknown. The pilot makes no assessment of current planning status, tenure, legal rights, lease duration or availability.

## Evidence and scope

Checked **2026-12-12**. The year 2030 belongs to the plan title. The categories come from **August 2020**.

| Role | Source and check |
| --- | --- |
| Discovery and edition | [Berlin Open Data](https://daten.berlin.de/datensaetze/kleingartenentwicklungsplan-2030-entwicklungskategorien-wfs-963652d1) and its [registry record](https://datenregister.berlin.de/api/3/action/package_show?id=kleingartenentwicklungsplan-2030-entwicklungskategorien-wfs-963652d1) describe the same service. The provider date is 2020-08-20. The catalogue metadata changed on 2026-03-09. |
| Classification input | [Exact WFS GetFeature request](https://gdi.berlin.de/services/wfs/kleingartenentwicklungsplan2030?service=WFS&version=2.0.0&request=GetFeature&typeNames=kleingartentwicklungsplan2030:kleingartenentwicklungsplan2030&count=1100&propertyName=nr_kep,teil,name_der_k,entwicklung&outputFormat=application/json) from Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin. The service reported 1,065 matched and 1,065 returned. The local extract uses only `nr_kep`, `name_der_k`, `teil` and `entwicklung`. No geometry, contacts, addresses or offers are stored. |
| Reuse | Both the catalogue and [WFS GetCapabilities, Fees and AccessConstraints](https://gdi.berlin.de/services/wfs/kleingartenentwicklungsplan2030?request=GetCapabilities&service=WFS) identify [Datenlizenz Deutschland – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). It permits copying, adapting and redistributing these data. The extract sorts rows and replaces repeated labels with keys. The wording is in `plan.js`. |
| Edition and district check | The [Senate plan page](https://www.berlin.de/sen/uvk/natur-und-gruen/stadtgruen/gaertnern-in-der-stadt/kleingaerten/kleingartenentwicklungsplan/) dates adoption to 2020-08-25. The WFS description says 2020-08-20. Both dates are disclosed in the app. The [plan appendix, district tables 22–44](https://senstadt-bln.de/irimages/kep_broschuere_anhang.pdf#page=8) provided the district headings for the two-digit prefixes. Selected rows were cross-checked against the appendix. This is the same plan, not an independent survey. |
| Independent local context | The [Am Stadtpark I association's plan notes](https://kolonieamstadtpark.de/unsere-gartenkolonie-mitten-in-der-stadt/lageplan/) describe numbered blocks and flag an overlay that still includes a block given up in 2023. The text provides no mapping to KEP letters. This informs the warning on 04083 and the request for a dated plan. [The association's copyright notice](https://kolonieamstadtpark.de/impressum/) reserves rights. No map, directory, contact details or site text are bundled. |
| Local input | The query and optional letter stay in browser memory. They choose records and wording only. There is no storage, telemetry, form submission or live lookup. |

### How to read the extract

The import excludes 14 replacement-area records (`1 E Ersatzflächen`). The remaining 1,051 rows have 877 distinct five-digit IDs. **145 IDs** have multiple parts, **116** of those have differing labels. The other 732 IDs have a single row, which cannot support a comparison. The count describes this response only.

Leading zeros, gaps in part letters, different names under one ID and same-name alternatives are preserved. A dash or null is displayed as *Ohne Angabe*. The exact WFS label *Bahnflächen* is unnumbered in this response. The app supplies no inferred code or ranking. Seven IDs have varying names across parts, so the table shows each source name. The illustration is original and decorative, with no geographic meaning.

| Manual offline smoke case | Expected result |
| --- | --- |
| Search `Kissingen` | Separate entries for Pankow 03078 and Charlottenburg-Wilmersdorf 04093. The former has one row. |
| Select 04093 | Parts a, b, c show 1, 3, 1 respectively, matching [appendix p. 23](https://senstadt-bln.de/irimages/kep_broschuere_anhang.pdf#page=23). Select b and check the question mentions b, the number, the dated KEP and a request for a dated plan. |
| Switch to 04096, then 04083 | Oeynhausen has 2, 2. Am Stadtpark I has 3, 5, 3 and a local caution. See [appendix pp. 22–23](https://senstadt-bln.de/irimages/kep_broschuere_anhang.pdf#page=22). The letter resets on each change. |
| Search 04057, then `04057b` | Schleusenland I and II share an ID with a and c only. The absent letter returns no match and hides the previous question. |
| Search 99999 | No result in this snapshot. No conclusion about existence today. |

## Verification

Run from `projects/allotment-plan-parcel-check/`. Only the optional browser run needs Playwright and its Chromium browser available in the maintainer environment.

```sh
node --test
node --test browser-check.cjs
```

If Playwright is installed outside Node's lookup path, set `NODE_PATH` to the directory containing the `playwright` package for the second command. Neither test run fetches the WFS.

On 2026-12-12 with Node 25.6.1, **8/8** deterministic tests passed. They cover totals, order, example classifications, ambiguous names, missing and malformed data, duplicate and unknown labels, partial imports and cautious questions. **3/3** browser checks passed with Playwright 1.66.0 and headless Chromium at widths 1366, 390 and 320 px. They open the real `file://` entry offline, check local resources, keyboard and pointer selection, adverse cases, text selection, source disclosure and page width. Clipboard writes are simulated for success and denial to leave the system clipboard untouched. The desktop and narrow layouts were also inspected visually.

Unverified items include real clipboard permissions, other browser engines, physical devices, agreement of every row with the PDF, changes since this historical edition and actual offer-to-section matches. No residents or associations were contacted. Resident demand and time saved are unknown.

## Maintenance

A project maintainer should check quarterly for a successor plan, changes to the service, terms or definitions, and the independent warning. Keep different editions separate. Do not refresh the displayed date simply because the catalogue changed.

To check the pinned edition from this directory, run the following in a shell with `pipefail`. It reads the public source and compares the rebuilt output to the bundled file without changing it.

```sh
set -o pipefail
curl -fsSL --max-time 60 'https://gdi.berlin.de/services/wfs/kleingartenentwicklungsplan2030?service=WFS&version=2.0.0&request=GetFeature&typeNames=kleingartentwicklungsplan2030:kleingartenentwicklungsplan2030&count=1100&propertyName=nr_kep,teil,name_der_k,entwicklung&outputFormat=application/json' \
  | node build-data.cjs | cmp - kep-data.js
```

This comparison passed byte for byte on 2026-12-12. The importer rejects partial responses, changes to the reviewed counts, unknown labels and ambiguous part keys. For a changed source, inspect the edition and licence first. Review differences against the appendix, especially missing letters and namesakes. Only after resolving differences, regenerate the data, revise the dated copy, expected counts, categories and tests together, and repeat both test runs. If an edition becomes unclear, withhold affected comparisons. If residents cannot identify the KEP section from a dated plan or association confirmation, stop at the question and reassess the pilot.
