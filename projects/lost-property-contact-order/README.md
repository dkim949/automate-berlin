# Lost property contact order in Berlin

**Which lost property offices should I check if I left an ordinary item on a journey through Berlin?** Select one or more possible locations. The English/German guide shows a short list of offices, their official instructions and any relevant handoff between services.

## Open offline

Open [index.html](index.html) directly in a modern browser with JavaScript enabled. Keep `index.html`, `guide.js`, `app.js`, `style.css`, `berlin.svg` and `backpack.svg` together. There is no build, install, server, login or network requirement for the checklist.

For example, from this project directory on macOS, `open ./index.html` opens the `file://` entry. Choose **Try an example · Street + S-Bahn** for a fictional trip. You should get S-Bahn Berlin and Zentrales Fundbüro Berlin. Check both now. The city's request to avoid routine follow-up during week one applies only to general status checks. **You can report now. Never delay urgent action.**

Use **DE** to keep the selection and switch language. **Reset** clears all places. The only inputs are location categories and language. The pilot has no free text, storage, analytics, account, live inventory or report submission. Only deliberately opening an official link takes you online, in a new tab subject to the destination site's own policies.

## How to choose

| Possible loss location | Where to check |
| --- | --- |
| Berlin street or public square | Zentrales Fundbüro Berlin |
| BVG U-Bahn, bus or tram | BVG Fundbüro |
| S-Bahn Berlin train or S-Bahn platform | S-Bahn Berlin Fundservice |
| DB train or shared station hall with long-distance, regional and S-Bahn services | DB Fundservice. Check DB's operator list for trains. |
| U-Bahn or S-Bahn during a transfer | Both counters. S-Bahn suggests starting at its counter and then trying BVG if needed. |
| S-Bahn platform or shared hall at a mixed station | Both S-Bahn and DB. The precise boundary can be unclear. |
| Transport or street | Include the operator and the city. A city report covers only the city office. |

The pilot lists S-Bahn, BVG, DB, then the city, keeping only selected offices and removing duplicates. This is a suggested reading order, independent of click order. Apart from S-Bahn's in-person suggestion, no official priority is implied. You can check multiple offices in parallel. There is no automatic forwarding assumption.

**Scope** covers everyday lost items only. For documents, payment cards, other sensitive items, suspected theft or urgent risks, seek official help immediately outside this guide. For unlisted operators, private premises and airports, ask the provider directly. No station-by-station property map, item valuation, opening hours, search outcome or response time is inferred. DB's FAQ distinguishes above and below €15 but leaves exactly €15 unclear for items without sentimental value. Asking the station desk in that case is a precaution.

## Evidence and reuse

Public pages and usage notices checked **2026-12-12**. These are access dates, with no assumption that the publishers updated their instructions that day. Four manually reviewed routing records in [guide.js](guide.js) supply the destinations and original summaries. No dataset, reports, HTML, form fields, logos or translated site text are bundled. Illustrations are original.

| Role | Source | What was checked |
| --- | --- | --- |
| Routing input | [Zentrales Fundbüro Berlin](https://www.berlin.de/ba-tempelhof-schoeneberg/politik-und-verwaltung/aemter/amt-fuer-buergerdienste/fundbuero/) | City online loss report, separate operator channels, first-week restriction on general enquiries and minimum three working days for transfers from collection points. |
| Routing input | [BVG Fundbüro](https://www.bvg.de/de/service-und-kontakt/fundbuero) | Online report and counter-only enquiries for common items such as umbrellas, gloves, hats and scarves. |
| Routing input | [S-Bahn Berlin Fundservice](https://sbahn.berlin/fahren/hilfe-fuer-unterwegs/fundservice/) | Train and platform responsibility, DB handling of mixed stations, separate neighbouring BVG and S-Bahn counters and four-week online lookback. |
| Routing input | [Deutsche Bahn Fundservice](https://www.bahn.de/service/ueber-uns/fundservice) | Station help, covered train operators, one DB report, online value threshold and sentimental-value exception. |
| Discovery and cross-check | [Berlin directory](https://www.berlin.de/tourismus/infos/1735948-1721039-fundbueros-in-berlin.html) | City coverage and association of U-Bahn, tram and bus with BVG. Its shorthand about a common office does not establish a shared report. The operator instructions govern the split. |

The resident supplies the possible places. The example is illustrative, with no actual user reports or interviews. The directory is another city page. The three operator pages supply separate operational instructions without establishing independent confirmation of every rule. No federal, EU or community feed is needed to decide which desk to check.

No open redistribution licence established. Use links and original guidance only. The [district copyright notice](https://www.berlin.de/ba-tempelhof-schoeneberg/allgemeine-infos/artikel.350989.php) protects site material. [S-Bahn's imprint](https://sbahn.berlin/impressum/) requires permission for reuse of site elements. [DB's terms](https://www.bahn.de/nutzungsbedingungen) restrict copying and automated extraction. [BVG's imprint](https://www.bvg.de/de/impressum) credits protected assets. The [BVG usage page](https://www.bvg.de/de/service-und-kontakt/nutzungsordnung) returned a CAPTCHA, so further reuse rights remain unverified.

## Verify

From `projects/lost-property-contact-order/` run the deterministic checks with Node.js, without third-party packages.

```sh
node --test
```

For an optional automated browser smoke check, use an environment with the `playwright` Node package on the module path and its matching Chromium already installed. No browser package is used by the app or the command above.

```sh
node tests/browser-smoke.cjs
```

Manual fallback with the browser offline:

1. Open `index.html`. Confirm that all four choices are clear, both illustrations render and there is no proposed office.
2. Run the example. Confirm both offices, the immediate-report message and the separate city follow-up note.
3. Deselect the street and select BVG. Confirm two distinct counters and no city follow-up. Replace BVG with DB. Confirm both sides of the platform and concourse boundary.
4. Switch languages. Check that the selected offices persist. Reset and use Space on the focused street checkbox. Inspect the official links without submitting anything.

On 2026-12-12 all 16 Node checks passed under Node 25.6.1, including four single places, all six pairs in both languages and both input orders, unknown and duplicate inputs, timing, stale data and entry-point checks. With Playwright 1.66.0 and headless Chromium 160.0.8195.19 the actual offline `file://` entry passed all 16 selection states at each of 1280, 390 and 320 CSS pixels. The smoke check also covered keyboard selection, reset, language changes, the example, sources and an overdue snapshot. No external requests or page errors were observed.

No live form, operator response, physical counter visit, other browser engine or resident comprehension test was performed. In particular, automated wording checks cannot establish whether a reader infers a waiting period.

## Maintain

Once a month, allow about 25 minutes for a manual review by the project maintainer. Open the four service pages through their public interfaces. Recheck coverage, mixed stations, separate counters, reporting channels, item exceptions, timing and reuse notices. Keep links to instructions, never to prefilled forms. If a rule becomes unclear, flag the uncertainty or direct the reader to the operator. Do not silently refresh an unverified date.

Update both languages in `guide.js`, the affected checks and this evidence note. Advance `checked_on` only after a complete review. The page warns when opened 31 days after that date (UTC) or with a clock before the review. Re-run both checks and the example. If any of the ten single/pair cases misses an office, or a reader takes the city advice as a reason to delay reporting, fix that before distributing the pilot.
