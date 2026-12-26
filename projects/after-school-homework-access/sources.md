# AB11 source checks

Reviewed 2026-12-12 in Berlin. This date records page access. A page edit, directory update or undated recurring schedule cannot establish that a session will run this week.

## District search

Jugendamt Lichtenberg publishes [Einrichtungen und Projekte für Kinder, Jugendliche und Familien](https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/). The [register](https://datenregister.berlin.de/api/3/action/package_show?id=simple_search_wwwberlindebalichtenbergaufeinenblickfreizeitsportjfe) gave 2026-08-12 for both the provider update and catalogue modification.

The [public JSON](https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/index.php/index/all.json?q=) was read anonymously in memory. To reproduce the counts, examine the `index` array, look for `hausaufgaben` without regard to case in `angebote`, then tally `eingang_barrierefrei` before and after lowercasing it.

| Check | Observed |
| --- | ---: |
| Listings, including projects | 95 |
| Homework text | 15 |
| Exact capitalised affirmative | 4 |
| Additional lowercase affirmative | 7 |
| Explicit negative in either case | 4 |

The four reviewed leads reproduce the narrow original sample. Eleven would pass a case-insensitive entrance check. Capitalisation has no accessibility meaning. The other seven were outside the review, and a negative entrance flag is not an affirmative. A missing flag would remain unknown. Text can describe a past offer. No directory field is imported into a user's answers.

## Independent cross-checks

All 11 distinct targets linked in the app returned HTTP 200 on the review date. The first-party pages below mention homework help. The comments are our enquiry prompts and discrepancies, not a published timetable. Two programmes share the HolzHaus. Their eligibility and hours cannot be transferred between them.

- **kids-OASE** · [VAV](https://vav-lichtenberg.de/jugend-schule/kinderclub-kids-oase/) and [district link](https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/index.php/detail/161). The 6–14 range describes the club. The page was modified 2026-11-30. Its seasonal and holiday hours do not establish staffed homework times. No complete physical route was identified on the provider page.
- **magda** · [Caritas](https://www.caritas-berlin.de/beratungundhilfe/berlin/kinderjugendlichefamilien/magdalena), [VAV](https://vav-lichtenberg.de/jugend-schule/kinderclub-kids-oase/) and [district link](https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/index.php/detail/158). Caritas includes a transition at ages 12–14 while its neighbour describes magda for over-14s. Ask about this overlap. Help after lunch gives no precise session time. Holiday outings can change availability. The provider did not establish the route.
- **Lichtpunkt** · Kiezspinne's [venue page](https://www.kiezspinne-fas.org/unsere-orte/sch%C3%BClerclub-lichtpunkt/) and [project page](https://www.kiezspinne-fas.org/unsere-aktivit%C3%A4ten/projekte/sch%C3%BClerclub-lichtpunkt/) disagree about the street number, floor and Friday opening. Compare the [district link](https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/index.php/detail/197). The accessible entrance indication on one page cannot be carried across to the other site or its indoor route. Check the actual site first. Age bounds and current homework hours remain unknown.
- **Weit.Blick** · [Participant flyer on the events page](https://www.berliner-stadtmission.de/weitblick/veranstaltungen), [volunteer listing](https://www.berliner-stadtmission.de/ehrenamt/vermittlung/einsatzstelle-hausaufgabenhilfe-familienzentrum-weitblick), [family portal](https://familienportal.berlin.de/artikel/berliner-familienzentren-in-lichtenberg) and [district link](https://www.berlin.de/ba-lichtenberg/auf-einen-blick/freizeit/sport/jfe/index.php/detail/218). Grades 1–6 cannot be converted into an age cutoff. The flyer has no verified validity window. For Thursday the flyer ends at 18:00 and the volunteer shift at 17:30. Neither establishes current availability. The family portal mentions wheelchair access, a lift and a WC but also fire doors. Check the outside approach and the doors on the actual room route. No lift operation was verified.

## Reuse boundary

The register gives generic [CC BY](https://opendefinition.org/licenses/cc-by/). The [dataset's DCAT export](https://datenregister.berlin.de/dataset/simple_search_wwwberlindebalichtenbergaufeinenblickfreizeitsportjfe.ttl) likewise uses an [unversioned identifier](https://dcat-ap.de/def/licenses/cc-by/). The linked overview points to 4.0 and lists several versions. No dataset-specific version was established. No raw file, extracted directory rows, entrance flags, copied descriptions or contact lists are distributed. The app supplies links, original questions and brief independent review observations. Aggregate counts above describe the check only.

No open republication terms were verified for provider materials. See the notices from [VAV](https://vav-lichtenberg.de/impressum/), [Caritas](https://www.caritas-berlin.de/impressum), [Kiezspinne](https://www.kiezspinne-fas.org/about/) and [Berliner Stadtmission](https://www.berliner-stadtmission.de/impressum). Link to the pages. Keep their prose, tables, graphics, flyers and logos out of the project. The notebook illustration is original. No endorsement is implied. Recheck the dataset licence and separate source rights before adding any copied data.
