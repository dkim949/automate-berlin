# Kita questions in Berlin-Mitte · AB10

Which question can I ask once, and what must I check with each Kita? Pick from nine public listings in Mitte. The German question sheet groups them by provider (Träger), asks about one shared topic and possible exceptions, and keeps **two separate checks for every site**. A provider ID establishes neither a shared waiting list nor a common application route.

## Run offline

Open [index.html](index.html) directly in a modern browser with JavaScript enabled, including by double-clicking it offline. Keep the HTML, CSS, SVG and three JavaScript files together. No server, install, account, API key or build step.

1. Start with the three-site example or use **Auswahl leeren** and select sites. On narrow screens **Zum Fragezettel** jumps to the sheet.
2. Choose a topic under **Thema**. Use **Zum Träger** for the operator's policy page. Ask which rules apply across its sites and which vary.
3. For each linked Kita, check the desired start and how and when to apply. Confirm current details with the Kita and the [Kita-Navigator](https://kita-navigator.berlin.de/). Tick only what you have checked. A tick records a completed check, never a vacancy, registration or offer.
4. Print the sheet if needed. Changing topics reopens all policy questions. Changing a provider's selection reopens its policy question. Removing a Kita discards its ticks. Reload to restart.

The only inputs are fixed choices and ticks. No child identifiers, notes, contacts, storage, analytics or submission. Links open external pages only when followed, without passing the selection. Printing uses the browser's dialog. This pilot neither searches all of Berlin nor checks current openings.

## Evidence and reuse

Checked **2026-12-12**. The location data are older than the check.

- **Discovery and metadata.** The [Berlin registry record](https://datenregister.berlin.de/api/3/action/package_show?id=kindertagesstatten-wfs-d03b94d2) identifies the Senatsverwaltung für Bildung, Jugend und Familie Berlin, *Kindertagesstätten – WFS*, publicly funded Berlin Kitas. Provider data date **2025-12-31**, catalogue modification **2026-06-17**. The [WFS capabilities](https://gdi.berlin.de/services/wfs/kita?request=GetCapabilities&service=WFS) explicitly name the [Data licence Germany – Zero 2.0](https://www.govdata.de/dl-de/zero-2-0). It permits reuse and modification without conditions. The catalogue and service describe the same input.
- **Actual data.** The [20-feature GET](https://gdi.berlin.de/services/wfs/kita?service=WFS&version=2.0.0&request=GetFeature&typeNames=kita:kita&count=20&outputFormat=application/json) reported 2,905 matched, 20 returned, nine distinct `t_nr` in the response. This is a sample, with no guaranteed order. [sites.js](sites.js) includes nine selected Mitte records from three repeated operators. We compared each `e_nr`, `t_nr`, district, postcode and address to the response. Names are shortened, punctuation simplified and suffixes preserved. Jerusalemer Straße uses 10/12 from the WFS site name and operator page because the house-number field alone says 10. No geometry, phone numbers, staff details or capacity figures are bundled.
- **Corroboration and links.** The operator pages below support the site associations and provide places to recheck details. Numeric IDs come solely from the WFS. At check time all nine site and three policy URLs returned HTTP 200. No policy answer, directory text, photo, form or operator dataset is copied. We found no open reuse grant for this material in the [GFJ](https://www.gfj-berlin.de/impressum/), [Fröbel](https://www.froebel-gruppe.de/impressum) or [Kindergärten City](https://www.kindergaertencity.de/impressum) notices. These links have separate terms. The illustration and question prompts are original.
- **Official comparison.** [Berlin's guide](https://www.berlin.de/sen/jugend/familie-und-kinder/kindertagesbetreuung/kita-navigator/) describes searching, shortlisting and enquiries in the Kita-Navigator. It supplies no live input here. GFJ's site pages mention both email and the Navigator. [Kindergärten City's guidance](https://www.kindergaertencity.de/downloads/anmeldung) refers families to the chosen Kita even with a common form. Recheck before acting. Kindergärten City is a Berlin municipal operator. GFJ and Fröbel provide non-city checks.

| Provider policy page and WFS ID | Site pages used for comparison, with WFS site IDs |
| --- | --- |
| [GFJ](https://www.gfj-berlin.de/ueber-uns/) · `1224` | [F.A.I.R.play](https://www.gfj-berlin.de/kita-fairplay/) `01010010`, [Kinderakademie](https://www.gfj-berlin.de/kita-kinderakademie/) `01010170`, [Pusteblume](https://www.gfj-berlin.de/kita-pusteblume/) `01010460`, [Villa Murkelmaier](https://www.gfj-berlin.de/kita-villa-murkelmaier/) `01010450` |
| [Fröbel](https://www.froebel-gruppe.de/paedagogik/paedagogik) · `1227` | [Casa Fantasia](https://casafantasia.froebel.info/fuer-familien/anmeldung) `01010030`, [Traumzauberbaum](https://traumzauberbaum.froebel.info/fuer-familien/anmeldung) `01010280`. Both appear in the [Berlin directory](https://www.froebel-gruppe.de/standorte/berlin/kindergaerten/). |
| [Kindergärten City](https://www.kindergaertencity.de/wir-ueber-uns/paedagogische-leitlinien) · `0120` | [Gartenstraße](https://www.kindergaertencity.de/gartenstr-107) `01010150`, [Jerusalemer Straße](https://www.kindergaertencity.de/jerusalemer-str-10-12) `01010200`, [Max-Beer-Straße](https://www.kindergaertencity.de/max-beer-str-24-26) `01010250`. See the [operator list](https://www.kindergaertencity.de/die-kindergaerten/standorte-liste). |

## Verify

From the repository root, with Node.js 24+ and no packages installed in this project, run

```sh
cd projects/kita-operator-questions
node --test
```

On 2026-12-12, Node.js 25.6.1 passed all 11 tests. They cover all 512 subsets, repeated picks, identical labels across IDs, leading zeroes, missing or conflicting IDs, unknown sites and providers, and changes of topic or selection. The data tests check the bundled snapshot without contacting the source.

| Example shortlist | Policy prompts if repeated per site | Grouped prompts | Local checks retained |
| --- | ---: | ---: | ---: |
| F.A.I.R.play | 1 | 1 | 2 |
| Pusteblume and Villa Murkelmaier | 2 | 1 | 4 |
| Gartenstraße and Casa Fantasia | 2 | 2 | 4 |
| Default example, the Sebastianstraße pair and Traumzauberbaum | 3 | 2 | 6 |
| All nine | 9 | 3 | 18 |

These are prompt counts. The pilot has no resident timing or demand evidence. Compare the same five shortlists against opening each result individually in the Navigator. Count actual duplicate policy lookups, total time including setup, missed sites and mistaken assumptions. Stop if no repeated lookup is avoided across the five lists or if any selected site disappears.

### Browser smoke check

Tested directly via `file://` in an isolated offline Chromium 160 page on 2026-12-12. No external requests or browser errors were observed. To repeat without contacting anyone, leave the external links unopened.

1. Open the file offline. Expect 3 selected Kitas, 2 providers, 8 unchecked tasks. Open **Quellen** and dismiss with Escape.
2. Tick the GFJ policy and the Pusteblume vacancy. Change to **Verpflegung**. Expect only that vacancy ticked, including no tick for the neighbouring site. Tick both policy questions, add F.A.I.R.play and expect 2 of 10 checked, the original vacancy and the Fröbel policy.
3. Clear the selection. Expect an empty prompt and disabled print button. Load the example, expect 0 of 8. In A4 print preview the example fit on one page.
4. Select all nine. Expect three provider sections and 21 independently checkable tasks. Check all and verify that print preview retains nine sites and hides the picker. The tested A4 output took two pages. Reload for the original example.
5. Check the narrow-screen jump link. The layout was checked at widths from 320 to 1440 CSS pixels. Other browser engines, physical printing, actual vacancies, submission flows and resident outcomes remain unverified.

## Maintain

The pilot maintainer should repeat the metadata, licence and nine operator checks monthly and before use (budget about 20 minutes). Retrieve the WFS in memory and match by exact string ID, never by row position, name alone or proximity. If the first page changes, locate the IDs in the full service before assuming a closure. Confirm each provider, address, suffix and external destination. Keep the old source date visible until a newer dated extract is verified.

Withhold ambiguous records from a new release and explain exclusions. For instance, Kleine Auguststraße had inconsistent house numbers across the WFS and operator list and is outside this sample. Never merge conflicting IDs or silently drop a chosen site. If reuse terms cease to be clear, pause redistribution of new data. Update [sites.js](sites.js), visible dates and counts in [index.html](index.html), examples, tests and this evidence together. Repeat both checks before bundling. There is no scheduled collection.
