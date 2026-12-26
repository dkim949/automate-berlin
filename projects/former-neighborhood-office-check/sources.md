# Sources and verification

All checks below were anonymous public reads on **2026-12-12**. No live service supplies results while the page is running. The programme layer, the contact directory and the status of a physical office answer different questions.

## Data included in the bundle

**Senatsverwaltung für Stadtentwicklung, Bauen und Wohnen Berlin**, [Sozialer Zusammenhalt und Quartiersmanagement – WFS](https://datenregister.berlin.de/api/3/action/package_show?id=sozialer-zusammenhalt-und-quartiersmanagement-wfs-2173f67d). The catalogue reported provider date 2026-06-30, metadata modification 2026-07-11 and `dl-de-zero-2.0`. [Datenlizenz Deutschland – Zero – Version 2.0](https://www.govdata.de/dl-de/zero-2-0) permits unrestricted reuse. Credit is retained for traceability. This licence applies here to the WFS data only.

| Exact feature request | Matched / returned Berlin-wide | Rows with `bezirk === "Mitte"` |
| --- | ---: | ---: |
| [a_quartiersmanagementgebiete](https://gdi.berlin.de/services/wfs/sozialer_zusammenhalt?service=WFS&version=2.0.0&request=GetFeature&typeNames=sozialer_zusammenhalt:a_quartiersmanagementgebiete&count=60&outputFormat=application/json) | 32 / 32 | 6 |
| [c_ehemalige_gebiete](https://gdi.berlin.de/services/wfs/sozialer_zusammenhalt?service=WFS&version=2.0.0&request=GetFeature&typeNames=sozialer_zusammenhalt:c_ehemalige_gebiete&count=60&outputFormat=application/json) | 18 / 18 | 4 |

In [check.js](check.js) the two layers become `current` and `former`. Keep `gisid` and `gebietsname` as `id` and `name`. Convert `lfz_start` and `lfz_ende` from DD.MM.YYYY to ISO calendar dates. Geometry, raw responses and all contact details are excluded. Search aliases are local matching rules. Each result links to its [individual WFS feature](https://gdi.berlin.de/services/wfs/sozialer_zusammenhalt?service=WFS&version=2.0.0&request=GetFeature&typeNames=sozialer_zusammenhalt:c_ehemalige_gebiete&resourceId=c_ehemalige_gebiete.QM0102&propertyName=gisid,bezirk,gebietsname,lfz_start,lfz_ende&outputFormat=application/json). All ten individual queries returned one feature each with the expected ID, district, name and dates. These are service results on one date, not a guarantee of citywide completeness.

## Routing evidence

The [Senate directory](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3489) was the primary contact source. For each of the six areas, the Senate area page linked to the indicated section, which contained a local QM team entry with contact details. The [Mitte district funding overview](https://www.berlin.de/ba-mitte/politik-und-verwaltung/service-und-organisationseinheiten/sozialraumorientierte-planungskoordination/buergerbeteiligung/karte-der-foerdergebiete-1746190.php) corroborated all six QM names and funding end years. It also covers other programmes, so street-name overlap is insufficient. Neither the district page nor the Senate pages supply an additional dataset in the bundle.

| WFS ID | Area page | Verified directory target | Planned end |
| --- | --- | --- | --- |
| QM0109 | [Badstraße](https://www.quartiersmanagement-berlin.de/quartiere/badstrasse.html) | [c9898](https://www.quartiersmanagement-berlin.de/service/adressen.html#c9898) | 2032-12-31 |
| QM0101 | [Beusselstraße](https://www.quartiersmanagement-berlin.de/quartiere/beusselstrasse.html) | [c3523](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3523) | 2027-12-31 |
| QM0106 | [Brunnenstraße](https://www.quartiersmanagement-berlin.de/quartiere/brunnenstrasse.html) | [c3521](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3521) | 2027-12-31 |
| QM0108 | [Moabit Ost](https://www.quartiersmanagement-berlin.de/quartiere/moabit-ost.html) | [c5157](https://www.quartiersmanagement-berlin.de/service/adressen.html#c5157) | 2027-12-31 |
| QM0105 | [Reinickendorfer Str. / Pankstr.](https://www.quartiersmanagement-berlin.de/quartiere/reinickendorfer-strasse-pankstrasse.html) | [c3524](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3524) | 2027-12-31 |
| QM0103 | [Soldiner Straße / Wollankstraße](https://www.quartiersmanagement-berlin.de/quartiere/soldiner-strasse-wollankstrasse.html) | [c3525](https://www.quartiersmanagement-berlin.de/service/adressen.html#c3525) | 2027-12-31 |

The [Senate overview of transitions](https://www.quartiersmanagement-berlin.de/quartiere/beendete-quartiersmanagement-verfahren.html) names Ackerstraße (QM0107), Magdeburger Platz / Tiergarten Süd (QM0102) and Sparrplatz (QM0104) as former areas. It also groups five areas under an upcoming 2027 deadline. Merely appearing on that page does not mean a programme has ended. The fourth former WFS entry, **vQM0101**, is part of an area. Preserve the prefix. Never join it to QM0101 as a current contact.

[Stadtteilkoordination Tiergarten Süd](https://www.berlin.de/stk-mitte/unsere-stadtteilkoordinationen/stk-tiergarten-sued/) explicitly invites neighbourhood questions. For Magdeburger Platz it is a separate district service. No succession of offices is inferred. The [district-wide coordination list](https://www.berlin.de/stk-mitte/unsere-stadtteilkoordinationen/) is a general fallback for other former entries.

## Discovery, local evidence and rights

- The catalogue and web searches helped locate primary sources. Search snippets supply no records. The Senate's directory, area pages and transition overview share a publisher.
- The commissioned local operator [S.T.E.R.N.](https://qm-beusselstrasse.de/Quartiersmanagement/Aufgaben) explains that Moabit West included Emdener Kiez and Zwinglikiez through 2020. The smaller area covers Beusselkiez and Huttenkiez from 2021. This informs the ambiguity warning and corroborates the [Senate's area change](https://www.quartiersmanagement-berlin.de/quartiere/beusselstrasse.html). It is not a second registry or a street-level boundary check.
- The community [Stadtteil-Forum Tiergarten Süd](https://forum-tgs.de/historie/entstehungsgeschichte/) describes the 2016 programme end and the formation of a local forum in 2017. This corroborates the historical result only. It does not verify today's office or provide a QM referral.
- The [Senate terms](https://www.quartiersmanagement-berlin.de/impressum-datenschutzerklaerung.html) and [operator terms](https://qm-beusselstrasse.de/Terms) reserve content rights. The [forum imprint](https://forum-tgs.de/impressum/) mentions image-specific licences. No general republication permission is assumed for these pages or the district websites. Use links and original explanations only. No copied page text, staff names, addresses, contact lists, maps or photos are bundled. The illustration is original and schematic.
- Only a local name query or selection is needed from the visitor. No real resident inputs or private flyers were collected.

## Manual refresh

A project maintainer should repeat this quarterly, around planned end dates and after reports of changed contacts. Allow about 30 minutes as a planning estimate. There is no automated refresh.

1. Reopen the catalogue and licence. Check the two queries above, response counts, layer definitions and field names. If counts exceed the returned set, retrieve the remaining pages before drawing conclusions. Filter to Mitte and check IDs, dates and partial areas against the snapshot.
2. Follow each current area page to the exact directory section. Confirm that it still names the correct team and compare with the district list. Recheck the separate coordination route and any boundary notes. Remove unconfirmed anchors from `listings` and suppress disputed referrals. Keep historical evidence dated. Never promote a former team solely from a name match.
3. Update `check.js`, the result explanations in `app.js`, counts and source dates in `index.html`, tests and both documents together. Change `checked_on` and `review_on` only after review. Keep individual links disabled where evidence is missing. A planned end is inclusive and its passing alone cannot put an area in the former layer.
4. Repeat [the offline smoke, Node tests and five-case comparison](README.md#offline-smoke-and-comparison). Check all external destinations separately by public read. If verification fails or reuse terms change, hold the affected data or routes back until resolved.
