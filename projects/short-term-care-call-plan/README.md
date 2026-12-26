# Short-term care call plan for Berlin-Mitte

**Who should I call first about Kurzzeitpflege?** This German-language pilot for relatives in Berlin-Mitte makes a three-call plan. Choose whether to ask a facility about a stay first or speak to an advice office first. Each call has a German opening line, a contact lookup and its own checklist.

## Run offline

Open [index.html](index.html) directly in a modern browser with JavaScript enabled. On macOS, run this from the repository root.

```sh
cd projects/short-term-care-call-plan
open ./index.html
```

Keep `index.html`, `plan.js`, `app.js`, `style.css` and `telefon.svg` together. The page works over `file://` with no install, server, account, API key or internet connection. External links require internet. To use the plan away from a connection, check the organisation's phone number beforehand and write it on the printout.

1. Choose **Einrichtung** to ask about a particular period or **Beratung** for help finding providers and understanding the process. This determines which group goes first.
2. **Tauschen** reverses the two facility calls. **Standort** selects one of three advice offices. The default order is an example, with no ranking by proximity, suitability, capacity or quality.
3. Select a numbered row. Use the underlined phone lookup to check the operator or advice office's current number in a new tab. If a link fails or details disagree, try [the official advice directory](https://www.pflegestuetzpunkteberlin.de/standorte/) under Mitte or another office in the selector.
4. Read the opening line, substituting dates aloud. Tick questions as you cover them. **Nächster Anruf** shows the next call without placing it. **Plan drucken** includes all three checklists in order, with the selected office, current ticks and lookup URLs.

The page asks for no personal details and initiates no requests to external sites. It stores choices and ticks in the current page only. Reload to reset. No submissions, booking, calls, tracking or automatic refresh. Following a link opens the organisation's own site and its privacy terms apply there.

## Scope and evidence

Public sources checked **2026-12-12**. The pilot covers selected listings in the **district** of Mitte. It cannot determine whether a facility can accept someone, how much a stay costs, who is eligible or what care is appropriate. No medical advice. Confirm service, dates, costs and next steps directly. A listed capacity gives no information about vacancies. The extract deliberately drops it, along with house numbers, phone numbers, staff details and email addresses.

### What supplied the five records

