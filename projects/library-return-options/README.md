# Library return options · Berlin-Mitte (AB23)

Is one after-hours stop worth the extra return transport charge? This German-language pilot compares one selected drop-off with taking ordinary books back to their respective owning libraries. It covers four Mitte locations. It counts stops and transport charges only. Distance, travel time, fares, overdue charges, pickup fees and account balances are outside the comparison.

## Run offline

Open [index.html](index.html) directly in a modern browser with JavaScript enabled, including by double-clicking it in the project folder. Keep `index.html`, `app.js`, `returns.js`, `style.css` and `books.svg` together. The page works at `file:///…/projects/library-return-options/index.html` without installation, a web server, an account or a network connection. The explicit source and location links need internet. No requests to external services are needed for the calculation. No form submits, analytics, persistent storage, IDs or book titles.

1. The initial **Beispiel** is a fictional basket. **Leeren** clears all four counts for your own books. Use the buttons or type an integer in each row (zero for none). The pilot covers up to 60 books in total.
2. Count by the library that **owns** the copy. A pickup location can differ. If any owner is unknown or outside the four, or if you have a special loan, damaged item, special handling sticker or other media, tick the exception box. The whole quote is withheld. Check with library staff, or separate out the ordinary books and compare those alone.
3. Choose a destination under **Alles zurückgeben bei**. For each book owned elsewhere, the published return transport contribution is €1, including between branches of the same district. A book returned to its owner adds €0. The separate plan therefore costs €0 in return transport and needs one stop per distinct owner. If a cheaper single stop exists the button selects one of the cheapest, in display order for ties.
4. Use **Standort** and **Aktuelle Meldungen** before setting off. Each location had an outside return listing at the check date. Exact access periods vary. No machine status is known. A full or broken machine can prevent return, and charges can still accrue. Leave time for a fallback and check every book on the receipt.

**Worked example.** Two Schiller books, one Luisenbad book and one Hansa book need three stops to avoid transport charges. At Schiller only the last two need transport, so one stop costs €2. At Philipp-Schaeffer all four need transport, so one stop costs €4. These counts are invented to test the rule.

## Evidence and reuse

All linked pages below were read manually on **2026-12-12**. This is the access date of a local snapshot of the rules, not a publisher update date. No feed, catalogue import or live machine query is involved.

