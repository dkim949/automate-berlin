# Indoor pool fares in Berlin

Compare one standard adult visit at **SSE (Schwimm- und Sprunghalle im Europasportpark)** and **Stadtbad Mitte “James Simon”**. Try a longer stay to see the change in each fare, the difference between pools and the next overrun charge. Check the operator’s public swim hours and notices before leaving. A price never guarantees entry.

## Run locally

Open [index.html](index.html) directly in a modern browser with JavaScript enabled. Keep `app.js`, `fares.js`, `style.css` and `pool.svg` beside it. No build, server, packages or account. Computation stays in the page. There is no storage, telemetry or background fetch. Only following an operator link needs a connection.

1. **Example** uses invented prices. At 120 minutes it shows a 150-minute ticket and €2.00 less at Mitte. Use the slider, shortcuts, minute buttons or type a number.
2. **My rates** starts empty. Pick the Berlin visit date and check the [BBB price page](https://www.berlinerbaeder.de/preise-tarifsatzung/) under *Hallenbäder*. Enter the standard *Preis* for 90 minutes, 150 minutes and a day at each pool. Use the dates both tariffs cover, inclusive. If only that day is confirmed, select **Use visit day only**. Never infer a validity window from a document date.
3. Check [SSE](https://www.berlinerbaeder.de/baeder/detail/schwimm-und-sprunghalle-im-europasportpark-sse/) and [Mitte](https://www.berlinerbaeder.de/baeder/detail/stadtbad-mitte-james-simon/). Select **Matches** for each only when BBB lists public swimming for the visit and the categories, time limits and prices apply. Otherwise leave it unchecked or flag a closure or different tariff. Select **Compare my rates**. Changing the date clears both checks.
4. Vary the duration to compare the cost of staying longer. Check that the entire stay fits your chosen public session, including changing and showering. At review, both venue pages put last admission 60 minutes and the end of swimming 30 minutes before closing. Recheck these cutoffs, exceptions and any restrictions yourself.

## Limits and assumptions

- One continuous visit, 1–360 whole minutes. The six-hour input cap is a calculator limit. Up to and including 90 minutes uses the short tier, 91–150 the next tier, and 151–360 the day tier. No grace time assumed. Ask at the desk about timekeeping and partial minutes. A day ticket does not override closing times.
- Amounts use integer cents. Enter €0.01–999.99 without currency symbols, with a decimal point or comma. Missing, invalid or decreasing prices block comparison. Equal prices are allowed. The displayed surcharge is the difference to the next tier. Crossing both limits can cost up to the day rate.
- Only normal BBB public indoor admission. Excludes concessions, families, offers, passes, clubs, classes, competitions, sauna, outdoor pools and third-party operators. The calculator cannot independently authenticate an entry, check remaining capacity, determine whether a session fits or sell tickets.
- The model rejects dates before 5 May 2025 and five posted full-day Mitte closures. All other date-specific evidence comes from the user. No recurring holiday rule, live schedule or inferred opening status. A date shown on first load is the browser’s Berlin calendar date.

## Sources and reuse

Public pages reviewed manually on **12 December 2026** (Berlin). No operator price table, page text, logo, timetable or PDF is bundled. The example inputs, illustration, comparison logic and test amounts are original. No open licence for redistributing the BBB site content was established from the [imprint](https://www.berlinerbaeder.de/impressum/) or linked terms. The project links to the originals, uses limited factual checks and calculates with manual entries. There is no scrape or sync process.

| Primary source | What was checked |
| --- | --- |
| [BBB prices](https://www.berlinerbaeder.de/preise-tarifsatzung/) and [terms, p. 9](https://www.berlinerbaeder.de/fileadmin/BBB/Dateien/Preise_und_Tarifsatzung/2025-03-19_BBB_AGB_Online-Shop.pdf#page=9) | SSE is indoor category 1 and Mitte category 2. The undated page, venue listings and tariff §5.1 agreed on the adult bands at review. |
| [BBB announcement, 10 October 2025](https://www.berlinerbaeder.de/news/detail/entdeckt-unsere-aktuellen-transparenten-und-fairen-tarife/) and [FAQ](https://www.berlinerbaeder.de/faq/) | The time-band model began on 5 May 2025. Overruns incur the difference up to the next tier, capped at the day price. This start date alone cannot establish later rates. |
| [BBB tariff dated 24 April 2026, §§1, 5.1, 5.6, 6, 7](https://www.berlinerbaeder.de/fileadmin/BBB/Dateien/Preise_und_Tarifsatzung/2026-04-24_Tarifsatzung.pdf) and [Berlin gazette](https://www.berlin.de/landesverwaltungsamt/logistikservice/amtsblatt-fuer-berlin/) | Section 7 replaces the March 2025 version on the day after publication. The exact publication day was not verified. The [archive notes](https://www.berlin.de/landesverwaltungsamt/logistikservice/amtsblatt-fuer-berlin/nutzungshinweise/artikel.544178.php) explain the limited public issue list. No effective date is inferred from the PDF filename. |
| [Mitte holiday schedules](https://www.berlinerbaeder.de/baeder/detail/stadtbad-mitte-james-simon/) and [SSE schedules](https://www.berlinerbaeder.de/baeder/detail/schwimm-und-sprunghalle-im-europasportpark-sse/) | The two holiday weeks from 21 December 2026 through 3 January 2027 list Mitte closed on 24–26 and 31 December and 1 January. Those exact dates block both modes. SSE listed public periods during the holidays. Neither page proves access. |

## Verification

Run `node --test` from this directory. The deterministic suite uses fictional amounts and fixed calendar dates, independently of the current clock, network and browser.

**Observed on 12 December 2026**

- Node v25.6.1 passed 22/22 tests. The 12 boundary checks cover 89, 90, 91, 149, 150 and 151 minutes at each pool. Other cases include a tie, malformed inputs, tariff dates, closed or incompatible pools and missing checks.
- Chromium 160.0.8195.19 via Playwright, with the browser context offline before opening the file, passed at widths 320, 390 and 1280 px. Only the five local runtime files loaded. No external page requests, console errors or page exceptions were observed.
- Manually entering the six posted adult prices for a calculation dated 12 December 2026 reproduced both pools’ expected tiers and prices at all six durations. As a spot check, Mitte cost €1.50 less at 90 minutes and €5.00 less at 151 minutes. These are differences calculated from posted prices, without a transaction or confirmation of access.

**Repeat the browser check** with the browser network set to offline, then reload the local file. Use 12 December 2026 for the example, select 90 and press plus once, then repeat at 150. Expect a change to 150 minutes, then to a day ticket. In My rates, try the fictional rows from `manual_visit()` in [fares.test.js](fares.test.js). Check that a missing status, an expired date window, an invalid price and a reported closure hide both results. Change to 25 December 2026 to see the dated warning. Reload and verify empty manual inputs. Inspect the network panel for local files only.

## Maintenance and remaining checks

A maintainer should review the linked tariff, terms, categories and notices monthly and before use. Update the checked date, dated exceptions in `fares.js`, matching source notes in the page and tests together. If the time bands or operator scope change, suspend affected comparisons until rechecked. Stop on any wrong tier across the 12 cases.

No live admission, historical transaction, future tariff, other browser engine or resident time saving was verified. For a usability check, time the same six stays against the official price page, including lookup and entry time. Track correct next actions, clicks and false assurances. Reconsider the tool if it adds no benefit.
