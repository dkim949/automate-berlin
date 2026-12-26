# Reinickendorf neighborhood fund budget examples

Which past Kiezfonds grants are useful comparisons for our group's proposed request? This German-language pilot puts three projects with similar activities side by side. Use the differences to decide which costs to price locally before drafting a budget. A grant amount alone cannot tell you what the whole project cost or how much to request.

**Application status checked 12 December 2026.** The [district](https://www.berlin.de/ba-reinickendorf/kiezfonds) closed the 2026 round on 30 April. It mentions February 2027 as a possible start for the next round. Opening, terms and deadline for that round are unconfirmed here. Check with the district before relying on a date.

## Run locally

Keep the folder together and open [index.html](index.html) directly in a browser with JavaScript enabled. On macOS, from this directory, run `open ./index.html`. The page works over `file://` while offline. No install, server, build, account, API key or location access is needed. The page makes no remote requests on load. External source links require a connection if followed.

1. Choose **Spiel & Lernen**, **Natur**, **Sport** or **Feste**. Each theme has three examples. Filter by area and year to narrow them. Changing themes resets both filters.
2. Compare the purpose, place, year and **Bewilligter Zuschuss** on each card. **Gesamtbudget** is unknown for every historical project. Expand **Originaleintrag** to find its original title and record number in the linked CSV.
3. Optionally enter your planned request in **Förderwunsch**. Each difference is your request minus that card's grant. Add your own **Gesamtkosten** to see how much you would need from other sources **if** your entire request were funded. This figure uses only your two inputs.
4. Get current quotes for the items in your plan. **Drucken** prints the selection including any figures you entered. The page does not submit or store inputs.

Use German euro notation such as `1.500,50` or `1500`. The worksheet accepts positive values through €99,999,999.99 with at most two decimal places. That limit is only an input constraint. A request above the entered cost suppresses comparisons. The worksheet checks no funding rules.

## Evidence and scope

All sources below were checked on **2026-12-12**. Only the district CSV supplies project records.

| Role | Source and what was checked |
| --- | --- |
| Discovery and terms | [Berlin data register](https://datenregister.berlin.de/api/3/action/package_show?id=kiezfondsprojekte-reinickendorf) gives the provider, attribution, licence, field definitions, update date and versioned CSV link. |
| Historical awards | [District CSV, Datawrapper version 28](https://datawrapper.dwcdn.net/qLtzS/28/dataset.csv), dated 2026-07-15. The full response had 39 records for 2024–25. The [district's embedded table](https://www.berlin.de/ba-reinickendorf/kiezfonds#Kiezfondsprojekte) points to the same version. Datawrapper hosts the district list. This is one source. |
| Application status | [Bezirksamt Reinickendorf’s call page](https://www.berlin.de/ba-reinickendorf/politik-und-verwaltung/bezirksamt/finanzen-personal-und-buergerdienste/sozialraumorientierte-planungskoordination/kiezfonds-1423829.php) supplies the dated closure and tentative next start. The page also notes that the geographic restriction in earlier years changed in 2026. |
| Local corroboration | [Reinickendorfer Allgemeine Zeitung, issue 06/26, 26 March, p. 14](https://www.raz-verlag.de/wp-content/uploads/2026/03/RAZ_2026_06_WEB.pdf#page=14) reported the 30 April deadline before it passed. It cannot confirm subsequent closure, individual amounts, budgets or the next call. Link only. The imprint on p. 2 requires permission for reprints. |
| Local input | Optional figures come from the person using the page. They stay separate from the historical records. No resident interviews or independent verification of awards were performed. |

**Data credit** — Bezirksamt Reinickendorf (OE Sozialraumorientierte Planungskoordination), [Durch den Kiezfonds Reinickendorf geförderte Projekte](https://datawrapper.dwcdn.net/qLtzS/28/dataset.csv), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/legalcode.de). We selected 12 projects, wrote short labels and summaries, grouped them by activity, split comma-separated areas and converted the grant field to integer cents. The extract omits recipients. Source titles remain available for lookup. The district announcement and newspaper are referenced only. Their content is outside the CSV licence.

| Editorial theme | Basis for comparison | CSV records, starting at 1 after the header |
| --- | --- | --- |
| Spiel & Lernen | Play equipment and learning games for children | 1, 26, 35 |
| Natur | Local planting, watering and conservation | 2, 34, 36 |
| Sport | Equipment for youth physical activity | 5, 31, 33 |
| Feste | Equipment or rentals for events | 14, 8, 39 |

The sample is deliberately small. Similar activities can differ in scale, year, quantities and local prices. The CSV's `Fördersumme in €` is the recorded grant. Actual disbursements, final expenses, full budgets, rejected applications and success rates are unknown. No estimate, inflation adjustment or approval prediction is made. A multi-area project has one award across all areas. An empty filter result means the sample has no match.

## Verify

Run from `projects/neighborhood-fund-budget-examples/` with Node.js 24+ for the tests. The browser check is optional and separate from the dependency-free Node suite.

```sh
node --test
# With Playwright and its Chromium already available to Node
node checks/browser.cjs
```

If Playwright is installed elsewhere, point `NODE_PATH` at its containing `node_modules` directory for the second command. The check opens a new offline browser context at each width, visits the real file URL and fails on page errors or attempted remote requests.

**Manual offline smoke check**

1. Open `index.html` offline. Expect three cards, 2026 closed and only a tentative 2027 start. The Tegel Süd school chess project shows 2025 and **1.560,00 €**. Its overall budget is unavailable.
2. Choose Reinickendorf Ost and 2025 together. Expect zero cards and a reset button. Reset, then enter `1.500` for the request and `2.200,50` for costs. Expect **60,00 € below** the chess award and **700,50 €** to finance elsewhere under that assumption.
3. Lower costs to `1.000`. The error must replace the balance and remove all differences. Clear both fields. Choose Natur, where the 2024 tree-watering award should read **99,80 €**.

**Checks recorded 2026-12-12** — Node 25.6.1 passed all nine tests. Playwright 1.66.0 with headless Chromium 160 passed the offline check at 1280, 390 and 320 CSS pixels. A separate Chromium print check fit each unfiltered theme with sample figures on one A4 page at 12 mm margins. Physical printing, other browser engines and resident usability remain untested.

The full CSV was parsed in memory with CSV quoting respected. Original title, ordered areas, year and exact award matched all 12 selected records. For example, record 1 contains `1,560.00`, which is 156000 cents. The SHA-256 of the response was `858a653a89f8721124168b2aecf98a6d3df1976856f433ad1d1abc7b7d45fffd`. The Node tests run offline against the pinned extract. They cannot detect an upstream change.

## Update path

The project maintainer should check the district page at the next announcement, around February 2027 and whenever a call changes. Review awards annually after publication. There is no background refresh.

1. Reopen the register and compare the CSV link, version, licence and attribution with the district's table. Keep a dated historical snapshot if the source is unavailable. Suppress conflicting claims and mark an unverified call status as unknown.
2. Parse the current CSV with a CSV reader. Check the original title (header `Projettitel` in version 28), description, year, area list and award together. Row numbers can move, and two records share the title `Naturschutz-im-Kiez`. Treat commas in the amount as thousands separators and the period as the decimal mark only after confirming the format.
3. Update `examples.js`, the status, dates and credit in `index.html`, this record and the test expectations together. Keep three documented comparisons per theme or withdraw that theme. Never fill gaps with zero, a programme ceiling or a projected amount. Rerun the tests and smoke check before bundling.
