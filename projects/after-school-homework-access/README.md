# Homework help in Berlin-Lichtenberg

AB11 is a German-language enquiry sheet for families choosing whom to ask about after-school homework help. Four public provider links were checked on **12 December 2026**. They lead to four programmes, two in the same building. None has a confirmed accessible route, eligible group **and** current session from start to finish. Use the sheet to compare answers before travelling.

## Open locally

Keep `index.html`, `notebook.svg`, `style.css`, `checklist.js` and `app.js` together. Double-click [index.html](index.html) in a browser with JavaScript enabled. The page runs from `file://` without installation, a server, accounts or network access.

1. Choose **Alle vergleichen** to read the four leads, or select a programme directly. **Quellen ansehen** lists its sources. Only explicitly opening an external link needs a connection.
2. **Fragen anzeigen** gives questions for the remaining gaps. Confirm that someone actually helps with homework, the eligible ages or grades and the date and hours for pupils. Ask separately about the approach from the pavement, the door and threshold, and the indoor route to the study room and toilet.
3. For each place mark **Ja** only for a confirmed fit, **Nein** for a confirmed mismatch and **Unbekannt** for a missing, old or contradictory answer. Switch between places or use **Alle vergleichen** to see blockers and open questions. Revisit any answer to change it.

A single mismatch rules a place out for this particular need. Six yes answers mean the **user** found a fit. The tool cannot confirm a seat, make a booking or guarantee access. Check cost, registration, exact site and holiday changes before leaving.

Only the six yes/no/unknown selections per programme live in page memory. There is no child profile, free text, storage, location lookup, telemetry or network lookup. Reloading clears all answers. No one is contacted by the app.

## Scope and evidence

[Source checks and reuse decisions](sources.md) include provider links, dates, discrepancies and why the district directory is not shipped. The pilot required at least two programmes whose own pages supported both age and physical access before making verified recommendations. We could not establish that threshold. The tool therefore makes **manual comparisons only**. All answers start unknown, including where a web page offers a clue.

The list is a small sample. It cannot answer whether other options exist or whether an entrance works today. An opening hour, a volunteer shift and a homework session are three different things. No site visits, direct enquiries, resident trials or performance comparisons with the district search were made.

## Verify

From this directory, run `node --test`. The built-in tests use no downloads or live sources. For the optional browser check, run `node verify-browser.cjs` where Playwright and its Chromium are already available to Node. Neither is needed to use the page.

A reproducible offline example using fictional answers:

1. Disconnect or use browser offline mode before loading the local page. On the first programme set only homework help and entrance to **Ja**. Expect four questions, including the approach and the indoor route.
2. Set indoor access to **Nein** on the second programme. In **Alle vergleichen** the second has a blocker, the first still has four gaps and the others have no answers.
3. Fill all six with **Ja** on the first. Expect **Passt laut Eingabe**. Change the time back to **Unbekannt** and the fit disappears. Reload to clear the session.

Observed on 12 December 2026 with Node v25.6.1 and Playwright 1.66.0:

- Seven tests passed, including all 729 answer combinations. Exactly one yields a fit, 63 remain open and 665 have at least one mismatch.
- Headless Chromium 160.0.8195.19 and installed Google Chrome 158.0.8127.108 passed the local-file check with browser contexts offline. The check covered the example above, a keyboard change, source and question dialogs, and all four leads at widths 320, 390, 768, 841 and 1280 pixels. No external page requests, console errors, uncaught exceptions or horizontal page overflow were observed. External links were left unopened in this test.
- Visual inspection used Chromium desktop and phone-sized viewports. Safari, Firefox, physical phones and assistive technology remain untested.

## Maintain

The project maintainer should repeat the [public checks](sources.md) monthly and before school breaks. Allow about 30 minutes per pass. Check for relocations, changed hours, eligibility, physical barriers and rights changes. Revise the prompts and links in `checklist.js`, update the review date in `index.html` and record evidence here. Keep disputed fields unknown. Withhold a lead if the provider no longer supports the homework offer. Rerun both checks after edits. No refresh task runs automatically.
