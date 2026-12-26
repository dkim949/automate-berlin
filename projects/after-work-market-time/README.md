# Marktzeit · After-work market time

A German-language, offline calculator for weekly markets in Tempelhof-Schöneberg, Berlin. A shopper who knows their arrival time can compare published selling hours, see how many minutes they would have spare and pick a second market if one fits.

**This is a timetable calculation.** It cannot tell whether a market is trading today, individual stalls will stay open, or goods will still be available.

## Run locally

Keep the files together and open [index.html](index.html) directly in a modern browser with JavaScript enabled. The page works from `file://` without installation, a server, an account or a connection. Only opening a source link needs internet. The app makes no automatic external requests, uses no telemetry or paid APIs, and keeps entries in memory until reload. Enter public market names only.

1. Try **Beispiel** with its three fictional markets. For a repeatable example set 17 December 2026, 17:15 and 30 minutes. Lindenmarkt has 45 minutes spare, Markt am Kanal has 15, and Kleiner Hofmarkt falls short by 15.
2. For a real comparison, choose **Eigene Märkte**. Set the date and expected arrival at the market in Berlin local time. Allow for travel in the arrival time. Enter the minimum shopping time in whole minutes.
3. Check **Quellen & Hilfe** before going offline. Match the market, operator and weekday, then check date-specific notices. Use **Markt eintragen** for each candidate. Enter the published start and end of sales and choose a status last. Use the pencil to update an entry.
4. Only select regular hours after checking the weekday and exceptions. For a special opening, use the actual hours published for that exact date. Mark a cancellation as **Markt fällt aus**. Leave missing, conflicting or unconfirmed hours **Unklar**. Check again before leaving.

Changing the date clears all manual confirmations, even if you switch back. Editing the name or hours also requires reconfirmation. Arrival and duration can be varied without re-entering the schedule. The example and manual entries stay separate.

## Decision and limits

- Each entry covers one continuous same-day window. Shopping starts at the later of arrival and opening. Available minutes equal closing time minus that start, floored at zero. Waiting is shown separately. The time shown in the input panel assumes no waiting.
- Spare minutes equal available minutes minus the requested duration. Zero fits exactly, with no delay allowance. Arrival at or after closing never fits. If the full trading window is long enough, the latest arrival is closing time minus duration.
- Matches are ranked by spare time, with input order breaking ties. The second match is the alternative. If none fit, check unresolved hours, try an earlier arrival or change market or day. The tool assumes a common arrival across candidates. It does not plan a route between them.
- Regular hours alone cannot qualify on a Berlin public holiday in 2026–27, on 24 or 31 December, or outside those two years. The December precaution covers possible changes and does not classify both dates as public holidays. Only explicit confirmation for the selected date can enable a comparison in these cases. There is no automatic check for other changes, closures or exceptional events.
- The calculation uses daytime wall-clock minutes. Overnight sessions, daylight-saving clock changes within a visit, split sessions and a search of every Berlin market are outside scope. The user verifies the published row. The app cannot detect transcription errors or incorrect confirmations.

## Public evidence and reuse

Public pages checked **12 December 2026**. Access dates describe this review. A timetable without a stated effective date needs another check before use.

