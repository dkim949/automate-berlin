# Family free outing check

**AB08 · Berlin** — Can the whole party enter a family activity for €0, including mandatory fees? Use this German-language offline checker to compare up to three public offers or booking routes. It tells you what still needs checking with the provider.

## Run locally

Open [index.html](index.html) directly in a browser with JavaScript enabled. Keep the adjacent files together. No server, installation, account, network, or Node.js runtime is needed to use it.

1. For a practice run choose **Beispiel testen → Buchungsgebühr**. The fictional tickets cost €0, but the order has a fee. **Haushaltstarif** shows a conditional zero price. Examples never enter the shortlist.
2. For your own comparison choose A, B or C. Use one slot per activity, visit date and booking route. Compare the public terms you already have, or look them up separately using the links below.
3. Select a Berlin family outing, the stated price, who it covers and any mandatory fees. Use **0 €** only for explicit free admission. A discount alone does not establish a final price. If anyone must pay, select **Über 0 €**.
4. For a person-specific offer, check every attendee separately. For a household offer, check explicit inclusion, party limits and proof requirements. Leave unknowns open. Use **Alle ohne Nachweis** only for unconditional admission for everyone.
5. Confirm the last field only if you checked the provider today for the intended date and booking route. Changing a tariff selection clears a positive confirmation. The **0-€-Liste** contains only qualifying slots and their coverage. Review each slot's conditions before leaving.

The checker evaluates the terms you select. It cannot verify documentation, grant benefits, guarantee entry, assess suitability for children or check capacity. It excludes travel, meals and optional extras. Check availability, reservations, opening hours and rules again before leaving. Different tariffs for different attendees require separate checks. If combined coverage is uncertain, leave it open.

Slots are anonymous and live only in page memory. There is no free text, upload, telemetry, browser storage or remote lookup. Reloading clears all slots. A confirmation expires at the Berlin date change on the device clock, checked on page display, visibility changes and every 15 seconds while active. A wrongly set clock can mislead.

## Public sources and limits

Checked **12 December 2026** Berlin time. Online research is separate from the local tool.

- [Berlin's directory pointer](https://www.berlin.de/sen/soziales/soziale-sicherung/bn-berlin-ticket-s/angebote/) leads to [Fairgnügen](https://fairgnuegen.berlin.de/). Start with its free-entry filter and the [city programme FAQ](https://www.berlin.de/sen/soziales/soziale-sicherung/bn-berlin-ticket-s/angebote-faq-1524266.php). Household inclusion and documentation depend on the programme. A directory label alone cannot settle the price for a group.
- [nGbK am Alex](https://ngbk.de/de/besuch/ngbk-alexanderplatz), [ACUDkino](https://acudkino.de/Preise), [Staatliche Museen zu Berlin](https://www.smb.museum/museen-einrichtungen/friedrichswerdersche-kirche/besuch-planen/ermaessigungen-freier-eintritt/) and the [Jewish Museum Berlin](https://www.jmberlin.de/rund-um-den-besuch) provide useful cross-checks for general admission, discounts, proof and booking fees.
- See [source checks](sources.md) for the catalogue, reuse limits, dates, counterexamples and maintenance. The city catalogue gives no precise CC BY version. This build distributes no offer data, provider text, logos or price tables. All selectable examples are fictional. There is no claim of current provider verification inside the app.

## Verification

Run the following from this directory. Only built-in Node modules are needed for the deterministic tests.

```sh
node --test
```

For the optional browser smoke test, use an environment with `playwright-core` resolvable by Node and its matching Chromium already installed. No downloads run in the script.

```sh
node browser-check.cjs
```

To repeat manually, disable the network in a browser test context, open the file and try the examples above. For A choose a Berlin family outing, €0, all without proof, no fees and confirmation today. A should enter the list. Add a fee per booking and A should leave immediately. For B select individual conditions, leaving coverage open. It must stay out. Changing to household coverage must clear any individual confirmation. Reload and expect an empty list.

**Observed on 12 December 2026** — Node 25.6.1 passed 25 tests, including 5,120 combinations of input categories for one fixed day. Only three combinations passed, one for each fully supported coverage type. An offline Playwright 1.66.0 run in Chromium 160.0.8195.19 loaded five distinct local files over `file://` with no external requests or page errors. It exercised seven fictional cases, A/B/C, changed conditions, reset, reload, six widths from 320 to 1280 px and simulated Berlin midnight in a non-Berlin browser time zone. Switching from an example initially left an old price highlighted. The fix and regression check are included.

**Unverified** — Other browser engines, real bookings, actual eligibility and any time saved over Fairgnügen plus provider pages. For a pilot, compare those pages alone with the same pages plus the checker on ten identical fictional cases. Record correct next steps, elapsed time including setup, extra clicks and false free results. Stop on any paid offer in the shortlist or if the baseline handles all ten equally quickly and correctly.