- **Discovery.** The pilot brief pointed to Mitte's public return guidance. The brief and search results supply no resident records or prices to the app.
- **Calculation inputs.** [VÖBB charges](https://www.voebb.de/aDISWeb_vob/entgelt.html) establishes the network return rate and the exception between the two ZLB houses. [ZLB return FAQ](https://www.zlb.de/service-faqs/anmeldung-ausleihe/) explains ownership, the zero charge at the owner, the per-item basis and the ZLB exception. Neither ZLB house is a pilot branch. ZLB's special handling instructions illustrate why the pilot excludes uncertain items. They do not establish which exceptions an individual Mitte machine will accept.
- **Coverage and limits.** [Stadtbibliothek Mitte borrowing and returns](https://www.berlin.de/stadtbibliothek-mitte/anmeldung-und-ausleihe/ausleihe-und-rueckgabe/) supplies the four after-hours candidates, a 60-item borrowing limit used as the pilot cap, the per-item rate and the failure warning. [Mitte service notices](https://www.berlin.de/stadtbibliothek-mitte/aktuelles-und-veranstaltungen/schliesstage-und-aktuelle-servicemeldungen/) warn about capacity. The app combines the manually checked rule with the user's counts, destination and exception flag.
- **Corroboration.** The [VÖBB operator directory](https://www.voebb.de/aDISWeb/app/prod00?sp=SWI01000154) lists outside returns for all four and also mentions Bruno-Lösche. The four are a subset. Weekday details vary despite the directory icons. [Friedrichshain-Kreuzberg's cross-district guide](https://www.berlin.de/stadtbibliothek-friedrichshain-kreuzberg/service/benutzung-a-z/rueckgabe-ausserhalb-der-oeffnungszeiten-1022377.php) explicitly confirms €1 within the same district. Its Luisenbad address differs from the local branch page. No street directions or precise hours are inferred. VÖBB and ZLB are operator sources beyond the city portal within the same library network.
- **Location links.** The checked local pages are [Schiller](https://www.berlin.de/stadtbibliothek-mitte/bibliotheken-und-besuch/schiller-bibliothek/), [Luisenbad](https://www.berlin.de/stadtbibliothek-mitte/bibliotheken-und-besuch/bibliothek-am-luisenbad/), [Hansa](https://www.berlin.de/stadtbibliothek-mitte/bibliotheken-und-besuch/hansabibliothek/) and [Philipp-Schaeffer](https://www.berlin.de/stadtbibliothek-mitte/bibliotheken-und-besuch/philipp-schaeffer-bibliothek/). They are user destinations, not additional fee evidence.
- **Terms.** [Mitte](https://www.berlin.de/stadtbibliothek-mitte/ueber-die-stadtbibliothek/impressum/), [VÖBB](https://www.voebb.de/aDISWeb_vob/impressum.html) and [ZLB](https://www.zlb.de/impressum/) reserve rights to their material. No open licence was established. Link to the pages. The pilot uses minimal factual identifiers and original calculations, explanations, artwork and synthetic examples. It includes no copied source tables, descriptions, site assets, schedules, raw responses or automated extraction.

## Verify

From the repository root, with Node.js available, run the dependency-free tests.

```sh
cd projects/library-return-options
node --check app.js
node --check returns.js
node --test
```

The ten ordinary fixtures in [returns.test.js](returns.test.js) have hand-counted expectations for each of the four destinations and the separate plan. Additional cases cover incomplete and unknown inputs, empty baskets, exceptions, negative and fractional values, excess counts, Berlin day boundaries, stale data and explicit rechecks.

### Browser smoke test

Open the local file offline. During the review window use the following checks. Outside the window, expect an unknown fee until rechecked. Do not confirm changed or uncertain terms.

1. Verify the example above, the €0 separate plan and **Betrieb unbekannt**. Moving down the destination list gives €2, €3, €3, €4. From the last, choose the cheaper suggestion to return to Schiller.
2. Clear the basket and verify no price. Restore **Beispiel laden**, then clear again. Add one Hansa book with **+**. Schiller costs €1, Hansa €0, and both require one stop. Choose Hansa. Remove that book with **−**.
3. Enter three Luisenbad books and one Philipp-Schaeffer book. At Hansa expect €4 against €0 in two stops. Toggle the exception checkbox and verify prices disappear and return. In Schiller try a blank, `-2`, `1.2`, `2e1`, `x` and `57` in turn. None yields a quote. Entering `56` gives €60 at Hansa against three stops.
4. Open **Quellen & Hinweise** and check the four links. Resize to a phone width. The controls and results should fit without horizontal page scrolling. No external link should open by itself.

**Observed on 2026-12-12.** Both syntax checks and 17/17 tests passed with Node.js 25.6.1, including 40/40 ordinary single-stop prices. An isolated headless Chromium 160.0.8195.19 session with networking offline ran the actual file entry via locally available Playwright. The steps above passed, with no external requests or browser errors. No horizontal document overflow at widths 320, 360, 375, 390, 425, 600, 601, 770, 840, 841, 1024, 1200 and 1440 CSS pixels. With the browser clock simulated at 2027-01-12 00:01 Berlin time, the page withheld fees, displayed the example after simulated confirmation and withheld fees again on reload. No system time changes. Other browsers, physical machine access, live fees posted to an account and resident usability remain untested.

## Monthly review

The pilot maintainer should recheck the linked operator fees, owner rule, exceptions, four branch listings, service notices, links and reuse terms monthly and after announced changes. Budget about 20 minutes for a routine check. Next review **2027-01-12**. No scheduled job runs.

- The Berlin calendar date must be on or after `checked_on` and before `review_on` in [returns.js](returns.js). Outside that window the page suppresses automatic pricing. The user can confirm unchanged rules and coverage locally for the current page only. This does not refresh the published check date or verify a machine.
- If the owner rule is unclear, sources conflict on a fee, or any of the ten baskets fails, withhold the affected comparison and do not bundle a refresh. If a site loses support, remove it from the pilot inputs until reconfirmed.
- After verification, update the policy and branch identifiers in `returns.js`, the sample, links and wording in `app.js` and `index.html` as needed, and both the independent expected values and date boundaries in `returns.test.js`. Record the check here and rerun the tests and browser steps before bundling.