| Source | Observation and use |
| --- | --- |
| [Tempelhof-Schöneberg Ordnungsamt · Märkte](https://www.berlin.de/ba-tempelhof-schoeneberg/politik-und-verwaltung/aemter/ordnungsamt/maerkte/) and [district copyright notice](https://www.berlin.de/ba-tempelhof-schoeneberg/allgemeine-infos/artikel.350989.php) | The public table lists selling times by weekday. Some locations have more than one row. No effective date or open licence was established for the timetable. The district reserves rights in its content and collection. Link and manual lookup only. |
| [District notices](https://www.berlin.de/ba-tempelhof-schoeneberg/aktuelles/pressemitteilungen/) and [cancellation notice of 20 November 2025](https://www.berlin.de/ba-tempelhof-schoeneberg/aktuelles/pressemitteilungen/2025/pressemitteilung.1618210.php) | The district cancelled the Breslauer Platz market on Thursday 1 January 2026. A weekday match would have been misleading. This historical notice does not establish future exceptions. |
| [Berlin-Brandenburger Bauernmarkt · Wittenbergplatz](https://bbm-maerkte.de/bauernmarkt-wittenbergplatz/) | The independent operator describes a Thursday farmers' market at a location also used for district markets on other days. Keep operators separate. No dated exception coverage or update date was established. The operator reserves rights. Link only. |
| [Berlin holiday overview](https://www.berlin.de/tourismus/infos/1887651-1721039-feiertage-schulferien.html) and Bundesbank public holiday sheets for [2026](https://www.bundesbank.de/resource/blob/749314/edbf269e7e236ff9dcf3e95dab122a0b/472B63F073F071307366337C94F8C870/feiertage-in-deutschland-1-data.pdf) and [2027](https://www.bundesbank.de/resource/blob/749314/d727f4a4d67d280c9d80b52c0f275e9c/472B63F073F071307366337C94F8C870/feiertage-in-deutschland-1-data.pdf) | Cross-checked the nationwide and Berlin-specific dates for both years. The calculator uses fixed dates and offsets from Easter. Bank-only closures and school holidays do not determine market hours. |

The distributable project contains original code, drawings and examples. No market schedule, publisher text, photos or downloads are bundled. There is no scraper. The holiday checks use calendar facts. No broader reuse rights are assumed for linked content.

## Verification

Run from this directory. The deterministic calculation tests use only Node built-ins.

```sh
node --test
```

With Playwright and its Chromium already available locally, run the separate browser check. No browser package is needed to use the page.

```sh
node browser-check.cjs
```

For a manual check, disconnect the browser, open the local file and reproduce step 1. In **Eigene Märkte** enter a fictitious 12:00–18:00 window, confirm regular hours for the example date and set a 30-minute minimum. At 17:30 expect zero spare minutes. At 17:31 expect one minute short. Switch to 25 December 2026 and expect an unchecked entry with no recommendation. Regular confirmation should be unavailable. Reload to clear the comparison.

### Observed on 12 December 2026

- Node 25.6.1 passed 17/17 tests in the local time zone and with `TZ=Pacific/Honolulu`. Twelve hand-calculated closing cases had zero false fits. Other checks included waiting, invalid input, cancellations, unconfirmed dates, holiday handling and ranking.
- Playwright 1.66.0 ran Chromium 160.0.8195.19 headless with the browser context offline on the local file. The check passed with zero external page requests and zero page or console errors. It exercised both modes, the editor, late arrival, invalid inputs, date changes, holiday overrides and reload. Viewports at 320, 390, 768 and 1280 pixels had no page-level horizontal overflow.
- In a separate offline browser exercise, the district's regular Saturday rows were entered manually for a hypothetical 13:35 arrival on 12 December 2026 with a 30-minute minimum. Winterfeldtplatz had 115 minutes spare and Breslauer Platz was 5 minutes short. Switching to 1 January 2026 removed both recommendations. Recording the published cancellation kept Breslauer Platz excluded. These checks verify arithmetic and status handling only.

### Maintenance and open questions

The project maintainer should recheck source links, terms, weekday rows and exception notices monthly and before holiday periods. Update the review date after checking. Before enabling regular hours for another year, compare Berlin dates with a second primary calendar, extend the year guard and tests, then rerun both checks. Keep conflicting or unsupported cases unconfirmed.

Actual trading, all current exceptions, other browser engines and time saved by residents remain unverified. For a pilot, compare identical scenarios against reading the district table directly, including lookup and entry time. Stop if any closing case gives a false fit or if the calculator takes as much effort as the table.
