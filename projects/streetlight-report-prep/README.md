# Streetlight report prep

AB26 helps a Berlin resident prepare a German note about a faulty public streetlight. It distinguishes a number read on the pole from one on a nearby control cabinet. The resident reviews the note and decides whether to use the official reporting service.

## Run locally

Keep the folder together and double-click [index.html](index.html) in a browser with JavaScript enabled. The page works from `file://` while offline. No build, server, accounts, API keys or packages are needed.

1. Enter the public street, locality (*Ortsteil*) and a house number or visible landmark. Leave out personal details.
2. Choose where the number came from. For **Am Lichtmast**, enter only the short number read on that lamp. Check a possible match against your observation before confirming. A number from **Am Schaltkasten** stays out of the draft. Choose **Keine oder unklar** if unsure. Confirm that the fault concerns a streetlight before continuing without a number.
3. Choose the symptom and review **Dein Entwurf**. **Text markieren** selects the note. Copy it yourself only if appropriate. **Neu starten** clears the fields.
4. When online, **Service Berlin öffnen** opens [Service Berlin](https://service.berlin.de/dienstleistung/326527/) in a separate tab. Follow **Jetzt online erledigen** to stoerung24. Find the correct light on the map. The operator describes yellow, blue and red pins as known faults. Skip a duplicate. For a green pin, verify the site and transfer relevant details yourself. Follow the live form's instructions.

The tool has no submission form, network lookup, telemetry, geolocation, local storage or clipboard access. The only external link is a fixed URL with no input parameters or referrer. The external site has its own data handling. Manual copying can expose information to clipboard history or sync. Refreshing the page clears the draft.

## What the comparison can establish

The local extract covers **six poles on Rudower Straße in Buckow**, provider date **2026-09-30**. The address and symptom can be prepared elsewhere in Berlin without a number. This is a streetlight workflow only. It cannot report a cabinet fault, determine ownership, verify an address or show live outages.

- The comparison uses the street, locality and numeric short number. It ignores case, extra whitespace and the difference between ß and ss. It does not expand abbreviations, search nearby streets or infer a number from the landmark.
- The catalogue describes a four-digit map label. The sample exposes integer short numbers. Accepting one to four digits and comparing `0148` with `148` is a local convention. Only the exact digits the resident confirms can enter the draft. The long inventory ID is for comparison only.
- A single row with the observed pole type and symbol is a **candidate**. Short numbers can repeat outside this sample. The physical label, its relationship to the database and uniqueness on the street are unverified. Any location, number or source edit clears confirmation.
- No hit, multiple hits, unsupported types and malformed readings all prevent a number from entering the note. The manual path still works. A missing row says nothing about whether a lamp exists.

## Public sources and reuse

Checked **2026-12-12**. These are provenance links for maintainers. The tool does not read them at runtime.

| Source | Evidence and scope |
| --- | --- |
| [Service Berlin, service 326527](https://service.berlin.de/dienstleistung/326527/) | Requests the location and fault type, plus the pole's lamp number when possible. Links to the online service. |
| [Stromnetz Berlin, operator guidance](https://www.stromnetz.berlin/technik-und-innovationen/stoerungsmanagement-beleuchtung/) | Separate operator publication explaining street search, known faults and selecting a green pin. Neither guidance page gave a clear revision date. The operator guidance does not independently verify the inventory. |
| [Berlin Open Data](https://daten.berlin.de/datensaetze/offentliche-beleuchtung-wfs-77fc5415) and [catalogue API](https://datenregister.berlin.de/api/3/action/package_show?id=offentliche-beleuchtung-wfs-77fc5415) | *Öffentliche Beleuchtung – WFS*, Senatsverwaltung für Mobilität, Verkehr, Klimaschutz und Umwelt Berlin. Provider update 2026-09-30, catalogue modification 2026-10-02. |
| [WFS capabilities](https://gdi.berlin.de/services/wfs/beleuchtung?request=GetCapabilities&service=WFS) and [GovData licence](https://www.govdata.de/dl-de/zero-2-0) | The WFS and catalogue both specify DL-DE-Zero 2.0. The licence permits adaptation and redistribution. Only selected inventory fields are bundled. The service and operator pages are linked and paraphrased. The illustration and icons are original. |
| [Six WFS rows at offset 50000](https://gdi.berlin.de/services/wfs/beleuchtung?service=WFS&version=2.0.0&request=GetFeature&typeNames=beleuchtung:beleuchtung&count=6&startIndex=50000&outputFormat=application/json) | Short numbers 148–153, all Lichtmast mit Auslegerleuchte, symbol 1005. Compared all six fields per row in [draft.js](draft.js) against a second response. All 36 values matched. No geometry, contacts or operating status retained. |
| [First ten WFS rows](https://gdi.berlin.de/services/wfs/beleuchtung?service=WFS&version=2.0.0&request=GetFeature&typeNames=beleuchtung:beleuchtung&count=10&outputFormat=application/json) | All ten read as Oberirdischer Schaltkasten, symbol 1101. Only the category and symbol inform negative tests. No cabinet locations or IDs are bundled. |

## Verify

From this directory, run `node --test`. The built-in tests use the fixed sample and synthetic counterexamples. They need no network. To repeat the optional browser checks, run `node check-browser.cjs` with an existing resolvable Playwright package and matching Chromium. If needed, point `NODE_PATH` at the existing directory containing the Playwright package for that command only.

For a manual offline check, use **Rudower Straße**, **Buckow**, **am fiktiven Beispielplatz**, **Am Lichtmast**, **0148** and **Nachts aus**. The landmark, observation and fault are fictional. Never send this example.

1. Expect a possible match with short number 148 and inventory ID `03809-2110148-00`. Confirm the simulated observation. The selected text should contain `0148` and omit the long ID.
2. Change to **Am Schaltkasten**. The number field should clear and the confirmation should reset. Confirm the numberless route and check that the entire number line is absent.
3. Try a different street or `148a`. Neither should produce a candidate. Restart and check that no input remains.

**Observed on 2026-12-12** — 10 tests passed on Node 25.6.1. Playwright 1.66.0 ran Chromium 160.0.8195.19 offline at widths 1366, 393 and 320 px. Each run opened the local file, checked selection, changes, omission, the fixed link, reset and reload, with zero non-file page requests or browser errors. The link was inspected without opening it. No report was sent. Live form requirements, field markings, other browser engines and time saved for residents were not tested.

## Maintenance

The project maintainer should recheck the two guidance pages, licence and type/symbol mapping monthly and before distributing a refreshed copy. Use only the fixed public queries above. Offsets can move, so compare the actual IDs and fields before updating the snapshot, dates and tests. Do not query using a resident's input.

If the source, rights or mapping can no longer be verified, ship the manual route with an empty sample and update the coverage text. Stop using a mapping on any confident misidentification or if three field comparisons fail to agree. No scheduled refresh runs on the resident's device.
