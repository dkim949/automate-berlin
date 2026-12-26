# Source register for Cool rooms in Berlin

All public sources below were checked on **12 December 2026** (Berlin date). Access dates refer to reading a source. They do not establish when someone inspected a venue.

## Public data and redistribution

- [Berlin catalogue record](https://datenregister.berlin.de/api/3/action/package_show?id=kuhle-raume-hitzeschutz-wfs-89e7079b) for *Kühle Räume (Hitzeschutz) – WFS*, Senatsverwaltung für Wissenschaft, Gesundheit und Pflege Berlin. The API returned provider update **2026-11-27**, metadata modification **2026-12-01** and licence ID `dl-de-zero-2.0`.
- [WFS sample of 20](https://gdi.berlin.de/services/wfs/kuehle_raeume?service=WFS&version=2.0.0&request=GetFeature&typeNames=kuehle_raeume:kuehle_raeume&count=20&outputFormat=application/json) returned 140 total features. Eight were selected by ID to cover varied weekly schedules, early closing, holiday exceptions, conflicts and limited or negative entry labels. This is a convenience sample. Results do not represent all rooms in Berlin. The sample order can change.
- [DL-DE Zero 2.0](https://www.govdata.de/dl-de/zero-2-0) permits reuse, adaptation and redistribution of the data. The local subset uses IDs, shortened names, streets, district references, regular hours, wheelchair access labels and selected time restrictions. Names and addresses were normalised for display. No raw feed, contact fields or free-text descriptions are bundled.
- Other sites were used to check specific facts and identify exceptions. The data licence does not extend to their pages. No general republication permission was established for those materials. See the [Gropius Bau publisher’s terms](https://www.berlinerfestspiele.de/service/impressum) and [Wassertor imprint](https://mgh-wassertor.de/impressum/). Keep those pages as links, without republishing their text, images, programmes or complete schedules. The local skyline is an original SVG.
- [Berlin’s programme description](https://www.berlin.de/hitzeschutz/hitzeaktionsplan/kuehle-raeume-1588415.php) describes the range of rooms and variable facilities. The [city map](https://kuehle-orte.berlin.de/) is a starting point for finding more places. This project compares one planned interval across the eight listings.

## Reading the evidence

The WFS field `rollstuhlgerechter_zugang` describes access. The tool treats it as an entry indication. Six entries are positive, one limited and one negative. No bundled record establishes a complete wheelchair route to an identified cooling space. Accessible toilets, building-wide claims or access to exhibition areas alone do not resolve that question.

| WFS ID and venue | Evidence and consequence |
| --- | --- |
| 1 · Lindenkirche | [Charlottenburg-Wilmersdorf](https://www.berlin.de/hitzeschutz/bezirksaktivitaeten/charlottenburg-wilmersdorf/) says a heat warning is required and gives narrower weekend arrangements than the WFS. Show a conflict. The WFS marks access negative. |
| 2 · Gropius Bau | [Friedrichshain-Kreuzberg](https://www.berlin.de/hitzeschutz/bezirksaktivitaeten/friedrichshain-kreuzberg/) agrees with the feed’s 20:00 end. [Operator information](https://www.berlinerfestspiele.de/gropius-bau/besuch/informationen) lists 19:00 and year-end exceptions for exhibitions. Suppress automatic time inclusion. The [access guide](https://www.berlinerfestspiele.de/gropius-bau/besuch/barrierefreiheit) covers entrance and exhibition areas. Cooling-specific hours and path remain unresolved. |
| 3 · Passionskirche | The Friedrichshain-Kreuzberg page agrees with the Monday–Wednesday hours. The [parish bulletin, p. 48](https://www.kght.de/uploads/wbYdmGsX/KircheundKiezSommer2026ohneKasualien.pdf) describes June–August 2026. Withhold other seasons. Friday outreach is mobile. |
| 7 · Mehrgenerationenhaus Wassertor | WFS Monday 13:00–18:00 and Tuesday–Friday 10:00–18:00 agree with the [operator](https://mgh-wassertor.de/kontakt/). The 16:00 summer school-break cutoff is from WFS only. The operator’s winter break blocks 24 Dec 2026 through 3 Jan 2027 inclusive. No entry found on the district overview at review. The [house description](https://mgh-wassertor.de/das-haus/) does not settle the indoor path. |
| 9 · Dokumentationszentrum Flucht, Vertreibung, Versöhnung | [Centre](https://www.flucht-vertreibung-versoehnung.de/de/home) and WFS agree on Tuesday–Sunday and holiday opening except Monday. Suppress 24 and 31 December. The library inside has separate exceptions. The [FAQ](https://www.flucht-vertreibung-versoehnung.de/de/haeufige-fragen) discusses general accessibility. |
| 10 · AGNES, Margaretentreff | The WFS gives limited access and additional visits by arrangement. Compare only published regular periods. The [Lichtenberg overview](https://www.berlin.de/hitzeschutz/bezirksaktivitaeten/lichtenberg/) did not independently establish a room-specific route or current timetable. |
| 17 · Mark-Twain-Bibliothek | [Library service](https://www.berlin.de/bibliotheken-mh/service/oeffnungszeiten-1567286.php) agrees on Wednesday’s later opening and Saturday’s early closing. Staff days and year-end closures override normal times. |
| 18 · Bibliothek Kaulsdorf | The [branch address](https://www.berlin.de/bibliotheken-mh/bibliotheken/bibliothek-kaulsdorf/) ties the WFS Kaulsdorf-Nord label to Forum Kienberg. The library service above confirms shorter Wednesdays and Fridays, and lists separate closure dates including 27–30 Oct 2026. |

[Marzahn-Hellersdorf](https://www.berlin.de/hitzeschutz/bezirksaktivitaeten/marzahn-hellersdorf/) relates its cooling offer to official heat warnings. Regular library hours alone cannot confirm cooling at either branch. District overviews may omit WFS locations. A successful link check establishes reachability only.

## Calendar

[Berlin public holidays and school breaks](https://www.berlin.de/tourismus/infos/1887651-1721039-feiertage-schulferien.html), [education authority calendar](https://www.berlin.de/sen/bjf/service/kalender/ferien/termine/) and [public holiday rules](https://www.berlin.de/sen/inneres/buerger-und-staat/verfassungs-und-verwaltungsrecht/artikel.1435639.php) inform the 2026–27 day classification. The Berlin summer breaks used are **9 Jul–22 Aug 2026** and **1 Jul–14 Aug 2027**, inclusive. Only the Wassertor rule uses those breaks. Explicit closures take precedence. Public holidays without a specific rule and unresolved year-end dates have no regular fallback.

The sample, weekday mapping and exception checks are reproducible from the links and IDs above. Read the current versions before changing the local snapshot. Do not equate catalogue freshness, a live URL or a district listing with same-day confirmation.
