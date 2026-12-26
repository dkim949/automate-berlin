# Public source checks

Accessed 12 December 2026 in Berlin. These are observations for checking the decision rules. None of the linked pages is loaded by the app. No offer records are bundled.

## What the city filter establishes

The [SenASGIVA directory page](https://www.berlin.de/sen/soziales/soziale-sicherung/bn-berlin-ticket-s/angebote/) directs users to [Fairgnügen](https://fairgnuegen.berlin.de/), which already offers a free-entry filter. Its [programme FAQ](https://www.berlin.de/sen/soziales/soziale-sicherung/bn-berlin-ticket-s/angebote-faq-1524266.php) distinguishes personal eligibility, some extensions to other people and proof requirements. Always check the specific programme and venue. The checker does not infer a household benefit from one person’s status.

I read the [SenASGIVA catalogue metadata](https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindesensozialessozialesicherungbnberlinticketsangebote) and the [linked JSON](https://www.berlin.de/sen/soziales/soziale-sicherung/bn-berlin-ticket-s/angebote/index.php/index/all.json) in memory. The provider update date was 2026-03-16. Catalogue metadata changed 2026-11-25. Neither date confirms any offer for a visit.

To reproduce the directory screen, count the JSON `index` array, then apply these exact, case-sensitive conditions together.

| Field | Check |
| --- | --- |
| `freigabe` | equals `ja` |
| `gratis` | equals `ja` |
| `zielgruppen` | contains `Familie` |
| `plz_und_ort_des_angebots` | contains `Berlin` |

Observed 414 rows, 18 after the screen. The 18 included services such as a free library card. The wider file also contained a Potsdam location. String matching can miss variants and cannot establish the venue, the activity, coverage or a final price. These counts do not measure free outings. The Fairgnügen landing page was visible, but a separate direct read also showed an embedded HTTP 429 message. Live results were not reconciled against this file.

## Independent provider checks

| Public pages | Observation and consequence |
| --- | --- |
| [nGbK am Alex](https://ngbk.de/de/besuch/ngbk-alexanderplatz) | The provider lists free admission at the Berlin site. This supports a zero admission price. Check the planned exhibition, age suitability, opening day and mandatory extras separately. |
| [ACUDkino prices](https://acudkino.de/Preise) | The concession checked still has a positive ticket price. Exclude this discount. Check special screenings separately. |
| [Friedrichswerdersche Kirche price change](https://www.smb.museum/museen-einrichtungen/nationalgalerie/ueber-uns/nachrichten/detail/friedrichswerdersche-kirche-startet-mit-neuem-eintrittspreis-und-erweitertem-vermittlungsangebot-ins-fruehjahr/) · [tickets](https://www.smb.museum/museen-einrichtungen/friedrichswerdersche-kirche/besuch-planen/preise-tickets/) · [exceptions](https://www.smb.museum/museen-einrichtungen/friedrichswerdersche-kirche/besuch-planen/ermaessigungen-freier-eintritt/) | The announcement of 2026-02-20 introduced paid standard admission from 2026-03-04. Free entry for minors does not settle adult admission. Separate concessions require checking proof for the people concerned. |
| [Jewish Museum Berlin visitor information](https://www.jmberlin.de/rund-um-den-besuch) · [FAQ](https://www.jmberlin.de/faq) | General free admission to the permanent exhibition cannot be extended to every temporary exhibition. ANOHA online booking carries a mandatory fee per order even with free tickets. Exclude that route. No counter ticket or availability was verified. |

Except for the dated change above, the check establishes only what was visible on the access date. No provider page was treated as evidence of a particular family's eligibility or of current inclusion in the city search.

## Reuse and upkeep

The catalogue identifies Creative Commons Attribution with the generic [CC BY link](https://opendefinition.org/licenses/cc-by/), which lists several versions. I could not establish the version for this dataset or permission to republish venue material. The project uses links, original analysis and invented examples. Before any future redistribution, establish the licence version and scope, retain the provider, source, applicable licence and modifications, and separately verify rights for linked material.

A project maintainer can recheck the selected links weekly and after any reported price change. Compare dates, activity, branch, accompanying adults, household limits, accepted proof, mandatory fees and booking route. Update the access date only after rechecking. If evidence conflicts or is unavailable, mark the observation unresolved and keep it out of recommendations. Rerun the negative cases after changes. There is no scheduled collection or live catalogue.
