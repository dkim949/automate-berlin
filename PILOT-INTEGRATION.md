# Local pilot integration

[Open the offline catalog](pilot-catalog.html). It lists the first 25 ranked pilots, not the existing three unrelated local pilots or the later AB31–50 idea list. Each pilot retains its documentation and source limitations. The prototypes do not submit applications or reports.

## Audit changes

| Pilot | Correction |
| --- | --- |
| AB21 | The German and English cards tell international passengers to contact the relevant partner railway as well as DB. Source: [DB Fundservice](https://www.bahn.de/service/ueber-uns/fundservice), checked 2026-12-12. |
| AB03, AB22 | Separate unverified operating hours from confirmed exclusions. |
| AB30 | Refuse future Berlin measurement hours both before entry and when submitting. |
| AB01, AB07, AB23 | Do not recommend acting on a past course clash; update open tabs at the new Berlin date and suppress out-of-date fee estimates. |
| AB08, AB20 | Conflicting and expired evidence cannot establish a price; editing fares clears the affected pool confirmation. |
| AB25, AB26, AB29 | Respect KEP subarea constraints in name-and-number searches, reject invisible-only report locations, and accept the district's full Brunnenstraße alias. |
| AB05 | State the [city's Euro toilet key exemption](https://www.berlin.de/sen/uvk/mobilitaet-und-verkehr/infrastruktur/oeffentliche-toiletten/fragen-und-antworten/) on the two verified Berliner Toiletten and associated printout. |
| AB02, AB09, AB10, AB13, AB14, AB15, AB24 | Handle missing examples or data, unknown geometry or monetary fields, and adjacent fallback behavior. |
| AB04, AB11, AB12, AB28 | Recheck review dates on return or before printing, restore focus, and reject future verification dates. |

Live rates, hours, availability, resident outcomes, and physical-device accessibility are not verified. Lower-priority issues not yet covered by a new automated regression include focus after saving an AB22 edit and restoring the AB30 snapshot, and secondary source freshness wording beyond the checks above.

## Verify

From a checkout containing only this set (or using explicit directories):

```sh
find projects -type f \( -name '*.test.js' -o -name '*.test.mjs' -o -name '*.test.cjs' \) -not -path 'projects/crime-map/*' -print0 | xargs -0 node --test
node verify-pilot-integration.cjs
```

The browser script needs an existing Playwright module and Chromium. It loads the actual HTML from disk at 320px, requires no runtime internet, checks issues with scripted inputs and simulates missing data files. Run the separate AB05 smoke suite with existing Playwright, Chromium and Poppler to regenerate or verify the print outputs.
