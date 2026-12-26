# Kiezcheck · Former neighbourhood office check (AB29)

**Should I use the Quartiersmanagement (QM) contact on an old flyer?** This German-language pilot compares ten area records from Berlin-Mitte and points residents to a verified directory entry, a separate local service or a place to check. A programme end date cannot tell you whether an office closed, moved or is open today.

## Run locally

Open [index.html](index.html) directly in a browser. Keep `index.html`, `check.js`, `app.js`, `style.css` and `mitte.svg` together. From this directory on macOS, `open index.html` opens the same file. No build, server, account, installation or internet connection is needed for the check. JavaScript must be enabled.

1. Choose an area or type its **name** from a flyer. On a phone, use **Gebiet wechseln** to see the list. Magdeburger Platz is the initial example. Partial matches require a selection.
2. Read the programme status, dates and separate office caveat. **Nachweise zum Gebiet** opens the evidence list. **Quellen & Stand** explains the snapshot.
3. When online, follow the suggested link to check contact details before a visit. Only the links need internet. The app never sends or persists search text, collects addresses or submits a request.

## Offline smoke and comparison

With the network disconnected, open the file and try these five **fictional flyer prompts**. The area data are real. Expected routes below apply from **12 December 2026 through 11 March 2027**, Berlin time. Inspect the links without following them offline.

| Flyer text | Expected decision | What the [Senate directory](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3489) alone showed on 12 December |
| --- | --- | --- |
| Magdeburger Platz | QM ended 31.12.2016. [Tiergarten Süd coordination](https://www.berlin.de/stk-mitte/unsere-stadtteilkoordinationen/stk-tiergarten-sued/) takes neighbourhood questions in a separate role. | No area heading or end date. |
| Teil Beusselstraße | Part left on 31.12.2020. Check the directory. No direct team link. | No separate part or exit date. |
| Moabit West | Boundary changed. Compare the old area with the [operator’s explanation](https://qm-beusselstrasse.de/Quartiersmanagement/Aufgaben) before choosing. | Combined with Beusselstraße, without the 2021 boundary context. |
| Beusselstraße | Only Beusselkiez and Huttenkiez in the smaller area. [Listed team](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3523), planned end 31.12.2027. | Contact present under the combined name. |
| Badstraße | [Listed team](https://www.quartiersmanagement-berlin.de/service/adressen.html#c9898), planned end 31.12.2032. | Contact present. |

Then type `Badstraße/Pankstraße` or an unknown name. The previous team's link and dates must disappear. No match does not imply a programme ended. The tool does not check house numbers, eligibility, other districts, every historical spelling or whether any office is staffed.

The comparison checked public directory content, not resident performance. The directory supplies both straightforward contacts. The [Senate's historical overview](https://www.quartiersmanagement-berlin.de/quartiere/beendete-quartiersmanagement-verfahren.html) adds former names and planned transitions. The pilot puts those distinctions and a partial-area change next to the relevant action. No real flyers, resident study, response-time measurement or visits were involved. Stop bundling if a former record links to a current QM team. Reassess the pilot if the directory alone resolves all five cases.

## Tests

From `projects/former-neighborhood-office-check/` run:

```sh
node --test
```

This uses only Node built-ins. It checks all ten IDs, directory anchors, name variants, the split, unknown names, missing verification, date conflicts, Berlin midnight and expiry. For a repeatable, optional browser check with Playwright and its Chromium already available to Node:

```sh
node tools/browser-smoke.cjs
```

For an existing installation outside this directory, set `NODE_PATH` to its `node_modules` directory for that command. The script starts a separate offline Chromium instance, loads the real `file://` entry, exercises all records, checks widths 320–1280 px and simulates the review date. It fails on page errors or external page requests. The browser check needs no contact submission.

**Checked 2026-12-12** with Node 25.6.1 and Playwright 1.66.0 / Chromium 160.0.8195.19. Nine Node tests passed. The file smoke passed with no external requests. Safari, Firefox, physical devices, actual reachability of staff and office conditions remain unverified.

## Evidence and upkeep

The [Berlin WFS catalogue](https://datenregister.berlin.de/api/3/action/package_show?id=sozialer-zusammenhalt-und-quartiersmanagement-wfs-2173f67d) covers the programme records under [DL-DE-Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). [Sources and verification](sources.md) lists the exact queries, contact checks, local corroboration, reuse boundaries and refresh steps.

Review quarterly and around recorded end dates. **From 12 March 2027** or on a device dated before the check, the pilot suppresses individual contact routes. Historical dates stay visible. A passed planned end triggers a recheck, never an automatic closure claim. Device time matters. There is no live update or scheduled collection.
