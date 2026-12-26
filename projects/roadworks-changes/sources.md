# Roadworks: evidence behind the replay

Source cutoff: **1 December 2026**. Publication dates belong to the issuing district. A retrieval date belongs to our observation and is not another announcement.

## Salvador-Allende-Straße, between Fürstenwalder Damm and Friedrichshagener Straße

- **1 October 2026:** Treptow-Köpenick anticipated works starting on 12 October and ending on 4 November.[1]
- **6 November:** the district explicitly corrected the erroneous November end date to **4 December**. Do not count this as an observed month of delay.[2]
- **26 November:** following a change to the work sequence, the district expected the site to be lifted on **9 December**. This was an estimate, not a record of reopening.[3]
- **Overview retrieved 1 December:** the entry for the same endpoints still gave **4 December**. That is a table entry, not a later dated notice overruling the November update.[4]

## Traffic feed and a scope check

The reference is the VIZ *Verkehrsredaktion* GeoJSON, not the parallel Landesmeldestelle feed and not an exhaustive register of road restrictions.[6][7]
The **1 December 2026, 21:27:25 UTC** observation recorded `1057/2026` for the above endpoints with `validity.to = 2026-12-11T17:00`. These are the feed's own characters; no timezone conversion or physical reopening is inferred.[6]

For Dörpfeldstraße / Ottomar-Geschke-Straße, the 16 November district notice anticipated **March 2027** for the *whole project*, without specifying a day.[5]
In the same VIZ snapshot, `1262/2026` referred only to **Waldstraße – Spindlersfelder Brücke**, with `validity.to = 2026-12-31T18:00`.[6]
Do not join the two by street name or infer a new completion date when a feed record expires. The public traffic listing is the next check before a journey.[10]

## Attribution and reuse boundary

VIZ attribution: **Digitale Plattform Stadtverkehr Berlin / Baustellen, Sperrungen und sonstige Störungen von besonderem verkehrlichem Interesse**. Dataset and source URI below; the Berlin catalogue identifies the provider and `dl-de/by-2-0`, and GovData publishes the licence text.[6][7][8]
Modifications: selected identifiers, endpoints and end-of-validity fields for two records, without geometry; labels, formatting and Korean explanations are ours. The rolling URL is not an immutable archive.

The district notices and overview are different sources. Use short original summaries of factual dates with links; do not extend the VIZ licence to the district's text, images or drawings. See the district publishing notice.[9]
No long-term redistribution of a traffic history is assumed, no full notice was mirrored, and neither completion in the field nor a multi-day change of a VIZ end date was verified.

## Sources

[1] https://www.berlin.de/ba-treptow-koepenick/aktuelles/pressemitteilungen/2026/pressemitteilung.1720331.php — District: initial date
[2] https://www.berlin.de/ba-treptow-koepenick/aktuelles/pressemitteilungen/2026/pressemitteilung.1735689.php — District: correction
[3] https://www.berlin.de/ba-treptow-koepenick/aktuelles/pressemitteilungen/2026/pressemitteilung.1744347.php — District: revised work sequence
[4] https://www.berlin.de/ba-treptow-koepenick/politik-und-verwaltung/aemter/strassen-und-gruenflaechenamt/tiefbau/aktuelle-bauvorhaben-des-strassen-und-gruenflaechenamts-118918.php — District: project overview
[5] https://www.berlin.de/ba-treptow-koepenick/aktuelles/pressemitteilungen/2026/pressemitteilung.1739597.php — District: multi-section works in Adlershof
[6] https://api.viz.berlin.de/daten/baustellen_sperrungen_viz.json — VIZ: rolling GeoJSON
[7] https://datenregister.berlin.de/api/3/action/package_show?id=06371f92-ebef-4769-a402-467e036c7a82 — Berlin data register: licence and attribution
[8] https://www.govdata.de/dl-de/by-2-0 — GovData: licence terms
[9] https://www.berlin.de/ba-treptow-koepenick/allgemeine-seiten/artikel.4830.php — District: publishing notice
[10] https://viz.berlin.de/verkehr-in-berlin/baustellen-sperrungen-und-sonstige-storungen — VIZ: public traffic notices
