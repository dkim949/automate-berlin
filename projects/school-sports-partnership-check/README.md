# School sports partnership check · Schulsport in Mitte

AB13 helps a parent put two questions about sports partnerships on the next school meeting agenda. The German interface compares three Mitte primary schools using their Berlin school numbers (BSN). It prepares a request for **one** selected school. A listing cannot establish current activity, participation or free places.

## Run locally

Keep this folder together and open [index.html](index.html) directly in a modern browser with JavaScript enabled. On macOS, double-click the file in Finder. The page runs from `file://` without a server, install, sign-in or network connection.

1. Choose two different sports in the column headers. The five options are volleyball, basketball, football, handball and gymnastics.
2. Select a school row. Read **Abgleich mit der Schule** alongside the Berlin entries. Each sport has one unresolved question, including when a partner is listed.
3. Review **Deine Anfrage**. **Drucken** prints the selected request with the supporting notes. **Kopieren** copies the request and its source dates. If the browser denies clipboard access, the page selects the draft for manual copying.
4. Use **Quellen & Hinweise** to open the [local source notes](sources.html). Only following an external citation there needs internet.

There are no free-text fields, child records, contacts, embedded remote resources, storage, analytics or submission actions. The app does not contact a school. Copying and printing are explicit user actions. No API keys, paid services or scheduled refreshes are needed.

## Reading the comparison

The Senatsverwaltung für Bildung, Jugend und Familie Berlin gives **15 September 2025** as the provider date for [Sportkooperationen an Berliner Schulen](https://daten.berlin.de/datensaetze/sportkooperationen-an-berliner-schulen-wfs-83b6f2b0). The [register](https://datenregister.berlin.de/api/3/action/package_show?id=sportkooperationen-an-berliner-schulen-wfs-83b6f2b0) changed on 13 October 2026. Neither date specifies when any partnership started or ended. All sources were checked on **12 December 2026**.

| Berlin label | Meaning for the selected sport | Example to reproduce |
| --- | --- | --- |
| Verein genannt | A club and activity are paired in `schul_ver` or `pms`. Confirm whether it runs this school year. | 01G01 lists Viktoria Mitte for volleyball. The school’s 2026/27 plan lists football and gymnastics with the club, with no volleyball entry found. |
| Projekt | A separate project is associated with the activity by a school publication. Ask who can participate. | 01G07 lists ALBA macht Schule in `and_proj`. Its January 2025 school programme links the project to basketball. |
| Kein Eintrag | No unambiguous Berlin partnership record for that sport in the reviewed fields. Ask about existing options or a new partnership. | 01G19 lists football in its school AG plan without a corresponding Berlin football partnership. BC Lions in `vernetzt` has no sport specified, so basketball also stays unassigned. |

**Negative check.** Select Hansa-Grundschule (01G19) and volleyball. Berlin names a club. The school described a suspension in 2024 and a league event in 2026. Its 2026/27 AG list does not resolve whether the group resumed. The question asks about a restart. No outcome is inferred from silence, tournaments or club names.

The scope is three examples, with no citywide coverage, school ranking, timetable, enrolment or individual eligibility check. Newer documents can exist. The app makes no claim that parents save time compared with checking the sources themselves.

## Sources and upkeep

The [source notes](sources.html) contain the exact [three-school WFS query](https://gdi.berlin.de/services/wfs/sportkooperationen?service=WFS&version=2.0.0&request=GetFeature&typeNames=sportkooperationen:a_grundschule&count=3&CQL_FILTER=bsn%20IN%20%28%2701G01%27%2C%2701G07%27%2C%2701G19%27%29&propertyName=bsn,name,bezirk,pms,schul_ver,talent,vernetzt,and_proj&outputFormat=application/json), programme fields, links, publication dates and limitations. The [WFS service](https://gdi.berlin.de/services/wfs/sportkooperationen?service=WFS&version=2.0.0&request=GetCapabilities) and catalogue specify [DL-DE-Zero 2.0](https://www.govdata.de/dl-de/zero-2-0), allowing redistribution and adaptation. Only selected school identifiers, names and partnership facts were transcribed and grouped. The school and club pages have separate rights. The project includes links and independently written observations, with no copied pages, plans, photos or logos. The illustration and icons are original local SVG.

On 12 December the [20-feature sample](https://gdi.berlin.de/services/wfs/sportkooperationen?service=WFS&version=2.0.0&request=GetFeature&typeNames=sportkooperationen:a_grundschule&count=20&outputFormat=application/json) reported 437 matches for the primary layer. The separate BSN query returned the same three relevant records, one per school in Mitte. Each school’s own materials mentioned at least one listed activity or project. The GutsMuths programme and an ALBA report connect basketball with the school. Viktoria Mitte’s undated partner list identifies Arkonaplatz without assigning a sport. These checks corroborate descriptions only.

A project maintainer should repeat the targeted read and profile review each term, especially at the school-year change. Budget about 30 minutes per term as an estimate.

- Recheck terms, provider date, BSNs, district and fields `schul_ver`, `pms`, `talent`, `vernetzt`, `and_proj`. Inspect the limited field response in memory. Do not retain source payloads or personal information.
- Compare dated school and club publications. Keep missing references, suspensions and conflicting descriptions explicit. Do not advance the check date on a failed read.
- If terms, schema or identity cannot be verified, withhold affected entries. If fewer than two school profiles corroborate any listed activity, stop publishing the real comparison and use an explicitly synthetic exercise until rechecked.
- Update the curated records and questions in `partnerships.js`, explanatory text and source notes together, then rerun the checks below.

## Verification

Run from this directory. The deterministic unit suite uses Node built-ins only.

```sh
node --test
```

With a locally available Playwright package and matching Chromium binary, run the optional integration check. Node must be able to resolve `playwright` from the directory or through `NODE_PATH`. There is no browser-test dependency in the app.

```sh
node check-browser.cjs
```

Without Playwright, go offline, open the file, try the three examples above, switch sports without changing schools, open the local source page and check print preview. Expect only the selected school, two questions, dated context and the limits on one A4 sheet.

**Observed on 12 December 2026**

- Node 25.6.1 passed 8 tests, including all 15 school/sport pairs, 60 ordered drafts, duplicate or invalid input and the negative cases above.
- Playwright 1.66.0 ran Chromium 160.0.8195.19 headless with an offline browser context on the real file URL. All 30 school and unordered sport-pair combinations rendered the expected requests. The local source page opened. No external requests or browser errors were observed. Widths 320, 390, 768, 1024 and 1366 px showed no horizontal document overflow in the Hansa case.
- The browser check stubs clipboard success and refusal and the print button handoff. It also checks real print media and creates an A4 PDF in memory. A separate pass with `pdfinfo` and `pdftotext` checked all 30 in-memory PDFs for one page, two questions, the school notes and the uncertainty notice.

**Unverified** are the operating system clipboard, native print dialog and paper output, other browser engines, current availability and resident usability. No outreach was performed.