The AB04 pilot brief was a discovery lead and supplied the example IDs. The shipped facts come from direct reads of the two layers of **one** dataset, *Ausgewählte Pflege- und pflegeflankierende Angebote in Berlin*, published by Senatsverwaltung für Wissenschaft, Gesundheit und Pflege. [Berlin registry metadata](https://datenregister.berlin.de/api/3/action/package_show?id=ausgewahlte-pflege-und-pflegeflankierende-angebote-in-berlin-wfs-1f4baba4) reports provider update 2026-08-15 and catalogue modification 2026-12-10. Neither date confirms current operation. The registry identifies [Datenlizenz Deutschland – Zero – Version 2.0](https://www.govdata.de/dl-de/zero-2-0), which permits reuse and modification of the data and metadata.

| WFS GetFeature request | Matched / returned across Berlin | Selected in Mitte |
| --- | --- | --- |
| [Kurzzeitpflege](https://gdi.berlin.de/services/wfs/pflegeeinrichtungen?service=WFS&version=2.0.0&request=GetFeature&typeNames=pflegeeinrichtungen:c_pflegeeinrichtungen_kurz&count=50&outputFormat=application/json) | 14 / 14 | 2 facilities, PKUPF |
| [Pflegestützpunkte](https://gdi.berlin.de/services/wfs/pflegeeinrichtungen?service=WFS&version=2.0.0&request=GetFeature&typeNames=pflegeeinrichtungen:f_pflegeeinrichtungen_stuetzp&count=50&outputFormat=application/json) | 35 / 35 | 3 advice offices, PSP |

Filter `features[].properties` by `bez === "01"` and the layer's `einrichtung_typ_kurz`. In [plan.js](plan.js), `id` is `geo_id`, `type` is the short type, `name` is shortened or singularised from `einrichtung_name` and `location` combines the street from `gc_strasse` without its number, `gc_plz` and Berlin. The two example records 01K02 and 01PSP01 have different types. The former's `platzzahl` was 20 in the WFS. It is absent from the tool. Counts cover these layers only and do not establish completeness in Berlin.

### What verified the roles and provides phone lookups

The operator and advice pages below are corroboration and user-initiated links. Each contact destination returned HTTP 200 and contained a telephone link on the check date. They supply no copied directory entries, contact details, prose, logos or availability claims. The scripts and illustration are original. The WFS licence does not cover these sites. See rights notices for [Goldenherz](https://goldenherz.de/de/meta/impressum/), [Alloheim](https://www.alloheim.de/impressum) and [Pflegestützpunkte Berlin](https://www.pflegestuetzpunkteberlin.de/impressum/).

| WFS ID | Role and corroboration | Contact lookup |
| --- | --- | --- |
| 01K02 | [Goldenherz confirms Kurzzeitpflege](https://goldenherz.de/de/haupt/bereiche/kurzzeitpflege/). WFS gives Maxstraße 2, the operator uses 2–4. Street and postal code agree. | [Goldenherz contact](https://goldenherz.de/de/meta/kontakt/) |
| 01K01 | [Alloheim describes short stays at Schwyzer Straße](https://www.alloheim.de/pflege-berlin-schwyzer-strasse/pflege/kurzzeitpflege). [Residence overview](https://www.alloheim.de/pflege-berlin-schwyzer-strasse) matches street and postal code. A general marketing banner cannot establish a vacancy for a particular service or date. | [Residence contact](https://www.alloheim.de/pflege-berlin-schwyzer-strasse/kontakt) |
| 01PSP01 | Advice in Mitte | [Brückenstraße](https://www.pflegestuetzpunkteberlin.de/standort/brueckenstrasse/) |
| 01PSP02 | Advice in Mitte | [Kirchstraße](https://www.pflegestuetzpunkteberlin.de/standort/kirchstrasse/) |
| 01PSP03 | Advice in Mitte | [Reinickendorfer Straße](https://www.pflegestuetzpunkteberlin.de/standort/reinickendorfer-strasse/) |

The [Pflegestützpunkte directory](https://www.pflegestuetzpunkteberlin.de/standorte/) lists the three offices under Mitte. Its [publisher notice](https://www.pflegestuetzpunkteberlin.de/impressum/) identifies them as counselling centres. They are a fallback for search and process questions. An admission request goes to a facility.

## Verify

From this project directory, run the dependency-free suite with Node.js 24+.

```sh
node --test
```

For the additional offline browser check, use an environment with Playwright and its Chromium already installed and resolvable by Node. No browser dependency is needed for the app or the default tests.

```sh
node --test browser-smoke.cjs
```

**Observed on 2026-12-12** with Node 25.6.1, Playwright 1.66.0 and headless Chromium 160.0.8195.19. Seven default tests passed, including all 12 combinations, invalid roles and IDs, checklist separation, field and link checks, date boundaries and local assets. One additional browser test passed against the actual file URL in an isolated offline session. It exercised normal and 320 px layouts, navigation, contact-specific ticks, office changes, an overdue review warning, reload, missing JavaScript and print output. A4 rendered as one page for the tested plan. No external page requests or browser errors were observed during the interactive test.

**Manual smoke check** with the network disconnected

1. Open the file. Expect Goldenherz followed by Schwyzer Straße and then Brückenstraße. Only the two facilities have the date and waiting-list questions.
2. Tick one question for Goldenherz. Switch to **Beratung**, choose Reinickendorfer Straße and use **Tauschen**. Expect advice first, then Schwyzer Straße, then Goldenherz. Only Goldenherz should retain the tick.
3. Open print preview. Expect three calls in that order, one advice office and no vacancy or eligibility result. Cancel the preview. Reload to clear ticks.

**Unverified** — no one was contacted. Telephone reachability, actual service delivery, vacancies, resident outcomes, other browser engines and physical printing are untested. To assess usefulness, compare the same fictional date request using the official advice directory plus a separate facility lookup. Record time to identify the appropriate first call and fallback, extra lookups and mistaken assumptions. Stop the pilot if it implies a free bed or cannot prepare at least two relevant calls in Mitte.

## Maintenance

A project maintainer should repeat the public checks quarterly, next on **2027-03-12**, and users should recheck the contact before calling. The page uses the device date to warn from the review date or if the clock predates the check. It keeps dated examples visible for planning.

1. Reopen the registry and licence. Repeat both WFS reads above. If the returned count is lower than the matched count, page through all results before filtering. Check the district, IDs, roles, names, street and postal code.
2. Confirm each role and phone lookup at the operator or directory. Withhold conflicting or unsupported entries from the next bundle until resolved. If reuse terms become unclear, withhold affected data. Reassess the pilot if the two-facility and advice path no longer works.
3. Update the curated rows and review dates in `plan.js`, dates and evidence links in `index.html`, this log and the expected fixtures in tests. Repeat both test commands and the offline smoke check. No recurring job or external data store is required.
