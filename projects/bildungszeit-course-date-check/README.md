# Bildungszeit-Check

AB07 helps someone considering a Berlin education-leave course ask the provider a specific question before booking. Does one dated Berlin entry list **this provider, title, audience and exact advertised session**? If a group or course code is published, compare that too.

## Open locally

Keep the files together and open [index.html](index.html) directly in a modern browser with JavaScript enabled. The German interface runs on `file://` without a server, build, account or installation. The app makes no automatic network requests and uses no storage or analytics. Only follow the external source links when you want to go online. Enter public course details only.

1. The initial **Fiktives Beispiel** uses invented offer dates (3–7 May 2027) and the text fields from real entry [#14669](https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/index.php/detail/14669). Expect **Termin nicht aufgeführt**. Its 2026–2029 window spans that week, but the explicit session is 24–28 August 2026.
2. Select **Leeren** before entering your own offer. Copy the provider’s wording, including the target audience. Leave unpublished information blank. Include the group code if the offer gives one.
3. Choose one of ten dated entries or use **Selbst eintragen** for any other or newer Berlin entry. Copy its numeric detail-page ID, retrieval day, fields, bounds and entire explicit session list. A manual entry is user-supplied. Its provenance cannot be authenticated offline.
4. Results update as you type. **Zum Vergleich** jumps to the differences and next action. Recheck the [current Senate search](https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/) and ask the provider to identify the entry and documentation for that exact group and dates.

## What counts

- Berlin’s `Beginn` and `Ende` give the **listing window**. This may span a recognition period. It cannot establish course dates or the legal meaning of the interval. Only one entire `Terminliste` line can match. Use `DD.MM.YYYY – DD.MM.YYYY` per line, repeating a single day at both ends. The observed past marker and further-dates notice are understood. A possibility notice contributes zero sessions.
- One comparison covers one continuous block. Check split courses block by block and confirm how they belong together. No joining endpoints across sessions, weekday expansion or inferred repeats. Unknown text, bad dates, reversed intervals, missing IDs and invalid or future retrieval dates block agreement. Duplicate matches or an explicit session outside the window need clarification. A past marker or an end before today's Berlin date flags a past session.
- Title, provider and audience must all be present and equal after Unicode NFC, whitespace and case normalization. Punctuation, aliases and paraphrases can produce differences. Group codes must agree exactly after trimming if either side supplies one. No separate group codes were extracted for the ten entries. Without codes, agreement covers only the displayed fields. Parallel groups, location, delivery mode and times may still differ.
- A missing session says nothing about other entries, subsequent updates or refusal. This tool cannot determine anyone's entitlement, approval, capacity or whether a course will run.

## Public evidence and reuse

Checked **12 December 2026** in Berlin. The [Berlin data register](https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindesenarbeitweiterbildungbildungszeitsuche) lists the Senate department’s *Suche nach anerkannten Veranstaltungen* and its [JSON export](https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/index.php/index/all.json?q=) under [CC Zero](https://opendefinition.org/licenses/cc-zero/). The register's provider update field was 2025-08-20 and metadata modification was 2026-12-12. Neither dates the individual classes. The export returned 6,685 rows. This count is an observation at retrieval.

[listings.js](listings.js) contains ten deliberately selected records covering repeated titles, overlapping dates, broad windows, past sessions and conflicting bounds. Retained fields are `id`, `kurztitel`, `va_name`, `teilnehmerkreis`, `datum_beginn`, `datum_ende` and `terminliste`, renamed with provider whitespace collapsed. No contact fields, raw responses or provider advertising are bundled. Each selection links to the corresponding Berlin detail page. The dataset licence is the basis for reuse of those fields only.

### Independent provider checks

These are dated observations, separate from the fictional offers in the tests. The provider pages have copyright notices and no verified open redistribution grant. Use them as manual references only.

| Provider page and terms | Observed in the offline comparison |
| --- | --- |
| [Berliner Unterwelten](https://www.berliner-unterwelten.de/seminare/seminarprogramm/das-unterirdische-berlin.html) · [Copyright](https://www.berliner-unterwelten.de/footer-menue/spalte-1/impressum.html) | The advertised 23–27 August 2027 falls within [#14669](https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/index.php/detail/14669) but is absent from that row’s session list. The audience was left blank. |
| [Rocket Station](https://rocketstation.de/bildungsurlaub/) · [Imprint](https://rocketstation.de/impressum/) | 15–19 March and 26–30 April 2027 both appear in [#17495](https://www.berlin.de/sen/arbeit/weiterbildung/bildungszeit/suche/index.php/detail/17495). The advertised audience was broader than the listing’s occupational wording. Using a short brand name and paraphrased audience produced text differences. Separately, that entry explicitly lists 25–29 January outside its bounds. The tool flagged the conflict. |

## Verify and maintain

Run from this directory. The first command needs Node.js only. The optional second command requires an existing Playwright installation resolvable by Node and its Chromium binary.

```sh
node --test
node browser-check.cjs
```

Observed on 2026-12-12 with Node 25.6.1, Playwright 1.66.0 and headless Chromium 160.0.8195.19 on macOS.

- 20/20 deterministic tests passed under both Europe/Berlin and Pacific/Honolulu. The ten fictional offers produced three field agreements, four missing exact sessions, one past session, one outside the window and one conflict. Other tests change identity, group, dates and source quality independently.
- Offline Chromium reported six local file requests, zero external requests and zero page or console errors. The check fixes the browser clock, exercises all ten selections, manual entry, differences, reset, help and navigation, and checks for horizontal overflow at 320, 390, 768 and 1280 pixels. Desktop and mobile-width renderings were also inspected. Other browsers and resident usability remain untested.
- The window and first explicit session were cross-checked against the ten HTML detail pages. Some reads returned HTTP 429 temporarily. All ten were readable across spaced attempts. Continuous availability and completeness remain unverified.

Recheck the Senate entry at each use. A maintainer can review the schema, date wording and terms monthly. For a refreshed sample, verify each ID against its detail page, repeat the field selection above, update the retrieval date, example and dated test expectations, then rerun both checks. If rights, structure or dates become unclear, use manual entry and withhold affected sample updates. There is no scheduled collection.
